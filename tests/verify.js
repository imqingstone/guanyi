const assert=require('node:assert/strict');
const {interpret,focus,validate,fresh,bits,topicNames,yarrowChange,yarrowLine}=require('../dist/engine.js');
const books=require('../dist/hexagrams.json'), lessons=require('../dist/lessons.json');
const ref=require('./reference.json').cells;
assert.equal(books.length,64);assert.equal(ref.length,64);
const byCode=new Map();
for(const h of books){
 const row=ref.find(x=>x.id===h.id);
 for(const k of ['name','lower','upper'])assert.equal(h[k],row[k]);
 assert.equal(books[h.id-1],h);assert.equal(h.lines.length,6);assert.equal(h.lineGloss.length,6);
 const code=h.labels.map(t=>t.includes('九')?'1':'0').join('');assert.equal(bits(h),code);
 assert.equal(!!h.special,h.id<=2);assert.ok(h.source.includes('oldid='));
 for(const text of [h.image,h.judgment,h.application,h.question,...h.lines,...h.lineGloss])assert.ok(text);
 for(const s of h.gloss)assert.equal(s.split('｜').filter(Boolean).length,2);
 byCode.set(code,h.id);
}
assert.equal(byCode.size,64);
for(let n=0;n<4096;n++){
 const a=Array.from({length:6},(_,i)=>6+((n>>(2*i))&3));
 const o=interpret(a,books);
 const original=a.map(v=>(v===7||v===9)?'1':'0');
 const target=[...original];const motion=[];
 a.forEach((v,i)=>{if(v===6||v===9){motion.push(i);target[i]=original[i]==='1'?'0':'1'}});
 assert.equal(o.base.id,byCode.get(original.join('')));assert.equal(o.changed.id,byCode.get(target.join('')));assert.deepEqual(o.moving,motion);
}
for(const [lines,b,c] of [[[6,8,8,8,8,8],2,24],[Array(6).fill(9),1,2],[Array(6).fill(6),2,1],[Array(6).fill(7),1,1]]){const o=interpret(lines,books);assert.equal(o.base.id,b);assert.equal(o.changed.id,c)}
assert.equal(lessons.length,10);lessons.forEach((l,i)=>{assert.equal(l.id,i+1);assert.ok(l.choices[l.correct]&&l.explanation&&l.principle&&l.plain&&l.example)});
assert.deepEqual(validate(JSON.parse(JSON.stringify(fresh()))),fresh());assert.throws(()=>validate({...fresh(),favorites:[99]}));
// 朱熹取辭規則：枚舉全部 4096 組，檢查每種動爻數取用的經文與主次。
for(let n=0;n<4096;n++){
 const a=[0,1,2,3,4,5].map(i=>[6,7,8,9][(n>>(2*i))&3]),mv=a.flatMap((v,i)=>v===6||v===9?[i]:[]),st=[0,1,2,3,4,5].filter(i=>!mv.includes(i));
 const f=focus(a),it=f.items,main=it.filter(x=>x.main);assert.equal(main.length,1);assert.ok(f.rule);
 const sig=it.map(x=>x.hex+':'+x.kind+(x.index===undefined?'':':'+x.index)).join(',');
 const want=[['base:judgment'],['base:line:'+mv[0]],['base:line:'+mv[1],'base:line:'+mv[0]],['base:judgment','changed:judgment'],['changed:line:'+st[0],'changed:line:'+st[1]],['changed:line:'+st[0]],
  [a.every(v=>v===9)||a.every(v=>v===6)?'base:special':'changed:judgment']][mv.length];
 assert.equal(sig,want.join(','));assert.ok(it[0].main);
 const o=interpret(a,books);for(const x of it){const h=x.hex==='base'?o.base:o.changed;if(x.kind==='line')assert.ok(h.lines[x.index]&&h.lineGloss[x.index]);if(x.kind==='special')assert.ok(h.special&&h.specialGloss)}
}
// 問題類別：每個已收錄的類別都要有 64 卦的建議與提問；紀錄的類別需為已知值。
const topics=require('../dist/topics.json');
for(const [t,rows] of Object.entries(topics)){assert.ok(topicNames[t],t);assert.equal(rows.length,64);for(const r of rows){assert.equal(r.length,2);assert.ok(r[0].trim()&&r[1].trim())}}
const rec={id:'a1',lines:[7,7,7,7,7,7],date:'2026-11-11T00:00:00.000Z',question:'',note:''};
for(const topic of [undefined,'','study'])validate({...fresh(),records:[{...rec,topic}]});
assert.throws(()=>validate({...fresh(),records:[{...rec,topic:'bogus'}]}));
// 揲蓍：走遍所有分堆方式，第一變拿掉 5 或 9 根，二三變拿掉 4 或 8 根，三變後只會剩 24、28、32、36 根。
const seenY={};let pathsY=0;
for(let a=1;a<=47;a++){const r1=yarrowChange(49,a);assert.ok([5,9].includes(r1.removed));
 for(let b=1;b<=r1.remain-2;b++){const r2=yarrowChange(r1.remain,b);assert.ok([4,8].includes(r2.removed));
  for(let c=1;c<=r2.remain-2;c++){const r3=yarrowChange(r2.remain,c);assert.ok([4,8].includes(r3.removed));const v=yarrowLine(r3.remain);assert.ok([6,7,8,9].includes(v));seenY[v]=(seenY[v]||0)+1;pathsY++}}}
assert.deepEqual(Object.keys(seenY).sort(),['6','7','8','9']);
assert.throws(()=>yarrowChange(49,0));assert.throws(()=>yarrowChange(49,48));
console.log('PASS: 64 reference mappings; 384 line labels and translations; 4096 casts; reading-focus rule for all 4096; special texts; 10 lessons; yarrow '+pathsY+' paths; topics '+Object.keys(require('../dist/topics.json')).join('/')+'; backup schema.');
