'use strict';
// Node.js standard library only. Execute from a trusted local copy of this project.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ref=__dirname+'/../reference/';
const read=n=>fs.readFileSync(ref+n,'utf8');
const data=JSON.parse(read('../candidate/input/meter.json'));
const checks=JSON.parse(read('../evaluation/cases.json'));
const context=vm.createContext({});
const run=x=>vm.runInContext(x,context);
run(read('data.js'));run(read('compute.js'));
assert.deepEqual(JSON.parse(run('JSON.stringify(DATA)')),data);
const make=run('meterBook'),book=make(data);
assert.equal(book.readings,149);
let count=0;
for(let a of checks.cases){
 const result=book.query(...a.slice(0,5));
 const values=['total','cost','missing','estimated','peak','peakH','paired','now','other'].map(k=>result[k]);
 assert.deepEqual(values,a.slice(5));
 const csv=run('rowsCSV')(data,result);
 assert.equal(csv[0],'\uFEFF');assert.equal(csv.trimEnd().split('\r\n').length,1+result.detail.length);
 assert.equal(result.detail.filter(q=>q.wh===null&&q.cost===null).length,result.missing);
 count++;
}
console.log('PASS '+count+' scenarios × 9 metrics, CSV rows and null costs');
let tests=0;
for(const group of ['A','B','C','ABC'])for(let day of [0,1])for(let mode of ['fill','verified'])for(let l=0;l<24;l++)for(let r=l+1;r<=24;r++){
 const q=book.query(day,group,mode,l,r),sum=obj=>Object.values(obj).reduce((a,b)=>a+b,0);
 assert.equal(q.total,sum(q.byZone));assert.equal(q.total,sum(q.bands));
 const reverse=book.query(1-day,group,mode,l,r);
 assert.equal(q.paired,reverse.paired);assert.equal(q.now,reverse.other);
 assert(q.peakH==null||q.hours.some(v=>v.valid&&v.sum===q.peak&&v.h===q.peakH));tests++;
}
console.log('PASS '+tests+' filter combinations, paired symmetry, energy totals and complete hours');
const sample=JSON.parse(JSON.stringify(data));sample.readings.reverse();
assert.equal(make(sample).query(1,'ABC','verified',0,24).total,1059955);
sample.readings.push([1,'A',9,2,19]);assert.throws(()=>make(sample),/冲突/);
const two=JSON.parse(JSON.stringify(data));two.readings=two.readings.filter(v=>!(v[0]===1&&v[1]==='B'&&v[2]===14));
const holes=make(two).query(1,'B','fill',12,15);
assert.equal(holes.missing,3);assert.equal(holes.estimated,0);assert.equal(holes.peak,null);
assert.throws(()=>book.query(1,'C','fill',15,15));
const back=book.interval(1,'C',16,true);
assert.equal(back.wh,null);assert.equal(back.type,'表计回退');
console.log('PASS reversed order, version conflict, two consecutive gaps, range rejection, rollback');
const ids={};
class Element{
 constructor(){this.value='';this.checked=false;this.style={};this.nodes=[];this.dataset={};this.options=[]}
 add(o){this.options.push(o)}
 setAttribute(k,v){this[k]=v}
 set innerHTML(v){this.html=v;this.nodes=[...v.matchAll(/<button [^>]*data-(h|jump)="(\d+)"/g)].map(m=>{const e=new Element();e.dataset[m[1]]=m[2];return e})}
 get innerHTML(){return this.html}
 querySelectorAll(){return this.nodes}
 querySelector(sel){return this.nodes.find(v=>sel.includes('"'+v.dataset.h+'"'))}
 focus(){this.focused=true}
}
for(let [,k]of read('index.html').matchAll(/ id="(\w+)"/g))ids[k]=new Element();
context.document={getElementById:k=>ids[k]};context.Option=class{constructor(k,v){this.value=v;this.label=k}};
run(read('report.js'));
assert.equal(ids.total.textContent,'1,059.955');assert.equal(ids.cost.textContent,'903.15');
assert.equal(ids.peak.textContent,'72.446');assert.equal(ids.chart.nodes.length,24);
ids.chart.nodes[12].onclick();assert(ids.detail.innerHTML.includes('缺读'));
ids.fill.checked=true;ids.fill.onchange();assert.equal(ids.cost.textContent,'969.45');
assert(ids.detail.innerHTML.includes('估读'));ids.issues.nodes.at(-1).onclick();
assert(ids.detail.innerHTML.includes('表计回退'));
ids.meters.value='C';ids.start.value='16';ids.end.value='17';ids.end.onchange();
assert.equal(ids.total.textContent,'—');assert.equal(ids.diff.textContent,'—');
ids.start.value='23';ids.start.onchange();assert.equal(ids.end.value,'24');
ids.day.value='0';ids.day.onchange();assert.equal(ids.notice.className,'ok');
ids.reset.onclick();assert.equal(ids.cost.textContent,'903.15');
console.log('PASS simulated controls: readout, drilldown, single gap, anomaly focus, no data, date, range and reset');

// The raw CSV mirrors, machine-readable fixtures and the packaged reference must agree.
function flat(name){
 return read(name).replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/).map(row=>row.split(','));
}
const [fields,...oracle]=flat('../evaluation/oracle.csv');
assert.deepEqual(fields,checks.fields);
assert.deepEqual(oracle.map(row=>row.map((cell,i)=>i===1||i===2?cell:cell===''?null:Number(cell))),checks.cases);
const [head,...recordRows]=flat('../candidate/input/readings.csv');
assert.deepEqual(head,data.headers);
assert.deepEqual(recordRows.map(row=>row.map((s,i)=>i===1?s:Number(s))),data.readings);
const rateRows=flat('../candidate/input/tariff.csv').slice(1);
assert.deepEqual(rateRows.map(([hour,band,rate],idx)=>{assert.equal(+hour,idx);return [band,+rate]}),data.rates);
const exportRows=run('rowsCSV')(data,book.query(1,'C','fill',16,18)).slice(1).trimEnd().split('\r\n');
assert.equal(exportRows.length,3);
const first=exportRows[1].split(',');assert.equal(first[9],'');assert.equal(first[12],'');
assert.equal(first[7],'"表计回退"');assert.notEqual(exportRows[2].split(',')[9],'');
console.log('PASS 150 reading rows, 24 tariffs, 128 CSV fixtures and rollback export fields');

const clone=()=>JSON.parse(JSON.stringify(data));
const odd=clone();
odd.readings.find(([d,z,h])=>d===1&&z==='B'&&h===14)[4]+=1;
const oddBook=make(odd);
assert.equal(oddBook.query(1,'B','fill',12,13).total,32500);
assert.equal(oddBook.query(1,'B','fill',13,14).total,32501);
assert.equal(oddBook.query(1,'B','fill',13,14).cost,32501*760);
const ends=clone();
ends.readings=ends.readings.filter(([d,z,h])=>!(d===0&&z==='A'&&(h===0||h===24)));
for(const h of [0,23])assert.equal(make(ends).interval(0,'A',h,true).wh,null);
const tie=clone();
for(const row of tie.readings)if(row[0]===0&&row[1]==='C')row[4]=1000+row[2]*400;
assert.equal(make(tie).query(0,'C','verified',7,19).peakH,7);
ids.meters.value='B';ids.start.value='12';ids.end.value='13';ids.fill.checked=false;ids.meters.onchange();
assert.equal(ids.total.textContent,'—');assert.match(ids.chart.innerHTML,/暂无有效读数/);
ids.fill.checked=true;ids.fill.onchange();
assert.equal(ids.total.textContent,'32.500');assert.equal(ids.cost.textContent,'41.60');
ids.reset.onclick();
console.log('PASS odd-Wh split, both day boundaries, first tied peak and no-data tooltip');
