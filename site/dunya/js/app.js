/* Mekke 600+ — prototip uygulaması (tek dosya). Kilometre taşı 3'ten itibaren modüllere ayrılacak. */
(async function(){
"use strict";
const $=id=>document.getElementById(id);
if(!window.THREE){$('startBtn').textContent='3D kütüphanesi yüklenemedi. Sayfayı yenileyin.';return;}
/* ---------- bölge: her bölge ayrı bir dünya (icerik/bolgeler.js). Mekke'ye özgü yapılar (Kâbe, menâsik, mağaralar…) yalnız Mekke'de kurulur ---------- */
const BOLGE=String(globalThis.__MEKKE_BOLGE__||new URLSearchParams(location.search).get('bolge')||'mekke').toLowerCase();
const MK=BOLGE==='mekke',MD=BOLGE==='medine';
const BCFG=(globalThis.MEKKE_BOLGELER&&MEKKE_BOLGELER.bolgeler[BOLGE])||{ad:'Mekke'};
// bölge içeriği (icerik/<bölge>.js): yerler, kuyular ve dünya ayarları (yerleşim, açılış, yollar, eylemler)
const RG=MK?{}:((globalThis.MEKKE_BOLGE_ICERIK||{})[BOLGE]||{}),AY=RG.ayar||{};
const MEDINE=RG;
const CEN_AD=MK?'Kâbe':((AY.merkez||{}).ad||BCFG.ad),CEN_TO=MK?"Kâbe'ye":((AY.merkez||{}).ile||BCFG.ad+"'ye");

/* ---------- helpers ---------- */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd=mulberry32(600);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function segDist(px,pz,ax,az,bx,bz){const vx=bx-ax,vz=bz-az;const t=clamp(((px-ax)*vx+(pz-az)*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(px-ax-vx*t,pz-az-vz*t)}
function polyDist(px,pz,pts){let m=1e9;for(let i=0;i<pts.length-1;i++)m=Math.min(m,segDist(px,pz,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]));return m}
const fmtKm=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(m<10000?1:0).replace('.',',')+' km';

/* ---------- elevation data (SRTM, corrected) ---------- */
async function decode(g){
  const bin=atob(g.d);const u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  const ds=new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buf=await new Response(ds).arrayBuffer();const u16=new Uint16Array(buf);
  const h=new Float32Array(u16.length),q=g.q||10;for(let i=0;i<u16.length;i++)h[i]=u16[i]/q+100;
  return {x0:g.x0,z0:g.z0,s:g.s,nx:g.nx,nz:g.nz,h};
}
let REG,CITY;
try{REG=await decode(DEM.reg);CITY=await decode(DEM.city);}catch(e){$('startBtn').textContent='Bu tarayıcı arazi verisini açamadı. Güncel Chrome, Edge ya da Firefox ile deneyin.';return;}
function sg(G,x,z){let j=(x-G.x0)/G.s,i=(z-G.z0)/G.s;j=clamp(j,0,G.nx-1.0001);i=clamp(i,0,G.nz-1.0001);const j0=j|0,i0=i|0,fj=j-j0,fi=i-i0,a=G.h,n=G.nx,k=i0*n+j0;return a[k]*(1-fi)*(1-fj)+a[k+1]*(1-fi)*fj+a[k+n]*fi*(1-fj)+a[k+n+1]*fi*fj}
const CE=DEM.city.x0+(DEM.city.nx-1)*DEM.city.s-10;   // şehir ızgarasının (8 m) kenarı; kenar bölgeyle zaten harmanlanmış
function E(x,z){return Math.max(Math.abs(x),Math.abs(z))<CE?sg(CITY,x,z):sg(REG,x,z)} // metres above sea level
const Y0=Math.round(E(0,0));
/* rock weight: how much a spot belongs to the granite hills (slope + height above the local valley floor), on grids */
function rockRaw(x,z,d){const e0=E(x,z),sl=Math.hypot(E(x+d,z)-E(x-d,z),E(x,z+d)-E(x,z-d))/(2*d);let mn=e0;for(let a=0;a<8;a++)mn=Math.min(mn,E(x+Math.cos(a*0.785)*420,z+Math.sin(a*0.785)*420));return Math.max(sstep(0.09,0.3,sl),sstep(5,40,e0-mn)*0.95)}
function rockGrid(G,d){const h=new Float32Array(G.nx*G.nz);for(let i=0;i<G.nz;i++)for(let j=0;j<G.nx;j++)h[i*G.nx+j]=rockRaw(G.x0+j*G.s,G.z0+i*G.s,d);return{x0:G.x0,z0:G.z0,s:G.s,nx:G.nx,nz:G.nz,h}}
// kaya ağırlığı arazi betiğinde pişirilir (DEM.*.rk); eski veri dosyasında yoksa burada hesaplanır
async function decode8(G,g){const bin=atob(g);const u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  const buf=await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const b=new Uint8Array(buf),h=new Float32Array(b.length);for(let i=0;i<b.length;i++)h[i]=b[i]/255;
  return{x0:G.x0,z0:G.z0,s:G.s,nx:G.nx,nz:G.nz,h}}
const RKR=DEM.reg.rk?await decode8(REG,DEM.reg.rk):rockGrid(REG,30),RKC=DEM.city.rk?await decode8(CITY,DEM.city.rk):rockGrid(CITY,8);
function rockW(x,z){return Math.max(Math.abs(x),Math.abs(z))<CE?sg(RKC,x,z):sg(RKR,x,z)}
// Medine'de harra (kara bazalt lav düzlüğü) ağırlığı; Mekke'de yok
const HRR=DEM.reg.hr?await decode8(REG,DEM.reg.hr):null,HRC=DEM.city.hr?await decode8(CITY,DEM.city.hr):null;
function harraW(x,z){if(!HRR)return 0;return Math.max(Math.abs(x),Math.abs(z))<CE?sg(HRC,x,z):sg(HRR,x,z)}
/* sub-measurement crags: SRTM only resolves 30–90 m, so the granite gets ridged detail of a few metres (within the data's own error) */
function hsh(x,z){let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295}
function vn(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf),a=hsh(xi,zi),b=hsh(xi+1,zi),c=hsh(xi,zi+1),d=hsh(xi+1,zi+1);return(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1}
function crag(x,z){const n1=1-Math.abs(vn(x/150,z/150)),n2=1-Math.abs(vn(x/60+17.3,z/60-9.1)),n3=vn(x/24+3.7,z/24+5.2);return(n1*n1-0.45)*10+(n2*n2-0.45)*4+n3*1.3}
// Hira ve Sevr zirveleri ölçümden yükseltildiği için düzgün koni gibi durmasın: zirvede kırıklı granit sırtları
const PEAKS=MK?[[3480,-3900],[2460,5040]]:[];
// Medine: Okçular Tepesi (Cebel-i Rumât) bugün aşınmış; küçük tepe olarak geri konur (temsilî)
const BUMPS=MK?[]:(AY.tepeler||[]);
function peak(x,z){let v=0;for(const [bx,bz,bh,bs] of BUMPS){const d2=(x-bx)**2+(z-bz)**2;if(d2<bs*bs*16)v+=bh*Math.exp(-d2/(2*bs*bs))}for(const [px,pz] of PEAKS){const d=Math.hypot(x-px,z-pz);if(d<750){const w=sstep(750,120,d),r1=1-Math.abs(vn(x/95+11.3,z/95-4.1)),r2=1-Math.abs(vn(x/34-2.2,z/34+7.7));v+=w*((r1*r1-0.4)*26+(r2*r2-0.4)*8)}}return v}
// şehir ızgarasında (8 m) dere ve sırt ayrıntısı veride var; kırık granit dokusu orada yarı güçte eklenir
function H(x,z){return E(x,z)-Y0+crag(x,z)*rockW(x,z)*(Math.max(Math.abs(x),Math.abs(z))<CE?0.5:1)+peak(x,z)}
const slope=(x,z)=>Math.hypot(E(x+4,z)-E(x-4,z),E(x,z+4)-E(x,z-4))/8;
const XMIN=DEM.reg.x0,XMAX=DEM.reg.x0+(DEM.reg.nx-1)*DEM.reg.s,ZMIN=DEM.reg.z0,ZMAX=DEM.reg.z0+(DEM.reg.nz-1)*DEM.reg.s;
const BX0=XMIN+1500,BX1=XMAX-1500,BZ0=ZMIN+1500,BZ1=ZMAX-1500; // walkable / flyable area
const [VX0,VX1,VZ0,VZ1]=MK?[-6000,20500,-7500,11000]:(AY.vx||[-9000,9000,-9000,9000]);   // where the hajj places and most detail are

/* ---------- renderer / scene ---------- */
const canvas=$('gl');
// phones and small tablets get a lighter world; large touch screens (smartboards) keep the full one
const LOW=matchMedia('(pointer: coarse)').matches&&Math.min(screen.width,screen.height)<820;const PF=LOW?0.4:1;
const renderer=new THREE.WebGLRenderer({canvas,antialias:!LOW,powerPreference:'high-performance',logarithmicDepthBuffer:true});
// film-like response: bright desert sun and deep shadows both keep their detail
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.6;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
let quality=LOW?0:1;                       // 1 = shadows and full detail (default); phones start light
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(66,1,0.4,90000);
camera.rotation.order='YXZ';
/* haze: thickens with distance and glows toward the sun (sun-facing haze is how desert air really looks) */
const FOG_SUNV={x:0,y:1,z:0},FOG_SUNC={x:0,y:0,z:0};
for(const k in THREE.ShaderLib){const u=THREE.ShaderLib[k].uniforms;if(u&&u.fogColor){u.uSunV={value:FOG_SUNV};u.uSunC={value:FOG_SUNC}}}
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogPos;\n#endif';
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogPos=mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogPos;uniform vec3 uSunV;uniform vec3 uSunC;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n#endif';
THREE.ShaderChunk.fog_fragment='#ifdef USE_FOG\n#ifdef FOG_EXP2\nfloat fogFactor=1.0-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);\n#else\nfloat fogFactor=smoothstep(fogNear,fogFar,vFogDepth);\n#endif\nfloat fogSun=pow(max(dot(normalize(vFogPos),uSunV),0.0),5.0);\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uSunC*fogSun,fogFactor);\n#endif';
const FOGD=0.000042;
scene.fog=new THREE.FogExp2(0xd9dcd6,FOGD);
const hemi=new THREE.HemisphereLight(0xcfe0f0,0xa0825f,0.5);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2dc,3);
sun.shadow.mapSize.set(LOW?1024:4096,LOW?1024:4096);
Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:1,far:1500});
sun.shadow.bias=-0.0003;sun.shadow.normalBias=0.5;
scene.add(sun);scene.add(sun.target);
const MAT=p=>new THREE.MeshStandardMaterial(Object.assign({roughness:0.9,metalness:0},p));

/* ---------- procedural textures (drawn in the browser, no downloads) ---------- */
const MAXA=Math.min(8,renderer.capabilities.getMaxAnisotropy());
function tex(size,seed,draw){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');draw(g,size,mulberry32(seed));const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXA;t.colorSpace=THREE.SRGBColorSpace;return t}
function wrap(S,x,y,r,fn){for(const ox of[-S,0,S])for(const oy of[-S,0,S]){if(x+ox<-r||x+ox>S+r||y+oy<-r||y+oy>S+r)continue;fn(x+ox,y+oy)}}
function blotch(g,S,r,n,cols,rmin,rmax,a){for(let i=0;i<n;i++){const x=r()*S,y=r()*S,rr=rmin+r()*(rmax-rmin),c=cols[Math.floor(r()*cols.length)];g.globalAlpha=a*(0.4+r()*0.6);wrap(S,x,y,rr,(X,Y)=>{const gr=g.createRadialGradient(X,Y,0,X,Y,rr);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X-rr,Y-rr,rr*2,rr*2)})}g.globalAlpha=1}
function speck(g,S,r,n,cols,rmin,rmax,amin,amax){for(let i=0;i<n;i++){const x=r()*S,y=r()*S,s=rmin+r()*(rmax-rmin),e=0.6+r()*0.6,rot=r()*3;g.fillStyle=cols[Math.floor(r()*cols.length)];g.globalAlpha=amin+r()*(amax-amin);wrap(S,x,y,s,(X,Y)=>{g.beginPath();g.ellipse(X,Y,s,s*e,rot,0,7);g.fill()})}g.globalAlpha=1}
const texGround=tex(512,11,(g,S,r)=>{g.fillStyle='#ececec';g.fillRect(0,0,S,S);
  blotch(g,S,r,40,['#d6d6d6','#fbfbfb','#e0dcd6'],40,130,0.5);
  speck(g,S,r,7000,['#bdbdbd','#a6a6a6','#ffffff','#d0d0d0','#8c8c8c'],0.5,1.7,0.3,0.8);
  speck(g,S,r,160,['#8a8580','#9d958c','#77716b'],2,5.5,0.5,0.9);
  speck(g,S,r,160,['#ffffff'],1,2.5,0.3,0.6);});
const texPlaster=tex(256,23,(g,S,r)=>{g.fillStyle='#f0f0f0';g.fillRect(0,0,S,S);
  blotch(g,S,r,26,['#dcdcdc','#ffffff','#d2cfca'],16,60,0.6);
  g.strokeStyle='rgba(120,110,100,.22)';g.lineWidth=1.2;
  for(let y=0;y<S;y+=16){g.beginPath();g.moveTo(0,y+0.5);g.lineTo(S,y+0.5);g.stroke();const off=(y/16)%2?0:20;for(let x=off;x<S;x+=40){g.beginPath();g.moveTo(x+0.5,y);g.lineTo(x+0.5,y+16);g.stroke()}}
  speck(g,S,r,1800,['#c9c9c9','#ffffff','#b3b3b3'],0.4,1.2,0.3,0.7);
  g.strokeStyle='rgba(70,60,50,.28)';g.lineWidth=1;for(let i=0;i<7;i++){let x=r()*S,y=r()*S;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*22;y+=r()*16;g.lineTo(x,y)}g.stroke()}});
const texStone=tex(512,37,(g,S,r)=>{g.fillStyle='#6a6661';g.fillRect(0,0,S,S);let y=0;
  while(y<S){const h=Math.min(S-y,40+r()*26);let x=-r()*60;while(x<S){const w=60+r()*90,v=150+Math.floor(r()*70);g.fillStyle=`rgb(${v},${v-3},${v-8})`;g.fillRect(x+3,y+3,w-6,h-6);
    g.fillStyle=`rgba(255,255,255,${0.08+r()*0.1})`;g.fillRect(x+3,y+3,w-6,4);x+=w}y+=h}
  speck(g,S,r,6000,['#5a5550','#d8d4cf','#8d8780','#2f2c2a'],0.4,1.4,0.25,0.7);});
const texWood=tex(256,53,(g,S,r)=>{g.fillStyle='#d9d9d9';g.fillRect(0,0,S,S);
  for(let x=0;x<S;x+=32){g.fillStyle=`rgba(0,0,0,${0.05+r()*0.12})`;g.fillRect(x,0,32,S);g.fillStyle='rgba(40,30,20,.45)';g.fillRect(x,0,2,S)}
  g.strokeStyle='rgba(60,45,30,.25)';g.lineWidth=1;for(let i=0;i<70;i++){const x=r()*S;g.beginPath();g.moveTo(x,0);for(let y=0;y<=S;y+=16)g.lineTo(x+Math.sin(y*0.05+i)*3,y);g.stroke()}});
const texCloth=tex(128,71,(g,S,r)=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,S,S);
  for(let y=0;y<S;y+=16){g.fillStyle=(y/16)%2?'rgba(0,0,0,.28)':'rgba(255,255,255,.15)';g.fillRect(0,y,S,10)}
  for(let i=0;i<S;i+=2){g.fillStyle='rgba(0,0,0,.06)';g.fillRect(i,0,1,S)}});
// çizgili tente kumaşı: kırmızı, krem, çivit ve safran şeritler
const texStripe=tex(256,77,(g,S,r)=>{const cols=['#8c2f2a','#e9dcc2','#2f3f6a','#e9dcc2','#c98b2c','#e9dcc2','#5a2a24','#e9dcc2'];let x=0,i=0;
  while(x<S){const w=i%2?10+r()*8:14+r()*14;g.fillStyle=cols[i%cols.length];g.fillRect(x,0,w,S);x+=w;i++}
  for(let y=0;y<S;y+=3){g.fillStyle='rgba(0,0,0,.07)';g.fillRect(0,y,S,1)}speck(g,S,r,900,['#000','#fff'],0.3,0.9,0.04,0.12)});
// dam örtüsü: üst üste serilmiş hurma dalları ve kuru çalı
const texThatch=tex(256,91,(g,S,r)=>{g.fillStyle='#8a7350';g.fillRect(0,0,S,S);
  for(let i=0;i<520;i++){const x=r()*S,y=r()*S,a=(r()<0.6?0.2:1.75)+(r()-.5)*0.5,L=18+r()*46,v=110+Math.floor(r()*90);g.strokeStyle=`rgba(${v+30},${v+10},${v-30},${0.5+r()*0.4})`;g.lineWidth=0.8+r()*2;
    wrap(S,x,y,L,(X,Y)=>{g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(a)*L,Y+Math.sin(a)*L);g.stroke()})}
  speck(g,S,r,900,['#3a2e20','#c9b48a'],0.5,1.6,0.2,0.6)});
const stripeCols=[0xffffff,0xf2e6d0,0xe8d8ff,0xffe0d0,0xd8f0e0].map(c=>new THREE.Color(c));
const texRock=tex(512,97,(g,S,r)=>{g.fillStyle='#b4b0ab';g.fillRect(0,0,S,S);
  blotch(g,S,r,60,['#8f8a84','#cfcbc5','#7a746e','#a39d96'],20,110,0.7);
  // jointed granite: dark fractures in two main directions plus random cracks
  g.lineCap='round';
  for(let i=0;i<46;i++){const x=r()*S,y=r()*S,a=(r()<0.5?0.35:1.9)+(r()-.5)*0.4,L=40+r()*170;g.strokeStyle=`rgba(40,34,30,${0.35+r()*0.4})`;g.lineWidth=1+r()*2.6;
    wrap(S,x,y,L,(X,Y)=>{g.beginPath();g.moveTo(X,Y);let px=X,py=Y;for(let k=0;k<8;k++){px+=Math.cos(a+(r()-.5)*0.5)*L/8;py+=Math.sin(a+(r()-.5)*0.5)*L/8;g.lineTo(px,py)}g.stroke()})}
  // sunlit edges of the blocks
  for(let i=0;i<40;i++){const x=r()*S,y=r()*S,L=20+r()*70;g.strokeStyle='rgba(255,250,240,.22)';g.lineWidth=1.5;wrap(S,x,y,L,(X,Y)=>{g.beginPath();g.moveTo(X,Y);g.lineTo(X+L,Y+L*0.35*(r()-.5));g.stroke()})}
  speck(g,S,r,9000,['#e8e4de','#55504b','#9a948d','#2e2a27','#c9b9a6'],0.4,1.5,0.35,0.85);});
const texMacro=tex(256,131,(g,S,r)=>{g.fillStyle='#808080';g.fillRect(0,0,S,S);blotch(g,S,r,70,['#ffffff','#000000'],20,90,0.35);blotch(g,S,r,140,['#ffffff','#000000'],6,26,0.25)});
function boxUV(w,h,d,tile){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*dims[f][0]/tile,uv.getY(i)*dims[f][1]/tile)}return g}

texMacro.colorSpace=THREE.NoColorSpace;
// arazi ayrıntı dokusu (tools/terrain/04_tarihi_arazi.py, Medine için 05_medine_arazi.py üretir); yüklenene kadar kapalı
const HKL=(DEM.harita&&DEM.harita.klasor)||'assets/harita/';
const AYR=(DEM.harita&&DEM.harita.ayrinti)||{x0:-3004,z0:-3004,w:6008,h:6008};
const AYR_ON={value:0};const texAyr=new THREE.Texture();
if(THREE.TextureLoader&&typeof document!=='undefined'&&document.createElement){new THREE.TextureLoader().load(HKL+'sehir_ayrinti.png',t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;t.needsUpdate=true;texAyr.image=t.image;texAyr.flipY=false;texAyr.colorSpace=THREE.NoColorSpace;texAyr.anisotropy=4;texAyr.needsUpdate=true;AYR_ON.value=1})}
/* ev duvarı: yerel taştan örülmüş, çamur harçlı ve yer yer sıvalı duvar (512 px ≈ 2,4 m) */
const texWall=tex(512,211,(g,S,r)=>{g.fillStyle='#6f655a';g.fillRect(0,0,S,S);
  let y=0;while(y<S){const h=26+r()*22;let x=-r()*40;while(x<S){const w=34+r()*62,v=128+Math.floor(r()*55),t=r()*12;
    g.fillStyle=`rgb(${v+6},${v-4-t},${v-14-t})`;g.beginPath();const n=6+Math.floor(r()*3);for(let q=0;q<n;q++){const an=q/n*6.283+r()*0.5,rx=(w/2-3)*(0.82+r()*0.18),ry=(h/2-3)*(0.82+r()*0.18);const px=x+w/2+Math.cos(an)*rx,py=y+h/2+Math.sin(an)*ry;q?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fill();x+=w}y+=h}
  // sıva: büyük, kenarları dağınık açık lekeler
  for(let i=0;i<20;i++){const x=r()*S,y2=r()*S,rr=30+r()*90;wrap(S,x,y2,rr,(X,Y)=>{const gr=g.createRadialGradient(X,Y,rr*0.55,X,Y,rr);gr.addColorStop(0,'rgba(206,190,164,.42)');gr.addColorStop(1,'rgba(206,190,164,0)');g.fillStyle=gr;g.fillRect(X-rr,Y-rr,rr*2,rr*2)})}
  blotch(g,S,r,40,['#cbb79a','#a8977f','#d8c6aa'],20,80,0.35);
  speck(g,S,r,5000,['#8f8270','#e3d6c0','#6d6254'],0.4,1.3,0.2,0.6);
  g.strokeStyle='rgba(70,58,46,.35)';g.lineWidth=1;for(let i=0;i<14;i++){let x=r()*S,y2=r()*S;g.beginPath();g.moveTo(x,y2);for(let k=0;k<5;k++){x+=(r()-.5)*26;y2+=r()*20;g.lineTo(x,y2)}g.stroke()}});

/* ---------- ground textures: photographed rock, gravel, sand and earth (ambientCG, CC0), see tools/assets ----------
   Five layers are packed into three texture arrays (colour, surface relief, occlusion/roughness/height). */
const DOKU=['kaya','kaya2','cakil','kum','toprak'],DS=LOW?512:1024;
const TSCALE=[9,11,4,5,4.5];                                   // metres covered by one tile of each layer
const TMEAN=[0x5a5049,0x7c6554,0x8c7c68,0xc3ac87,0xa89477].map(h=>new THREE.Color(h)); // average colours (far away)
const TREADY={value:0};
function texArr(cs){const t=new THREE.DataArrayTexture(new Uint8Array(DS*DS*4*5),DS,DS,5);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=MAXA;t.colorSpace=cs;return t}
const TARR={renk:texArr(THREE.SRGBColorSpace),normal:texArr(THREE.NoColorSpace),veri:texArr(THREE.NoColorSpace)};
(async()=>{
  if(typeof Image==='undefined')return;
  const load=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(src);im.src=src});
  const jobs=[];for(const kind of ['renk','normal','veri'])for(let L=0;L<5;L++)jobs.push(load(`assets/doku/${DOKU[L]}_${kind}.jpg`).then(im=>({kind,L,im})));
  const all=await Promise.all(jobs);
  const cv=document.createElement('canvas');cv.width=cv.height=DS;const g=cv.getContext('2d',{willReadFrequently:true});
  for(const {kind,L,im} of all){g.drawImage(im,0,0,DS,DS);const px=g.getImageData(0,0,DS,DS).data;
    if(kind==='normal')for(let i=1;i<px.length;i+=4)px[i]=255-px[i];   // rows are stored top-down here, so green flips
    TARR[kind].image.data.set(px,L*DS*DS*4)}
  for(const k in TARR)TARR[k].needsUpdate=true;TREADY.value=1;
})().catch(e=>console.warn('Arazi dokuları yüklenemedi:',e));

/* ---------- physical sky (Preetham daylight model, adapted from three.js examples/Sky.js, MIT) ----------
   The same sky, without the sun disc, is turned into the light that fills the shadows (image-based lighting). */
const SKY_VS=`uniform vec3 sunPosition;uniform float rayleigh;uniform float turbidity;uniform float mieCoefficient;uniform vec3 up;
varying vec3 vWorldPosition;varying vec3 vSunDirection;varying float vSunfade;varying vec3 vBetaR;varying vec3 vBetaM;varying float vSunE;
const float e=2.718281828459045;const float pi=3.141592653589793;
const vec3 totalRayleigh=vec3(5.804542996261093E-6,1.3562911419845635E-5,3.0265902468824876E-5);
const vec3 MieConst=vec3(1.8399918514433978E14,2.7798023919660528E14,4.0790479543861094E14);
const float cutoffAngle=1.6110731556870734;const float steepness=1.5;const float EE=1000.0;
float sunIntensity(float c){c=clamp(c,-1.0,1.0);return EE*max(0.0,1.0-pow(e,-((cutoffAngle-acos(c))/steepness)));}
vec3 totalMie(float T){float c=(0.2*T)*10E-18;return 0.434*c*MieConst;}
void main(){vec4 wp=modelMatrix*vec4(position,1.0);vWorldPosition=wp.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;
vSunDirection=normalize(sunPosition);vSunE=sunIntensity(dot(vSunDirection,up));vSunfade=1.0-clamp(1.0-exp((sunPosition.y/450000.0)),0.0,1.0);
float rc=rayleigh-(1.0*(1.0-vSunfade));vBetaR=totalRayleigh*rc;vBetaM=totalMie(turbidity)*mieCoefficient;}`;
const SKY_FS=`varying vec3 vWorldPosition;varying vec3 vSunDirection;varying float vSunfade;varying vec3 vBetaR;varying vec3 vBetaM;varying float vSunE;
uniform float mieDirectionalG;uniform vec3 up;uniform float uDisk;uniform float uNight;
const float pi=3.141592653589793;const float rayleighZenithLength=8.4E3;const float mieZenithLength=1.25E3;
const float sunAngularDiameterCos=0.9999566769464484;const float THREE_OVER_SIXTEENPI=0.05968310365946075;const float ONE_OVER_FOURPI=0.07957747154594767;
float rayleighPhase(float c){return THREE_OVER_SIXTEENPI*(1.0+pow(c,2.0));}
float hgPhase(float c,float g){float g2=pow(g,2.0);float inv=1.0/pow(1.0-2.0*g*c+g2,1.5);return ONE_OVER_FOURPI*((1.0-g2)*inv);}
void main(){vec3 direction=normalize(vWorldPosition-cameraPosition);
float zenithAngle=acos(max(0.0,dot(up,direction)));float inverse=1.0/(cos(zenithAngle)+0.15*pow(93.885-((zenithAngle*180.0)/pi),-1.253));
float sR=rayleighZenithLength*inverse;float sM=mieZenithLength*inverse;vec3 Fex=exp(-(vBetaR*sR+vBetaM*sM));
float cosTheta=dot(direction,vSunDirection);vec3 betaRTheta=vBetaR*rayleighPhase(cosTheta*0.5+0.5);vec3 betaMTheta=vBetaM*hgPhase(cosTheta,mieDirectionalG);
vec3 Lin=pow(vSunE*((betaRTheta+betaMTheta)/(vBetaR+vBetaM))*(1.0-Fex),vec3(1.5));
Lin*=mix(vec3(1.0),pow(vSunE*((betaRTheta+betaMTheta)/(vBetaR+vBetaM))*Fex,vec3(1.0/2.0)),clamp(pow(1.0-dot(up,vSunDirection),5.0),0.0,1.0));
vec3 L0=vec3(0.1)*Fex;float sundisk=smoothstep(sunAngularDiameterCos,sunAngularDiameterCos+0.00002,cosTheta);L0+=(vSunE*19000.0*Fex)*sundisk*uDisk;
vec3 texColor=(Lin+L0)*0.04+vec3(0.0,0.0003,0.00075);vec3 retColor=pow(texColor,vec3(1.0/(1.2+(1.2*vSunfade))));
retColor=mix(retColor,vec3(0.006,0.009,0.022)+vec3(0.01,0.014,0.03)*pow(1.0-max(direction.y,0.0),3.0),uNight);
gl_FragColor=vec4(retColor,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const SKY_SUN=new THREE.Vector3(0,1,0),SKY_UP=new THREE.Vector3(0,1,0);
function skyMat(disk){return new THREE.ShaderMaterial({uniforms:{turbidity:{value:6},rayleigh:{value:1.3},mieCoefficient:{value:0.006},mieDirectionalG:{value:0.8},
  sunPosition:{value:SKY_SUN},up:{value:SKY_UP},uDisk:{value:disk},uNight:{value:0}},vertexShader:SKY_VS,fragmentShader:SKY_FS,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false})}
const sky=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),skyMat(1));sky.scale.setScalar(50000);
sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);
const envSky=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),skyMat(0));envSky.scale.setScalar(100);
const envScene=new THREE.Scene();envScene.add(envSky);
const pmrem=new THREE.PMREMGenerator(renderer);let envRT=null;
function updateEnv(){if(envRT)envRT.dispose();envRT=pmrem.fromScene(envScene,0,0.1,1000);scene.environment=envRT.texture}

const starG=new THREE.BufferGeometry();{const p=[];for(let i=0;i<800;i++){const u=rnd()*Math.PI*2,v=Math.acos(rnd()*0.95);p.push(Math.sin(v)*Math.cos(u)*60000,Math.cos(v)*60000,Math.sin(v)*Math.sin(u)*60000)}starG.setAttribute('position',new THREE.Float32BufferAttribute(p,3))}
const stars=new THREE.Points(starG,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false,transparent:true,opacity:.9}));
stars.visible=false;stars.frustumCulled=false;scene.add(stars);

/* ---------- terrain: tensor grid, fine near the Kâbe, coarse far away, with a fog skirt ---------- */
// mağaraların çevresi (Hira, Sevr) ayrıca sık örülür, yamaç ayrıntısı görünsün diye
function gridLines(min,max,ref){
  const st=d=>(LOW?1.8:1)*(d<1500?6+d*0.024:d<3200?42+(d-1500)*0.012:d<5000?62+(d-3200)*0.038:Math.min(200,130+(d-5000)*0.012));
  const pos=[0],neg=[];let x=0;
  while(x<max){x+=st(x);pos.push(Math.min(x,max))}
  x=0;while(x>min){x-=st(-x);neg.unshift(Math.max(x,min))}
  const extra=[];for(const [c,hw] of ref||[])for(let v=c-hw;v<=c+hw;v+=LOW?14:8)extra.push(v);
  return [min-60000,min-3000,...neg,...pos,...extra,max+3000,max+60000].sort((a,b)=>a-b).filter((v,i,a)=>i===0||v>a[i-1]+0.5);
}
// beyond the data the ground eases down to a calm plain, so the horizon stays quiet
let EDGE=0;{let s=0,n=0;for(let t=0;t<=1;t+=0.02){for(const [x,z] of [[XMIN+t*(XMAX-XMIN),ZMIN],[XMIN+t*(XMAX-XMIN),ZMAX],[XMIN,ZMIN+t*(ZMAX-ZMIN)],[XMAX,ZMIN+t*(ZMAX-ZMIN)]]){s+=E(x,z);n++}}EDGE=s/n}
function Hx(x,z){const xc=clamp(x,XMIN,XMAX),zc=clamp(z,ZMIN,ZMAX),out=Math.max(Math.abs(x-xc),Math.abs(z-zc));const h=E(xc,zc);return out>0?h+(EDGE-h)*sstep(0,3000,out)-Y0:H(x,z)}
// mağaraların (Mekke) ve Okçular Tepesi, Kubâ, Sel' (Medine) çevresi sık örülür
const gx=gridLines(XMIN,XMAX,LOW?[]:MK?[[3457,70],[2382,70]]:((AY.sik||{}).x||[])),gz=gridLines(ZMIN,ZMAX,LOW?[]:MK?[[-3874,70],[4998,70]]:((AY.sik||{}).z||[]));let TPOS=null,TNX=0;
{
  const nx=gx.length,nz=gz.length,N=nx*nz,pos=new Float32Array(N*3),col=new Float32Array(N*3),uvs=new Float32Array(N*2),rka=new Float32Array(N),wts=new Float32Array(N*4),E0=new Float32Array(N),MN=new Float32Array(N);
  for(let i=0;i<nz;i++)for(let j=0;j<nx;j++){
    const x=gx[j],z=gz[i],y=Hx(x,z),v=i*nx+j,k=v*3;
    pos[k]=x;pos[k+1]=y;pos[k+2]=z;uvs[v*2]=x/7;uvs[v*2+1]=z/7;
    let tint=1,r=0,e0=0,mn=0;
    if(x>=XMIN&&x<=XMAX&&z>=ZMIN&&z<=ZMAX){
      e0=E(x,z);r=rockW(x,z);mn=e0;for(let a=0;a<6;a++)mn=Math.min(mn,E(x+Math.cos(a)*160,z+Math.sin(a)*160));
      // cavity shading at the scale the textures cannot show: gullies a little darker, crests a little lighter
      const cav=e0-(E(x+45,z)+E(x-45,z)+E(x,z+45)+E(x,z-45))/4;tint=clamp(1+cav*0.011,0.8,1.12);
      if(HRR)tint*=1-0.42*harraW(x,z);   // harra: kara bazalt
    }
    col[k]=col[k+1]=col[k+2]=tint;rka[v]=r;E0[v]=e0;MN[v]=mn;
  }
  const idx=[];for(let i=0;i<nz-1;i++)for(let j=0;j<nx-1;j++){const a=i*nx+j,b=a+1,cc=a+nx,d=cc+1;idx.push(a,cc,b,b,cc,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uvs,2));g.setAttribute('rockW',new THREE.BufferAttribute(rka,1));
  g.setIndex(idx.length>65535?new THREE.Uint32BufferAttribute(idx,1):new THREE.Uint16BufferAttribute(idx,1));g.computeVertexNormals();
  /* ground layers per vertex: dark granite, weathered brown rock, gravel, sand, packed earth (the rest).
     Mecca's hills are bare granite down to their feet, wrapped in gravel aprons; the valley floors are sandy alluvium,
     trodden to hard earth inside the town. */
  const nrm=g.attributes.normal.array;
  for(let i=0;i<nz;i++)for(let j=0;j<nx;j++){
    const v=i*nx+j,x=gx[j],z=gz[i],inData=x>=XMIN&&x<=XMAX&&z>=ZMIN&&z<=ZMAX;
    let wk=0,wk2=0,wc=0,ws=0;
    if(inData){
      const r=rka[v],s=1-nrm[v*3+1],e0=E0[v],low=sstep(3,0,e0-MN[v]);
      const rock=clamp(sstep(0.3,0.75,r)+sstep(0.08,0.22,s)*0.6,0,1);
      const f2=clamp(0.45+0.6*vn(x/380+5.1,z/380-2.7),0,1)*(1-0.6*sstep(450,800,e0))*(1-(HRR?harraW(x,z):0));   // harrada koyu kaya katmanı
      wk=rock*(1-f2);wk2=rock*f2;
      const free=1-rock,town=1-sstep(900,1500,Math.max(Math.abs(x),Math.abs(z)));
      wc=free*(sstep(0.04,0.3,r)*0.8+low*0.3)*(1-0.75*town);  // inside the town the ground is trodden earth
      ws=free*(low*0.5+(1-sstep(0,0.1,r))*0.55*clamp(0.5+vn(x/520+1.7,z/520+8.3),0,1))*(1-0.7*town);
    }else{ws=0.5}
    const sum=wk+wk2+wc+ws;if(sum>1){wk/=sum;wk2/=sum;wc/=sum;ws/=sum}
    wts[v*4]=wk;wts[v*4+1]=wk2;wts[v*4+2]=wc;wts[v*4+3]=ws;
  }
  g.setAttribute('wt',new THREE.BufferAttribute(wts,4));
  const tmat=MAT({vertexColors:true,roughness:0.92});
  tmat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{tRenk:{value:TARR.renk},tNorm:{value:TARR.normal},tVeri:{value:TARR.veri},tMacro:{value:texMacro},tAyr:{value:texAyr},uAyr:AYR_ON,uMean:{value:TMEAN},uScale:{value:TSCALE},uReady:TREADY});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 wt;varying vec4 vWt;varying vec3 vWP;varying vec3 vWN;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWt=wt;vWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform highp sampler2DArray tRenk;uniform highp sampler2DArray tNorm;uniform highp sampler2DArray tVeri;uniform sampler2D tMacro;uniform sampler2D tAyr;uniform float uAyr;
uniform vec3 uMean[5];uniform float uScale[5];uniform float uReady;varying vec4 vWt;varying vec3 vWP;varying vec3 vWN;
// one ground layer, projected from the three axes and blended by the surface direction (no stretching on cliffs)
void layer(float L,float sc,vec3 bw,vec3 N,out vec3 c,out vec3 n,out vec3 d){
  c=vec3(0.0);d=vec3(0.0);vec3 nx=vec3(0.0),ny=vec3(0.0),nz=vec3(0.0),t;vec2 uv;
  if(bw.x>0.0){uv=vWP.zy/sc;c+=texture(tRenk,vec3(uv,L)).rgb*bw.x;d+=texture(tVeri,vec3(uv,L)).rgb*bw.x;t=texture(tNorm,vec3(uv,L)).rgb*2.0-1.0;nx=vec3(t.xy+N.zy,abs(t.z)*N.x);}
  if(bw.y>0.0){uv=vWP.xz/sc;c+=texture(tRenk,vec3(uv,L)).rgb*bw.y;d+=texture(tVeri,vec3(uv,L)).rgb*bw.y;t=texture(tNorm,vec3(uv,L)).rgb*2.0-1.0;ny=vec3(t.xy+N.xz,abs(t.z)*N.y);}
  if(bw.z>0.0){uv=vWP.xy/sc;c+=texture(tRenk,vec3(uv,L)).rgb*bw.z;d+=texture(tVeri,vec3(uv,L)).rgb*bw.z;t=texture(tNorm,vec3(uv,L)).rgb*2.0-1.0;nz=vec3(t.xy+N.xy,abs(t.z)*N.z);}
  n=normalize(nx.zyx*bw.x+ny.xzy*bw.y+nz.xyz*bw.z);
  // a second, much larger sampling varies the tone so the repeat cannot be seen from afar
  vec3 big=texture(tRenk,vec3(vWP.xz/(sc*4.7)+0.31,L)).rgb;c*=mix(vec3(1.0),big/max(uMean[int(L)],vec3(0.01)),0.45);
}
vec3 tNW;float tRough;float tAO;`)
      .replace('#include <map_fragment>',`
vec3 N=normalize(vWN);
// Kâbe çevresi ±3 km: 8 m'lik yükseklik verisinden pişirilmiş yüzey yönü ve girinti; seyrek örgüde de dere ve sırtlar ışıkla okunur
float ain=uAyr*(1.0-smoothstep(${(AYR.w/2-354).toFixed(1)},${(AYR.w/2-54).toFixed(1)},max(abs(vWP.x),abs(vWP.z))));vec3 ayr=vec3(0.5);
if(ain>0.0){ayr=texture2D(tAyr,(vWP.xz-vec2(${AYR.x0.toFixed(1)},${AYR.z0.toFixed(1)}))/${AYR.w.toFixed(1)}).rgb;vec2 q=ayr.rg*2.0-1.0;vec3 Nd=vec3(q.x,sqrt(max(0.0,1.0-dot(q,q))),q.y);N=normalize(mix(N,Nd,ain));}
vec3 bw=pow(abs(N),vec3(6.0));bw/=(bw.x+bw.y+bw.z);bw*=step(0.04,bw);bw/=(bw.x+bw.y+bw.z);
float W[5];W[0]=vWt.x;W[1]=vWt.y;W[2]=vWt.z;W[3]=vWt.w;W[4]=max(0.0,1.0-vWt.x-vWt.y-vWt.z-vWt.w);
float dist=length(vWP-cameraPosition);
float m1=texture2D(tMacro,vWP.xz/2100.0).r,m2=texture2D(tMacro,vWP.xz/530.0+0.37).r,m3=texture2D(tMacro,vWP.xz/113.0+0.71).r;
float nb=(m2-0.5)*0.55+(m3-0.5)*0.4;
// far away: each layer's own photograph seen at a very large scale gives natural tonal variation without visible repeats
vec3 farC=vec3(0.0);for(int i=0;i<5;i++){if(W[i]>0.004){vec3 t=texture(tRenk,vec3(vWP.xz/(uScale[i]*23.0)+0.17*float(i),float(i))).rgb;farC+=mix(uMean[i],t,0.65*uReady)*W[i];}}
float nearF=(1.0-smoothstep(260.0,950.0,dist))*uReady;
float win=mix(0.22,0.6,smoothstep(40.0,700.0,dist));
vec3 terC=farC;tNW=N;tRough=0.92;tAO=1.0;
if(nearF>0.0){
  vec3 C[5],NN[5],D[5];float HB[5];float hmax=-9.0;
  for(int i=0;i<5;i++){
    HB[i]=-9.0;C[i]=vec3(0.0);NN[i]=N;D[i]=vec3(1.0,0.9,0.5);
    if(W[i]>0.004){layer(float(i),uScale[i],bw,N,C[i],NN[i],D[i]);HB[i]=W[i]+D[i].b*0.45+(i<2?nb:-0.5*nb);hmax=max(hmax,HB[i]);}
  }
  vec3 cS=vec3(0.0),nS=vec3(0.0),dS=vec3(0.0);float tot=0.0;
  for(int i=0;i<5;i++){float b=max(HB[i]-(hmax-win),0.0);cS+=C[i]*b;nS+=NN[i]*b;dS+=D[i]*b;tot+=b;}
  cS/=tot;nS=normalize(nS);dS/=tot;
  terC=mix(farC,cS,nearF);tNW=normalize(mix(N,nS,nearF));tRough=mix(0.92,clamp(dS.g,0.45,1.0),nearF);tAO=mix(1.0,dS.r,nearF);
}
terC*=(0.84+0.32*m1)*(0.93+0.14*m2);
diffuseColor.rgb*=terC*mix(1.0,tAO,0.55)*(1.0+(ayr.b-0.5)*0.6*ain);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=tRough;')
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(tNW,0.0)).xyz);')
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=tAO;reflectedLight.indirectSpecular*=tAO;');
  };
  TPOS=pos;TNX=nx;
  const terrain=new THREE.Mesh(g,tmat);terrain.receiveShadow=true;terrain.castShadow=true;terrain.frustumCulled=false;scene.add(terrain);
}

/* from here on, ground height is read from the drawn terrain itself, so nothing floats or sinks */
function bsr(a,v){let lo=0,hi=a.length-2;while(lo<hi){const m=(lo+hi+1)>>1;if(a[m]<=v)lo=m;else hi=m-1}return lo}
function Hmesh(x,z){const j=bsr(gx,x),i=bsr(gz,z),fx=clamp((x-gx[j])/(gx[j+1]-gx[j]),0,1),fz=clamp((z-gz[i])/(gz[i+1]-gz[i]),0,1),n=TNX;
  const a=TPOS[(i*n+j)*3+1],b=TPOS[(i*n+j+1)*3+1],c=TPOS[((i+1)*n+j)*3+1],d=TPOS[((i+1)*n+j+1)*3+1];
  return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz)}
H=Hmesh;
/* mataf */
if(MK){
  const g=new THREE.CircleGeometry(31,48);g.rotateX(-Math.PI/2);
  const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i))+0.08);
  g.computeVertexNormals();const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/7,p.getZ(i)/7);
  const m=new THREE.Mesh(g,MAT({color:0xe2cba6,map:texGround}));m.receiveShadow=true;scene.add(m);
}

/* ---------- city layout (metres from the Kâbe; x east, z south) ---------- */
const SAFA=[144,88],MERVE=[51,-348],ZEM=[22,4];
// Mekke'de Dâru'n-Nedve; Medine'de bu dikdörtgen Mescid-i Nebevî ile doğusundaki odaları (hücreler) yerleşimden ayırır
const NEDVE=MK?{x:-35,z:-45,w:26,d:22}:((AY.merkez||{}).alan||{x:0,z:0,w:1,d:1});
const streets=MK?[
  {w:7,pts:[[0,-33],[150,-500],[310,-1028],[360,-1300]]},
  {w:12,pts:[SAFA,MERVE]},
  {w:16,pts:[[-10,35],[-5,600],[-60,1000]]},
  {w:7,pts:[[30,-20],[341,-199],[496,-276],[1100,-350]]},
  {w:7,pts:[[-33,0],[-400,60],[-900,100]]},
  {w:6,pts:[[-25,-25],[-300,-300],[-600,-700]]},
  {w:6,pts:[[40,40],[144,88],[260,200]]}
]:(AY.sokaklar||[]);
// ev kurulmayacak açık yerler (Medine: mezarlıklar, musallâ, mescitler, çarşı, Okçular Tepesi, mîkat)
const NOBUILD=MK?[]:(AY.bos||[]);
const nobuild=(x,z,pad)=>{for(const [cx,cz,r] of NOBUILD)if((x-cx)**2+(z-cz)**2<(r+pad)**2)return true;return false};
function excluded(x,z,pad){
  if(nobuild(x,z,pad))return true;
  if(Math.hypot(x,z)<33+pad)return true;
  if(Math.abs(x-NEDVE.x)<NEDVE.w/2+3+pad&&Math.abs(z-NEDVE.z)<NEDVE.d/2+3+pad)return true;
  for(const s of streets)if(polyDist(x,z,s.pts)<s.w/2+pad)return true;
  return false;
}
const CELL=16,grid=new Map();
function addBox(b){for(let ix=Math.floor((b.x0-1)/CELL);ix<=Math.floor((b.x1+1)/CELL);ix++)for(let iz=Math.floor((b.z0-1)/CELL);iz<=Math.floor((b.z1+1)/CELL);iz++){const k=ix+','+iz;let a=grid.get(k);if(!a){a=[];grid.set(k,a)}a.push(b)}}
function boxHit(x,z,r){const a=grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!a)return false;for(const b of a)if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)return true;return false}

/* ---------- şehir vadiyi izler ----------
   Kâbe'den başlayarak vadi tabanında "yürüme zahmeti" hesaplanır (8 m ızgara; dik yamaç ve kaya pahalı, düz kum ucuz).
   Sokaklar bu zahmetin en az olduğu yollardır: ana sokaklar Kâbe'den vadiler boyunca uzanır, ara sokaklar onlara dal gibi bağlanır.
   Evler de vadi boyunca, sokakların kenarında yoğunlaşır; dağ eteğinde şehir biter. Sokakların ve evlerin tek tek yerleri temsilîdir. */
// zahmete eklenen hafif dalgalanma eski mülk sınırlarını temsil eder: sokaklar dümdüz değil, dolanarak ilerler
const VG=MK?{s:8,x0:-1520,z0:-1720,nx:381,nz:411}:{...(AY.vg||{s:12,x0:-3000,z0:-3000,nx:501,nz:501})};
const YF=Y0-295;   // vadi tabanı eşikleri Mekke'ye göre yazıldı; başka bölgede o bölgenin tabanına kaydırılır
const RL=MK?1500:(AY.rl||3000);   // yerleşimin yarıçapı
// Medine dağınık köylerden oluşurdu: mescidin çevresi, Kubâ, Avâlî ve kabile mahalleleri (yerleri temsilî)
const NUCLEI=MK?[]:(AY.koyler||[]);
{const {s,x0,z0,nx,nz}=VG,N=nx*nz,c=new Float32Array(N),c0a=new Float32Array(N),low=new Float32Array(N);
  for(let i=0;i<nz;i++)for(let j=0;j<nx;j++){const x=x0+j*s,z=z0+i*s,e=E(x,z),sl=slope(x,z);const c0=1+Math.max(0,sl-0.06)**2*400+rockW(x,z)*3+Math.max(0,e-316-YF)*0.3;c0a[i*nx+j]=c0;c[i*nx+j]=c0*(1+0.9*Math.max(0,vn(x/75+3.3,z/75-1.7))+0.35*(vn(x/23-5.1,z/23+2.9)*0.5+0.5));low[i*nx+j]=1+Math.max(0,e-280-YF)*0.5+(sl/0.1)**2}
  VG.cost=c;VG.cost0=c0a;VG.low=low}
const vgI=(x,z)=>{const j=Math.round((x-VG.x0)/VG.s),i=Math.round((z-VG.z0)/VG.s);return(i<0||j<0||i>=VG.nz||j>=VG.nx)?-1:i*VG.nx+j};
const vgXZ=k=>[VG.x0+(k%VG.nx)*VG.s,VG.z0+Math.floor(k/VG.nx)*VG.s];
function vgDijkstra(cost,srcs,stop){const {nx,nz}=VG,N=nx*nz,D=new Float64Array(N).fill(1e18),prev=new Int32Array(N).fill(-1);
  const hk=[],hd=[];const push=(k,d)=>{let i=hk.length;hk.push(k);hd.push(d);while(i>0){const p=(i-1)>>1;if(hd[p]<=d)break;hk[i]=hk[p];hd[i]=hd[p];i=p}hk[i]=k;hd[i]=d};
  const pop=()=>{const k=hk[0],d=hd[0],lk=hk.pop(),ld=hd.pop();if(hk.length){let i=0;const n=hk.length;for(;;){let m=i*2+1;if(m>=n)break;if(m+1<n&&hd[m+1]<hd[m])m++;if(hd[m]>=ld)break;hk[i]=hk[m];hd[i]=hd[m];i=m}hk[i]=lk;hd[i]=ld}return[k,d]};
  for(const k of srcs)if(k>=0){D[k]=0;push(k,0)}
  const nb=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
  while(hk.length){const [k,d]=pop();if(d>D[k])continue;if(k===stop)break;const i=Math.floor(k/nx),j=k-i*nx;
    for(const [dj,di,l] of nb){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=nz||nj>=nx)continue;const q=ni*nx+nj,nd=d+l*VG.s*(cost[k]+cost[q])/2;if(nd<D[q]){D[q]=nd;prev[q]=k;push(q,nd)}}}
  return{D,prev}}
function chaikinP(p,n){for(let r=0;r<n;r++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];q.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75])}q.push(p[p.length-1]);p=q}return p}
function rdpP(p,eps){if(p.length<3)return p;const [ax,az]=p[0],[bx,bz]=p[p.length-1];let m=-1,k=0;for(let i=1;i<p.length-1;i++){const d=segDist(p[i][0],p[i][1],ax,az,bx,bz);if(d>m){m=d;k=i}}
  return m>eps?[...rdpP(p.slice(0,k+1),eps).slice(0,-1),...rdpP(p.slice(k),eps)]:[p[0],p[p.length-1]]}
// Kâbe çevresinden (mataf kenarı) başlayan zahmet alanı
const vgSrc=()=>{const src=[];for(let a=0;a<24;a++)src.push(vgI(Math.cos(a/24*6.2832)*40,Math.sin(a/24*6.2832)*40));for(const [x,z] of NUCLEI)src.push(vgI(x,z));return src};
const VKAB=vgDijkstra(VG.cost,vgSrc());
// yoğunluk için dalgalanmasız zahmet: vadi boyunca gerçek uzaklığa yakın, yamaç aşmak uzak sayılır
const VKAB0=vgDijkstra(VG.cost0,vgSrc());
const vgeo=(x,z)=>{const k=vgI(x,z);return k<0?1e9:VKAB0.D[k]+40};
{ // sokakları zahmet ağacından çıkar: hedeften Kâbe'ye doğru geri yürü; daha önce açılmış bir sokağa değince dur (orada birleşir)
  const used=new Int32Array(VG.nx*VG.nz).fill(-1);
  const mark=(x,z,id,r)=>{for(let dz=-r;dz<=r;dz+=VG.s)for(let dx=-r;dx<=r;dx+=VG.s){const k=vgI(x+dx,z+dz);if(k>=0&&used[k]<0)used[k]=id}};
  const markLine=(pts,id,r)=>{for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],L=Math.hypot(bx-ax,bz-az);for(let t=0;t<=L;t+=4)mark(ax+(bx-ax)*t/L,az+(bz-az)*t/L,id,r)}};
  if(streets[1])markLine(streets[1].pts,1,8);if(streets[2])markLine(streets[2].pts,2,8);Object.values(ROUTES).forEach((r,i)=>markLine(r.filter(p=>Math.hypot(p[0],p[1])<RL+100),50+i,8));
  VG.trace=(x,z,id)=>{let k=vgI(x,z);const pts=[];let guard=0;
    while(k>=0&&guard++<2000){const [px,pz]=vgXZ(k);pts.push([px,pz]);if(used[k]>=0&&used[k]!==id)break;if(Math.hypot(px,pz)<42)break;k=VKAB.prev[k]}
    if(pts.length<3)return null;let q=chaikinP(rdpP(pts.reverse(),2),3);q=rdpP(q,0.8);q[q.length-1]=[x,z];
    for(const p of q)mark(p[0],p[1],id,28);return q};
  // ana sokaklar (Muallâ, Şi'b, batı, kuzeybatı, Safâ'nın arkası) vadiyi izlesin; Safâ–Merve ve çarşı caddesi düz kalır
  for(const i of[0,3,4,5,6]){const S=streets[i];if(!S)continue;const e=S.pts[S.pts.length-1],q=VG.trace(e[0],e[1],10+i);if(q&&q.length>1)S.pts=q}
}
// sel yatağı: Muallâ'dan vadinin en alçak hattını izleyerek Kâbe'nin yanından Mesfele'ye iner (yeni araziden hesaplanır)
// Medine'de Buthân vadisi: güneyden (Kubâ yönü) mescidin batısından kuzeye, Uhud'a doğru akar (temsilî hat)
const WADI=(()=>{if(!MK&&!AY.vadi)return[];const a=MK?vgI(330,-1150):vgI(...AY.vadi[0]),b=MK?vgI(-120,1300):vgI(...AY.vadi[1]),{prev}=vgDijkstra(VG.low,[a],b);const pts=[];let k=b,g=0;
  while(k>=0&&g++<5000){pts.push(vgXZ(k));if(k===a)break;k=prev[k]}
  if(pts.length<10)return!MK?[]:[[330,-1150],[250,-800],[140,-480],[60,-200],[-36,-30],[-48,60],[-28,300],[-40,620],[-70,1000],[-120,1300]];
  return rdpP(chaikinP(rdpP(pts.reverse(),3),3),1.5).map(([x,z])=>{const r=Math.hypot(x,z);return r<48?[x/r*48,z/r*48]:[x,z]})})();
/* houses: lined up along the town's streets and lanes, as in an old Hejazi town. Their number and exact places are a reconstruction. */
const lanes=[...streets.filter(s=>s.w<20).map(s=>s),...Object.values(ROUTES).map(r=>({w:7,pts:r.filter(p=>Math.hypot(p[0],p[1])<RL)})).filter(l=>l.pts.length>1)];
{ // ara sokaklar: vadi tabanında seyrek seçilmiş uçlardan, en uzaktakinden başlayarak; her biri en yakın sokağa bağlanır
  const UC=AY.uclar||{st:90,xr:3000,z0:-3000,z1:3000,g:600,n:30},ends=[],ST=MK?70:UC.st,XR=MK?1200:UC.xr,Z0=MK?-1400:UC.z0,Z1=MK?1300:UC.z1;for(let z=Z0;z<=Z1;z+=ST)for(let x=-XR;x<=XR;x+=ST){const px=x+(hsh(x,z)-0.5)*50,pz=z+(hsh(z+7,x-3)-0.5)*50,g=vgeo(px,pz);
    if(g>150&&g<(MK?1150:UC.g)&&E(px,pz)<315+YF&&slope(px,pz)<0.1&&harraW(px,pz)<0.3)ends.push([px,pz,g])}
  ends.sort((a,b)=>b[2]-a[2]);let n=0;
  for(const [x,z] of ends){if(n>=(MK?40:UC.n))break;if(lanes.some(L=>polyDist(x,z,L.pts)<70))continue;const q=VG.trace(x,z,100+n);if(!q||q.length<2)continue;
    let len=0;for(let i=1;i<q.length;i++)len+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);if(len<40)continue;lanes.push({w:4,pts:q,ara:true});n++}
}
// sokak yakınlığı için hızlı ızgara
const LG=new Map();lanes.forEach((L,li)=>{for(let i=0;i<L.pts.length-1;i++){const [ax,az]=L.pts[i],[bx,bz]=L.pts[i+1],r=L.w/2+3;
  for(let ix=Math.floor((Math.min(ax,bx)-r)/32);ix<=Math.floor((Math.max(ax,bx)+r)/32);ix++)for(let iz=Math.floor((Math.min(az,bz)-r)/32);iz<=Math.floor((Math.max(az,bz)+r)/32);iz++){const k=ix+','+iz;let a=LG.get(k);if(!a){a=[];LG.set(k,a)}a.push([ax,az,bx,bz,L.w/2])}}});
// sel yatağının ortasına ev yapılmaz (sokak sayılmaz, yalnız yerleşimden düşülür)
for(let i=0;i<WADI.length-1;i++){const [ax,az]=WADI[i],[bx,bz]=WADI[i+1];for(let ix=Math.floor((Math.min(ax,bx)-10)/32);ix<=Math.floor((Math.max(ax,bx)+10)/32);ix++)for(let iz=Math.floor((Math.min(az,bz)-10)/32);iz<=Math.floor((Math.max(az,bz)+10)/32);iz++){const k=ix+','+iz;let a=LG.get(k);if(!a){a=[];LG.set(k,a)}a.push([ax,az,bx,bz,5])}}
function laneHit(x,z,pad){const a=LG.get(Math.floor(x/32)+','+Math.floor(z/32));if(!a)return false;for(const s of a)if(segDist(x,z,s[0],s[1],s[2],s[3])<s[4]+pad)return true;return false}
function laneDist(x,z){let m=1e9;for(let ix=Math.floor(x/32)-2;ix<=Math.floor(x/32)+2;ix++)for(let iz=Math.floor(z/32)-2;iz<=Math.floor(z/32)+2;iz++){const a=LG.get(ix+','+iz);if(a)for(const s of a)m=Math.min(m,segDist(x,z,s[0],s[1],s[2],s[3])-s[4])}return m}
const houses=[];
function houseFits(x,z,w,d,ry){
  if(nobuild(x,z,Math.max(w,d)/2))return null;
  const ex=(w*Math.abs(Math.cos(ry))+d*Math.abs(Math.sin(ry)))/2,ez=(w*Math.abs(Math.sin(ry))+d*Math.abs(Math.cos(ry)))/2;
  if(Math.hypot(x,z)<36+Math.max(ex,ez))return null;
  if(Math.abs(x-NEDVE.x)<NEDVE.w/2+4+ex&&Math.abs(z-NEDVE.z)<NEDVE.d/2+4+ez)return null;
  const c=Math.cos(ry),s=Math.sin(ry),pts=[[0,0]];for(const a of[-1,1])for(const b of[-1,1])pts.push([a*w/2,b*d/2]);
  for(const [lx,lz] of pts){const px=x+lx*c+lz*s,pz=z-lx*s+lz*c;if(laneHit(px,pz,0.4))return null;if(E(px,pz)>318+YF)return null}
  const hs=pts.map(([lx,lz])=>H(x+lx*c+lz*s,z-lx*s+lz*c)),mn=Math.min(...hs),mx=Math.max(...hs);if(mx-mn>2.6)return null;
  const b={x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez};
  for(let ix=Math.floor((b.x0-2)/CELL);ix<=Math.floor((b.x1+2)/CELL);ix++)for(let iz=Math.floor((b.z0-2)/CELL);iz<=Math.floor((b.z1+2)/CELL);iz++){const ar=grid.get(ix+','+iz);if(ar)for(const o of ar)if(b.x0<o.x1+0.3&&b.x1>o.x0-0.3&&b.z0<o.z1+0.3&&b.z1>o.z0-0.3)return null}
  return {b,mn,mx};
}
// aile avluları: alçak, köşeleri yumuşatılmış kerpiç-taş duvarla çevrili; içinde 1–3 ev, kapıları avluya bakar; sokağa bir kapı boşluğu
// merkezde sık ve büyük, yamaçlara doğru seyrek ve küçük. Avluların sayısı ve tek tek yerleri temsilîdir.
const walls=[],yards=[],huts=[],YG=new Map();
function yardFree(b){for(let ix=Math.floor(b.x0/32);ix<=Math.floor(b.x1/32);ix++)for(let iz=Math.floor(b.z0/32);iz<=Math.floor(b.z1/32);iz++){const a=YG.get(ix+','+iz);if(a)for(const o of a)if(b.x0<o.x1&&b.x1>o.x0&&b.z0<o.z1&&b.z1>o.z0)return false}return true}
function yardAdd(b){for(let ix=Math.floor(b.x0/32);ix<=Math.floor(b.x1/32);ix++)for(let iz=Math.floor(b.z0/32);iz<=Math.floor(b.z1/32);iz++){const k=ix+','+iz;let a=YG.get(k);if(!a){a=[];YG.set(k,a)}a.push(b)}}
function compFits(x,z,W,D,ry){
  if(nobuild(x,z,Math.max(W,D)/2))return null;
  const c=Math.cos(ry),s=Math.sin(ry),ex=(W*Math.abs(c)+D*Math.abs(s))/2,ez=(W*Math.abs(s)+D*Math.abs(c))/2;
  if(Math.hypot(x,z)<38+Math.max(ex,ez))return null;
  if(Math.abs(x-NEDVE.x)<NEDVE.w/2+5+ex&&Math.abs(z-NEDVE.z)<NEDVE.d/2+5+ez)return null;
  const hs=[];for(const a of[-1,-0.5,0,0.5,1])for(const b of[-1,0,1]){const px=x+a*W/2*c+b*D/2*s,pz=z-a*W/2*s+b*D/2*c;
    if(laneHit(px,pz,0.7))return null;if(E(px,pz)>318+YF)return null;hs.push(H(px,pz))}
  const mn=Math.min(...hs),mx=Math.max(...hs);if(mx-mn>4.2)return null;
  const b={x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez};if(!yardFree(b))return null;
  for(let ix=Math.floor((b.x0-2)/CELL);ix<=Math.floor((b.x1+2)/CELL);ix++)for(let iz=Math.floor((b.z0-2)/CELL);iz<=Math.floor((b.z1+2)/CELL);iz++){const ar=grid.get(ix+','+iz);if(ar)for(const o of ar)if(b.x0<o.x1+0.3&&b.x1>o.x0-0.3&&b.z0<o.z1+0.3&&b.z1>o.z0-0.3)return null}
  return b}
function addHouse(x,z,w,d,ry,face,two){
  const c=Math.cos(ry),s=Math.sin(ry),ex=(w*Math.abs(c)+d*Math.abs(s))/2,ez=(w*Math.abs(s)+d*Math.abs(c))/2;
  const hs=[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>H(x+a*w/2*c+b*d/2*s,z-a*w/2*s+b*d/2*c)),mn=Math.min(...hs),mx=Math.max(...hs);
  if(mx-mn>2.8)return null;
  for(const a of[-1,0,1])for(const bb of[-1,0,1]){const px=x+a*w/2*c+bb*d/2*s,pz=z-a*w/2*s+bb*d/2*c;if(laneHit(px,pz,0.5))return null}
  const b={x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez};addBox(b);
  const hh={x,z,w,d,ry,base:mn-0.6,h:(two?5.8+rnd()*1.2:3.1+rnd()*0.8)+(mx-mn)+0.6,roof:two?rnd()<0.5:rnd()<0.12,face,tone:rnd(),thatch:rnd()<0.8};houses.push(hh);
  b.o={x,z,c,s,hw:w/2,hd:d/2,top:hh.base+hh.h+0.6};return hh}
function addWall(ax,az,bx_,bz){const L=Math.hypot(bx_-ax,bz-az);if(L<0.4)return;const n=Math.max(1,Math.ceil(L/4.5));
  for(let k=0;k<n;k++){const x0=ax+(bx_-ax)*k/n,z0=az+(bz-az)*k/n,x1=ax+(bx_-ax)*(k+1)/n,z1=az+(bz-az)*(k+1)/n,l=L/n,ux=(x1-x0)/l,uz=(z1-z0)/l;
    const h0=H(x0,z0),h1=H(x1,z1),mx=(x0+x1)/2,mz=(z0+z1)/2,ry=Math.atan2(-uz,ux),wh=1.25+hsh(mx*3,mz*3)*0.4;
    if(laneHit(mx,mz,0.6)||laneHit(x0,z0,0.5)||laneHit(x1,z1,0.5))continue;
    walls.push({x:mx,z:mz,l:l+0.3,ry,base:Math.min(h0,h1)-0.35,h:wh+Math.abs(h1-h0)+0.35});
    const c=Math.cos(ry),s=Math.sin(ry),ex=(l*Math.abs(c)+0.5*Math.abs(s))/2+0.2,ez=(l*Math.abs(s)+0.5*Math.abs(c))/2+0.2;
    addBox({x0:mx-ex,x1:mx+ex,z0:mz-ez,z1:mz+ez,o:{x:mx,z:mz,c,s,hw:l/2+0.1,hd:0.25,top:Math.max(h0,h1)+wh}})}}
{
  const segs=[];for(const L of lanes)for(let k=0;k<L.pts.length-1;k++){const [ax,az]=L.pts[k],[bx_,bz]=L.pts[k+1],len=Math.hypot(bx_-ax,bz-az);if(len>0.01)segs.push([ax,az,bx_,bz,Math.atan2(-(bz-az)/len,(bx_-ax)/len)])}
  const SP=21;
  // Medine: her köyün çekirdeği küçük, aralarında hurmalıklar (aşağıda)
  const [GZ0,GZ1,GX,CORE,DEC,CAP]=MK?[-1450,1300,1250,300,260,1150]:(AY.ev||[-3000,3000,3000,0,1,0]);
  for(let gz=GZ0;gz<=GZ1;gz+=SP)for(let gx2=-GX;gx2<=GX;gx2+=SP){
    const x=gx2+(rnd()-.5)*6,z=gz+(rnd()-.5)*6,dist=vgeo(x,z);if(dist>CAP)continue;
    // vadi boyunca uzaklık (yamaç aşmak uzak sayılır); merkezden uzakta evler sokak kenarına dizilir
    const ld=dist>280?laneDist(x,z):0;let p=dist<CORE?0.97:0.97*Math.exp(-(dist-CORE)/DEC);if(ld>16)p*=Math.exp(-(ld-16)/(dist<600?70:28));if(rnd()>p)continue;
    if(E(x,z)>316+YF||harraW(x,z)>0.35)continue;
    if(dist>320&&(vn(x/90+4.1,z/90-2.7)<-0.4||slope(x,z)>0.12))continue;   // kenarlarda boş açıklıklar, yamaçlar boş
    if(dist>430&&rnd()<0.45){if(!nobuild(x,z,5)&&!boxHit(x,z,5)&&!onLane(x,z,4)&&slope(x,z)<0.07&&yardFree({x0:x-4,x1:x+4,z0:z-4,z1:z+4})){const r=2+rnd()*1.1;huts.push([x,z,r]);addBox({x0:x-r-0.3,x1:x+r+0.3,z0:z-r-0.3,z1:z+r+0.3,o:{x,z,c:1,s:0,hw:r*0.9,hd:r*0.9,top:H(x,z)+3}})}continue}
    let best=1e9,ang=0,bs=null;for(const sg of segs){const dd=segDist(x,z,sg[0],sg[1],sg[2],sg[3]);if(dd<best){best=dd;ang=sg[4];bs=sg}}
    const face=((x-bs[0])*Math.sin(ang)+(z-bs[1])*Math.cos(ang))>0?2:0,fs=face===2?-1:1,ry=ang+(rnd()-.5)*0.12;
    const k=dist<300?1:dist<550?0.88:0.76;
    let W=(15+rnd()*7)*k,D=(14+rnd()*6)*k,b=compFits(x,z,W,D,ry);
    if(!b){W*=0.72;D*=0.72;b=compFits(x,z,W,D,ry)}
    if(!b){const w=7+rnd()*3.5,d=7+rnd()*3.5;const f=houseFits(x,z,w,d,ry);if(!f)continue;addHouse(x,z,w,d,ry,face,rnd()<(dist<300?0.35:0.12));continue}
    yardAdd(b);
    const c=Math.cos(ry),s=Math.sin(ry),Wp=(lx,lz)=>[x+lx*c+lz*fs*s,z-lx*s+lz*fs*c];   // lz>0: sokağa doğru
    const two=()=>rnd()<(dist<300?0.38:0.12);
    // arkadaki ev (kapısı avluya)
    const bw=Math.min(W-1.6,6.5+rnd()*4),bd=5.8+rnd()*2.2,bxo=(rnd()-.5)*(W-bw-1.2);
    let q=Wp(bxo,-(D/2-0.4-bd/2));addHouse(q[0],q[1],bw,bd,ry,face,two());
    let used=bd+0.9;const yard={x,z,ry,fs,W,D,used,items:[]};
    // yan evler
    for(const sd of[-1,1]){if(rnd()>(sd<0?0.72:0.45))continue;const sw=5+rnd()*2,sdp=5.5+rnd()*3;if(used+sdp>D-3.2)continue;
      q=Wp(sd*(W/2-0.4-sw/2),-(D/2)+used+sdp/2);const hh=addHouse(q[0],q[1],sw,sdp,ry,sd<0?(fs>0?1:1):(3),two());if(hh)yard[sd<0?'L':'R']={w:sw,d:sdp}}
    // dört yanda duvar: köşeler pahlı, sokak tarafında kapı boşluğu
    const ch=1.3,gx=(rnd()-.5)*(W-7)*0.6,gw=2.6,hw=W/2,hd=D/2;
    const P8=[[-hw+ch,-hd],[hw-ch,-hd],[hw,-hd+ch],[hw,hd-ch],[hw-ch,hd],[gx+gw/2,hd]];
    const P8b=[[gx-gw/2,hd],[-hw+ch,hd],[-hw,hd-ch],[-hw,-hd+ch],[-hw+ch,-hd]];
    for(const pl of[P8,P8b])for(let i=0;i<pl.length-1;i++){const a=Wp(pl[i][0],pl[i][1]),bb=Wp(pl[i+1][0],pl[i+1][1]);addWall(a[0],a[1],bb[0],bb[1])}
    yard.gate=Wp(gx,hd);yard.gx=gx;yards.push(yard);
  }
}


/* house meshes: walls, roof rooms, parapets, doors, roof beams and small windows */
const unitBox=new THREE.BoxGeometry(1,1,1);unitBox.translate(0,0.5,0);
const houseMat=MAT({color:0xffffff,map:texWall,roughness:0.95});
// birim kutu ölçeklenince doku uzamasın: her yüzde gerçek metreyle döşenir; duvar dibi toz ve sel izinden koyu
houseMat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vHy;')
    .replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
  vec3 isc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec3 lp=position*isc;vec2 off=instanceMatrix[3].xz*0.37;
  vMapUv=(abs(normal.y)>0.5?lp.xz:abs(normal.x)>0.5?lp.zy:lp.xy)/2.4+off;vHy=lp.y;
#else
  vHy=1.0;
#endif`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHy;')
    .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(0.66,1.0,smoothstep(0.45,1.6,vHy));');
};
const tones=[0xc8bba6,0xbcae99,0xd1c3ab,0xb0a28d,0xc2b29a,0xa99b88,0xcdbb9f].map(c=>new THREE.Color(c));   // yerel taş ve kerpiç: grimsi bej
{
  const N=Math.max(1,houses.length);
  const hMesh=new THREE.InstancedMesh(unitBox,houseMat,N),rMesh=new THREE.InstancedMesh(unitBox,houseMat,N),pMesh=new THREE.InstancedMesh(unitBox,houseMat,N*4);
  const dMesh=new THREE.InstancedMesh(unitBox,MAT({color:0x17110c,roughness:1}),N);   // kapı boşluğu
  const lMesh=new THREE.InstancedMesh(unitBox,MAT({color:0x5a3d26,map:texWood}),N);       // kapı üstü hatıl
  const cMesh=new THREE.InstancedMesh(unitBox,MAT({color:0xffffff,map:texCloth,side:THREE.DoubleSide}),N);  // kapı perdesi
  const aMesh=new THREE.InstancedMesh(unitBox,MAT({color:0x9c8150,map:texWood,roughness:1}),N);           // hurma dalı gölgelik
  const postGeo=new THREE.CylinderGeometry(0.06,0.07,2.3,5);postGeo.translate(0,1.15,0);
  const poMesh=new THREE.InstancedMesh(postGeo,MAT({color:0x5a3d26}),N*2);
  const jarGeo=new THREE.LatheGeometry([[0.001,0],[0.16,0.02],[0.24,0.2],[0.25,0.38],[0.17,0.58],[0.1,0.66],[0.12,0.72]].map(([a,b])=>new THREE.Vector2(a,b)),10);
  const jMesh=new THREE.InstancedMesh(jarGeo,MAT({color:0x9a5b3a,roughness:0.85}),N*2);
  const curtains=[0x7b2d26,0x3d4c6c,0x8a6a48,0x5a4636,0xb08a4a,0x6a3a34].map(c=>new THREE.Color(c));let lc=0,cc=0,ac=0,poc=0,jc=0;
  const beamGeo=new THREE.CylinderGeometry(0.09,0.09,0.8,5);beamGeo.rotateX(Math.PI/2);
  const bMesh=new THREE.InstancedMesh(beamGeo,MAT({color:0x5a3d26,map:texWood}),N*10);
  const wMesh=new THREE.InstancedMesh(unitBox,MAT({color:0x1e1611}),N*3);
  const dm=new THREE.Object3D(),col=new THREE.Color();let rc=0,pc=0,bc=0,wc=0;
  houses.forEach((h,i)=>{
    const base=tones[Math.floor(h.tone*tones.length)],c=Math.cos(h.ry),s=Math.sin(h.ry),top=h.base+h.h;
    dm.position.set(h.x,h.base,h.z);dm.rotation.set(0,h.ry,0);dm.scale.set(h.w,h.h,h.d);dm.updateMatrix();hMesh.setMatrixAt(i,dm.matrix);hMesh.setColorAt(i,base);
    if(h.roof){const sx=(rnd()<.5?-1:1)*h.w*0.24,sz=(rnd()<.5?-1:1)*h.d*0.24;dm.position.set(h.x+sx*c+sz*s,top,h.z-sx*s+sz*c);dm.scale.set(h.w*0.42,2.4,h.d*0.42);dm.updateMatrix();
      rMesh.setMatrixAt(rc,dm.matrix);col.copy(base).offsetHSL(0,0,0.04);rMesh.setColorAt(rc++,col)}
    const W=(lx,lz)=>[h.x+lx*c+lz*s,h.z-lx*s+lz*c];
    for(const [lx,lz,sw,sd] of [[0,h.d/2-0.15,h.w,0.3],[0,-h.d/2+0.15,h.w,0.3],[h.w/2-0.15,0,0.3,h.d],[-h.w/2+0.15,0,0.3,h.d]]){const q=W(lx,lz);dm.position.set(q[0],top,q[1]);dm.rotation.set(0,h.ry,0);dm.scale.set(sw,0.55,sd);dm.updateMatrix();pMesh.setMatrixAt(pc,dm.matrix);pMesh.setColorAt(pc++,base)}
    const a=h.ry+h.face*Math.PI/2,ext=(h.face%2?h.w:h.d)/2+0.06,px=h.x+Math.sin(a)*ext,pz=h.z+Math.cos(a)*ext;
    const gy=Math.max(h.base,H(px,pz)-0.1);
    dm.position.set(px,gy,pz);dm.rotation.set(0,a,0);dm.scale.set(1.05,2.05,0.1);dm.updateMatrix();dMesh.setMatrixAt(i,dm.matrix);
    dm.position.set(px+Math.sin(a)*0.06,gy+2.05,pz+Math.cos(a)*0.06);dm.scale.set(1.6,0.2,0.22);dm.updateMatrix();lMesh.setMatrixAt(lc++,dm.matrix);
    if(h.tone>0.35){dm.position.set(px+Math.sin(a)*0.08,gy+0.5,pz+Math.cos(a)*0.08);dm.scale.set(0.95,1.5,0.02);dm.updateMatrix();cMesh.setMatrixAt(cc,dm.matrix);cMesh.setColorAt(cc++,curtains[Math.floor(h.tone*97)%curtains.length])}
    // kapı önünde hurma dalından gölgelik ve su küpleri
    const ox=Math.cos(a),oz=-Math.sin(a),fx=Math.sin(a),fz=Math.cos(a);
    if(h.tone*7%1<0.42&&!LOW){dm.position.set(px+fx*1.0,gy+2.25,pz+fz*1.0);dm.rotation.set(0.06,a,0);dm.scale.set(3.0,0.07,2.0);dm.updateMatrix();aMesh.setMatrixAt(ac++,dm.matrix);
      for(const sd of[-1,1]){dm.position.set(px+fx*1.9+ox*sd*1.35,gy-0.05,pz+fz*1.9+oz*sd*1.35);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();poMesh.setMatrixAt(poc++,dm.matrix)}}
    if(h.tone*13%1<0.55){const n2=1+(h.tone*31%1<0.4?1:0);for(let k=0;k<n2;k++){const sd=k?-0.95:0.95;dm.position.set(px+fx*0.45+ox*sd,gy-0.02,pz+fz*0.45+oz*sd);dm.rotation.set(0,k,0);dm.scale.setScalar(0.9+k*0.15);dm.updateMatrix();jMesh.setMatrixAt(jc++,dm.matrix)}}
    if(h.tone<0.6){const fl=(h.face%2?h.d:h.w),n=Math.floor(fl/1.5);for(let k=0;k<n&&bc<N*10;k++){const t=(k+0.5)/n*fl-fl/2,o=ext+0.35;
      dm.position.set(h.x+Math.cos(a)*t+Math.sin(a)*o,top-0.3,h.z-Math.sin(a)*t+Math.cos(a)*o);dm.rotation.set(0,a,0);dm.scale.set(1,1,1);dm.updateMatrix();bMesh.setMatrixAt(bc++,dm.matrix)}}
    for(let k=1;k<=3;k++){if(rnd()<0.45)continue;const fa=h.ry+((h.face+k)%4)*Math.PI/2,fe=(((h.face+k)%4)%2?h.w:h.d)/2+0.04;
      dm.position.set(h.x+Math.sin(fa)*fe,top-1.5,h.z+Math.cos(fa)*fe);dm.rotation.set(0,fa,0);dm.scale.set(0.55,0.8,0.12);dm.updateMatrix();wMesh.setMatrixAt(wc++,dm.matrix)}
  });
  hMesh.count=houses.length;dMesh.count=houses.length;rMesh.count=rc;pMesh.count=pc;bMesh.count=LOW?0:bc;wMesh.count=LOW?0:wc;lMesh.count=lc;cMesh.count=cc;aMesh.count=ac;poMesh.count=poc;jMesh.count=LOW?0:jc;
  for(const m of [hMesh,rMesh,pMesh,dMesh,bMesh,wMesh,lMesh,cMesh,aMesh,poMesh,jMesh]){if(m.instanceColor)m.instanceColor.needsUpdate=true;m.instanceMatrix.needsUpdate=true;m.castShadow=m!==wMesh;m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
}

/* avlu duvarları, hurma dalı ve çalı örtülü damlar, avlu içi: ağıl, akasya, küp ve ocak */
{
  const wm=new THREE.InstancedMesh(unitBox,houseMat,Math.max(1,walls.length)),dm=new THREE.Object3D(),col=new THREE.Color();
  walls.forEach((w,i)=>{dm.position.set(w.x,w.base,w.z);dm.rotation.set(0,w.ry,0);dm.scale.set(w.l,w.h,0.5);dm.updateMatrix();wm.setMatrixAt(i,dm.matrix);
    col.copy(tones[Math.floor(hsh(w.x,w.z)*tones.length)]).offsetHSL(0,0.02,-0.03);wm.setColorAt(i,col)});
  if(wm.instanceColor)wm.instanceColor.needsUpdate=true;wm.castShadow=wm.receiveShadow=true;wm.frustumCulled=false;scene.add(wm);
  // dam örtüsü: parapetin içinde, hurma dalı ve çalı
  const thc=[0xb8a27a,0xa08860,0xc4ad84,0x9a8058,0xaf9670].map(c=>new THREE.Color(c)),th=houses.filter(h=>h.thatch),tmh=new THREE.InstancedMesh(unitBox,MAT({color:0xffffff,map:texThatch,roughness:1}),Math.max(1,th.length));
  th.forEach((h,i)=>{dm.position.set(h.x,h.base+h.h-0.02,h.z);dm.rotation.set(0,h.ry,0);dm.scale.set(h.w-0.5,0.16,h.d-0.5);dm.updateMatrix();tmh.setMatrixAt(i,dm.matrix);
    tmh.setColorAt(i,thc[Math.floor(h.tone*thc.length)])});
  if(tmh.instanceColor)tmh.instanceColor.needsUpdate=true;tmh.receiveShadow=true;tmh.frustumCulled=false;scene.add(tmh);
  // yuvarlak ağıl: alçak taş duvar, bir yanı açık
  const penGeo=new THREE.CylinderGeometry(1,1,1,20,1,true,0.5,5.4);penGeo.translate(0,0.5,0);{const u=penGeo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*7,u.getY(i)*0.6)}
  const pens=[],trees=[],ovens=[];
  for(const y of yards){const c=Math.cos(y.ry),s=Math.sin(y.ry),Wp=(lx,lz)=>[y.x+lx*c+lz*y.fs*s,y.z-lx*s+lz*y.fs*c];
    const free=y.D-y.used-0.6;if(free<2.5)continue;
    const r=Math.min(2.6,free/2-0.4,y.W/4);const side=y.gx>0?-1:1;
    if(r>1.6&&rnd()<0.35&&Math.hypot(y.x,y.z)>220){const q=Wp(side*(y.W/2-0.5-r),y.D/2-0.5-r);pens.push([q[0],q[1],r,y.ry+rnd()*6.28]);
      for(let k=0;k<8;k++){const a=k/8*6.283;if(k===2)continue;const px=q[0]+Math.cos(a)*r,pz=q[1]+Math.sin(a)*r;addBox({x0:px-0.6,x1:px+0.6,z0:pz-0.6,z1:pz+0.6,o:{x:px,z:pz,c:1,s:0,hw:0.35,hd:0.35,top:H(px,pz)+1}})}}
    else if(rnd()<0.55){const q=Wp(side*(y.W/4),y.D/2-free/2-0.4);trees.push([q[0],q[1]])}
    if(rnd()<0.4){const q=Wp(-side*(y.W/2-1.3),-y.D/2+y.used+0.8);ovens.push(q)}}
  // yolların ve avluların dışında tek tük akasya
  for(let t=0;t<2600&&trees.length<(LOW?260:620);t++){const x=(rnd()*2-1)*1300,z=(rnd()*2-1)*1500;if(slope(x,z)>0.22||excluded(x,z,3)||onLane(x,z,3)||boxHit(x,z,3.5)||!yardFree({x0:x-2,x1:x+2,z0:z-2,z1:z+2}))continue;trees.push([x,z])}
  const pm=new THREE.InstancedMesh(penGeo,MAT({color:0xa69a8a,map:texStone,side:THREE.DoubleSide}),Math.max(1,pens.length));
  pens.forEach(([x,z,r,a],i)=>{dm.position.set(x,H(x,z)-0.15,z);dm.rotation.set(0,a,0);dm.scale.set(r,1.15,r);dm.updateMatrix();pm.setMatrixAt(i,dm.matrix)});
  pm.castShadow=pm.receiveShadow=true;pm.frustumCulled=false;scene.add(pm);
  // tandır: kerpiç kubbe
  const ov=new THREE.InstancedMesh(new THREE.SphereGeometry(0.55,10,6,0,6.283,0,1.6),MAT({color:0x8a6a4c,map:texPlaster}),Math.max(1,ovens.length));
  ovens.forEach(([x,z],i)=>{dm.position.set(x,H(x,z)-0.05,z);dm.rotation.set(0,0,0);dm.scale.set(1,0.8,1);dm.updateMatrix();ov.setMatrixAt(i,dm.matrix)});ov.castShadow=true;ov.frustumCulled=false;scene.add(ov);
  // akasya: eğri gövde, yayvan düz taç
  const trunkG=mergeGeos([[new THREE.CylinderGeometry(0.1,0.18,2.4,6),[0,1.2,0],[0,0,0.12]],[new THREE.CylinderGeometry(0.06,0.1,1.6,5),[0.35,2.6,0],[0,0,-0.7]],[new THREE.CylinderGeometry(0.06,0.1,1.5,5),[-0.3,2.5,0.1],[0.2,0,0.8]]]);
  const crownG=mergeGeos([[new THREE.IcosahedronGeometry(1,1),[0,3.2,0],null,[2.6,0.42,2.2]],[new THREE.IcosahedronGeometry(1,1),[1.1,3.0,0.5],null,[1.5,0.32,1.3]],[new THREE.IcosahedronGeometry(1,1),[-1.2,3.05,-0.4],null,[1.4,0.3,1.4]]]);
  const mkAcacia=(trees)=>{const dm=new THREE.Object3D();
  const tr=new THREE.InstancedMesh(trunkG,MAT({color:0x4e3a2a}),Math.max(1,trees.length)),cr=new THREE.InstancedMesh(crownG,MAT({color:0x6b6a3a,flatShading:true}),Math.max(1,trees.length));
  const leaf=[0x6b6a3a,0x5d5f34,0x7a7442,0x666036].map(c=>new THREE.Color(c));
  trees.forEach(([x,z],i)=>{const sc=0.8+rnd()*0.55;dm.position.set(x,H(x,z)-0.1,z);dm.rotation.set(0,rnd()*6.28,0);dm.scale.set(sc,sc*(0.85+rnd()*0.3),sc);dm.updateMatrix();tr.setMatrixAt(i,dm.matrix);cr.setMatrixAt(i,dm.matrix);cr.setColorAt(i,leaf[i%4]);
    addBox({x0:x-0.6,x1:x+0.6,z0:z-0.6,z1:z+0.6,o:{x,z,c:1,s:0,hw:0.22,hd:0.22,top:H(x,z)+3}})});
  if(cr.instanceColor)cr.instanceColor.needsUpdate=true;tr.castShadow=cr.castShadow=true;tr.frustumCulled=cr.frustumCulled=false;scene.add(tr);scene.add(cr);};
  mkAcacia(trees);window.__acacMk=mkAcacia;
  // yuvarlak kulübeler (kaynakta: Mekkeliler önceleri evlerini Kâbe'ye saygıdan yuvarlak yapardı): taş-kerpiç duvar, konik çalı dam, kapı boşluğu
  const hwG=new THREE.CylinderGeometry(1,1.06,1,16,1,true);hwG.translate(0,0.5,0);{const u=hwG.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*6,u.getY(i)*0.9)}const hrG=new THREE.ConeGeometry(1.22,1,16,1);hrG.translate(0,0.5,0);
  const hW=new THREE.InstancedMesh(hwG,MAT({color:0xffffff,map:texWall,side:THREE.DoubleSide,roughness:0.95}),Math.max(1,huts.length)),hR=new THREE.InstancedMesh(hrG,MAT({color:0xffffff,map:texThatch,roughness:1}),Math.max(1,huts.length)),hD=new THREE.InstancedMesh(unitBox,MAT({color:0x17110c}),Math.max(1,huts.length));
  huts.forEach(([x,z,r],i)=>{const y=H(x,z)-0.2,h=2.1+rnd()*0.4,a=rnd()*6.28;dm.position.set(x,y,z);dm.rotation.set(0,a,0);dm.scale.set(r,h,r);dm.updateMatrix();hW.setMatrixAt(i,dm.matrix);hW.setColorAt(i,tones[i%tones.length]);
    dm.position.set(x,y+h-0.05,z);dm.scale.set(r,1.3+r*0.25,r);dm.updateMatrix();hR.setMatrixAt(i,dm.matrix);hR.setColorAt(i,thc[i%thc.length]);
    dm.position.set(x+Math.sin(a)*r*1.0,y+0.15,z+Math.cos(a)*r*1.0);dm.scale.set(0.9,1.75,0.12);dm.updateMatrix();hD.setMatrixAt(i,dm.matrix)});
  for(const m of [hW,hR,hD]){if(m.instanceColor)m.instanceColor.needsUpdate=true;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
  window.__yard={huts:huts.length,walls:walls.length,yards:yards.length,pens:pens.length,trees:trees.length,houses:houses.length};
}

/* shrubs across the whole region */
{
  const g=new THREE.IcosahedronGeometry(1,0);g.translate(0,0.6,0);
  const m=new THREE.InstancedMesh(g,MAT({color:0x5f5c3a}),1500);const dm=new THREE.Object3D();let n=0;
  for(let t=0;t<9000&&n<1500*PF;t++){const near=rnd()<0.35;const x=near?(rnd()*2-1)*1500:VX0+rnd()*(VX1-VX0),z=near?(rnd()*2-1)*1500:VZ0+rnd()*(VZ1-VZ0);
    if(excluded(x,z,2)||boxHit(x,z,3))continue;const s=0.8+rnd()*1.8;dm.position.set(x,H(x,z)-0.3,z);dm.scale.set(s*1.3,s*0.8,s*1.3);dm.rotation.y=rnd()*3;dm.updateMatrix();m.setMatrixAt(n++,dm.matrix)}
  m.count=n;scene.add(m);
}

/* ---------- Kâbe ---------- */
const KT=Math.PI/4,KX=9.9,KZ=11.7,KB=H(0,0);
const tm=(o,tile)=>{const m=MAT(o);m.userData.tile=tile;return m};
const matStone=tm({color:0x9a948d,map:texStone},2.2),matStoneOld=tm({color:0xa89f92,map:texStone},2.6);
const matWood=tm({color:0x8a603e,map:texWood},1.2),matDark=tm({color:0x4a3322,map:texWood},1.0);
const matHatim=tm({color:0xc4bbad,map:texStone},1.6),matHacer=MAT({color:0x14100e});
function bx(w,h,d,mat,x,y,z,parent){const m=new THREE.Mesh(mat.userData.tile?boxUV(w,h,d,mat.userData.tile):new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
// Kâbe tek dönemde: Kureyş'in 605'teki yeniden yapımından sonraki hâli (600'lü yılların Mekke'si)
const k606=new THREE.Group();k606.position.set(0,KB,0);k606.rotation.y=KT;k606.visible=MK;if(MK)scene.add(k606);
{
  let y=0,i=0;const top=9;
  while(y<top-0.01){const st=i%2===0,hh=Math.min(st?0.62:0.2,top-y);bx(st?KX:KX+0.06,hh,st?KZ:KZ+0.06,st?matStone:matWood,0,y+hh/2,0,k606);y+=hh;i++}
  bx(KX+0.3,0.35,KZ+0.3,matWood,0,top+0.17,0,k606);bx(0.22,3,1.9,matDark,KX/2+0.06,3.6,2.2,k606);bx(0.25,0.22,1.4,matWood,0,top-0.05,-KZ/2-0.7,k606);
  const a=KX/2+0.6,b=8.6,cz=-KZ/2,N=18;
  for(let j=0;j<N;j++){const t0=Math.PI*(0.12+0.76*j/N),t1=Math.PI*(0.12+0.76*(j+1)/N);const p0=[a*Math.cos(t0),cz-b*Math.sin(t0)],p1=[a*Math.cos(t1),cz-b*Math.sin(t1)];
    const m=bx(1.3,1.3,Math.hypot(p1[0]-p0[0],p1[1]-p0[1])+0.15,matHatim,(p0[0]+p1[0])/2,0.65,(p0[1]+p1[1])/2,k606);m.rotation.y=Math.atan2(p1[0]-p0[0],p1[1]-p0[1])}
}
// örtü (kisve): cahiliyede Kâbe'ye farklı kumaşlar asılır, eskisi indirilmeden yenisi üstüne asılırdı (Ezrakî). Yemen'in çizgili bezleri ve koyu yünlü örtüler; biçimi temsilîdir
{
  const cl=[0x6a2a26,0xd9cdb4,0x2e2a40,0x8a6a3a,0x4a3a34,0x7a3a2a].map(c=>new THREE.Color(c)),top=9;
  const mats=[MAT({color:0xffffff,map:texStripe,side:THREE.DoubleSide,roughness:0.95}),MAT({color:0xffffff,map:texCloth,side:THREE.DoubleSide,roughness:1})];
  const face=(len,nx,nz,rot,door)=>{const n=Math.max(3,Math.round(len/1.55));for(let i=0;i<n;i++){const w=len/n+0.12,c=-len/2+(i+0.5)*len/n;
      const lo=door&&c>1.1&&c<3.3?5.3:0.9+((i*7)%3)*0.25,hgt=top-0.05-lo;const g=new THREE.PlaneGeometry(w,hgt,3,8),p=g.attributes.position;
      for(let k=0;k<p.count;k++){const y=p.getY(k),x=p.getX(k);p.setZ(k,0.03+0.05*Math.sin(x*3+i)+0.04*(0.5-y/hgt)*Math.sin(i*2.1))}g.computeVertexNormals();
      const m=new THREE.Mesh(g,mats[(i+(door?1:0))%2].clone());m.material.color.copy(cl[Math.abs(i*5+(door?2:0)+Math.round(nx*3+nz*5)+12)%cl.length]);
      const off=0.04+(i%2)*0.03;m.position.set(nx*(KX/2+off)+(nz?c:0),lo+hgt/2,nz*(KZ/2+off)+(nx?c:0));m.rotation.y=rot;m.castShadow=true;m.receiveShadow=true;k606.add(m)}};
  face(KZ,1,0,Math.PI/2,true);face(KZ,-1,0,-Math.PI/2,false);face(KX,0,1,0,false);face(KX,0,-1,Math.PI,false);
}
{const s=new THREE.Mesh(new THREE.SphereGeometry(0.32,12,8),matHacer);s.scale.set(1,0.8,0.6);s.position.set(KX/2+0.05,1.5,KZ/2+0.05);s.rotation.y=Math.PI/4;k606.add(s)}

/* Zemzem */
if(MK){
  const g=new THREE.Group();g.position.set(ZEM[0],H(ZEM[0],ZEM[1]),ZEM[1]);scene.add(g);
  const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.8,0.9,20,1,true),MAT({color:0x857c70,side:THREE.DoubleSide}));ring.position.y=0.45;g.add(ring);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(1.75,0.18,6,20),matStoneOld);lip.rotation.x=Math.PI/2;lip.position.y=0.9;g.add(lip);
  const water=new THREE.Mesh(new THREE.CircleGeometry(1.6,20),MAT({color:0x1d2b30}));water.rotation.x=-Math.PI/2;water.position.y=0.25;g.add(water);
  bx(0.18,2.6,0.18,matWood,-1.9,1.3,0,g);bx(0.18,2.6,0.18,matWood,1.9,1.3,0,g);bx(4,0.18,0.18,matWood,0,2.55,0,g);bx(2.6,0.5,0.9,matStoneOld,0,0.25,2.6,g);
}
/* Makâm-ı İbrâhim: Hz. İbrâhim'in Kâbe'yi yaparken üzerine çıktığı taş. Rivayete göre o dönemde Kâbe duvarının
   dibinde, kapıya yakın duruyordu; bugünkü yerine Hz. Ömer döneminde alındı. Konumu temsilîdir. */
const MAKAM=(()=>{const lx=KX/2+1.1,lz=-0.9;return{x:lx*Math.cos(KT)+lz*Math.sin(KT),z:-lx*Math.sin(KT)+lz*Math.cos(KT)}})();
if(MK){const m=bx(0.55,0.45,0.55,matStoneOld,MAKAM.x,H(MAKAM.x,MAKAM.z)+0.22,MAKAM.z,scene);m.rotation.y=KT;m.material=MAT({color:0x8f8578,map:texStone})}
/* Zemzem kovası: ip ve deri kova, "Kuyudan su çek" ile iner ve çıkar */
const BUCKET=(()=>{const g=new THREE.Group();g.position.set(ZEM[0],H(ZEM[0],ZEM[1])+2.48,ZEM[1]);if(MK)scene.add(g);
  const rg=new THREE.CylinderGeometry(0.012,0.012,1,5);rg.translate(0,-0.5,0);const rope=new THREE.Mesh(rg,MAT({color:0x9a8460}));rope.scale.y=0.55;g.add(rope);
  const bk=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.13,0.3,12,1,true),MAT({color:0x5a3d26,side:THREE.DoubleSide}));bk.position.y=-0.7;bk.castShadow=true;g.add(bk);
  const bt=new THREE.Mesh(new THREE.CircleGeometry(0.13,12),MAT({color:0x4a3320}));bt.rotation.x=-Math.PI/2;bt.position.y=-0.15;bk.add(bt);
  return{g,rope,bk,t:-1}})();

/* ---------- mağaralar: Hira (Nur Dağı) ve Sevr. Yerleri koordinatlardan; biçimleri temsilîdir ---------- */
const rockTex=(()=>{const L=new THREE.TextureLoader(),c=L.load('assets/doku/kaya_renk.jpg'),n=L.load('assets/doku/kaya_normal.jpg');c.colorSpace=THREE.SRGBColorSpace;
  for(const t of [c,n]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXA}return{c,n}})();
const matBoulder=MAT({map:rockTex.c,normalMap:rockTex.n,normalScale:new THREE.Vector2(0.6,0.6),color:0xd6c6b2,roughness:1});
function boulder(sx,sy,sz,seed){const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;
  if(p&&p.array instanceof Float32Array){for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+0.17*vn(x*1.6+seed*3.1,z*1.6+y*1.2-seed)+0.06*vn(x*4.2-seed,y*4.4+z+seed*2);p.setXYZ(i,x*k*sx,y*k*sy,z*k*sz)}g.computeVertexNormals()}
  return g}
// Mağara: yamaca gömülü, irili ufaklı granit kayalardan bir yığın; iki kaya arasında karanlık bir ağız, üstünde köprü gibi yaslanmış bir kaya.
// Ağız yokuş aşağı (Kâbe yönüne) bakar. İçeri girilmez; ağzına kadar gelinir.
function makeCave(c){
  const ca=Math.cos(c.ang),sa=Math.sin(c.ang),gy=H(c.x,c.z),g=new THREE.Group();g.position.set(c.x,gy,c.z);g.rotation.y=c.ang;scene.add(g);
  const W=(x,z)=>[c.x+x*ca+z*sa,c.z-x*sa+z*ca];
  const B=(sx,sy,sz,x,z,up,ry,seed)=>{const [wx,wz]=W(x,z),ly=H(wx,wz)-gy;const m=new THREE.Mesh(boulder(sx,sy,sz,seed),matBoulder);m.position.set(x,ly+up,z);m.rotation.set(0,ry,0);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
  const k=c.size||1;
  B(1.3*k,1.45*k,1.5*k,-2.2*k,-0.5,0.55*k,0.3,2.1);B(1.2*k,1.35*k,1.45*k,2.1*k,-0.45,0.5*k,-0.2,3.7);      // ağzın iki yanı
  B(2.9*k,0.8*k,1.9*k,0,-1.0,2.3*k,0.1,5.2);                                                         // üstte yaslanan kaya
  B(3.3*k,2.3*k,2.7*k,0,-3.1*k,1.0*k,0.4,6.3);B(2.3*k,1.7*k,2.1*k,-3.2*k,-2.1*k,0.6*k,1.1,7.7);B(2.1*k,1.6*k,2.2*k,3.0*k,-2.3*k,0.6*k,2.0,8.9); // arkadaki kütle
  for(let i=0;i<9;i++){const a=i/9*6.28+0.5,r=(3.4+(i*37%5)*0.6)*k,s=(0.45+(i*53%7)*0.13)*k;B(s*1.3,s,s*1.1,Math.cos(a)*r,Math.sin(a)*r*0.9-0.6,s*0.25,i,11+i)}
  // ağzın ardındaki karanlık
  const dk=new THREE.Mesh(new THREE.SphereGeometry(1,14,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({color:0x0b0907,side:THREE.BackSide}));
  dk.scale.set(1.05*k,1.85*k,1.6*k);dk.position.set(0,H(...W(0,-0.6))-gy-0.05,-0.6*k);g.add(dk);
  c.mouth=W(0,2.6*k);c.inYaw=c.ang;c.outYaw=c.ang+Math.PI;return c}
const toKaaba=(x,z)=>Math.atan2(x,z);   // ağzın baktığı yön: Kâbe'ye doğru (yokuş aşağı)
const CAVES=MK?{
  hira:makeCave({id:'hira',name:'Hira Mağarası',x:3457,z:-3874,ang:Math.atan2(-3457,3874),size:1}),
  sevr:makeCave({id:'sevr',name:'Sevr Mağarası',x:2382,z:4998,ang:Math.atan2(-2382,-4998),size:1.1}),
}:{};

/* Dâru'n-Nedve (Medine'de bu yerde Mescid-i Nebevî kurulur: aşağıda) */
if(MK){
  const g=new THREE.Group(),b=Math.min(H(NEDVE.x-13,NEDVE.z-11),H(NEDVE.x+13,NEDVE.z+11),H(NEDVE.x,NEDVE.z))-0.5;
  g.position.set(NEDVE.x,b,NEDVE.z);scene.add(g);
  const m=tm({color:0xc9a27c,map:texPlaster},4),trim=tm({color:0x7a5a40,map:texWood},1.5);
  const W=NEDVE.w,D=NEDVE.d,h=6.2,t=5;
  bx(W,h,t,m,0,h/2,-D/2+t/2,g);bx(t,h,D-2*t,m,-W/2+t/2,h/2,0,g);bx(t,h,D-2*t,m,W/2-t/2,h/2,0,g);
  bx((W-4)/2,h,t,m,-(W+4)/4,h/2,D/2-t/2,g);bx((W-4)/2,h,t,m,(W+4)/4,h/2,D/2-t/2,g);bx(4,h-3.6,t,m,0,3.6+(h-3.6)/2,D/2-t/2,g);
  bx(W+0.3,0.45,D+0.3,trim,0,h+0.2,0,g);bx(3.6,3.4,0.3,matDark,0,1.7,D/2+0.1,g);
  g.rotation.y=Math.atan2(-NEDVE.x,-NEDVE.z);
  addBox({x0:NEDVE.x-15,x1:NEDVE.x+15,z0:NEDVE.z-15,z1:NEDVE.z+15});
}
/* ---------- Medine: Mescid-i Nebevî, Kubâ ve Kıbleteyn mescitleri, hücreler, Bakî ve Uhud şehitliği, Hendek hattı ----------
   Biçimler kaynaklardaki tariflere göre temsilîdir: taş temel üzerine kerpiç duvar, hurma gövdesi direkler, hurma dalı dam (SM; TDV "Mescid-i Nebevî"). */
const MD_CAMPS=[];
if(!MK){
  const mud=tm({color:0xb79a77,map:texPlaster},3),base=matStoneOld,trunk=tm({color:0x7a604a,map:texWood},1.4);
  const frond=MAT({color:0xb39a6c,map:texThatch,roughness:1});
  const box=(cx,cz,w,h,d,mat,g,y0)=>{const m=bx(w,h,d,mat,cx,(y0||0)+h/2,cz,g);return m};
  const solid=(x,z,w,d,top)=>addBox({x0:x-w/2-0.2,x1:x+w/2+0.2,z0:z-d/2-0.2,z1:z+d/2+0.2,o:{x,z,c:1,s:0,hw:w/2,hd:d/2,top}});
  // duvar: [x0,z0]→[x1,z1] eksene paralel; gaps: [merkez, genişlik] (kapılar)
  function wall(g,gx,gz,ax,az,bx_,bz,h,t,gaps,y0){const horiz=Math.abs(bz-az)<0.01,L=horiz?Math.abs(bx_-ax):Math.abs(bz-az),s0=horiz?Math.min(ax,bx_):Math.min(az,bz);
    const cuts=[[s0,s0+L]];for(const [c,w] of gaps||[]){const a=c-w/2,b=c+w/2;for(let i=cuts.length-1;i>=0;i--){const [p,q]=cuts[i];if(b<=p||a>=q)continue;cuts.splice(i,1,...[[p,a],[b,q]].filter(([u,v])=>v-u>0.2))}}
    for(const [p,q] of cuts){const m=(p+q)/2,len=q-p,x=horiz?m:ax,z=horiz?az:m;
      box(x,z,horiz?len:t,1.0,horiz?t:len,base,g,y0);box(x,z,horiz?len:t,h-1.0,horiz?t:len,mud,g,(y0||0)+1.0);
      solid(gx+x,gz+z,horiz?len:t,horiz?t:len,g.position.y+(y0||0)+h)}}
  // mescit: W (doğu-batı) × D (kuzey-güney), kıble güneyde (+z). roofS: güneydeki gölgeliğin derinliği, roofN: kuzeydeki (Suffe) gölgelik
  function mosque(cx,cz,W,D,o){
    const yb=Math.min(H(cx-W/2,cz-D/2),H(cx+W/2,cz-D/2),H(cx-W/2,cz+D/2),H(cx+W/2,cz+D/2),H(cx,cz))-0.25,g=new THREE.Group();g.position.set(cx,yb,cz);scene.add(g);
    const h=o.h||3.4,t=0.7;
    wall(g,cx,cz,-W/2,D/2,W/2,D/2,h,t,[]);                                   // kıble duvarı (güney)
    wall(g,cx,cz,-W/2,-D/2,W/2,-D/2,h,t,[[0,2.6]]);                         // kuzey
    wall(g,cx,cz,-W/2,-D/2,-W/2,D/2,h,t,[[o.westDoor||-8,2.4]]);            // batı
    wall(g,cx,cz,W/2,-D/2,W/2,D/2,h,t,[[o.eastDoor||-6,2.4]]);              // doğu
    // avlu zemini: sıkıştırılmış toprak ve çakıl
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(W-t,D-t),MAT({color:0xcbb796,map:texGround}));fl.rotation.x=-Math.PI/2;fl.position.set(0,0.27,0);fl.receiveShadow=true;g.add(fl);
    const cols=[];
    const shade=(z0,z1,x0,x1)=>{const sp=3.6,nzr=Math.max(1,Math.round((z1-z0)/sp));
      for(let r=1;r<=nzr;r++){const z=z0+(z1-z0)*r/(nzr+0.0001)*(r<nzr?1:0.999);if(Math.abs(z-z1)<0.5)continue;for(let x=x0+sp/2;x<x1-0.3;x+=sp)cols.push([x,z])}
      const rf=new THREE.Mesh(boxUV(x1-x0,0.28,z1-z0,2.2),frond);rf.position.set((x0+x1)/2,h-0.05,(z0+z1)/2);rf.castShadow=rf.receiveShadow=true;g.add(rf);
      for(let x=x0;x<=x1+0.01;x+=1.2){const bm=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,z1-z0,5),trunk);bm.rotation.x=Math.PI/2;bm.position.set(x,h-0.25,(z0+z1)/2);g.add(bm)}};
    if(o.roofS)shade(D/2-t/2-o.roofS,D/2-t/2,-W/2+t/2,W/2-t/2);
    if(o.roofN)shade(-D/2+t/2,-D/2+t/2+o.roofN,-W/2+t/2,o.roofNx||(-W/2+t/2+W*0.45));
    const cg=new THREE.CylinderGeometry(0.2,0.25,h,7);cg.translate(0,h/2,0);const cm=new THREE.InstancedMesh(cg,trunk,cols.length),dm=new THREE.Object3D();
    cols.forEach(([x,z],i)=>{dm.position.set(x,0,z);dm.rotation.set(0,rnd()*3,0);dm.updateMatrix();cm.setMatrixAt(i,dm.matrix);solid(cx+x,cz+z,0.5,0.5,yb+h)});
    cm.castShadow=cm.receiveShadow=true;g.add(cm);
    return g}
  // bölgenin yapıları: içerik dosyasındaki ayar.yapilar listesinden kurulur (biçimler temsilî)
  const graves=[],vines=[];
  const addGraves=(cx,cz,R,n)=>{for(let t=0;t<n*6&&n>0;t++){const a=rnd()*6.28,d=Math.sqrt(rnd())*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d*0.8;if(boxHit(x,z,1.2)||slope(x,z)>0.15)continue;graves.push([x,z,rnd()*0.4-0.2]);addBox({x0:x-0.9,x1:x+0.9,z0:z-0.9,z1:z+0.9});n--}};
  const ditch=(pts)=>{const S=[];
    for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx_,bz]=pts[i+1],L=Math.hypot(bx_-ax,bz-az),n=Math.ceil(L/4);for(let q=0;q<n;q++)S.push([ax+(bx_-ax)*q/n,az+(bz-az)*q/n])}
    const pos=[],ind=[],uv=[],berms=[];
    S.forEach((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const nx=-tz,nz=tx;
      for(const sd of[-1,-0.6,0.6,1]){const x=p[0]+nx*sd*2.6,z=p[1]+nz*sd*2.6;pos.push(x,H(x,z)+(Math.abs(sd)<0.9?-1.1:0.05),z);uv.push(x/4,z/4)}
      if(i){const o=(i-1)*4;for(let k=0;k<3;k++)ind.push(o+k,o+k+1,o+4+k,o+k+1,o+5+k,o+4+k)}
      if(i%2===0)berms.push([p[0]+nx*4.3,p[1]+nz*4.3,Math.atan2(tx,tz)])});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
    const m=new THREE.Mesh(g,MAT({color:0x8a7458,map:texGround,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.receiveShadow=true;m.frustumCulled=false;scene.add(m);
    const bm=new THREE.InstancedMesh(new THREE.BoxGeometry(2.4,0.9,8.4),MAT({color:0xa38e6c,map:texGround}),Math.max(1,berms.length)),dm=new THREE.Object3D();
    berms.forEach(([x,z,a],i)=>{dm.position.set(x,H(x,z)+0.1,z);dm.rotation.set(0,a,0);dm.scale.set(1,1,1);dm.updateMatrix();bm.setMatrixAt(i,dm.matrix)});bm.count=berms.length;bm.castShadow=bm.receiveShadow=true;bm.frustumCulled=false;scene.add(bm);
    window.__hendek=pts};
  // Harem sınır taşı (ensâb): taş kaide üstünde dikili taş
  const alem=(x,z)=>{const g=new THREE.Group();g.position.set(x,H(x,z),z);scene.add(g);bx(2.2,0.8,2.2,matStoneOld,0,0.4,0,g);bx(1.4,4.2,1.4,matStoneOld,0,2.9,0,g);bx(1.7,0.4,1.7,matStoneOld,0,5.2,0,g);addBox({x0:x-1.3,x1:x+1.3,z0:z-1.3,z1:z+1.3,o:{x,z,c:1,s:0,hw:1.1,hd:1.1,top:H(x,z)+5}})};
  // sur: halka biçiminde taş-kerpiç duvar, kapı boşluklarıyla
  const sur=(cx,cz,R,h,kapilar)=>{const n=Math.max(24,Math.round(R*6.28/6)),g=new THREE.Group();scene.add(g);
    for(let i=0;i<n;i++){const a0=i/n*6.2832,a1=(i+1)/n*6.2832,am=(a0+a1)/2;if((kapilar||[]).some(k=>Math.abs(Math.atan2(Math.sin(am-k),Math.cos(am-k)))<0.07))continue;
      const x=cx+Math.cos(am)*R,z=cz+Math.sin(am)*R,L=2*R*Math.sin((a1-a0)/2)+0.3,y=H(x,z)-0.4,m=bx(L,h+0.4,1.4,mud,x,y+(h+0.4)/2,z,g);m.rotation.y=-am+Math.PI/2;
      if(i%6===0){const t=bx(3.2,h+2,3.2,mud,x,y+(h+2)/2,z,g);t.rotation.y=-am}
      const c=Math.cos(-am+Math.PI/2),s_=Math.sin(-am+Math.PI/2);addBox({x0:x-L/2-1,x1:x+L/2+1,z0:z-L/2-1,z1:z+L/2+1,o:{x,z,c,s:-s_,hw:L/2,hd:0.7,top:y+h}})}};
  const shelter=(x,z)=>{const g=new THREE.Group(),y=H(x,z);g.position.set(x,y,z);scene.add(g);for(const [px,pz] of [[-1.8,-1.4],[1.8,-1.4],[-1.8,1.4],[1.8,1.4]])bx(0.2,2.5,0.2,trunk,px,1.25,pz,g);
    const r=new THREE.Mesh(boxUV(4.4,0.25,3.6,2.2),frond);r.position.y=2.55;r.castShadow=true;g.add(r)};
  for(const y of AY.yapilar||[]){
    if(y.t==='nebevi'){
      // Mescid-i Nebevî (Hayber sonrası genişletilmiş hâli, ~50 × 50 m), güneyde üç sıra direkli gölgelik, kuzeybatıda Suffe
      const mg=mosque(0,0,50,50,{roofS:11,roofN:6,roofNx:-4,westDoor:-10,eastDoor:-8,h:3.5});
      // minber: üç basamaklı ahşap (628 sonrası); kıble duvarının önünde, ortanın biraz batısında
      {const g=new THREE.Group();g.position.set(-3.5,mg.position.y+0.27,22.6);scene.add(g);for(let k=0;k<3;k++)bx(0.9,0.35*(k+1),0.55,matWood,0,0.175*(k+1),-k*0.55+0.55,g);bx(0.08,1.2,0.08,matWood,-0.42,1.6,-0.55,g);bx(0.08,1.2,0.08,matWood,0.42,1.6,-0.55,g)}
      // hücreler: doğu duvarına bitişik, kerpiç odalar; hurma dalı dam (sayı ve diziliş temsilî)
      {const g=new THREE.Group(),yy=H(30,0)-0.2;g.position.set(0,yy,0);scene.add(g);
        for(let i=0;i<9;i++){const z=-17.5+i*4.2,hx=28.2;bx(5,2.7,3.8,mud,hx,1.35,z,g);const r=new THREE.Mesh(boxUV(5.4,0.22,4.1,2.2),frond);r.position.set(hx,2.78,z);r.castShadow=true;g.add(r);
          bx(0.06,1.8,1.0,MAT({color:0x5a3d26,map:texCloth}),25.62,0.9,z,g);solid(hx,z,5,3.8,yy+2.8)}}}
    else if(y.t==='mescit')mosque(y.x,y.z,y.w,y.d,{roofS:y.golge||5,h:y.h||3.1,westDoor:y.kapi||-2,eastDoor:y.kapi||-2});
    else if(y.t==='mezar')addGraves(y.x,y.z,y.r,Math.round(y.n*(y.pf?PF:1)));
    else if(y.t==='hendek')ditch(y.pts);
    else if(y.t==='agac'){if(window.__acacMk)window.__acacMk(y.pts)}
    else if(y.t==='kamp')MD_CAMPS.push([y.x,y.z,y.o]);
    else if(y.t==='alem')for(const [x,z] of y.pts)alem(x,z);
    else if(y.t==='sur')sur(y.x,y.z,y.r,y.h||5,y.kapilar);
    else if(y.t==='golgelik')shelter(y.x,y.z);
    else if(y.t==='bag'){const ca=Math.cos(y.a||0),sa=Math.sin(y.a||0);for(let i=-y.w/2;i<=y.w/2;i+=3.6)for(let j=-y.d/2;j<=y.d/2;j+=2.2){if(rnd()>PF+0.15)continue;const x=y.x+i*ca+j*sa,z=y.z-i*sa+j*ca;if(rnd()<0.1||boxHit(x,z,0.8)||onLane(x,z,1.5)||slope(x,z)>0.2)continue;vines.push([x,z])}}
  }
  if(graves.length){const mound=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,5,0,Math.PI*2,0,Math.PI/2),MAT({color:0x9b8a72,map:texGround}),graves.length),stone=new THREE.InstancedMesh(new THREE.BoxGeometry(0.32,0.55,0.12),MAT({color:0x6e665c,map:texStone}),graves.length),dm=new THREE.Object3D();
    graves.forEach(([x,z,r],i)=>{const y=H(x,z);dm.position.set(x,y-0.05,z);dm.rotation.set(0,r,0);dm.scale.set(0.5,0.32,1.0);dm.updateMatrix();mound.setMatrixAt(i,dm.matrix);
      dm.position.set(x+Math.sin(r)*0.95,y+0.2,z+Math.cos(r)*0.95);dm.scale.set(1,1,1);dm.updateMatrix();stone.setMatrixAt(i,dm.matrix)});
    mound.receiveShadow=true;stone.castShadow=true;for(const m of [mound,stone]){m.frustumCulled=false;scene.add(m)}}
  // bağlar: sıra sıra, alçak asma kütükleri (Tâif'in üzüm bağları)
  if(vines.length){const vg=new THREE.IcosahedronGeometry(0.75,0);vg.translate(0,0.55,0);const vm=new THREE.InstancedMesh(vg,MAT({color:0xffffff,flatShading:true}),vines.length),dm=new THREE.Object3D(),vc=[0x5d7134,0x6c7d3a,0x52632d,0x7a8a44].map(c=>new THREE.Color(c));
    vines.forEach(([x,z],i)=>{dm.position.set(x,H(x,z)-0.1,z);dm.rotation.set(0,rnd()*6,0);dm.scale.set(1.1+rnd()*0.4,0.7+rnd()*0.3,0.9);dm.updateMatrix();vm.setMatrixAt(i,dm.matrix);vm.setColorAt(i,vc[i%4])});
    if(vm.instanceColor)vm.instanceColor.needsUpdate=true;vm.castShadow=true;vm.frustumCulled=false;scene.add(vm);window.__bag=vines.length}
}
/* market stalls along the southern road */
{
  const mk=(MK||AY.carsi)&&streets[2]?streets[2].pts:[[0,0],[0,0]],stalls=[];
  for(let s=0;s<1;s++){const [ax,az]=mk[s],[bx_,bz]=mk[s+1];const L=Math.hypot(bx_-ax,bz-az),nx=-(bz-az)/L,nz=(bx_-ax)/L;
    for(let d=10;d<Math.min(L,320);d+=9.5)for(const side of[-1,1]){if(rnd()<.18)continue;stalls.push({x:ax+(bx_-ax)*d/L+nx*side*5.6,z:az+(bz-az)*d/L+nz*side*5.6,ang:Math.atan2(bx_-ax,bz-az),side})}}
  const post=new THREE.CylinderGeometry(0.07,0.07,2.5,5);post.translate(0,1.25,0);
  const posts=new THREE.InstancedMesh(post,matWood,stalls.length*4);
  const canopy=new THREE.InstancedMesh(new THREE.BoxGeometry(3.4,0.06,2.8),MAT({color:0xffffff,map:texStripe}),stalls.length);
  const sacks=new THREE.InstancedMesh(new THREE.SphereGeometry(0.42,7,5),MAT({color:0xffffff}),stalls.length*3);
  const jars=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22,0.3,0.7,8),MAT({color:0xa0603a}),stalls.length*2);
  const dyes=[0x7b2f34,0x2f4a7a,0xc78a2c,0xd9cdb4,0x5d6b3a].map(c=>new THREE.Color(c)),goods=[0xb5893f,0x7a4b2a,0xd9c9a0,0x8a2f2a,0x5a3b24].map(c=>new THREE.Color(c));
  const dm=new THREE.Object3D();let pi=0,si=0,ji=0;
  stalls.forEach((s,i)=>{const y=H(s.x,s.z),c=Math.cos(s.ang),sn=Math.sin(s.ang),L=(lx,lz)=>[s.x+lx*c+lz*sn,s.z-lx*sn+lz*c];
    for(const [lx,lz] of [[-1.5,-1.2],[1.5,-1.2],[-1.5,1.2],[1.5,1.2]]){const p=L(lx,lz);dm.position.set(p[0],H(p[0],p[1])-0.1,p[1]);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();posts.setMatrixAt(pi++,dm.matrix)}
    dm.position.set(s.x,y+2.45,s.z);dm.rotation.set(0,s.ang,0);dm.rotateX(0.16*s.side);dm.scale.set(1,1,1);dm.updateMatrix();canopy.setMatrixAt(i,dm.matrix);canopy.setColorAt(i,stripeCols[Math.floor(rnd()*stripeCols.length)]);
    for(let k=0;k<3;k++){const p=L(-1+k,-0.3+rnd()*0.6);dm.position.set(p[0],y+0.25,p[1]);dm.rotation.set(0,rnd()*3,0);dm.scale.set(1,0.75,1);dm.updateMatrix();sacks.setMatrixAt(si,dm.matrix);sacks.setColorAt(si++,goods[Math.floor(rnd()*goods.length)])}
    for(let k=0;k<2;k++){const p=L(-0.8+k*1.6,0.9);dm.position.set(p[0],y+0.35,p[1]);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();jars.setMatrixAt(ji++,dm.matrix)}});
  posts.count=pi;sacks.count=si;jars.count=ji;
  if(canopy.instanceColor)canopy.instanceColor.needsUpdate=true;if(sacks.instanceColor)sacks.instanceColor.needsUpdate=true;canopy.castShadow=true;
  [posts,canopy,sacks,jars].forEach(m=>scene.add(m));
}

/* ---------- region assets: camels, goat-hair tents, boulders, Harem boundary stones ---------- */
function mergeGeos(parts){const pos=[],nor=[];const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),s=new THREE.Vector3();
  for(const [g,p,r,sc] of parts){const n=g.index?g.toNonIndexed():g;m.compose(v.set(...p),q.setFromEuler(e.set(...(r||[0,0,0]))),s.set(...(sc||[1,1,1])));n.applyMatrix4(m);
    const a=n.attributes.position.array,b=n.attributes.normal.array;for(let i=0;i<a.length;i++){pos.push(a[i]);nor.push(b[i])}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return G}
const INSAN_K=MEKKE_INSAN(THREE).kalabalik(mergeGeos);
/* keçi kılı çadır (beytü'ş-şa'r): alçak, uzun, sıra sıra direklere oturan dam; arkası ve yanları kapalı, önü açık; iplerle gerili.
   birim ölçü: x boyu 1, z derinliği 1, y yüksekliği 1 (orta direk); ön +z */
const TENT_H=z=>z<0?1-(-z/0.55)*0.45:1-(z/0.55)*0.24;   // ortada en yüksek, arkaya doğru alçalır
const tentGeo=(()=>{
  const roof=new THREE.PlaneGeometry(1.1,1.1,30,10);roof.rotateX(-Math.PI/2);const p=roof.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),sag=0.075*Math.pow(Math.sin((x+0.5)*Math.PI*3),2)*(1-Math.abs(z)*0.6),edge=Math.abs(x)>0.5?(Math.abs(x)-0.5)*1.5:0;p.setY(i,TENT_H(z)-sag-edge)}
  roof.computeVertexNormals();
  const quad=(a,b,c,d)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));g.computeVertexNormals();return g};
  const zb=-0.55,yb=TENT_H(zb),zf=0.15,yf=TENT_H(zf)-0.05;
  const back=quad([-0.55,0,zb],[0.55,0,zb],[0.55,yb,zb],[-0.55,yb,zb]);
  const sideL=quad([-0.55,0,zb],[-0.55,0,zf],[-0.55,yf,zf],[-0.55,yb,zb]),sideR=quad([0.55,0,zf],[0.55,0,zb],[0.55,yb,zb],[0.55,yf,zf]);
  return mergeGeos([[roof,[0,0,0]],[back,[0,0,0]],[sideL,[0,0,0]],[sideR,[0,0,0]]])})();
// çadır listesi [x,z,yön,boy,yükseklik,derinlik,renk]: dam, ön direkler, gergi ipleri ve çarpışma
function buildTents(items){if(!items.length)return;
  const dm=new THREE.Object3D(),cT=new THREE.Color();
  const tm=new THREE.InstancedMesh(tentGeo,MAT({color:0xffffff,map:texCloth,side:THREE.DoubleSide,roughness:1}),items.length);
  const poleG=new THREE.CylinderGeometry(0.05,0.06,1,5);poleG.translate(0,0.5,0);const pm=new THREE.InstancedMesh(poleG,matWood,items.length*4);
  const ropeG=new THREE.CylinderGeometry(0.012,0.012,1,3);ropeG.translate(0,0.5,0);const rm=new THREE.InstancedMesh(ropeG,MAT({color:0x8a7550}),items.length*4);
  let pi=0,ri=0;
  items.forEach(([x,z,ry,sx,sy,sz,col],i)=>{const y=H(x,z)-0.05,c=Math.cos(ry),s=Math.sin(ry),W=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c];
    dm.position.set(x,y,z);dm.rotation.set(0,ry,0);dm.scale.set(sx,sy,sz);dm.updateMatrix();tm.setMatrixAt(i,dm.matrix);tm.setColorAt(i,cT.set(col));
    const hf=TENT_H(0.5)*sy-0.05;
    for(const fx of[-0.5,-1/6,1/6,0.5]){const q=W(fx*sx,0.5*sz);dm.position.set(q[0],H(q[0],q[1])-0.05,q[1]);dm.rotation.set(0,0,0);dm.scale.set(1,hf,1);dm.updateMatrix();pm.setMatrixAt(pi++,dm.matrix)}
    // köşelerden toprağa gergi ipleri
    for(const [ax,az,gx,gz,ah] of [[-0.55,0.5,-0.85,0.95,hf],[0.55,0.5,0.85,0.95,hf],[-0.55,-0.5,-0.9,-0.95,TENT_H(-0.5)*sy],[0.55,-0.5,0.9,-0.95,TENT_H(-0.5)*sy]]){
      const a=W(ax*sx,az*sz),g=W(gx*sx,gz*sz),ya=H(a[0],a[1])+ah-0.1,yg=H(g[0],g[1]),dx=a[0]-g[0],dy=ya-yg,dz=a[1]-g[1],L=Math.hypot(dx,dy,dz);
      dm.position.set(g[0],yg,g[1]);dm.rotation.set(Math.acos(dy/L),Math.atan2(dx,dz),0,'YXZ');dm.scale.set(1,L,1);dm.updateMatrix();rm.setMatrixAt(ri++,dm.matrix);dm.rotation.set(0,0,0,'XYZ')}
    const hw=0.56*sx,hd=0.56*sz,ex=hw*Math.abs(c)+hd*Math.abs(s)+0.3,ez=hw*Math.abs(s)+hd*Math.abs(c)+0.3;
    addBox({x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez,o:{x,z,c,s,hw,hd,top:y+sy}})});
  if(tm.instanceColor)tm.instanceColor.needsUpdate=true;tm.castShadow=tm.receiveShadow=true;pm.castShadow=true;
  for(const m of [tm,pm,rm]){m.frustumCulled=false;scene.add(m)}}
// deri kubbe çadır (kubbe): panayırda şairlerin ve tüccarların kırmızı deri çadırları
function buildDomes(items){if(!items.length)return;const g=new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2);
  const m=new THREE.InstancedMesh(g,MAT({color:0x8a3a2c,map:texCloth,roughness:0.85,side:THREE.DoubleSide}),items.length),dm=new THREE.Object3D();
  items.forEach(([x,z,r],i)=>{dm.position.set(x,H(x,z)-0.1,z);dm.rotation.set(0,rnd()*6.28,0);dm.scale.set(r,r*0.8,r);dm.updateMatrix();m.setMatrixAt(i,dm.matrix);
    addBox({x0:x-r-0.3,x1:x+r+0.3,z0:z-r-0.3,z1:z+r+0.3,o:{x,z,c:1,s:0,hw:r*0.85,hd:r*0.85,top:H(x,z)+r}})});
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
const hacPts=ROUTES.hac||[];
let camelGeo;
{
  // camel, facing +z, about 2.2 m at the hump
  camelGeo=mergeGeos([
    [new THREE.SphereGeometry(1,10,8),[0,1.75,0],null,[0.55,0.6,1.15]],
    [new THREE.SphereGeometry(0.5,8,6),[0,2.25,-0.05],null,[1,0.9,1.25]],
    [new THREE.CylinderGeometry(0.17,0.25,1.3,6),[0,2.25,1.2],[0.65,0,0]],
    [new THREE.BoxGeometry(0.26,0.3,0.62),[0,2.78,1.65],[0.15,0,0]],
    [new THREE.CylinderGeometry(0.09,0.07,1.5,5),[0.28,0.72,0.72]],[new THREE.CylinderGeometry(0.09,0.07,1.5,5),[-0.28,0.72,0.72]],
    [new THREE.CylinderGeometry(0.09,0.07,1.5,5),[0.28,0.72,-0.72]],[new THREE.CylinderGeometry(0.09,0.07,1.5,5),[-0.28,0.72,-0.72]],
    [new THREE.CylinderGeometry(0.04,0.02,0.7,4),[0,1.55,-1.22],[0.35,0,0]],
    [new THREE.BoxGeometry(0.9,0.35,0.9),[0,2.35,0.55]]  // saddle bag / load
  ]);
  const groups=MK?[[-12,470,10,0,'line'],[1450,-310,8,Math.PI/2,'line'],[330,-1260,6,0.3,'herd'],[7100,1080,14,0,'herd'],[11500,4250,8,0,'herd'],[16000,7350,16,0,'herd'],[4500,-60,6,Math.PI/2,'line']]
    :(AY.develer||[]);
  const list=[];for(const [cx,cz,n,hd,mode] of groups)for(let k=0;k<n;k++){let x,z,r;
    if(mode==='line'){x=cx+Math.sin(hd)*k*3.4+(rnd()-.5)*0.6;z=cz-Math.cos(hd)*k*3.4;r=hd+Math.PI}else{const a=rnd()*6.28,d=Math.sqrt(rnd())*(14+n*2);x=cx+Math.cos(a)*d;z=cz+Math.sin(a)*d;r=rnd()*6.28}
    if(boxHit(x,z,2)||excluded(x,z,0)&&mode!=='line')continue;list.push([x,z,r])}
  const cm=new THREE.InstancedMesh(camelGeo,MAT({color:0xffffff}),list.length);const dm=new THREE.Object3D();
  const coats=[0xb8915e,0xa47c4c,0xc9a678,0x8f6a43,0xd2b48a].map(c=>new THREE.Color(c));
  list.forEach(([x,z,r],i)=>{dm.position.set(x,H(x,z)-0.05,z);dm.rotation.set(0,r,0);const s=0.9+rnd()*0.2;dm.scale.set(s,s,s);dm.updateMatrix();cm.setMatrixAt(i,dm.matrix);cm.setColorAt(i,coats[Math.floor(rnd()*coats.length)])});
  if(cm.instanceColor)cm.instanceColor.needsUpdate=true;cm.castShadow=true;scene.add(cm);

  // hac mevsiminde Mina, Müzdelife ve Arafat'ta kabilelerin keçi kılı çadırları (yerleri temsilî); hac yolunun üstüne kurulmaz
  const camps=MK?[[7300,1120,520,150],[11420,4300,380,60],[15900,7350,900,170]]:[];const tl=[];
  for(const [cx,cz,R,n] of camps){let made=0;for(let t=0;t<n*10&&made<n;t++){const a=rnd()*6.28,d=Math.sqrt(rnd())*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d*0.6;
    if(slope(x,z)>0.08||boxHit(x,z,6)||polyDist(x,z,hacPts)<14)continue;const sx=6+rnd()*4,sz=3.6+rnd()*1.2,ry=rnd()*6.28;tl.push([x,z,ry,sx,1.9+rnd()*0.4,sz,[0x3a302a,0x2e2622,0x4a3e34][made%3]]);
    addBox({x0:x-6,x1:x+6,z0:z-6,z1:z+6,o:{x,z,c:1,s:0,hw:0.01,hd:0.01,top:0}});made++}}
  buildTents(tl);

  // granite boulders on the slopes
  const rg=new THREE.IcosahedronGeometry(1,0);const bl=[];
  for(let t=0;t<40000&&bl.length<3200*PF;t++){const near=rnd()<0.4;const x=near?(rnd()*2-1)*2500:VX0+rnd()*(VX1-VX0),z=near?(rnd()*2-1)*2500:VZ0+rnd()*(VZ1-VZ0);
    if(slope(x,z)<0.16||excluded(x,z,3)||boxHit(x,z,4))continue;bl.push([x,z])}
  const rocks=new THREE.InstancedMesh(rg,MAT({color:0x6a625b,map:texStone,flatShading:true}),bl.length);
  const rc2=[0x5b544e,0x6d655d,0x4a4541,0x7a7066].map(c=>new THREE.Color(c));
  bl.forEach(([x,z],i)=>{const s=0.6+Math.pow(rnd(),2)*3.2;dm.position.set(x,H(x,z)-s*0.35,z);dm.rotation.set(rnd()*3,rnd()*3,rnd()*3);dm.scale.set(s*(0.8+rnd()*0.5),s*(0.6+rnd()*0.4),s);dm.updateMatrix();rocks.setMatrixAt(i,dm.matrix);rocks.setColorAt(i,rc2[Math.floor(rnd()*4)])});
  if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true;rocks.castShadow=true;scene.add(rocks);

  // Harem boundary stones at the Urene valley, between Müzdelife and Arafat
  for(const [x,z] of MK?[[14230,7380],[14330,7720],[14130,7060],[-3905,-5900],[-3960,-5850]]:[]){const g=new THREE.Group();g.position.set(x,H(x,z),z);scene.add(g);
    bx(2.2,0.8,2.2,matStoneOld,0,0.4,0,g);bx(1.4,4.2,1.4,matStoneOld,0,2.9,0,g);bx(1.7,0.4,1.7,matStoneOld,0,5.2,0,g)}
}

/* ---------- roads: the hajj road and the caravan roads, traced along valley floors from the elevation data ---------- */
function polyLen(pts){const c=[0];for(let i=1;i<pts.length;i++)c.push(c[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return c}
function polyAt(pts,cum,s){s=clamp(s,0,cum[cum.length-1]);let i=bsr(cum,s);i=Math.min(i,pts.length-2);const L=cum[i+1]-cum[i]||1,f=(s-cum[i])/L;const [ax,az]=pts[i],[bx_,bz]=pts[i+1];return[ax+(bx_-ax)*f,az+(bz-az)*f,Math.atan2(bx_-ax,bz-az)]}
function nearestS(pts,cum,x,z){let best=1e18,bs=0;for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx_,bz]=pts[i+1],vx=bx_-ax,vz=bz-az,l2=vx*vx+vz*vz||1,t=clamp(((x-ax)*vx+(z-az)*vz)/l2,0,1),d=Math.hypot(x-ax-vx*t,z-az-vz*t);if(d<best){best=d;bs=cum[i]+t*Math.sqrt(l2)}}return bs}
const RC={};for(const k in ROUTES){const pts=ROUTES[k].filter(p=>Math.hypot(p[0],p[1])>30);RC[k]={pts,cum:polyLen(pts)}}
{
  const mat=MAT({vertexColors:true,map:texGround,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const cA=new THREE.Color(0xf0e4cb),cB=new THREE.Color(0xd8c5a2);
  for(const k in RC){
    const pts=RC[k].pts,w=k==='hac'?10:k==='hicret'?2.5:6,S=[];
    for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx_,bz]=pts[i+1],L=Math.hypot(bx_-ax,bz-az),n=Math.max(1,Math.ceil(L/(Math.hypot(ax,az)<2500?5:12)));for(let q=0;q<n;q++)S.push([ax+(bx_-ax)*q/n,az+(bz-az)*q/n])}
    S.push(pts[pts.length-1]);
    const pos=[],col=[],uv=[],ind=[];
    S.forEach((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const nx=-tz,nz=tx;
      for(const sd of[-1,0,1]){const x=p[0]+nx*sd*w/2,z=p[1]+nz*sd*w/2;pos.push(x,H(x,z)+0.2,z);const c=sd?cB:cA;col.push(c.r,c.g,c.b);uv.push(x/7,z/7)}
      if(i){const o=(i-1)*3;ind.push(o,o+1,o+3,o+1,o+4,o+3,o+1,o+2,o+4,o+2,o+5,o+4)}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(ind.length>65535?new THREE.Uint32BufferAttribute(ind,1):new THREE.Uint16BufferAttribute(ind,1));g.computeVertexNormals();
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.frustumCulled=false;scene.add(m);
  }
}
/* ---------- yol kenarı ve vadi tabanı: dağınık taşlar, çalılar, tek tük akasya; Mekke'nin kuru sel yatağı (Vâdî İbrâhîm) ---------- */
{
  const rocks=[],shrubs=[],acac=[];
  for(const k in RC){const r=RC[k],L=r.cum[r.cum.length-1],w=k==='hac'?10:6;
    for(let s=20;s<L;s+=7){const [x0,z0,a]=polyAt(r.pts,r.cum,s);if(Math.hypot(x0,z0)<300)continue;const ca=Math.cos(a),sa=Math.sin(a);
      if(rnd()<0.55*PF){const sd=rnd()<.5?-1:1,o=w/2+0.8+Math.pow(rnd(),1.6)*14,x=x0+ca*o*sd,z=z0-sa*o*sd;if(!boxHit(x,z,1))rocks.push([x,z,0.25+Math.pow(rnd(),2.2)*1.3])}
      if(rnd()<0.4*PF){const sd=rnd()<.5?-1:1,o=w/2+2+rnd()*22,x=x0+ca*o*sd,z=z0-sa*o*sd;if(!boxHit(x,z,1.5)&&slope(x,z)<0.3)shrubs.push([x,z,0.5+rnd()*0.9])}
      if(rnd()<0.035*PF){const sd=rnd()<.5?-1:1,o=w/2+6+rnd()*30,x=x0+ca*o*sd,z=z0-sa*o*sd;if(!boxHit(x,z,3)&&slope(x,z)<0.2)acac.push([x,z])}}}
  // sel yatağı: Muallâ'dan Kâbe'nin batısından geçip Mesfele'ye inen kumlu, çakıllı kuru dere
  const wadi=window.__wadi=WADI;
  {const S=[];for(let i=0;i<wadi.length-1;i++){const [ax,az]=wadi[i],[bx_,bz]=wadi[i+1],L=Math.hypot(bx_-ax,bz-az),n=Math.ceil(L/4);for(let q=0;q<n;q++)S.push([ax+(bx_-ax)*q/n,az+(bz-az)*q/n])}
    const pos=[],uv=[],ind=[],col=[];const cS=new THREE.Color(0xe4d3b0),cE=new THREE.Color(0xcdb894);
    S.forEach((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const nx=-tz,nz=tx,w=9+5*Math.sin(i*0.07)+3*Math.sin(i*0.23);
      for(const sd of[-1,-0.4,0.4,1]){const x=p[0]+nx*sd*w,z=p[1]+nz*sd*w;pos.push(x,H(x,z)+0.07,z);uv.push(x/6,z/6);const c=Math.abs(sd)>0.5?cE:cS;col.push(c.r,c.g,c.b)}
      if(i){const o=(i-1)*4;for(let k=0;k<3;k++)ind.push(o+k,o+k+1,o+4+k,o+k+1,o+5+k,o+4+k)}
      if(rnd()<0.5){const sd=(rnd()*2-1),x=p[0]+nx*sd*w,z=p[1]+nz*sd*w;if(!boxHit(x,z,0.5))rocks.push([x,z,0.12+rnd()*0.3])}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ind);g.computeVertexNormals();
    const m=new THREE.Mesh(g,MAT({vertexColors:true,map:texGround,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,transparent:true,opacity:0.85,depthWrite:false}));m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
  const dm=new THREE.Object3D();
  const rm=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),MAT({color:0xffffff,map:texStone,flatShading:true}),Math.max(1,rocks.length)),rcol=[0x7d746b,0x948a7f,0x6a625a,0xa39787,0x5d5650].map(c=>new THREE.Color(c));
  rocks.forEach(([x,z,s],i)=>{dm.position.set(x,H(x,z)-s*0.3,z);dm.rotation.set(rnd()*3,rnd()*3,rnd()*3);dm.scale.set(s*(0.8+rnd()*0.6),s*(0.5+rnd()*0.4),s);dm.updateMatrix();rm.setMatrixAt(i,dm.matrix);rm.setColorAt(i,rcol[i%5]);
    if(s>0.8)addBox({x0:x-s,x1:x+s,z0:z-s,z1:z+s,o:{x,z,c:1,s:0,hw:s*0.7,hd:s*0.7,top:H(x,z)+s}})});
  if(rm.instanceColor)rm.instanceColor.needsUpdate=true;rm.castShadow=rm.receiveShadow=true;rm.frustumCulled=false;scene.add(rm);
  const sg=new THREE.IcosahedronGeometry(1,1);sg.translate(0,0.45,0);const sm=new THREE.InstancedMesh(sg,MAT({color:0xffffff,flatShading:true}),Math.max(1,shrubs.length)),scol=[0x6e6a42,0x7d7448,0x5f5d3a,0x8a7f55,0x9a8d62].map(c=>new THREE.Color(c));
  shrubs.forEach(([x,z,s],i)=>{dm.position.set(x,H(x,z)-0.15,z);dm.rotation.set(0,rnd()*6,0);dm.scale.set(s*1.4,s*0.7,s*1.2);dm.updateMatrix();sm.setMatrixAt(i,dm.matrix);sm.setColorAt(i,scol[i%5])});
  if(sm.instanceColor)sm.instanceColor.needsUpdate=true;sm.castShadow=true;sm.frustumCulled=false;scene.add(sm);
  if(window.__acacMk)window.__acacMk(acac.filter(([x,z])=>{if(boxHit(x,z,3))return false;addBox({x0:x-0.6,x1:x+0.6,z0:z-0.6,z1:z+0.6,o:{x,z,c:1,s:0,hw:0.22,hd:0.22,top:H(x,z)+3}});return true}));window.__roadside={rocks:rocks.length,shrubs:shrubs.length,acacia:acac.length};
}
/* ---------- yol kenarında konaklayanlar: kervan yolları boyunca çadırlar, çöken develer, ateş ---------- */
const camelSitGeo=mergeGeos([   // çökmüş deve: karın yerde, bacaklar altına katlanmış, boyun kıvrık
  [new THREE.SphereGeometry(1,12,9),[0,0.62,0],null,[0.56,0.5,1.12]],[new THREE.SphereGeometry(0.5,10,8),[0,1.04,-0.05],null,[1,0.85,1.25]],
  [new THREE.CylinderGeometry(0.13,0.21,0.95,7),[0,1.12,0.98],[0.55,0,0]],[new THREE.CylinderGeometry(0.11,0.13,0.45,7),[0,1.55,1.28],[-0.25,0,0]],
  [new THREE.SphereGeometry(1,9,7),[0,1.78,1.42],[0.35,0,0],[0.13,0.14,0.3]],[new THREE.ConeGeometry(0.035,0.1,4),[0.07,1.92,1.33]],[new THREE.ConeGeometry(0.035,0.1,4),[-0.07,1.92,1.33]],
  [new THREE.SphereGeometry(1,7,5),[0.4,0.13,0.62],null,[0.17,0.12,0.42]],[new THREE.SphereGeometry(1,7,5),[-0.4,0.13,0.62],null,[0.17,0.12,0.42]],
  [new THREE.SphereGeometry(1,7,5),[0.42,0.14,-0.55],null,[0.18,0.13,0.45]],[new THREE.SphereGeometry(1,7,5),[-0.42,0.14,-0.55],null,[0.18,0.13,0.45]],
  [new THREE.CylinderGeometry(0.03,0.015,0.55,4),[0,0.7,-1.15],[0.5,0,0]]]);
const ROADCAMPS=[];
{
  const tents=[],sit=[],fires=[];
  for(const k of ['sam','cidde','yemen','taif','hac','mekke']){const r=RC[k];if(!r)continue;const L=r.cum[r.cum.length-1];
    for(let s=k==='hac'?900:1300;s<L-250;s+=900+rnd()*900){
      const [x0,z0,a]=polyAt(r.pts,r.cum,s),sd=rnd()<.5?-1:1,off=24+rnd()*20,cx=x0+Math.cos(a)*off*sd,cz=z0-Math.sin(a)*off*sd;
      if(slope(cx,cz)>0.09||boxHit(cx,cz,12)||Math.hypot(cx,cz)<900)continue;
      ROADCAMPS.push([cx,cz]);const nt=2+Math.floor(rnd()*3);
      for(let t=0;t<nt;t++){const ta=t/nt*6.28+rnd(),td=10+rnd()*5;tents.push([cx+Math.cos(ta)*td,cz+Math.sin(ta)*td,ta+Math.PI/2+Math.PI])}
      const nc=3+Math.floor(rnd()*5);for(let c=0;c<nc;c++){const ca=rnd()*6.28,cd=13+rnd()*8;sit.push([cx+Math.cos(ca)*cd,cz+Math.sin(ca)*cd,rnd()*6.28])}
      fires.push([cx,cz])}}
  const dm=new THREE.Object3D();buildTents(tents.map(([x,z,ry],i)=>[x,z,ry,7+rnd()*3,2.1+rnd()*0.3,4+rnd(),[0x4a3e34,0x3a302a,0x5a4a3e][i%3]]));
  const cm=new THREE.InstancedMesh(camelSitGeo,MAT({color:0xffffff}),Math.max(1,sit.length)),coats=[0xb8915e,0xa47c4c,0xc9a678,0x8f6a43].map(c=>new THREE.Color(c));
  sit.forEach(([x,z,ry],i)=>{dm.position.set(x,H(x,z)-0.05,z);dm.rotation.set(0,ry,0);dm.scale.setScalar(0.9+rnd()*0.2);dm.updateMatrix();cm.setMatrixAt(i,dm.matrix);cm.setColorAt(i,coats[i%4])});
  if(cm.instanceColor)cm.instanceColor.needsUpdate=true;cm.castShadow=true;cm.frustumCulled=false;scene.add(cm);
  // ateş: taş halka, odun ve alev (gece parlar)
  const ring=new THREE.InstancedMesh(new THREE.TorusGeometry(0.55,0.14,5,10),MAT({color:0x4a4038}),Math.max(1,fires.length));
  const flame=new THREE.InstancedMesh(new THREE.ConeGeometry(0.32,0.9,7),new THREE.MeshBasicMaterial({color:0xffa040}),Math.max(1,fires.length));
  fires.forEach(([x,z],i)=>{dm.rotation.set(-Math.PI/2,0,0);dm.position.set(x,H(x,z)+0.08,z);dm.scale.setScalar(1);dm.updateMatrix();ring.setMatrixAt(i,dm.matrix);
    dm.rotation.set(0,0,0);dm.position.set(x,H(x,z)+0.45,z);dm.updateMatrix();flame.setMatrixAt(i,dm.matrix)});
  ring.frustumCulled=flame.frustumCulled=false;scene.add(ring);scene.add(flame);window.__flames={m:flame,fires};
}

/* ---------- Mina: the three jamarât along the hajj road ---------- */
const CEM=!RC.hac?[]:(()=>{const r=RC.hac,s0=nearestS(r.pts,r.cum,4818,-22);
  return[['akabe','Cemre-i Akabe (büyük)',s0],['vusta','Cemre-i Vustâ (orta)',s0+225],['ula','Cemre-i Ûlâ (küçük)',s0+375]].map(([id,name,s])=>{const [x,z,a]=polyAt(r.pts,r.cum,s);const px=x+Math.cos(a)*9,pz=z-Math.sin(a)*9;return{id,name,x:px,z:pz,n:0}})})();
for(const c of CEM){const g=new THREE.Group();g.position.set(c.x,H(c.x,c.z),c.z);scene.add(g);
  const mound=new THREE.Mesh(new THREE.ConeGeometry(3.4,1.1,16),MAT({color:0x8d857c,map:texStone}));mound.position.y=0.5;mound.receiveShadow=true;g.add(mound);
  bx(0.9,1.4,0.9,matStoneOld,0,1.2,0,g);c.top=H(c.x,c.z)+1.3;c.g=g}   // 600'lü yıllarda cemreler taş yığınları ve küçük işaret taşlarıydı
/* sacrificial animals waiting at Mina */
if(MK){
  const sg=mergeGeos([[new THREE.SphereGeometry(0.45,8,6),[0,0.62,0],null,[0.75,0.75,1.15]],[new THREE.SphereGeometry(0.17,6,5),[0,0.82,0.55],null,[0.8,0.9,1.2]],
    ...[[0.18,0.3],[-0.18,0.3],[0.18,-0.3],[-0.18,-0.3]].map(([x,z])=>[new THREE.CylinderGeometry(0.04,0.04,0.45,4),[x,0.22,z]])]);
  const n=60,m=new THREE.InstancedMesh(sg,MAT({color:0xffffff}),n),dm=new THREE.Object3D(),cs=[0xeee6d6,0xd8cdb8,0x3a3330,0xc8b9a0].map(c=>new THREE.Color(c));
  for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*22,x=6420+Math.cos(a)*d,z=760+Math.sin(a)*d;dm.position.set(x,H(x,z),z);dm.rotation.set(0,rnd()*6.28,0);dm.scale.setScalar(0.9+rnd()*0.3);dm.updateMatrix();m.setMatrixAt(i,dm.matrix);m.setColorAt(i,cs[Math.floor(rnd()*cs.length)])}
  if(m.instanceColor)m.instanceColor.needsUpdate=true;scene.add(m);
}
/* ---------- Belgelenmiş Mekke: atlas kayıtları (icerik/atlas.js) sahnede: kuyular, belgeli evler, panayırlar, konak yerleri ---------- */
const ATLAS=(MK?globalThis.MEKKE_ATLAS:RG.atlas)||{kayitlar:[],kabileler:[],etiketAd:{}};
const AT_G={ev:'Evler ve mülkler',kuyu:'Kuyular',carsi:'Çarşılar ve panayırlar',panayir:'Çarşılar ve panayırlar',konak:'Giriş ve konak yerleri',gecit:'Giriş ve konak yerleri',mezar:'Giriş ve konak yerleri',vadi:'Mahalleler ve vadiler'};
const AT_K={ev:'Belgeli ev',kuyu:'Kuyu',carsi:'Çarşı',panayir:'Panayır',konak:'Konak yeri',gecit:'Geçit',mezar:'Mezarlık',vadi:'Mahalle / vadi'};
const AT_SKIP=new Set(['nedve','mevlid','hacun']);   // bunlar zaten gezi noktası
function atXZ(k){const s=k.xz;if(!s)return null;if(Array.isArray(s))return s.slice();
  const r=RC[s.rota||s.rotaSonu];if(!r)return null;
  if(s.rotaSonu){let L=r.cum[r.cum.length-1];for(;L>0;L-=50){const q=polyAt(r.pts,r.cum,L);if(q[0]>BX0+300&&q[0]<BX1-300&&q[1]>BZ0+300&&q[1]<BZ1-300)break}
    const [x,z,a]=polyAt(r.pts,r.cum,L);return[x+Math.cos(a)*16,z-Math.sin(a)*16]}
  const [x,z,a]=polyAt(r.pts,r.cum,nearestS(r.pts,r.cum,s.yakin[0],s.yakin[1]));return[x+Math.cos(a)*(s.yan||0),z-Math.sin(a)*(s.yan||0)]}
function onLane(x,z,pad){return laneHit(x,z,pad)}
function clearSpot(x,z,r){if(!boxHit(x,z,r)&&!onLane(x,z,r))return[x,z];for(let d=3;d<60;d+=3)for(let a=0;a<16;a++){const nx=x+Math.cos(a*0.3927)*d,nz=z+Math.sin(a*0.3927)*d;if(!boxHit(nx,nz,r)&&!onLane(nx,nz,r)&&slope(nx,nz)<0.15)return[nx,nz]}return[x,z]}
function doorOf(h){const a=h.ry+h.face*Math.PI/2,ext=(h.face%2?h.w:h.d)/2+0.06;return[h.x+Math.sin(a)*ext,h.z+Math.cos(a)*ext,a]}
const ATLAS_P=[],WELLS=[],FAIRS=[];
// tezgâhlar: dört direk, çizgili kumaş tente, çuvallar ve küpler
function addStalls(list){if(!list.length)return;
  const post=new THREE.CylinderGeometry(0.07,0.07,2.5,5);post.translate(0,1.25,0);
  const posts=new THREE.InstancedMesh(post,matWood,list.length*4),canopy=new THREE.InstancedMesh(new THREE.BoxGeometry(3.4,0.06,2.8),MAT({color:0xffffff,map:texStripe}),list.length);
  const sacks=new THREE.InstancedMesh(new THREE.SphereGeometry(0.42,7,5),MAT({color:0xffffff}),list.length*3),jars=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22,0.3,0.7,8),MAT({color:0xa0603a}),list.length*2);
  const goods=[0xb5893f,0x7a4b2a,0xd9c9a0,0x8a2f2a,0x5a3b24].map(c=>new THREE.Color(c)),dm=new THREE.Object3D();let pi=0,si=0,ji=0;
  list.forEach((s,i)=>{const y=H(s.x,s.z),c=Math.cos(s.ang),sn=Math.sin(s.ang),L=(lx,lz)=>[s.x+lx*c+lz*sn,s.z-lx*sn+lz*c];
    for(const [lx,lz] of [[-1.5,-1.2],[1.5,-1.2],[-1.5,1.2],[1.5,1.2]]){const p=L(lx,lz);dm.position.set(p[0],H(p[0],p[1])-0.1,p[1]);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();posts.setMatrixAt(pi++,dm.matrix)}
    dm.position.set(s.x,y+2.45,s.z);dm.rotation.set(0,s.ang,0);dm.rotateX(0.16*(s.side||1));dm.scale.set(1,1,1);dm.updateMatrix();canopy.setMatrixAt(i,dm.matrix);canopy.setColorAt(i,stripeCols[Math.floor(rnd()*stripeCols.length)]);
    for(let k=0;k<3;k++){const p=L(-1+k,-0.3+rnd()*0.6);dm.position.set(p[0],y+0.25,p[1]);dm.rotation.set(0,rnd()*3,0);dm.scale.set(1,0.75,1);dm.updateMatrix();sacks.setMatrixAt(si,dm.matrix);sacks.setColorAt(si++,goods[Math.floor(rnd()*goods.length)])}
    for(let k=0;k<2;k++){const p=L(-0.8+k*1.6,0.9);dm.position.set(p[0],y+0.35,p[1]);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();jars.setMatrixAt(ji++,dm.matrix)}
    addBox({x0:s.x-1.9,x1:s.x+1.9,z0:s.z-1.9,z1:s.z+1.9,o:{x:s.x,z:s.z,c,s:sn,hw:1.6,hd:1.3,top:y+2.5}})});
  for(const m of [canopy,sacks])if(m.instanceColor)m.instanceColor.needsUpdate=true;canopy.castShadow=true;
  for(const m of [posts,canopy,sacks,jars]){m.frustumCulled=false;scene.add(m)}}
// çadırlar (keçi kılı ve kırmızı deri), çöken develer, ateş: panayır ve konak yerleri için
function addCamp(cx,cz,o){const dm=new THREE.Object3D(),tl=[],sl=[],fl=[];
  for(let t=0;t<o.tents*10&&tl.length<o.tents;t++){const a=rnd()*6.28,d=o.r0+Math.sqrt(rnd())*(o.r1-o.r0),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(slope(x,z)>0.1||boxHit(x,z,5))continue;tl.push([x,z,a+Math.PI/2+Math.PI*(rnd()<.5?0:1),rnd()<(o.red||0)]);addBox({x0:x-4.6,x1:x+4.6,z0:z-4.6,z1:z+4.6,o:{x,z,c:1,s:0,hw:0.01,hd:0.01,top:0}})}
  for(let t=0;t<o.camels*10&&sl.length<o.camels;t++){const a=rnd()*6.28,d=o.r0*0.7+rnd()*(o.r1-o.r0*0.7),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(slope(x,z)>0.12||boxHit(x,z,2))continue;sl.push([x,z,rnd()*6.28])}
  for(let f=0;f<o.fires;f++){const a=f/o.fires*6.28+rnd(),d=o.r0*0.8+rnd()*(o.r1-o.r0)*0.5;fl.push([cx+Math.cos(a)*d,cz+Math.sin(a)*d])}
  buildTents(tl.filter(t=>!t[3]).map(([x,z,ry],i)=>[x,z,ry,6+rnd()*3,2.0+rnd()*0.3,3.6+rnd(),[0x3a302a,0x4a3e34,0x5a4a3e][i%3]]));
  buildDomes(tl.filter(t=>t[3]).map(([x,z])=>[x,z,2.2+rnd()*0.9]));
  const cm=new THREE.InstancedMesh(camelSitGeo,MAT({color:0xffffff}),Math.max(1,sl.length)),coats=[0xb8915e,0xa47c4c,0xc9a678,0x8f6a43].map(c=>new THREE.Color(c));
  sl.forEach(([x,z,ry],i)=>{dm.position.set(x,H(x,z)-0.05,z);dm.rotation.set(0,ry,0);dm.scale.setScalar(0.9+rnd()*0.2);dm.updateMatrix();cm.setMatrixAt(i,dm.matrix);cm.setColorAt(i,coats[i%4])});
  cm.count=sl.length;if(cm.instanceColor)cm.instanceColor.needsUpdate=true;cm.castShadow=true;cm.frustumCulled=false;scene.add(cm);
  const ring=new THREE.InstancedMesh(new THREE.TorusGeometry(0.55,0.14,5,10),MAT({color:0x4a4038}),Math.max(1,fl.length)),flame=new THREE.InstancedMesh(new THREE.ConeGeometry(0.32,0.9,7),new THREE.MeshBasicMaterial({color:0xffa040}),Math.max(1,fl.length));
  fl.forEach(([x,z],i)=>{dm.rotation.set(-Math.PI/2,0,0);dm.position.set(x,H(x,z)+0.08,z);dm.scale.setScalar(1);dm.updateMatrix();ring.setMatrixAt(i,dm.matrix);dm.rotation.set(0,0,0);dm.position.set(x,H(x,z)+0.45,z);dm.updateMatrix();flame.setMatrixAt(i,dm.matrix)});
  ring.frustumCulled=flame.frustumCulled=false;scene.add(ring);scene.add(flame)}
// hurma: hafif eğik, halkalı gövde; sarkık yapraklardan taç ve hurma salkımları
function addPalms(list,lite){if(!list.length)return;   // lite: bahçelerdeki binlerce ağaç için daha az üçgen
  const trunk=new THREE.CylinderGeometry(0.17,0.26,1,lite?5:7,lite?3:6);trunk.translate(0,0.5,0);{const p=trunk.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(1+0.12*Math.abs(Math.sin(y*38))));p.setX(i,p.getX(i)+y*y*0.35)}trunk.computeVertexNormals()}
  const fr=[],NF=lite?8:14;for(let k=0;k<NF;k++){const g=new THREE.PlaneGeometry(0.55,3.0,1,lite?3:6);g.translate(0,1.5,0);const p=g.attributes.position;
      for(let i=0;i<p.count;i++){const y=p.getY(i),t=y/3;p.setZ(i,-t*t*1.8);p.setX(i,p.getX(i)*(1-t*0.8))}g.rotateX(-Math.PI/2+0.55+(k%2)*0.35);g.rotateY(k/NF*Math.PI*2);fr.push([g,[0,0,0]])}
  const crown=mergeGeos(fr),dates=mergeGeos([[new THREE.SphereGeometry(0.28,6,5),[0.25,-0.35,0.1]],[new THREE.SphereGeometry(0.24,6,5),[-0.2,-0.4,-0.15]]]);
  const tM=new THREE.InstancedMesh(trunk,MAT({color:0x6a5440,map:texWood}),list.length),cM=new THREE.InstancedMesh(crown,MAT({color:0x5f7238,side:THREE.DoubleSide}),list.length),dM=new THREE.InstancedMesh(dates,MAT({color:0xa8642a}),list.length);
  const dm=new THREE.Object3D(),lc=[0x5f7238,0x6b7a3c,0x56682f,0x758241].map(c=>new THREE.Color(c));
  list.forEach(([x,z],i)=>{const h=5+rnd()*5,a=rnd()*6.28,y=H(x,z)-0.1;dm.position.set(x,y,z);dm.rotation.set(0,a,0);dm.scale.set(1,h,1);dm.updateMatrix();tM.setMatrixAt(i,dm.matrix);
    const tx=x+Math.sin(a)*0.35*h,tz=z+Math.cos(a)*0.35*h;dm.position.set(tx,y+h,tz);dm.rotation.set(0,rnd()*6.28,0);const sc=0.85+rnd()*0.35;dm.scale.set(sc,sc,sc);dm.updateMatrix();cM.setMatrixAt(i,dm.matrix);cM.setColorAt(i,lc[i%4]);dM.setMatrixAt(i,dm.matrix)});
  if(cM.instanceColor)cM.instanceColor.needsUpdate=true;for(const m of [tM,cM,dM]){m.castShadow=true;m.frustumCulled=false;scene.add(m)}}
// kuyu: taş bilezik, iki direk, makara kirişi, ip ve kova
function addWell(x,z){const g=new THREE.Group(),y=H(x,z);g.position.set(x,y-0.15,z);g.rotation.y=rnd()*3;scene.add(g);
  const st=MAT({color:0xa69a8a,map:texStone,side:THREE.DoubleSide});
  const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.28,0.95,18,1,true),st);ring.position.y=0.47;g.add(ring);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(1.2,0.13,6,18),st);lip.rotation.x=Math.PI/2;lip.position.y=0.95;g.add(lip);
  const wat=new THREE.Mesh(new THREE.CircleGeometry(1.1,18),MAT({color:0x141b1c,roughness:0.3}));wat.rotation.x=-Math.PI/2;wat.position.y=0.55;g.add(wat);
  for(const sx of[-1.45,1.45]){const p=new THREE.Mesh(new THREE.BoxGeometry(0.16,2.4,0.16),matWood);p.position.set(sx,1.2,0);g.add(p)}
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,3.1,6),matWood);beam.rotation.z=Math.PI/2;beam.position.y=2.3;g.add(beam);
  const rope=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,1,4),MAT({color:0x8a7550}));rope.position.set(0.25,1.8,0);g.add(rope);
  const bk=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.14,0.3,8),MAT({color:0x5a3d26,map:texWood}));bk.position.set(0.25,1.2,0);g.add(bk);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  addBox({x0:x-1.5,x1:x+1.5,z0:z-1.5,z1:z+1.5,o:{x,z,c:1,s:0,hw:1.32,hd:1.32,top:y+1}});return g}
// belgeli evin kapısındaki işaret: kısa direk ve üstünde küçük levha
const signGeo=mergeGeos([[new THREE.CylinderGeometry(0.06,0.07,1.7,6),[0,0.85,0]],[new THREE.BoxGeometry(0.62,0.42,0.06),[0,1.62,0.08]]]);
const signs=[];
{
  const OG=['vadi','ev','kuyu','carsi','panayir','konak','gecit','mezar'];
  const list=ATLAS.kayitlar.filter(k=>!AT_SKIP.has(k.id)).sort((a,b)=>OG.indexOf(a.tur)-OG.indexOf(b.tur));
  for(const k of list){let q=atXZ(k);if(!q)continue;let [x,z]=q,look=null,lk=1.5,my=4;
    if(k.tur==='ev'&&Math.max(Math.abs(x),Math.abs(z))<1300){let best=null,bd=70;for(const h of houses){const d=Math.hypot(h.x-x,h.z-z);if(d<bd&&!h.doc){bd=d;best=h}}
      if(best){best.doc=k.id;const [dx,dz,a]=doorOf(best);x=dx+Math.sin(a)*1.3;z=dz+Math.cos(a)*1.3;look=[best.x,best.z];lk=2;
        const sx=dx+Math.sin(a)*0.5+Math.cos(a)*0.9,sz=dz+Math.cos(a)*0.5-Math.sin(a)*0.9;signs.push([sx,sz,a])}}
    if(k.tur==='kuyu'){[x,z]=clearSpot(x,z,2.4);WELLS.push({x,z,k,g:addWell(x,z)});my=3}
    if(k.tur==='panayir'&&Array.isArray(k.xz)){FAIRS.push([x,z]);my=8}
    if(k.tur==='panayir'||k.tur==='konak'){if(!Array.isArray(k.xz)){const g=new THREE.Group();g.position.set(x,H(x,z),z);scene.add(g);
        const cairn=new THREE.Mesh(new THREE.ConeGeometry(1.3,1.6,8),MAT({color:0x8d857c,map:texStone,flatShading:true}));cairn.position.y=0.7;g.add(cairn);
        const pole=new THREE.Mesh(signGeo,matWood);pole.position.y=1.2;pole.rotation.y=rnd()*3;g.add(pole);addBox({x0:x-1.5,x1:x+1.5,z0:z-1.5,z1:z+1.5})}}
    const vx=look?x:x+9,vz=look?z:z+9;
    ATLAS_P.push({g:AT_G[k.tur]||'Şehir',id:'at-'+k.id,atlas:true,t:k.tur,etiket:k.etiket,name:k.ad,kind:AT_K[k.tur]||'',x,z,my,
      view:look?[x,z]:[vx,vz],look:look?[look[0],look[1],lk]:[x,z,1],
      text:[k.bilgi,k.sahip?('Sahibi / ilgili kol: '+k.sahip+'.'):'',"Yeri: "+k.yer].filter(Boolean),
      src:k.kaynak+' · Konum: '+((ATLAS.etiketAd||{})[k.etiket]||k.etiket)+'.'})}
  // Zülmecâz: tezgâh halkaları, deri ve kıl çadırlar, develer, ateşler (yerleşimi temsilî)
  for(const [fx,fz] of FAIRS){const st=[];
    for(const [R,n] of [[11,9],[19,15],[27,21],[35,26]])for(let i=0;i<n;i++){const a=i/n*6.283+R,x=fx+Math.cos(a)*R,z=fz+Math.sin(a)*R;if(slope(x,z)>0.1)continue;st.push({x,z,ang:Math.atan2(fx-x,fz-z),side:1})}
    addStalls(st);addCamp(fx,fz,{tents:80,camels:46,fires:10,r0:44,r1:88,red:0.25})}
  // kuyuların çevresinde küçük hurmalıklar
  {const pl=[];for(const w of WELLS){const n=4+Math.floor(rnd()*5);for(let t=0;t<n*8&&n>0;t++){const a=rnd()*6.28,d=5+rnd()*14,x=w.x+Math.cos(a)*d,z=w.z+Math.sin(a)*d;
      if(slope(x,z)>0.2||boxHit(x,z,1.6)||onLane(x,z,1.5))continue;pl.push([x,z]);addBox({x0:x-0.6,x1:x+0.6,z0:z-0.6,z1:z+0.6,o:{x,z,c:1,s:0,hw:0.25,hd:0.25,top:H(x,z)+6}});if(pl.length%n===0)break}}
    for(const [fx,fz] of FAIRS)for(let t=0;t<14;t++){const a=rnd()*6.28,d=95+rnd()*40,x=fx+Math.cos(a)*d,z=fz+Math.sin(a)*d;if(!boxHit(x,z,2))pl.push([x,z])}
    addPalms(pl)}
  // Kuzah tepesinde gece yanan ateş
  {const kz=ATLAS_P.find(p=>p.id==='at-kuzah');if(kz)addCamp(kz.x,kz.z,{tents:0,camels:0,fires:3,r0:3,r1:6})}
  // Zî Tuvâ: şehre girmeden konaklayan bir kafile
  const zt=ATLAS_P.find(p=>p.id==='at-zituva');if(zt)addCamp(zt.x,zt.z,{tents:7,camels:12,fires:2,r0:10,r1:34});
  if(signs.length){const sm=new THREE.InstancedMesh(signGeo,MAT({color:0xc89a5a,map:texWood}),signs.length),dm=new THREE.Object3D();
    signs.forEach(([x,z,a],i)=>{dm.position.set(x,H(x,z)-0.05,z);dm.rotation.set(0,a,0);dm.updateMatrix();sm.setMatrixAt(i,dm.matrix)});sm.castShadow=true;sm.frustumCulled=false;scene.add(sm)}
}
/* ---------- Medine: hurmalıklar ve konak yerleri ----------
   Medine bir vaha şehriydi: köylerin arası kuyularla sulanan hurma bahçeleriyle doluydu (SM; TDV "Medine"). Bahçelerin yerleri temsilîdir. */
if(!MK){
  const HU=AY.hurma||{max:0,g0:0,g1:0},cells=[],C=60;
  for(let z=-4200;z<=4300;z+=C)for(let x=-3900;x<=3900;x+=C){const cx=x+C/2,cz=z+C/2,g=vgeo(cx,cz);
    if(!HU.max||g<HU.g0||g>HU.g1||harraW(cx,cz)>0.2||slope(cx,cz)>0.07||nobuild(cx,cz,20))continue;
    const v=vn(cx/170+2.3,cz/170-6.1)+0.35*vn(cx/55,cz/55);if(v<0.12-0.25*sstep(500,150,g))continue;cells.push([x,z,rnd()])}
  cells.sort((a,b)=>a[2]-b[2]);
  const pl=[],MAXP=Math.round((HU.max||0)*PF);
  for(const [x0,z0] of cells){if(pl.length>=MAXP)break;const ang=(hsh(x0,z0)-0.5)*0.5,ca=Math.cos(ang),sa=Math.sin(ang);
    for(let i=0;i<6&&pl.length<MAXP;i++)for(let j=0;j<6&&pl.length<MAXP;j++){const lx=(i-2.5)*9.4+(rnd()-.5)*2,lz=(j-2.5)*9.4+(rnd()-.5)*2,x=x0+C/2+lx*ca+lz*sa,z=z0+C/2-lx*sa+lz*ca;
      if(rnd()<0.12||boxHit(x,z,2)||onLane(x,z,2.5)||slope(x,z)>0.1)continue;pl.push([x,z]);addBox({x0:x-0.5,x1:x+0.5,z0:z-0.5,z1:z+0.5,o:{x,z,c:1,s:0,hw:0.25,hd:0.25,top:H(x,z)+7}})}}
  if(pl.length)addPalms(pl,true);window.__hurma=pl.length;
  for(const [x,z,o] of MD_CAMPS)addCamp(x,z,o);
}
/* ---------- hayvanlar: çobanlı keçi-koyun sürüleri ve eşekler ---------- */
const HERDS=[];
{
  const goatG=mergeGeos([[new THREE.SphereGeometry(1,8,6),[0,0.55,0],null,[0.2,0.2,0.38]],[new THREE.SphereGeometry(0.11,7,5),[0,0.72,0.42],null,[1,1.1,1.5]],
    [new THREE.CylinderGeometry(0.03,0.025,0.42,4),[0.1,0.21,0.22]],[new THREE.CylinderGeometry(0.03,0.025,0.42,4),[-0.1,0.21,0.22]],[new THREE.CylinderGeometry(0.03,0.025,0.42,4),[0.1,0.21,-0.22]],[new THREE.CylinderGeometry(0.03,0.025,0.42,4),[-0.1,0.21,-0.22]],
    [new THREE.ConeGeometry(0.025,0.16,4),[0.05,0.84,0.4],[-0.6,0,0.3]],[new THREE.ConeGeometry(0.025,0.16,4),[-0.05,0.84,0.4],[-0.6,0,-0.3]],[new THREE.ConeGeometry(0.04,0.14,4),[0,0.6,-0.4],[-1.9,0,0]]]);
  // sürü yerleri: şehrin kenarındaki vadiler ve yamaç etekleri, Mina ve yol kenarları
  const spots=MK?[[-700,300],[600,-650],[-500,-900],[750,450],[-850,-200],[200,-1300],[1400,-300],[2600,-600],[-1300,-500],[900,900],[5800,600],[9800,3600],[13200,6000],[-2500,1200],[3000,2500]]
    :(AY.suruler||[]);
  let total=0;for(const [x,z] of spots){if(slope(x,z)>0.3)continue;const n=9+Math.floor(rnd()*12);HERDS.push({x,z,hx:x,hz:z,n,o:[],tx:x,tz:z,t:0});total+=n}
  const gm=new THREE.InstancedMesh(goatG,MAT({color:0xffffff}),Math.max(1,total));gm.frustumCulled=false;gm.castShadow=true;scene.add(gm);
  const gc=[0x1e1a17,0x2b2420,0x5a4030,0xe8e0d0,0x8a6a4a,0x3a2e26,0xd8ccb8].map(c=>new THREE.Color(c));let gi=0;
  for(const h of HERDS)for(let k=0;k<h.n;k++){const a=rnd()*6.28,d=1.5+rnd()*6;h.o.push({dx:Math.cos(a)*d,dz:Math.sin(a)*d,ph:rnd()*6.28,i:gi,ry:rnd()*6.28});gm.setColorAt(gi++,gc[Math.floor(rnd()*gc.length)])}
  if(gm.instanceColor)gm.instanceColor.needsUpdate=true;
  // eşek: kısa, kalın gövde, uzun kulaklar; ev kapılarında, çarşıda ve yollarda
  const donkeyG=mergeGeos([[new THREE.SphereGeometry(1,9,7),[0,0.95,0],null,[0.28,0.3,0.6]],[new THREE.CylinderGeometry(0.1,0.14,0.55,6),[0,1.2,0.6],[0.8,0,0]],[new THREE.BoxGeometry(0.17,0.2,0.42),[0,1.33,0.88],[0.35,0,0]],
    [new THREE.CylinderGeometry(0.045,0.04,0.8,5),[0.14,0.4,0.36]],[new THREE.CylinderGeometry(0.045,0.04,0.8,5),[-0.14,0.4,0.36]],[new THREE.CylinderGeometry(0.045,0.04,0.8,5),[0.14,0.4,-0.36]],[new THREE.CylinderGeometry(0.045,0.04,0.8,5),[-0.14,0.4,-0.36]],
    [new THREE.ConeGeometry(0.04,0.26,4),[0.06,1.55,0.74],[-0.3,0,0.25]],[new THREE.ConeGeometry(0.04,0.26,4),[-0.06,1.55,0.74],[-0.3,0,-0.25]],[new THREE.CylinderGeometry(0.02,0.01,0.45,4),[0,0.85,-0.62],[0.4,0,0]],
    [new THREE.BoxGeometry(0.62,0.32,0.5),[0,1.2,0]]]);   // heybe
  const dl=[];for(const y of yards){if(rnd()<0.12&&y.gate){const q=y.gate,a=rnd()*6.28;const x=q[0]+Math.cos(a)*3.2,z=q[1]+Math.sin(a)*3.2;if(!boxHit(x,z,1)&&!onLane(x,z,0.8))dl.push([x,z,rnd()*6.28])}}
  for(let k=0;k<14;k++){const EK=MK?[-6,120]:(AY.esek||[0,0]);if(!MK&&!AY.esek)break;const x=EK[0]+(rnd()-.5)*30,z=EK[1]+rnd()*(MK?180:120);if(!boxHit(x,z,1.2))dl.push([x,z,rnd()*6.28])}
  const dmn=new THREE.InstancedMesh(donkeyG,MAT({color:0xffffff}),Math.max(1,dl.length)),dc=[0x6e6258,0x857565,0x5a5048,0x9a8c7c].map(c=>new THREE.Color(c)),dm=new THREE.Object3D();
  dl.forEach(([x,z,r],i)=>{dm.position.set(x,H(x,z)-0.05,z);dm.rotation.set(0,r,0);dm.scale.setScalar(0.95+rnd()*0.15);dm.updateMatrix();dmn.setMatrixAt(i,dm.matrix);dmn.setColorAt(i,dc[i%4]);
    addBox({x0:x-1,x1:x+1,z0:z-1,z1:z+1,o:{x,z,c:Math.cos(r),s:Math.sin(r),hw:0.3,hd:0.75,top:H(x,z)+1.5}})});
  if(dmn.instanceColor)dmn.instanceColor.needsUpdate=true;dmn.castShadow=true;dmn.frustumCulled=false;scene.add(dmn);
  window.__goats={m:gm,dm:new THREE.Object3D()};window.__donkeys=dl.length;
}
function herdTick(dt,now){const G=window.__goats;if(!G)return;const dm=G.dm;
  for(const h of HERDS){h.t-=dt;if(h.t<=0){h.t=8+rnd()*14;const a=rnd()*6.28,d=rnd()*40;const tx=h.hx+Math.cos(a)*d,tz=h.hz+Math.sin(a)*d;if(slope(tx,tz)<0.35&&!boxHit(tx,tz,3)){h.tx=tx;h.tz=tz}}
    const dx=h.tx-h.x,dz=h.tz-h.z,d=Math.hypot(dx,dz),mv=d>0.5?Math.min(d,0.45*dt):0;if(mv){h.x+=dx/d*mv;h.z+=dz/d*mv}h.dir=Math.atan2(dx,dz);
    for(const g of h.o){const gx=h.x+g.dx,gz=h.z+g.dz,graze=Math.sin(now/1700+g.ph);g.ry+=(mv?(h.dir-g.ry)*0.02:Math.sin(now/3000+g.ph)*0.003);
      dm.position.set(gx,H(gx,gz)-0.02,gz);dm.rotation.set(graze>0.3?0.18:0,g.ry,0);dm.scale.setScalar(1);dm.updateMatrix();G.m.setMatrixAt(g.i,dm.matrix)}}
  G.m.instanceMatrix.needsUpdate=true}
/* ---------- people: a living town, pilgrims circling the Kâbe, crowds at Mina, Müzdelife and Arafat ---------- */
const PEOPLE=(()=>{
  const KG=INSAN_K;   // js/insan.js: ihramlı erkek, günlük kıyafetli erkek, kadın
  const robeM=[0xf1ece2,0xe6dccb,0xd3c3a5,0xb79a73,0x8a6a48,0x3d4c6c,0x7b3a32,0xefe9dc,0xf3efe6],robeW=[0x2a2420,0x3b3330,0x5a4636,0x2f3b55,0x6a3a34,0xe8e2d6],skins=[0xc69c76,0xb08060,0x9a6e4c,0xd2a882,0x8a5d40];
  const A=[];
  const lanePaths=lanes.map(l=>({pts:l.pts,cum:polyLen(l.pts),w:l.w})).filter(l=>l.cum[l.cum.length-1]>20);
  const add=(o)=>{o.woman=o.woman!=null?o.woman:rnd()<0.33;o.ry=o.ry||0;o.ph=rnd()*6.28;o.v=o.v||1.1+rnd()*0.5;A.push(o)};
  for(let i=0;i<420*PF;i++){const L=lanePaths[Math.floor(rnd()*lanePaths.length)],tot=L.cum[L.cum.length-1];add({mode:'street',L,s:rnd()*tot,dir:rnd()<.5?1:-1,off:(rnd()-.5)*Math.max(0,L.w-1.4)})}
  if(MK)for(let i=0;i<90*PF;i++)add({mode:'tawaf',r:15.5+Math.sqrt(rnd())*12,phi:rnd()*6.28,v:0.9+rnd()*0.5,woman:rnd()<0.3,white:rnd()<0.55});
  if(MK)for(let i=0;i<26*PF;i++)add({mode:'say',s:rnd(),dir:rnd()<.5?1:-1,off:(rnd()-.5)*8});
  const idleAt=(cx,cz,R,n,wh)=>{for(let k=0;k<n*PF;k++){const a=rnd()*6.28,d=Math.sqrt(rnd())*R,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d*0.7;if(boxHit(x,z,0.6)||Math.hypot(x,z)<12||Math.hypot(x-ZEM[0],z-ZEM[1])<3)continue;add({mode:'idle',x,z,ry:rnd()*6.28,white:wh&&rnd()<0.7})}};
  if(MK){idleAt(-8,170,40,45,false);idleAt(-6,230,22,50,false);idleAt(-6,120,18,30,false);idleAt(-35,-30,14,10,false);idleAt(25,10,8,10,false);
  idleAt(7100,1100,450,140,true);idleAt(11400,4300,320,70,true);idleAt(16100,7400,700,170,true);idleAt(16340,7495,40,30,true)}
  else for(const [x,z,r,n] of AY.toplanma||[])idleAt(x,z,r,n,false)   // Medine: çarşı, Kubâ, Zülhuleyfe, Musallâ
  for(const c of CEM)idleAt(c.x,c.z,14,8,true);
  for(const [fx,fz] of FAIRS){idleAt(fx,fz,22,40,false);idleAt(fx,fz,90,50,false)}
  // avlu kapılarında sohbet edenler, çobanlar
  for(const y of yards)if(y.gate&&rnd()<0.12*PF)idleAt(y.gate[0],y.gate[1],3,2+Math.floor(rnd()*2),false);
  for(const h of HERDS)add({mode:'herd',h,ox:(rnd()-.5)*6,oz:(rnd()-.5)*6,woman:false,v:0.5,x:h.x,z:h.z});
  for(const [cx,cz] of ROADCAMPS)idleAt(cx,cz,6,3+Math.floor(rnd()*3),false);   // yol kenarındaki konak yerlerinde oturanlar
  if(RC.hac){const r=RC.hac,sM=nearestS(r.pts,r.cum,6952,1017),sA=r.cum[r.cum.length-1];
  for(let i=0;i<90*PF;i++)add({mode:'road',R:r,s0:sM*0.35,s1:sA,s:sM*0.35+rnd()*(sA-sM*0.35),dir:rnd()<.6?1:-1,off:(rnd()-.5)*7,white:rnd()<0.6})}
  // yürürken bacaklar ve etek kalçadan, kollar omuzdan salınır (her kişinin adım evresi ayrı; köşe gölgelendiricide)
  const swingMat=()=>{const m=MAT({color:0xffffff});m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aPh;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
  { float sg=clamp(transformed.x/0.09,-1.0,1.0),sn=sin(aPh.x)*aPh.y;
    if(transformed.y<0.93){ float an=sn*0.42*sg,dy=transformed.y-0.93,cz=cos(an),sz=sin(an); transformed.y=0.93+dy*cz-transformed.z*sz; transformed.z=dy*sz+transformed.z*cz; }
    else if(abs(transformed.x)>0.17&&transformed.y<1.47){ float an=-sn*0.38*sign(transformed.x),dy=transformed.y-1.43,cz=cos(an),sz=sin(an); transformed.y=1.43+dy*cz-transformed.z*sz; transformed.z=dy*sz+transformed.z*cz; } }`)};
    m.customProgramCacheKey=()=>'yuruyen';return m};
  const SM=swingMat();
  const mk=(geo,n,col)=>{const g=geo.clone();const ph=new Float32Array(Math.max(1,n)*2);g.setAttribute('aPh',new THREE.InstancedBufferAttribute(ph,2));
    const m=new THREE.InstancedMesh(g,SM,Math.max(1,n));m.userData.ph=ph;m.userData.attr=g.attributes.aPh;m.frustumCulled=false;m.castShadow=true;scene.add(m);return m};
  for(const a of A){a.type=a.woman?'kadin':a.white?'ihram':'erkek';
    if(!a.white&&(a.mode==='street'||a.mode==='idle')&&rnd()<0.2){a.child=true;a.v*=1.15}            // çocuklar
    if(a.woman&&a.mode==='street'&&rnd()<0.35)a.carry=true}                                            // başında su testisi
  const M={};for(const t of ['ihram','erkek','kadin']){const n=A.filter(a=>a.type===t).length;M[t]={B:mk(KG[t].giysi,n),Hd:mk(KG[t].ten,n),i:0}}
  const c=new THREE.Color();
  for(const a of A){const T_=M[a.type];a.idx=T_.i++;const B=T_.B,Hd=T_.Hd;
    c.set(a.white?(a.woman?0xeee9df:0xf3f0e8):(a.woman?robeW:robeM)[Math.floor(rnd()*(a.woman?robeW:robeM).length)]);B.setColorAt(a.idx,c);
    c.set(skins[Math.floor(rnd()*skins.length)]);Hd.setColorAt(a.idx,c);a.h=a.child?0.56+rnd()*0.16:0.92+rnd()*0.14}
  for(const t of Object.values(M))for(const m of [t.B,t.Hd])if(m.instanceColor)m.instanceColor.needsUpdate=true;
  // başta taşınan su testileri
  const carriers=A.filter(a=>a.carry);let JARS=null;
  if(carriers.length){const jg=new THREE.LatheGeometry([[0.001,0],[0.1,0.02],[0.16,0.14],[0.17,0.26],[0.11,0.38],[0.06,0.44],[0.075,0.48]].map(([a,b])=>new THREE.Vector2(a,b)),9);
    JARS=new THREE.InstancedMesh(jg,MAT({color:0x9a5b3a,roughness:0.85}),carriers.length);JARS.frustumCulled=false;JARS.castShadow=true;scene.add(JARS);carriers.forEach((a,i)=>a.ji=i)}
  const dm=new THREE.Object3D();
  function update(dt,now,cx,cz){
    let near=0;
    for(const a of A){
      let x,z,ry,walk=1;
      if(a.mode==='street'){const tot=a.L.cum[a.L.cum.length-1];a.s+=a.v*a.dir*dt;if(a.s<0){a.s=0;a.dir=1}else if(a.s>tot){a.s=tot;a.dir=-1}
        const p=polyAt(a.L.pts,a.L.cum,a.s);x=p[0]+Math.cos(p[2])*a.off;z=p[1]-Math.sin(p[2])*a.off;ry=p[2]+(a.dir<0?Math.PI:0)}
      else if(a.mode==='tawaf'){a.phi+=a.v/a.r*dt;x=Math.cos(a.phi)*a.r;z=-Math.sin(a.phi)*a.r;ry=Math.atan2(-Math.sin(a.phi),-Math.cos(a.phi))}
      else if(a.mode==='say'){a.s+=a.v*a.dir*dt/450;if(a.s<0){a.s=0;a.dir=1}else if(a.s>1){a.s=1;a.dir=-1}
        x=SAFA[0]+(MERVE[0]-SAFA[0])*a.s+a.off*0.97;z=SAFA[1]+(MERVE[1]-SAFA[1])*a.s+a.off*0.2;ry=Math.atan2((MERVE[0]-SAFA[0])*a.dir,(MERVE[1]-SAFA[1])*a.dir)}
      else if(a.mode==='road'){a.s+=a.v*a.dir*dt;if(a.s<a.s0){a.s=a.s0;a.dir=1}else if(a.s>a.s1){a.s=a.s1;a.dir=-1}
        const p=polyAt(a.R.pts,a.R.cum,a.s);x=p[0]+Math.cos(p[2])*a.off;z=p[1]-Math.sin(p[2])*a.off;ry=p[2]+(a.dir<0?Math.PI:0)}
      else if(a.mode==='herd'){const h=a.h;x=h.x+a.ox;z=h.z+a.oz;ry=h.dir||0;walk=Math.hypot(h.tx-h.x,h.tz-h.z)>0.5?0.6:0}
      else{x=a.x;z=a.z;ry=a.ry+Math.sin(now/2300+a.ph)*0.25;walk=0}
      const dx=x-cx,dz=z-cz,d2=dx*dx+dz*dz;if(d2<3600)near++;
      if(d2>9e6&&a.done)continue; a.done=true;
      a.ph+=dt*a.v*5.2*walk;
      const bob=walk?Math.abs(Math.sin(a.ph))*0.045:Math.sin(now/900+a.ph)*0.01;
      dm.position.set(x,H(x,z)+bob,z);dm.rotation.set(walk?0.06:0,ry,walk?Math.sin(a.ph)*0.04:0);dm.scale.setScalar(a.h);dm.updateMatrix();
      M[a.type].B.setMatrixAt(a.idx,dm.matrix);M[a.type].Hd.setMatrixAt(a.idx,dm.matrix);
      {const P_=M[a.type].B.userData.ph,Q_=M[a.type].Hd.userData.ph;if(P_){P_[a.idx*2]=Q_[a.idx*2]=a.ph;P_[a.idx*2+1]=Q_[a.idx*2+1]=walk*(a.child?1.2:1)}}
      if(a.carry&&JARS){dm.position.set(x,H(x,z)+bob+1.78*a.h,z);dm.rotation.set(0,ry,0);dm.scale.setScalar(a.h);dm.updateMatrix();JARS.setMatrixAt(a.ji,dm.matrix)}
    }
    for(const t of Object.values(M))for(const q of [t.B,t.Hd]){q.instanceMatrix.needsUpdate=true;if(q.userData.attr)q.userData.attr.needsUpdate=true}
    if(JARS)JARS.instanceMatrix.needsUpdate=true;herdTick(dt,now);
    return near;
  }
  return{update,count:A.length};
})();
/* caravans moving on the trade roads */
const CARAVANS=(()=>{const list=[];
  // her yolda yaklaşık 700 metrede bir kervan; şehrin içinden (Kâbe yakınından) yolun sonuna kadar gidip gelir
  for(const k of ['sam','cidde','yemen','taif','hac','mekke','kuba','uhud','kibleteyn']){const r=RC[k];if(!r)continue;const L=r.cum[r.cum.length-1],nC=Math.max(2,Math.round(L/700*PF));
    for(let i=0;i<nC;i++){const n=4+Math.floor(rnd()*8),from=40,to=L-60;list.push({r,n,s:from+(i+rnd()*0.8)/nC*(to-from),from,to,dir:rnd()<.5?1:-1,v:1.1+rnd()*0.4})}}
  const tot=list.reduce((a,c)=>a+c.n,0),m=new THREE.InstancedMesh(camelGeo,MAT({color:0xffffff}),tot);m.frustumCulled=false;m.castShadow=true;scene.add(m);
  const coats=[0xb8915e,0xa47c4c,0xc9a678,0x8f6a43,0xd2b48a].map(c=>new THREE.Color(c));for(let i=0;i<tot;i++)m.setColorAt(i,coats[i%5]);if(m.instanceColor)m.instanceColor.needsUpdate=true;
  const dv=INSAN_K.erkek,drB=new THREE.InstancedMesh(dv.giysi,MAT({color:0xffffff}),list.length),drH=new THREE.InstancedMesh(dv.ten,MAT({color:0xffffff}),list.length);
  const robes=[0xe6dccb,0xb79a73,0x8a6a48,0x3d4c6c,0x7b3a32].map(c=>new THREE.Color(c)),sk=new THREE.Color(0xa87856);
  list.forEach((c,i)=>{drB.setColorAt(i,robes[i%5]);drH.setColorAt(i,sk)});for(const q of [drB,drH]){if(q.instanceColor)q.instanceColor.needsUpdate=true;q.frustumCulled=false;q.castShadow=true;scene.add(q)}
  const dm=new THREE.Object3D();
  function update(dt,now){let i=0;list.forEach((c,ci)=>{c.s+=c.v*c.dir*dt;if(c.s<c.from){c.s=c.from;c.dir=1}else if(c.s>c.to){c.s=c.to;c.dir=-1}
    const ry0=c.dir<0?Math.PI:0;
    for(let k=0;k<c.n;k++){const p=polyAt(c.r.pts,c.r.cum,c.s-c.dir*k*4.2);const ph=now/420+k;dm.position.set(p[0],H(p[0],p[1])+Math.abs(Math.sin(ph))*0.06,p[1]);dm.rotation.set(0,p[2]+ry0,0);dm.scale.setScalar(1);dm.updateMatrix();m.setMatrixAt(i++,dm.matrix)}
    // deveci: ilk devenin önünde, yuları tutarak yürür
    const q=polyAt(c.r.pts,c.r.cum,c.s+c.dir*2.6);dm.position.set(q[0],H(q[0],q[1])+Math.abs(Math.sin(now/300))*0.04,q[1]);dm.rotation.set(0.05,q[2]+ry0,0);dm.updateMatrix();drB.setMatrixAt(ci,dm.matrix);drH.setMatrixAt(ci,dm.matrix)});
    m.instanceMatrix.needsUpdate=true;drB.instanceMatrix.needsUpdate=true;drH.instanceMatrix.needsUpdate=true;
    const F=window.__flames;if(F){const sc=1+Math.sin(now/90)*0.12+Math.sin(now/37)*0.08;F.fires.forEach(([x,z],j)=>{dm.position.set(x,H(x,z)+0.45*sc,z);dm.rotation.set(0,now/700+j,0);dm.scale.set(1,sc,1);dm.updateMatrix();F.m.setMatrixAt(j,dm.matrix)});F.m.instanceMatrix.needsUpdate=true}}
  return{update,count:list.length}})();

/* çarşıda yükünü indiren develer */
{const pts=[[-14,186],[-10,192],[-18,195],[2,214],[7,219],[-3,231],[12,240],[-20,250]],m=new THREE.InstancedMesh(camelGeo,MAT({color:0xb8915e}),pts.length),dm=new THREE.Object3D();
  pts.forEach(([x,z],i)=>{let fx=x,fz=z;for(let r=0;r<30&&boxHit(fx,fz,1.6);r+=1.5){fx=x+Math.cos(r)*r;fz=z+Math.sin(r)*r}dm.position.set(fx,H(fx,fz),fz);dm.rotation.set(0,rnd()*6.28,0);dm.scale.setScalar(0.95+rnd()*0.1);dm.updateMatrix();m.setMatrixAt(i,dm.matrix)});
  m.castShadow=true;m.frustumCulled=false;scene.add(m)}
/* ---------- ambient sound: desert wind (generated, starts on a click) ---------- */
let audio=null,soundOn=false;
function toggleSound(){
  try{
    if(!audio){const AC=window.AudioContext||window.webkitAudioContext;const C=new AC();const len=C.sampleRate*6,buf=C.createBuffer(2,len,C.sampleRate);
      for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);let b=0;for(let i=0;i<len;i++){b=(b+0.02*(Math.random()*2-1))/1.02;d[i]=b*3.2}}
      const src=C.createBufferSource();src.buffer=buf;src.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=0.7;
      const g=C.createGain();g.gain.value=0;src.connect(f);f.connect(g);g.connect(C.destination);src.start();
      const s2=C.createBufferSource();s2.buffer=buf;s2.loop=true;s2.playbackRate.value=1.7;const f2=C.createBiquadFilter();f2.type='bandpass';f2.frequency.value=520;f2.Q.value=1.6;const cg=C.createGain();cg.gain.value=0;s2.connect(f2);f2.connect(cg);cg.connect(C.destination);s2.start();audio={C,f,g,cg}}
    soundOn=!soundOn;if(soundOn)audio.C.resume();
    $('sndBtn').setAttribute('aria-pressed',soundOn);$('sndTxt').textContent='Ses: '+(soundOn?'Açık':'Kapalı');
  }catch(e){toast('Bu tarayıcıda ses çalınamıyor')}
}

/* ---------- places (real coordinates converted to metres from the Kâbe) ---------- */
const P=!MK?(RG.yerler||[]).map(p=>({...p,view:p.view||[p.x+20,p.z+20],look:p.look||[p.x,p.z,2]})):[
 {g:'Harem',id:'kabe',name:'Kâbe',kind:'Kutsal mekân',x:0,z:0,my:12,view:[19,-19],look:[0,0,4],
  text:["Hz. İbrâhim ve oğlu İsmâil'in attığı temeller üzerinde duran Kâbe, 605'e kadar çatısızdı; duvarları yaklaşık 9 zira (4,5 metre kadar) yüksekliğindeydi ve kapısı yere bitişikti.","605 yılı civarında bir yangın ve ardından gelen sel duvarları zayıflatınca Kureyş, Kâbe'yi yıkıp yeniden yaptı. Şuaybe kıyısında karaya oturan bir geminin kerestesi kullanıldı; duvarlar bir sıra taş, bir sıra ahşap olarak örüldü.",
               "Yükseklik iki katına, 18 zira (yaklaşık 9 metre) çıkarıldı, üstü örtüldü ve kapı yerden yükseğe alındı. Sadece helal kazançla yapılması istendiği için para yetmedi ve Hicr bölümü dışarıda bırakıldı.",
               "Kâbe'nin üzerine örtü (kisve) asılırdı. Ezrakî'ye göre cahiliyede eski örtü indirilmeden yenisi üstüne asılırdı; Yemen'in çizgili bezleri de kullanılırdı. Burada gösterilen kumaşların renk ve desenleri temsilîdir.","Kâbe vadinin en alçak kesimindedir; yağmurlu yıllarda dağlardan inen seller buraya kadar ulaşırdı."],
  src:"Ezrakî, Ahbâru Mekke; İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Kâbe\"."},
 {g:'Harem',id:'hacer',name:"Hacerü'l-Esved",kind:'Kâbe',x:7.6,z:0.6,my:3.2,view:[15,4],look:[7.6,0.6,1.5],
  text:["Kâbe'nin doğu köşesine yerleştirilmiş siyah taş. Tavaf bu köşeden başlar.","Yeniden inşa sırasında taşı yerine koyma şerefi için kabileler arasında anlaşmazlık çıktı. Harem'e ilk giren kişinin hakemliğine başvurmaya karar verdiler; gelen kişi, 35 yaşındaki Muhammed el-Emîn oldu.",
               "Taşı bir örtünün ortasına koydu, her kabilenin reisine örtünün bir ucundan tutturdu. Taş birlikte kaldırıldı ve onu kendi eliyle yerine yerleştirdi."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Hacerülesved\"."},
 {g:'Harem',id:'makam',name:"Makâm-ı İbrâhim",kind:'Kâbe',x:MAKAM.x,z:MAKAM.z,my:2.5,view:[MAKAM.x+9,MAKAM.z+6],look:[MAKAM.x,MAKAM.z,0.5],
  text:["Hz. İbrâhim'in Kâbe'nin duvarlarını yükseltirken üzerine çıktığı taş. Rivayete göre o dönemde Kâbe'nin duvarının dibinde, kapıya yakın duruyordu; bugünkü yerine Hz. Ömer döneminde alındı.",
        "Tavaftan sonra Makâm-ı İbrâhim'in arkasında iki rekât namaz kılınır (Bakara 2:125). Buradaki yeri temsilîdir."],
  src:"Bakara 2:125; Ezrakî, Ahbâru Mekke; TDV İslâm Ansiklopedisi, \"Makâm-ı İbrâhim\"."},
 {g:'Harem',id:'hatim',name:'Hicr ve Hatîm',kind:'Kâbe',x:-4.8,z:-10.6,my:3,view:[-17,-24],look:[-3,-6,1],
  text:["Kureyş'in inşasında dışarıda kalan bölüm, alçak ve yarım daire biçimli bir duvarla çevrildi. Bu duvara Hatîm, içindeki alana Hicr denir.","Hicr aslen Kâbe'den sayıldığı için tavaf bugün de bu duvarın dışından yapılır."],
  src:"Ezrakî, Ahbâru Mekke; TDV İslâm Ansiklopedisi, \"Hicr\"."},
 {g:'Harem',id:'zemzem',name:'Zemzem Kuyusu',kind:'Su kaynağı',x:ZEM[0],z:ZEM[1],my:5,view:[34,14],look:[22,4,1],
  text:["Kâbe'nin yaklaşık 20 metre doğusundaki kutsal kuyu. Hz. Hâcer ile küçük İsmâil'e çölde çıkan bu su, yüzyıllar boyunca toprak altında kaldıktan sonra Hz. Peygamber'in dedesi Abdülmuttalib tarafından yeniden kazılıp bulundu.",
        "Hacılara su dağıtma görevi (sikâye) Hâşimoğulları'ndaydı."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Zemzem\"."},
 {g:'Harem',id:'nedve',name:"Dâru'n-Nedve",kind:'Meclis binası',x:NEDVE.x,z:NEDVE.z,my:11,view:[-14,-18],look:[-35,-45,4],
  text:["Kureyş'in birliğini kuran Kusay b. Kilâb'ın yaptırdığı meclis binası. Kâbe'nin kuzeybatısındaydı ve kapısı Kâbe'ye bakıyordu.",
        "Kureyş'in ileri gelenleri savaş, barış, evlilik ve kervan işlerini burada konuşurdu. Kusayoğulları dışında kırk yaşını doldurmayanlar meclise giremezdi."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Dârünnedve\"."},
 {g:'Şehir',id:'safa',name:'Safâ Tepesi',kind:'Tepe',x:SAFA[0],z:SAFA[1],my:8,view:[138,72],look:[51,-348,3],
  text:["Kâbe'nin yaklaşık 170 metre güneydoğusunda, Ebû Kubeys Dağı'nın eteğindeki küçük tepe. Hz. Hâcer, susuz kalan oğlu için su ararken Safâ ile Merve arasında yedi kez gidip geldi.",
        "Câhiliye döneminde üzerinde İsâf adlı bir put dururdu."],
  src:"İbn Hişam, es-Sîre; Vikipedi, \"Safa and Marwa\"."},
 {g:'Şehir',id:'mesa',name:"Mes'â",kind:'Yol',x:98,z:-130,my:6,view:[80,-250],look:[144,88,3],
  text:["Safâ ile Merve arasındaki yaklaşık 450 metrelik yol. 600'lü yıllarda burası evlerin arasından geçen bir sokaktı; kenarlarında dükkânlar vardı. Bugün mescidin içinde, kapalı bir galeridir.",
        "Hz. Hâcer'in koşuşturmasının hatırası olarak buradaki gidip gelme (sa'y) haccın parçası olacaktı."],
  src:"Ezrakî, Ahbâru Mekke; Vikipedi, \"Safa and Marwa\"."},
 {g:'Şehir',id:'merve',name:'Merve Tepesi',kind:'Tepe',x:MERVE[0],z:MERVE[1],my:12,view:[62,-320],look:[51,-348,5],
  text:["Safâ'nın karşısında, Kâbe'nin yaklaşık 350 metre kuzeyindeki küçük tepe. Câhiliye döneminde üzerinde Nâile adlı bir put bulunuyordu."],
  src:"Ezrakî, Ahbâru Mekke."},
 {g:'Şehir',id:'kubeys',name:'Ebû Kubeys Dağı',kind:'Dağ',x:380,z:110,my:8,summit:true,view:[372,104],look:[0,0,0],
  text:["Kâbe'nin hemen doğusunda yükselen, 420 metre yüksekliğindeki dağ. Mekke'yi iki yandan kuşatan Ahşebân (iki kara dağ) denilen dağlardan biridir.",
        "Dağ 20. yüzyılda büyük ölçüde tıraşlandı; bugün üzerinde bir saray vardır. Bu canlandırmada kaynaklarda geçen eski yüksekliğine getirilmiştir."],
  src:"thepilgrim.co, \"Jabal Abu Qubais\"; Ezrakî, Ahbâru Mekke."},
 {g:'Şehir',id:'kuaykian',name:'Kuaykıân Dağı',kind:'Dağ',x:-260,z:-750,my:8,summit:true,view:[-252,-742],look:[0,0,0],
  text:["Kâbe'nin kuzeybatısındaki dağ, Ahşebân'ın diğeri. Kâbe'yi iki yandan kuşatan bu dağların arasında kalan dar vadi, şehrin kendisidir."],
  src:"Ezrakî, Ahbâru Mekke."},
 {g:'Şehir',id:'mevlid',name:'Doğum yeri',kind:'Ev',x:341,z:-199,my:7,view:[318,-184],look:[341,-199,3],
  text:["Hz. Muhammed'in 571'de doğduğu ev olarak nakledilen yer; Kâbe'nin yaklaşık 400 metre kuzeydoğusunda, Sûku'l-Leyl'de. Bugün aynı yerde bir kütüphane binası bulunur."],
  src:"TDV İslâm Ansiklopedisi, \"Mevlid\"."},
 {g:'Şehir',id:'sib',name:"Şi'b Ebî Tâlib",kind:'Mahalle',x:496,z:-276,my:9,view:[450,-250],look:[496,-276,5],
  text:["Hâşimoğulları'nın oturduğu, Ebû Kubeys'in kuzey eteğindeki dar vadi.","616-619 yılları arasında Kureyş'in boykotu sırasında Müslümanlar ve Hâşimoğulları üç yıl boyunca burada kuşatma altında yaşadı."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Şi'b-i Ebû Tâlib\"."},
 {g:'Şehir',id:'mualla',name:'Hacûn (Muallâ)',kind:'Mezarlık',x:310,z:-1028,my:7,view:[290,-985],look:[310,-1028,2],
  text:["Mekke'nin kuzeyindeki eski mezarlık, Kâbe'ye yaklaşık 1 km uzaklıkta. Hz. Peygamber'in dedesi Abdülmuttalib burada medfundur; Hz. Hatice ve Ebû Tâlib de 619'da buraya defnedilecekti."],
  src:"TDV İslâm Ansiklopedisi, \"Cennetü'l-Muallâ\"."},
 {g:'Şehir',id:'carsi',name:'Çarşı (Ecyâd yolu)',kind:'Ticaret',x:-6,z:200,my:6,view:[-6,60],look:[-6,330,2],
  text:["Mekke bir tarım şehri değil, bir ticaret şehriydi. Kureyş kışın Yemen'e, yazın Şam'a kervan gönderirdi; Kureyş sûresi bu iki yolculuğu anar.",
        "Çarşılarda deri, kuru üzüm, hurma, tütsü, kumaş ve silah alınıp satılırdı. Büyük panayırlar şehrin dışında, Ukâz, Mecenne ve Zülmecâz'da kurulurdu."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Mekke\"."},
 {g:'Hac yolu',id:'akabe',name:'Akabe',kind:'Geçit',x:4730,z:-40,my:8,view:[4660,-30],look:[4818,-22,3],
  text:["Mekke'den Mina'ya girilen dar geçit, Kâbe'nin yaklaşık 4,8 km doğusunda. 621 ve 622 yıllarında Medineli Müslümanlar Hz. Peygamber'e burada biat etti (Akabe biatları)."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Akabe Biatları\"."},
 {g:'Hac yolu',id:'mina',name:'Mina',kind:'Vadi',x:6952,z:1017,my:12,view:[6300,700],look:[7600,1250,20],
  text:["Kâbe'nin yaklaşık 7 km doğusunda, iki yanı dağlarla çevrili uzun ve dar vadi. Câhiliye döneminde de hac mevsiminde hacılar burada konaklardı.",
        "600'lü yıllarda burada kalıcı bir yerleşim yoktu; hac mevsiminde kabileler vadiye keçi kılından çadırlarını kurardı. Vadinin güney yamacına sonradan Mescid-i Hayf yapıldı."],
  src:"TDV İslâm Ansiklopedisi, \"Mina\"."},
 {g:'Hac yolu',id:'muhassir',name:'Muhassir Vadisi',kind:'Vadi',x:9098,z:2985,my:8,view:[8900,2860],look:[9300,3120,4],
  text:["Mina ile Müzdelife arasındaki vadi. Rivayete göre Ebrehe'nin fili, 570 yılında Kâbe'yi yıkmak için gelen ordu burada iken çöküp ilerlemedi.","Hacılar bu vadiden hızla geçer."],
  src:"TDV İslâm Ansiklopedisi, \"Muhassir\"; Fîl sûresi."},
 {g:'Hac yolu',id:'muzdelife',name:'Müzdelife',kind:'Düzlük',x:11440,z:4301,my:8,view:[11250,4180],look:[11440,4301,3],
  text:["Mina ile Arafat arasındaki geniş düzlük, Kâbe'nin yaklaşık 12 km doğusunda.",
        "Kendilerine Hums diyen Kureyşliler, Harem sınırının dışına çıkmamak için Arafat'a gitmez, vakfeyi burada yaparlardı. İslâm bu ayrıcalığı kaldırdı ve herkesin Arafat'a çıkmasını istedi (Bakara 2:199)."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Hums\"."},
 {g:'Hac yolu',id:'hacyolu',name:'Hac yolu',kind:'Yol',x:RP('hac',2600)[0],z:RP('hac',2600)[1],my:6,view:RPv('hac',2600),look:[...RP('hac',2700),2],
  text:["Mekke'den Mina'ya, Müzdelife'ye ve Arafat'a uzanan yaklaşık 20 km'lik yol. Hacılar 8 Zilhicce'de Mina'ya çıkar, 9'unda Arafat'a gider, güneş batınca Müzdelife'ye iner, bayram sabahı Mina'ya döner.",
        "Çizgi, uydu verisinden vadi tabanları izlenerek çizildi. Tarihî yolun tam izi değil, o arazide yürünebilecek en doğal hattır."],
  src:"İbn Hişam, es-Sîre (Veda Haccı); TDV İslâm Ansiklopedisi, \"Hac\"."},
 {g:'Hac yolu',id:'cemreler',name:'Cemreler',kind:'Menâsik',x:CEM[1].x,z:CEM[1].z,my:6,view:[CEM[0].x-30,CEM[0].z-6],look:[CEM[1].x,CEM[1].z,2],
  text:["Mina'nın girişinde, Akabe'den doğuya doğru sıralanan üç taşlama yeri: büyük (Akabe), orta (Vustâ) ve küçük (Ûlâ) cemre. Rivayete göre şeytan Hz. İbrâhim'e bu üç yerde göründü, o da taş atarak onu kovdu.",
        "Bayramın ilk günü yalnız Akabe cemresine, sonraki günler üçüne de yedişer taş atılır. O dönemde cemreler küçük taş işaretleri ve taş yığınlarıydı; bugünkü uzun duvarlar 2000'li yıllarda yapıldı. Hac rehberiyle burada taş atabilirsiniz."],
  src:"TDV İslâm Ansiklopedisi, \"Cemre\", \"Remy\"."},
 {g:'Ticaret yolları',id:'samyolu',name:'Medine ve Şam yolu',kind:'Kervan yolu',x:RP('sam',4200)[0],z:RP('sam',4200)[1],my:6,view:RPv('sam',4200),look:[...RP('sam',4400),2],
  text:["Kuzeye giden büyük kervan yolu. Mekke'den Merrüzzahrân (Vâdî Fâtıma) üzerinden kuzeye uzanır; yaklaşık 450 km sonra Yesrib'e, yani Medine'ye varır. Kervanla 10–12 gün sürerdi. Yol oradan Hicr ve Tebük üzerinden Şam'a devam ederdi.",
        "Medine, 622'deki hicretten sonra İslâm'ın merkezi oldu. Hz. Peygamber 630'da Mekke'nin fethine ve 632'de Veda Haccı'na bu yönden geldi. Kureyş'in yaz kervanları da bu yoldan Şam pazarlarına giderdi (Kureyş sûresi).",
        "Çizgi, uydu verisinden vadi tabanları izlenerek çizildi; haritanın kenarına kadar olan kısmıdır."],
  src:"İbn Hişam, es-Sîre; Kureyş sûresi; TDV İslâm Ansiklopedisi, \"Medine\", \"Îlâf\"."},
 {g:'Ticaret yolları',id:'hicretyolu',name:'Hicret yolu',kind:'Yol (temsilî)',x:RP('hicret',3500)[0],z:RP('hicret',3500)[1],my:5,view:RPv('hicret',3500),look:[...RP('hicret',3600),2],
  text:["622'de Hz. Peygamber ve Hz. Ebû Bekir, Sevr Mağarası'nda üç gün kaldıktan sonra kılavuz Abdullah b. Uraykıt ile yola çıktı. İzlerini kaybettirmek için alışılmış kuzey yolunu değil, batıya, Kızıldeniz kıyısına inen ve sahil boyunca kuzeye uzanan yolu seçtiler.",
        "Yolculuk yaklaşık iki hafta sürdü ve Kubâ'ya, oradan Medine'ye varıldı. Mor çizgi, Sevr'den sahile doğru inen yolun bu haritadaki kısmının temsilî bir çizimidir."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Hicret\"."},
 {g:'Ticaret yolları',id:'yemenyolu',name:'Yemen yolu',kind:'Kervan yolu',x:RP('yemen',4500)[0],z:RP('yemen',4500)[1],my:6,view:RPv('yemen',4500),look:[...RP('yemen',4700),2],
  text:["Güneye, Necrân ve San'a'ya inen kervan yolu. Kureyş'in kış kervanları bu yoldan Yemen'e gider; buhur, tütsü, baharat, kumaş ve Hint ile Doğu Afrika'dan gelen mallar alınırdı.",
        "Yemen'den gelip Şam'a giden 'tütsü yolu' Mekke'den geçtiği için şehir bir ticaret durağı olmuştu."],
  src:"Kureyş sûresi; TDV İslâm Ansiklopedisi, \"Mekke\"."},
 {g:'Ticaret yolları',id:'ciddeyolu',name:'Şuaybe ve Cidde yolu',kind:'Kervan yolu',x:RP('cidde',5500)[0],z:RP('cidde',5500)[1],my:6,view:RPv('cidde',5500),look:[...RP('cidde',5700),2],
  text:["Batıya, Kızıldeniz kıyısına inen yol. O dönemde Mekke'nin limanı Şuaybe idi; Cidde, Hz. Osman döneminde (646) liman yapıldı. Kâbe'nin 605'teki inşasında kullanılan kereste, Şuaybe'de karaya oturan bir gemiden alındı.",
        "615'te Habeşistan'a hicret eden ilk Müslümanlar da buradan gemiye bindi."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Şuaybe\", \"Cidde\"."},
 {g:'Ticaret yolları',id:'taifyolu',name:'Taif yolu',kind:'Kervan yolu',x:RP('taif',2500)[0],z:RP('taif',2500)[1],my:6,view:RPv('taif',2500),look:[...RP('taif',2700),2],
  text:["Arafat'ın doğusundan Na'mân vadisi boyunca Taif'e tırmanan yol. Serin iklimi, üzüm ve meyve bahçeleriyle Taif, Mekkeli zenginlerin yazlık yeriydi.",
        "619'da Hz. Peygamber İslâm'ı anlatmak için bu yoldan Taif'e gitti ve taşlanarak geri döndü. Yakındaki Ukâz panayırı da bu yönde kurulurdu."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Tâif\", \"Ukâz\"."},
 {g:'Hac yolu',id:'alemler',name:'Harem sınır taşları',kind:'Sınır',x:14230,z:7380,my:9,view:[14150,7330],look:[14230,7380,3],
  text:["Mekke'nin çevresindeki Harem bölgesinin sınırları yol üzerlerine dikilen taş işaretlerle (ensâbü'l-Harem) belirlenmişti. Rivayete göre ilk işaretleri Hz. İbrâhim dikti; Kureyş döneminde Kusay b. Kilâb yeniledi.",
        "Müzdelife Harem'in içinde, Arafat ise dışındadır. Bu yüzden Harem dışına çıkmak istemeyen Kureyşliler Arafat'a gitmezdi. İşaretlerin buradaki yerleri temsilîdir."],
  src:"Ezrakî, Ahbâru Mekke; TDV İslâm Ansiklopedisi, \"Harem\"."},
 {g:'Hac yolu',id:'nemire',name:'Urene ve Nemire',kind:'Arafat sınırı',x:14559,z:7663,my:8,view:[14380,7580],look:[14559,7663,3],
  text:["Arafat ovasının batı sınırındaki Urene vadisi. Hz. Peygamber, 632'deki Veda Haccı'nda Veda Hutbesi'ni bu civarda okudu; bugün burada Nemire Mescidi vardır."],
  src:"TDV İslâm Ansiklopedisi, \"Arafat\", \"Veda Haccı\"."},
 {g:'Hac yolu',id:'rahme',name:'Arafat ve Cebel-i Rahme',kind:'Ova',x:16340,z:7495,my:6,summit:true,view:[16050,7350],look:[16340,7495,40],
  text:["Harem sınırının dışındaki geniş ova, Kâbe'nin yaklaşık 18 km doğusunda. Haccın temel rüknü olan vakfe burada yapılır.",
        "Ovanın içindeki küçük granit tepe Cebel-i Rahme'dir; ovadan yaklaşık 70 metre yükselir."],
  src:"Vikipedi, \"Mount Arafat\"; TDV İslâm Ansiklopedisi, \"Arafat\"."},
 {g:'Dağlar',id:'hira',name:'Nur Dağı',kind:'Dağ',x:3480,z:-3900,my:10,summit:true,view:[3470,-3888],look:[0,0,0],
  text:["Kâbe'nin yaklaşık 5 km kuzeydoğusundaki 642 metrelik dağ. Hira Mağarası zirveye yakın bir yerdedir; ilk vahiy orada geldiği için dağa sonradan Nur (ışık) Dağı denmiştir.","Hz. Muhammed burada inzivaya çekilirdi; 610 yılında ilk vahiy burada geldi. Zirveden Mekke vadisi görünür."],
  src:"Vikipedi, \"Jabal al-Nour\"; İbn Hişam, es-Sîre."},
 {g:'Dağlar',id:'sevr',name:'Sevr Dağı',kind:'Dağ',x:2460,z:5040,my:10,summit:true,view:[2450,5028],look:[0,0,0],
  text:["Kâbe'nin yaklaşık 5,6 km güneyindeki 759 metrelik dağ. 622'deki hicret sırasında Hz. Peygamber ve Hz. Ebû Bekir buradaki mağarada üç gün saklandı."],
  src:"İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Sevr\"."},
 {g:'Dağlar',id:'hiramagara',name:'Hira Mağarası',kind:'Mağara',x:CAVES.hira.x,z:CAVES.hira.z,my:4,view:CAVES.hira.mouth,look:[CAVES.hira.x,CAVES.hira.z,1],
  text:["Nur Dağı'nın zirvesine yakın, büyük granit kayaların birbirine yaslanmasıyla oluşmuş küçük bir mağara. Uzunluğu 3,5 metre, genişliği 1,5 metre kadardır; içinde bir kişi ayakta durabilir.",
        "Hz. Muhammed peygamberlikten önce burada inzivaya çekilirdi. 610 yılının Ramazan ayında ilk vahiy, Alak sûresinin ilk âyetleri burada geldi. Mağaranın ağzından Kâbe'nin bulunduğu vadi yönü görünür.",
        "Mağaranın kayaları temsilîdir; yeri ve yüksekliği gerçeğe göredir."],
  src:"Buhârî, Bed'ü'l-vahy 3; İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Hira\"."},
 {g:'Dağlar',id:'sevrmagara',name:'Sevr Mağarası',kind:'Mağara',x:CAVES.sevr.x,z:CAVES.sevr.z,my:4,view:CAVES.sevr.mouth,look:[CAVES.sevr.x,CAVES.sevr.z,0.8],
  text:["Sevr Dağı'nın zirvesine yakın, büyük bir kayanın altında oluşmuş, girişi dar ve alçak bir mağara.",
        "622'de Mekke'den Medine'ye hicret sırasında Hz. Peygamber ve Hz. Ebû Bekir bu mağarada üç gün saklandı. Kur'an bu olayı anar (Tevbe 9:40). Rivayete göre izlerini sürenler mağaranın ağzına kadar geldi; girişte örümcek ağı ve güvercin yuvası görünce içeri bakmadılar.",
        "Mağaranın kayaları temsilîdir; yeri ve yüksekliği gerçeğe göredir."],
  src:"Tevbe 9:40; İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, \"Sevr\"."},
 {g:'Hac yolu',id:'tenim',name:"Ten'îm",kind:'Harem sınırı',x:-3928,z:-5882,my:8,view:[-3870,-5830],look:[-3928,-5882,3],
  text:["Mekke'nin kuzeyinde, Medine yolu üzerinde Harem'in Mekke'ye en yakın sınırı (yaklaşık 6 km). Mekke'de bulunanlar umre için ihrama Harem'in dışında, burada ya da Ci'râne'de girer.",
        "Veda Haccı'nda Hz. Âişe umresi için buradan ihrama girdi; bugün burada Mescid-i Âişe vardır. Burada 'Umre için ihrama gir' diyebilirsiniz. Sınır taşlarının yerleri temsilîdir."],
  src:"Buhârî, Hac 33; TDV İslâm Ansiklopedisi, \"Ten'îm\", \"Harem\"."}
];
P.push(...ATLAS_P);
/* ---------- dağ patikaları: dik yamaca dümdüz çıkılmaz; zirvelere ve mağaralara zikzak çizen, kenarı taşlı yollar ----------
   Patika, yüksekliği ölçülmüş arazi üzerinde eğimi sınırlı en kısa yol olarak hesaplanır (yerleri temsilîdir). */
const SLOPE_UP=0.62,SLOPE_DN=0.95;   // yürüyerek çıkılabilecek en dik eğim (yaklaşık 32°), inilebilecek (≈ 44°)
const TRAILS=[];
function trailPath(tx,tz,sx,sz){
  const s=6,x0=Math.min(tx,sx)-160,z0=Math.min(tz,sz)-160,nx=Math.ceil((Math.max(tx,sx)+160-x0)/s),nz=Math.ceil((Math.max(tz,sz)+160-z0)/s);
  if(nx*nz>260000){(window.__trDbg=window.__trDbg||[]).push('büyük '+nx+'x'+nz);return null}
  const h=new Float32Array(nx*nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)h[j*nx+i]=H(x0+i*s,z0+j*s);
  const id=(x,z)=>clamp(Math.round((z-z0)/s),0,nz-1)*nx+clamp(Math.round((x-x0)/s),0,nx-1);
  for(const lim of [0.45,0.62,0.9]){
    const S=id(sx,sz),T=id(tx,tz),G=new Float64Array(nx*nz).fill(1e9),F=new Int32Array(nx*nz).fill(-1),heap=[[0,S]];G[S]=0;
    const push=(f,i)=>{heap.push([f,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
    const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){const a=2*k+1,b=a+1;let m=k;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return t};
    const tX=T%nx,tZ=(T/nx)|0;let ok=false,it=0;
    while(heap.length&&it++<400000){const [,c]=pop();if(c===T){ok=true;break}const cx=c%nx,cz=(c/nx)|0;
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[1,2],[-2,1],[-1,2],[2,-1],[1,-2],[-2,-1],[-1,-2]]){const ax=cx+dx,az=cz+dz;if(ax<0||az<0||ax>=nx||az>=nz)continue;const n=az*nx+ax,L=Math.hypot(dx,dz)*s,g=Math.abs(h[n]-h[c])/L;if(g>lim&&Math.hypot(ax-tX,az-tZ)*s>45)continue;
        const ng=G[c]+L*(1+g*g*9);if(ng<G[n]){G[n]=ng;F[n]=c;push(ng+Math.hypot(ax-tX,az-tZ)*s,n)}}}
    if(!ok){(window.__trDbg=window.__trDbg||[]).push('lim '+lim+' it '+it+' grid '+nx+'x'+nz+' hedefH '+Math.round(h[T])+' başH '+Math.round(h[S]));continue}
    const pts=[];for(let c=T;c>=0;c=F[c])pts.push([x0+(c%nx)*s,z0+((c/nx)|0)*s]);pts.reverse();
    // pürüzleri yumuşat
    for(let k=0;k<3;k++)for(let i=1;i<pts.length-1;i++){pts[i]=[(pts[i-1][0]+pts[i][0]*2+pts[i+1][0])/4,(pts[i-1][1]+pts[i][1]*2+pts[i+1][1])/4]}
    pts[pts.length-1]=[tx,tz];return{pts,lim}}
  return null}
function trailStart(tx,tz){// zirveden Kâbe yönüne doğru inip eğimin yatıştığı ilk düz yer
  const d0=Math.hypot(tx,tz)||1;for(let r=60;r<1600;r+=20)for(const off of[0,0.5,-0.5,1,-1]){const a=Math.atan2(-tz,-tx)+off,x=tx+Math.cos(a)*r,z=tz+Math.sin(a)*r;
    let flat=true;for(let k=0;k<3;k++){if(slope(x+k*8*Math.cos(a),z+k*8*Math.sin(a))>0.06){flat=false;break}}if(flat&&!boxHit(x,z,3))return[x,z]}
  return[tx-Math.sign(tx)*400,tz-Math.sign(tz)*400]}
{
  const want=MK?[['Hira patikası',...CAVES.hira.mouth],['Sevr patikası',...CAVES.sevr.mouth],['Ebû Kubeys patikası',380,110],['Kuaykıân patikası',-260,-750],['Cebel-i Rahme patikası',16340,7495]]
    :(AY.patikalar||[]);
  const T0_=performance.now();if(MK&&globalThis.PATIKALAR)for(const t of PATIKALAR)TRAILS.push(t);else for(const [name,tx,tz] of want){const [sx,sz]=trailStart(tx,tz),r=trailPath(tx,tz,sx,sz);(window.__trDbg=window.__trDbg||[]).push(name+' başlangıç '+Math.round(sx)+','+Math.round(sz)+(r?' ok':' yok')+' '+Math.round(performance.now()-T0_)+'ms');if(!r)continue;const xs=r.pts.map(p=>p[0]),zs=r.pts.map(p=>p[1]);
    TRAILS.push({name,pts:r.pts,lim:r.lim,x0:Math.min(...xs)-4,x1:Math.max(...xs)+4,z0:Math.min(...zs)-4,z1:Math.max(...zs)+4,len:polyLen(r.pts).pop()})}
  // görünüş: açık renkli, toz toprak yol şeridi; kenarlarda dizili taşlar; dik yerlerde taş basamaklar
  const mat=MAT({color:0xb9a27e,map:texGround,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});const stones=[],steps=[];
  for(const t of TRAILS){const S=[];const pts=t.pts;for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx_,bz]=pts[i+1],L=Math.hypot(bx_-ax,bz-az),n=Math.max(1,Math.ceil(L/2));for(let q=0;q<n;q++)S.push([ax+(bx_-ax)*q/n,az+(bz-az)*q/n])}S.push(pts[pts.length-1]);
    const pos=[],uv=[],ind=[],w=1.7;
    S.forEach((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const nx=-tz,nz=tx;
      for(const sd of[-1,1]){const x=p[0]+nx*sd*w/2,z=p[1]+nz*sd*w/2;pos.push(x,H(x,z)+0.12,z);uv.push(x/5,z/5)}
      if(i)ind.push((i-1)*2,(i-1)*2+1,i*2,(i-1)*2+1,i*2+1,i*2);
      if(i%2===0)for(const sd of[-1,1])if(rnd()<0.75){const x=p[0]+nx*sd*(w/2+0.35+rnd()*0.3),z=p[1]+nz*sd*(w/2+0.35+rnd()*0.3);stones.push([x,z,0.18+rnd()*0.22])}
      if(i%3===0&&i>0){const g=Math.abs(H(b[0],b[1])-H(a[0],a[1]))/Math.max(0.1,Math.hypot(b[0]-a[0],b[1]-a[1]));if(g>0.3)steps.push([p[0],p[1],Math.atan2(tx,tz)])}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
  const sg=new THREE.IcosahedronGeometry(1,0),sm=new THREE.InstancedMesh(sg,MAT({color:0x8a8178,map:texStone,flatShading:true}),Math.max(1,stones.length)),dm=new THREE.Object3D();
  stones.forEach(([x,z,r],i)=>{dm.position.set(x,H(x,z)-r*0.2,z);dm.rotation.set(rnd()*3,rnd()*3,rnd()*3);dm.scale.set(r*1.4,r,r*1.1);dm.updateMatrix();sm.setMatrixAt(i,dm.matrix)});sm.castShadow=sm.receiveShadow=true;sm.frustumCulled=false;scene.add(sm);
  const stG=new THREE.BoxGeometry(1.8,0.18,0.45),stM=new THREE.InstancedMesh(stG,matStoneOld,Math.max(1,steps.length));
  steps.forEach(([x,z,a],i)=>{dm.position.set(x,H(x,z)+0.02,z);dm.rotation.set(0,a,0);dm.scale.set(1,1,1);dm.updateMatrix();stM.setMatrixAt(i,dm.matrix)});stM.receiveShadow=true;stM.frustumCulled=false;scene.add(stM);
  window.__trails=TRAILS.map(t=>t.name+': '+Math.round(t.len)+' m, en dik '+t.lim);
}
function onTrail(x,z){for(const t of TRAILS)if(x>t.x0&&x<t.x1&&z>t.z0&&z<t.z1&&polyDist(x,z,t.pts)<2.4)return true;return false}
let steepT=0;
function tooSteep(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0);if(d<1e-5)return false;const ux=(x1-x0)/d,uz=(z1-z0)/d,g=(H(x0+ux*0.7,z0+uz*0.7)-H(x0,z0))/0.7;
  if((g>SLOPE_UP||g<-SLOPE_DN)&&!onTrail(x1,z1)){const now=performance.now();if(now-steepT>6000){steepT=now;toast('Bu yamaç çok dik. Dağa patikadan çıkılır.',2600)}return true}return false}

// route points by distance along a road
function RP(k,s){const r=RC[k];return polyAt(r.pts,r.cum,Math.min(s,r.cum[r.cum.length-1]-10)).slice(0,2)}
function RPv(k,s){return RP(k,Math.max(0,s-40))}
const markerMat=new THREE.MeshBasicMaterial({color:0xe6a53a,fog:false}),markerGeo=new THREE.OctahedronGeometry(0.8,0);
// türüne göre renk: belgeli ev açık kum, kuyu mavi, çarşı ve panayır mor, konak ve geçit yeşil
const TCOL={ev:'#e9d3a8',kuyu:'#4aa3d8',carsi:'#a46ad8',panayir:'#a46ad8',konak:'#5fb07a',gecit:'#5fb07a',mezar:'#9a9088',vadi:'#d8a46a'};
const tMats={};function tMat(t){return tMats[t]||(tMats[t]=new THREE.MeshBasicMaterial({color:new THREE.Color(TCOL[t]||'#e6a53a'),fog:false}))}
const labelsEl=$('labels');
P.forEach(p=>{
  p.elev=Math.round(E(p.x,p.z));
  p.gy=H(p.x,p.z)+p.my;
  p.city=Math.max(Math.abs(p.x),Math.abs(p.z))<1500;
  const m=new THREE.Mesh(markerGeo,p.atlas?tMat(p.t):markerMat);m.position.set(p.x,p.gy,p.z);scene.add(m);p.mesh=m;p.ms=p.atlas&&p.t!=='panayir'?0.55:1;
  const b=document.createElement('button');b.className='lbl'+(p.atlas?' at t-'+p.t:'');b.innerHTML=`${p.name}`;b.addEventListener('click',()=>openCard(p));labelsEl.appendChild(b);p.el=b;
});

/* ---------- state ---------- */
const player={x:15,z:22,y:0};
let inMag=0,camT=1;let yaw=0,pitch=0,air=false,fly=null,started=false,current=null,nearP=null;
{const dx=0-player.x,dz=0-player.z;yaw=Math.atan2(-dx,-dz);pitch=0.08}
player.y=H(player.x,player.z)+1.65;

function blocked(x,z){return boxHit(x,z,0.55)||special(x,z)}
function special(x,z){
  const r=0.5;
  if(MK&&Math.abs(x)<40&&Math.abs(z)<40){
    const lx=x*Math.cos(KT)-z*Math.sin(KT),lz=x*Math.sin(KT)+z*Math.cos(KT),zmin=-KZ/2;
    if(Math.abs(lx)<KX/2+r&&lz>zmin-r&&lz<KZ/2+r)return true;
    if(lz<-KZ/2){const a=KX/2+0.6,b=8.6,u=lx/a,v=(lz+KZ/2)/-b,rr=Math.hypot(u,v),t=Math.atan2(v,u);if(Math.abs(rr-1)<0.13&&t>Math.PI*0.1&&t<Math.PI*0.9)return true}
    if(Math.hypot(x-ZEM[0],z-ZEM[1])<2.4)return true;
  }
  return false;
}
/* ---------- yürüme: evlerin gerçek biçimiyle çarpışma, duvar boyunca kayma, sokakları izleyen yol bulma ---------- */
const PR=0.42;let stamp=0;
// bir engelden (döndürülmüş dikdörtgen) dışarı itme; değmiyorsa null
function pushOut(o,x,z,r){
  const q=o.o;let c=1,sn=0,ox,oz,hw,hd;
  if(q){c=q.c;sn=q.s;ox=q.x;oz=q.z;hw=q.hw;hd=q.hd}else{ox=(o.x0+o.x1)/2;oz=(o.z0+o.z1)/2;hw=(o.x1-o.x0)/2;hd=(o.z1-o.z0)/2}
  const dx=x-ox,dz=z-oz,lx=dx*c-dz*sn,lz=dx*sn+dz*c;
  if(Math.abs(lx)>hw+r||Math.abs(lz)>hd+r)return null;
  const qx=clamp(lx,-hw,hw),qz=clamp(lz,-hd,hd),px=lx-qx,pz=lz-qz,d=Math.hypot(px,pz);let mx,mz;
  if(d>1e-6){if(d>=r)return null;const k=(r-d)/d;mx=px*k;mz=pz*k}
  else{const ex=hw-Math.abs(lx),ez=hd-Math.abs(lz);if(ex<ez){mx=(ex+r)*(lx<0?-1:1);mz=0}else{mx=0;mz=(ez+r)*(lz<0?-1:1)}}
  return[mx*c+mz*sn,-mx*sn+mz*c]}
function nearObs(x,z,fn){const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);stamp++;
  for(let ix=cx-1;ix<=cx+1;ix++)for(let iz=cz-1;iz<=cz+1;iz++){const ar=grid.get(ix+','+iz);if(!ar)continue;for(const o of ar){if(o._st===stamp)continue;o._st=stamp;if(fn(o))return true}}return false}
function resolveAt(x,z,r){for(let it=0;it<4;it++){let any=false;nearObs(x,z,o=>{const p=pushOut(o,x,z,r);if(p){x+=p[0];z+=p[1];any=true}return false});if(!any)break}return[x,z]}
function hitsAt(x,z,r){return nearObs(x,z,o=>!!pushOut(o,x,z,r))}
// bir adım at: duvara değince duvar boyunca kay
function stepTo(nx,nz){
  if(tooSteep(player.x,player.z,nx,nz)){if(walkTo)walkTo.stuck=(walkTo.stuck||0)+1;return false}
  if(Math.max(Math.abs(nx),Math.abs(nz))>1600){player.x=nx;player.z=nz;return true}
  const [rx,rz]=resolveAt(nx,nz,PR);
  if(!special(rx,rz)&&!hitsAt(rx,rz,PR*0.9)){player.x=rx;player.z=rz;return true}
  if(!special(nx,player.z)&&!hitsAt(nx,player.z,PR)){player.x=nx;return true}
  if(!special(player.x,nz)&&!hitsAt(player.x,nz,PR)){player.z=nz;return true}
  return false}
// yürüme haritası: 1,5 m'lik kareler; evlere 0,75 m'den yakın kareler kapalı
const NAV={s:1.5,x0:-1350,z0:-1350,n:1800,g:null};
function navBuild(){const {s,x0,z0,n}=NAV,g=new Uint8Array(n*n),seen=new Set();
  for(const ar of grid.values())for(const o of ar){if(seen.has(o))continue;seen.add(o);
    for(let gx=Math.max(0,Math.floor((o.x0-1-x0)/s));gx<=Math.min(n-1,Math.floor((o.x1+1-x0)/s));gx++)for(let gz=Math.max(0,Math.floor((o.z0-1-z0)/s));gz<=Math.min(n-1,Math.floor((o.z1+1-z0)/s));gz++)
      if(pushOut(o,x0+(gx+0.5)*s,z0+(gz+0.5)*s,0.75))g[gz*n+gx]=1}
  // dik yamaçlar kapalı (patika üstü açık)
  for(let gz=0;gz<n;gz+=3)for(let gx=0;gx<n;gx+=3){const x=x0+(gx+1.5)*s,z=z0+(gz+1.5)*s,gr=Math.hypot(E(x+3,z)-E(x-3,z),E(x,z+3)-E(x,z-3))/6;
    if(gr>SLOPE_UP*0.85&&!onTrail(x,z))for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(gz+b<n&&gx+a<n)g[(gz+b)*n+gx+a]=1}
  for(let gx=Math.floor((-40-x0)/s);gx<=Math.floor((40-x0)/s);gx++)for(let gz=Math.floor((-40-z0)/s);gz<=Math.floor((40-z0)/s);gz++)if(special(x0+(gx+0.5)*s,z0+(gz+0.5)*s))g[gz*n+gx]=1;
  NAV.g=g}
function navPath(sx,sz,tx,tz){
  if(!NAV.g)navBuild();const {s,x0,z0,n,g}=NAV,cell=(x,z)=>[Math.floor((x-x0)/s),Math.floor((z-z0)/s)];
  let [ax,az]=cell(sx,sz),[bx_,bz]=cell(tx,tz);if(ax<1||az<1||bx_<1||bz<1||ax>=n-1||az>=n-1||bx_>=n-1||bz>=n-1)return null;
  const tb=g[bz*n+bx_];if(tb){let f=null;for(let r=1;r<6&&!f;r++)for(let i=-r;i<=r&&!f;i++)for(let j=-r;j<=r;j++)if(!g[(bz+j)*n+bx_+i]){f=[bx_+i,bz+j];break}if(!f)return null;[bx_,bz]=f}
  const S=az*n+ax,T=bz*n+bx_,G=new Map([[S,0]]),from=new Map(),heap=[[0,S]],hx=i=>{const x=i%n,z=(i/n)|0,dx=Math.abs(x-bx_),dz=Math.abs(z-bz);return Math.max(dx,dz)+0.414*Math.min(dx,dz)};
  const push=(f,i)=>{heap.push([f,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){const a=2*k+1,b=a+1;let m=k;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return t};
  let it=0,found=false;
  while(heap.length&&it++<90000){const [,c]=pop();if(c===T){found=true;break}const cx=c%n,cz=(c/n)|0,gc=G.get(c);
    for(const [dx,dz,w] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]){
      const nx=cx+dx,nz=cz+dz,ni=nz*n+nx;if(g[ni]||(dx&&dz&&(g[cz*n+nx]||g[nz*n+cx])))continue;
      const ng=gc+w;if(ng<(G.get(ni)??1e9)){G.set(ni,ng);from.set(ni,c);push(ng+hx(ni),ni)}}}
  if(!found)return null;
  const cells=[];for(let c=T;c!==undefined;c=from.get(c))cells.push(c);cells.reverse();
  // ip germe: görüş hattı açık olan noktaları atla
  const clear=(a,b)=>{let x=a%n,z=(a/n)|0;const x1=b%n,z1=(b/n)|0,dx=Math.abs(x1-x),dz=Math.abs(z1-z),sx2=x<x1?1:-1,sz2=z<z1?1:-1;let e=dx-dz;
    for(;;){if(g[z*n+x])return false;if(x===x1&&z===z1)return true;const e2=2*e;if(e2>-dz){e-=dz;x+=sx2}if(e2<dx){e+=dx;z+=sz2}}};
  const out=[];let k=0;while(k<cells.length-1){let j=cells.length-1;while(j>k+1&&!clear(cells[k],cells[j]))j--;out.push(cells[j]);k=j}
  return out.map(c=>[x0+(c%n+0.5)*s,z0+(((c/n)|0)+0.5)*s]).concat([[tx,tz]]).filter((p,i,a)=>i<a.length-1||!tb)}
function freeSpot(x,z){if(!blocked(x,z))return[x,z];for(let r=2;r<80;r+=2)for(let a=0;a<12;a++){const nx=x+Math.cos(a/12*Math.PI*2)*r,nz=z+Math.sin(a/12*Math.PI*2)*r;if(!blocked(nx,nz)&&!boxHit(nx,nz,1))return[nx,nz]}return[x,z]}

/* ---------- time of day ---------- */
/* The sun stands where it really stands over Mecca (21.42° N) at that hour; the day of the year is representative
   (spring equinox), since the hajj month moved through the seasons. Solar time, not clock time. */
const TIMES=[{name:'Sabah',h:7.2},{name:'Öğle',h:12.4},{name:'Akşam',h:16.9},{name:'Gece',h:22}];
const LAT=21.4225*Math.PI/180,GUN=80;
function sunAt(h){const dec=23.44*Math.PI/180*Math.sin(2*Math.PI*(284+GUN)/365),Ha=(h-12)*15*Math.PI/180;
  const el=Math.asin(Math.sin(LAT)*Math.sin(dec)+Math.cos(LAT)*Math.cos(dec)*Math.cos(Ha));
  const az=Math.atan2(-Math.sin(Ha),Math.tan(dec)*Math.cos(LAT)-Math.sin(LAT)*Math.cos(Ha));   // from north, clockwise
  return new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))}
let HOUR=null;const hhmm=h=>{const H_=Math.floor(h),M_=Math.floor((h-H_)*60);return String(H_).padStart(2,'0')+':'+String(M_).padStart(2,'0')};
let timeIdx=1;const V_SUN=new THREE.Vector3(),sunDir=new THREE.Vector3(),FOGC=new THREE.Color(),FOGSUN=new THREE.Color();
function applyTime(){const t=TIMES[timeIdx],night=timeIdx===3&&HOUR==null;
  const sd=sunAt(HOUR!=null?HOUR:t.h);SKY_SUN.copy(sd);
  for(const m of [sky.material,envSky.material])m.uniforms.uNight.value=night?1:0;
  if(night){sunDir.set(0.35,0.75,0.45).normalize();                 // moonlight
    sun.color.setRGB(0.55,0.65,0.9);sun.intensity=0.35;hemi.color.setRGB(0.12,0.15,0.25);hemi.groundColor.setRGB(0.05,0.04,0.035);hemi.intensity=0.4;
    FOGC.setRGB(0.012,0.016,0.03);FOGSUN.setRGB(0,0,0);scene.environmentIntensity=0.25;renderer.toneMappingExposure=1.1}
  else{sunDir.copy(sd);const e=Math.max(sd.y,0),k=sstep(-0.01,0.3,e);
    // low sun: long path through dusty air, so warmer and weaker light
    sun.color.setRGB(1,0.42+0.56*sstep(0,0.45,e),0.16+0.78*sstep(0,0.55,e));sun.intensity=2.2+1.6*k;
    // the fill light is mostly sunlight thrown back by the pale ground, so it is warm, not sky-blue
    hemi.color.setRGB(0.5,0.58,0.72);hemi.groundColor.setRGB(0.72,0.53,0.34);hemi.intensity=0.15+0.2*k;
    FOGC.setRGB(0.5+0.12*k,0.47+0.17*k,0.45+0.25*k).multiplyScalar(0.55+0.45*k);
    FOGSUN.setRGB(0.9,0.5,0.22).multiplyScalar(1.2*(1-k*0.75));
    scene.environmentIntensity=0.3;renderer.toneMappingExposure=0.7-0.2*k}
  scene.fog.color.copy(FOGC);FOG_SUNC.x=FOGSUN.r;FOG_SUNC.y=FOGSUN.g;FOG_SUNC.z=FOGSUN.b;
  updateEnv();
  stars.visible=night;$('timeTxt').textContent='Saat: '+(HOUR!=null?hhmm(HOUR):t.name)}
applyTime();

function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function applyQuality(){renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality?2:1));renderer.shadowMap.enabled=!!quality;sun.castShadow=!!quality;
  scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)}});resize()}
addEventListener('resize',resize);

/* ---------- input ---------- */
const keys=new Set();
addEventListener('keydown',e=>{keys.add(e.code);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&document.activeElement===document.body)e.preventDefault()});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
/* pointer & touch: one control scheme for mouse, touchscreen and smartboard
   Walking   – drag: look around · press and hold: walk forward (keep holding and drag to steer) · double-click/tap: go there · wheel/pinch: step forward/back
   Bird's-eye – drag: slide the map · right-drag or two-finger twist: turn and tilt · wheel/pinch: height · double-click/tap: zoom to that spot */
const ptrs=new Map();let gesture=null,holdTimer=0,holdMove=0,holdStart=0,lastTap={t:0,x:0,y:0},zoomImp=0,airAlt=1.65,airAltT=1.65;
/* açılış: Mekke vadisine batıdan, yüksekten bakış (Kâbe, Hira, Sevr, Mina, Arafat bir arada görünür); yer seçilince oraya inilir */
const OPENING=MK?{x:-4300,z:1500,alt:2600,yaw:Math.atan2(-4300,1500),pitch:-0.52}:(()=>{const o={x:-2600,z:4300,alt:2600,pitch:-0.5,...(AY.acilis||{})};o.yaw=Math.atan2(o.x,o.z);return o})();   // Kâbe ekranın tam ortasında
{player.x=OPENING.x;player.z=OPENING.z;airAlt=airAltT=OPENING.alt;yaw=OPENING.yaw;pitch=OPENING.pitch;player.y=H(player.x,player.z)+airAlt}
const v3b=new THREE.Vector3();
function groundAt(cx,cy){
  const r=canvas.getBoundingClientRect();v3b.set(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1,0.5).unproject(camera).sub(camera.position).normalize();
  const o=camera.position;let t=0.5;for(let i=0;i<900;i++){const x=o.x+v3b.x*t,y=o.y+v3b.y*t,z=o.z+v3b.z*t;if(y<H(x,z))return[x,z];t+=0.5+t*0.02;if(t>40000)break}return null}
function twoInfo(){const [a,b]=[...ptrs.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,ang:Math.atan2(b.y-a.y,b.x-a.x),mx:(a.x+b.x)/2,my:(a.y+b.y)/2}}
// one continuous height: from eye level (1.65 m) up to 3 km. Scroll back to rise, scroll forward to sink back into the streets.
function zoomBy(f){ // f>1 = closer / lower
  if(airAltT<=1.7&&VIEW<2){if(f>1&&camDist>1.8){camDist=Math.max(1.8,camDist/f);return}if(f<1&&camDist<9){camDist=Math.min(9,camDist/f);return}}
  if(airAltT<=1.7&&f>1){zoomImp+=Math.log(f)*40;return}
  let a=airAltT/Math.pow(f,2.4);
  if(f>1&&a<2.4)a=1.65;else if(f<1&&a<2.6)a=2.6;
  airAltT=clamp(a,1.65,3000);
}
function panAir(dx,dy){const s=airAlt*0.0022,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
  player.x=clamp(player.x-rx*dx*s+fx*dy*s,BX0,BX1);player.z=clamp(player.z-rz*dx*s+fz*dy*s,BZ0,BZ1)}
let walkTo=null;
const tapRing=(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(0.35,0.5,32),new THREE.MeshBasicMaterial({color:0xe6a53a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.renderOrder=2;scene.add(m);return m})();
function goToPoint(cx,cy){
  const g=groundAt(cx,cy);if(!g)return;
  if(air){const back=airAlt*0.6*Math.cos(pitch)/Math.max(0.3,Math.sin(-pitch)),tx=g[0]+Math.sin(yaw)*back,tz=g[1]+Math.cos(yaw)*back;   // havadayken dokununca yükseklik değişmez
    fly={from:{x:player.x,z:player.z,y:player.y,yaw,pitch},to:{x:clamp(tx,BX0,BX1),z:clamp(tz,BZ0,BZ1),y:H(tx,tz)+airAlt,yaw,pitch},t:0,dur:1.2,arc:0};return}
  const [nx,nz]=freeSpot(g[0],g[1]);const dist=Math.hypot(nx-player.x,nz-player.z);
  tapRing.position.set(nx,H(nx,nz)+0.06,nz);tapRing.material.opacity=0.9;tapRing.scale.setScalar(1);
  if(dist<180&&RITE.mode!=='cave'){RITE.auto=false;const pts=navPath(player.x,player.z,nx,nz)||[[nx,nz]];walkTo={pts,i:0,run:dist>40,stuck:0,last:Infinity};return}   // yakın yere yürüyerek
  if(RITE.mode&&RITE.mode!=='vakfe')endRite();
  startFly(nx,nz,H(nx,nz)+1.65,Math.atan2(-(nx-player.x),-(nz-player.z)),0,dist);
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  pickOrbit=false;
  canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),btn:e.button,moved:false,type:e.pointerType});fly=null;
  clearTimeout(holdTimer);holdMove=0;
  if(ptrs.size===1&&e.button===0)holdTimer=setTimeout(()=>{const p=ptrs.get(e.pointerId);if(p&&!p.moved&&ptrs.size===1){holdMove=1;holdStart=performance.now();canvas.style.cursor='progress'}},380);
  if(ptrs.size===2)gesture=twoInfo();
});
canvas.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(!p.moved&&Math.hypot(p.x-p.sx,p.y-p.sy)>7){p.moved=true;if(!holdMove)clearTimeout(holdTimer)}
  if(ptrs.size===1){
    if(!p.moved&&!holdMove)return;
    // mouse and pen turn like a game (drag right = turn right, drag down = look down); fingers drag the view like a photo
    const k=p.type==='touch'?-0.0062:-0.0045;   // sürükleyince o yöne dönülür (fare ve parmak aynı)
    if(air&&p.btn===0&&!holdMove)panAir(dx,dy);
    else if(air){const s=-1;yaw+=dx*0.005*s;pitch=clamp(pitch+dy*0.004*s,-1.45,-0.12)}
    else{yaw+=dx*k;pitch=clamp(pitch+dy*k,-1.4,1.15)}
  }else if(ptrs.size===2&&gesture){
    const g=twoInfo();zoomBy(g.d/gesture.d);
    let da=g.ang-gesture.ang;da=Math.atan2(Math.sin(da),Math.cos(da));yaw-=da;
    const my=g.my-gesture.my,mx=g.mx-gesture.mx;
    if(air){pitch=clamp(pitch+my*0.004,-1.45,-0.12)}else{yaw+=mx*0.004;pitch=clamp(pitch+my*0.004,-1.4,1.15)}
    gesture=g;
  }
});
function endPtr(e){
  const p=ptrs.get(e.pointerId);if(!p)return;const now=performance.now();
  if(e.type==='pointerup'&&!p.moved&&!holdMove&&now-p.t<320&&ptrs.size===1&&p.btn===0)goToPoint(e.clientX,e.clientY);
  ptrs.delete(e.pointerId);clearTimeout(holdTimer);holdMove=0;canvas.style.cursor='';
  gesture=ptrs.size===2?twoInfo():null;
}
['pointerup','pointercancel'].forEach(t=>canvas.addEventListener(t,endPtr));
canvas.addEventListener('wheel',e=>{e.preventDefault();fly=null;pickOrbit=false;const n=clamp(-e.deltaY/100,-3,3);zoomBy(Math.pow(1.18,n))},{passive:false});
function holdBtn(id,fn){const b=$(id);let iv=0;const stop=()=>{clearInterval(iv);iv=0};
  b.addEventListener('pointerdown',e=>{e.preventDefault();fly=null;fn();stop();iv=setInterval(fn,130)});['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,stop))}
const fwdBtn=0;
addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoomBy(1.25);if(e.key==='-')zoomBy(0.8);if(e.code==='KeyE'&&!e.repeat&&document.activeElement.tagName!=='INPUT'){const a=ACTS[0];if(a)a.f()}});
const joy=$('joy'),knob=$('knob');let jx=0,jy=0,joyId=null;
function joyUpd(e){const r=joy.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const R=r.width/2-14,m=Math.hypot(dx,dy);if(m>R){dx*=R/m;dy*=R/m}knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;jx=dx/R;jy=-dy/R}
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);joy.classList.add('on');joyUpd(e);fly=null});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyUpd(e)});
['pointerup','pointercancel'].forEach(t=>joy.addEventListener(t,e=>{if(e.pointerId===joyId){joyId=null;jx=jy=0;joy.classList.remove('on');knob.style.transform='translate(-50%,-50%)'}}));

/* ---------- UI ---------- */
let toastT=0;function toast(s,ms){const t=$('toast');t.textContent=s;t.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>t.style.opacity=0,ms||2800)}

// gezi noktaları: kategori sekmeleri ve arama
const plist=$('plist'),GORDER=[];P.forEach(p=>{if(!GORDER.includes(p.g))GORDER.push(p.g)});
const PITEMS=[];let pTab='',pQ='';
GORDER.forEach(g=>{const h=document.createElement('li');h.className='grp';h.textContent=g;plist.appendChild(h);
  P.filter(p=>p.g===g).forEach(p=>{const li=document.createElement('li'),b=document.createElement('button');
    b.innerHTML=`<b>${p.atlas?`<i class="dot" style="background:${TCOL[p.t]}"></i>`:''}${p.name}</b><span>${p.atlas?(p.kind):p.elev+' m'}</span>`;b.onclick=()=>{goTo(p);if(innerWidth<640)togglePlaces(false)};li.appendChild(b);plist.appendChild(li);PITEMS.push({li,p,h})})});
const fold=t=>t.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f'’‘ʿʾ-]/g,'');
function filterPlaces(){const q=fold(pQ);const shown=new Set();
  for(const it of PITEMS){const ok=(!pTab||it.p.g===pTab)&&(!q||fold(it.p.name+' '+(it.p.kind||'')).includes(q));it.li.hidden=!ok;if(ok)shown.add(it.h)}
  for(const it of PITEMS)it.h.hidden=!shown.has(it.h)}
{const tabs=$('ptabs');if(tabs){[['','Tümü'],...GORDER.map(g=>[g,g])].forEach(([g,t])=>{const b=document.createElement('button');b.textContent=t;b.className=g?'':'on';
    b.onclick=()=>{pTab=g;tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));filterPlaces()};tabs.appendChild(b)})}
  const se=$('psearch');if(se)se.addEventListener('input',()=>{pQ=se.value;filterPlaces()})}
function togglePlaces(v){$('places').hidden=!v;$('placesBtn').hidden=v;$('placesBtn').setAttribute('aria-expanded',v)}
$('placesBtn').onclick=()=>togglePlaces(true);$('placesClose').onclick=()=>togglePlaces(false);

function fact(t){const s=document.createElement('span');s.className='fact';s.textContent=t;return s}
function openCard(p){
  current=p;$('cKind').textContent=p.kind;$('cTitle').textContent=p.name;
  const f=$('cFacts');f.innerHTML='';
  f.appendChild(fact('Rakım '+p.elev+' m'));
  if(p.id!=='kabe'&&p.id!=='mescid')f.appendChild(fact(CEN_TO+' '+fmtKm(Math.hypot(p.x,p.z))));
  if(p.id!=='kabe'){const dh=p.elev-Y0;f.appendChild(fact((dh>=0?'Kâbe\'den '+dh+' m yüksek':'Kâbe\'den '+(-dh)+' m alçak')))}
  if(p.etiket)f.appendChild(fact('Konum: '+((ATLAS.etiketAd||{})[p.etiket]||p.etiket)));
  const t=p.text;
  $('cBody').innerHTML='';t.forEach(s=>{const el=document.createElement('p');el.textContent=s;$('cBody').appendChild(el)});
  $('cSrc').textContent='Kaynak: '+p.src+' Rakım: Copernicus GLO-30 uydu ölçümü.';
  $('cGo').hidden=false;$('cGo').onclick=()=>goTo(p);$('card').hidden=false;
  cardD0=Math.hypot(p.x-player.x,p.z-player.z);   // kart, buradan 150 m uzaklaşınca kendiliğinden kapanır
}
let cardD0=0;
function closeCard(){$('card').hidden=true;current=null}
$('cClose').onclick=closeCard;
$('aboutBtn').onclick=()=>{
  current=null;$('cKind').textContent='Hakkında';$('cTitle').textContent='Arazi verisi ve ölçüler';$('cFacts').innerHTML='';$('cGo').hidden=true;
  $('cFacts').appendChild(fact('Bölge 36 × 25 km'));$('cFacts').appendChild(fact('Şehir çözünürlüğü 8 m'));$('cFacts').appendChild(fact('Bölge çözünürlüğü 30 m'));
  $('cBody').innerHTML='';[
   "Arazi, Avrupa Uzay Ajansı'nın Copernicus GLO-30 yükseklik modeline dayanır (TanDEM-X uydu ölçümü, 2011–2015). Dağlar, vadiler, Mina, Müzdelife ve Arafat gerçek konum ve yüksekliklerindedir. Yerler gerçek enlem ve boylamlarından metreye çevrilerek yerleştirildi.",
   "Uydu ölçümü binaları da zemin sanar. Vadi tabanlarında binalar, yamaçlarda bugünkü evler ve yol yarmaları ayıklandı. Dağlardaki dere yatakları ve sırtlar, suyun aşındırması taklit edilerek yeniden oyuldu; bu ayrıntılar temsilîdir, dağların yeri ve yüksekliği ölçümdür. Kâbe zemini bu veride "+Y0+" m çıkar; bazı kaynaklar 277 m verir. Vadi tabanı birkaç metre farklı olabilir.",
   "Uydu ölçümü sivri zirveleri olduğundan alçak gösterir. Hira (642 m), Sevr (759 m) ve Cebel-i Rahme (ovadan 70 m) bilinen yüksekliklerine getirildi. 20. yüzyılda tıraşlanan Ebû Kubeys, kaynaklardaki 420 metrelik hâline getirildi. Safâ ve Merve'nin eski tepe biçimleri yaklaşık olarak gösterildi.",
   "Kâbe'nin ölçüleri rivayetlerdeki zira değerlerinden (1 zira ≈ 50 cm) hesaplandı. Mekke'nin 600'lü yıllardaki evlerine dair bir plan ya da kazı bulgusu yoktur. Evler, kaynaklarda geçen sokak ve mahalle düzenine göre sokak kenarlarına dizilerek temsilî olarak yerleştirildi; sayıları ve tek tek yerleri gerçek değildir. Develerin, çadırların ve Harem sınır taşlarının yerleri de temsilîdir. Hira ve Sevr mağaralarının yerleri koordinatlardan alındı; kayaların biçimi temsilîdir. Arazi dokuları ambientCG'nin serbest kullanımlı (CC0) fotoğraf dokularıdır; diğer dokular ve rüzgâr sesi tarayıcıda üretilir.",
   "Hz. Peygamber ve sahâbe tasvir edilmemiş, putlar sahnede gösterilmemiştir."
  ].forEach(s=>{const el=document.createElement('p');el.textContent=s;$('cBody').appendChild(el)});
  $('cSrc').textContent='Kaynaklar: Copernicus GLO-30 (ESA/Airbus); Ezrakî, Ahbâru Mekke; İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi; Vikipedi (Jabal al-Nour, Mount Arafat, Safa and Marwa).';$('card').hidden=false;
};

function startFly(tx,tz,ty,tyaw,tpitch,dist){
  while(tyaw-yaw>Math.PI)tyaw-=Math.PI*2;while(tyaw-yaw<-Math.PI)tyaw+=Math.PI*2;
  const far=dist>2500;
  fly={from:{x:player.x,z:player.z,y:player.y,yaw,pitch},to:{x:tx,z:tz,y:ty,yaw:tyaw,pitch:tpitch},t:0,
       dur:far?clamp(2+dist/5000,2,6):clamp(0.8+dist/400,0.8,2.6),arc:far?clamp(dist*0.18,400,2500):dist>40?Math.min(160,dist*0.35):0};
}
function goTo(p){
  closeCard();walkTo=null;if(RITE.mode&&RITE.mode!=='vakfe')endRite();
  const [vx,vz]=freeSpot(p.view[0],p.view[1]);
  airAlt=airAltT=1.65;air=false;
  const ty=H(vx,vz)+1.65,tx=p.look[0],tz=p.look[1],tyy=H(tx,tz)+p.look[2];
  const dx=tx-vx,dz=tz-vz;const tyaw=Math.atan2(-dx,-dz),tp=clamp(Math.atan2(tyy-ty,Math.hypot(dx,dz)),-1.2,1);
  startFly(vx,vz,ty,tyaw,tp,Math.hypot(vx-player.x,vz-player.z));
}
function setAir(v){fly=null;airAltT=v?650:1.65}
$('airBtn').onclick=()=>setAir(!air);
/* ---------- speed: 1× to 16× ---------- */
let SPD=1;
$('spdBtn').onclick=()=>{SPD=SPD>=16?1:SPD*2;$('spdTxt').textContent='Hız: '+SPD+'×';$('spdBtn').setAttribute('aria-pressed',SPD>1);toast('Hareket hızı '+SPD+'×')};

/* ---------- your body: a pilgrim in ihram (js/insan.js), seen from behind (third person) ---------- */
const RITE={mode:null,cnt:0,acc:0,last:null,wrong:0,auto:false,next:1,pebbles:0,water:false,sayDone:false,cem:{akabe:0,vusta:0,ula:0},busy:false};
try{const s=JSON.parse(localStorage.getItem('mekke600-menasik')||'null');if(s)RITE.pebbles=s.p||0}catch(e){}
function saveRite(){try{localStorage.setItem('mekke600-menasik',JSON.stringify({p:RITE.pebbles}))}catch(e){}}
const INSAN=MEKKE_INSAN(THREE);
const AV={g:new THREE.Group(),body:null,woman:false,lx:0,lz:0,head:0,hairK:1,spd:0};
scene.add(AV.g);
let VIEW=0; // 0: man in ihram, 1: woman in ihram, 2: first person
let camDist=4.2;
const viewName=v=>v===2?'Ben: gözümden':'Ben: '+(v?'kadın':'erkek')+(MK||RITE.ihram?' (ihram)':'');
function buildAvatar(woman){
  if(AV.body)AV.g.remove(AV.body.g);
  AV.woman=woman;AV.body=INSAN.oyuncu(woman,!MK&&!RITE.ihram);AV.g.add(AV.body.g);   // Mekke dışında ihrama girene kadar günlük kıyafet
  if($('viewTxt')&&VIEW<2)$('viewTxt').textContent=viewName(VIEW);
  AV.body.setHair(AV.hairK);AV.body.setIztiba(!woman&&RITE.mode==='tawaf');
}
buildAvatar(false);
$('viewBtn').onclick=()=>{VIEW=(VIEW+1)%3;if(VIEW<2)buildAvatar(VIEW===1);$('viewTxt').textContent=viewName(VIEW)};
/* pebbles in flight, with a puff of dust where they land */
const pebbles=[],puffs=[];const pebG=new THREE.SphereGeometry(0.05,6,5),pebM=MAT({color:0x6f6a64});
const puffM=new THREE.MeshBasicMaterial({color:0xcbb796,transparent:true,opacity:0.5,depthWrite:false});
function throwPebble(target,onHit){AV.body.act('at',0.8);setTimeout(()=>{const m=new THREE.Mesh(pebG,pebM);const s=AV.g.position.clone();s.y+=1.95;m.position.copy(s);scene.add(m);
  const e=new THREE.Vector3(target.x+(Math.random()-0.5)*1.2,target.top-0.6,target.z+(Math.random()-0.5)*1.2);pebbles.push({m,s,e,t:0,onHit})},330)}
function animAvatar(dt,moved){
  const sp=moved/Math.max(dt,1e-3);AV.spd+=(Math.min(sp,6)-AV.spd)*Math.min(1,dt*8);
  const gy=H(player.x,player.z);if(AV.py==null)AV.py=gy;const inc=moved>0.003?clamp((gy-AV.py)/moved,-1,1):0;AV.py=gy;AV.inc=(AV.inc||0)+(inc-(AV.inc||0))*Math.min(1,dt*4);
  AV.body.anim(dt,AV.spd,AV.inc);
}

/* ---------- rites where they happen: go to a place and do what is done there (no fixed order) ---------- */
const TELBIYE="Lebbeyk Allâhümme lebbeyk. Lebbeyke lâ şerîke leke lebbeyk. İnne'l-hamde ve'n-ni'mete leke ve'l-mülk. Lâ şerîke lek.";
const HACER_A=Math.atan2(-0.6,7.6);           // Hacerü'l-Esved köşesinin Kâbe merkezinden açısı
const MINA=[6952,1017],MUZD=[11440,4301],ARAFAT=[16340,7495];
function setTimeOfDay(i){HOUR=null;timeIdx=i;applyTime()}
function fadeMsg(text,ms,mid,end){const f=$('fade');$('fadeT').textContent=text;f.hidden=false;RITE.busy=true;
  requestAnimationFrame(()=>f.classList.add('on'));
  setTimeout(()=>{mid&&mid()},Math.min(1200,ms/2));
  setTimeout(()=>{f.classList.remove('on');setTimeout(()=>{f.hidden=true;RITE.busy=false;end&&end()},900)},ms)}
function nearestCem(){let b=null,bd=1e9;for(const c of CEM){const d=Math.hypot(c.x-player.x,c.z-player.z);if(d<bd){bd=d;b=c}}return{c:b,d:bd}}
function faceTo(x,z){yaw=Math.atan2(-(x-player.x),-(z-player.z))}
function sayT(){const ax=MERVE[0]-SAFA[0],az=MERVE[1]-SAFA[1],L2=ax*ax+az*az;return((player.x-SAFA[0])*ax+(player.z-SAFA[1])*az)/L2}
const HERVELE=[0.4,0.6];                      // vadinin en alçak kesimi: Hz. Hâcer'in koştuğu yer (yaklaşık)

/* tavaf */
function startTawaf(){
  const rr=clamp(Math.hypot(player.x,player.z),16,20),tx=Math.cos(HACER_A)*rr,tz=-Math.sin(HACER_A)*rr;
  Object.assign(RITE,{mode:'tawaf',cnt:0,acc:0,last:null,wrong:0,auto:false});walkTo=null;
  if(Math.hypot(tx-player.x,tz-player.z)>2)startFly(tx,tz,H(tx,tz)+1.65,HACER_A,0,Math.hypot(tx-player.x,tz-player.z));else{player.x=tx;player.z=tz;yaw=HACER_A}
  AV.body.setIztiba(!AV.woman);showRite();
  toast("Tavaf, Hacerü'l-Esved hizasından başlar. Kâbe solunuzda kalacak biçimde yürüyün; her tur bir şavttır.",5200)}
function tawafTick(dt){
  const r=Math.hypot(player.x,player.z);
  // otomatik yürüyüşte beden yürür; bakış sizdedir: kamera turla birlikte döner, sürükleyerek etrafa bakılır
  if(RITE.auto&&!fly){let phi=Math.atan2(-player.z,player.x);const rr=clamp(r,16,21),dp=1.3*SPD/rr*dt;phi+=dp;player.x=Math.cos(phi)*rr;player.z=-Math.sin(phi)*rr;yaw+=dp;AV.moveYaw=phi}
  if(r>45&&!fly){endRite("Kâbe'den uzaklaştınız; tavaf bırakıldı.");return}
  const phi=Math.atan2(-player.z,player.x);
  if(RITE.last!=null&&!fly){let d=phi-RITE.last;d=Math.atan2(Math.sin(d),Math.cos(d));RITE.acc+=d;
    if(d<-1e-4)RITE.wrong+=-d;else if(RITE.wrong>0)RITE.wrong=Math.max(0,RITE.wrong-d*0.5);
    if(RITE.wrong>0.5){toast('Tavaf, Kâbe sol tarafta kalacak biçimde, saat yönünün tersine yapılır.',3500);RITE.wrong=-2}}
  RITE.last=fly?null:phi;
  const laps=Math.max(0,Math.floor((RITE.acc+1e-3)/(Math.PI*2)));
  if(laps>RITE.cnt){RITE.cnt=laps;showRite();if(laps<7)toast(laps+'. şavt tamam',1400)}
  if(RITE.cnt>=7)endRite("Tavaf tamamlandı. Makâm-ı İbrâhim'in arkasında iki rekât namaz kılınır, ardından Zemzem içilir.",true)}
/* sa'y */
function startSay(){
  const tx=SAFA[0]+(MERVE[0]-SAFA[0])*0.03,tz=SAFA[1]+(MERVE[1]-SAFA[1])*0.03;
  Object.assign(RITE,{mode:'say',cnt:0,next:1,auto:false});walkTo=null;
  startFly(tx,tz,H(tx,tz)+1.65,Math.atan2(-(MERVE[0]-SAFA[0]),-(MERVE[1]-SAFA[1])),0,Math.hypot(tx-player.x,tz-player.z));showRite();
  toast("Sa'y Safâ'dan başlar, Merve'de biter: iki tepe arasında yedi kez. Safâ'dan Merve'ye her gidiş ya da dönüş bir şavttır.",5200)}
function sayTick(dt){
  const ends=[SAFA,MERVE],t=ends[RITE.next],inH=(()=>{const k=sayT();return k>HERVELE[0]&&k<HERVELE[1]})();
  if(RITE.auto&&!fly){const dx=t[0]-player.x,dz=t[1]-player.z,d=Math.hypot(dx,dz);if(d>1){const st=Math.min(d,(inH&&!AV.woman?2.6:1.35)*SPD*dt);player.x+=dx/d*st;player.z+=dz/d*st;AV.moveYaw=Math.atan2(-dx,-dz)}}
  if(inH!==RITE.inH){RITE.inH=inH;showRite()}
  const ax=MERVE[0]-SAFA[0],az=MERVE[1]-SAFA[1],k=clamp(sayT(),0,1),off=Math.hypot(player.x-(SAFA[0]+ax*k),player.z-(SAFA[1]+az*k));
  if(off>35&&!fly){endRite("Mes'â'dan ayrıldınız; sa'y bırakıldı.");return}
  if(Math.hypot(t[0]-player.x,t[1]-player.z)<14){RITE.cnt++;RITE.next=1-RITE.next;showRite();
    if(RITE.cnt>=7){RITE.sayDone=true;endRite("Sa'y tamamlandı. Umrede saçlar kısaltılarak ihramdan çıkılır.",true)}
    else toast(RITE.cnt+". şavt · "+(RITE.next?"Merve'ye":"Safâ'ya")+' doğru',1600)}}
/* Arafat vakfesi: öğleden güneş batana kadar; zaman hızlı akar */
function startVakfe(){
  Object.assign(RITE,{mode:'vakfe'});walkTo=null;AV.body.act('dua',999);
  HOUR=Math.max(12.3,timeIdx===1||timeIdx===2?TIMES[timeIdx].h:12.3);if(HOUR>18)HOUR=12.3;RITE.vt=0;timeIdx=1;applyTime();showRite();
  toast("Vakfe: öğleden güneş batana kadar Arafat'ta durulur, dua edilir. Zaman hızlı akıyor.",5200)}
function vakfeTick(dt){
  HOUR+=dt*SPD*(5.9/40);RITE.vt+=dt;if(RITE.vt>0.4){RITE.vt=0;applyTime();showRite()}
  if(HOUR>=18.15){applyTime();endRite("Güneş battı. Hacılar karanlıkta Müzdelife'ye iner.",true)}}
/* mağaralar */
function approachCave(c){walkTo=null;const [x,z]=c.mouth;startFly(x,z,H(x,z)+1.65,c.inYaw,0.05,Math.hypot(x-player.x,z-player.z));toast(c.id==='hira'?'Hira Mağarası. İçi bir kişinin ayakta durabileceği kadar dardır.':'Sevr Mağarası. Girişi dar ve alçaktır.',4000)}
function enterCave_unused(c){Object.assign(RITE,{mode:'cave',cave:c});walkTo=null;const [x,z]=c.inside;
  startFly(x,z,c.floor+1.62,c.outYaw,-0.04,Math.hypot(x-player.x,z-player.z));showRite()}
function exitCave(){const c=RITE.cave;RITE.mode=null;const [x,z]=c.mouth;startFly(x,z,H(x,z)+1.65,c.outYaw,0,8);showRite()}
function endRite(msg,done){
  const m=RITE.mode;if(m==='cave'){exitCave();return}
  RITE.mode=null;RITE.auto=false;AV.body.setIztiba(false);if(m==='vakfe'){AV.body.stop();if(!done){HOUR=null;applyTime()}}
  showRite();if(msg)toast(msg,done?6000:3500)}
/* tek seferlik ibadetler */
function drawZemzem(){RITE.busy=true;faceTo(ZEM[0],ZEM[1]);AV.body.act('cek',2.6);BUCKET.t=0;
  setTimeout(()=>{AV.body.stop();RITE.water=true;RITE.busy=false;toast('Kova doldu. Zemzem içebilirsiniz.',2500)},2700)}
function drinkZemzem(){AV.body.act('ic',1.8);RITE.water=false;setTimeout(()=>toast('Zemzem içildi.',2200),1600)}
function cutHair(){fadeMsg(AV.woman?"Kadınlar saçlarının ucundan bir parmak boğumu kadar keser. Umre tamamlanır, ihramdan çıkılır.":"Saçlar kısaltılır ya da tıraş edilir. Umre tamamlanır, ihramdan çıkılır.",4200,()=>{if(!AV.woman){AV.hairK=0.97;AV.body.setHair(0.97)}})}
function minaNight(){fadeMsg("Mina'da gece geçiriliyor. Hacılar 8 Zilhicce'de öğleden sonraki sabaha kadar burada kalır.",4800,()=>setTimeOfDay(0))}
function muzdNight(){setTimeOfDay(3);AV.body.act('uzan',999);RITE.busy=true;toast("Müzdelife'de gece açık havada, toprağın üstünde geçirilir.",3200);
  setTimeout(()=>fadeMsg("Gece Müzdelife'de geçiyor. Sabah namazından sonra Meş'ar-i Harâm'da kısa bir vakfe yapılır, güneş doğmadan Mina'ya hareket edilir.",5200,()=>{setTimeOfDay(0);AV.body.stop()}),3000)}
function pickPebbles(){if(RITE.pebbles>=70){toast('Yeterince taş topladınız: 70.',2500);return}
  AV.body.act('topla',1.1);RITE.busy=true;
  const f=[-Math.sin(yaw),-Math.cos(yaw)],ms=[];for(let i=0;i<7;i++){const m=new THREE.Mesh(pebG,pebM),x=player.x+f[0]*0.7+(Math.random()-0.5)*0.5,z=player.z+f[1]*0.7+(Math.random()-0.5)*0.5;m.position.set(x,H(x,z)+0.04,z);scene.add(m);ms.push(m)}
  setTimeout(()=>{ms.forEach(m=>scene.remove(m));RITE.pebbles=Math.min(70,RITE.pebbles+7);saveRite();RITE.busy=false;toast('Bir avuç taş toplandı. Elinizde '+RITE.pebbles+' taş var (49 ya da 70 toplanır).',2600)},650)}
function throwAt(c){
  if(RITE.pebbles<=0){toast("Elinizde taş yok. Taşlar Müzdelife'de toplanır.",3000);return}
  faceTo(c.x,c.z);RITE.pebbles--;saveRite();
  throwPebble(c,()=>{RITE.cem[c.id]++;const n=RITE.cem[c.id];
    const pf=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),puffM.clone());pf.position.set(c.x,c.top-0.6,c.z);scene.add(pf);puffs.push({m:pf,t:0});
    toast('Allâhu ekber · '+c.name+': '+n+(n<=7?' / 7':''),1600);if(n===7)setTimeout(()=>toast('Bu cemreye yedi taş atıldı.',2600),1700)})}

/* mîkatta ya da Harem sınırında ihrama girme (puan yok) */
function ihramAct(A,MI){A(RITE.ihram?'Telbiye getir':(MI.umre?'Umre için ihrama gir':'İhrama gir'),()=>{if(!RITE.ihram){RITE.ihram=true;buildAvatar(AV.woman);
  fadeMsg(MI.umre?MI.ad+"'de umre için ihrama girildi: Harem'in dışında gusül, ihram örtüleri, iki rekât namaz ve niyet. Kâbe'ye telbiye getirerek gidilir; tavaf, sa'y ve saç kısaltmayla umre tamamlanır.":MI.ad+"'de ihrama girildi: gusül, ihram örtüleri, iki rekât namaz ve niyet. Artık ihram yasakları başladı; Mekke'ye telbiye getirerek gidilir.",6500)}
  else fadeMsg('Lebbeyk Allâhümme lebbeyk, lebbeyke lâ şerîke leke lebbeyk. İnne\'l-hamde ve\'n-ni\'mete leke ve\'l-mülk, lâ şerîke lek.',6500)})}
/* bulunduğun yerde yapılabilecekler */
function actionsHere(){
  const L=[];if(!started||air||fly||RITE.busy)return L;
  const x=player.x,z=player.z,r=Math.hypot(x,z),A=(t,f,k)=>L.push({t,f,k:k||t});
  if(RITE.mode==='tawaf'){
    let d=Math.atan2(-z,x)-HACER_A;d=Math.atan2(Math.sin(d),Math.cos(d));
    if(Math.abs(d)<0.2&&r<24)A("Hacerü'l-Esved'i selamla",()=>{faceTo(7.6,0.6);AV.body.act('selam',1.4)});
    A(RITE.auto?'Kendim yürüyeyim':'Otomatik yürü',()=>{RITE.auto=!RITE.auto;walkTo=null});A('Tavafı bırak',()=>endRite('Tavaf bırakıldı.'));return L}
  if(RITE.mode==='say'){A(RITE.auto?'Kendim yürüyeyim':'Otomatik yürü',()=>{RITE.auto=!RITE.auto;walkTo=null});A("Sa'yi bırak",()=>endRite("Sa'y bırakıldı."));return L}
  if(RITE.mode==='vakfe'){A('Vakfeyi bitir',()=>endRite('Vakfe bitirildi.'));return L}
  if(RITE.mode==='cave'){A('Mağaradan çık',exitCave);return L}
  if(!MK){   // mîkatta ihram, mescitlerde iki rekât (puan yok)
    const MI=AY.mikat;if(MI&&Math.hypot(x-MI.x,z-MI.z)<MI.r)ihramAct(A,MI);
  }
  if(MK&&Math.hypot(x+3928,z+5882)<150)ihramAct(A,{ad:"Ten'îm",umre:true});   // Ten'îm: Harem'in en yakın sınırı
  if(!MK){
    for(const [mx,mz,nm,W] of AY.mescitler||[])if(Math.abs(x-mx)<W&&Math.abs(z-mz)<W)A('İki rekât namaz kıl',()=>{faceTo(x+0.3,z+40);fadeMsg(nm+": mescide girince iki rekât namaz kılınır (tahiyyetü'l-mescid). Kıble güneyde, Mekke yönündedir.",4600)});
  }
  if(MK&&Math.hypot(x-MAKAM.x,z-MAKAM.z)<8)A('İki rekât namaz kıl',()=>{faceTo(0,0);fadeMsg("Makâm-ı İbrâhim'in arkasında, Kâbe'ye dönülerek iki rekât namaz kılınır.",4200)});
  if(MK&&Math.hypot(x-ZEM[0],z-ZEM[1])<6.5)A(RITE.water?'Zemzem iç':'Kuyudan su çek',RITE.water?drinkZemzem:drawZemzem);
  if(MK&&r>6.5&&r<42)A('Tavafa başla',startTawaf);   // yakındaki özel yerin (Zemzem, Makâm) düğmesi önde
  if(MK&&Math.hypot(x-SAFA[0],z-SAFA[1])<24)A("Sa'ye başla",startSay);
  if(MK&&Math.hypot(x-MERVE[0],z-MERVE[1])<24)A(AV.woman?'Saçının ucundan kes':'Saçını kısalt',cutHair);
  const nc=nearestCem();if(MK&&nc.d<28)A('Taş at · '+nc.c.name.replace(/ \(.*\)/,''),()=>throwAt(nc.c),'tas');
  else if(MK&&Math.hypot(x-MINA[0],z-MINA[1])<800)A("Mina'da geceyi geçir",minaNight);
  if(MK&&Math.hypot(x-MUZD[0],z-MUZD[1])<1300){A('Burada geceyi geçir',muzdNight);A('Taş topla ('+RITE.pebbles+')',pickPebbles,'topla')}
  if(MK&&Math.hypot(x-ARAFAT[0],z-ARAFAT[1])<1700)A('Vakfeye dur',startVakfe);
  for(const w of WELLS)if(Math.hypot(x-w.x,z-w.z)<4.2){A('Kuyudan su çek',()=>{faceTo(w.x,w.z);AV.body.act('cek',2.4);setTimeout(()=>{AV.body.act('ic',1.8);toast(w.k.ad+': kovayla su çekildi.',2600)},2400)},'kuyu');break}
  if(nearP&&nearP.atlas&&nearP.t!=='kuyu')A(nearP.t==='ev'?'Bu ev hakkında':'Bu yer hakkında',()=>openCard(nearP),'bilgi');
  for(const c of Object.values(CAVES)){const d=Math.hypot(x-c.mouth[0],z-c.mouth[1]);
    if(d<3)A(c.id==='hira'?'Kâbe yönüne bak':'Dışarı bak',()=>{yaw=c.outYaw;pitch=-0.05},'cave');else if(d<45)A('Mağaranın ağzına git',()=>approachCave(c),'cave')}
  return L}
let ACTS=[],actsKey='';
function renderActs(){
  ACTS=actionsHere();const key=ACTS.map(a=>a.t).join('|');if(key===actsKey)return;actsKey=key;
  const box=$('acts');box.innerHTML='';
  ACTS.forEach((a,i)=>{const b=document.createElement('button');b.className=i===0?'p':'';b.textContent=a.t;if(i===0&&!LOW){const k=document.createElement('kbd');k.textContent='E';b.appendChild(k)}
    b.onclick=()=>{a.f();actsKey='';renderActs()};box.appendChild(b)})}
/* üstteki ilerleme göstergesi */
function showRite(){
  const el=$('rite'),m=RITE.mode;if(!m){el.hidden=true;return}el.hidden=false;
  const seg=$('riteSeg');seg.innerHTML='';
  if(m==='tawaf'||m==='say'){for(let i=0;i<7;i++){const s=document.createElement('i');if(i<RITE.cnt)s.className='on';seg.appendChild(s)}}
  $('riteT').textContent=m==='tawaf'?'Tavaf':m==='say'?"Sa'y":m==='vakfe'?'Vakfe':(RITE.cave?RITE.cave.name:'');
  $('riteS').textContent=m==='tawaf'?(RITE.cnt+' / 7 şavt'):m==='say'?(RITE.cnt+' / 7 · '+(RITE.next?"Merve'ye":"Safâ'ya")+(RITE.inH&&!AV.woman?' · hervele: hafif koşu':'')):m==='vakfe'?('Saat '+hhmm(HOUR)+' · gün batımına kadar'):'';
}
function riteTick(dt){
  if(RITE.mode==='tawaf')tawafTick(dt);else if(RITE.mode==='say')sayTick(dt);else if(RITE.mode==='vakfe')vakfeTick(dt);
  if(BUCKET.t>=0){BUCKET.t+=dt/2.5;const k=Math.min(1,BUCKET.t),d=Math.sin(Math.PI*k)*2.6;BUCKET.rope.scale.y=0.55+d;BUCKET.bk.position.y=-0.7-d;if(k>=1)BUCKET.t=-1}
}
/* hac ve umre listesi: nerede ne yapılır */
const MENASIK=[
 ['Tavaf',"Kâbe Hacerü'l-Esved köşesinden başlanarak, Kâbe sol tarafta kalacak şekilde yedi kez dolaşılır. Erkekler bu tavafta ridâyı sağ koltuk altından geçirir (ıztıbâ).",'kabe'],
 ["Makâm-ı İbrâhim","Tavaftan sonra Makâm'ın arkasında iki rekât namaz kılınır.",'makam'],
 ['Zemzem',"Kuyudan su çekilir ve içilir.",'zemzem'],
 ["Sa'y","Safâ'dan başlanır, Merve'de bitirilir; iki tepe arasında yedi kez gidilir.",'safa'],
 ['Saç kısaltma',"Sa'yden sonra Merve'de saçlar kısaltılır ve umre tamamlanır.",'merve'],
 ['Mina',"8 Zilhicce'de çıkılır, gece burada geçirilir. Bayram günleri burada konaklanır.",'mina'],
 ['Arafat vakfesi',"9 Zilhicce'de öğleden güneş batana kadar Arafat'ta durulur, dua edilir. Haccın en önemli rüknüdür.",'rahme'],
 ['Müzdelife',"Arafat'tan sonra gece burada açık havada geçirilir; cemreler için taş toplanır.",'muzdelife'],
 ['Cemreler',"Bayramın ilk günü büyük cemreye, sonraki günler üçüne yedişer taş atılır.",'cemreler'],
 ['Hira Mağarası',"Nur Dağı'nda, ilk vahyin geldiği mağara.",'hiramagara'],
 ['Sevr Mağarası',"Hicrette saklanılan mağara.",'sevrmagara'],
 ['Medine yolu',"Kuzeye, Medine'ye giden kervan yolu.",'samyolu'],
];
function renderHajj(){const ul=$('hlist');ul.innerHTML='';
  for(const [t,d,id] of MENASIK){const p=P.find(q=>q.id===id);const li=document.createElement('li');
    li.innerHTML=`<div class="r"><b></b><button class="gbtn">Git</button></div><p></p>`;li.querySelector('b').textContent=t;li.querySelector('p').textContent=d;
    li.querySelector('button').onclick=()=>{if(p)goTo(p);$('hajj').hidden=true;$('hajjBtn').setAttribute('aria-pressed',false)};ul.appendChild(li)}
  $('hbag').textContent='Elinizdeki taş: '+RITE.pebbles+'. Taşlar Müzdelife\'de toplanır.'}
if(!MK){const ld=document.querySelector&&document.querySelector('#intro .lead');if(ld&&RG.giris)ld.textContent=RG.giris;const hb=$('hajjBtn');if(hb)hb.hidden=true;const dl=$('distL');if(dl)dl.textContent=CEN_TO;const sp=document.querySelector&&document.querySelector('#startPick .spHead p');if(sp)sp.textContent=BCFG.ad+"'ye yukarıdan bakıyorsun. Bir yer seç, oraya inelim."}
$('hajjBtn').onclick=()=>{const v=$('hajj').hidden;$('hajj').hidden=!v;$('hajjBtn').setAttribute('aria-pressed',v);if(v){togglePlaces(false);renderHajj()}};
$('hajjClose').onclick=()=>{$('hajj').hidden=true;$('hajjBtn').setAttribute('aria-pressed',false)};
// otomatik testler için iç durum (yalnızca tools/test çalışırken doldurulur)
/* ---------- Keşif oyunu (?mod=oyun): duraklar, ipucu, soru, puan ve unvan. Veri: icerik/oyun.js ----------
   Kutsal anlarda puan yok: ibadet sürerken oyun duraklar; Harem, menâsik yerleri ve mağaralar durak değildir. */
const MODE=window.__MEKKE_MOD__||new URLSearchParams(location.search).get('mod');
const GAME=(()=>{const D=globalThis.MEKKE_OYUN;if(MODE!=='oyun'||!D||!MK)return null;   // keşif oyunu şimdilik Mekke'de
  document.body.classList.add('oyun');
  const st={i:0,puan:0,ipucu:-1,deneme:0,bitti:false};
  try{const s=JSON.parse(localStorage.getItem('mekke600-oyun')||'null');if(s&&s.i<=D.duraklar.length)Object.assign(st,s)}catch(e){}
  const save=()=>{try{localStorage.setItem('mekke600-oyun',JSON.stringify(st))}catch(e){}};
  const yer=d=>d&&P.find(p=>p.id===d.yer),durak=()=>D.duraklar[st.i],hedef=()=>yer(durak());
  const el=document.createElement('section');el.id='game';el.className='glass';
  el.innerHTML=`<div class="gh"><b>${D.ad}</b><span id="gPuan"></span></div><div id="gBar"></div><p id="gIp"></p><p id="gYon"></p><div class="gb"><button id="gHint"></button><button id="gMap">Haritada göster</button></div>`;
  $('app').appendChild(el);
  const qm=document.createElement('div');qm.id='gq';qm.hidden=true;qm.innerHTML=`<div class="box glass"><p class="gk" id="gqK"></p><h2 id="gqT"></h2><p id="gqS"></p><div id="gqC"></div><p id="gqN"></p><button class="pbtn" id="gqOk" hidden>Devam</button></div>`;$('app').appendChild(qm);
  const bm=new THREE.Mesh(new THREE.CylinderGeometry(0.7,0.7,80,12,1,true),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0.3,depthWrite:false,side:THREE.DoubleSide,fog:false}));scene.add(bm);
  const unvan=p=>{let u=D.unvan[0][1];for(const [m,t] of D.unvan)if(p>=m)u=t;return u};
  function ui(){$('gPuan').textContent=st.puan+' puan';const bar=$('gBar');bar.innerHTML='';D.duraklar.forEach((d,i)=>{const s=document.createElement('i');if(i<st.i)s.className='on';if(i===st.i)s.className='cur';bar.appendChild(s)});
    if(st.bitti||st.i>=D.duraklar.length){$('gIp').textContent='Bütün durakları buldun! Unvanın: '+unvan(st.puan)+'.';$('gYon').textContent='';$('gHint').textContent='Yeniden başla';$('gMap').hidden=true;bm.visible=false;return}
    const d=durak(),p=yer(d);$('gIp').textContent=(st.i+1)+'. durak: '+d.ipucu;$('gMap').hidden=false;
    $('gHint').textContent=st.ipucu===st.i?('Hedef: '+(p?p.name:'?')):('İpucu al (−'+D.puan.ipucu+')');
    if(p){bm.visible=true;bm.position.set(p.x,H(p.x,p.z)+40,p.z)}}
  $('gHint').onclick=()=>{if(st.bitti||st.i>=D.duraklar.length){Object.assign(st,{i:0,puan:0,ipucu:-1,deneme:0,bitti:false});save();ui();return}
    if(st.ipucu!==st.i){st.ipucu=st.i;st.puan=Math.max(0,st.puan-D.puan.ipucu);save();ui()}};
  $('gMap').onclick=()=>{const p=hedef();if(!p)return;openBig();bigM.cx=p.x;bigM.cz=p.z;bigM.mpp=Math.max(2,Math.hypot(p.x-player.x,p.z-player.z)/300);drawMap(bigM)};
  function ask(p,d){const q=d.soru;st.deneme=0;$('gqK').textContent='+'+D.puan.varis+' puan · Buldun!';$('gqT').textContent=p.name;$('gqS').textContent=q.s;$('gqN').textContent='';$('gqOk').hidden=true;
    const C=$('gqC');C.innerHTML='';q.c.forEach((t,k)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{if(!$('gqOk').hidden)return;st.deneme++;
      if(k===q.d){const kaz=st.deneme===1?D.puan.dogru:st.deneme===2?D.puan.ikinci:0;st.puan+=kaz;b.className='ok';$('gqN').textContent=(kaz?'Doğru! +'+kaz+' puan. ':'Doğru. ')+(d.not||'');$('gqOk').hidden=false}
      else{b.className='no';b.disabled=true;$('gqN').textContent='Bir daha dene.'}};C.appendChild(b)});
    qm.hidden=false}
  $('gqOk').onclick=()=>{qm.hidden=true;st.i++;if(st.i>=D.duraklar.length){st.bitti=true;fadeMsg('Tebrikler! '+D.duraklar.length+' durağın hepsini buldun. Toplam '+st.puan+' puan · Unvanın: '+unvan(st.puan),5200)}save();ui()};
  let fr=0;
  function tick(){if(!started||st.bitti||st.i>=D.duraklar.length||!qm.hidden)return;
    bm.material.opacity=0.22+0.12*Math.sin(performance.now()/500);
    if(RITE.mode||fly)return;   // ibadet sırasında oyun durur
    const p=hedef();if(!p){st.i++;save();ui();return}const dist=Math.hypot(p.x-player.x,p.z-player.z);
    if(++fr%20===0){const a=Math.atan2(p.x-player.x,-(p.z-player.z)),yon=['kuzey','kuzeydoğu','doğu','güneydoğu','güney','güneybatı','batı','kuzeybatı'][((Math.round(a/(Math.PI/4))%8)+8)%8];
      $('gYon').textContent=st.ipucu===st.i?(yon+'de, '+fmtKm(dist)):(dist<150?'Çok yaklaştın!':dist<600?'Yakındasın.':'')}
    if(!air&&dist<(p.summit?30:p.t==='panayir'?60:p.id==='at-ukaz'?25:15)){st.puan+=D.puan.varis;save();ui();ask(p,durak())}}
  ui();
  if(document.querySelector){const intro=document.querySelector('#intro .lead');if(intro)intro.textContent=D.giris;const h=document.querySelector('#intro h1');if(h)h.innerHTML='Mekke <span>·</span> Keşif Oyunu'}
  return{tick,hedef:()=>(st.bitti||st.i>=D.duraklar.length)?null:hedef(),st,ask,ui,qm,ok:()=>$('gqOk').onclick()};
})();
/* ---------- ortak giriş (?oda=1234): aynı odadakiler birbirini görür. İsim yok; herkes bir renk ve numarayla görünür ---------- */
const ROOM=(()=>{const kod=(new URLSearchParams(location.search).get('oda')||'').replace(/\D/g,'');if(kod.length!==4||typeof WebSocket==='undefined')return null;
  const pill=document.createElement('div');pill.id='roomPill';pill.textContent='Oda '+kod+' · bağlanıyor…';$('app').appendChild(pill);
  const others=new Map(),MAX=40,dm=new THREE.Object3D(),col=new THREE.Color();
  const mkM=(t)=>{const g=INSAN_K[t];const B=new THREE.InstancedMesh(g.giysi,MAT({color:0xffffff}),MAX),Hd=new THREE.InstancedMesh(g.ten,MAT({color:0xb08060}),MAX);for(const m of [B,Hd]){m.count=0;m.frustumCulled=false;m.castShadow=true;scene.add(m)}return{B,Hd}};
  const M={ihram:mkM('ihram'),kadin:mkM('kadin')};
  const tag=new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.22,0),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),MAX);tag.count=0;tag.frustumCulled=false;scene.add(tag);
  let ws=null,me=null,sendT=0,retry=0,closed=false;
  function connect(){try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/oda/'+kod)}catch(e){pill.textContent='Oda '+kod+' · bağlanılamadı';return}
    ws.onopen=()=>{retry=0};
    ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch(_){return}
      if(d.t==='hos'){me=d;pill.style.setProperty('--c',d.renk);upd();toast('Oda '+kod+': sen '+d.no+' numaralı katılımcısın. Kodu arkadaşlarına söyle.',4500)}
      else if(d.t==='p'){let o=others.get(d.no);if(!o){o={x:d.x,z:d.z,r:d.r,ph:0};others.set(d.no,o);upd()}Object.assign(o,{tx:d.x,tz:d.z,tr:d.r,k:d.k,w:d.w,b:d.b||'mekke',renk:d.renk,seen:performance.now()})}
      else if(d.t==='git'){others.delete(d.no);upd()}};
    ws.onclose=()=>{if(closed)return;pill.textContent='Oda '+kod+' · bağlantı koptu, yeniden deneniyor';if(retry++<6)setTimeout(connect,2000*retry);else pill.textContent='Oda '+kod+' · şu an kullanılamıyor'};
    ws.onerror=()=>{}}
  function upd(){const here=[...others.values()].filter(o=>(o.b||'mekke')===(MK?'mekke':BOLGE)).length;pill.textContent='Oda '+kod+(me?' · sen '+me.no:'')+' · '+(others.size+1)+' kişi'+(here<others.size?' ('+(here+1)+' '+BCFG.ad+"'de)":'')}
  function tick(dt){
    if(ws&&ws.readyState===1&&(sendT-=dt)<=0){sendT=0.2;ws.send(JSON.stringify({x:player.x,z:player.z,r:yaw+Math.PI,k:AV.woman?1:0,w:Math.min(1,AV.spd/1.4),b:MK?'mekke':BOLGE}))}
    const now=performance.now();let ni=0,nk=0,nt=0;
    for(const [no,o] of others){if(now-o.seen>15000){others.delete(no);upd();continue}
      if(o.b!==(MK?'mekke':BOLGE))continue;   // başka bölgedeki katılımcı bu dünyada çizilmez
      const f=Math.min(1,dt*6);o.x+=(o.tx-o.x)*f;o.z+=(o.tz-o.z)*f;let dr=o.tr-o.r;dr=Math.atan2(Math.sin(dr),Math.cos(dr));o.r+=dr*f;o.ph+=dt*6*(o.w||0);
      const t=o.k?M.kadin:M.ihram,i=o.k?nk++:ni++,y=H(o.x,o.z)+Math.abs(Math.sin(o.ph))*0.04*(o.w||0);
      dm.position.set(o.x,y,o.z);dm.rotation.set(0,o.r,0);dm.scale.setScalar(1);dm.updateMatrix();t.B.setMatrixAt(i,dm.matrix);t.Hd.setMatrixAt(i,dm.matrix);t.B.setColorAt(i,col.set(o.k?0x2f3b55:0xf3f0e8));
      dm.position.y=y+2.15+Math.sin(now/400+no)*0.05;dm.rotation.set(0,now/700,0);dm.updateMatrix();tag.setMatrixAt(nt,dm.matrix);tag.setColorAt(nt++,col.set(o.renk||'#ffffff'))}
    M.ihram.B.count=M.ihram.Hd.count=ni;M.kadin.B.count=M.kadin.Hd.count=nk;tag.count=nt;
    for(const m of [M.ihram.B,M.ihram.Hd,M.kadin.B,M.kadin.Hd,tag]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
  connect();addEventListener('pagehide',()=>{closed=true;try{ws.close()}catch(e){}});
  return{tick,others,kod};
})();
if(window.__MEKKE_TEST__)window.__MEKKE_TEST__={GAME:()=>GAME,HERDS,TRAILS,slope,WELLS,FAIRS,P,RITE,obsAt:(x,z,r)=>{const L=[];nearObs(x,z,o=>{if(pushOut(o,x,z,r))L.push(o);return false});return L},actionsHere,renderActs,showRite,riteTick,player,CEM,CAVES,MAKAM,SAFA,MERVE,ZEM,
  setPlayer:(x,z)=>{closeStartPick();fly=null;walkTo=null;player.x=x;player.z=z;airAlt=airAltT=1.65;air=false},flyDone:()=>{fly=null},
  walkTest:(tx,tz)=>{const pts=navPath(player.x,player.z,tx,tz);walkTo={pts:pts||[[tx,tz]],i:0,run:true,stuck:0};return !!pts},walking:()=>!!walkTo,hitsAt,houses,freeSpot,lanes,boxHit,
  // fixed camera for before/after screenshots: position, height above ground, heading, tilt, time of day
  openPick:()=>openStartPick(),vgeo,laneDist,HZ:()=>HZ,
  setView:(x,z,alt,yw,pt,ti)=>{closeStartPick();fly=null;walkTo=null;player.x=x;player.z=z;airAlt=airAltT=alt;air=alt>25;yaw=yw;pitch=pt;player.y=H(x,z)+alt;if(ti!=null){HOUR=null;timeIdx=ti;applyTime()}},
  act:(n,d)=>AV.body.act(n,d),setVIEW:v=>{VIEW=v;if(v<2)buildAvatar(v===1)},setCam:d=>{camDist=d},iztiba:o=>AV.body.setIztiba(o),mapCard:id=>showMapCard(P.find(p=>p.id===id)),layer:(k,v)=>setLayer(k,v),where:()=>whereAmI(),mapOpen:(x,z,mpp)=>{openBig();bigM.cx=x;bigM.cz=z;bigM.mpp=mpp;bigM.follow=false;drawMap(bigM);setTimeout(()=>{sizeBig();drawMap(bigM)},800)}};

const hintSeen={};function showHint(){const k=air?'a':'g';if(hintSeen[k])return;hintSeen[k]=1;toast(air?'Havadasınız · Sürükle: haritayı kaydır · Sağ tık ya da iki parmak: döndür · Tekerlek ya da +: alçal · Dokun: oraya yaklaş':'Dokun: oraya yürü · Sürükle: etrafa bak · Tekerlek ya da −: yüksel',5000)}
$('timeBtn').onclick=()=>{if(RITE.mode==='vakfe')endRite();HOUR=null;timeIdx=(timeIdx+1)%TIMES.length;applyTime()};
$('qBtn').onclick=()=>{quality=quality?0:1;$('qBtn').setAttribute('aria-pressed',!!quality);$('qTxt').textContent='Kalite: '+(quality?'Yüksek':'Normal');applyQuality();toast(quality?'Yüksek kalite: gölgeler açık':'Normal kalite: akıllı tahtalar ve zayıf bilgisayarlar için')};
$('fsBtn').onclick=()=>{try{const d=document;if(d.fullscreenElement){d.exitFullscreen&&d.exitFullscreen()}else{const r=d.documentElement.requestFullscreen&&d.documentElement.requestFullscreen();if(r&&r.catch)r.catch(()=>toast('Tam ekran bu görünümde açılamıyor'))}}catch(e){toast('Tam ekran bu görünümde açılamıyor')}};
$('hereInfo').onclick=()=>{if(nearP)openCard(nearP)};
let showLabels=true;$('infoBtn').onclick=()=>{showLabels=!showLabels;document.body.classList.toggle('nolabels',!showLabels);$('infoBtn').setAttribute('aria-pressed',showLabels);$('infoTxt').textContent='Yer adları: '+(showLabels?'Açık':'Kapalı')};
$('sndBtn').onclick=toggleSound;
/* phone menu: all tool buttons live in one sheet */
$('menuBtn').onclick=()=>{const o=!$('tools').classList.contains('open');$('tools').classList.toggle('open',o);$('menuBtn').setAttribute('aria-expanded',o)};
$('tools').addEventListener('click',e=>{const b=e.target.closest('.tbtn');if(b&&['hajjBtn','qrBtn','fsBtn'].includes(b.id)){$('tools').classList.remove('open');$('menuBtn').setAttribute('aria-expanded',false)}});
canvas.addEventListener('pointerdown',()=>{$('tools').classList.remove('open');$('menuBtn').setAttribute('aria-expanded',false)});
/* open on a phone: QR code for the page address */
function makeQR(url){const box=$('qrcode');box.innerHTML='';
  if(!/^https?:\/\//.test(url)){box.innerHTML='<div class="ph">Karekod için sayfanın herkese açık bağlantısını aşağıya yapıştırın.</div>';return}
  if(window.QRCode){try{new QRCode(box,{text:url,width:232,height:232,correctLevel:QRCode.CorrectLevel.M});return}catch(e){}}
  box.innerHTML='<div class="ph">Karekod oluşturulamadı. Bağlantıyı telefona elle gönderin:<br><br>'+url.replace(/[<>&"]/g,'')+'</div>'}
$('qrBtn').onclick=()=>{$('qrm').hidden=false;
  const href=location.href,own=/^https?:/.test(location.protocol)&&!/claudeusercontent|claude\.ai|about:|blob:/.test(href);
  $('qrNote').textContent=own?'Bu karekod şu anki adresi açar.':location.protocol==='file:'?'Sayfa şu an bilgisayarınızdaki bir dosyadan açık; telefon bu dosyaya ulaşamaz. Dosyayı bir web sitesine yükleyip o adresi aşağıya yapıştırın.':'Bu sayfa Claude içinde açık. Önce sayfanın "Paylaş" menüsünden herkese açık bağlantı oluşturun, sonra o bağlantıyı aşağıya yapıştırın.';
  let saved='';try{saved=localStorage.getItem('mekke600-url')||''}catch(e){}
  $('qrUrl').value=own?href:saved;makeQR($('qrUrl').value)};
$('qrMake').onclick=()=>{const u=$('qrUrl').value.trim();try{localStorage.setItem('mekke600-url',u)}catch(e){}makeQR(u)};
$('qrClose').onclick=()=>{$('qrm').hidden=true};$('qrm').addEventListener('pointerdown',e=>{if(e.target.id==='qrm')$('qrm').hidden=true});

/* ---------- haritalar: kuzey hep yukarıda; zemin bir kez yüksek çözünürlükte çizilir, gezerken yalnız kaydırılır ----------
   mini harita: yuvarlak, oyuncuyu izler, ölçeği yürürken/uçarken kendiliğinden değişir; dokununca büyük harita açılır.
   büyük harita: kaydır, yakınlaş, bir yere dokun → kart (Oraya git / Bilgi), katmanlar, arama. */
const MAPB={};
function shadeBase(x0,z0,w,px,hz){
  hz=hz||w;const pz=Math.round(px*hz/w);const c=document.createElement('canvas');c.width=px;c.height=pz;const g=c.getContext('2d'),img=g.createImageData(px,pz),d=w/px,N=px+2,NZ=pz+2;
  const h=new Float32Array(N*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<N;i++)h[j*N+i]=E(x0+(i-1)*d,z0+(j-1)*d);
  const ex=Math.max(1,6/d);   // dikliği abart (küçük ölçekte de okunsun)
  for(let j=0;j<pz;j++)for(let i=0;i<px;i++){const k=(j+1)*N+i+1,e=h[k],dx=(h[k+1]-h[k-1])/(2*d),dz=(h[k+N]-h[k-N])/(2*d);
    const nx=-dx*ex*0.6,nz=-dz*ex*0.6,nl=Math.hypot(nx,1,nz),sh=clamp((nx*-0.55+1*0.62+nz*-0.55)/nl,0,1);   // ışık kuzeybatıdan
    const wx=x0+i*d,wz=z0+j*d,r=rockW(wx,wz),hi=sstep(330,700,e);
    let R=226-r*92-hi*30,G=208-r*96-hi*34,B=170-r*84-hi*30;const f=0.55+sh*0.62,o=(j*px+i)*4;
    img.data[o]=clamp(R*f,0,255);img.data[o+1]=clamp(G*f,0,255);img.data[o+2]=clamp(B*f,0,255);img.data[o+3]=255}
  g.putImageData(img,0,0);return{x0,z0,w,hz,px,pz,c,g,k:px/w}}
function drawVec(b,detail){const g=b.g,k=b.k,X=x=>(x-b.x0)*k,Z=z=>(z-b.z0)*k,lw=(m,min)=>Math.max(min,m*k);
  const line=(pts,w,col,dash)=>{g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.stroke();g.setLineDash([])};
  g.lineCap='round';g.lineJoin='round';
  // sel yatağı
  if(window.__wadi)line(window.__wadi,lw(18,2),'rgba(240,226,196,.75)');
  // kervan yolları ve hac yolu: koyu kenar + açık iç
  for(const kk in RC){const w=kk==='hac'?10:6;line(RC[kk].pts,lw(w,detail?2.2:1.6)+1.6,'rgba(70,52,36,.55)');line(RC[kk].pts,lw(w,detail?2.2:1.6),kk==='hac'?'#e0a058':kk==='hicret'?'#c9a0c9':'#efe2c6')}
  // patikalar
  for(const t of TRAILS)line(t.pts,lw(1.7,1.4),'#6a4a30',[lw(4,3),lw(3,2)]);
  if(!detail)return;
  // sokaklar
  for(const L of lanes)if(L.ara)line(L.pts,lw(L.w,0.8),'rgba(244,232,206,.55)');
  for(const s of streets)line(s.pts,lw(s.w,1),'rgba(244,232,206,.7)');
  // avlu duvarları, evler, kulübeler
  g.strokeStyle='rgba(120,88,58,.85)';g.lineWidth=lw(0.5,0.7);g.beginPath();
  for(const w of walls){const c=Math.cos(w.ry),s=Math.sin(w.ry),ax=w.x-c*w.l/2,az=w.z+s*w.l/2,bx2=w.x+c*w.l/2,bz2=w.z-s*w.l/2;g.moveTo(X(ax),Z(az));g.lineTo(X(bx2),Z(bz2))}g.stroke();
  g.fillStyle='#93613c';for(const h of houses){g.save();g.translate(X(h.x),Z(h.z));g.rotate(-h.ry);g.fillRect(-h.w*k/2,-h.d*k/2,Math.max(1.5,h.w*k),Math.max(1.5,h.d*k));g.restore()}
  g.fillStyle='#a77a4e';for(const [x,z,r] of huts){g.beginPath();g.arc(X(x),Z(z),Math.max(1.2,r*k),0,7);g.fill()}
  // Kâbe ve çevresindeki açık alan
  if(MK){g.fillStyle='rgba(236,224,200,.9)';g.beginPath();g.arc(X(0),Z(0),33*k,0,7);g.fill();
  g.save();g.translate(X(0),Z(0));g.rotate(-KT);g.fillStyle='#17110d';g.fillRect(-KX/2*k,-KZ/2*k,KX*k,KZ*k);g.restore()}
  else{for(const [mx,mz,W,D] of [[0,0,50,50],[618,3085,26,26],[-3253,-1858,18,16]]){g.fillStyle='rgba(236,224,200,.95)';g.fillRect(X(mx-W/2),Z(mz-D/2),W*k,D*k);g.strokeStyle='#7a5a3a';g.lineWidth=Math.max(1,0.8*k);g.strokeRect(X(mx-W/2),Z(mz-D/2),W*k,D*k)}
    if(window.__hendek)line(window.__hendek,lw(5,1.5),'rgba(90,70,50,.8)',[lw(6,4),lw(4,3)])}
  g.fillStyle='#4f8a3f';for(const w of WELLS){g.beginPath();g.arc(X(w.x),Z(w.z),Math.max(1.5,1.3*k),0,7);g.fill()}}
function blit(ctx,b,vx0,vz0,vw,vh,W,Hh){const k=b.k,sx0=Math.max(0,(vx0-b.x0)*k),sz0=Math.max(0,(vz0-b.z0)*k),sx1=Math.min(b.px,(vx0+vw-b.x0)*k),sz1=Math.min(b.pz,(vz0+vh-b.z0)*k);
  if(sx1-sx0<0.5||sz1-sz0<0.5)return;const fx=W/vw,fz=Hh/vh,dx=(b.x0+sx0/k-vx0)*fx,dz=(b.z0+sz0/k-vz0)*fz;ctx.drawImage(b.c,sx0,sz0,sx1-sx0,sz1-sz0,dx,dz,(sx1-sx0)/k*fx,(sz1-sz0)/k*fz)}
// zemin: arazi betiğinde pişirilmiş kabartma görüntüleri (assets/harita); yüklenene kadar burada gölgelenmiş geçici zemin
const MAPIMG={};
if(typeof Image!=='undefined')for(const k of ['sehir','bolge']){const im=new Image();im.onload=()=>{MAPIMG[k]=im;MAPB.city=null;MAPB.reg=null};im.src=HKL+k+'.jpg'}
function imgBase(im,e,px){const pz=Math.round(px*e.h/e.w),c=document.createElement('canvas');c.width=px;c.height=pz;const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(im,0,0,px,pz);return{x0:e.x0,z0:e.z0,w:e.w,hz:e.h,px,pz,c,g,k:px/e.w}}
function mapBases(){if(!MAPB.city){const cp=LOW?1024:1600,rp=LOW?768:1280,HM=DEM.harita;
    MAPB.city=MAPIMG.sehir&&HM?imgBase(MAPIMG.sehir,HM.sehir,cp):shadeBase(-1600,-1600,3200,cp);drawVec(MAPB.city,true);
    MAPB.reg=MAPIMG.bolge&&HM?imgBase(MAPIMG.bolge,HM.bolge,rp):shadeBase(XMIN,ZMIN,XMAX-XMIN,rp,ZMAX-ZMIN);drawVec(MAPB.reg,false)}return MAPB}
// katmanlar (her biri ayrı açılır/kapanır; tarayıcıda hatırlanır)
const LAY={kab:true,yer:true,yol:true,pat:true};try{Object.assign(LAY,JSON.parse(localStorage.getItem('mekke600-katman')||'{}'))}catch(e){}
let atlasOn=LAY.yer;
const MAPS=[];
function mkMap(cv,opts){const m={cv,ctx:cv.getContext('2d'),cx:0,cz:0,mpp:opts.mpp,follow:opts.follow,big:opts.big,ptr:new Map(),g:null,userZ:1,t:0};MAPS.push(m);attachMap(m);return m}
function cssScale(m){const r=m.cv.getBoundingClientRect();return{r,s:m.cv.width/Math.max(1,r.width)}}
function m2w(m,px,py){const {r,s}=cssScale(m);return[m.cx+((px-r.left)*s-m.cv.width/2)*m.mpp,m.cz+((py-r.top)*s-m.cv.height/2)*m.mpp]}
function zoomMap(m,f,px,py){const before=px!=null?m2w(m,px,py):null;
  if(m.big){m.mpp=clamp(m.mpp/f,0.35,70);if(before){const a=m2w(m,px,py);m.cx+=before[0]-a[0];m.cz+=before[1]-a[1]}}else m.userZ=clamp(m.userZ/f,0.4,6);drawMap(m)}
function placeAt(m,px,py){const {r,s}=cssScale(m);let best=null,bd=24*s;
  for(const p of P){if(p.atlas&&!LAY.yer&&p.t!=='panayir')continue;const X=(p.x-m.cx)/m.mpp+m.cv.width/2,Z=(p.z-m.cz)/m.mpp+m.cv.height/2,d=Math.hypot(X-(px-r.left)*s,Z-(py-r.top)*s);if(d<bd){bd=d;best=p}}return best}
function travelTo(x,z){
  x=clamp(x,BX0,BX1);z=clamp(z,BZ0,BZ1);
  if(air){const back=airAlt*0.6,tx=clamp(x+Math.sin(yaw)*back,BX0,BX1),tz=clamp(z+Math.cos(yaw)*back,BZ0,BZ1);fly={from:{x:player.x,z:player.z,y:player.y,yaw,pitch},to:{x:tx,z:tz,y:H(tx,tz)+airAlt,yaw,pitch},t:0,dur:2,arc:0};return}
  const [nx,nz]=freeSpot(x,z);startFly(nx,nz,H(nx,nz)+1.65,yaw,0,Math.hypot(nx-player.x,nz-player.z));
}
function attachMap(m){
  const cv=m.cv;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);m.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false});if(m.ptr.size===2){const[a,b]=[...m.ptr.values()];m.g=Math.hypot(a.x-b.x,a.y-b.y)}});
  cv.addEventListener('pointermove',e=>{const p=m.ptr.get(e.pointerId);if(!p)return;const {s}=cssScale(m),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(Math.hypot(p.x-p.sx,p.y-p.sy)>7)p.moved=true;
    if(m.ptr.size===1&&p.moved&&m.big){m.cx-=dx*s*m.mpp;m.cz-=dy*s*m.mpp;m.follow=false;hideMapCard();drawMap(m)}
    else if(m.ptr.size===2){const[a,b]=[...m.ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(m.g)zoomMap(m,d/m.g,(a.x+b.x)/2,(a.y+b.y)/2);m.g=d}});
  const up=e=>{const p=m.ptr.get(e.pointerId);if(!p)return;m.ptr.delete(e.pointerId);m.g=null;
    if(e.type!=='pointerup'||p.moved||m.ptr.size)return;
    if(!m.big){openBig();return}
    const pl=placeAt(m,e.clientX,e.clientY);if(pl)showMapCard(pl);else{const [x,z]=m2w(m,e.clientX,e.clientY);showMapCard(null,x,z)}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();zoomMap(m,Math.pow(1.2,-clamp(e.deltaY/100,-3,3)),e.clientX,e.clientY)},{passive:false});
}
const mini=mkMap($('minimap'),{mpp:1.6,follow:true,big:false});
const bigM=mkMap($('bigcv'),{mpp:3,follow:false,big:true});
function updFollow(){mini.follow=true}
holdBtn('aUp',()=>zoomBy(0.85));holdBtn('aDown',()=>zoomBy(1.18));
holdBtn('bZin',()=>zoomMap(bigM,1.3));holdBtn('bZout',()=>zoomMap(bigM,1/1.3));
$('bMe').onclick=()=>{bigM.cx=player.x;bigM.cz=player.z;bigM.mpp=Math.min(bigM.mpp,3);hideMapCard();drawMap(bigM)};
// katman düğmeleri
function setLayer(k,v){LAY[k]=v;atlasOn=LAY.yer;try{localStorage.setItem('mekke600-katman',JSON.stringify(LAY))}catch(e){}
  const b=$('ly-'+k);if(b){b.classList.toggle('on',v);b.setAttribute('aria-pressed',v)}drawMini()}
{const box=$('mLayers');if(box&&box.appendChild)for(const [k,t] of [['kab','Kabileler'],['yer','Belgeli yerler'],['yol','Yollar'],['pat','Patikalar']]){const b=document.createElement('button');b.id='ly-'+k;b.textContent=t;b.onclick=()=>setLayer(k,!LAY[k]);box.appendChild(b);b.classList.toggle('on',LAY[k]);b.setAttribute('aria-pressed',LAY[k])}}
// harita kartı
function hideMapCard(){const c=$('mapCard');if(c)c.hidden=true}
function showMapCard(p,x,z){const c=$('mapCard');if(!c)return;
  const tx=p?p.x:x,tz=p?p.z:z,d=Math.hypot(tx-player.x,tz-player.z);
  $('mcK').textContent=p?(p.kind||''):'Seçilen nokta';$('mcT').textContent=p?(p.id==='kabe'?'Kâbe':p.name):'Rakım '+Math.round(E(tx,tz))+' m';
  const t=p?(p.text||[])[0]||'':'';$('mcS').textContent=(t.length>160?t.slice(0,157).replace(/\s\S*$/,'')+'…':t);
  $('mcD').textContent='Buradan '+fmtKm(d);$('mcInfo').hidden=!p;
  $('mcGo').onclick=()=>{closeBig();if(p)goTo(p);else travelTo(tx,tz)};$('mcInfo').onclick=()=>{closeBig();openCard(p)};c.hidden=false}
// arama
{const se=$('mSearch'),res=$('mResults');if(se&&se.addEventListener){const fold=t=>t.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ'’‘ʿʾ-]/g,'');
  se.addEventListener('input',()=>{const q=fold(se.value.trim());res.innerHTML='';if(q.length<2){res.hidden=true;return}
    const L=P.filter(p=>fold(p.name).includes(q)).slice(0,8);res.hidden=!L.length;
    for(const p of L){const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>{res.hidden=true;se.value='';bigM.cx=p.x;bigM.cz=p.z;bigM.mpp=Math.min(bigM.mpp,p.city?1.2:6);drawMap(bigM);showMapCard(p)};res.appendChild(b)}})}}
function sizeBig(){const r=bigM.cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);bigM.cv.width=Math.max(200,Math.round(r.width*dpr));bigM.cv.height=Math.max(200,Math.round(r.height*dpr))}
function openBig(){$('bigmap').hidden=false;hideMapCard();sizeBig();bigM.cx=player.x;bigM.cz=player.z;bigM.mpp=air?clamp(airAlt/80,1.5,40):1.4;drawMap(bigM)}
function closeBig(){$('bigmap').hidden=true;hideMapCard()}
$('bmClose').onclick=closeBig;$('bigmap').addEventListener('pointerdown',e=>{if(e.target.id==='bigmap')closeBig()});
addEventListener('resize',()=>{if(!$('bigmap').hidden){sizeBig();drawMap(bigM)}});
function niceStep(m){const s=[10,20,50,100,200,500,1000,2000,5000,10000];return s.find(v=>v/m>70)||10000}
function inPoly(x,z,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if(((zi>z)!==(zj>z))&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
function whereAmI(){const x=player.x,z=player.z,A=ATLAS||{};
  if(Math.hypot(x,z)<40)return MK?'Harem':((AY.merkez||{}).nerede||BCFG.ad);
  if(!MK){let b=null,bd=1e9;for(const p of P){const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;b=p}}if(b&&bd<(b.kind==='Lav düzlüğü'?2500:500))return b.name;return Math.hypot(x,z)<3000?BCFG.ad:BCFG.ad+' çevresi'}
  const k=(A.kabileler||[]).find(k=>inPoly(x,z,k.poly));
  let best=null,bd=1e9;for(const p of P){if(!(p.t==='vadi'||p.id==='mina'||p.id==='muzdelife'||p.id==='rahme'||p.id==='hacyolu'))continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p}}
  const v=best&&bd<(best.city?450:1800)?best.name.replace(/ \(.*\)/,''):(Math.max(Math.abs(x),Math.abs(z))<1300?'Mekke':'Mekke dışı');
  return k?v+' · '+k.kisa:v}
let mapT=performance.now();
function drawMap(m){
  const ctx=m.ctx,W=m.cv.width,Hh=m.cv.height,dpr=m.big?Math.min(2,devicePixelRatio||1):2,now=performance.now(),dt=Math.min(0.5,(now-mapT)/1000);
  if(!m.big){mapT=now;const tgt=(air?clamp(airAlt/22,2.2,60):AV.spd>3?2.6:1.5)*m.userZ;m.mpp+=(tgt-m.mpp)*Math.min(1,dt*2.5);m.cx=player.x;m.cz=player.z}
  if(m.big){m.mpp=Math.min(m.mpp,Math.min((XMAX-XMIN)/W,(ZMAX-ZMIN)/Hh));const hw=W/2*m.mpp,hh=Hh/2*m.mpp;m.cx=clamp(m.cx,XMIN+hw,XMAX-hw);m.cz=clamp(m.cz,ZMIN+hh,ZMAX-hh)}
  m.cx=clamp(m.cx,XMIN,XMAX);m.cz=clamp(m.cz,ZMIN,ZMAX);
  const vx0=m.cx-W/2*m.mpp,vz0=m.cz-Hh/2*m.mpp,vw=W*m.mpp,vh=Hh*m.mpp,S=(x,z)=>[(x-vx0)/m.mpp,(z-vz0)/m.mpp];
  ctx.save();ctx.clearRect(0,0,W,Hh);
  if(!m.big){ctx.beginPath();ctx.arc(W/2,Hh/2,W/2,0,7);ctx.clip()}
  ctx.fillStyle='#cdb892';ctx.fillRect(0,0,W,Hh);
  const B=mapBases();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  blit(ctx,B.reg,vx0,vz0,vw,vh,W,Hh);
  if(m.mpp<9){ctx.globalAlpha=clamp((9-m.mpp)/4,0,1);blit(ctx,B.city,vx0,vz0,vw,vh,W,Hh);ctx.globalAlpha=1}
  // yakından bakınca evler, duvarlar ve kulübeler zeminin üstüne keskin çizilir
  if(m.mpp<2.2){const pad=12,x1=vx0+vw+pad,z1=vz0+vh+pad,X0=vx0-pad,Z0=vz0-pad,k=1/m.mpp;
    ctx.strokeStyle='rgba(112,80,50,.95)';ctx.lineWidth=Math.max(1,0.5*k);ctx.beginPath();
    for(const w of walls){if(w.x<X0||w.x>x1||w.z<Z0||w.z>z1)continue;const c=Math.cos(w.ry),sn=Math.sin(w.ry),[ax,az]=S(w.x-c*w.l/2,w.z+sn*w.l/2),[bx2,bz2]=S(w.x+c*w.l/2,w.z-sn*w.l/2);ctx.moveTo(ax,az);ctx.lineTo(bx2,bz2)}ctx.stroke();
    for(const h of houses){if(h.x<X0||h.x>x1||h.z<Z0||h.z>z1)continue;const [X,Z]=S(h.x,h.z);ctx.save();ctx.translate(X,Z);ctx.rotate(-h.ry);ctx.fillStyle=h.thatch?'#a77b4f':'#8d5f3b';ctx.fillRect(-h.w*k/2,-h.d*k/2,h.w*k,h.d*k);
      ctx.strokeStyle='rgba(60,40,24,.6)';ctx.lineWidth=Math.max(1,0.3*k);ctx.strokeRect(-h.w*k/2,-h.d*k/2,h.w*k,h.d*k);ctx.restore()}
    ctx.fillStyle='#a77a4e';for(const [x,z,r] of huts){if(x<X0||x>x1||z<Z0||z>z1)continue;const [X,Z]=S(x,z);ctx.beginPath();ctx.arc(X,Z,r*k,0,7);ctx.fill()}}
  // kabile bölgeleri
  const KAB=(ATLAS||{}).kabileler||[];
  if(LAY.kab&&m.mpp<12&&KAB.length){ctx.lineJoin='round';for(const k of KAB){ctx.beginPath();k.poly.forEach(([x,z],i)=>{const [X,Z]=S(x,z);i?ctx.lineTo(X,Z):ctx.moveTo(X,Z)});ctx.closePath();
      ctx.globalAlpha=m.big?0.22:0.16;ctx.fillStyle=k.renk;ctx.fill();if(m.big){ctx.globalAlpha=0.7;ctx.strokeStyle=k.renk;ctx.lineWidth=1.5*dpr;ctx.setLineDash([5*dpr,4*dpr]);ctx.stroke();ctx.setLineDash([])}}ctx.globalAlpha=1;
    if(m.big){ctx.font=`italic 700 ${Math.round(clamp(14/m.mpp*1.2,12,17)*dpr)}px "Source Sans 3",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
      for(const k of KAB){let cx=0,cz=0;k.poly.forEach(([x,z])=>{cx+=x;cz+=z});const [X,Z]=S(cx/k.poly.length,cz/k.poly.length);if(X<0||Z<0||X>W||Z>Hh)continue;ctx.lineWidth=3*dpr;ctx.strokeStyle='rgba(40,30,22,.6)';ctx.strokeText(k.kisa,X,Z);ctx.fillStyle='#fff6e2';ctx.fillText(k.kisa,X,Z)}}}
  // yollar ve patikalar kapatılırsa zeminin üstünü örter (zeminde çizili oldukları için)
  if(!LAY.yol||!LAY.pat){ctx.lineCap='round';const cover=(pts,w)=>{ctx.beginPath();pts.forEach(([x,z],i)=>{const [X,Z]=S(x,z);i?ctx.lineTo(X,Z):ctx.moveTo(X,Z)});ctx.lineWidth=w;ctx.strokeStyle='rgba(205,184,146,.92)';ctx.stroke()};
    if(!LAY.yol)for(const k in RC)cover(RC[k].pts,Math.max(5*dpr,12/m.mpp));if(!LAY.pat)for(const t of TRAILS)cover(t.pts,Math.max(4*dpr,3/m.mpp))}
  // yerler: önem sırasına göre; ad yalnız sığarsa
  ctx.lineJoin='round';ctx.miterLimit=2;
  const fs=Math.round((m.big?13:12)*dpr);ctx.font=`600 ${fs}px "Source Sans 3",sans-serif`;ctx.textBaseline='middle';ctx.textAlign='left';const boxes=[];
  const rank=p=>p.id==='kabe'?0:!p.atlas?1:p.t==='panayir'?1:2;
  const list=P.filter(p=>!(p.atlas&&p.t!=='panayir'&&(!LAY.yer||m.mpp>(m.big?8:3.5)))).map(p=>{const [X,Z]=S(p.x,p.z);return{p,X,Z,d:Math.hypot(X-W/2,Z-Hh/2)}})
    .filter(o=>o.X>-20&&o.Z>-20&&o.X<W+20&&o.Z<Hh+20&&(m.big||o.d<W/2-4)).sort((a,b)=>rank(a.p)-rank(b.p)||a.d-b.d);
  let labels=0;const maxL=m.big?60:4;
  for(const {p,X,Z} of list){const r=(p.id==='kabe'?0:p.atlas&&p.t!=='panayir'?3.4:4.8)*dpr;
    if(r){ctx.fillStyle=p.atlas?TCOL[p.t]:'#e6a53a';ctx.strokeStyle='rgba(32,26,44,.9)';ctx.lineWidth=1.6*dpr;ctx.beginPath();ctx.arc(X,Z,r,0,7);ctx.fill();ctx.stroke()}
    if(labels>=maxL||(!m.big&&p.atlas)||(m.big&&p.atlas&&m.mpp>2.2))continue;
    const label=p.id==='kabe'?'Kâbe':p.name,tw=ctx.measureText(label).width,bx0=X+(r||6*dpr)+4*dpr,by0=Z-fs*0.65;
    if(!m.big&&Math.hypot(bx0+tw-W/2,Z-Hh/2)>W/2-4)continue;
    if(boxes.some(b=>bx0<b[2]&&bx0+tw>b[0]&&by0<b[3]&&by0+fs*1.3>b[1]))continue;boxes.push([bx0,by0,bx0+tw,by0+fs*1.3]);labels++;
    ctx.lineWidth=3.2*dpr;ctx.strokeStyle='rgba(40,30,22,.8)';ctx.strokeText(label,bx0,Z);ctx.fillStyle='#fff6e2';ctx.fillText(label,bx0,Z)}
  // oyun hedefi
  {const g=GAME&&GAME.hedef();if(g){let [X,Z]=S(g.x,g.z);const R=m.big?Math.min(W,Hh)/2-14*dpr:W/2-10*dpr,dx=X-W/2,dz=Z-Hh/2,dd=Math.hypot(dx,dz);
    if(!m.big&&dd>R){X=W/2+dx/dd*R;Z=Hh/2+dz/dd*R}ctx.strokeStyle='#ffd27a';ctx.lineWidth=3*dpr;ctx.beginPath();ctx.arc(X,Z,(7+2*Math.sin(now/300))*dpr,0,7);ctx.stroke()}}
  // odadaki arkadaşlar
  if(ROOM)for(const o of ROOM.others.values()){const [X,Z]=S(o.x,o.z);ctx.fillStyle=o.renk||'#fff';ctx.beginPath();ctx.arc(X,Z,4*dpr,0,7);ctx.fill()}
  // sen: görüş konisi ve ok (ok baktığın yöne döner, harita dönmez)
  const [PX,PZ]=S(player.x,player.z),sc=dpr*(m.big?1.2:1);
  ctx.save();ctx.translate(PX,PZ);ctx.rotate(-yaw);
  const fov=camera.fov*Math.PI/180*camera.aspect/2,cl=Math.max(14*dpr,(air?Math.min(airAlt*1.6,2500):160)/m.mpp);
  const gr=ctx.createRadialGradient(0,0,0,0,0,cl);gr.addColorStop(0,'rgba(255,250,235,.5)');gr.addColorStop(1,'rgba(255,250,235,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,cl,-Math.PI/2-fov,-Math.PI/2+fov);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff';ctx.strokeStyle='#201a2c';ctx.lineWidth=2.2*dpr;ctx.beginPath();ctx.moveTo(0,-11*sc);ctx.lineTo(8*sc,8*sc);ctx.lineTo(0,3.5*sc);ctx.lineTo(-8*sc,8*sc);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.restore();
  if(!m.big){// kenarda kuzey işareti ve ölçek
    ctx.font=`700 ${Math.round(13*dpr)}px "Source Sans 3",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#7b2d26';ctx.beginPath();ctx.arc(W/2,13*dpr,10*dpr,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillText('K',W/2,13.5*dpr);
    const st=niceStep(m.mpp/dpr*1.4),len=st/m.mpp;ctx.fillStyle='rgba(32,26,44,.75)';ctx.fillRect(W/2-len/2-6*dpr,Hh-24*dpr,len+12*dpr,16*dpr);ctx.fillStyle='#fff6e2';ctx.fillRect(W/2-len/2,Hh-14*dpr,len,3*dpr);
    ctx.font=`600 ${Math.round(10*dpr)}px "Source Sans 3",sans-serif`;ctx.fillText(st>=1000?(st/1000)+' km':st+' m',W/2,Hh-19*dpr);return}
  ctx.font=`700 ${Math.round(15*dpr)}px "Source Sans 3",sans-serif`;ctx.textAlign='center';ctx.lineWidth=3*dpr;ctx.strokeStyle='rgba(32,26,44,.85)';ctx.strokeText('K ▲',22*dpr,16*dpr);ctx.fillStyle='#fff6e2';ctx.fillText('K ▲',22*dpr,16*dpr);
  if(LAY.kab||LAY.yer){const t='Kabile bölgeleri ve belgeli yerler yaklaşıktır · kaynak: Ezrakî';ctx.font=`600 ${Math.round(12*dpr)}px "Source Sans 3",sans-serif`;ctx.textAlign='left';const tw=ctx.measureText(t).width;
    ctx.fillStyle='rgba(32,26,44,.75)';ctx.fillRect(8*dpr,Hh-56*dpr,tw+12*dpr,22*dpr);ctx.fillStyle='#fff6e2';ctx.fillText(t,14*dpr,Hh-45*dpr)}
  const st=niceStep(m.mpp/dpr),len=st/m.mpp,y0=Hh-12*dpr,x0=12*dpr;ctx.textAlign='left';
  ctx.fillStyle='rgba(32,26,44,.75)';ctx.fillRect(x0-4*dpr,y0-18*dpr,len+8*dpr+60*dpr,24*dpr);
  ctx.fillStyle='#fff6e2';ctx.fillRect(x0,y0-3*dpr,len,4*dpr);ctx.font=`600 ${Math.round(12*dpr)}px "Source Sans 3",sans-serif`;ctx.fillText(st>=1000?(st/1000)+' km':st+' m',x0+len+6*dpr,y0-1*dpr);
}
let whereT=0;
function drawMini(){drawMap(mini);if(!$('bigmap').hidden)drawMap(bigM);
  const now=performance.now();if(now-whereT>700){whereT=now;const w=$('mWhere');if(w){const t=whereAmI();if(w.textContent!==t)w.textContent=t}}}
/* ---------- bölge değiştirme: Hicaz haritası ve kervan yolculuğu ----------
   Her bölge ayrı bir dünyadır; yolculuk sayfayı o bölgenin verisiyle yeniden açar (?bolge=…&yer=…). Yolda yürünmez:
   kısa bir geçiş ekranı yolu, durakları, uzaklığı ve kervanla kaç gün sürdüğünü gösterir. Medine'den Mekke'ye giderken Zülhuleyfe'de mîkat durağı. */
const HZ=(()=>{const B=globalThis.MEKKE_BOLGELER,HC=typeof HICAZ!=='undefined'?HICAZ:globalThis.HICAZ;   // data/hicaz.js 'const' ile tanımlarif(!B||!HC||!$('hicaz'))return null;
  const here=MK?'mekke':BOLGE,hm=HC.harita,Y=B.yerler,byId=Object.fromEntries(Y.map(y=>[y.id,y]));
  const TUR={sehir:'Şehir',mikat:'Mîkat',harem:'Harem sınırı',durak:'Yol durağı',savas:'Savaş yeri',olay:'Olay yeri',mescit:'Mescit'};
  const ETK={olculmus:'yeri ölçülmüş',kaynakta:'kaynakta geçen yer',yaklasik:'yeri yaklaşık'};
  const U=(lat,lon)=>[(lon-hm.lon0)/(hm.lon1-hm.lon0)*hm.px,(hm.lat1-lat)/(hm.lat1-hm.lat0)*hm.pz];
  const pp=pts=>pts.map(([a,o])=>U(a,o).map(v=>v.toFixed(1)).join(',')).join(' ');
  if($('bolgeAd'))$('bolgeAd').textContent=BCFG.ad;
  let built=false,cur=null;
  function build(){if(built)return;built=true;
    $('hzImg').src='assets/harita/hicaz.jpg';const svg=$('hzSvg');svg.setAttribute('viewBox','0 0 '+hm.px+' '+hm.pz);
    let h='';
    // mîkat halkası: beş mîkatı birleştiren kesik çizgi; Harem: Mekke çevresindeki sınır noktaları
    const mk=['zulhuleyfe','cuhfe','yelemlem','karn','zatuirk'].map(i=>byId[i]).filter(Boolean),c=byId.mekke;
    if(mk.length===5){const o=mk.slice().sort((a,b)=>Math.atan2(a.lat-c.lat,a.lon-c.lon)-Math.atan2(b.lat-c.lat,b.lon-c.lon));h+=`<polygon class="mikat" points="${pp(o.map(y=>[y.lat,y.lon]))}"/>`}
    const hr=['tenim','cirane','hudeybiye'].map(i=>byId[i]).filter(Boolean);
    if(hr.length===3){const pts=[[hr[0].lat,hr[0].lon],[hr[1].lat,hr[1].lon],[21.36,40.0],[21.30,39.86],[hr[2].lat,hr[2].lon]];h+=`<polygon class="harem" points="${pp(pts)}"/>`}
    for(const [k,y] of Object.entries(HC.yollar)){h+=`<polyline class="yol alt" points="${pp(y.pts)}"/><polyline class="yol${y.temsili?' tem':''}" points="${pp(y.pts)}"/>`}
    h+='<circle id="hzKervan" class="kervan" r="6" cx="-20" cy="-20"/>';svg.innerHTML=h;
    const pins=$('hzPins');pins.innerHTML='';
    for(const y of Y){if(y.gizli)continue;   // şehir içindeki yerler şehrin kendi listesinde
      const [x,z]=U(y.lat,y.lon),b=document.createElement('button');b.className='pin '+y.tur+(y.id===here?' here':'')+(x>hm.px*0.72?' sol':'');b.textContent=y.ad;
      b.style.left=(x/hm.px*100)+'%';b.style.top=(z/hm.pz*100)+'%';b.onclick=e=>{e.stopPropagation();card(y)};pins.appendChild(b)}
    fit()}
  function fit(){const w=$('hzWrap'),W=w.clientWidth||innerWidth,Hh=w.clientHeight||innerHeight*0.7,k=Math.min(W/hm.px,Hh/hm.pz)*(innerWidth<640?1.35:1),m=$('hzMap');
    m.style.width=Math.round(hm.px*k)+'px';m.style.height=Math.round(hm.pz*k)+'px'}
  function card(y){cur=y;const yil=y.yil?' · '+y.yil:'';$('hzK').textContent=(TUR[y.tur]||'')+yil+(y.etiket?' · '+(ETK[y.etiket]||''):'');$('hzN').textContent=y.ad;
    const R=y.bolge&&B.bolgeler[y.bolge];let t=y.bilgi||(y.id===y.bolge&&R?R.bilgi:'')||'';
    if(!t&&y.bolge){const p=y.bolge===here?P.find(q=>q.id===(y.yer||y.id)):null;t=p&&p.text?p.text[0]:(R?R.ad+' bölgesinde; 3B dünyada gezilebilir.':'')}
    $('hzB').textContent=t;$('hzS').textContent=y.kaynak?'Kaynak: '+y.kaynak:'';
    const g=$('hzGo');if(y.bolge){g.hidden=false;g.textContent=y.bolge===here?(y.yer?'Oraya git':'Buradasın'):('Yolculuğa çık: '+B.bolgeler[y.bolge].ad)}else{g.hidden=false;g.textContent='Burası henüz 3B değil · kapat'}
    $('hzCard').hidden=false}
  function open(){build();$('hicaz').hidden=false;fit();$('hzCard').hidden=true;const p=byId[here];if(p)setTimeout(()=>{const w=$('hzWrap'),m=$('hzMap'),[x,z]=U(p.lat,p.lon);w.scrollLeft=x/hm.px*m.clientWidth-w.clientWidth/2;w.scrollTop=z/hm.pz*m.clientHeight-w.clientHeight/2},30)}
  function close(){$('hicaz').hidden=true}
  // iki bölge arasındaki yol: aynı yol hattında iseler o hattın parçası, değilse düz çizgi (uzaklık yaklaşık)
  function pathBetween(a,b){const A=byId[a],Bp=byId[b];
    for(const [k,r] of Object.entries(B.yollar)){const ids=r.nokta.filter(n=>typeof n==='string'),ia=ids.indexOf(a),ib=ids.indexOf(b);if(ia<0||ib<0||!HC.yollar[k])continue;
      const pts=HC.yollar[k].pts,near=y=>{let bi=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-y.lat,(p[1]-y.lon)*hm.kx);if(d<bd){bd=d;bi=i}});return bi};
      let i0=near(A),i1=near(Bp),seg=i0<=i1?pts.slice(i0,i1+1):pts.slice(i1,i0+1).reverse();
      const st=(ia<=ib?ids.slice(ia,ib+1):ids.slice(ib,ia+1).reverse()).map(n=>byId[n]).filter(Boolean);return{pts:[[A.lat,A.lon],...seg,[Bp.lat,Bp.lon]],stops:st,yol:true}}
    const pts=[];for(let t=0;t<=20;t++)pts.push([A.lat+(Bp.lat-A.lat)*t/20,A.lon+(Bp.lon-A.lon)*t/20]);return{pts,stops:[A,Bp],yol:false}}
  function travel(to,yer){const from=here,R=pathBetween(from,to),pts=R.pts;
    const dist=[0];for(let i=1;i<pts.length;i++)dist.push(dist[i-1]+Math.hypot((pts[i][0]-pts[i-1][0])*110.6,(pts[i][1]-pts[i-1][1])*111.3*hm.kx));const L=dist[dist.length-1]*(R.yol?1:1.25);
    const stops=R.stops;
    const sd=stops.map(y=>{let b=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-y.lat,(p[1]-y.lon)*hm.kx);if(d<bd){bd=d;b=i}});return dist[b]*(R.yol?1:1.25)});
    const gun=Math.max(1,Math.round(L/(B.kervanKmGun||40)));
    $('yoT').textContent=BCFG.ad+' → '+B.bolgeler[to].ad;$('yoS').textContent=(R.yol?'Yaklaşık ':'Kuş uçuşuna göre yaklaşık ')+Math.round(L)+' km · kervanla '+(gun<=1?'bir günden az':(gun-1)+'–'+(gun+1)+' gün')+'.'+(R.yol?' Yol boyunca kuyuları olan konak yerlerinde durulur.':'');
    const ol=$('yoList');ol.innerHTML='';stops.forEach(y=>{const li=document.createElement('li');li.textContent=y.ad;ol.appendChild(li)});
    $('yolculuk').hidden=false;$('yoMikat').hidden=true;close();
    // Mekke'ye giderken yoldaki mîkatta durulur (Medine yolunda Zülhuleyfe, Tâif yolunda Karnü'l-Menâzil)
    const iM=to==='mekke'?stops.findIndex(y=>y.tur==='mikat'):-1;
    if(iM>=0){$('yoMikat').querySelector('b').textContent=stops[iM].ad+' · Mîkat';$('yoMikat').querySelector('p').textContent=stops[iM].ad+" mîkattır: hac ya da umre için Mekke'ye gidenler buradan ihramsız geçmez. Gusül alınır, ihram örtüleri giyilir, iki rekât namaz kılınır ve niyet edilir."}
    let t=0,ihram=RITE.ihram,paused=false,mikatDone=iM<0||RITE.ihram;const dur=Math.min(8000,3500+L*12),go=()=>{const q=new URLSearchParams(location.search);q.set('bolge',to);if(yer)q.set('yer',yer);else q.delete('yer');q.set('gel','1');if(ihram)q.set('ihram','1');else q.delete('ihram');location.href='./?'+q.toString()};
    $('yoIhram').onclick=()=>{ihram=true;paused=false;$('yoMikat').hidden=true};$('yoGec').onclick=()=>{paused=false;$('yoMikat').hidden=true};$('yoAtla').onclick=()=>{if(!mikatDone&&!$('yoMikat').hidden)return;go()};
    let last=performance.now();const step=now=>{const dt=now-last;last=now;if(!paused)t+=dt;const s=Math.min(1,t/dur)*L;
      $('yoBar').firstElementChild.style.width=(s/L*100)+'%';[...ol.children].forEach((li,i)=>li.classList.toggle('on',sd[i]<=s+0.5));
      if(!mikatDone&&s>=sd[iM]){mikatDone=true;paused=true;$('yoMikat').hidden=false}
      if(t>=dur&&!paused){go();return}requestAnimationFrame(step)};requestAnimationFrame(step)}
  $('bolgeBtn').onclick=open;$('hzClose').onclick=close;$('hzCardX').onclick=()=>{$('hzCard').hidden=true};
  $('hzGo').onclick=()=>{const y=cur;if(!y)return;if(!y.bolge){$('hzCard').hidden=true;return}
    if(y.bolge===here){close();const p=P.find(q=>q.id===(y.yer||''));if(p)goTo(p);else toast(BCFG.ad+': yukarıdan bakıyorsun.',2500);return}
    travel(y.bolge,y.yer||null)};
  addEventListener('resize',()=>{if(!$('hicaz').hidden)fit()});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('hicaz').hidden)close()});
  return{open,close,travel,card}})();
/* ---------- compass ---------- */
const cmp=$('cmp'),cctx=cmp.getContext('2d');
function drawCompass(){
  const W=cmp.width,Hh=cmp.height;cctx.clearRect(0,0,W,Hh);const heading=-yaw,ppr=W/2.2;
  const marks=[['K',0],['KD',Math.PI/4],['D',Math.PI/2],['GD',3*Math.PI/4],['G',Math.PI],['GB',5*Math.PI/4],['B',3*Math.PI/2],['KB',7*Math.PI/4]];
  cctx.textAlign='center';cctx.textBaseline='middle';
  for(const [s,a] of marks){let d=a-heading;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>1.15)continue;cctx.fillStyle=s.length===1?'#f2e8d6':'#a99c8a';cctx.font=(s.length===1?'bold 30px':'22px')+' "Source Sans 3",sans-serif';cctx.fillText(s,W/2+d*ppr,Hh/2)}
  if(Math.hypot(player.x,player.z)>3){let d=Math.atan2(-player.x,player.z)-heading;d=Math.atan2(Math.sin(d),Math.cos(d));const x=W/2+clamp(d,-1.15,1.15)*ppr;
    cctx.fillStyle='#e6a53a';cctx.beginPath();cctx.moveTo(x,6);cctx.lineTo(x+9,18);cctx.lineTo(x,30);cctx.lineTo(x-9,18);cctx.closePath();cctx.fill();cctx.font='bold 17px "Source Sans 3",sans-serif';cctx.fillText(CEN_AD,x,Hh-14)}
  if(!MK){const kx=(39.82621-(BCFG.lon||39.8))*111320*Math.cos((BCFG.lat||21.4)*Math.PI/180),kz=((BCFG.lat||21.4)-21.4225)*110574;let d=Math.atan2(kx,-kz)-heading;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<1.15){const x=W/2+d*ppr;cctx.fillStyle='#7fc49a';cctx.font='bold 15px "Source Sans 3",sans-serif';cctx.fillText('Kıble',x,14)}}
  {const g=GAME&&GAME.hedef();if(g){let d=Math.atan2(g.x-player.x,-(g.z-player.z))-heading;d=Math.atan2(Math.sin(d),Math.cos(d));const x=W/2+clamp(d,-1.15,1.15)*ppr;
    cctx.fillStyle='#ffd27a';cctx.beginPath();cctx.arc(x,18,9,0,7);cctx.fill();cctx.fillStyle='#201a2c';cctx.font='bold 13px "Source Sans 3",sans-serif';cctx.fillText('★',x,19)}}
  cctx.fillStyle='rgba(242,232,214,.5)';cctx.fillRect(W/2-1,0,2,8);
}

/* ---------- loop ---------- */
const v3=new THREE.Vector3(),ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;let last=performance.now(),frame=0;
function tick(now){
  requestAnimationFrame(tick);
  const dt=Math.min(0.05,(now-last)/1000);last=now;frame++;
  if(pickOrbit&&!fly){const r=Math.hypot(player.x,player.z),th=Math.atan2(player.x,player.z)+dt*0.03;player.x=Math.sin(th)*r;player.z=Math.cos(th)*r;yaw=th}
  if(fly){fly.t+=dt/fly.dur;const e=ease(Math.min(1,fly.t)),f=fly.from,t=fly.to;
    player.x=f.x+(t.x-f.x)*e;player.z=f.z+(t.z-f.z)*e;
    const groundMid=H(player.x,player.z);player.y=Math.max(f.y+(t.y-f.y)*e+Math.sin(e*Math.PI)*fly.arc,groundMid+(fly.arc>0?Math.sin(e*Math.PI)*60:0)+1.6);
    yaw=f.yaw+(t.yaw-f.yaw)*e;pitch=f.pitch+(t.pitch-f.pitch)*e;if(fly.t>=1)fly=null;
  }else{
    { const prev=airAlt;
      airAlt=Math.abs(airAltT-airAlt)<0.01?airAltT:Math.exp(Math.log(airAlt)+(Math.log(airAltT)-Math.log(airAlt))*Math.min(1,dt*5));
      const tp=a=>-0.62*sstep(4,300,a);pitch=clamp(pitch+tp(airAlt)-tp(prev),-1.45,1.15);
      const na=airAlt>25;if(na!==air){air=na;$('airBtn').setAttribute('aria-pressed',air);$('altCtl').hidden=!air;showHint()} }
    let fwd=0,str=0,turn=0;
    if(keys.has('KeyW')||keys.has('ArrowUp'))fwd+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))fwd-=1;
    if(keys.has('KeyD'))str+=1;if(keys.has('KeyA'))str-=1;if(keys.has('ArrowLeft'))turn+=1;if(keys.has('ArrowRight'))turn-=1;
    yaw+=turn*1.8*dt;fwd+=jy;str+=jx;if(holdMove||fwdBtn)fwd+=1;
    if(keys.has('KeyQ')||keys.has('PageUp'))airAltT=clamp(Math.max(2.6,airAltT)*(1+dt*1.5),1.65,3000);if(keys.has('KeyZ')||keys.has('PageDown')){airAltT=airAltT*(1-dt*1.5);if(airAltT<2.4)airAltT=1.65}
    const rawMag=Math.min(1,Math.hypot(fwd,str));inMag+=((rawMag>0.12?rawMag:0)-inMag)*Math.min(1,dt*(rawMag>inMag?7:12));   // yumuşak kalkış ve duruş
    const mag=rawMag>0.12?Math.max(inMag,0.06):0;
    if(mag>0.05){RITE.auto=false;walkTo=null}
    else if(walkTo&&airAlt<4){ // dokunulan yere, sokakları izleyerek yürü
      const [tx,tz]=walkTo.pts[walkTo.i],last=walkTo.i===walkTo.pts.length-1,dx=tx-player.x,dz=tz-player.z,d=Math.hypot(dx,dz);
      if(d<(last?0.35:0.7)){if(last)walkTo=null;else walkTo.i++}
      else if(walkTo.stuck>0.8){walkTo=null}
      else{const st=Math.min(d,(walkTo.run?3.6:1.5)*SPD*dt),ox=player.x,oz=player.z;stepTo(player.x+dx/d*st,player.z+dz/d*st);
        if(Math.hypot(player.x-ox,player.z-oz)<st*0.25)walkTo.stuck+=dt;else walkTo.stuck=Math.max(0,walkTo.stuck-dt);
        AV.moveYaw=Math.atan2(-dx,-dz)}}
    if(mag>0.05){
      const run=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(jx,jy)>0.97||(holdMove&&now-holdStart>2500);
      const altAbove=player.y-H(player.x,player.z);
      const sp=Math.min((airAlt>4?clamp(airAlt*0.7,6,1400):(run?5:2))*SPD,3000)*dt;
      const n=Math.hypot(fwd,str),f=fwd/n*mag,s=str/n*mag;
      const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*sp,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*sp;
      const nx=clamp(player.x+dx,BX0,BX1),nz=clamp(player.z+dz,BZ0,BZ1);
      if(airAlt>4){player.x=nx;player.z=nz}
      else stepTo(nx,nz);
    }
    if(airAlt<=1.7&&Math.abs(zoomImp)>0.01){const st=zoomImp*Math.min(1,dt*6);zoomImp-=st;const nx=clamp(player.x-Math.sin(yaw)*st,BX0,BX1),nz=clamp(player.z-Math.cos(yaw)*st,BZ0,BZ1);if(!stepTo(nx,nz))zoomImp=0}
    riteTick(dt);
    if(airAlt<4){if(airAlt<=1.7&&!RITE.auto&&!fly&&hitsAt(player.x,player.z,PR*0.8)){const [a,b]=resolveAt(player.x,player.z,PR);player.x=a;player.z=b}
      const gy=H(player.x,player.z)+airAlt;player.y+=(gy-player.y)*Math.min(1,dt*12)}
    else{let g=H(player.x,player.z);for(let a=0;a<4;a++)g=Math.max(g,H(player.x+Math.cos(a*1.57)*airAlt*0.3,player.z+Math.sin(a*1.57)*airAlt*0.3));const ty=g+airAlt;player.y+=(ty-player.y)*Math.min(1,dt*5);player.y=Math.max(player.y,H(player.x,player.z)+airAlt*0.5)}
  }
  const altAbove=Math.max(0,player.y-H(player.x,player.z));
  if(audio){const tg=soundOn?0.09+Math.min(0.16,altAbove/3000):0;audio.g.gain.value+=(tg-audio.g.gain.value)*Math.min(1,dt*2);audio.f.frequency.value=380+Math.sin(now/3700)*120+Math.sin(now/1100)*40}
  scene.fog.density=FOGD/(1+altAbove*0.0005);   // thinner haze when looking down from above
  // living world
  const crowd=PEOPLE.update(dt,now,player.x,player.z);CARAVANS.update(dt,now);
  for(let i=puffs.length-1;i>=0;i--){const q=puffs[i];q.t+=dt;q.m.scale.setScalar(1+q.t*5);q.m.material.opacity=0.5*(1-q.t/0.8);if(q.t>0.8){scene.remove(q.m);puffs.splice(i,1)}}
  if(tapRing.material.opacity>0){tapRing.material.opacity=Math.max(0,tapRing.material.opacity-dt*0.9);tapRing.scale.setScalar(1+(0.9-tapRing.material.opacity)*0.6);if(!walkTo)tapRing.material.opacity=Math.max(0,tapRing.material.opacity-dt*2)}
  for(let i=pebbles.length-1;i>=0;i--){const b=pebbles[i];b.t+=dt/0.55;const k=Math.min(1,b.t);b.m.position.lerpVectors(b.s,b.e,k);b.m.position.y+=Math.sin(Math.PI*k)*2.2;if(k>=1){scene.remove(b.m);pebbles.splice(i,1);b.onHit&&b.onHit()}}
  if(audio&&audio.cg){const tg=soundOn?Math.min(0.14,crowd*0.0035):0;audio.cg.gain.value+=(tg-audio.cg.gain.value)*Math.min(1,dt*2)}
  // your body and the camera
  const feet=H(player.x,player.z),moved=Math.hypot(player.x-AV.lx,player.z-AV.lz);AV.lx=player.x;AV.lz=player.z;
  const inCave=RITE.mode==='cave',third=VIEW<2&&airAlt<4&&!fly&&!inCave;AV.g.visible=VIEW<2&&airAlt<4&&!inCave;
  AV.g.position.set(player.x,feet,player.z);
  {const hy=AV.moveYaw!=null?AV.moveYaw:yaw;AV.moveYaw=null;let d=hy-AV.head;d=Math.atan2(Math.sin(d),Math.cos(d));AV.head+=d*Math.min(1,dt*10);AV.g.rotation.y=AV.head+Math.PI}
  animAvatar(dt,moved<20?moved:0);
  if(third){
    const fx=-Math.sin(yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(yaw)*Math.cos(pitch);
    let cx=player.x-fx*camDist,cy=feet+1.55-fy*camDist+0.35,cz=player.z-fz*camDist;cy=Math.max(cy,H(cx,cz)+0.35);
    const hx=player.x,hy=feet+1.6,hz=player.z;let t=1;
    for(let k=1;k<=14;k++){const f=k/14,x=hx+(cx-hx)*f,y=hy+(cy-hy)*f,z=hz+(cz-hz)*f;
      if(nearObs(x,z,o=>y<(o.o?o.o.top:12)&&!!pushOut(o,x,z,0.3))){t=Math.max(0.1,(k-1)/14-0.03);break}}
    camT+=(t-camT)*Math.min(1,dt*(t<camT?25:3));
    if(camT*camDist<1.2){camera.position.set(player.x,feet+1.62,player.z);AV.g.visible=false}   // arkada duvar varsa göz hizasına geç
    else camera.position.set(hx+(cx-hx)*camT,hy+(cy-hy)*camT,hz+(cz-hz)*camT);
  }else camera.position.set(player.x,player.y,player.z);
  camera.rotation.set(pitch,yaw,0);
  sky.position.copy(camera.position);stars.position.copy(camera.position);
  { // the sun's shadow box follows the viewer and grows with height, so mountains cast shadows on the valley seen from the air
    const sc=camera.position,ext=clamp(150+Math.max(0,sc.y-H(sc.x,sc.z))*2.2,150,4500),cam=sun.shadow.camera,fx=-Math.sin(yaw)*ext*0.5,fz=-Math.cos(yaw)*ext*0.5;
    if(Math.abs(cam.right-ext)>ext*0.05){cam.left=-ext;cam.right=ext;cam.top=ext;cam.bottom=-ext;cam.far=ext*4+3000;cam.updateProjectionMatrix();sun.shadow.normalBias=0.3+ext/sun.shadow.mapSize.x*2.5}
    const cx=sc.x+fx,cz=sc.z+fz,cy=H(cx,cz),d=ext*2+1500;
    sun.position.set(cx+sunDir.x*d,cy+sunDir.y*d,cz+sunDir.z*d);sun.target.position.set(cx,cy,cz);
    camera.updateMatrixWorld();const sv=V_SUN.copy(sunDir).transformDirection(camera.matrixWorldInverse);FOG_SUNV.x=sv.x;FOG_SUNV.y=sv.y;FOG_SUNV.z=sv.z }
  const bob=Math.sin(now/600);
  // yer işaretleri: yakındayken gizlenir (ekranı kaplamasın)
  for(const p of P){const d=Math.hypot(p.x-player.x,p.z-player.z,p.gy-player.y);const s=clamp(d/70,1,90)*p.ms*(p===pickHL?2.2:1);p.mesh.scale.setScalar(s);p.mesh.position.y=p.gy+s*0.9+bob*0.35*s;p.mesh.rotation.y=now/1400;
    p.mesh.visible=p.atlas&&p.t!=='panayir'?(d>14&&d<(air?900:350)&&atlasOn):(air||d>45)}
  renderer.render(scene,camera);

  const W=innerWidth,Hh=innerHeight;nearP=null;let nd=1e9;
  for(const p of P){p._d=Math.hypot(p.x-player.x,p.z-player.z);const r=p.atlas?(p.t==='panayir'?140:p.t==='konak'?60:9):p.summit?60:(p.city?24:150);if(!air&&p._d<r&&p._d<nd){nd=p._d;nearP=p}}
  // yer adları: yakından uzağa yerleşir, üst üste binen uzaktaki ad gizlenir; bulunduğunuz yerin adı üstte zaten yazılı
  const placed=[],topSafe=W<821?250:190,botSafe=Hh-(W<821?230:150);
  for(const p of [...P].sort((a,b)=>a===pickHL?-1:b===pickHL?1:a._d-b._d)){
    const dist=p._d,max=p.atlas&&p.t!=='panayir'?(atlasOn&&!air?160:0):air?1e9:(p.summit||!p.city?30000:2200);
    v3.set(p.x,p.mesh.position.y+p.mesh.scale.x*1.2,p.z).project(camera);
    const sx=(v3.x+1)/2*W,sy=(1-v3.y)/2*Hh,far=dist>250,w=(p.name.length+(far?6:0))*7.6+34,h=30;
    let vis=showLabels&&started&&p!==nearP&&v3.z<1&&dist<max&&Math.abs(v3.x)<1.1&&sy>topSafe&&sy<botSafe;
    if(vis)for(const q of placed)if(Math.abs(q[0]-sx)<(q[2]+w)/2+4&&Math.abs(q[1]-sy)<h+2){vis=false;break}
    if(!vis){if(!p.el.hidden)p.el.hidden=true;continue}
    placed.push([sx,sy,w]);if(p.el.hidden)p.el.hidden=false;p.el.classList.toggle('far',far);
    const txt=far?`${p.name} <small>${fmtKm(dist)}</small>`:p.name;if(p.el._t!==txt){p.el.innerHTML=txt;p.el._t=txt}
    p.el.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-110%)`}
  const hr=$('here');if(nearP&&started){if(hr.hidden||$('hereTxt').textContent!==nearP.name){hr.hidden=false;$('hereTxt').textContent=nearP.name}}else if(!hr.hidden)hr.hidden=true;
  if(current&&!$('card').hidden&&Math.hypot(current.x-player.x,current.z-player.z)>cardD0+150)closeCard();
  if(frame%3===0){
    $('altV').textContent=Math.round(E(player.x,player.z)+(airAlt>4?altAbove:0))+' m'+(airAlt>4?' (yerden '+Math.round(altAbove)+' m)':'');$('distV').textContent=fmtKm(Math.hypot(player.x,player.z));
    drawMini();drawCompass();
  }
  if(frame%6===0)renderActs();
  if(GAME)GAME.tick();
  if(ROOM)ROOM.tick(dt);
  {const ac=$('altCtl');if(ac.hidden===air)ac.hidden=!air}
}
// instanced groups (houses, camels, tents, people…) spread far from their origin, so never cull them as one box
scene.traverse(o=>{if(o.isInstancedMesh){o.frustumCulled=false;const m=o.instanceMatrix&&o.instanceMatrix.array;   // boş listeden kalan tek örnek (birim matris, Kâbe'nin ortasında) gizlenir
  if(o.count===1&&m&&m[0]===1&&m[5]===1&&m[10]===1&&m[12]===0&&m[13]===0&&m[14]===0)o.count=0}});
applyQuality();
requestAnimationFrame(tick);
$('startBtn').disabled=false;$('startBtn').textContent=GAME?'Oyuna başla':'Gezintiye başla';
/* başlangıç yeri seçimi */
const START_CHOICES=!MK?(RG.baslangic||[]):[['kabe','Kâbe ve Harem','Tavaf, Zemzem, Hicr'],['safa','Safâ ve Merve',"Sa'y yolu, iki tepe"],['carsi','Çarşı','Tezgâhlar, kervanlar, develer'],
  ['at-tuva','Zî Tuvâ','Kervanın şehre girmeden konakladığı vadi'],['kubeys','Ebû Kubeys Dağı','Şehre yukarıdan bakış'],['hiramagara','Hira Mağarası','Nur Dağı, 642 m'],
  ['sevrmagara','Sevr Mağarası','Sevr Dağı, 759 m'],['mina','Mina','Hac yolunda vadi'],['rahme','Arafat','Cebel-i Rahme ve ova']];
// liste açıkken kamera Kâbe'yi ortada tutarak şehrin çevresinde yavaşça döner; kullanıcı dokununca durur
let pickOrbit=false,pickHL=null;
function pickHi(p){if(pickHL&&pickHL.el)pickHL.el.classList.remove('hl');pickHL=p;if(p&&p.el)p.el.classList.add('hl')}
function closeStartPick(){$('startPick').hidden=true;pickOrbit=false;pickHi(null)}
function openStartPick(){const L=$('spList');L.innerHTML='';
  const add=(cls,b,sp,f,p)=>{const el=document.createElement('button');if(cls)el.className=cls;if(p){el.addEventListener('pointerenter',()=>pickHi(p));el.addEventListener('focus',()=>pickHi(p));el.addEventListener('pointerleave',()=>pickHi(null))}const bb=document.createElement('b');bb.textContent=b;const ss=document.createElement('span');ss.textContent=sp;el.append(bb,ss);el.onclick=()=>{closeStartPick();f()};L.appendChild(el)};
  // oyunda duraklar başlangıç seçeneği olmaz (varış puanı kendiliğinden gelmesin); kervan şehre kuzeyden, Muallâ'dan girer
  const stops=new Set(GAME&&globalThis.MEKKE_OYUN?MEKKE_OYUN.duraklar.map(d=>d.yer):[]);
  if(GAME){const p=P.find(q=>q.id==='mualla');if(p&&p.view)add('spGame','Kervanla şehre gir',"Muallâ'dan başla, ilk ipucunu izle",()=>goTo(p),p)}
  for(const [id,b,sp] of START_CHOICES){if(stops.has(id))continue;const p=P.find(q=>q.id===id);if(p&&p.view&&p.look)add('',b,sp,()=>goTo(p),p)}
  if(HZ)add('spBolge','Başka bölgeye git',MK?"Medine, mîkatlar ve yollar: Hicaz haritası":"Mekke, mîkatlar ve yollar: Hicaz haritası",()=>HZ.open());
  $('startPick').hidden=false;pickOrbit=airAlt>300;const f=L.querySelector&&L.querySelector('button');if(f&&f.focus)f.focus()}
$('spStay').onclick=()=>{closeStartPick();toast('Sürükleyerek bak, bir yere dokunarak oraya uç. Aşağı inmek için − düğmesi.',4500)};
const QS=new URLSearchParams(location.search),VARIS=QS.get('yer');if(QS.get('ihram')==='1'){RITE.ihram=true;if(!MK)buildAvatar(AV.woman)}
$('startBtn').onclick=()=>{$('intro').hidden=true;started=true;showHint();const vp=VARIS&&P.find(p=>p.id===VARIS);if(QS.get('gel')==='1')toast(BCFG.ad+(RITE.ihram&&MK?": ihramlı olarak vardın. Telbiye getirerek Kâbe'ye yönel.":"'ye hoş geldin. Başka bölgeye geçmek için sol üstteki Bölge düğmesi."),5000);if(vp){goTo(vp)}else if(!window.__MEKKE_TEST__||!window.__MEKKE_TEST__.noPick)openStartPick();if(LOW&&innerHeight>innerWidth)setTimeout(()=>toast('Daha rahat gezmek için telefonu yatay çevirin.',4500),6600)};
if(QS.get('gel')==='1'&&!window.__MEKKE_TEST__)setTimeout(()=>{if(!started&&!$('startBtn').disabled)$('startBtn').onclick()},60);
})();
