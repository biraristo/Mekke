/* Rıhle++ — Hicaz haritası (bölgeler arası geçiş ekranı).
   3B dünyadan bağımsızdır: sayfa açılır açılmaz gösterilebilir, arazi verisi arkada yüklenirken.
   Her bölge ayrı bir dünyadır; yolculuk sayfayı o bölgenin verisiyle yeniden açar (?bolge=…&yer=…&gel=1).
   Uygulama (app.js) yüklenince HICAZ_EKRAN.bagla({...}) ile gezi noktalarını, goTo'yu ve ihram durumunu verir.
   Metinler icerik/bolgeler.js'tedir; harita resmi ve yollar tools/terrain/06_hicaz.py ile üretilir. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const B=globalThis.MEKKE_BOLGELER,HC=typeof HICAZ!=='undefined'?HICAZ:globalThis.HICAZ;   // data/hicaz.js 'const' ile tanımlar
if(!B||!HC||!$('hicaz')){globalThis.HICAZ_EKRAN=null;return}
const QS=new URLSearchParams(location.search||'');
let here=String(globalThis.__MEKKE_BOLGE__||QS.get('bolge')||'mekke').toLowerCase();if(!B.bolgeler[here])here='mekke';
const hm=HC.harita,Y=B.yerler,byId=Object.fromEntries(Y.map(y=>[y.id,y])),BG=B.bolgeler;
const TUR={sehir:'Şehir',antik:'Antik kent',mikat:'Mîkat',harem:'Harem sınırı',durak:'Yol durağı',savas:'Savaş ve seriyye',olay:'Olay yeri',mescit:'Mescit',dag:'Dağ',vadi:'Vadi',kuyu:'Kuyu ve su başı',panayir:'Panayır',liman:'Liman'};
const ETK={olculmus:'yeri ölçülmüş',kaynakta:'kaynakta geçen yer',yaklasik:'yeri yaklaşık'};
const ONC={sehir:80,antik:70,mikat:60,savas:50,olay:45,panayir:42,harem:40,liman:38,dag:36,mescit:35,durak:30,vadi:28,kuyu:25};
// önem: 1 açılışta görünür (3B bölgeler), 2-3-4 yaklaştıkça açılır
const ONEM={sehir:2,antik:2,mikat:2,savas:2,liman:3,panayir:3,harem:3,olay:3,durak:3,dag:3,vadi:3,mescit:4,kuyu:4};
const onemOf=y=>y.bolge&&y.id===y.bolge?1:(y.onem||ONEM[y.tur]||3);
const KR=hm.karo||null;
const U=(lat,lon)=>[(lon-hm.lon0)/(hm.lon1-hm.lon0)*hm.px,(hm.lat1-lat)/(hm.lat1-hm.lat0)*hm.pz];
const pp=pts=>pts.map(([a,o])=>U(a,o).map(v=>v.toFixed(1)).join(',')).join(' ');
const KMPX=(hm.lat1-hm.lat0)*110.6/hm.pz;   // resim pikseli başına km
let ctx={P:[],goTo:null,toast:null,ihram:()=>false,hazir:false};
let built=false,cur=null,intro=false,onKapat=null,bekleyenYer=null;
const gizli=new Set();   // lejantta kapatılan türler
if($('bolgeAd'))$('bolgeAd').textContent=BG[here].ad;

/* ---- iki yer arasındaki yol: aynı yol hattındalarsa o hattın parçası, değilse düz çizgi (×1.25) ---- */
function pathBetween(a,b){const A=byId[a],Bp=byId[b];
  for(const [k,r] of Object.entries(B.yollar)){const ids=r.nokta.filter(n=>typeof n==='string'),ia=ids.indexOf(a),ib=ids.indexOf(b);if(ia<0||ib<0||!HC.yollar[k])continue;
    const pts=HC.yollar[k].pts,near=y=>{let bi=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-y.lat,(p[1]-y.lon)*hm.kx);if(d<bd){bd=d;bi=i}});return bi};
    const i0=near(A),i1=near(Bp),seg=i0<=i1?pts.slice(i0,i1+1):pts.slice(i1,i0+1).reverse();
    const st=(ia<=ib?ids.slice(ia,ib+1):ids.slice(ib,ia+1).reverse()).map(n=>byId[n]).filter(Boolean);return{pts:[[A.lat,A.lon],...seg,[Bp.lat,Bp.lon]],stops:st,yol:true}}
  const pts=[];for(let t=0;t<=20;t++)pts.push([A.lat+(Bp.lat-A.lat)*t/20,A.lon+(Bp.lon-A.lon)*t/20]);return{pts,stops:[A,Bp],yol:false}}
function rota(from,to){const R=pathBetween(from,to),pts=R.pts,f=R.yol?1:1.25;
  const dist=[0];for(let i=1;i<pts.length;i++)dist.push(dist[i-1]+Math.hypot((pts[i][0]-pts[i-1][0])*110.6,(pts[i][1]-pts[i-1][1])*111.3*hm.kx));
  R.L=dist[dist.length-1]*f;R.sd=R.stops.map(y=>{let b=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-y.lat,(p[1]-y.lon)*hm.kx);if(d<bd){bd=d;b=i}});return dist[b]*f});
  R.gun=Math.max(1,Math.round(R.L/(B.kervanKmGun||40)));return R}
const gunYazi=g=>g<=1?'bir günden az':(g-1)+'–'+(g+1)+' gün';
function uzaklik(to){if(to===here)return'Buradasın';const R=rota(here,to);return(R.yol?'≈ ':'kuş uçuşu ≈ ')+(Math.round(R.L/5)*5)+' km · kervanla '+gunYazi(R.gun)}

/* ---- görünüm: kaydırma ve yakınlaştırma (resim pikseli → ekran: tx + x·s) ---- */
let s=1,tx=0,ty=0,fitS=1,fullS=1,anim=null,maxS=2.5;
const W=()=>$('hzWrap').clientWidth||800,Hh=()=>$('hzWrap').clientHeight||600;
// harita resmi ekranı kaplıyorsa kenarı dışarı taşmaz (boşluk görünmez); küçükse ortalanır
function clampV(){const w=W(),h=Hh(),mw=hm.px*s,mh=hm.pz*s;
  tx=mw<=w?(w-mw)/2:Math.min(Math.max(tx,w-mw),0);ty=mh<=h?(h-mh)/2:Math.min(Math.max(ty,h-mh),0)}
// açılış görünümü: 3B bölgelerin hepsini kapsayan alan; en uzak görünüm: bütün resim
const BNDS=(()=>{const q=Object.keys(BG).map(k=>byId[k]).filter(Boolean).map(y=>U(y.lat,y.lon));const xs=q.map(v=>v[0]),zs=q.map(v=>v[1]);
  return[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]})();
function fit(){const w=W(),h=Hh(),bw=BNDS[2]-BNDS[0],bh=BNDS[3]-BNDS[1];fullS=Math.max(w/hm.px,h/hm.pz);   // en uzak görünüm de ekranı doldurur: haritanın dışı hiç görünmez
  fitS=Math.max(fullS,Math.min((w-Math.min(200,w*0.36))/bw,(h-Math.min(110,h*0.14))/bh));
  s=fitS;tx=w/2-(BNDS[0]+BNDS[2])/2*s;ty=h/2-(BNDS[1]+BNDS[3])/2*s;apply()}
function zoomAt(k,cx,cy){const ns=Math.min(Math.max(s*k,fullS),maxS);tx=cx-(cx-tx)*ns/s;ty=cy-(cy-ty)*ns/s;s=ns;apply()}
function flyTo(lat,lon,ns,ms){const [x,z]=U(lat,lon),w=W(),h=Hh(),s0=s,x0=tx,y0=ty;ns=Math.min(Math.max(ns||s,fullS),maxS);
  const kart=!$('hzCard').hidden&&innerWidth<760?110:0;   // telefonda kart alttan örter; hedefi biraz yukarı al
  const yan=!$('hzCard').hidden&&innerHeight<500?-Math.min(170,w*0.25):0;   // yatay telefonda kart sağdadır; hedef sola kayar
  const x1=w/2+yan-x*ns,y1=(h-kart)/2-z*ns;const t0=performance.now(),D=ms||550;cancelAnimationFrame(anim);
  const st=now=>{let u=Math.min(1,(now-t0)/D);u=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;s=s0+(ns-s0)*u;tx=x0+(x1-x0)*u;ty=y0+(y1-y0)*u;apply(u<1);if(u<1)anim=requestAnimationFrame(st)};anim=requestAnimationFrame(st)}
function apply(serbest){if(!serbest)clampV();place();ciz()}
/* ---- çizim: ekran boyutunda tek tuval (telefonun belleğini zorlayan dev katman yok).
   Altta genel resim, üstünde ekran çözünürlüğüne uygun düzeyin karoları; ince karo gelene kadar kaba olanlar görünür.
   Yollar, mîkat halkası, Harem ve seçilen rota da tuvale çizilir. ---- */
const karolar=new Map();let cizT=0,genel=null,cizgiler=[],rotaPts=null;
const BP=(lat,lon)=>U(lat,lon);   // resim pikseli
function ciz(){if(cizT)return;cizT=requestAnimationFrame(()=>{cizT=0;cizHemen()})}
function tuval(){const c=$('hzCanvas');if(!c||!c.getContext)return null;const dpr=Math.min(globalThis.devicePixelRatio||1,2),w=W(),h=Hh();
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.style.width=w+'px';c.style.height=h+'px'}
  const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);return{g,w,h,dpr}}
function karoAl(z,x,y){const k=z+'/'+x+'_'+y;let o=karolar.get(k);if(o){o.t=performance.now();return o}
  const im=document.createElement('img');o={im,z,x,y,ok:false,t:performance.now()};im.decoding='async';
  im.onload=()=>{o.ok=true;ciz()};im.onerror=()=>{o.hata=true};im.src=KR.yol+z+'/'+x+'_'+y+'.webp';karolar.set(k,o);
  if(karolar.size>160){const eski=[...karolar.values()].sort((a,b)=>a.t-b.t).slice(0,karolar.size-140);for(const e of eski)karolar.delete(e.z+'/'+e.x+'_'+e.y)}
  return o}
function cizHemen(){if($('hicaz').hidden)return;const T_=tuval();if(!T_)return;const {g,w,h,dpr}=T_;
  // zemin: batı deniz, doğu çöl
  g.fillStyle='#4e7489';g.fillRect(0,0,w/2,h);g.fillStyle='#cdb287';g.fillRect(w/2,0,w/2,h);
  const gx0=Math.max(0,-tx/s),gy0=Math.max(0,-ty/s),gx1=Math.min(hm.px,(w-tx)/s),gy1=Math.min(hm.pz,(h-ty)/s);
  if(genel&&genel.complete&&genel.naturalWidth){const kx=genel.naturalWidth/hm.px,kz=genel.naturalHeight/hm.pz;
    g.imageSmoothingQuality='high';g.drawImage(genel,gx0*kx,gy0*kz,(gx1-gx0)*kx,(gy1-gy0)*kz,tx+gx0*s,ty+gy0*s,(gx1-gx0)*s,(gy1-gy0)*s)}
  if(KR){let z=KR.z-Math.max(0,Math.floor(Math.log2(1/(s*dpr))));z=Math.max(0,Math.min(KR.z,z));
    const tiles=(zz)=>{const f=2**(KR.z-zz),TS=KR.t*f,r=[];
      for(let y=Math.max(0,Math.floor(gy0/TS));y<=Math.min(Math.ceil(hm.pz/TS)-1,Math.floor(gy1/TS));y++)for(let x=Math.max(0,Math.floor(gx0/TS));x<=Math.min(Math.ceil(hm.px/TS)-1,Math.floor(gx1/TS));x++)r.push([x,y,TS]);return r};
    const iste=tiles(z);for(const [x,y] of iste)karoAl(z,x,y);
    // yedek: kaba düzeylerden önbellekte olanlar
    for(let zz=Math.max(0,z-3);zz<=z;zz++)for(const [x,y,TS] of (zz===z?iste:tiles(zz))){const o=karolar.get(zz+'/'+x+'_'+y);if(o&&o.ok)g.drawImage(o.im,tx+x*TS*s,ty+y*TS*s,TS*s+0.6,TS*s+0.6)}}
  // çizgiler
  const r=s/fitS,duz=r<1.3?1:r<2.6?2:r<5?3:4;
  const yolCiz=(pts,kapali)=>{g.beginPath();pts.forEach(([x,z],i)=>{const X=tx+x*s,Y=ty+z*s;i?g.lineTo(X,Y):g.moveTo(X,Y)});if(kapali)g.closePath()};
  g.lineJoin='round';g.lineCap='round';
  for(const c of cizgiler){if(c.duz>duz)continue;yolCiz(c.p,c.kapali);
    if(c.tur==='nehir'){g.setLineDash([]);g.strokeStyle='rgba(120,150,70,.28)';g.lineWidth=Math.max(5,Math.min(14,s*500));g.stroke();g.strokeStyle='#4f88a6';g.lineWidth=Math.max(1.6,Math.min(4,s*60));g.stroke();continue}
    if(c.tur==='harem'){g.fillStyle='rgba(95,179,166,.18)';g.fill();g.setLineDash([4,3]);g.strokeStyle='#3d8f83';g.lineWidth=1.6;g.stroke()}
    else if(c.tur==='mikat'){g.setLineDash([2,5]);g.strokeStyle='rgba(63,154,99,.9)';g.lineWidth=1.8;g.stroke()}
    else{g.setLineDash([]);g.strokeStyle='rgba(255,246,224,.8)';g.lineWidth=5;g.stroke();if(c.tem){g.setLineDash([6,5]);g.strokeStyle='#8a4f9e'}else g.strokeStyle='#7a4e2a';g.lineWidth=2.2;g.stroke()}}
  g.setLineDash([]);
  if(rotaPts){yolCiz(rotaPts);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=7;g.stroke();g.strokeStyle='#ffb938';g.lineWidth=5;g.stroke()}}
/* ---- iğneler: ekranda sabit boyutlu; çakışan adlar gizlenir (önemliler önce) ---- */
let pins=[],adlar=[];
function place(){const w=W(),h=Hh(),rects=[];
  // düğmelerin altına yazı düşmesin
  const wr=$('hzWrap').getBoundingClientRect?$('hzWrap').getBoundingClientRect():null;
  if(wr)for(const id of ['hzZoom','hzNorth','hzInfo','hzScale']){const e=id==='hzZoom'?document.querySelector&&document.querySelector('#hicaz .hzZoom'):$(id);
    if(e&&e.getBoundingClientRect&&e.offsetParent!==null){const b=e.getBoundingClientRect();if(b.width)rects.push([b.left-wr.left-4,b.top-wr.top-4,b.right-wr.left+4,b.bottom-wr.top+4])}}
  for(const a of adlar){const [x,z]=U(a.lat,a.lon);a.el.style.transform='translate('+(tx+x*s).toFixed(1)+'px,'+(ty+z*s).toFixed(1)+'px) translate(-50%,-50%)'}
  const gor=[],r=s/fitS,duz=r<1.3?1:r<2.6?2:r<5?3:4;$('hicaz').dataset.duz=duz;
  for(const a of adlar)a.el.style.display=(a.onem||2)<=duz+1?'':'none';
  for(const p of pins){const [x,z]=U(p.y.lat,p.y.lon),sx=tx+x*s,sy=ty+z*s,secili=p.el.classList.contains('sec'),
      vis=sx>-40&&sx<w+40&&sy>-30&&sy<h+30&&!(gizli.has(p.y.tur)&&p.onem>1);   // bütün işaretler hep görünür; adlar yer buldukça yazılır
    p.el.style.display=vis?'':'none';if(!vis)continue;p.el.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px)';const kucuk=false;
    gor.push([p,sx,sy,p.b3||p.y.tur==='sehir'])}
  // önce şehirler: yalnız şehir noktalarına bakarak yer bulurlar (3B bölgelerin adı hep yazılır); sonra küçük yerler her şeye bakar
  const nokta=([p,sx,sy,b])=>{const rr=b?7:5;rects.push([sx-rr,sy-rr,sx+rr,sy+rr])};
  gor.filter(g=>g[3]).forEach(nokta);
  const yaz=([p,sx,sy,buyuk])=>{
    if(!p.w){const ow=(p.el.querySelector('.t')||{}).offsetWidth;if(ow>0)p.w=ow}const pw=p.w||p.y.ad.length*(p.b3?9.5:p.y.tur==='sehir'?8.2:6.4);
    // ad için dört yer denenir: sağ, sol, üst, alt; hiçbiri boş değilse yalnız nokta kalır (üstüne gelince ad görünür)
    const bh=p.b3?11:p.y.tur==='sehir'?10:8,go=p.b3?11:p.y.tur==='sehir'?10:7;   // yazının yarı yüksekliği ve noktadan uzaklığı
    const c4=[['',[sx+go,sy-bh,sx+go+pw+2,sy+bh]],['sol',[sx-go-pw-2,sy-bh,sx-go,sy+bh]],['ust',[sx-pw/2,sy-go-2*bh-6,sx+pw/2,sy-go+2]],['alt',[sx-pw/2,sy+go-2,sx+pw/2,sy+go+2*bh+4]]];
    const bos=r=>r[0]>2&&r[2]<w-2&&r[1]>2&&r[3]<h-2&&!rects.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);
    let sec=c4.find(c=>bos(c[1]));if(!sec&&(p.b3||p.on>=1000))sec=c4.find(c=>c[1][0]>2&&c[1][2]<w-2)||c4[0];
    p.el.classList.remove('sol','ust','alt');if(sec&&sec[0])p.el.classList.add(sec[0]);p.el.classList.toggle('nl',!sec);if(sec)rects.push(sec[1])};
  gor.filter(g=>g[3]).forEach(yaz);
  gor.filter(g=>!g[3]).forEach(nokta);gor.filter(g=>!g[3]).forEach(yaz);
  for(const a of adlar){if(a.el.style.display==='none')continue;const [x,z]=U(a.lat,a.lon),sx=tx+x*s,sy=ty+z*s,yw=(a.w||(a.w=a.el.offsetWidth||a.ad.length*12))/2,yh=10,
      r=[sx-yw,sy-yh,sx+yw,sy+yh];if(rects.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))a.el.style.display='none';else rects.push(r)}
  // ölçek çubuğu
  const km=[10,20,50,100,200,300].find(k=>k/KMPX*s>=70)||300,px=km/KMPX*s,sc=$('hzScale');if(sc){sc.firstElementChild.style.width=px.toFixed(0)+'px';sc.lastElementChild.textContent=km+' km'}}

function build(){if(built)return;built=true;
  genel=document.createElement('img');genel.onload=()=>ciz();genel.src='assets/harita/hicaz.jpg';
  const P2=pts=>pts.map(([a,o])=>BP(a,o));cizgiler=[];
  // mîkat halkası: beş mîkatı birleştiren kesik çizgi; Harem: Mekke çevresindeki sınır
  const mk=['zulhuleyfe','cuhfe','yelemlem','karn','zatuirk'].map(i=>byId[i]).filter(Boolean),c=byId.mekke;
  if(mk.length===5){const o=mk.slice().sort((a,b)=>Math.atan2(a.lat-c.lat,a.lon-c.lon)-Math.atan2(b.lat-c.lat,b.lon-c.lon));cizgiler.push({tur:'mikat',duz:2,kapali:true,p:P2(o.map(y=>[y.lat,y.lon]))})}
  const hr=['tenim','cirane','hudeybiye'].map(i=>byId[i]).filter(Boolean);
  if(hr.length===3)cizgiler.push({tur:'harem',duz:2,kapali:true,p:P2([[hr[0].lat,hr[0].lon],[hr[1].lat,hr[1].lon],[21.36,40.0],[21.30,39.86],[hr[2].lat,hr[2].lon]])});
  for(const [k,n] of Object.entries(B.nehirler||{}))cizgiler.push({tur:'nehir',duz:1,p:P2(n)});
  for(const [k,y] of Object.entries(HC.yollar))cizgiler.push({tur:'yol',tem:!!y.temsili,duz:y.temsili?2:1,p:P2(y.pts)});
  // genel bölge adları (deniz, ova, dağlar)
  const ad=$('hzAdlar');ad.innerHTML='';adlar=[];
  for(const a of (B.adlar||[])){const e=document.createElement('div');e.className='ad '+(a.tur||'');e.textContent=a.ad;ad.appendChild(e);adlar.push({...a,el:e})}
  // iğneler
  const pe=$('hzPins');pe.innerHTML='';pins=[];
  for(const y of Y){
    const b3=!!(y.bolge&&y.id===y.bolge),e=document.createElement('button');e.className='pin '+y.tur+(b3?' b3':'')+(y.bolge?' git':'');
    e.innerHTML='<i></i><span class="t"></span>';e.querySelector('.t').textContent=y.ad;
    e.setAttribute('aria-label',y.ad+' · '+(TUR[y.tur]||''));e.onclick=ev=>{ev.stopPropagation();if(surukle)return;card(y,true)};pe.appendChild(e);
    pins.push({y,el:e,b3,onem:onemOf(y),on:(y.bolge===here&&b3?1000:b3?500:0)+(ONC[y.tur]||20)+(5-onemOf(y))*3})}
  pins.sort((a,b)=>b.on-a.on);
  // bölge listesi ve lejant
  liste();lejant();fit()}
function liste(){const L=$('hzList');if(!L)return;L.innerHTML='';
  const ids=[here,...Object.keys(BG).filter(k=>k!==here)];
  for(const k of ids){const R=BG[k],e=document.createElement('button');e.className='hzReg'+(k===here?' here':'');e.dataset.id=k;
    e.innerHTML='<b></b><span></span><em></em>';e.querySelector('b').textContent=R.ad;e.querySelector('span').textContent=R.alt||'';e.querySelector('em').textContent=intro?(k===here?'Açılış bölgesi':'3B gezilebilir'):uzaklik(k);
    e.onclick=()=>{const y=byId[k];if(y)card(y,true)};L.appendChild(e)}}
function lejant(){const L=$('hzLeg');if(!L)return;L.innerHTML='';
  for(const [t,ad] of [['sehir','Şehir'],['antik','Antik kent'],['mikat','Mîkat'],['harem','Harem sınırı'],['savas','Savaş ve seriyye'],['olay','Olay yeri'],['durak','Yol durağı'],['panayir','Panayır'],['dag','Dağ'],['vadi','Vadi'],['kuyu','Kuyu'],['liman','Liman'],['mescit','Mescit']]){
    const e=document.createElement('button');e.className='lg '+t+(gizli.has(t)?' kapali':'');e.textContent=ad;e.setAttribute('aria-pressed',gizli.has(t)?'false':'true');
    e.title=ad+' iğnelerini göster/gizle';e.onclick=()=>{if(gizli.has(t))gizli.delete(t);else gizli.add(t);lejant();place()};L.appendChild(e)}}

function card(y,uc){cur=y;const yil=y.yil?' · '+y.yil:'';$('hzK').textContent=(TUR[y.tur]||'')+yil+(y.etiket?' · '+(ETK[y.etiket]||''):'');$('hzN').textContent=y.ad;
  const R=y.bolge&&BG[y.bolge];let t=y.bilgi||(y.id===y.bolge&&R?R.bilgi:'')||'';
  if(!t&&y.bolge){const p=y.bolge===here?ctx.P.find(q=>q.id===(y.yer||y.id)):null;t=p&&p.text?p.text[0]:(R?R.ad+' bölgesinde; 3B dünyada gezilebilir.':'')}
  $('hzB').textContent=t;$('hzS').textContent=y.kaynak?'Kaynak: '+y.kaynak:'';
  // gerçek konum: Google Haritalar'da aynı koordinat (uydu görünümü); yeri yaklaşık olanlarda uyarı
  const gm=$('hzGmap');if(gm){gm.href='https://www.google.com/maps/@?api=1&map_action=map&center='+y.lat.toFixed(5)+','+y.lon.toFixed(5)+'&zoom='+(y.tur==='sehir'?12:14)+'&basemap=satellite';
    gm.textContent=y.etiket==='yaklasik'?"Google Haritalar'da gör (yaklaşık yer)":"Google Haritalar'da gör";gm.title=y.ad+': '+y.lat.toFixed(4)+'° K, '+y.lon.toFixed(4)+'° D'}
  const g=$('hzGo'),u=$('hzU');
  if(y.bolge){g.hidden=false;const ad=BG[y.bolge].ad;
    g.textContent=y.bolge===here?(intro?(y.yer?'Buradan başla':ad+"'den başla"):(y.yer?'Oraya git':'Buradasın · kapat')):(intro?'Git: '+ad:'Yolculuğa çık: '+ad);
    u.textContent=y.bolge===here?(intro?'':'Bu bölgedesin.'):(intro?ad+' 3B gezilebilir bölge.':'Buradan '+uzaklik(y.bolge)+'.')}
  else{g.hidden=true;u.textContent='Bu yer yalnız haritada (3B değil).'}
  // seçilen yere giden yol vurgulanır
  rotaPts=null;if(!intro&&y.id!==here&&byId[here]){const R2=rota(here,y.bolge&&y.id===y.bolge?y.bolge:y.id);rotaPts=R2.pts.map(([a,o])=>BP(a,o))}ciz();
  $('hzCard').hidden=false;
  [...($('hzList')||{children:[]}).children].forEach(e=>e.classList.toggle('sec',e.dataset&&e.dataset.id===y.bolge&&y.id===y.bolge));
  pins.forEach(p=>p.el.classList.toggle('sec',p.y===y));
  if(uc){const zs=Math.max(s,fitS*(onemOf(y)<=2?2.7:onemOf(y)===3?5.2:7));setTimeout(()=>flyTo(y.lat,y.lon,zs),0)}}

function open(o){o=o||{};intro=!!o.intro;onKapat=o.onKapat||null;build();
  $('hzT').textContent=intro?'Nereden başlamak istersin?':'Hicaz';
  $('hzUst').textContent=intro?'Rıhle++ · Hicaz haritası':'Bölgeler arası harita';
  $('hzP').textContent=intro?'Altı bölge 3B gezilebilir. Soldaki listeden ya da haritada bir şehre dokunarak seç.':'Bir yere dokun: bilgisini oku ya da oraya git. Uzak yerlere kervanla gidilir; yolda yürümezsin.';
  $('hzClose').setAttribute('aria-label',intro?BG[here].ad+"'den başla":'Kapat');$('hzClose').title=intro?BG[here].ad+"'den başla":'Kapat';
  $('hicaz').classList.toggle('intro',intro);liste();
  $('hicaz').hidden=false;$('hzCard').hidden=true;rotaPts=null;pins.forEach(p=>p.el.classList.remove('sec'));
  fit();
  // açılışta tüm Hicaz; sonradan açılınca bulunulan yerin çevresi
  const p=byId[here];if(p&&!intro)flyTo(p.lat,p.lon,fitS*1.8,1)}
function close(){$('hicaz').hidden=true;const f=onKapat;onKapat=null;if(f)f()}
function go(to,yer){const q=new URLSearchParams(location.search||'');q.set('bolge',to);if(yer)q.set('yer',yer);else q.delete('yer');q.set('gel','1');
  if(ctx.ihram())q.set('ihram','1');else q.delete('ihram');location.href='./?'+q.toString()}
function travel(to,yer){const R=rota(here,to),L=R.L,stops=R.stops,sd=R.sd;
  $('yoT').textContent=BG[here].ad+' → '+BG[to].ad;$('yoS').textContent=(R.yol?'Yaklaşık ':'Kuş uçuşuna göre yaklaşık ')+Math.round(L)+' km · kervanla '+gunYazi(R.gun)+'.'+(R.yol?' Yol boyunca kuyuları olan konak yerlerinde durulur.':'');
  const ol=$('yoList');ol.innerHTML='';stops.forEach(y=>{const li=document.createElement('li');li.textContent=y.ad;ol.appendChild(li)});
  $('yolculuk').hidden=false;$('yoMikat').hidden=true;$('hicaz').hidden=true;onKapat=null;
  // Mekke'ye giderken yoldaki mîkatta durulur (Medine yolunda Zülhuleyfe, Tâif yolunda Karnü'l-Menâzil)
  const iM=to==='mekke'?stops.findIndex(y=>y.tur==='mikat'):-1;
  if(iM>=0){$('yoMikat').querySelector('b').textContent=stops[iM].ad+' · Mîkat';$('yoMikat').querySelector('p').textContent=stops[iM].ad+" mîkattır: hac ya da umre için Mekke'ye gidenler buradan ihramsız geçmez. Gusül alınır, ihram örtüleri giyilir, iki rekât namaz kılınır ve niyet edilir."}
  let t=0,ihram=ctx.ihram(),paused=false,mikatDone=iM<0||ihram;const dur=Math.min(8000,3500+L*12),git=()=>{const q=new URLSearchParams(location.search||'');q.set('bolge',to);if(yer)q.set('yer',yer);else q.delete('yer');q.set('gel','1');if(ihram)q.set('ihram','1');else q.delete('ihram');location.href='./?'+q.toString()};
  $('yoIhram').onclick=()=>{ihram=true;paused=false;$('yoMikat').hidden=true};$('yoGec').onclick=()=>{paused=false;$('yoMikat').hidden=true};$('yoAtla').onclick=()=>{if(!mikatDone&&!$('yoMikat').hidden)return;git()};
  let last=performance.now();const step=now=>{const dt=now-last;last=now;if(!paused)t+=dt;const sv=Math.min(1,t/dur)*L;
    $('yoBar').firstElementChild.style.width=(sv/L*100)+'%';[...ol.children].forEach((li,i)=>li.classList.toggle('on',sd[i]<=sv+0.5));
    if(!mikatDone&&sv>=sd[iM]){mikatDone=true;paused=true;$('yoMikat').hidden=false}
    if(t>=dur&&!paused){git();return}requestAnimationFrame(step)};requestAnimationFrame(step)}
function sec(){const y=cur;if(!y||!y.bolge){$('hzCard').hidden=true;return}
  if(intro){go(y.bolge,y.yer||null);return}   // açılışta 3B henüz yüklenmedi: seçilen bölge ayrı sayfada açılır
  if(y.bolge===here){const yer=y.yer||null;
    close();const p=yer&&ctx.P.find(q=>q.id===yer);if(p&&ctx.goTo)ctx.goTo(p);else if(ctx.toast)ctx.toast(BG[here].ad+': yukarıdan bakıyorsun.',2500);return}
  if(intro){go(y.bolge,y.yer||null);return}
  travel(y.bolge,y.yer||null)}

/* ---- dokunma, sürükleme, iki parmakla yakınlaştırma, tekerlek ---- */
let surukle=false;
(function(){const w=$('hzWrap');if(!w||!w.addEventListener)return;const P=new Map();let d0=0,s0=0,m0=null,bas=null;
  w.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#hzCard,.hzZoom,#hzInfo'))return;P.set(e.pointerId,[e.clientX,e.clientY]);bas=[e.clientX,e.clientY];surukle=false;cancelAnimationFrame(anim);
    if(P.size===2){const [a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);s0=s;m0=[(a[0]+b[0])/2,(a[1]+b[1])/2]}});
  w.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId),r=w.getBoundingClientRect();
    if(P.size===1){const dx=e.clientX-o[0],dy=e.clientY-o[1];if(Math.hypot(e.clientX-bas[0],e.clientY-bas[1])>6){surukle=true;if(w.setPointerCapture)try{w.setPointerCapture(e.pointerId)}catch(_){}}if(surukle){tx+=dx;ty+=dy;apply()}}
    P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===2){surukle=true;const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      tx+=m[0]-m0[0];ty+=m[1]-m0[1];m0=m;zoomAt((s0*d/d0)/s,m[0]-r.left,m[1]-r.top)}});
  const up=e=>{P.delete(e.pointerId);if(P.size<2)d0=0;setTimeout(()=>{if(!P.size)surukle=false},0)};
  w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up);
  w.addEventListener('wheel',e=>{e.preventDefault();const r=w.getBoundingClientRect();zoomAt(Math.pow(1.0015,-e.deltaY),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  w.addEventListener('dblclick',e=>{const r=w.getBoundingClientRect();zoomAt(1.8,e.clientX-r.left,e.clientY-r.top)});
  w.addEventListener('click',e=>{if(!surukle&&(e.target===w||e.target===$('hzCanvas')))$('hzCard').hidden=true})})();
$('hzPlus').onclick=()=>zoomAt(1.6,W()/2,Hh()/2);$('hzMinus').onclick=()=>zoomAt(1/1.6,W()/2,Hh()/2);$('hzFit').onclick=()=>{if(Math.abs(s-fitS)<1e-3){s=fullS;tx=(W()-hm.px*s)/2;ty=(Hh()-hm.pz*s)/2;apply()}else fit()};
$('bolgeBtn').onclick=()=>open();$('hzClose').onclick=()=>{if(intro){bekleyenYer=null}close()};$('hzCardX').onclick=()=>{$('hzCard').hidden=true;pins.forEach(p=>p.el.classList.remove('sec'));rotaPts=null;ciz()};
$('hzGo').onclick=sec;
addEventListener('resize',()=>{if(!$('hicaz').hidden){const k=s/fitS;fit();if(k>1.01)zoomAt(k,W()/2,Hh()/2)}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('hicaz').hidden){if(!$('hzCard').hidden)$('hzCard').hidden=true;else close()}});

const API={open,close,travel,card,rota,
  bagla(o){ctx={...ctx,...o,hazir:true}},
  bekleyenYer:()=>{const y=bekleyenYer;bekleyenYer=null;return y},
  acik:()=>!$('hicaz').hidden};
globalThis.HICAZ_EKRAN=API;
// açılış: adres çubuğunda bölge/yer/gel yoksa (siteye ilk giriş) önce Hicaz haritası
const ilk=!QS.has('bolge')&&!QS.has('yer')&&!QS.has('gel')&&!QS.has('oda')&&!globalThis.__MEKKE_TEST__;
if(ilk)open({intro:true});
})();
