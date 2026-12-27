'use strict';
function meterBook(data) {
 const ids=Object.keys(data.zones),book=new Map(),versions=new Map();
 for(const [day,z,h,v,wh] of data.readings) {
  if(![day,h,v,wh].every(Number.isSafeInteger)||!ids.includes(z)||!data.days[day]||h<0||h>24||wh<0)throw Error('输入记录格式错误');
  let key=[day,z,h].join('/');
  let set=versions.get(key)||new Map();
  if(set.has(v)&&set.get(v)!==wh)throw Error('同版记录冲突 '+key);
  set.set(v,wh);versions.set(key,set);
  if(!book.has(key)||book.get(key).v<v)book.set(key,{v,wh});
 }
 const meter=(d,z,h)=>book.get([d,z,h].join('/'));
 function interval(d,z,h,fill) {
  let left=meter(d,z,h),right=meter(d,z,h+1),wh=null,type='缺读';
  if(left&&right) {
   if(right.wh>=left.wh){wh=right.wh-left.wh;type='实测'}else type='表计回退';
  } else if(fill && (!!left!==!!right)) {
   const u=left||meter(d,z,h-1),v=right||meter(d,z,h+2);
   if(u&&v&&v.wh>=u.wh) {
    const total=v.wh-u.wh;wh=left?Math.floor(total/2):Math.ceil(total/2);type='估读';
   }
  }
  const [band,rate]=data.rates[h];
  return {d,z,h,band,rate,left:left?.wh??null,right:right?.wh??null,wh,type,cost:wh===null?null:wh*rate,revised:!!(left?.v>1||right?.v>1)};
 }
 function query(day,group,mode,a,b) {
  if(![0,1].includes(day)||!['ABC',...ids].includes(group)||!['verified','fill'].includes(mode)||![a,b].every(Number.isInteger)||a<0||a>=b||b>24)throw Error('筛选范围无效');
  const fill=mode==='fill';
  let total=0,cost=0,missing=0,estimated=0,paired=0,now=0,other=0,peak=null,peakH=null;
  const hours=[],detail=[],byZone={},bands={峰:0,平:0,谷:0};
  for(let z of group)byZone[z]=0;
  for(let h=a;h<b;h++){
   let parts=[],sum=0,valid=true,est=false;
   for(let z of group){
    let cur=interval(day,z,h,fill),ref=interval(1-day,z,h,fill);
    detail.push(cur);parts.push(cur);
    if(cur.wh===null){missing++;valid=false;continue}
    if(cur.type==='估读'){estimated++;est=true}
    total+=cur.wh;sum+=cur.wh;cost+=cur.cost;byZone[z]+=cur.wh;bands[cur.band]+=cur.wh;
    if(ref.wh!==null){paired++;now+=cur.wh;other+=ref.wh}
   }
   if(valid&&(peak===null||sum>peak)){peak=sum;peakH=h}
   hours.push({h,valid,est,sum,parts});
  }
  return {day,group,mode,a,b,total,cost,missing,estimated,peak,peakH,paired,now,other,hours,detail,byZone,bands};
 }
 return {query,interval,ids,readings:book.size};
}
function rowsCSV(data,q) {
 const rows=[['日期','表号','区域','开始小时','结束小时','起始Wh','终止Wh','状态','使用修订读数','电量Wh','时段','单价毫元每kWh','费用微元']];
 for(let p of q.detail)rows.push([data.days[p.d],p.z,data.zones[p.z],p.h,p.h+1,p.left,p.right,p.type,p.revised?'是':'否',p.wh,p.band,p.rate,p.cost]);
 const cell=v=>v==null?'':('"'+String(v).replace(/"/g,'""')+'"');
 return '\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
