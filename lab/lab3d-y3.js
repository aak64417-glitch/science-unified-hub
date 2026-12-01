/* =====================================================================
   المختبر الافتراضي الذكي — تحويل التجارب إلى 3D (٣)
   الزلازل · انقسام الخلية · استخلاص DNA · الوراثة المندلية · الدوائر الكهربائية
   الشرح والأسئلة وأعمدة التقرير مأخوذة كما هي من النسخة الأصلية (lab2d-content.js)
   إعداد أ. علي البقاشي — مدرسة أبي الدرداء المتوسطة
   ===================================================================== */
(function(){
'use strict';
if(typeof THREE==='undefined'||typeof Lab==='undefined'||!window.P3X||!window.X3||!window.Y3)return;
const {P3,G,gm,TestTube,Bubbles,setCol,$lc,hex6,clamp}=window.P3X;const {X}=window.X3;const Y=window.Y3;
const CC=window.L2C||{};const hint=id=>CC[id]?CC[id].hint:'';
const css=document.createElement('style');css.textContent=`
.z-ov{position:absolute;top:10px;right:10px;z-index:3;background:#0b1a18;border-radius:14px;border:2px solid #2a4a44;padding:8px;color:#e9fff7;font-weight:800;font-size:.9rem;text-align:center;max-width:62%}
.z-ov canvas,.z-ov svg{display:block;max-width:100%;height:auto;background:#fffdf6;border-radius:8px}
.z-ov input[type=range]{width:100%}
.z-in{display:flex;gap:6px;align-items:center;margin-top:6px}.z-in input{width:110px;font:inherit;font-weight:800;font-size:1.1rem;padding:6px 8px;border-radius:10px;border:2px solid #9fb8b2;text-align:center}
@media (max-width:880px){.z-ov{max-width:70%;font-size:.78rem}}`;document.head.appendChild(css);
const ov=(sec,title,html)=>{const d=document.createElement('div');d.className='z-ov';d.innerHTML=`<div>${title}</div>${html}`;sec.$('.p3-stage').appendChild(d);return d;};
const numIn=(unit)=>`<div class="z-in"><input type="number" step="any" inputmode="decimal" class="zv"><b>${unit}</b><button class="p3-b pri" data-a="ck">تحقّق</button></div>`;
const tube=(pts,r,c)=>{const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(8,pts.length*8),r,8),KIT.mat(c,{roughness:.5}));m.castShadow=true;return m;};

/* =====================================================================
   تحديد المركز السطحي للزلزال
   ===================================================================== */
const QUAKE={};EXP_MODS.quake=QUAKE;
QUAKE.init=function(){gm();
const VP=6,VS=3.5,TMAX=300,K=1/(1/VS-1/VP),WIN=60;
const STN=[{k:'أ',x:200,y:240,c:0xc0392b},{k:'ب',x:800,y:320,c:0x2f6fbf},{k:'ج',x:430,y:820,c:0x2a9d8f}];
const Q=[
  {q:'الموجات التي تصل إلى محطة الرصد أولًا:',o:{p:'الموجات الأولية P',s:'الموجات الثانوية S',l:'الموجات السطحية'},a:'p'},
  {q:'كلما زاد الفرق الزمني بين وصول الموجات P و S، كانت المحطة:',o:{far:'أبعد عن مركز الزلزال',near:'أقرب إلى مركز الزلزال',same:'لا علاقة بالبعد'},a:'far'},
  {q:'أقل عدد من محطات الرصد يلزم لتحديد المركز السطحي:',o:{n3:'ثلاث محطات',n1:'محطة واحدة',n2:'محطتان'},a:'n3'},
  {q:'الموجات التي سجّلت أكبر سعة (اهتزاز) في السجل:',o:{l:'الموجات السطحية',p:'الموجات الأولية P',s:'الموجات الثانوية S'},a:'l'}];
const S={step:'rec',cur:0,w:0,rec:false,upto:0,st:STN.map(()=>({p:null,s:null,d:null})),guess:null,err:null,qa:{},qc:false,busy:false};P3.dbg.quake=S;
function newQuake(){S.epi={x:180+Math.random()*640,y:180+Math.random()*640};S.t0=5+Math.round(Math.random()*15);
  S.arr=STN.map(s=>{const d=Math.hypot(s.x-S.epi.x,s.y-S.epi.y);return{d,p:S.t0+d/VP,s:S.t0+d/VS};});
  S.tr=S.arr.map(a=>{const pts=[];let seed=Math.random()*1000;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280-.5;};
    for(let i=0;i<=TMAX*4;i++){const t=i/4;let y=rnd()*.04;if(t>a.p)y+=Math.sin((t-a.p)*9)*.22*Math.exp(-(t-a.p)/18)+rnd()*.06;if(t>a.s)y+=Math.sin((t-a.s)*5)*.5*Math.exp(-(t-a.s)/25)+rnd()*.08;
      const tl=a.s+(a.s-a.p)*.6+6;if(t>tl)y+=Math.sin((t-tl)*2.4)*.85*Math.exp(-(t-tl)/30);pts.push(y);}return pts;});}
const NAMES=['سجّل','اقرأ الأزمنة','احسب البعد','حدّد المركز','استنتج'];
const sec=Y.sec('quake',{grade:'الصف الثالث المتوسط',lesson:'الزلازل',
  hud:`<div class="p3-row">${X.m('زمن التسجيل','qkT',1)}${X.m('المحطة','qkS')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="qkC"></div></div>`,
  report:()=>({rows:STN.map((s,i)=>[s.k,S.st[i].p!=null?String(S.st[i].p):'',S.st[i].s!=null?String(S.st[i].s):''])})});
const L=new Lab(sec,{target:V(-.3,.55,.5),dist:a=>Math.max(4.8,7.6/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
/* map board */
const MS=2.4/1000,MX0=-2.6,MZ0=-.55;const mp=(x,y)=>V(MX0+x*MS,.07,MZ0+y*MS);
const mapTex=canvasTex(1024,1024,c=>{c.fillStyle='#e9e2c8';c.fillRect(0,0,1024,1024);c.fillStyle='#bfe0c0';c.beginPath();c.ellipse(300,700,260,200,.4,0,7);c.fill();c.fillStyle='#cfe4f2';c.beginPath();c.ellipse(860,180,240,160,-.3,0,7);c.fill();
  c.strokeStyle='#8d7f5a';c.lineWidth=3;for(let i=0;i<=10;i++){const p=i*102.4;c.beginPath();c.moveTo(p,0);c.lineTo(p,1024);c.stroke();c.beginPath();c.moveTo(0,p);c.lineTo(1024,p);c.stroke();}
  c.fillStyle='#10302c';c.font='bold 34px sans-serif';c.fillText('كل مربع 100 km',640,1000);});
const map=new THREE.Mesh(new THREE.BoxGeometry(2.4,.06,2.4),[KIT.mat(0x8a5a2a),KIT.mat(0x8a5a2a),new THREE.MeshStandardMaterial({map:mapTex,roughness:.8}),KIT.mat(0x8a5a2a),KIT.mat(0x8a5a2a),KIT.mat(0x8a5a2a)]);
map.position.set(MX0+1.2,.04,MZ0+1.2);map.receiveShadow=true;L.add(map);L.label('خريطة المحطات',V(MX0+1.2,.12,MZ0+2.55),'');
STN.forEach(s=>{const c=new THREE.Mesh(new THREE.ConeGeometry(.07,.2,3),KIT.mat(s.c));c.position.copy(mp(s.x,s.y)).add(V(0,.1,0));c.castShadow=true;L.add(c);
  const t=P3.card([{t:s.k,s:150}],.16,.16,{bd:hex6(s.c)});t.position.copy(mp(s.x,s.y)).add(V(.14,.25,0));L.add(t);});
const rings=STN.map(s=>{const r=new THREE.Mesh(new THREE.TorusGeometry(1,.012,6,80),new THREE.MeshBasicMaterial({color:s.c}));r.rotation.x=Math.PI/2;r.position.copy(mp(s.x,s.y)).add(V(0,.01,0));r.visible=false;r.userData.noEdge=1;L.add(r);return r;});
const star=new THREE.Mesh(new THREE.OctahedronGeometry(.07),KIT.mat(0xf39c12));star.visible=false;L.add(star);
const epi=new THREE.Mesh(new THREE.TorusGeometry(.06,.015,8,24),new THREE.MeshBasicMaterial({color:0x111111}));epi.rotation.x=Math.PI/2;epi.visible=false;L.add(epi);
L.onTap(map,()=>{if(S.step!=='map')return;const h=L.ray.intersectObject(map)[0];if(!h)return;const x=(h.point.x-MX0)/MS,y=(h.point.z-MZ0)/MS;S.guess={x:clamp(x,0,1000),y:clamp(y,0,1000)};star.position.copy(mp(S.guess.x,S.guess.y)).add(V(0,.08,0));star.visible=true;P3.click();render();});
/* seismograph */
const SG=new THREE.Group();SG.position.set(1.4,0,.3);L.add(SG);
{const b=Y.box(1.5,.12,.8,0x2b3036);b.position.y=.06;SG.add(b);[-.6,.6].forEach(x=>{const p=Y.box(.08,.5,.08,0x8e969c,{metalness:.7});p.position.set(x,.37,-.15);SG.add(p);});
 const post=Y.box(.1,.9,.1,0x8e969c,{metalness:.7});post.position.set(0,.55,.3);SG.add(post);}
const drumTexC=document.createElement('canvas');drumTexC.width=2048;drumTexC.height=256;const drumTex=new THREE.CanvasTexture(drumTexC);
const drum=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,1.2,48,1,true),new THREE.MeshStandardMaterial({map:drumTex,roughness:.8}));drum.rotation.z=Math.PI/2;drum.position.set(0,.62,-.15);SG.add(drum);
const cap1=Y.cyl(.23,.23,.03,0x2b3036,40);cap1.rotation.z=Math.PI/2;cap1.position.set(-.6,.62,-.15);SG.add(cap1);const cap2=cap1.clone();cap2.position.x=.6;SG.add(cap2);
const arm=new THREE.Group();arm.position.set(0,1.0,.3);SG.add(arm);{const r=Y.box(.03,.03,.4,0x2b3036);r.position.set(0,0,-.2);arm.add(r);const m=Y.box(.14,.14,.14,0xb08a3a,{metalness:.6});m.position.set(0,0,0);arm.add(m);
  const pen=Y.cyl(.012,.004,.2,0xd0302a,8);pen.position.set(0,-.13,-.38);arm.add(pen);}
L.label('مِرسمة الزلازل (السيزموجراف)',V(1.4,1.35,.3),'');const stL=L.label('',V(1.4,.2,.75),'');
function paintDrum(){const c=drumTexC.getContext('2d');c.fillStyle='#fffdf6';c.fillRect(0,0,2048,256);c.strokeStyle='#e2d8c0';c.lineWidth=2;for(let t=0;t<=TMAX;t+=20){const x=t/TMAX*2048;c.beginPath();c.moveTo(x,0);c.lineTo(x,256);c.stroke();}
  const tr=S.tr&&S.tr[S.cur];if(tr){c.strokeStyle='#1d2b4f';c.lineWidth=3;c.beginPath();const up=S.rec?TMAX:S.upto;for(let k=0;k<=TMAX*4;k+=2){const t=k/4;if(t>up)break;const x=t/TMAX*2048,y=128-tr[k]*110;k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}drumTex.needsUpdate=true;}
/* strip overlay */
const O=ov(sec,'سجل المحطة',`<canvas width="920" height="420" style="width:460px"></canvas><label style="display:block;margin-top:4px">حرّك نافذة التكبير: <input type="range" class="qkW" min="0" max="${TMAX-WIN}" step="1" value="0"></label>`);O.style.display='none';
const oc=O.querySelector('canvas').getContext('2d');
function drawStrip(){const c=oc,W=920,H=420,i=S.cur,tr=S.tr&&S.tr[i];c.fillStyle='#fffdf6';c.fillRect(0,0,W,H);
  const ox=20,ow=W-40,oy=10,oh=100;c.strokeStyle='#e2d8c0';c.lineWidth=2;c.fillStyle='#5b4f33';c.font='bold 18px "IBM Plex Mono",monospace';c.textAlign='center';
  for(let t=0;t<=TMAX;t+=20){const x=ox+t/TMAX*ow;c.beginPath();c.moveTo(x,oy);c.lineTo(x,oy+oh);c.stroke();if(!(t%60))c.fillText(String(t),x,oy+oh+20);}
  const line=(t0,t1,x0,w,yc,amp)=>{if(!tr)return;c.strokeStyle='#1d2b4f';c.lineWidth=2.5;c.beginPath();let f=1;for(let k=Math.round(t0*4);k<=Math.round(t1*4);k++){const t=k/4,px=x0+(t-t0)/(t1-t0)*w,py=yc-tr[k]*amp;f?(c.moveTo(px,py),f=0):c.lineTo(px,py);}c.stroke();};
  line(0,TMAX,ox,ow,oy+oh/2,oh*.45);c.strokeStyle='#e0703f';c.lineWidth=4;c.strokeRect(ox+S.w/TMAX*ow,oy,WIN/TMAX*ow,oh);
  const zy=150,zh=240;c.fillStyle='#fffdf6';c.strokeStyle='#c9bc9a';c.strokeRect(ox,zy,ow,zh);
  for(let t=Math.ceil(S.w/2)*2;t<=S.w+WIN;t+=2){const x=ox+(t-S.w)/WIN*ow;c.strokeStyle=t%10?'#e5d9bb':'#b9a87e';c.lineWidth=t%10?1.5:3;c.beginPath();c.moveTo(x,zy);c.lineTo(x,zy+zh);c.stroke();if(t%10===0){c.fillStyle='#3b3020';c.font='bold 24px "IBM Plex Mono",monospace';c.fillText(String(t),x,zy+zh-8);}}
  line(S.w,S.w+WIN,ox,ow,zy+zh/2-10,zh*.4);c.fillStyle='#3b3020';c.font='bold 20px sans-serif';c.textAlign='right';c.fillText('المكبّر (الزمن بالثواني)',W-24,zy+28);}
O.querySelector('.qkW').addEventListener('input',e=>{S.w=+e.target.value;drawStrip();});
let shake=0;
P3.loop(L,(dt,t)=>{arm.rotation.z=shake?Math.sin(t*40)*.06*shake:0;arm.position.x=shake?Math.sin(t*33)*.02*shake:0;});
async function record(){if(S.busy)return;S.busy=true;newQuake();S.rec=false;S.st=STN.map(()=>({p:null,s:null,d:null}));S.guess=null;S.err=null;S.cur=0;rings.forEach(r=>r.visible=false);star.visible=false;epi.visible=false;render();
  L.focus(V(1.4,1.3,2.6),V(1.4,.6,.1),800);
  await L.tw(5200,q=>{S.upto=q*TMAX;const a=S.arr[0];shake=S.upto>a.p?(S.upto>a.s?1:.4):0;drum.rotation.x=-q*Math.PI*2;paintDrum();X.txt(sec,'qkT',Math.round(S.upto)+' s');});
  shake=0;S.rec=true;S.w=0;S.busy=false;S.step='p';paintDrum();O.style.display='';O.querySelector('.qkW').value=0;drawStrip();L.home(700);render();renderNB();}
const cur=()=>S.st[S.cur],arr=()=>S.arr[S.cur];
function expected(){const a=arr();if(S.step==='p')return{v:a.p,tol:2.01};if(S.step==='s')return{v:a.s,tol:2.01};const r=cur();return{v:(r.s-r.p)*K,tol:Math.max(25,(r.s-r.p)*K*.06)};}
function check(){const inp=sec.$('.zv');if(!inp)return;const x=parseFloat(inp.value);if(isNaN(x)){toast('اكتب الرقم أولًا.');return;}const e=expected();
  if(Math.abs(x-e.v)>e.tol){P3.bad&&P3.bad();toast(S.step==='p'?'ابحث في المكبّر عن أول اهتزاز صغير بعد الخط المستقيم (حرّك نافذة التكبير).':S.step==='s'?'الموجات S تبدأ باهتزاز أكبر واضح بعد الموجات P.':`البعد ≈ 8.4 × (زمن S − زمن P) = 8.4 × ${(cur().s-cur().p).toFixed(0)}.`);return;}
  const r=cur();P3.good();
  if(S.step==='p'){r.p=x;S.step='s';toast(`✓ وصلت الموجات P عند ${x} s تقريبًا.`);}
  else if(S.step==='s'){r.s=x;S.step='d';toast(`✓ وصلت الموجات S عند ${x} s. الفرق = ${(x-r.p).toFixed(0)} s.`);}
  else{r.d=x;const ri=rings[S.cur];ri.scale.setScalar(x*MS);ri.visible=true;const was=STN[S.cur].k,nx=S.st.findIndex(q=>q.d==null);
    if(nx>=0){S.cur=nx;S.w=0;O.querySelector('.qkW').value=0;S.step='p';paintDrum();drawStrip();toast(`✓ بُعد المحطة ${was} ≈ ${Math.round(x)} km. انتقل إلى المحطة ${STN[nx].k}.`);}
    else{S.step='map';O.style.display='none';L.focus(V(MX0+1.2,3.2,MZ0+3.0),V(MX0+1.2,0,MZ0+1.2),900);toast('✓ رُسمت الدوائر الثلاث على الخريطة.');}}
  render();renderNB();}
function chkMap(){if(!S.guess)return;const e=Math.hypot(S.guess.x-S.epi.x,S.guess.y-S.epi.y);epi.position.copy(mp(S.epi.x,S.epi.y)).add(V(0,.02,0));epi.visible=true;
  if(e<=60){S.err=Math.round(e);S.step='q';P3.good();toast(`✓ ممتاز! نقطتك تبعد ${S.err} km فقط عن المركز السطحي الفعلي (الحلقة السوداء).`);}
  else{P3.bad&&P3.bad();toast(`نقطتك تبعد ${Math.round(e)} km عن المركز الفعلي (الحلقة السوداء). اختر نقطة التقاطع المشتركة للدوائر الثلاث.`);setTimeout(()=>{epi.visible=false;},1600);}render();renderNB();}
sec.$('.p3-side').addEventListener('click',e=>{const b=e.target.closest('[data-qi]');if(!b)return;S.qa[+b.dataset.qi]=b.dataset.v;S.qc=false;P3.click();render();});
function qc(){S.qc=true;const n=Q.filter((x,i)=>S.qa[i]===x.a).length;toast(n===4?'✓ أحسنت، إجاباتك كلها صحيحة.':n+' من 4 صحيحة.');n===4?P3.good():(P3.bad&&P3.bad());render();}
function render(){const idx={rec:0,p:1,s:1,d:2,map:3,q:4}[S.step];let title,html,c='';X.txt(sec,'qkS',S.rec?STN[S.cur].k:'—');stL.textContent=S.rec&&S.step!=='map'&&S.step!=='q'?'سجل المحطة '+STN[S.cur].k:'';
  O.querySelector('div').textContent='سجل المحطة '+STN[S.cur].k;
  switch(S.step){
    case 'rec':title='سجّل الزلزال';html=`<p class="p3-txt">ثلاث محطات رصد (أ، ب، ج) تسجّل الهزة نفسها. شغّل التسجيل وراقب قلم المِرسمة.</p>`;c=`<button class="p3-b pri" data-a="rec">▶ سجّل الزلزال</button>`;break;
    case 'p':title='المحطة '+STN[S.cur].k+': زمن وصول الموجات P';html=`<p class="p3-txt">حرّك نافذة التكبير على السجل، واقرأ في المكبّر الزمن الذي بدأ فيه أول اهتزاز.</p>`;c=numIn('s');break;
    case 's':title='المحطة '+STN[S.cur].k+': زمن وصول الموجات S';html=`<p class="p3-txt">اقرأ الزمن الذي بدأ فيه الاهتزاز الأكبر الثاني.</p>`;c=numIn('s');break;
    case 'd':{const r=cur();title='احسب بُعد المحطة '+STN[S.cur].k+' عن المركز';html=`<p class="p3-txt">البعد ≈ 8.4 × (${r.s} − ${r.p})</p>`;c=numIn('km');break;}
    case 'map':title='حدّد المركز السطحي';html=`<p class="p3-txt">اضغط على الخريطة في نقطة تقاطع الدوائر الثلاث، ثم تحقّق.</p>`;c=`<button class="p3-b pri" data-a="cm" ${S.guess?'':'disabled'}>تحقّق من موقع المركز</button>`;break;
    default:title='استنتج';html=`<p class="p3-txt">أجب عن الأسئلة في لوحة التحكم.</p>`;
      c=Q.map((q,i)=>`<p class="p3-lab" style="margin:8px 0 4px">${i+1}. ${q.q}</p><div class="p3-acts" style="flex-direction:column;align-items:stretch">${Object.entries(q.o).map(([k,v])=>`<button class="p3-b" data-qi="${i}" data-v="${k}" aria-pressed="${S.qa[i]===k}">${v}${S.qc&&S.qa[i]===k?(k===q.a?' ✓':' ✗'):''}</button>`).join('')}</div>`).join('')+`<div class="p3-acts"><button class="p3-b pri" data-a="qc">تحقّق</button><button class="p3-b" data-a="rec">↺ زلزال جديد</button></div>`;}
  sec.steps(NAMES,idx,title,html);sec.$('.qkC').innerHTML=c;const i=sec.$('.zv');if(i)i.addEventListener('keydown',e=>{if(e.key==='Enter')check();});}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>المحطة</th><th>P (s)</th><th>S (s)</th><th>الفرق</th><th>البعد (km)</th></tr></thead><tbody>${STN.map((s,i)=>{const r=S.st[i];return `<tr><td>${s.k}</td><td class="n">${r.p??'—'}</td><td class="n">${r.s??'—'}</td><td class="n">${r.s!=null?(r.s-r.p).toFixed(0):'—'}</td><td class="n">${r.d!=null?Math.round(r.d):'—'}</td></tr>`;}).join('')}</tbody></table>`+
  KIT.chart({w:330,h:190,xl:'البعد عن المركز (km)',yl:'زمن الانتقال (s)',xmin:0,xmax:1000,ymin:0,ymax:300,xticks:[0,200,400,600,800,1000],legend:true,series:[{name:'الموجات P',c:'#2f6fbf',pts:[[0,0],[1000,1000/VP]]},{name:'الموجات S',c:'#c0392b',pts:[[0,0],[1000,1000/VS]]},{name:'الفرق S − P',c:'#2a9d8f',pts:[[0,0],[1000,1000/VS-1000/VP]]}]})+
  (S.err!=null?`<p class="x-note">الخطأ في تحديد المركز: ${S.err} km.</p>`:'');}
X.side(sec,{rec:()=>{S.step='rec';record();},ck:check,cm:chkMap,qc});
paintDrum();render();renderNB();
};

/* =====================================================================
   انقسام الخلية المتساوي
   ===================================================================== */
const MITO={};EXP_MODS.mito=MITO;
MITO.init=function(){gm();
const STG=[{id:'inter',n:'الطور البيني',c:'#7a8a99',p:0,tip:'نواة واضحة ونوية، ولا تظهر كروموسومات.'},{id:'pro',n:'الطور التمهيدي',c:'#2f73c9',p:.9,tip:'كروموسومات متكثفة متفرقة، والغشاء النووي يختفي.'},{id:'meta',n:'الطور الاستوائي',c:'#e0a21f',p:2,tip:'الكروموسومات مصطفة في خط واحد في منتصف الخلية.'},{id:'ana',n:'الطور الانفصالي',c:'#d9452e',p:2.65,tip:'مجموعتان من الكروماتيدات تتحركان نحو القطبين.'},{id:'telo',n:'الطور النهائي',c:'#2f9d6a',p:4,tip:'نواتان جديدتان في طرفي الخلية وصفيحة خلوية في الوسط.'}];
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
const YI=[-54,-18,18,54],COL=['#d9452e','#d9452e','#2f73c9','#2f73c9'],LEN=[46,46,32,32],SC=[[-26,-22,.7],[20,16,-.9],[-6,28,1.4],[26,-26,.3]];
function cell(p){let s=`<rect x="-140" y="-100" width="280" height="200" rx="12" fill="#f7e9f0" stroke="#5f8a35" stroke-width="10"/>`;
  const nu=1-cl(p/.9);if(nu>0)s+=`<circle r="56" fill="rgba(140,90,170,${.3*nu})" stroke="#6b3f8a" stroke-width="7" opacity="${nu}"/><circle cx="12" cy="-8" r="15" fill="#5a2d8a" opacity="${nu}"/>`;
  const sp=cl((p-.6)/.6)*(1-cl((p-3.4)/.5));if(sp>0){for(let k=-4;k<=4;k++)s+=`<path d="M-128 0 Q0 ${k*22} 128 0" fill="none" stroke="#8a9f78" stroke-width="3" opacity="${.8*sp}"/>`;}
  const d=p<2?0:ez(cl(p-2))*96,c=p<=3?cl(p/.9):1-(p-3)*.6,mv=ez(cl(p-1)),comp=1-.35*cl((p-2.5)/1.5);
  if(p>=.25)for(let i=0;i<4;i++){const sx=SC[i][0],sy=SC[i][1],x=sx*(1-mv),y=(sy+(YI[i]-sy)*mv)*comp,rot=SC[i][2]*(1-mv),Ln=LEN[i];const w=5+8*cl(c),op=.4+.6*cl(c);const sep=p<2?5:5+d;
    [-1,1].forEach(side=>{const cx=x+side*sep,b=side*cl(d/40)*14;s+=`<g transform="translate(${cx} ${y}) rotate(${rot*57.3})"><path d="M${-b} ${-Ln/2} L0 0 L${-b} ${Ln/2}" fill="none" stroke="${COL[i]}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/></g>`;});}
  const nn=cl((p-3.3)/.7);if(nn>0)[-102,102].forEach(x=>s+=`<ellipse cx="${x}" rx="34" ry="46" fill="rgba(140,90,170,${.25*nn})" stroke="#6b3f8a" stroke-width="6" opacity="${nn}"/>`);
  const pl=cl((p-3.2)/.8);if(pl>0)s+=`<line x1="0" y1="${-96*pl}" x2="0" y2="${96*pl}" stroke="#5f8a35" stroke-width="9" stroke-dasharray="10 5"/>`;return s;}
let cells=[];const marks={};
(function gen(){let seed=91;const R=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};const FX=0,FY=0,FR=175;
  for(let r=-4;r<=4;r++)for(let c=-4;c<=4;c++){const x=FX+c*76+(r%2?38:0),y=FY+r*56;if(Math.hypot(x-FX,y-FY)<FR-34)cells.push({x,y,rot:(R()-.5)*8});}
  const pool=['meta','meta','ana','ana','telo','telo','pro','pro','pro','pro'];while(pool.length<cells.length)pool.push('inter');
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}cells.forEach((o,i)=>o.s=pool[i]);})();
const cnt=()=>{const n={};STG.forEach(s=>n[s.id]=cells.filter((o,i)=>o.s===s.id&&marks[i]).length);return n;};
const S={step:0,tool:'inter',P:0,busy:false,seen:{},conc:null,pct:null};P3.dbg.mito=S;
const NAMES=['شاهد الأطوار','صنّف الخلايا','احسب النسبة','استنتج'];
const sec=Y.sec('mito',{grade:'المرحلة الثانوية',lesson:'انقسام الخلية',
  hud:`<div class="p3-row">${X.m('الطور المعروض','miP',1)}${X.m('الخلايا المصنّفة','miN')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">الأطوار</h4><div class="x-grid3" style="grid-template-columns:1fr 1fr">${STG.map(s=>`<button class="p3-b" data-a="s" data-v="${s.id}"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${s.c}"></span> ${s.n}</button>`).join('')}</div><div class="miC"></div></div>`,
  report:()=>{const n=cnt(),t=Object.values(n).reduce((a,b)=>a+b,0);return {rows:STG.map(s=>[s.n,t?String(n[s.id]):''])};}});
const L=new Lab(sec,{target:V(-.7,1.0,.3),dist:a=>Math.max(4.6,7.2/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
/* 3D cell model on a display stand */
const CM=new THREE.Group();CM.position.set(-1.5,1.05,.2);L.add(CM);
const stand=Y.box(1.0,.08,.7,0x2b3036);stand.position.set(-1.5,.04,.2);L.add(stand);const rod=Y.cyl(.03,.03,.5,0x8e969c,12,{metalness:.8});rod.position.set(-1.5,.32,.2);L.add(rod);
const wall=new THREE.Mesh(RBox(2.0,1.4,.5,.12),new THREE.MeshStandardMaterial({color:0xa8d080,roughness:.5,transparent:true,opacity:.22,depthWrite:false}));wall.material.userData.see=1;const wallE=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.0,1.4,.5)),new THREE.LineBasicMaterial({color:0x4d7a2e}));wallE.userData.noEdge=1;CM.add(wallE);CM.add(wall);
const cyto=new THREE.Mesh(RBox(1.86,1.26,.4,.1),new THREE.MeshStandardMaterial({color:0xf7e0ea,transparent:true,opacity:.2,depthWrite:false}));cyto.material.userData.see=1;CM.add(cyto);
const nuc=new THREE.Mesh(new THREE.SphereGeometry(.4,32,22),new THREE.MeshStandardMaterial({color:0x9a6ac0,transparent:true,opacity:.45,depthWrite:false}));nuc.material.userData.see=1;CM.add(nuc);
const nucl=new THREE.Mesh(new THREE.SphereGeometry(.1,20,14),KIT.mat(0x5a2d8a));nucl.position.set(.08,-.05,0);CM.add(nucl);
const nn=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.24,24,16),new THREE.MeshStandardMaterial({color:0x9a6ac0,transparent:true,opacity:0,depthWrite:false}));m.material.userData.see=1;m.position.set(s*.68,0,0);CM.add(m);return m;});
const plate=Y.box(.04,1.24,.38,0x5f8a35);plate.scale.y=.001;CM.add(plate);
const fibers=new THREE.Group();CM.add(fibers);for(let k=-3;k<=3;k++){const pts=[];for(let i=0;i<=16;i++){const t=i/16;pts.push(V(-.9+1.8*t,Math.sin(t*Math.PI)*k*.12,0));}const f=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.008,6),new THREE.MeshBasicMaterial({color:0x6f8a5a,transparent:true,opacity:0}));f.userData.noEdge=1;fibers.add(f);}
const SCH=[[-.26,-.22,.7],[.2,.16,-.9],[-.06,.28,1.4],[.26,-.26,.3]],YIc=[-.42,-.14,.14,.42],LC=[.42,.42,.3,.3],CC3=[0xd9452e,0xd9452e,0x2f73c9,0x2f73c9];
const chrom=SCH.map((s,i)=>[-1,1].map(()=>{const g=new THREE.Group();const m=KIT.mat(CC3[i],{roughness:.4});[-1,1].forEach(e=>{const a=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,LC[i]/2,12),m);a.position.y=e*LC[i]/4;a.userData.e=e;g.add(a);});CM.add(g);return g;}));
function pose3(p){const nu=1-cl(p/.9);nuc.material.opacity=.45*nu;nuc.visible=nu>.02;nucl.visible=nu>.3;
  const sp=cl((p-.6)/.6)*(1-cl((p-3.4)/.5));fibers.children.forEach(f=>f.material.opacity=.85*sp);
  const d=p<2?0:ez(cl(p-2))*.92,c=p<=3?cl(p/.9):1-(p-3)*.6,mv=ez(cl(p-1)),comp=1-.35*cl((p-2.5)/1.5);
  chrom.forEach((pair,i)=>pair.forEach((g,k)=>{const side=k?1:-1;g.visible=p>=.25;const x=SCH[i][0]*(1-mv),y=(SCH[i][1]+(YIc[i]-SCH[i][1])*mv)*comp,rot=SCH[i][2]*(1-mv);const sep=p<2?.05:.05+d;
    g.position.set(x+side*sep,y,.05);g.rotation.z=rot;const b=cl(d/.4)*.5;g.children.forEach(a=>{a.rotation.z=-side*a.userData.e*b;});g.scale.setScalar(.6+.4*cl(c));}));
  const n2=cl((p-3.3)/.7);nn.forEach(m=>m.material.opacity=.35*n2);plate.scale.y=Math.max(.001,cl((p-3.2)/.8));
  const cur=[...STG].reverse().find(s=>p>=s.p-.01)||STG[0];X.txt(sec,'miP',cur.n);}
L.label('نموذج خلية نباتية',V(-1.5,1.95,.2),'');
/* microscope field overlay (svg) */
const O=ov(sec,'قمة جذر البصل تحت المجهر ×400',`<svg viewBox="-190 -190 380 380" width="330" height="330"><defs><clipPath id="miClip3"><circle r="178"/></clipPath></defs><circle r="186" fill="#111"/><g clip-path="url(#miClip3)"><rect x="-190" y="-190" width="380" height="380" fill="#f3ead8"/><g class="miF"></g></g></svg>`);
function drawField(){O.querySelector('.miF').innerHTML=cells.map((o,i)=>{const m=marks[i],st=m&&STG.find(x=>x.id===o.s);return `<g data-c="${i}" style="cursor:pointer" transform="translate(${o.x} ${o.y}) rotate(${o.rot})"><g transform="scale(.25)">${cell(STG.find(x=>x.id===o.s).p)}</g>${m?`<rect x="-37" y="-27" width="74" height="54" rx="6" fill="none" stroke="${st.c}" stroke-width="5"/><circle cx="28" cy="-19" r="9" fill="${st.c}"/>`:''}</g>`;}).join('');
  X.txt(sec,'miN',Object.keys(marks).length+' / '+cells.length);}
O.addEventListener('click',e=>{const g=e.target.closest('[data-c]');if(!g||S.step!==1)return;const i=+g.dataset.c;if(marks[i])return;const o=cells[i],tool=STG.find(x=>x.id===S.tool);
  if(o.s===S.tool){marks[i]=1;P3.click();drawField();if(cells.every((_,j)=>marks[j])){P3.good();S.step=2;toast('صنّفت كل الخلايا في مجال الرؤية.');}}
  else{P3.bad&&P3.bad();toast(`هذه الخلية ليست في ${tool.n}. انظر جيدًا: ${tool.n} — ${tool.tip}`);g.insertAdjacentHTML('beforeend','<rect class="miX" x="-37" y="-27" width="74" height="54" rx="6" fill="none" stroke="#c0392b" stroke-width="6"/>');setTimeout(()=>{const x=g.querySelector('.miX');x&&x.remove();},700);}
  render();renderNB();});
async function goTo(id){if(S.busy)return;const st=STG.find(s=>s.id===id);S.tool=id;sec.$$('[data-a="s"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===id));
  if(S.step===0){S.busy=true;S.seen[id]=1;const p0=S.P,p1=st.p;await L.tw(Math.max(500,Math.abs(p1-p0)*700),q=>{S.P=p0+(p1-p0)*ez(q);pose3(S.P);});S.P=p1;pose3(S.P);S.busy=false;toast(st.n+': '+st.tip);}
  else P3.click();render();}
function startClass(){S.step=1;P3.click();render();toast('اختر الطور من لوحة التحكم، ثم اضغط على الخلايا التي تنتمي إليه في مجال المجهر.');}
function pct(){const inp=sec.$('.zv');const x=parseFloat(inp&&inp.value);const n=cnt(),v=n.inter/cells.length*100;if(isNaN(x)){toast('اكتب النسبة أولًا.');return;}
  if(Math.abs(x-v)<=1){S.pct=v;S.step=3;P3.good();toast(`صحيح: ${Math.round(v)}% تقريبًا.`);}else{P3.bad&&P3.bad();toast('اقسم عدد خلايا الطور البيني على العدد الكلي، ثم اضرب في 100.');}render();renderNB();}
function conc(id){if(id==='inter'){S.conc='inter';S.step=4;P3.good();toast('صحيح: الطور البيني يستغرق أطول زمن لأن معظم الخلايا فيه.');}else{P3.bad&&P3.bad();toast('ارجع إلى جدول العدد: أيّ طور فيه أكبر عدد من الخلايا؟');}render();renderNB();}
function render(){let title,html,c='';const n=cnt();
  if(S.step===0){title='شاهد الأطوار في النموذج';html=`<p class="p3-txt">${hint('mito')} اضغط على كل طور لتراه في النموذج ثلاثي الأبعاد. شاهدت ${Object.keys(S.seen).length} من 5.</p>`;c=Object.keys(S.seen).length>=5?`<button class="p3-b pri" data-a="go">انتقل إلى المجهر ←</button>`:'';}
  else if(S.step===1){const t=STG.find(x=>x.id===S.tool);title='صنّف الخلايا: '+t.n;html=`<p class="p3-txt">${t.tip} اضغط على كل خلية في هذا الطور داخل دائرة المجهر.</p>`;}
  else if(S.step===2){title='احسب نسبة خلايا الطور البيني';html=`<p class="p3-txt">عدد خلايا الطور البيني <b>${n.inter}</b> من أصل <b>${cells.length}</b> خلية. النسبة = (عدد خلايا الطور ÷ العدد الكلي) × 100</p>`;c=numIn('%');}
  else if(S.step===3){title='أيّ الأطوار يستغرق أطول زمن؟';html=`<p class="p3-txt">كلما زاد عدد الخلايا في طور ما، كان زمن هذا الطور أطول.</p>`;c=`<div class="p3-acts" style="flex-direction:column;align-items:stretch">${STG.slice(0,3).map(x=>`<button class="p3-b" data-a="cc" data-v="${x.id}">${x.n}</button>`).join('')}</div>`;}
  else{title='أحسنت!';html=`<p class="p3-ok">معظم الخلايا في الطور البيني، فهو أطول أطوار دورة الخلية؛ والانقسام نفسه يستغرق وقتًا أقصر.</p>`;}
  sec.steps(NAMES,Math.min(3,S.step),title,html);sec.$('.miC').innerHTML=c;}
function renderNB(){const n=cnt(),t=Object.values(n).reduce((a,b)=>a+b,0);sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>الطور</th><th>عدد الخلايا</th><th>النسبة</th></tr></thead><tbody>${STG.map(s=>`<tr><td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${s.c}"></span> ${s.n}</td><td class="n">${t?n[s.id]:'—'}</td><td class="n">${S.step>=3?Math.round(n[s.id]/t*100)+'%':'—'}</td></tr>`).join('')}</tbody></table>`;}
X.side(sec,{s:b=>goTo(b.dataset.v),go:startClass,ck:pct,cc:b=>conc(b.dataset.v)});
pose3(0);drawField();render();renderNB();
};

/* =====================================================================
   استخلاص DNA من الفراولة
   ===================================================================== */
const DNA={};EXP_MODS.dna=DNA;
DNA.init=function(){gm();
const STEPS=[{t:'هرس الفراولة',o:'تحوّلت الفراولة إلى عجينة حمراء.'},{t:'إضافة محلول الاستخلاص',o:'تكوّنت رغوة خفيفة، وصار الخليط سائلاً لزجاً.'},{t:'الترشيح',o:'تجمّع في الأنبوب سائل أحمر، وبقيت البقايا الصلبة على ورق الترشيح.'},
  {t:'إضافة الكحول البارد',o:'تكوّنت طبقتان: كحول عديم اللون في الأعلى، والسائل الأحمر في الأسفل.'},{t:'الانتظار والملاحظة',o:'ظهرت خيوط وكتل بيضاء لزجة عند الحد الفاصل، وصعد بعضها في طبقة الكحول.'},{t:'التقاط DNA',o:'التفّت الخيوط البيضاء اللزجة حول العود الخشبي.'}];
const TOOLS=[{id:'sol',n:'محلول الاستخلاص'},{id:'fun',n:'قمع وورق ترشيح'},{id:'alc',n:'كحول بارد'},{id:'stick',n:'عود خشبي'},{id:'hot',n:'ماء ساخن'}];
const NEED=[null,'sol','fun','alc',null,'stick'];
const WRONG={hot:'الماء الساخن ليس من خطوات هذه التجربة؛ الحرارة قد تكسّر جزيئات DNA.',sol:'محلول الاستخلاص يُضاف إلى الفراولة المهروسة في الكيس.',fun:'الترشيح يأتي بعد إضافة محلول الاستخلاص إلى الكيس.',alc:'الكحول البارد يُضاف بعد الترشيح، على السائل الأحمر في الأنبوب.',stick:'العود الخشبي يُستخدم في النهاية لالتقاط الخيوط البيضاء.'};
const QS={1:{q:'ما دور سائل غسيل الصحون في محلول الاستخلاص؟',o:{mem:'يفكّك أغشية الخلية والنواة فيخرج DNA',col:'يعطي الخليط لونًا',salt:'يجعل DNA يذوب في الكحول'},a:'mem',why:'أغشية الخلية والنواة دهنية، والمنظّف يفكّكها كما يزيل الدهون عن الصحون.'},
  3:{q:'لماذا يُضاف الكحول باردًا ببطء على جدار الأنبوب؟',o:{insol:'لأن DNA لا يذوب في الكحول البارد فيترسّب عند الحد الفاصل',heat:'لتسخين الخليط',mix:'ليختلط الكحول بالسائل الأحمر تمامًا'},a:'insol',why:'نريد طبقة كحول منفصلة فوق السائل، فيترسّب DNA عند الحد الفاصل.'},
  6:{q:'المادة البيضاء اللزجة التي التفّت حول العود هي:',o:{dna:'ملايين جزيئات DNA متجمعة',prot:'بروتين الفراولة فقط',sugar:'سكر الفراولة'},a:'dna',why:'جزيء DNA واحد لا يُرى، لكن ملايين الجزيئات المتجمعة تظهر خيوطًا بيضاء.'}};
const S={k:0,q:null,busy:false,qa:{}};P3.dbg.dna=S;
const NAMES=['اهرس','محلول الاستخلاص','رشّح','الكحول','انتظر','التقط'];
const sec=Y.sec('dna',{grade:'الصف الثالث المتوسط',lesson:'مادة الوراثة DNA',
  hud:`<div class="p3-row">${X.m('الخطوة','dnK',1)}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">الأدوات</h4><div class="x-grid3" style="grid-template-columns:1fr 1fr">${TOOLS.map(t=>`<button class="p3-b" data-a="t" data-v="${t.id}">${t.n}</button>`).join('')}</div>
    <div class="p3-acts"><button class="p3-b pri" data-a="mash">✊ اهرس الفراولة في الكيس</button><button class="p3-b" data-a="wait">⏱ انتظر 5 دقائق</button></div><div class="dnC"></div></div>`,
  report:()=>({rows:STEPS.map((s,i)=>[String(i+1),s.t,S.k>i?s.o:''])})});
const L=new Lab(sec,{target:V(0,.55,.5),dist:a=>Math.max(4.4,7.0/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
/* zip bag with strawberries */
const BAG=V(-1.4,0,.6);
const bag=new THREE.Mesh(RBox(.8,.06,.6,.03),new THREE.MeshPhysicalMaterial({color:0xeef6f8,roughness:.15,transparent:true,opacity:.45,depthWrite:false}));bag.material.userData.glass=1;bag.position.copy(BAG).add(V(0,.04,0));L.add(bag);
const zip=Y.box(.8,.025,.04,0x2e7fbf);zip.position.copy(BAG).add(V(0,.07,-.29));L.add(zip);
const berries=[];for(let i=0;i<3;i++){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.1,20,14),KIT.mat(0xd8202a,{roughness:.4}));b.scale.set(1,1.2,1);b.rotation.z=Math.PI/2;g.add(b);
  const lf=new THREE.Mesh(new THREE.ConeGeometry(.07,.05,6),KIT.mat(0x2f8a2a));lf.rotation.z=-Math.PI/2;lf.position.x=.12;g.add(lf);g.position.copy(BAG).add(V(-.22+i*.22,.1,(i%2)*.1-.05));L.add(g);berries.push(g);}
const mash=new THREE.Mesh(RBox(.7,.05,.5,.02),KIT.mat(0xb01020,{roughness:.6}));mash.position.copy(BAG).add(V(0,.04,0));mash.scale.set(.01,1,.01);L.add(mash);
const foam=Bubbles(60,{op:.9});L.scene.add(foam.mesh);
L.label('كيس بسحّاب فيه فراولة',V(BAG.x,.3,BAG.z+.45),'');
/* test tube in rack, funnel */
const TB=V(.35,0,.4);
const rack=Y.box(.5,.05,.3,0x8a5a2a);rack.position.copy(TB).add(V(0,.32,0));L.add(rack);[-.2,.2].forEach(x=>{const l=Y.box(.04,.32,.3,0x8a5a2a);l.position.copy(TB).add(V(x,.16,0));L.add(l);});
const tt=TestTube(.09,.85);tt.g.position.copy(TB).add(V(0,.02,0));L.add(tt.g);tt.seg(0,0);setCol(tt.lm,0xb01020);tt.lm.userData.see=1;
const alcL=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,1,24),new THREE.MeshStandardMaterial({color:0xf2f8fb,transparent:true,opacity:.55,depthWrite:false}));alcL.material.userData.see=1;alcL.visible=false;tt.g.add(alcL);
const strands=new THREE.Group();tt.g.add(strands);for(let i=0;i<14;i++){const pts=[];let x=(Math.random()-.5)*.08,z=(Math.random()-.5)*.08;for(let j=0;j<6;j++){pts.push(V(x,j*.03,z));x+=(Math.random()-.5)*.03;z+=(Math.random()-.5)*.03;}
  const s=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,.008,6),KIT.mat(0xfafaf2,{roughness:.8}));strands.add(s);}strands.visible=false;
L.label('أنبوب اختبار',V(TB.x,1.1,TB.z),'');
const fun=new THREE.Group();{const cone=new THREE.Mesh(new THREE.ConeGeometry(.2,.26,32,1,true),new THREE.MeshPhysicalMaterial({color:0xe0eef2,roughness:.2,transparent:true,opacity:.55,side:THREE.DoubleSide}));cone.material.userData.glass=1;cone.rotation.x=Math.PI;
  const stem=Y.cyl(.025,.02,.25,0xd8e4e8,12);stem.position.y=-.25;const paper=new THREE.Mesh(new THREE.ConeGeometry(.17,.22,32,1,true),KIT.mat(0xffffff,{side:THREE.DoubleSide,roughness:.9}));paper.rotation.x=Math.PI;paper.position.y=.01;
  const resid=new THREE.Mesh(new THREE.ConeGeometry(.12,.1,24),KIT.mat(0x9a1a20,{roughness:.8}));resid.rotation.x=Math.PI;resid.position.y=-.03;resid.visible=false;fun.add(cone,stem,paper,resid);fun.userData.resid=resid;}
const toolPos={sol:V(-.6,0,1.25),fun:V(-.05,0,1.3),alc:V(.55,0,1.3),stick:V(1.05,0,1.3),hot:V(1.6,0,1.25)};
fun.position.copy(toolPos.fun).add(V(0,.4,0));L.add(fun);
const bottle=(c,lb,cap)=>{const g=new THREE.Group();const b=Y.cyl(.1,.1,.32,c,28);b.position.y=.16;const nk=Y.cyl(.045,.05,.08,c,20);nk.position.y=.36;const cp=Y.cyl(.05,.05,.05,cap,20);cp.position.y=.42;g.add(b,nk,cp);
  const l=P3.card([{t:lb,s:56}],.22,.12,{bd:'#ffffff'});l.position.set(0,.16,.105);g.add(l);castAll(g);return g;};
const sol=bottle(0xbfe3f0,'محلول الاستخلاص',0x2e7fbf);sol.position.copy(toolPos.sol);L.add(sol);
const alc=bottle(0xf2f8fb,'كحول بارد',0x2b5aa8);alc.position.copy(toolPos.alc);L.add(alc);
const hot=bottle(0xf6c9a8,'ماء ساخن',0xd0302a);hot.position.copy(toolPos.hot);L.add(hot);
const stick=Y.cyl(.015,.015,.6,0xc9a36b,10);stick.position.copy(toolPos.stick).add(V(0,.3,0));L.add(stick);
const TM={sol,fun,alc,stick,hot};TOOLS.forEach(t=>{L.onTap(TM[t.id],()=>use(t.id));L.label(t.n,toolPos[t.id].clone().add(V(0,.75,0)),'');});
const ice=new THREE.Group();for(let i=0;i<5;i++){const c=new THREE.Mesh(RBox(.07,.06,.07,.01),new THREE.MeshPhysicalMaterial({color:0xe8f6ff,roughness:.1,clearcoat:1}));c.position.set((i-2)*.05,.02,.13);ice.add(c);}ice.position.copy(toolPos.alc);L.add(ice);
P3.loop(L,(dt,t)=>foam.update(dt,t));
async function doMash(){if(S.busy||S.k!==0||S.q)return;S.busy=true;sync();L.focus(V(BAG.x,1.4,BAG.z+1.4),V(BAG.x,0,BAG.z),700);
  for(let r=0;r<4;r++){await L.tw(260,q=>{bag.scale.y=1-.5*Math.sin(q*Math.PI);});P3.noise(.15,.3,600,.4);}
  await L.tw(900,q=>{berries.forEach(b=>b.scale.set(1+q*.6,1-q*.8,1+q*.6));mash.scale.set(q,1,q);});berries.forEach(b=>b.visible=false);done();}
async function use(id){if(S.busy||S.q)return;const need=NEED[S.k];if(id!==need){P3.bad&&P3.bad();toast(S.k===0?'ابدأ بهرس الفراولة في الكيس.':S.k===4?'انتظر قليلًا ولاحظ ما يحدث.':WRONG[id]);return;}
  S.busy=true;sync();const o=TM[id],h=toolPos[id].clone().add(id==='fun'?V(0,.4,0):id==='stick'?V(0,.3,0):V(0,0,0));
  if(id==='sol'){await L.arc(o,BAG.clone().add(V(.1,.55,0)),800,.6);await L.tw(400,q=>o.rotation.z=q*2);for(let i=0;i<40;i++)foam.spawn(BAG.x+(Math.random()-.5)*.6,BAG.y+.08,BAG.z+(Math.random()-.5)*.4,.012+Math.random()*.01,BAG.y+.14,.03);
    await L.tw(900,q=>mash.material.color.copy($lc(0xb01020)).lerp($lc(0xd84050),q*.5));await L.tw(400,q=>o.rotation.z=2*(1-q));await L.arc(o,h,700,.6);}
  else if(id==='fun'){await L.arc(fun,TB.clone().add(V(0,1.12,0)),800,.5);await L.arc(bag,TB.clone().add(V(-.15,1.45,0)),700,.4);mash.visible=false;bag.rotation.z=-1;fun.userData.resid.visible=true;foam.clear();
    await L.tw(1800,q=>tt.seg(0,.32*q));bag.rotation.z=0;bag.visible=false;await L.arc(fun,h,700,.5);}
  else if(id==='alc'){await L.arc(alc,TB.clone().add(V(.18,1.15,0)),800,.5);await L.tw(400,q=>alc.rotation.z=q*2.2);alcL.visible=true;await L.tw(1600,q=>{alcL.scale.y=Math.max(.001,.28*q);alcL.position.y=.34+.14*q;});await L.tw(400,q=>alc.rotation.z=2.2*(1-q));await L.arc(alc,h,700,.5);}
  else if(id==='stick'){await L.arc(stick,TB.clone().add(V(0,1.25,0)),700,.4);await L.tw(900,q=>stick.position.y=TB.y+1.25-.55*q);await L.tw(1400,q=>{stick.rotation.y=q*Math.PI*6;});
    strands.parent.remove(strands);stick.add(strands);strands.position.set(0,-.3,0);strands.scale.setScalar(.8);await L.tw(1000,q=>stick.position.y=TB.y+.7+.6*q);}
  done();}
async function doWait(){if(S.busy||S.k!==4||S.q)return;S.busy=true;sync();strands.visible=true;strands.position.y=.33;strands.scale.setScalar(.01);await L.tw(2400,q=>{strands.scale.setScalar(.01+q);strands.position.y=.3+q*.08;});done();}
function done(){const idx=S.k,s=STEPS[idx];S.k++;S.busy=false;P3.good();toast(s.o);S.q=QS[idx]?idx:(S.k===6&&QS[6]?6:null);sync();render();renderNB();}
sec.$('.p3-side').addEventListener('click',e=>{const b=e.target.closest('[data-qv]');if(!b||!S.q)return;const q=QS[S.q];if(b.dataset.qv===q.a){S.qa[S.q]=1;P3.good();toast('✓ '+q.why);S.q=null;}else{P3.bad&&P3.bad();toast('ليس تمامًا، فكّر مرة أخرى.');}render();});
function render(){let title,html,c='';X.txt(sec,'dnK',Math.min(S.k+1,6)+' / 6');
  if(S.q){const q=QS[S.q];title='سؤال';html=`<p class="p3-txt">${q.q}</p>`;c=`<div class="p3-acts" style="flex-direction:column;align-items:stretch">${Object.entries(q.o).map(([k,v])=>`<button class="p3-b" data-qv="${k}">${v}</button>`).join('')}</div>`;}
  else if(S.k<6){title=STEPS[S.k].t;html=`<p class="p3-txt">${S.k===0?hint('dna'):S.k===4?'اترك الأنبوب 5 دقائق دون تحريك، ولاحظ الحد الفاصل بين الطبقتين.':'اختر الأداة المناسبة لهذه الخطوة (من القائمة أو بالضغط عليها).'}</p>`;}
  else{title='أحسنت! استخلصت DNA';html=`<p class="p3-ok">الخيوط البيضاء اللزجة على العود هي ملايين جزيئات DNA متجمعة من خلايا الفراولة.</p>`;}
  sec.steps(NAMES,Math.min(5,S.k),title,html);sec.$('.dnC').innerHTML=c;}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>#</th><th>الخطوة</th><th>الملاحظة</th></tr></thead><tbody>${STEPS.map((s,i)=>`<tr><td>${i+1}</td><td>${s.t}</td><td>${S.k>i?s.o:'—'}</td></tr>`).join('')}</tbody></table>`;}
function sync(){const b=S.busy||!!S.q;sec.$$('[data-a="t"]').forEach(x=>x.disabled=b||S.k>=6);sec.$('[data-a="mash"]').disabled=b||S.k!==0;sec.$('[data-a="wait"]').disabled=b||S.k!==4;}
X.side(sec,{t:b=>use(b.dataset.v),mash:doMash,wait:doWait});
sync();render();renderNB();
};

/* =====================================================================
   الوراثة المندلية: لون بذور البازلاء
   ===================================================================== */
const MEND={};EXP_MODS.mend=MEND;
MEND.init=function(){gm();
const CROSS=[{id:'p',name:'الآباء: YY × yy',a:'YY',b:'yy',n:60},{id:'f2',name:'الجيل الثاني: Yy × Yy',a:'Yy',b:'Yy',n:200},{id:'tc',name:'التلقيح الاختباري: Yy × yy',a:'Yy',b:'yy',n:120}];
const Q=[{q:'الصفة السائدة في لون بذور البازلاء:',o:{y:'الأصفر',g:'الأخضر'},a:'y'},{q:'الطراز الجيني لأفراد الجيل الأول (YY × yy):',o:{Yy:'Yy',YY:'YY',yy:'yy'},a:'Yy'},
  {q:'النسبة التقريبية (أصفر : أخضر) في الجيل الثاني:',o:{r31:'3 : 1',r11:'1 : 1',r10:'1 : 0'},a:'r31'},{q:'النسبة التقريبية (أصفر : أخضر) في التلقيح الاختباري Yy × yy:',o:{r31:'3 : 1',r11:'1 : 1',r10:'1 : 0'},a:'r11'},
  {q:'احتمال أن تكون البذرة خضراء (yy) من تلقيح Yy × Yy:',o:{p25:'25%',p50:'50%',p75:'75%'},a:'p25'}];
const GT=['YY','Yy','yy'],YC=0xe8c22e,GC=0x5aa33a;
const S={ci:0,step:'ps',cells:[null,null,null,null],res:{},qa:{},qc:false,busy:false};P3.dbg.mend=S;
const cr=()=>CROSS[S.ci];const norm=g=>g[0]==='y'&&g[1]==='Y'?'Yy':g;const truth=()=>{const c=cr();return [0,1].flatMap(i=>[0,1].map(j=>norm(c.b[i]+c.a[j])));};
const sec=Y.sec('mend',{grade:'المرحلة الثانوية',lesson:'الوراثة',
  hud:`<div class="p3-row">${X.m('بذور صفراء','mnY',1)}${X.m('بذور خضراء','mnG')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="mnC"></div></div>`,
  report:()=>({rows:CROSS.map(c=>{const r=S.res[c.id];return [c.name,r?String(r.y):'',r?String(r.g):''];})})});
const L=new Lab(sec,{target:V(-.2,.5,.3),dist:a=>Math.max(5.6,8.8/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
/* pods */
const mkPod=g=>{const grp=new THREE.Group();const shell=new THREE.Mesh(new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),KIT.mat(0x6fa648,{side:THREE.DoubleSide,roughness:.5}));shell.scale.set(.5,.12,.16);shell.rotation.x=Math.PI;grp.add(shell);
  const seeds=[];for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.065,18,12),KIT.mat(0xffffff,{roughness:.4}));s.position.set(-.3+i*.15,-.02,0);grp.add(s);seeds.push(s);}grp.userData.seeds=seeds;castAll(grp);return grp;};
const podA=mkPod(),podB=mkPod();podA.position.set(-1.75,.95,.2);podB.position.set(-1.75,.45,.2);L.add(podA,podB);
const lA=L.label('',V(-1.75,1.2,.2),''),lB=L.label('',V(-1.75,.7,.2),'');
function setPods(){const c=cr();[[podA,c.a,lA,'الأب'],[podB,c.b,lB,'الأم']].forEach(([p,g,l,n])=>{p.userData.seeds.forEach(s=>setCol(s.material,g.includes('Y')?YC:GC));l.textContent=n+': '+g;});}
/* punnett board */
const PB=new THREE.Group();PB.position.set(-.3,.06,.3);L.add(PB);const base=Y.box(1.5,.06,1.5,0xf4f1e6);base.position.y=0;PB.add(base);
const cardM=(t,c)=>{const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle=c;x.fillRect(0,0,256,256);x.strokeStyle='#10302c';x.lineWidth=10;x.strokeRect(5,5,246,246);x.fillStyle='#10302c';x.font='bold 110px "IBM Plex Mono",monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(t,128,136);const tx=new THREE.CanvasTexture(cv);return new THREE.MeshStandardMaterial({map:tx,roughness:.6});};
const tiles=[0,1,2,3].map(k=>{const i=Math.floor(k/2),j=k%2;const m=new THREE.Mesh(new THREE.BoxGeometry(.5,.05,.5),cardM('?','#ffffff'));m.position.set(-.15+j*.55,.06,-.15+i*.55);PB.add(m);L.onTap(m,()=>tapTile(k));return m;});
const gA=[0,1].map(j=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.4,.04,.3),cardM('Y','#ffe0e0'));m.position.set(-.15+j*.55,.05,-.65);PB.add(m);return m;});
const gB=[0,1].map(i=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.3,.04,.4),cardM('y','#dfe9ff'));m.position.set(-.65,.05,-.15+i*.55);PB.add(m);return m;});
L.label('مربع بانيت',V(-.3,.2,1.2),'');
function setBoard(){const c=cr();gA.forEach((m,j)=>{m.material=cardM(c.a[j],'#ffd6d0');});gB.forEach((m,i)=>{m.material=cardM(c.b[i],'#d6e2ff');});
  tiles.forEach((m,k)=>{const g=S.cells[k];m.material=cardM(g||'?',g?(g.includes('Y')?'#fff0a8':'#cfeab8'):'#ffffff');});}
function tapTile(k){if(S.step!=='ps')return;const cur=S.cells[k];S.cells[k]=GT[(GT.indexOf(cur)+1)%3];P3.click();setBoard();}
/* seed tray */
const tray=Y.box(1.5,.06,1.1,0x8a5a2a);tray.position.set(1.4,.03,.3);L.add(tray);L.label('البذور الناتجة',V(1.4,.2,.95),'');
const MAXS=200;const seedIM=new THREE.InstancedMesh(new THREE.SphereGeometry(.04,12,8),KIT.mat(0xffffff,{roughness:.4}),MAXS);for(let k=0;k<MAXS;k++)seedIM.setColorAt(k,new THREE.Color(1,1,1));seedIM.count=0;seedIM.castShadow=true;L.add(seedIM);
const seedPos=[];for(let k=0;k<MAXS;k++){const c=k%20,r=Math.floor(k/20);seedPos.push(V(1.4-.66+c*.07,.1,.3-.42+r*.09));}
let seeds=[];
function showSeeds(n){const d=new THREE.Object3D();seedIM.count=n;for(let k=0;k<n;k++){d.position.copy(seedPos[k]);d.updateMatrix();seedIM.setMatrixAt(k,d.matrix);seedIM.setColorAt(k,$lc(seeds[k]==='Y'?YC:GC));}
  seedIM.instanceMatrix.needsUpdate=true;if(seedIM.instanceColor)seedIM.instanceColor.needsUpdate=true;const y=seeds.slice(0,n).filter(t=>t==='Y').length;X.txt(sec,'mnY',String(y));X.txt(sec,'mnG',String(n-y));}
function chkPS(){const t=truth();if(S.cells.some(x=>!x)){toast('أكمل المربعات الأربعة.');return;}if(S.cells.every((x,k)=>x===t[k])){S.step='grow';P3.good();toast('✓ مربع بانيت صحيح.');}else{P3.bad&&P3.bad();toast('كل مربع يجمع مشيج الأب (أعلى العمود) مع مشيج الأم (بداية الصف).');}render();}
async function grow(){if(S.busy)return;S.busy=true;sync();const c=cr(),R=Math.random;seeds=[];for(let k=0;k<c.n;k++){const g=c.a[R()<.5?0:1]+c.b[R()<.5?0:1];seeds.push(g.includes('Y')?'Y':'g');}
  L.focus(V(1.4,1.6,1.9),V(1.4,.1,.3),800);await L.tw(2400,q=>showSeeds(Math.round(c.n*q)));showSeeds(c.n);const y=seeds.filter(t=>t==='Y').length;S.res[c.id]={y,g:c.n-y};S.step='ratio';S.busy=false;P3.click();sync();render();renderNB();}
function ratio(v){const c=cr(),r=S.res[c.id];const ans=c.id==='p'?'all':c.id==='f2'?'31':'11';
  if(v===ans){S.step='done';P3.good();toast(c.id==='p'?'✓ كل البذور صفراء: الطراز الجيني Yy، والأصفر صفة سائدة تخفي الأخضر.':`✓ النسبة ≈ ${(r.y/Math.max(1,r.g)).toFixed(2)} : 1، وهي قريبة من النسبة المتوقعة ${c.id==='f2'?'3 : 1':'1 : 1'} من مربع بانيت.`);}
  else{P3.bad&&P3.bad();toast('اقسم عدد البذور الصفراء على عدد الخضراء، وقارن.');}render();}
function next(){if(S.ci<2){S.ci++;S.step='ps';S.cells=[null,null,null,null];seeds=[];showSeeds(0);setPods();setBoard();L.home(700);}else S.step='q';render();}
sec.$('.p3-side').addEventListener('click',e=>{const b=e.target.closest('[data-qi]');if(!b)return;S.qa[+b.dataset.qi]=b.dataset.v;S.qc=false;P3.click();render();});
function qc(){S.qc=true;const n=Q.filter((x,i)=>S.qa[i]===x.a).length;toast(n===Q.length?'✓ أحسنت، إجاباتك كلها صحيحة.':n+' من '+Q.length+' صحيحة.');render();}
function render(){const c=cr();let title=c.name,html,h='';const k=S.step==='q'?3:S.ci;
  if(S.step==='ps'){html=`<p class="p3-txt">الأب يعطي أحد الأمشاج <b style="color:#c0392b">${c.a[0]}</b> أو <b style="color:#c0392b">${c.a[1]}</b>، والأم <b style="color:#2f73c9">${c.b[0]}</b> أو <b style="color:#2f73c9">${c.b[1]}</b>. أكمل مربع بانيت بالضغط على كل مربع، ثم تحقّق.</p>`;h=`<button class="p3-b pri" data-a="pc">تحقّق من المربع</button>`;}
  else if(S.step==='grow'){html=`<p class="p3-txt">مربع بانيت يتوقع ${c.id==='p'?'أن تكون كل البذور صفراء (Yy).':c.id==='f2'?'3 صفراء : 1 خضراء.':'1 صفراء : 1 خضراء.'} لقّح النباتات وانظر إلى البذور الناتجة.</p>`;h=`<button class="p3-b pri" data-a="gr">🌱 لقّح واجمع ${c.n} بذرة</button>`;}
  else if(S.step==='ratio'){const r=S.res[c.id];html=`<p class="p3-txt">صفراء: <b>${r.y}</b> — خضراء: <b>${r.g}</b>. ${c.id==='p'?'ماذا تلاحظ؟':'ما النسبة الأقرب (أصفر : أخضر)؟'}</p>`;
    h=c.id==='p'?`<div class="p3-acts"><button class="p3-b" data-a="ra" data-v="all">كل البذور صفراء</button><button class="p3-b" data-a="ra" data-v="mix">صفراء وخضراء</button></div>`:`<div class="p3-acts"><button class="p3-b" data-a="ra" data-v="31">3 : 1</button><button class="p3-b" data-a="ra" data-v="11">1 : 1</button><button class="p3-b" data-a="ra" data-v="10">1 : 0</button></div>`;}
  else if(S.step==='done'){html=`<p class="p3-ok">✓ أحسنت.</p>`;h=`<button class="p3-b pri" data-a="nx">${S.ci<2?'التلقيح التالي':'استنتج'}</button>`;}
  else{title='استنتج';html=`<p class="p3-txt">أجب عن الأسئلة في لوحة التحكم.</p>`;h=Q.map((q,i)=>`<p class="p3-lab" style="margin:8px 0 4px">${i+1}. ${q.q}</p><div class="p3-acts">${Object.entries(q.o).map(([kk,v])=>`<button class="p3-b" data-qi="${i}" data-v="${kk}" aria-pressed="${S.qa[i]===kk}">${v}${S.qc&&S.qa[i]===kk?(kk===q.a?' ✓':' ✗'):''}</button>`).join('')}</div>`).join('')+`<div class="p3-acts"><button class="p3-b pri" data-a="qc">تحقّق</button></div>`;}
  sec.steps(CROSS.map(x=>x.name.split(':')[0]).concat(['استنتج']),k,title,html);sec.$('.mnC').innerHTML=h;sync();}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>التلقيح</th><th>صفراء</th><th>خضراء</th><th>النسبة</th></tr></thead><tbody>${CROSS.map(c=>{const r=S.res[c.id];return `<tr><td>${c.name}</td><td class="n">${r?r.y:'—'}</td><td class="n">${r?r.g:'—'}</td><td class="n">${r?(r.g?(r.y/r.g).toFixed(2)+' : 1':'كلها صفراء'):'—'}</td></tr>`;}).join('')}</tbody></table>`;}
function sync(){sec.$$('.mnC button').forEach(b=>b.disabled=S.busy);}
X.side(sec,{pc:chkPS,gr:grow,ra:b=>ratio(b.dataset.v),nx:next,qc});
setPods();setBoard();render();renderNB();
};

/* =====================================================================
   الدوائر الكهربائية البسيطة
   ===================================================================== */
const CIRC={};EXP_MODS.circ=CIRC;
CIRC.init=function(){gm();
const VB=3.0,RB=6.0,PMAX=(VB/RB)**2*RB;
const BRT={dim:'أخفت',bright:'أسطع',same:'لا يتغير'},OFF={off:'تنطفئ',on:'تبقى مضيئة'},IUP={up:'يزداد',down:'يقل',same:'لا يتغير'};
const MS=[{type:'series',n:2,read:true,intro:'وصّلنا مصباحين على التوالي (في مسار واحد).'},{type:'series',n:3,read:true,pred:{q:'أضفنا مصباحًا ثالثًا على التوالي. ضوء كل مصباح سيصبح:',o:BRT,a:'dim'}},
  {type:'series',n:3,remove:true,pred:{q:'إذا فككت المصباح الأول في دائرة التوالي، فالمصابيح الأخرى:',o:OFF,a:'off'}},{type:'parallel',n:2,read:true,intro:'وصّلنا مصباحين على التوازي (كل مصباح في فرع مستقل).'},
  {type:'parallel',n:3,read:true,pred:{q:'أضفنا مصباحًا ثالثًا على التوازي. ضوء كل مصباح سيصبح:',o:BRT,a:'same'},pred2:{q:'والتيار الكلي الذي يقرؤه الأميتر:',o:IUP,a:'up'}},
  {type:'parallel',n:3,remove:true,pred:{q:'إذا فككت المصباح الأول في دائرة التوازي، فالمصابيح الأخرى:',o:OFF,a:'on'}}];
const S={m:0,step:'close',type:'series',n:2,on:false,removed:false,pred:null,pred2:null,log:[],res:null,busy:false};P3.dbg.circ=S;
function setup(){const M=MS[S.m];if(!M)return;S.type=M.type;S.n=M.n;S.on=false;S.removed=false;S.pred=null;S.pred2=null;S.step=M.pred?'pred':'close';}
function solve(){const n=S.n;if(!S.on)return{I:0,each:Array(n).fill(0)};if(S.type==='series'){if(S.removed)return{I:0,each:Array(n).fill(0)};const I=VB/(n*RB);return{I,each:Array(n).fill(I)};}
  const each=Array.from({length:n},(_,i)=>S.removed&&i===0?0:VB/RB);return{I:each.reduce((a,b)=>a+b,0),each};}
const pw=I=>Math.min(1,I*I*RB/PMAX);const bright=I=>{const p=pw(I);return p<.001?'منطفئ':p>.7?'ساطع':p>.2?'متوسط':'خافت';};
const sec=Y.sec('circ',{grade:'الصف الثالث المتوسط',lesson:'الدوائر الكهربائية',
  hud:`<div class="p3-row">${X.m('الأميتر','ciA',1)}${X.m('نوع التوصيل','ciT')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="ciC"></div></div>`,
  report:()=>({rows:S.log.length?S.log.map((r,i)=>[String(i+1),r.type==='series'?'توالي':'توازي',String(r.n),r.removed?'نعم':'لا',r.I.toFixed(2),r.b.join('، ')]):[['','','','','','']]})});
const L=new Lab(sec,{target:V(0,.4,.4),dist:a=>Math.max(4.4,7.0/a),exposure:.9});buildRoom(L);
const toast=m=>L.toast(m);
const board=Y.box(4.4,.06,2.2,0xc89a62,{roughness:.7});board.position.set(0,.03,.3);L.add(board);
const BY=.06;
const bat=new THREE.Group();{const b=Y.cyl(.12,.12,.55,0x2b3036,28);b.rotation.z=Math.PI/2;b.position.y=.12;const t=Y.cyl(.12,.12,.12,0xd0a020,28);t.rotation.z=Math.PI/2;t.position.set(.2,.12,0);const tip=Y.cyl(.04,.04,.05,0xb9c0c4,12,{metalness:.8});tip.rotation.z=Math.PI/2;tip.position.set(.3,.12,0);bat.add(b,t,tip);
  const l=P3.card([{t:'3V',s:110}],.2,.1,{bd:'#ffffff'});l.position.set(-.08,.12,.125);bat.add(l);castAll(bat);}
bat.position.set(-1.6,BY,1.15);L.add(bat);L.label('البطارية',V(-1.6,.45,1.15),'');
const sw=new THREE.Group();{const b=Y.box(.4,.05,.2,0x2b3036);b.position.y=.025;sw.add(b);const lev=Y.box(.34,.025,.05,0xb9c0c4,{metalness:.8});lev.geometry.translate(.17,0,0);lev.position.set(-.17,.08,0);sw.add(lev);sw.userData.lev=lev;castAll(sw);}
sw.position.set(-.3,BY,1.15);L.add(sw);L.label('المفتاح',V(-.3,.4,1.15),'');L.onTap(sw,()=>toggle());
const am=new THREE.Group();{const b=Y.box(.5,.3,.3,0xf0f0ee,{phys:true});b.position.y=.15;am.add(b);castAll(am);}am.position.set(1.0,BY,1.15);L.add(am);
const lcd=KIT.lcd(.4,.14);lcd.m.position.set(1.0,BY+.17,1.305);L.add(lcd.m);lcd.set('0.00 A');L.label('الأميتر',V(1.0,.6,1.15),'');

let wires=[],bulbs=[];
function mkBulb(){const g=new THREE.Group();const base=Y.cyl(.1,.12,.08,0x2b3036,20);base.position.y=.04;const sk=Y.cyl(.05,.05,.1,0xb9c0c4,16,{metalness:.8});sk.position.y=.13;
  const glass=new THREE.Mesh(new THREE.SphereGeometry(.12,24,16),new THREE.MeshStandardMaterial({color:0xd8d8d0,emissive:0xff9a00,emissiveIntensity:0,transparent:true,opacity:.95}));glass.position.y=.28;glass.material.userData.see=1;
  const fil=new THREE.Mesh(new THREE.TorusGeometry(.03,.006,6,16),new THREE.MeshBasicMaterial({color:0x553311}));fil.position.y=.28;const lt=new THREE.PointLight(0xffd27a,0,1.6);lt.position.y=.3;
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:P3.glowTex(),color:0xffb020,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));halo.position.y=.28;halo.scale.setScalar(.7);const top=new THREE.Group();top.add(sk,glass,fil,lt,halo);g.add(base,top);g.userData={glass,fil,lt,top,halo};castAll(g);return g;}
const route=pts=>tube(pts.map(p=>V(p[0],BY+.03,p[1])),.02,0xa01010);
function build(){wires.forEach(w=>L.scene.remove(w));bulbs.forEach(b=>L.scene.remove(b));wires=[];bulbs=[];const n=S.n,ser=S.type==='series';
  const xs=Array.from({length:n},(_,i)=>(ser?1.0:.9)*((n-1)/2-i));
  xs.forEach((x,i)=>{const b=mkBulb();b.position.set(x,BY,ser?-.2:-.45);L.scene.add(b);bulbs.push(b);if(i===0)L.onTap(b,()=>rm());});
  const add=pts=>{const w=route(pts);L.scene.add(w);wires.push(w);};
  add([[-1.3,1.15],[-.5,1.15]]);add([[-.1,1.15],[.75,1.15]]);add([[1.25,1.15],[1.9,1.15]]);add([[-1.9,1.15],[-1.95,1.15]]);
  if(ser){add([[1.9,1.15],[1.9,-.2],[xs[0]+.13,-.2]]);for(let i=0;i<n-1;i++)add([[xs[i]-.13,-.2],[xs[i+1]+.13,-.2]]);add([[xs[n-1]-.13,-.2],[-1.95,-.2],[-1.95,1.15]]);}
  else{add([[1.9,1.15],[1.9,-.7],[Math.min(...xs)-.06,-.7]]);add([[-1.95,1.15],[-1.95,-.2],[Math.max(...xs)+.06,-.2]]);xs.forEach(x=>{add([[x+.06,-.2],[x+.06,-.4]]);add([[x-.06,-.7],[x-.06,-.5]]);});}
  X.txt(sec,'ciT',ser?'توالي':'توازي');update();}
function update(){const R=solve();bulbs.forEach((b,i)=>{const off=S.removed&&i===0;b.userData.top.position.y=off?.25:0;b.userData.top.rotation.z=off?.5:0;const p=off?0:pw(R.each[i]);b.userData.glass.material.emissiveIntensity=p>0?.35+p*.65:0;b.userData.lt.intensity=p*2.2;b.userData.halo.material.opacity=p>0?.35+.6*p:0;b.userData.halo.scale.setScalar(.35+.6*p);b.userData.fil.material.color.set(p>0?0xffee88:0x553311);});
  sw.userData.lev.rotation.z=S.on?0:.55;lcd.set(R.I.toFixed(2)+' A');X.txt(sec,'ciA',R.I.toFixed(2)+' A');}
function toggle(){if(S.busy)return;if(!(S.step==='close'||S.step==='free'))return;S.on=!S.on;P3.click();update();
  if(S.step==='close'&&S.on){const M=MS[S.m];S.step=M.read?'read':M.remove?'remove':'res';render();}else if(S.step==='free')render();}
function rm(){if(!(S.step==='remove'||S.step==='free'))return;S.removed=!S.removed;P3.click();update();
  if(S.step==='remove'){const M=MS[S.m],others=S.type==='series'?'off':'on',ok=S.pred===M.pred.a;
    S.res={ok,txt:others==='off'?'انطفأت المصابيح الأخرى: في التوالي مسار واحد، فإذا انقطع توقّف التيار في الدائرة كلها.':'بقيت المصابيح الأخرى مضيئة: في التوازي لكل مصباح فرع مستقل، فانقطاع فرع لا يوقف الفروع الأخرى.'};
    addLog();S.step='res';ok?P3.good():(P3.bad&&P3.bad());render();}else render();}
function addLog(){const R=solve();S.log.push({type:S.type,n:S.n,removed:S.removed,I:R.I,b:R.each.map(bright)});renderNB();}
function read(){const M=MS[S.m];addLog();const R=solve();let txt=M.type==='series'?`التيار في التوالي = ${R.I.toFixed(2)} A، ويمر نفسه في كل مصباح.`:`التيار الكلي في التوازي = ${R.I.toFixed(2)} A، ويأخذ كل فرع ${(VB/RB).toFixed(2)} A.`;
  let okp=true;if(M.pred){okp=S.pred===M.pred.a&&(!M.pred2||S.pred2===M.pred2.a);txt+=M.type==='series'?' زاد عدد المصابيح على التوالي فقلّ التيار وأصبح ضوء كل مصباح أخفت.':' بقي ضوء كل مصباح كما هو، وزاد التيار الكلي لأن كل فرع جديد يضيف تيارًا.';}
  S.res={ok:okp,txt,pred:!!M.pred};S.step='res';P3.good();render();}
function next(){S.m++;if(S.m>=MS.length){S.step='free';S.on=false;S.removed=false;}else setup();build();render();}
function pred(k,two){if(two)S.pred2=k;else S.pred=k;P3.click();const M=MS[S.m];if(S.pred&&(!M.pred2||S.pred2)){S.step='close';}render();}
function render(){const M=MS[S.m];let title,html,c='';
  if(S.step==='free'){title='جرّب بحرية';html=`<p class="p3-txt">غيّر نوع التوصيل وعدد المصابيح، وأغلق المفتاح، وفُكّ المصباح الأول، ثم سجّل القراءة.</p>`;
    c=`<div class="p3-acts"><button class="p3-b" data-a="ty" data-v="series" aria-pressed="${S.type==='series'}">توالي</button><button class="p3-b" data-a="ty" data-v="parallel" aria-pressed="${S.type==='parallel'}">توازي</button></div><div class="p3-acts">${[1,2,3].map(n=>`<button class="p3-b" data-a="nn" data-v="${n}" aria-pressed="${S.n===n}">${n} مصباح</button>`).join('')}</div>
      <div class="p3-acts"><button class="p3-b" data-a="sw">⏻ ${S.on?'افتح':'أغلق'} المفتاح</button><button class="p3-b" data-a="rm">${S.removed?'أعد':'فُكّ'} المصباح الأول</button><button class="p3-b pri" data-a="lg">📝 سجّل</button></div>`;}
  else if(S.step==='pred'){title='توقّع أولًا';html=`<p class="p3-txt">${M.pred.q}</p>`;c=`<div class="p3-acts">${Object.entries(M.pred.o).map(([k,v])=>`<button class="p3-b" data-a="pd" data-v="${k}" aria-pressed="${S.pred===k}">${v}</button>`).join('')}</div>`+(M.pred2?`<p class="p3-lab">${M.pred2.q}</p><div class="p3-acts">${Object.entries(M.pred2.o).map(([k,v])=>`<button class="p3-b" data-a="pd2" data-v="${k}" aria-pressed="${S.pred2===k}">${v}</button>`).join('')}</div>`:'');}
  else if(S.step==='close'){title='أغلق المفتاح';html=`<p class="p3-txt">${M.intro||'لاحظ إضاءة المصابيح وقراءة الأميتر.'} اضغط على المفتاح لإغلاق الدائرة.</p>`;c=`<button class="p3-b pri" data-a="sw">⏻ أغلق المفتاح</button>`;}
  else if(S.step==='read'){title='اقرأ الأميتر';html=`<p class="p3-txt">قراءة الأميتر: <b>${solve().I.toFixed(2)} A</b>.</p>`;c=`<button class="p3-b pri" data-a="rd">📝 سجّل القراءة</button>`;}
  else if(S.step==='remove'){title='فُكّ المصباح الأول';html=`<p class="p3-txt">اضغط على المصباح الأول (يمين اللوحة) لفكّه، ولاحظ المصابيح الأخرى.</p>`;c=`<button class="p3-b pri" data-a="rm">فُكّ المصباح الأول</button>`;}
  else{title=(S.res.ok?'✓ ':'')+'النتيجة';html=`<p class="${S.res.ok?'p3-ok':'p3-txt'}">${M.pred?(S.res.ok?'توقّعك صحيح. ':'لم يتحقق توقّعك، لاحظ التفسير. '):''}${S.res.txt}</p>`;c=`<button class="p3-b pri" data-a="nx">${S.m<MS.length-1?'المهمة التالية':'جرّب بحرية'}</button>`;}
  sec.steps(MS.map((_,i)=>'مهمة '+(i+1)),Math.min(S.m,MS.length-1),title,html);sec.$('.ciC').innerHTML=c;}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>#</th><th>التوصيل</th><th>المصابيح</th><th>مفكوك</th><th>التيار</th><th>السطوع</th></tr></thead><tbody>${S.log.length?S.log.map((r,i)=>`<tr><td>${i+1}</td><td>${r.type==='series'?'توالي':'توازي'}</td><td class="n">${r.n}</td><td>${r.removed?'نعم':'لا'}</td><td class="n">${r.I.toFixed(2)} A</td><td>${r.b.join('، ')}</td></tr>`).join(''):'<tr><td colspan="6">—</td></tr>'}</tbody></table>`;}
X.side(sec,{sw:toggle,rm,rd:read,nx:next,pd:b=>pred(b.dataset.v,0),pd2:b=>pred(b.dataset.v,1),lg:()=>{addLog();toast('سُجّلت القراءة في الدفتر.');},
  ty:b=>{S.type=b.dataset.v;S.removed=false;build();render();},nn:b=>{S.n=+b.dataset.v;S.removed=false;build();render();}});
setup();build();render();renderNB();
};

X.reg(['quake','mito','dna','mend','circ']);
})();
