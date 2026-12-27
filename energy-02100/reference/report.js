'use strict';
const $=id=>document.getElementById(id), book=meterBook(DATA);
const pad=n=>String(n).padStart(2,'0'),hour=n=>pad(n)+':00';
const fmt=(x,p)=>x==null?'—':x.toLocaleString('zh-CN',{minimumFractionDigits:p,maximumFractionDigits:p});
const kwh=v=>fmt(v==null?null:v/1000,3);
const money=x=>x==null?'—':fmt(Math.floor((x+5000)/10000)/100,2);
const time=h=>hour(h)+'–'+hour(h+1), txt=(id,v)=>{$(id).textContent=v};
const safeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const badge=z=>'<span class="zone '+z+'"><i class="swatch"></i>'+safeText(DATA.zones[z])+'</span>';
for(let i=0;i<24;i++){
 $('start').add(new Option(hour(i),i));$('end').add(new Option(hour(i+1),i+1));
}
let chosen=14,current;
function reset(){
 for(let [id,v] of Object.entries({start:0,end:24,day:1,meters:'ABC'}))$(id).value=String(v);
 $('fill').checked=false;chosen=14;render()
}
function detail(h){
 chosen=h;
 for(const b of $('chart').querySelectorAll('button'))b.setAttribute('aria-pressed',Number(b.dataset.h)===h);
 const bar=$('chart').querySelector('[data-h="'+h+'"]'),viewport=$('chart').parentElement;
 if(bar&&viewport&&viewport.scrollWidth>viewport.clientWidth){
  const b=bar.getBoundingClientRect(),v=viewport.getBoundingClientRect();
  if(b.left<v.left+5||b.right>v.right-5)viewport.scrollLeft+=(b.left+b.right-v.left-v.right)/2;
 }
 const selected=current.hours.find(v=>v.h===h),{band,rate}=selected.parts[0];
 const rows=selected.parts.map(v=>'<tr><td>'+badge(v.z)+'</td><td>'+fmt(v.left,0)+'</td><td>'+fmt(v.right,0)+'</td><td>'+kwh(v.wh)+'</td><td>'+money(v.cost)+'</td><td class="'+(v.type==='实测'?'':'alert')+'">'+v.type+(v.revised?' · 修订':'')+'</td></tr>').join('');
 $('detail').innerHTML='<div class="split"><strong>'+time(h)+'　'+band+'时</strong><span>'+fmt(rate/1000,2)+' 元 / kWh</span></div><div class="scroll"><table><thead><tr><th>区域</th><th>起始 Wh</th><th>终止 Wh</th><th>电量 kWh</th><th>费用（元）</th><th>读数</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function render(){
 const q=current=book.query(+$('day').value,$('meters').value,$('fill').checked?'fill':'verified',+$('start').value,+$('end').value);
 const count=q.detail.length,other=DATA.days[1-q.day].slice(5).replace('-','/');
 const pct=q.other?(q.now/q.other-1)*100:null;
 txt('total',q.missing===count?'—':kwh(q.total));txt('coverage','计入 '+(count-q.missing)+' / '+count+' 个表时段');
 txt('cost',q.missing===count?'—':money(q.cost));txt('charge',q.missing===count?'没有可用计费数据':'峰时用电 '+kwh(q.bands.峰)+' kWh');
 txt('peak',kwh(q.peak));txt('when',q.peakH==null?'无完整小时':time(q.peakH)+(q.estimated?' · 含估读口径':''));
 txt('diff',pct==null?'—':(pct>0?'+':'')+fmt(pct,1)+'%');
 txt('pairs','对比 '+other+' · '+q.paired+' 个可比时段');
 const n=[];
 if(q.estimated)n.push(q.estimated+' 个时段采用估读');
 if(q.missing)n.push(q.missing+' 个时段暂未计入');
 if(n.length)n.push('异常明细见下方');else n.push('所选区间读数完整');
 txt('notice',n.join('，')+'。');$('notice').className=q.missing||q.estimated?'':'ok';
 $('legend').innerHTML=[...q.group].map(badge).join('');
 const unit=Math.max(1,Math.ceil(Math.max(...q.hours.map(v=>v.sum))/4000));
 const limit=4*unit*1000;
 $('chart').style.minWidth=(49+q.hours.length*29)+'px';
 $('chart').innerHTML='<div class="ticks">'+[0,1,2,3,4].map(i=>'<span style="bottom:'+25*i+'%">'+unit*i+'</span>').join('')+'</div><div class="bars">'+q.hours.map(v=>{
  const known=v.parts.some(p=>p.wh!==null);
  const description=known?kwh(v.sum)+' 千瓦时'+(v.valid?'':'，部分缺项'):'暂无有效读数';
  const label=time(v.h)+'，'+description+(v.est?'，含估读':'');
  return '<button class="bar" title="'+label+'" aria-label="'+label+'" data-h="'+v.h+'">'+v.parts.map(p=>'<i class="'+p.z+(p.type==='估读'?' estimated':'')+'" style="height:'+100*(p.wh||0)/limit+'%"></i>').join('')+(!v.valid?'<b>!</b>':'')+'<span>'+pad(v.h)+'</span></button>'
 }).join('')+'</div>';
 for(const b of $('chart').querySelectorAll('button'))b.onclick=()=>detail(+b.dataset.h);
 if(chosen<q.a||chosen>=q.b)chosen=q.peakH??q.a;
 detail(chosen);
 const bar=(label,value,extra='',z='')=>'<div class="tr">'+label+'<b>'+kwh(value)+(extra?'　'+extra:'')+'</b></div><div class="rail"><i class="'+z+'" style="width:'+(q.total?value/q.total*100:0)+'%"></i></div>';
 $('byZone').innerHTML=Object.entries(q.byZone).map(([z,v])=>{
  if(!q.detail.some(p=>p.z===z&&p.wh!==null))return '<div class="tr">'+badge(z)+'<b class="alert">暂无有效读数</b></div>';
  return bar(badge(z),v,q.total?fmt(v*100/q.total,1)+'%':'',z);
 }).join('');
 $('bands').innerHTML=Object.entries(q.bands).map(([name,v])=>{const rate=DATA.rates.find(a=>a[0]===name)[1];return bar(name+'时 · '+fmt(rate/1000,2),v,'¥ '+money(rate*v))}).join('');
 if(q.missing===count){txt('bands','暂无可计费的有效读数');txt('byZone','暂无有效电量')}
 const alerts=q.detail.filter(v=>v.type!=='实测'||v.revised);
 txt('issueCount',alerts.length+' 个受影响的表时段');
 $('issues').innerHTML=alerts.length?'<div class="scroll"><table><thead><tr><th>区域</th><th>时段</th><th>处理</th><th>定位</th></tr></thead><tbody>'+alerts.map(v=>'<tr><td>'+badge(v.z)+'</td><td>'+time(v.h)+'</td><td>'+(v.type==='估读'?'两小时平分 · '+kwh(v.wh)+' kWh':v.type!=='实测'?v.type+' · 排除':'保留最新版读数')+'</td><td><button data-jump="'+v.h+'" aria-label="查看'+safeText(DATA.zones[v.z])+time(v.h)+'的明细">查看</button></td></tr>').join('')+'</tbody></table></div>':'<p>没有需要复核的读数。</p>';
 for(let b of $('issues').querySelectorAll('button'))b.onclick=()=>{
  const h=+b.dataset.jump;detail(h);$('chart').querySelector('[data-h="'+h+'"]').focus();
 };
}
for(let id of ['day','meters','fill','start','end'])$(id).onchange=()=>{
 if(+$('start').value>=+$('end').value){
  if(id==='start')$('end').value=String(+$('start').value+1);
  else $('start').value=String(+$('end').value-1)
 }
 render()
};
$('reset').onclick=reset;
$('export').onclick=()=>{
 const download=document.createElement('a');
 download.href=URL.createObjectURL(new Blob([rowsCSV(DATA,current)],{type:'text/csv;charset=utf-8'}));
 download.download='north-'+DATA.days[current.day]+'-'+current.group+'-'+current.a+'-'+current.b+'-'+current.mode+'.csv';
 document.body.append(download);download.click();download.remove();setTimeout(()=>URL.revokeObjectURL(download.href),3000)
};
reset();
