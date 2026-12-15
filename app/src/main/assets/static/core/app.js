/* ইবাদত — মূল স্ক্রিপ্ট। সব হিসাব ফোনেই হয়; ডেটা ফোনের localStorage-এ থাকে। */
{
const D=window.RS_DATA;
const $=id=>document.getElementById(id);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const bn=s=>String(s).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const tk=(n)=>'৳ '+bn(Math.round(n).toLocaleString('en-IN'));
const ord=n=>bn(n)+({1:'ম',2:'য়',3:'য়',4:'র্থ',6:'ষ্ঠ'}[n]||(n<=10?'ম':'তম'));
const toast=m=>{const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),3200)};
const DAY=864e5,TZ=6,HR=36e5;
const API=document.body.dataset.api||'';

/* ---------- সেটিংস ---------- */
const DEF={d:0,lat:23.8103,lng:90.4125,place:'ঢাকা',off:1,sAdj:-3,iAdj:3,wake:45,snd:'soft',master:true,
  al:{wake:true,sEnd:true,iPre:false,iftar:true,fajr:false,dhuhr:false,asr:false,maghrib:false,isha:false}};
let set=Object.assign({},DEF,load('rs.set',{}));set.al=Object.assign({},DEF.al,set.al||{});
const NATIVE=window.IbadatNative||null;
const saveSet=()=>{save('rs.set',set);if(NATIVE)setTimeout(nativeSched,0)};
if(NATIVE){try{let n=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(ok,err){const cb='__loc'+(++n);window[cb]=(la,lo)=>{delete window[cb];if(la==null)err&&err({code:1});else ok({coords:{latitude:la,longitude:lo,accuracy:50}})};NATIVE.getLocation(cb)}}})}catch{}
  document.documentElement.classList.add('native')}

/* ---------- নামাজের সময় (করাচি ১৮°, হানাফি আসর) ---------- */
const R=Math.PI/180,sin=d=>Math.sin(d*R),cos=d=>Math.cos(d*R),tan=d=>Math.tan(d*R),asin=x=>Math.asin(x)/R,acos=x=>Math.acos(Math.max(-1,Math.min(1,x)))/R,atan2=(y,x)=>Math.atan2(y,x)/R,acot=x=>Math.atan(1/x)/R,fa=a=>a-360*Math.floor(a/360),fh=h=>h-24*Math.floor(h/24);
function jul(y,m,d){if(m<=2){y--;m+=12}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
function sun(j){const n=j-2451545,g=fa(357.529+.98560028*n),q=fa(280.459+.98564736*n),L=fa(q+1.915*sin(g)+.02*sin(2*g)),e=23.439-3.6e-7*n,RA=atan2(cos(e)*sin(L),cos(L))/15;return{dec:asin(sin(e)*sin(L)),eqt:q/15-fh(RA)}}
const tcache=new Map();
/* dayMs = বাংলাদেশের তারিখের UTC মধ্যরাত; ফেরত দেয় প্রকৃত মুহূর্ত (ms) */
function times(dayMs){
  const key=dayMs+'|'+set.lat+'|'+set.lng+'|'+set.sAdj+'|'+set.iAdj;if(tcache.has(key))return tcache.get(key);
  const dt=new Date(dayMs),lat=set.lat,lng=set.lng,jd=jul(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate())-lng/360;
  const mid=t=>fh(12-sun(jd+t/24).eqt);
  const ang=(a,t,ccw)=>{const{dec}=sun(jd+t/24),T=acos((-sin(a)-sin(dec)*sin(lat))/(cos(dec)*cos(lat)))/15;return mid(t)+(ccw?-T:T)};
  const asr=t=>{const{dec}=sun(jd+t/24);return ang(-acot(2+tan(Math.abs(lat-dec))),t)};
  let t={fajr:5,sunrise:6,dhuhr:12,asr:13,sunset:18,isha:18};
  for(let i=0;i<2;i++)t={fajr:ang(18,t.fajr,1),sunrise:ang(.833,t.sunrise,1),dhuhr:mid(t.dhuhr),asr:asr(t.asr),sunset:ang(.833,t.sunset),isha:ang(18,t.isha)};
  const ms=h=>dayMs+Math.round((h+TZ-lng/15-TZ)*60)*60000;
  const o={};for(const k in t)o[k]=ms(t[k]);
  o.dhuhr+=2*60000;o.maghrib=o.sunset+set.iAdj*60000;o.iftar=o.maghrib;o.sehri=o.fajr+set.sAdj*60000;
  tcache.set(key,o);return o;
}
const bdToday=()=>Math.floor((Date.now()+TZ*HR)/DAY)*DAY;
const hm=ms=>{const t=new Date(ms+TZ*HR);let h=t.getUTCHours()%12||12;return bn(h+':'+String(t.getUTCMinutes()).padStart(2,'0'))};
const fdate=(ms,o={day:'numeric',month:'short'})=>new Intl.DateTimeFormat('bn-BD',{...o,timeZone:'UTC'}).format(ms);
const dur=s=>bn([Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':'));
const PR=[['fajr','ফজর'],['dhuhr','যোহর'],['asr','আসর'],['maghrib','মাগরিব'],['isha','এশা']];

/* ---------- রমজানের তারিখ (উম্ম আল-কুরা + বাংলাদেশে সাধারণত ১ দিন পরে) ---------- */
let hf=null;try{hf=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'})}catch{}
const hparts=ms=>{const p={};for(const x of hf.formatToParts(ms))p[x.type]=x.value;return{d:+p.day,m:+p.month,y:parseInt(p.year||p.relatedYear)}};
let ramBase=null;
function ramStart(){
  const t=bdToday();
  if(ramBase===null){
    ramBase=0;
    if(hf){for(let ms=t-45*DAY;ms<t+400*DAY;ms+=DAY){const h=hparts(ms);if(h.m===9&&h.d===1&&ms+32*DAY>t){ramBase=ms;break}}}
    if(!ramBase)ramBase=Date.UTC(2027,1,8);
  }
  return ramBase+set.off*DAY;
}
const rozaOf=ms=>Math.floor((ms-ramStart())/DAY)+1;
function hijriText(ms){
  if(!hf)return '';const h=hparts(ms-(set.off)*DAY);
  const M=['মহররম','সফর','রবিউল আউয়াল','রবিউস সানি','জমাদিউল আউয়াল','জমাদিউস সানি','রজব','শাবান','রমজান','শাওয়াল','জিলকদ','জিলহজ'];
  return bn(h.d)+' '+M[h.m-1]+' '+bn(h.y);
}

/* ---------- জেলা নির্বাচন ---------- */
function fillDist(){
  const opts=(set.d===-1?`<option value="-1">📍 ${esc(set.place)}</option>`:'')+D.DIST.map((x,i)=>`<option value="${i}">${x[0]}</option>`).join('')+'<option value="-2">📍 আমার লোকেশন</option>';
  $$('.dsel').forEach(s=>{s.innerHTML=opts;s.value=set.d});
}
function setDist(v){
  v=+v;
  if(v===-2){if(!navigator.geolocation){toast('এখানে লোকেশন পাওয়া যাচ্ছে না');fillDist();return}
    navigator.geolocation.getCurrentPosition(p=>{set.d=-1;set.lat=p.coords.latitude;set.lng=p.coords.longitude;set.place='আমার লোকেশন';afterLoc()},()=>{toast('লোকেশনের অনুমতি পাওয়া যায়নি');fillDist()},{timeout:15000});return}
  if(v>=0){const x=D.DIST[v];set.d=v;set.lat=x[1];set.lng=x[2];set.place=x[0]}
  afterLoc();
}
function afterLoc(){saveSet();tcache.clear();fillDist();renderAll()}
document.addEventListener('change',e=>{if(e.target.classList.contains('dsel'))setDist(e.target.value)});

/* ---------- রাউটার ---------- */
const NAVMAP={today:'today',calendar:'calendar',dua:'dua',tasbih:'tasbih',zakat:'zakat'};
let page='today';
function route(){
  let h=location.hash.slice(1)||'today';if(!document.querySelector(`[data-page="${h}"]`))h='today';
  page=h;$$('[data-page]').forEach(s=>s.classList.toggle('on',s.dataset.page===h));
  const nv=NAVMAP[h]||(['mosque','qibla','alarm','share','tracker'].includes(h)?'today':'dua');
  $$('.nb a').forEach(a=>{if(a.dataset.n===nv)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  closeDrawer();window.scrollTo(0,0);renderPage();
}
window.addEventListener('hashchange',route);
function renderPage(){({calendar:renderCal,dua:renderDua,tasbih:renderTas,zakat:renderZakat,names:renderNames,namaz:renderRakat,'namaz-special':renderSpecial,'namaz-niyat':renderNiyat,learn:renderSteps,tracker:renderTrack,alarm:renderAlarm,share:renderShare,qibla:renderQibla,mosque:renderMosque}[page]||(()=>{}))()}
function renderAll(){renderToday();renderPage()}

/* ---------- আজ ---------- */
const TILES=[['☾','রোজার নিয়ত','dua'],['🕌','নামাজের ওয়াক্ত ও রাকাত','namaz'],['◎','ডিজিটাল তাসবিহ','tasbih'],['৳','যাকাত ও ফিতরা','zakat'],['★','আল্লাহর ৯৯ নাম','names'],['📖','নামাজ শিক্ষা','learn'],['🧭','কিবলা কম্পাস','qibla'],['⏰','অ্যালার্ম সেটিংস','alarm'],['📍','কাছের মসজিদ','mosque',1],['✓','রোজা ও কুরআন ট্র্যাকার','tracker'],['↗','শেয়ার কার্ড','share'],['♥','দান ট্র্যাকার','zakat']];
$('fg').innerHTML=TILES.map(t=>`<a href="#${t[2]}" class="${t[3]?'hi':''}"><i>${t[0]}</i>${t[1]}</a>`).join('');
let lastDay=0;
function renderToday(){
  const now=Date.now(),td=bdToday(),T=times(td),T2=times(td+DAY),rz=rozaOf(td);
  if(td!==lastDay){lastDay=td;$('hdate').textContent=hijriText(td);$('dhd').textContent=hijriText(td)+' · '+fdate(td,{weekday:'long',day:'numeric',month:'long'})}
  let lbl,target;
  if(now<T.sehri){lbl='সেহরি শেষ হতে বাকি';target=T.sehri}
  else if(now<T.iftar){lbl='ইফতার বাকি';target=T.iftar}
  else{lbl='পরের সেহরি বাকি';target=T2.sehri}
  const inR=rz>=1&&rz<=30;
  $('clbl').textContent=(inR?'আজ '+ord(rz)+' রোজা · ':'')+lbl;
  $('cd').textContent=dur(Math.max(0,Math.floor((target-now)/1000)));
  $('tS').textContent=hm(now<T.sehri?T.sehri:(now<T.iftar?T.sehri:T2.sehri));$('tI').textContent=hm(now<T.iftar?T.iftar:T2.iftar);
  const st=ramStart();
  $('ramnote').textContent=inR?'📍 '+set.place+' · রমজান মোবারক':(rz<1?'📍 '+set.place+' · রমজান আসতে আর '+bn(1-rz)+' দিন (সম্ভাব্য ১ম রোজা '+fdate(st,{day:'numeric',month:'long'})+')':'📍 '+set.place);
  const nx=PR.find(([k])=>T[k]>now),nk=nx?nx[0]:'fajr',nt=nx?T[nk]:T2.fajr;
  $('nextp').textContent=(nx?nx[1]:'ফজর')+' '+dur(Math.max(0,Math.floor((nt-now)/1000)));
  const cur=[...PR].reverse().find(([k])=>T[k]<=now);
  $('pt').innerHTML=PR.map(([k,l])=>`<div class="${cur&&cur[0]===k?'on':''}">${l}<b>${hm(T[k])}</b></div>`).join('');
  $('sr').textContent=hm(T.sunrise);$('ss').textContent=hm(T.sunset);
  const nm=load('rs.near',null);if(nm)$('nearm').textContent=nm.n+' · '+nm.d;
}

/* ---------- ক্যালেন্ডার ---------- */
function renderCal(){
  const st=ramStart(),td=bdToday();
  $('s0').textContent=fdate(st,{day:'numeric',month:'long'});
  $('calsub').textContent='📍 '+set.place+' · রমজান '+(hf?bn(hparts(st-set.off*DAY).y):'')+' হিজরি';
  $('ctb').innerHTML=Array.from({length:30},(_,i)=>{const d=st+i*DAY,T=times(d);
    return `<tr class="${d===td?'now':i>=20?'ln':''}"><td>${bn(i+1)}</td><td>${fdate(d)} <span class="mut" style="font-size:12px">${fdate(d,{weekday:'short'})}</span></td><td>${hm(T.sehri)}</td><td>${hm(T.iftar)}</td></tr>`}).join('');
}
$('s0m').onclick=()=>{set.off--;saveSet();renderAll()};$('s0p').onclick=()=>{set.off++;saveSet();renderAll()};

/* ---------- দোয়া ---------- */
let dtab='r',dcat='সব',serverDuas=load('rs.sduas',[]);
const BUILT=D.DUAS.map((x,i)=>({id:'b'+i,c:x[0],t:x[1],a:x[2],p:x[3],m:x[4],s:x[5]}));
function allDuas(){
  const ed=load('rs.dedit',{}),own=load('rs.duas',[]);
  return [...BUILT,...serverDuas,...own].map(d=>ed[d.id]===null?null:Object.assign({},d,ed[d.id]||{})).filter(Boolean);
}
const duaCard=(d,edit)=>`<div class="card"><div class="row"><span class="tag">${esc(d.c||'অন্যান্য')}</span>${edit?`<button class="go sm" data-ed="${esc(d.id)}" style="background:none;box-shadow:none;color:var(--hi)">✎ সম্পাদনা</button>`:''}</div>
 <h3 style="margin:8px 0 0">${esc(d.t)}</h3>${d.a?`<div class="ar">${esc(d.a)}</div>`:''}${d.p?`<div class="tr"><b>উচ্চারণ:</b> ${esc(d.p)}</div>`:''}${d.m?`<div class="mut"><b>অর্থ:</b> ${esc(d.m)}</div>`:''}${d.s?`<div class="mut" style="font-size:12px;margin-top:4px">${esc(d.s)}</div>`:''}</div>`;
let amalNight=null;
function renderDua(){
  $$('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===dtab));
  $('tabR').hidden=dtab!=='r';$('tabN').hidden=dtab!=='n';$('tabL').hidden=dtab!=='l';
  const list=allDuas();
  if(dtab==='r'){
    const rz=rozaOf(bdToday());if(amalNight===null)amalNight=rz>=21&&rz<=30?rz:21;
    const am=load('rs.amal',{}),ck=am[amalNight]||[];
    $('tabR').innerHTML=list.filter(d=>d.c==='রমজান').map(d=>duaCard(d)).join('')+
     `<div class="card"><h3>শেষ ১০ রাতের আমল</h3><p class="mut" style="margin:0 0 8px">বিজোড় রাতগুলোতে (★) শবে কদর খোঁজার তাগিদ আছে।</p>
      <div class="chips" id="nights">${Array.from({length:10},(_,i)=>{const n=21+i;return `<button data-nt="${n}" aria-pressed="${n===amalNight}">${n%2?'★ ':''}${bn(n)}</button>`}).join('')}</div>
      <div class="ls" style="margin-top:8px">${D.AMAL.map((a,i)=>`<button data-am="${i}"><span>${a}</span><b>${ck[i]?'☑':'☐'}</b></button>`).join('')}</div>
      <p class="mut" style="margin:6px 0 0">${bn(ord(amalNight-20))} রাত · ${bn(ck.filter(Boolean).length)}/${bn(D.AMAL.length)} আমল</p></div>`;
  }
  if(dtab==='l'){
    const cats=['সব',...new Set(list.map(d=>d.c||'অন্যান্য'))];
    $('dcat').innerHTML=cats.map(c=>`<option ${c===dcat?'selected':''}>${esc(c)}</option>`).join('');
    $('cats').innerHTML=cats.slice(1).map(c=>`<option value="${esc(c)}">`).join('');
    const f=list.filter(d=>dcat==='সব'||(d.c||'অন্যান্য')===dcat);
    $('dcount').textContent=bn(list.length);
    $('dlist').innerHTML=f.map(d=>duaCard(d,true)).join('')||'<p class="mut">এই ক্যাটাগরিতে কোনো দোয়া নেই।</p>';
  }
}
$$('.tabs button').forEach(b=>b.onclick=()=>{dtab=b.dataset.tab;renderDua()});
$('tabR').addEventListener('click',e=>{
  const n=e.target.closest('[data-nt]'),a=e.target.closest('[data-am]');
  if(n){amalNight=+n.dataset.nt;renderDua()}
  if(a){const am=load('rs.amal',{});const c=am[amalNight]||[];c[+a.dataset.am]=!c[+a.dataset.am];am[amalNight]=c;save('rs.amal',am);renderDua()}
});
$('dcat').onchange=e=>{dcat=e.target.value;renderDua()};
let editing=null;
function openDlg(d){
  editing=d;const f=$('dform');f.reset();$('dft').textContent=d?'দোয়া সম্পাদনা':'নতুন দোয়া';$('ddel').hidden=!d;
  if(d){f.t.value=d.t||'';f.c.value=d.c||'';f.a.value=d.a||'';f.p.value=d.p||'';f.m.value=d.m||''}
  $('dlg').classList.add('show');setTimeout(()=>f.t.focus(),50);
}
const closeDlg=()=>{$('dlg').classList.remove('show');editing=null};
$('dnew').onclick=()=>openDlg(null);$('dcancel').onclick=closeDlg;
$('dlg').addEventListener('click',e=>{if(e.target.id==='dlg')closeDlg()});
$('dlist').addEventListener('click',e=>{const b=e.target.closest('[data-ed]');if(b)openDlg(allDuas().find(d=>d.id===b.dataset.ed))});
$('dform').addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,o={t:f.t.value.trim(),c:f.c.value.trim()||'অন্যান্য',a:f.a.value.trim(),p:f.p.value.trim(),m:f.m.value.trim()};if(!o.t)return;
  if(editing){const own=load('rs.duas',[]),i=own.findIndex(x=>x.id===editing.id);
    if(i>=0){own[i]={...own[i],...o};save('rs.duas',own)}else{const ed=load('rs.dedit',{});ed[editing.id]=o;save('rs.dedit',ed)}}
  else{const own=load('rs.duas',[]);own.push({id:'u'+Date.now(),...o});save('rs.duas',own)}
  closeDlg();renderDua();toast('সেভ হয়েছে');
});
$('ddel').onclick=()=>{if(!editing)return;const own=load('rs.duas',[]);
  if(own.some(x=>x.id===editing.id))save('rs.duas',own.filter(x=>x.id!==editing.id));else{const ed=load('rs.dedit',{});ed[editing.id]=null;save('rs.dedit',ed)}
  closeDlg();renderDua();toast('মুছে ফেলা হয়েছে')};
/* অ্যাডমিন থেকে যোগ করা দোয়া (Django) */
if(API&&location.protocol!=='file:')fetch(API).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.duas)){serverDuas=j.duas.map(d=>({id:'s'+d.id,c:d.category,t:d.title,a:d.arabic,p:d.pronunciation,m:d.meaning,s:d.source}));save('rs.sduas',serverDuas);if(page==='dua')renderDua()}}).catch(()=>{});

/* ---------- নামাজ, নাম, শিক্ষা ---------- */
function renderRakat(){$('rk').innerHTML=D.RAKAT.map(r=>`<div class="step" style="grid-template-columns:5em 1fr"><b style="width:auto;height:auto;border-radius:10px;padding:4px 0">${r[0]}</b><span>${r[1]}</span></div>`).join('')+'<p class="mut" style="margin:8px 0 0">হানাফি মাজহাব অনুযায়ী প্রচলিত নিয়ম।</p>'}
function renderSpecial(){$('sp').innerHTML=D.SPECIAL.map(s=>`<div class="card"><h3>${s[0]}</h3><div>${s[1]}</div></div>`).join('')}
function renderNiyat(){$('ny').innerHTML=D.NIYAT.map(s=>`<div class="card"><h3>${s[0]}</h3><div>${s[1]}</div></div>`).join('')}
function renderSteps(){$('st').innerHTML=D.STEPS.map((s,i)=>`<div class="step"><b>${bn(i+1)}</b><div><h3 style="margin:4px 0">${s[0]}</h3><div>${s[1]}</div>${s[2]?`<div class="ar" style="font-size:21px;text-align:right">${s[2]}</div>`:''}</div></div>`).join('')}
function renderNames(){const q=$('nq').value.trim();$('nl').innerHTML=D.NAMES.map((n,i)=>[n,i]).filter(([n])=>!q||n[1].includes(q)||n[2].includes(q)).map(([n,i])=>`<div class="nm"><b style="color:var(--hi)">${bn(i+1)}</b><div><b>${n[1]}</b><br><i>${n[2]}</i></div><div class="ar">${n[0]}</div></div>`).join('')||'<p class="mut">মেলেনি</p>'}
$('nq').oninput=renderNames;

/* ---------- তাসবিহ ---------- */
let tas=load('rs.tas',{i:0,c:0,goal:33,day:0,tot:0});
function renderTas(){
  if(tas.day!==bdToday()){tas.day=bdToday();tas.tot=0}
  $('tch').innerHTML=D.TASBIH.map((t,i)=>`<button data-ti="${i}" aria-pressed="${i===tas.i}">${t[0]}</button>`).join('');
  $('tar').textContent=D.TASBIH[tas.i][1];$('tcnt').textContent=bn(tas.c);$('ttg').textContent='/ '+bn(tas.goal);$('tgoal').value=tas.goal;
  $('tbtn').style.setProperty('--p',Math.min(100,tas.c/tas.goal*100)+'%');$('ttot').textContent='আজ মোট '+bn(tas.tot);
}
$('tch').onclick=e=>{const b=e.target.closest('[data-ti]');if(b){tas.i=+b.dataset.ti;tas.c=0;save('rs.tas',tas);renderTas()}};
$('tbtn').onclick=()=>{tas.c++;tas.tot++;if(tas.c>=tas.goal){try{navigator.vibrate&&navigator.vibrate([200,80,200])}catch{};toast(bn(tas.goal)+' বার পূর্ণ হয়েছে');tas.c=0}else{try{navigator.vibrate&&navigator.vibrate(15)}catch{}}save('rs.tas',tas);renderTas()};
$('treset').onclick=()=>{tas.c=0;save('rs.tas',tas);renderTas()};
$('tgoal').onchange=e=>{tas.goal=+e.target.value;tas.c=0;save('rs.tas',tas);renderTas()};

/* ---------- যাকাত, ফিতরা, দান ---------- */
const zf=$('zf');let zakatDue=0,dtype='যাকাত';
function renderZakat(){
  const z=load('rs.zak',{});for(const el of zf.elements)if(el.name&&z[el.name]!==undefined&&document.activeElement!==el)el.value=z[el.name];
  const v=n=>+(zf.elements[n].value)||0;
  const total=v('gq')*v('gp')+v('sq')*v('sp')+v('cash')+v('bank')+v('biz')+v('recv')-v('debt');
  const nis=zf.elements.nis.value==='g'?7.5*v('gp'):52.5*v('sp');
  zakatDue=nis>0&&total>=nis?total*.025:0;
  $('zr').textContent=tk(zakatDue);
  $('zn').textContent=!nis?'নিসাব হিসাবের জন্য '+(zf.elements.nis.value==='g'?'সোনার':'রুপার')+' দাম লিখুন · মোট সম্পদ '+tk(Math.max(0,total)):(total>=nis?'নিসাব পূর্ণ · যাকাতযোগ্য সম্পদ '+tk(total)+' · নিসাব '+tk(nis):'নিসাব পূর্ণ হয়নি ('+tk(Math.max(0,total))+' < '+tk(nis)+'), যাকাত ফরজ নয়');
  const fpv=load('rs.fit',{p:1,a:''});if(document.activeElement!==$('fp'))$('fp').value=fpv.p;if(document.activeElement!==$('fa'))$('fa').value=fpv.a;
  $('fr').textContent=tk((+fpv.p||0)*(+fpv.a||0));
  const dl=load('rs.don',[]),zs=dl.filter(x=>x.t==='যাকাত').reduce((a,x)=>a+x.a,0),all=dl.reduce((a,x)=>a+x.a,0);
  $('dsum').textContent='মোট '+tk(all);
  $('dpb').style.width=(zakatDue?Math.min(100,zs/zakatDue*100):0)+'%';
  $('dpt').textContent=zakatDue?'যাকাতের '+tk(zs)+' / '+tk(zakatDue)+' দেওয়া হয়েছে':'যাকাত হিসাব করলে এখানে অগ্রগতি দেখাবে';
  $('dl').innerHTML=dl.slice().reverse().map(x=>`<li><span><b>${esc(x.n)}</b><br><span class="mut">${esc(x.t)} · ${fdate(x.d)}</span></span><span class="row" style="gap:4px"><b>${tk(x.a)}</b><button data-dd="${x.id}" aria-label="মুছুন" style="background:none;min-width:40px">×</button></span></li>`).join('');
  $$('[data-dt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dt===dtype));
}
zf.addEventListener('input',()=>{const z={};for(const el of zf.elements)if(el.name)z[el.name]=el.value;save('rs.zak',z);renderZakat()});
$('fp').oninput=$('fa').oninput=()=>{save('rs.fit',{p:$('fp').value,a:$('fa').value});renderZakat()};
$$('[data-dt]').forEach(b=>b.onclick=()=>{dtype=b.dataset.dt;renderZakat()});
$('df').onsubmit=e=>{e.preventDefault();const n=$('dn').value.trim(),a=+$('da').value;if(!n||!a)return;const dl=load('rs.don',[]);dl.push({id:Date.now(),n,a,t:dtype,d:bdToday()});save('rs.don',dl);$('dn').value='';$('da').value='';renderZakat()};
$('dl').onclick=e=>{const b=e.target.closest('[data-dd]');if(b){save('rs.don',load('rs.don',[]).filter(x=>x.id!=b.dataset.dd));renderZakat()}};

/* ---------- ট্র্যাকার ---------- */
let kSel=null;
function renderTrack(){
  const trk=load('rs.trk',{}),rz=rozaOf(bdToday());if(kSel===null)kSel=rz>=1&&rz<=30?rz:1;
  $('kR').textContent=bn(Object.values(trk).filter(x=>x.r).length)+'/৩০';$('kT').textContent=bn(Object.values(trk).filter(x=>x.t).length)+'/৩০';
  $('kd').innerHTML=Array.from({length:30},(_,i)=>{const n=i+1,x=trk[n]||{};return `<button data-kd="${n}" class="${n===kSel?'s':x.r?'r':''} ${n===rz?'t':''}" aria-label="${bn(n)} রোজা">${bn(n)}${x.q?`<small>${bn(x.q)}পৃ</small>`:''}</button>`}).join('');
  const x=trk[kSel]||{},st=ramStart();
  $('ked').innerHTML=`<h3>${ord(kSel)} রোজা · ${fdate(st+(kSel-1)*DAY,{day:'numeric',month:'long'})}</h3>
   <div class="row" style="padding:6px 0"><span>রোজা রেখেছি</span><button class="sw" role="switch" aria-checked="${!!x.r}" data-k="r"></button></div>
   <div class="row" style="padding:6px 0"><span>তারাবি পড়েছি</span><button class="sw" role="switch" aria-checked="${!!x.t}" data-k="t"></button></div>
   <label class="f">আজ কুরআন পড়েছি (পৃষ্ঠা)<input type="number" min="0" max="604" id="kq" value="${x.q||''}" inputmode="numeric"></label>`;
  const goal=+load('rs.qg',1),read=Object.values(trk).reduce((a,x)=>a+(+x.q||0),0),tot=604*goal,rem=Math.max(0,tot-read);
  const left=Math.max(1,30-Math.max(0,Math.min(30,rz)-1));
  $('qg').value=goal;$('qpc').textContent=bn(Math.min(100,Math.round(read/tot*100)))+'%';$('qpb').style.width=Math.min(100,read/tot*100)+'%';
  $('qrem').textContent='পড়া হয়েছে '+bn(read)+' পৃষ্ঠা · বাকি '+bn(rem)+' পৃষ্ঠা, '+bn(left)+' দিন';
  $('qday').textContent=rem?'প্রতিদিন '+bn(Math.ceil(rem/left))+' পৃষ্ঠা':'খতম পূর্ণ ✓';
}
$('kd').onclick=e=>{const b=e.target.closest('[data-kd]');if(b){kSel=+b.dataset.kd;renderTrack()}};
$('ked').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const trk=load('rs.trk',{});const x=trk[kSel]||{};x[b.dataset.k]=!x[b.dataset.k];trk[kSel]=x;save('rs.trk',trk);renderTrack()});
$('ked').addEventListener('change',e=>{if(e.target.id!=='kq')return;const trk=load('rs.trk',{});const x=trk[kSel]||{};x.q=Math.max(0,Math.min(604,+e.target.value||0));trk[kSel]=x;save('rs.trk',trk);renderTrack()});
$('qg').onchange=e=>{save('rs.qg',+e.target.value);renderTrack()};

/* ---------- কাছের মসজিদ ---------- */
const hav=(a,b,c,d)=>{const x=sin((c-a)/2)**2+cos(a)*cos(c)*sin((d-b)/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const kmTxt=d=>bn(d<1?Math.round(d*1000)+' মিটার':d.toFixed(1)+' কিমি');
let lmap=null,mlayer=null;
function renderMosque(){}
function loadLeaflet(){return new Promise((ok,no)=>{if(window.L)return ok();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';s.onload=()=>ok();s.onerror=no;document.head.appendChild(s)})}
async function showMap(la,lo,list){
  try{await loadLeaflet()}catch{return}
  $('map').hidden=false;
  if(!lmap){lmap=L.map('map',{zoomControl:true});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(lmap)}
  if(mlayer)mlayer.remove();mlayer=L.layerGroup().addTo(lmap);
  L.circleMarker([la,lo],{radius:9,color:'#fff',weight:3,fillColor:'#2f6fdb',fillOpacity:1}).addTo(mlayer).bindPopup('আপনি এখানে');
  list.forEach((m,i)=>L.circleMarker([m.a,m.b],{radius:i?8:11,color:'#f5c86a',weight:2,fillColor:i?'#0b6e48':'#e11d48',fillOpacity:1}).addTo(mlayer).bindPopup(`<b>${bn(i+1)}. ${esc(m.n)}</b><br>${kmTxt(m.d)}`));
  const b=L.latLngBounds([[la,lo],...list.slice(0,8).map(m=>[m.a,m.b])]);lmap.fitBounds(b,{padding:[30,30],maxZoom:17});setTimeout(()=>lmap.invalidateSize(),100);
}
$('locb').onclick=()=>{
  const ml=$('ml');ml.innerHTML='<li class="mut">লোকেশন খোঁজা হচ্ছে…</li>';
  const fb=msg=>{ml.innerHTML=`<li class="mut">${esc(msg)}</li><li><span>Google Maps-এ কাছের মসজিদ</span><a class="go sm" href="https://www.google.com/maps/search/mosque+near+me" target="_blank" rel="noopener">খুলুন</a></li>`};
  if(!navigator.geolocation)return fb('এখানে লোকেশন পাওয়া যাচ্ছে না।');
  navigator.geolocation.getCurrentPosition(async p=>{
    const la=p.coords.latitude,lo=p.coords.longitude;ml.innerHTML='<li class="mut">মসজিদ খোঁজা হচ্ছে…</li>';
    const q=`[out:json][timeout:25];(nwr["amenity"="place_of_worship"]["religion"="muslim"](around:2000,${la},${lo}););out center 80;`;
    try{
      const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}});
      const j=await r.json();
      const m=j.elements.map(e=>{const a=e.lat??e.center?.lat,b=e.lon??e.center?.lon;return{n:e.tags?.['name:bn']||e.tags?.name||'নামবিহীন মসজিদ',a,b,d:hav(la,lo,a,b)}}).filter(x=>x.a).sort((x,y)=>x.d-y.d).slice(0,20);
      if(!m.length)return fb('২ কিমির মধ্যে ম্যাপে কোনো মসজিদ পাওয়া যায়নি।');
      save('rs.near',{n:m[0].n,d:kmTxt(m[0].d)});
      ml.innerHTML=m.map((x,i)=>`<li><span><b>${bn(i+1)}. ${esc(x.n)}</b><br><span class="mut">${kmTxt(x.d)} · হেঁটে ~${bn(Math.max(1,Math.round(x.d*12)))} মিনিট</span></span><a class="go sm" href="https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${x.a},${x.b}" target="_blank" rel="noopener">রাস্তা</a></li>`).join('');
      showMap(la,lo,m);
    }catch{fb('মসজিদের তালিকা আনা গেল না (ইন্টারনেট সংযোগ দেখুন)।')}
  },()=>fb('লোকেশনের অনুমতি পাওয়া যায়নি। ফোনের সেটিংসে লোকেশন চালু করুন।'),{enableHighAccuracy:true,timeout:15000});
};

/* ---------- কিবলা ---------- */
const KL=21.4225,KG=39.8262;let qb=0;
function renderQibla(){
  qb=fa(atan2(sin(KG-set.lng),cos(set.lat)*tan(KL)-sin(set.lat)*cos(KG-set.lng)));
  $('qdeg').textContent=bn(Math.round(qb))+'°';$('qsub').textContent='📍 '+set.place+' থেকে কাবার দিক';
  $('qdist').textContent='প্রায় '+bn(Math.round(hav(set.lat,set.lng,KL,KG)).toLocaleString('en-IN'))+' কিমি';
  $('ndl').style.transform=`rotate(${qb+180}deg)`;
  let k=$('cmp').querySelector('.kb');if(!k){k=document.createElement('b');k.className='kb';k.textContent='🕋';$('cmp').appendChild(k)}
  k.style.left=(50+40*sin(qb))+'%';k.style.top=(50-40*cos(qb))+'%';k.style.transform='translate(-50%,-50%)';
}
$('qon').onclick=async()=>{
  try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted')return toast('কম্পাসের অনুমতি পাওয়া যায়নি')}}catch{}
  let got=false;
  const h=e=>{let hd=e.webkitCompassHeading;if(hd==null&&e.alpha!=null)hd=360-e.alpha;if(hd==null)return;got=true;$('cmp').style.transform=`rotate(${-hd}deg)`;
    const diff=Math.abs(((qb-hd)+540)%360-180);$('qmsg').textContent=diff<5?'✓ আপনি কিবলামুখী':'ফোন ঘুরিয়ে সোনালি কাঁটা উপরের দিকে আনুন ('+bn(Math.round(diff))+'° বাকি)';if(diff<3)try{navigator.vibrate&&navigator.vibrate(30)}catch{}};
  window.addEventListener('ontouchstart' in window&&'ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation',h);
  if('ondeviceorientationabsolute' in window)window.addEventListener('deviceorientationabsolute',h);
  setTimeout(()=>{if(!got)$('qmsg').textContent='এই ডিভাইসে কম্পাস সেন্সর পাওয়া যায়নি। উত্তর দিক থেকে ঘড়ির কাঁটার দিকে '+bn(Math.round(qb))+'° ঘুরলে কিবলা।'},2500);
};

/* ---------- অ্যালার্ম সেটিংস ---------- */
const ALS=[['wake','সেহরির জন্য জাগাও'],['sEnd','সেহরি শেষের ১০ মিনিট আগে'],['iPre','ইফতারের ৫ মিনিট আগে'],['iftar','ইফতারের সময়'],['fajr','ফজরের আজান'],['dhuhr','যোহরের আজান'],['asr','আসরের আজান'],['maghrib','মাগরিবের আজান'],['isha','এশার আজান']];
function renderAlarm(){
  $('al').innerHTML=`<div class="row" style="padding:10px 2px"><b>সব অ্যালার্ম</b><button class="sw" role="switch" aria-checked="${set.master}" data-al="master"></button></div>`+ALS.map(([k,l])=>`<div class="row" style="padding:10px 2px;border-top:1px solid var(--line)"><span>${l}${k==='wake'?` <span class="mut">(${bn(set.wake)} মিনিট আগে)</span>`:''}</span><button class="sw" role="switch" aria-checked="${!!set.al[k]}" data-al="${k}"></button></div>`).join('');
  $('wk').value=set.wake;$('sa').value=set.sAdj;$('ia').value=set.iAdj;$('snd').value=set.snd;
}
$('al').onclick=e=>{const b=e.target.closest('[data-al]');if(!b)return;const k=b.dataset.al;if(k==='master')set.master=!set.master;else set.al[k]=!set.al[k];saveSet();renderAlarm();renderMaster();unlockAudio();askPerm()};
$('wk').onchange=e=>{set.wake=Math.max(10,Math.min(120,+e.target.value||45));saveSet();renderAlarm()};
$('sa').onchange=e=>{set.sAdj=Math.max(-15,Math.min(15,+e.target.value||0));saveSet();tcache.clear();renderAll()};
$('ia').onchange=e=>{set.iAdj=Math.max(-15,Math.min(15,+e.target.value||0));saveSet();tcache.clear();renderAll()};
$('snd').onchange=e=>{set.snd=e.target.value;saveSet()};
$('test').onclick=()=>{if(NATIVE){NATIVE.test();toast('নোটিফিকেশন বারে পরীক্ষা অ্যালার্ম দেখুন');return}unlockAudio();ring({name:'পরীক্ষা অ্যালার্ম',sub:'এভাবেই সেহরি-ইফতারে অ্যালার্ম বাজবে',key:'test'})};
function renderMaster(){$('master').setAttribute('aria-checked',set.master)}
$('master').onclick=()=>{set.master=!set.master;saveSet();renderMaster();unlockAudio();askPerm()};

/* ---------- শব্দ ও অ্যালার্ম ---------- */
let ac=null,loop=null;
function unlockAudio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}}
document.addEventListener('pointerdown',unlockAudio,{once:true});
function tone(kind){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=kind==='soft'?'sine':'square';o.frequency.value=kind==='soft'?660:880;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(kind==='soft'?.3:.12,t+.02);g.gain.linearRampToValueAtTime(0,t+.4);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.45)}
function startSound(){stopSound();if(set.snd==='none')return;let i=0;loop=setInterval(()=>{if(i++%4<2)tone(set.snd)},320);setTimeout(stopSound,60000)}
function stopSound(){clearInterval(loop);loop=null}
let swReg=null,current=null;
async function notify(title,body,tag){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  const opt={body,tag,icon:ICON,badge:ICON,vibrate:[400,150,400,150,800],requireInteraction:true,renotify:true};
  try{if(swReg)await swReg.showNotification(title,{...opt,actions:[{action:'done',title:'ঠিক আছে'},{action:'snooze',title:'৫ মিনিট পরে'}]});else new Notification(title,opt)}catch{}
}
const ICON=document.querySelector('link[rel=apple-touch-icon]')?.href||'';
function ring(a){current=a;$('at').textContent=hm(Date.now());$('an').textContent=a.name;$('as').textContent=a.sub;$('alarm').classList.add('show');startSound();try{navigator.vibrate&&navigator.vibrate([400,150,400,150,800])}catch{};notify('🌙 '+a.name,a.sub,a.key)}
function closeAlarm(){stopSound();$('alarm').classList.remove('show');current=null}
function snooze(a){const z=load('rs.snz',[]);z.push({...a,at:Date.now()+5*60000});save('rs.snz',z)}
$('ad').onclick=closeAlarm;$('az').onclick=()=>{if(current)snooze(current);closeAlarm()};
let fired=load('rs.fired',{});
function events(td=bdToday()){
  const T=times(td),rz=rozaOf(td),inR=rz>=1&&rz<=31,T2=times(td+DAY),ev=[];
  if(inR||rozaOf(td+DAY)===1){
    if(set.al.wake){ev.push({k:'wake',at:T.sehri-set.wake*60000,name:'সেহরির সময় হয়েছে',sub:'সেহরি শেষ হবে '+hm(T.sehri)+'-এ'})}
    if(set.al.sEnd)ev.push({k:'sEnd',at:T.sehri-10*60000,name:'সেহরি শেষ হতে ১০ মিনিট',sub:'সেহরি শেষ '+hm(T.sehri)});
    if(set.al.iPre)ev.push({k:'iPre',at:T.iftar-5*60000,name:'ইফতারের ৫ মিনিট বাকি',sub:'ইফতার '+hm(T.iftar)});
    if(set.al.iftar)ev.push({k:'iftar',at:T.iftar,name:'ইফতারের সময় হয়েছে',sub:'আল্লাহুম্মা লাকা সুমতু ওয়া আলা রিযকিকা আফতারতু'});
  }
  for(const [k,l] of PR)if(set.al[k]&&!(k==='maghrib'&&set.al.iftar&&inR))ev.push({k,at:T[k],name:l+'-এর ওয়াক্ত',sub:'নামাজের সময় হয়েছে · '+hm(T[k])});
  return ev;
}
/* অ্যান্ড্রয়েড অ্যাপে: ফোনের নিজের অ্যালার্মে আগামী ২০ দিনের সব সময় বসানো, অ্যাপ বন্ধ থাকলেও বাজবে */
function nativeSched(){if(!NATIVE)return;const out=[],td=bdToday();
  if(set.master)for(let d=0;d<20;d++)for(const e of events(td+d*DAY))if(e.at>Date.now())out.push({id:e.k+'@'+e.at,at:e.at,title:'🌙 '+e.name,body:e.sub,loud:e.k==='wake'});
  out.sort((a,b)=>a.at-b.at);try{NATIVE.schedule(JSON.stringify(out))}catch{}}
function check(){
  if(NATIVE)return;
  const now=Date.now(),td=bdToday();if(fired.day!==td)fired={day:td};
  if(set.master)for(const e of events()){const id=e.k+'@'+e.at;if(now>=e.at&&!fired[id]){fired[id]=1;if(now-e.at<120000)ring({name:e.name,sub:e.sub,key:id})}}
  const z=load('rs.snz',[]),due=z.filter(a=>a.at<=now);if(due.length){save('rs.snz',z.filter(a=>a.at>now));due.forEach(a=>ring({...a,sub:'স্নুজ শেষ · '+a.sub}))}
  save('rs.fired',fired);
}
async function askPerm(){try{if('Notification' in window&&Notification.permission==='default')await Notification.requestPermission()}catch{};permUI()}
function permUI(){const b=$('perm');if(NATIVE){b.hidden=true;$('warn').hidden=true;return}b.hidden=!('Notification' in window)||Notification.permission!=='default';
  const w=[];const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),sa=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  if(!('Notification' in window))w.push(ios&&!sa?'আইফোনে নোটিফিকেশন পেতে Safari-র Share → "Add to Home Screen" দিয়ে অ্যাপটি যোগ করে সেখান থেকে খুলুন।':'এখানে নোটিফিকেশন চলে না; অ্যাপ খোলা থাকলে স্ক্রিনে অ্যালার্ম বাজবে।');
  else if(Notification.permission==='denied')w.push('নোটিফিকেশন ব্লক করা আছে। ব্রাউজারের সাইট সেটিংস থেকে Allow করুন।');
  $('warn').hidden=!w.length;$('warn').textContent=w.join(' ')}
$('perm').onclick=async()=>{unlockAudio();await askPerm();notify('ইবাদত চালু হয়েছে','এভাবেই সেহরি-ইফতারের নোটিফিকেশন আসবে','test')};

/* ---------- ক্যালেন্ডার ফাইল ---------- */
$('ics').onclick=()=>{
  const st=ramStart(),p=n=>String(n).padStart(2,'0');
  const f=ms=>{const t=new Date(ms+TZ*HR);return t.getUTCFullYear()+p(t.getUTCMonth()+1)+p(t.getUTCDate())+'T'+p(t.getUTCHours())+p(t.getUTCMinutes())+'00'};
  const ev=[];for(let i=0;i<30;i++){const T=times(st+i*DAY);
    ev.push(['BEGIN:VEVENT','UID:sehri'+i+'@ibadat','DTSTAMP:'+f(Date.now()),'DTSTART;TZID=Asia/Dhaka:'+f(T.sehri-set.wake*60000),'DURATION:PT15M','SUMMARY:সেহরি ('+(i+1)+' রোজা) শেষ '+hm(T.sehri).replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:সেহরি','TRIGGER:PT0M','END:VALARM','END:VEVENT'].join('\r\n'));
    ev.push(['BEGIN:VEVENT','UID:iftar'+i+'@ibadat','DTSTAMP:'+f(Date.now()),'DTSTART;TZID=Asia/Dhaka:'+f(T.iftar),'DURATION:PT15M','SUMMARY:ইফতার ('+(i+1)+' রোজা)','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:ইফতার','TRIGGER:PT0M','END:VALARM','END:VEVENT'].join('\r\n'))}
  const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ibadat//BN','CALSCALE:GREGORIAN',...ev,'END:VCALENDAR'].join('\r\n');
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download='ibadat-sehri-iftar.ics';document.body.appendChild(a);a.click();a.remove();toast('ফাইলটি খুললে ফোনের ক্যালেন্ডারে যোগ হবে')}catch{toast('এখানে ডাউনলোড চলছে না')}
};

/* ---------- শেয়ার কার্ড ---------- */
async function renderShare(){
  const c=$('cv'),x=c.getContext('2d'),W=1080,td=bdToday(),T=times(td),rz=rozaOf(td);
  try{await Promise.all([document.fonts.load('700 120px "Hind Siliguri"'),document.fonts.load('700 50px Amiri')])}catch{}
  let g=x.createLinearGradient(0,0,W,W);g.addColorStop(0,'#0b6e48');g.addColorStop(.6,'#03241a');g.addColorStop(1,'#7a0f2a');x.fillStyle=g;x.fillRect(0,0,W,W);
  x.strokeStyle='rgba(245,200,106,.08)';x.lineWidth=2;for(let i=0;i<W;i+=90)for(let j=0;j<W;j+=90){x.beginPath();x.moveTo(i+45,j+10);x.lineTo(i+55,j+35);x.lineTo(i+80,j+45);x.lineTo(i+55,j+55);x.lineTo(i+45,j+80);x.lineTo(i+35,j+55);x.lineTo(i+10,j+45);x.lineTo(i+35,j+35);x.closePath();x.stroke()}
  x.strokeStyle='#f5c86a';x.lineWidth=6;x.strokeRect(36,36,W-72,W-72);x.lineWidth=2;x.strokeRect(54,54,W-108,W-108);
  x.fillStyle='#f5c86a';x.beginPath();x.arc(860,230,120,0,7);x.fill();x.fillStyle='#08452f';x.beginPath();x.arc(910,190,110,0,7);x.fill();
  [[700,0,150],[780,0,90]].forEach(([lx,ly,len])=>{x.strokeStyle='#f5c86a';x.lineWidth=3;x.beginPath();x.moveTo(lx,ly+54);x.lineTo(lx,len);x.stroke();x.fillStyle='rgba(245,200,106,.3)';x.strokeStyle='#f5c86a';x.beginPath();x.ellipse(lx,len+45,26,45,0,0,7);x.fill();x.stroke();x.fillStyle='#ffe9a8';x.beginPath();x.arc(lx,len+45,10,0,7);x.fill()});
  x.textAlign='left';x.fillStyle='#d9efe4';x.font='500 40px "Hind Siliguri"';x.fillText(hijriText(td)+' · '+set.place,100,150);
  const inR=rz>=1&&rz<=30;
  x.font='700 150px "Hind Siliguri"';x.fillStyle='#fff';
  if(inR){x.fillText('আজ',100,400);const w=x.measureText('আজ ').width;g=x.createLinearGradient(0,260,0,420);g.addColorStop(0,'#fff4cc');g.addColorStop(.5,'#f5c86a');g.addColorStop(1,'#b8801f');x.fillStyle=g;x.fillText(ord(rz),100+w,400);x.fillStyle='#fff';x.fillText('রোজা',100,560)}
  else if(rz<1){x.font='700 96px "Hind Siliguri"';x.fillText('রমজান আসতে',100,380);x.fillStyle='#f5c86a';x.fillText('আর '+bn(1-rz)+' দিন',100,520)}
  else{x.fillText('ঈদ মোবারক',100,450)}
  x.fillStyle='#d9efe4';x.font='500 40px "Hind Siliguri"';x.fillText('সেহরি শেষ',100,680);x.fillText('ইফতার',470,680);
  x.fillStyle='#fff';x.font='700 96px "Hind Siliguri"';x.fillText(hm(T.sehri),100,790);x.fillText(hm(T.iftar),470,790);
  x.textAlign='center';x.fillStyle='#f5c86a';x.font='700 46px Amiri';x.fillText('اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ',W/2,890);
  x.fillStyle='#e11d48';x.fillRect(54,940,W-108,86);x.fillStyle='#fff';x.font='700 38px "Hind Siliguri"';x.fillText('ইবাদত  ✦  MD JAHID HASAN',W/2,996);
  try{$('cimg').src=c.toDataURL('image/png')}catch{}
}
const cardBlob=()=>new Promise(r=>$('cv').toBlob(r,'image/png'));
$('shr').onclick=async()=>{if(NATIVE){NATIVE.shareImage($('cv').toDataURL('image/png'));return}try{const b=await cardBlob(),f=new File([b],'ibadat.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:'ইবাদত'});return}}catch(e){if(e&&e.name==='AbortError')return}toast('এই ব্রাউজারে সরাসরি শেয়ার হচ্ছে না; ছবি সেভ করে শেয়ার করুন')};
$('sav').onclick=async()=>{if(NATIVE){NATIVE.saveImage($('cv').toDataURL('image/png'));return}try{const b=await cardBlob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ibadat-card.png';document.body.appendChild(a);a.click();a.remove()}catch{toast('ছবিতে লম্বা চাপ দিয়ে সেভ করুন')}};

/* ---------- ড্রয়ার ও থিম ---------- */
const DL=[['◷','আজকের সময়','today'],['▦','ক্যালেন্ডার','calendar'],['✦','দোয়া','dua'],['📍','কাছের মসজিদ','mosque'],['✓','রোজা ও কুরআন ট্র্যাকার','tracker'],['৳','যাকাত, ফিতরা ও দান','zakat'],['◎','ডিজিটাল তাসবিহ','tasbih'],['★','আল্লাহর ৯৯ নাম','names'],['📖','নামাজ শিক্ষা','learn'],['🕌','নামাজের ওয়াক্ত ও রাকাত','namaz'],['🧭','কিবলা কম্পাস','qibla'],['⏰','অ্যালার্ম সেটিংস','alarm'],['↗','শেয়ার কার্ড','share']];
$('dl2').innerHTML=DL.map(d=>`<a href="#${d[2]}"><i>${d[0]}</i>${d[1]}</a>`).join('');
function closeDrawer(){$('drw').classList.remove('open')}
document.addEventListener('click',e=>{if(e.target.closest('[data-menu]'))$('drw').classList.add('open');if(e.target.closest('#drw .dim'))closeDrawer()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDrawer();closeDlg()}});
function applyTheme(t){document.documentElement.dataset.pal=t;save('rs.theme',t);$$('[data-th]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.th===t));
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content={em:'#053a27',gr:'#0a5c3e',bl:'#123a7a'}[t];if(page==='share')renderShare()}
$$('[data-th]').forEach(b=>b.onclick=()=>applyTheme(b.dataset.th));
applyTheme(load('rs.theme','em'));

/* ---------- চলমান নাম ---------- */
const item='<i>MD JAHID HASAN</i>'.repeat(4);$('mq').innerHTML=item+item;

/* ---------- সার্ভিস ওয়ার্কার ---------- */
(async()=>{try{if(!NATIVE&&'serviceWorker' in navigator&&location.protocol.startsWith('http')){swReg=await navigator.serviceWorker.register('/sw.js');
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.action==='snooze'&&current)snooze(current);if(e.data)closeAlarm()})}}catch{swReg=null}})();

/* ---------- শুরু ---------- */
fillDist();renderMaster();permUI();route();renderToday();check();nativeSched();if(NATIVE)$('ics').style.display='none';
setInterval(()=>{if(page==='today')renderToday();check()},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderToday();check();nativeSched()}});
}
