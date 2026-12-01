/* =====================================================================
   المختبر الافتراضي الذكي — تحويل التجارب إلى 3D (٢): الخلية وأنشطتها
   الخلية تحت المجهر · الخاصية الأسموزية · النقل عبر الغشاء · البناء الضوئي · الخميرة
   الشرح والأسئلة وأعمدة التقرير مأخوذة كما هي من النسخة الأصلية (lab2d-content.js)
   إعداد أ. علي البقاشي — مدرسة أبي الدرداء المتوسطة
   ===================================================================== */
(function(){
'use strict';
if(typeof THREE==='undefined'||typeof Lab==='undefined'||!window.P3X||!window.X3||!window.Y3)return;
const {P3,G,gm,TestTube,Bubbles,setCol,$lc,hex6,clamp}=window.P3X;const {X}=window.X3;const Y=window.Y3;
const CC=window.L2C||{};
const hint=id=>CC[id]?CC[id].hint:'';
const rnd=seed=>{let s=seed;return()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};};
const css=document.createElement('style');css.textContent=`
.y-ov{position:absolute;top:10px;right:10px;z-index:3;background:#0b1a18;border-radius:16px;border:2px solid #2a4a44;padding:8px;color:#e9fff7;font-weight:800;font-size:.9rem;text-align:center}
.y-ov canvas{display:block;width:250px;height:250px;border-radius:50%}
.y-ov .c{margin-top:6px;font-size:.85rem}.y-ov .c.ok{color:#7dffb8}
@media (max-width:880px){.y-ov canvas{width:170px;height:170px}.y-ov{font-size:.78rem}}
.lbl.y-hide{display:none!important}.lbl.y-num{direction:ltr;unicode-bidi:isolate}.y-cls td{padding:4px}.y-cls select{font:inherit;font-weight:700;padding:4px 6px;border-radius:8px}`;document.head.appendChild(css);
const eye=(sec,title)=>{const d=document.createElement('div');d.className='y-ov';d.innerHTML=`<div>${title}</div><canvas width="500" height="500"></canvas><div class="c"></div>`;sec.$('.p3-stage').appendChild(d);
  return {el:d,c:d.querySelector('canvas'),x:d.querySelector('canvas').getContext('2d'),cap:d.querySelector('.c')};};
const vign=(c,W,H)=>{const g=c.createRadialGradient(W/2,H/2,W*.36,W/2,H/2,W*.52);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.94)');c.fillStyle=g;c.fillRect(0,0,W,H);};

/* =====================================================================
   الخلية تحت المجهر
   ===================================================================== */
const CELLM={};EXP_MODS.cellm=CELLM;
CELLM.init=function(){gm();
const SL=[
  {id:'onion',name:'قشرة البصل (صبغة اليود)',short:'قشرة البصل',ans:{wall:'y',chl:'n',type:'plant'},col:0xe8d7a8},
  {id:'cheek',name:'خلايا بطانة الخد (أزرق الميثيلين)',short:'بطانة الخد',ans:{wall:'n',chl:'n',type:'animal'},col:0x8fb0e0},
  {id:'elodea',name:'ورقة نبات الإيلوديا',short:'ورقة الإيلوديا',ans:{wall:'y',chl:'y',type:'plant'},col:0x7fbf5a}];
const OBJ=[{m:4,tot:40,z:1,c:0xd9452e},{m:10,tot:100,z:2.5,c:0xe0a21f},{m:40,tot:400,z:10,c:0x2f73c9}];
const QS=[{k:'wall',q:'هل للخلايا جدار خلوي (حدود سميكة منتظمة)؟',o:{y:'نعم',n:'لا'}},{k:'chl',q:'هل ترى بلاستيدات خضراء؟',o:{y:'نعم',n:'لا'}},{k:'type',q:'نوع الخلايا:',o:{plant:'نباتية',animal:'حيوانية'}}];
const target=[62,48,71];
const S={cur:null,obj:0,focus:0,step:'load',seen:{},ans:{},done:{},busy:false,magOk:false};SL.forEach(s=>S.ans[s.id]={});P3.dbg.cellm=S;
const NAMES=['ضع الشريحة','اضبط الوضوح','كبّر ×400','لاحظ وصنّف'];
const sec=Y.sec('cellm',{grade:'المرحلة المتوسطة',lesson:'الخلية',
  hud:`<div class="p3-row">${X.m('التكبير الكلي','cmM',1)}${X.m('الشرائح المفحوصة','cmN')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">صندوق الشرائح</h4><div class="x-grid3">${SL.map((s,i)=>`<button class="p3-b" data-a="ld" data-v="${i}">${i+1}. ${s.short}</button>`).join('')}</div></div>
    <div class="p3-box"><h4 class="p3-h">العدسة الشيئية</h4><div class="x-grid3">${OBJ.map((o,i)=>`<button class="p3-b" data-a="ob" data-v="${i}">×${o.m} (الكلي ×${o.tot})</button>`).join('')}</div>
    ${X.rng('ضابط الوضوح','cmF',0,100,1,0,'')}<div class="cmQ"></div></div>`,
  report:()=>({rows:SL.map(s=>[s.name,S.seen[s.id]?'نعم':''])})});
const L=new Lab(sec,{target:V(.1,1.0,.4),dist:a=>Math.max(4.4,6.8/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
/* ---- microscope ---- */
const MX=-.6,MZ=.3;const mic=new THREE.Group();mic.position.set(MX,0,MZ);L.add(mic);
const cream=0xece6d6,dark=0x2a2f36;
const base=Y.box(1.0,.12,1.2,cream,{roughness:.45});base.position.set(0,.06,0);mic.add(base);
const lamp=Y.cyl(.1,.12,.06,0x444a50,28);lamp.position.set(0,.15,.15);mic.add(lamp);
const bulb=new THREE.Mesh(new THREE.CircleGeometry(.08,24),new THREE.MeshBasicMaterial({color:0xfff3c4}));bulb.rotation.x=-Math.PI/2;bulb.position.set(0,.185,.15);mic.add(bulb);
const pillar=Y.box(.22,.9,.24,cream,{roughness:.45});pillar.position.set(0,.55,-.42);mic.add(pillar);
const arm=Y.box(.2,.9,.22,cream,{roughness:.45});arm.position.set(0,1.25,-.3);arm.rotation.x=.35;mic.add(arm);
const stageG=new THREE.Group();mic.add(stageG);
const stage=Y.box(.78,.05,.7,dark,{roughness:.5});stageG.add(stage);
[-.22,.22].forEach(x=>{const cl=Y.box(.14,.012,.08,0xb9c0c4,{metalness:.85,roughness:.3});cl.position.set(x,.03,.12);stageG.add(cl);});
const hole=new THREE.Mesh(new THREE.CircleGeometry(.05,20),new THREE.MeshBasicMaterial({color:0xfff6d0}));hole.rotation.x=-Math.PI/2;hole.position.set(0,.027,.15);stageG.add(hole);
const head=new THREE.Group();head.position.set(0,1.52,.02);mic.add(head);
const turret=new THREE.Group();turret.position.set(0,-.12,.13);head.add(turret);
const disc=Y.cyl(.2,.22,.08,dark,32,{metalness:.5});turret.add(disc);
const objs=OBJ.map((o,i)=>{const g=new THREE.Group();const a=i/3*Math.PI*2;g.position.set(Math.sin(a)*.12,-.04,Math.cos(a)*.12);
  const b=Y.cyl(.045,.035,.16+i*.04,0xc8cdd2,20,{metalness:.85,roughness:.25});b.position.y=-.08-i*.02;const r=Y.cyl(.047,.047,.025,o.c,20);r.position.y=-.03;g.add(b,r);turret.add(g);return g;});
const body=Y.cyl(.08,.1,.4,dark,24,{metalness:.4});body.position.set(0,.12,.06);body.rotation.x=-.45;head.add(body);
const eyep=Y.cyl(.06,.06,.2,0x15181c,24);eyep.position.set(0,.38,.2);eyep.rotation.x=-.45;head.add(eyep);
const knobs=[-1,1].map(s=>{const k=Y.cyl(.12,.12,.06,dark,28,{metalness:.4});k.rotation.z=Math.PI/2;k.position.set(s*.16,.75,-.36);mic.add(k);
  const k2=Y.cyl(.07,.07,.05,0x8e969c,20,{metalness:.8});k2.rotation.z=Math.PI/2;k2.position.set(s*.21,.75,-.36);mic.add(k2);return k;});
L.label('العدسة العينية ×10',V(MX,2.18,MZ+.2),'');L.label('العدسات الشيئية',V(MX-.5,1.35,MZ+.2),'');L.label('ضابط الوضوح',V(MX+.55,.78,MZ-.36),'');L.label('المنصة',V(MX-.55,.62,MZ),'');L.label('مصدر الضوء',V(MX+.45,.18,MZ+.5),'');
/* ---- slides box ---- */
const box=Y.box(1.0,.1,.6,0x6b4b2e,{roughness:.7});box.position.set(1.35,.05,.6);L.add(box);L.label('صندوق الشرائح',V(1.35,.25,.95),'');
const mkSlide=(s,i)=>{const g=new THREE.Group();const gl=new THREE.Mesh(new THREE.BoxGeometry(.5,.012,.16),new THREE.MeshPhysicalMaterial({color:0xdff0f4,roughness:.15,transparent:true,opacity:.75}));gl.material.userData.glass=1;g.add(gl);
  const lab=P3.card([{t:String(i+1),s:150}],.11,.12,{bd:'#ffffff'});lab.rotation.x=-Math.PI/2;lab.position.set(-.18,.008,0);g.add(lab);
  const sp=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.006,24),KIT.mat(s.col,{roughness:.8}));sp.position.set(.05,.009,0);g.add(sp);castAll(g);return g;};
const slides=SL.map((s,i)=>{const g=mkSlide(s,i);g.userData.home=V(1.35,.11,.42+i*.18);g.position.copy(g.userData.home);L.add(g);L.onTap(g,()=>load(i));return g;});
/* ---- eyepiece view ---- */
const E=eye(sec,'ما تراه في العدسة العينية');
const CACHE={};
function specimen(si,oi){const key=si+'_'+oi;if(CACHE[key])return CACHE[key];
  const cv=document.createElement('canvas');cv.width=cv.height=640;const c=cv.getContext('2d'),W=640,H=640;const s=SL[si],z=OBJ[oi].z;
  c.translate(W/2,H/2);c.scale(z,z);c.translate(-W/2,-H/2);const R=rnd(si*977+13);
  const vis=(x,y,w,h)=>{const sx=(x-W/2)*z+W/2,sy=(y-H/2)*z+H/2;return sx+w*z>0&&sx<W&&sy+h*z>0&&sy<H;};
  if(s.id==='onion'){c.fillStyle='#efe0b4';c.fillRect(-W,-H,W*3,H*3);const cw=120,ch=34;
    for(let r=-14;r<30;r++)for(let k=-6;k<12;k++){const off=(r%2)*cw*.45;const x=k*cw+off,y=r*ch;const a=R(),b=R(),d=R();if(!vis(x,y,cw,ch))continue;
      c.fillStyle=`rgba(222,190,120,${.35+a*.25})`;c.strokeStyle='#7a4a12';c.lineWidth=3/Math.sqrt(z);c.beginPath();c.rect(x+2,y+2,cw-4,ch-4);c.fill();c.stroke();
      if(b<.85){c.fillStyle='#5b2e08';c.beginPath();c.ellipse(x+cw*(.3+d*.4),y+ch/2,5,3.6,0,0,7);c.fill();}}}
  else if(s.id==='cheek'){c.fillStyle='#eef3f8';c.fillRect(-W,-H,W*3,H*3);
    for(let k=0;k<70;k++){const x=R()*W*1.2-W*.1,y=R()*H*1.2-H*.1,r=26+R()*16;const pts=[];for(let a=0;a<=12;a++)pts.push(.82+R()*.3);const n1=R(),n2=R();
      if(!vis(x-r,y-r,2*r,2*r))continue;c.fillStyle='rgba(120,160,215,.38)';c.strokeStyle='rgba(40,80,160,.8)';c.lineWidth=1.6/Math.sqrt(z);
      c.beginPath();pts.forEach((q,a)=>{const t=a/12*Math.PI*2;c.lineTo(x+Math.cos(t)*r*q,y+Math.sin(t)*r*q*.85);});c.closePath();c.fill();c.stroke();
      c.fillStyle='#1f3f8a';c.beginPath();c.ellipse(x+(n1-.5)*6,y+(n2-.5)*6,5,4,0,0,7);c.fill();}}
  else{c.fillStyle='#dfeccb';c.fillRect(-W,-H,W*3,H*3);const cw=70,ch=30;
    for(let r=-16;r<36;r++)for(let k=-10;k<20;k++){const off=(r%2)*cw*.5;const x=k*cw+off,y=r*ch;const n=8+Math.floor(R()*5);const q=[];for(let j=0;j<n;j++)q.push([R(),R(),R(),R()]);
      if(!vis(x,y,cw,ch))continue;c.fillStyle='rgba(205,230,170,.6)';c.strokeStyle='#4d6f2a';c.lineWidth=2.2/Math.sqrt(z);c.beginPath();c.rect(x+1.5,y+1.5,cw-3,ch-3);c.fill();c.stroke();
      q.forEach(([a,b,d,e])=>{const edge=a<.5;const px=x+4+b*(cw-8),py=edge?(d<.5?y+5:y+ch-5):y+4+d*(ch-8);c.fillStyle='#2a7020';c.beginPath();c.ellipse(px,py,3.2,2.2,e*3,0,7);c.fill();});}}
  CACHE[key]=cv;return cv;}
const blurOf=()=>S.cur==null?0:Math.abs(S.focus-target[S.cur]+S.obj*4)*.35;
function drawEye(){const c=E.x,W=500,H=500;c.save();c.fillStyle='#f4f1e6';c.fillRect(0,0,W,H);
  if(S.cur==null){c.fillStyle='#555';c.font='800 30px "IBM Plex Sans Arabic",sans-serif';c.textAlign='center';c.fillText('لا توجد شريحة',W/2,H/2);c.restore();E.cap.textContent='ضع شريحة على المنصة';E.cap.className='c';}
  else{const b=blurOf();c.filter=`blur(${Math.min(14,b).toFixed(1)}px)`;c.drawImage(specimen(S.cur,S.obj),0,0,W,H);c.restore();
    c.fillStyle='#222';c.font='800 26px "IBM Plex Mono",monospace';c.textAlign='center';c.fillText('×'+OBJ[S.obj].tot,W/2,H-40);
    const ok=b<1.6;if(ok)S.seen[SL[S.cur].id]=true;E.cap.textContent=ok?'✓ الصورة واضحة':'الصورة غير واضحة: حرّك ضابط الوضوح';E.cap.className='c'+(ok?' ok':'');}
  vign(c,W,H);}
function pose(){stageG.position.set(0,.64+S.focus*.0018,0);turret.rotation.y=-S.obj/3*Math.PI*2;knobs.forEach(k=>k.rotation.x=S.focus*.06);
  X.txt(sec,'cmM','×'+OBJ[S.obj].tot);X.txt(sec,'cmN',Object.keys(S.done).length+' / 3');
  sec.$$('[data-a="ob"]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===S.obj));}
async function load(i){if(S.busy||S.cur===i||S.done[SL[i].id])return;S.busy=true;sync();
  if(S.cur!=null){const o=slides[S.cur];await L.arc(o,o.userData.home,600,.8);}
  S.cur=i;S.obj=0;S.focus=0;sec.$('#cmF').value=0;sec.$('#cmF-o').textContent='0';pose();
  const sl=slides[i];await L.arc(sl,V(MX,.64+.03+.007,MZ+.15),900,1.0);sl.position.y=stageG.position.y+.032;
  S.step='focus';S.busy=false;P3.click();L.focus(V(MX+1.2,1.4,MZ+2.0),V(MX,.9,MZ),800);drawEye();sync();render();}
function setObj(i){if(S.cur==null||S.busy)return;S.obj=i;P3.click();pose();follow();drawEye();check();render();}
function follow(){if(S.cur!=null)slides[S.cur].position.y=stageG.position.y+.032;}
function setFocus(v){S.focus=clamp(v,0,100);pose();follow();drawEye();check();}
function check(){const ok=blurOf()<1.6;
  if(S.step==='focus'&&ok){S.step=S.obj===2?'obs':'mag';P3.good();render();}
  else if(S.step==='mag2'&&S.obj===2&&ok){S.step='obs';P3.good();render();}}
function mag(v){if(v===400){S.magOk=true;S.step='mag2';P3.good();toast('التكبير الكلي = 10 × 40 = 400 مرة.');}else{toast('التكبير الكلي = تكبير العدسة العينية × تكبير العدسة الشيئية.');}render();}
function chk(){const s=SL[S.cur],a=S.ans[s.id],bad=QS.filter(x=>a[x.k]!==s.ans[x.k]);
  if(!bad.length){S.done[s.id]=true;S.step='done';P3.good();toast('✓ '+s.short+': خلايا '+(a.type==='plant'?'نباتية':'حيوانية')+'.');}
  else toast(QS.some(x=>!a[x.k])?'أجب عن الأسئلة الثلاثة.':'انظر مرة أخرى بالتكبير ×400: هل الحدود سميكة منتظمة؟ هل توجد حبيبات خضراء؟');pose();render();renderNB();}
async function next(){if(S.busy)return;S.busy=true;const o=slides[S.cur];await L.arc(o,o.userData.home,700,.8);S.cur=null;S.step='load';S.busy=false;L.home(700);drawEye();sync();render();}
sec.$('.p3-side').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b||S.cur==null)return;S.ans[SL[S.cur].id][b.dataset.q]=b.dataset.v;P3.click();render();});
function render(){const s=S.cur!=null?SL[S.cur]:null;const st=S.step==='load'?0:S.step==='focus'?1:S.step==='mag'||S.step==='mag2'?2:3;let title,html,q='';
  if(S.step==='load'){title='ضع شريحة على المنصة';html=`<p class="p3-txt">اضغط على شريحة في الصندوق (أو اختر من القائمة) لتوضع على منصة المجهر.</p>`;}
  else if(S.step==='focus'){title=s.short+': اضبط الوضوح';html=`<p class="p3-txt">ابدأ بالقوة الصغرى (×40). حرّك ضابط الوضوح حتى تظهر الخلايا بوضوح في دائرة العدسة العينية.</p>`;}
  else if(S.step==='mag'){title='كبّر الصورة';html=`<p class="p3-txt">العدسة العينية ×10 والشيئية الكبرى ×40. ما التكبير الكلي؟</p>`;q=`<div class="p3-acts">${[50,400,4000].map(v=>`<button class="p3-b" data-a="mg" data-v="${v}">${v} مرة</button>`).join('')}</div>`;}
  else if(S.step==='mag2'){title='اختر ×400 وأعد ضبط الوضوح';html=`<p class="p3-txt">أدر العدسة الشيئية إلى ×40 (الكلي ×400)، ثم أعد ضبط الوضوح؛ فعند تغيير العدسة تحتاج غالبًا إلى ضبط بسيط.</p>`;}
  else if(S.step==='obs'){const a=S.ans[s.id];title=s.short+': ماذا ترى؟';html=`<p class="p3-txt">أجب عن الأسئلة في لوحة التحكم ثم اضغط «تحقّق».</p>`;
    q=QS.map(x=>`<p class="p3-lab" style="margin:8px 0 4px">${x.q}</p><div class="p3-acts">${Object.entries(x.o).map(([k,v])=>`<button class="p3-b" data-q="${x.k}" data-v="${k}" aria-pressed="${a[x.k]===k}">${v}</button>`).join('')}</div>`).join('')+`<div class="p3-acts"><button class="p3-b pri" data-a="chk">تحقّق</button></div>`;}
  else{const n=Object.keys(S.done).length;title=s.short+': خلايا '+(S.ans[s.id].type==='plant'?'نباتية':'حيوانية');
    html=n<3?`<p class="p3-ok">✓ إجابة صحيحة. انتقل إلى الشريحة التالية.</p>`:`<p class="p3-ok">أحسنت! الخلايا النباتية لها جدار خلوي وشكل منتظم، وفي الأجزاء الخضراء بلاستيدات خضراء؛ أما الحيوانية فليس لها جدار خلوي ولا بلاستيدات.</p>`;
    if(n<3)q=`<div class="p3-acts"><button class="p3-b pri" data-a="nx">الشريحة التالية</button></div>`;}
  sec.steps(NAMES,st,title,html);sec.$('.cmQ').innerHTML=q;sync();}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>الشريحة</th><th>جدار خلوي</th><th>بلاستيدات</th><th>النوع</th></tr></thead><tbody>${SL.map(s=>{const a=S.ans[s.id],d=S.done[s.id];return `<tr><td>${s.short}</td><td>${d?(a.wall==='y'?'نعم':'لا'):'—'}</td><td>${d?(a.chl==='y'?'نعم':'لا'):'—'}</td><td>${d?(a.type==='plant'?'نباتية':'حيوانية'):'—'}</td></tr>`;}).join('')}</tbody></table>`;}
function sync(){sec.$$('[data-a="ld"]').forEach(b=>{b.disabled=S.busy||!!S.done[SL[+b.dataset.v].id]||(S.cur!=null&&S.step!=='done'&&S.step!=='load');b.setAttribute('aria-pressed',+b.dataset.v===S.cur);});
  sec.$$('[data-a="ob"]').forEach(b=>b.disabled=S.cur==null||S.busy);sec.$('#cmF').disabled=S.cur==null||S.busy;}
X.side(sec,{ld:b=>load(+b.dataset.v),ob:b=>setObj(+b.dataset.v),mg:b=>mag(+b.dataset.v),chk,nx:next});
sec.$('#cmF').addEventListener('input',e=>{sec.$('#cmF-o').textContent=e.target.value;setFocus(+e.target.value);});
pose();drawEye();render();renderNB();
};

/* =====================================================================
   الانتشار والخاصية الأسموزية (شرائح البطاطس)
   ===================================================================== */
const OSMO={};EXP_MODS.osmo=OSMO;
OSMO.init=function(){gm();
const SOLS=[
  {id:'w',name:'ماء مقطر',col:0x8fc8ee,max:9,dir:'in',scale:1.0,cap:'الماء المقطر أقل تركيزًا للمواد الذائبة من سائل الخلية، فيدخل الماء إلى الخلايا بالخاصية الأسموزية، فتنتفخ الفجوة العصارية وتضغط على الجدار الخلوي فتصبح الخلية ممتلئة.'},
  {id:'s1',name:'محلول ملحي 1%',col:0xa9cfe4,max:-1,dir:'none',scale:.9,cap:'تركيز المحلول قريب من تركيز سائل الخلية، فيدخل الماء ويخرج بالقدر نفسه تقريبًا، ولا يتغيّر حجم الخلايا كثيرًا.'},
  {id:'s10',name:'محلول ملحي 10%',col:0xc6dbe6,max:-16,dir:'out',scale:.52,cap:'المحلول الملحي المركز أعلى تركيزًا من سائل الخلية، فيخرج الماء من الخلايا، فتنكمش الفجوة العصارية ويبتعد الغشاء البلازمي عن الجدار الخلوي (البلزمة).'}];
const DIR={in:'دخل الماء إلى الخلايا',none:'لا تغيّر يُذكر',out:'خرج الماء من الخلايا'};
const TAU=25,WAIT=30;const delta=(s,t)=>s.max*(1-Math.exp(-t/TAU));
const S={step:'weigh',cur:-1,clock:0,pred:null,strips:[0,1,2].map(i=>({i,loc:'board',sol:null,m0:Math.round((4.85+Math.random()*.3)*100)/100,m1:null,done:false,read0:false,read1:false})),outK:null,busy:false};P3.dbg.osmo=S;
const NAMES=['الوزن قبل','التوقّع','الانتظار','الوزن بعد','التفسير'];
const sec=Y.sec('osmo',{grade:'ثالث متوسط',lesson:'أنشطة الخلية',
  hud:`<div class="p3-row">${X.m('الميزان','osM',1)}${X.m('الزمن','osT',1)}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="osC"></div></div>`,
  report:()=>({rows:SOLS.map((s,k)=>{const x=S.strips.find(y=>y.sol===k&&y.done);const pc=x?((x.m1-x.m0)/x.m0*100):null;
    return [s.name,x?x.m0.toFixed(2):'',x?x.m1.toFixed(2):'',x?String(WAIT):'',pc==null?'':(pc>3?'صلبة ومنتفخة':pc<-5?'رخوة تنثني بسهولة':'صلابتها لم تتغير كثيرًا')];})})});
const L=new Lab(sec,{target:V(.1,.5,.5),dist:a=>Math.max(5.4,8.6/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
const board=Y.box(1.0,.05,.6,0xc89a62,{roughness:.7});board.position.set(-2.1,.025,.9);L.add(board);L.label('لوح التقطيع',V(-2.1,.2,1.3),'');
const BXs=[-.95,.15,1.25],BR=.32,BH=.75;
const beakers=SOLS.map((s,k)=>{const v=X.vessel(BR,BH,{level:.5,col:s.col,op:.5});v.lm.userData.see=1;v.g.position.set(BXs[k],0,.3);L.add(v.g);
  const c=P3.card([{t:s.name,s:62}],.62,.15,{bd:'#ffffff'});c.position.set(BXs[k],.38,.3+BR+.03);L.add(c);return v;});
const bal=new THREE.Group();{const b=Y.box(.8,.15,.7,0xf0f0ee,{phys:true,roughness:.35});b.position.y=.075;const p=Y.cyl(.28,.28,.025,0xb9c0c4,32,{metalness:.8});p.position.y=.17;bal.add(b,p);castAll(bal);}bal.position.set(2.35,0,.4);L.add(bal);
const lcd=KIT.lcd(.46,.14);lcd.m.position.set(2.35,.09,.76);lcd.m.rotation.x=-.3;L.add(lcd.m);lcd.set('0.00 g');L.label('الميزان الرقمي',V(2.35,.4,.4),'');
/* clock */
const clk=new THREE.Group();{const f=Y.cyl(.3,.3,.06,0xffffff,40);f.rotation.x=Math.PI/2;clk.add(f);const rim=new THREE.Mesh(new THREE.TorusGeometry(.3,.025,10,40),KIT.mat(0x2b3036));clk.add(rim);
  for(let i=0;i<12;i++){const t=Y.box(.015,i%3?.04:.07,.01,0x10302c);const a=i/12*Math.PI*2;t.position.set(Math.sin(a)*.25,Math.cos(a)*.25,.035);t.rotation.z=-a;clk.add(t);}
  const h=Y.box(.02,.22,.012,0xd0302a);h.geometry.translate(0,.1,0);h.position.z=.045;clk.add(h);clk.userData.h=h;const st=Y.box(.04,.5,.04,0x5c666d);st.position.y=-.5;clk.add(st);}
clk.position.set(.15,1.25,-.5);L.add(clk);
const strips=S.strips.map(st=>{const m=new THREE.Mesh(RBox(.42,.07,.12,.02),KIT.mat(0xf1e2ad,{roughness:.6}));m.castShadow=true;m.userData.home=V(-2.35+st.i*.24,.085,.9);m.position.copy(m.userData.home);m.rotation.y=Math.PI/2;L.add(m);L.onTap(m,()=>tapStrip(st));return m;});
const E=eye(sec,'خلايا البطاطس تحت المجهر ×400');E.el.style.display='none';
function scope(k){const s=SOLS[k],c=E.x,W=500,H=500;c.fillStyle='#efe9d8';c.fillRect(0,0,W,H);
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){const x=60+q*120+(r%2?60:0)-30,y=70+r*110;c.fillStyle='#f6f1e3';c.strokeStyle='#6a5530';c.lineWidth=6;c.beginPath();c.roundRect(x-52,y-38,104,76,10);c.fill();c.stroke();
    const sx=s.scale;c.fillStyle='rgba(176,64,128,.6)';c.strokeStyle='rgba(110,25,80,.9)';c.lineWidth=3;c.beginPath();c.roundRect(x-46*sx,y-32*sx,92*sx,64*sx,sx<.7?26:10);c.fill();c.stroke();c.fillStyle='#463c3c';c.beginPath();c.arc(x-20*sx,y,8,0,7);c.fill();}
  vign(c,W,H);E.cap.textContent=s.name;E.cap.className='c ok';}
const size=st=>{if(st.sol==null)return 1;const d=delta(SOLS[st.sol],Math.min(S.clock,WAIT))/100;return 1+d;};
function pose(){S.strips.forEach((st,i)=>{const m=strips[i],z=size(st);m.scale.set(1+(z-1)*1.1,1+(z-1)*3,1+(z-1)*1.1);});clk.userData.h.rotation.z=-S.clock/60*Math.PI*2;X.txt(sec,'osT',S.clock+' min');}
const stripOn=k=>S.strips.find(x=>x.sol===k);
const nextBoard=()=>S.strips.find(x=>x.loc==='board');
async function toBal(st){S.busy=true;sync();const m=strips[st.i];m.rotation.set(0,0,0);await L.arc(m,V(2.35,.2+.04,.4),800,1.0);st.loc='bal';S.cur=st.i;P3.click();
  await L.tw(700,q=>lcd.set((st.m0*q).toFixed(2)+' g'));lcd.set(st.m0.toFixed(2)+' g');X.txt(sec,'osM',st.m0.toFixed(2)+' g');S.step='read0';S.busy=false;render();}
function tapStrip(st){if(S.busy)return;if(S.step==='weigh'&&st.loc==='board')toBal(st);else if(S.step==='out'&&st.loc==='beaker'&&!st.done)takeOut(st);}
function read0(){const st=S.strips[S.cur];st.read0=true;S.step='place';P3.good();toast('كتلة الشريحة '+st.m0.toFixed(2)+' g. ضعها الآن في أحد الكؤوس.');render();renderNB();}
async function place(k){const st=S.strips[S.cur];if(S.busy||stripOn(k))return;S.busy=true;sync();st.sol=k;const m=strips[st.i];lcd.set('0.00 g');X.txt(sec,'osM','—');
  await L.arc(m,V(BXs[k],BH+.25,.3),800,1.0);await L.tw(700,q=>{m.position.y=BH+.25-(BH+.25-.25)*q;m.rotation.z=q*1.2;});st.loc='beaker';P3.splash&&P3.splash();
  S.step=nextBoard()?'weigh':'pred';S.busy=false;render();}
function pred(k){S.pred=k;S.step='wait';P3.click();render();}
async function wait30(){if(S.busy)return;S.busy=true;sync();P3.whoosh();L.focus(V(.15,1.5,3.2),V(.15,.5,.3),800);await L.tw(3600,q=>{S.clock=Math.round(WAIT*q);pose();});S.clock=WAIT;pose();S.step='out';S.busy=false;render();}
async function takeOut(st){if(S.busy)return;S.busy=true;sync();S.outK=st.i;const m=strips[st.i],s=SOLS[st.sol];
  await L.arc(m,V(BXs[st.sol],1.15,.6),700,.6);m.rotation.set(0,0,0);
  const soft=s.max<-5;await L.tw(1400,q=>{m.rotation.z=Math.sin(q*Math.PI*3)*(soft?.55:.04);});m.rotation.z=0;
  toast(soft?'الشريحة رخوة وتنثني بسهولة.':s.max>3?'الشريحة صلبة ومنتفخة.':'صلابة الشريحة لم تتغير كثيرًا.');
  st.m1=Math.round(st.m0*(1+delta(s,WAIT)/100)*100)/100;await L.arc(m,V(2.35,.2+.04,.4),800,.8);st.loc='bal';
  await L.tw(700,q=>lcd.set((st.m1*q).toFixed(2)+' g'));lcd.set(st.m1.toFixed(2)+' g');X.txt(sec,'osM',st.m1.toFixed(2)+' g');S.step='read1';S.busy=false;render();}
function read1(){const st=S.strips[S.outK];st.read1=true;S.step='dir';P3.good();render();renderNB();}
function dir(d){const st=S.strips[S.outK],s=SOLS[st.sol];if(d!==s.dir){toast('قارن الكتلتين: زيادة الكتلة تعني دخول الماء، ونقصها يعني خروجه.');P3.bad&&P3.bad();return;}
  st.done=true;S.step='next';scope(st.sol);E.el.style.display='';P3.good();render();renderNB();}
async function nx(){const st=S.strips[S.outK];E.el.style.display='none';const m=strips[st.i];S.busy=true;await L.arc(m,V(2.95,.03,.95-st.i*.18),600,.5);m.rotation.y=Math.PI/2;st.loc='gone';lcd.set('0.00 g');X.txt(sec,'osM','—');S.busy=false;
  S.step=S.strips.every(x=>x.done)?'done':'out';L.home(600);render();}
function render(){const st=S.cur>=0?S.strips[S.outK!=null&&['read1','dir','next'].includes(S.step)?S.outK:S.cur]:null;const placed=S.strips.filter(x=>x.sol!=null).length,doneN=S.strips.filter(x=>x.done).length;
  const k=['weigh','read0','place'].includes(S.step)?0:S.step==='pred'?1:S.step==='wait'?2:['out','read1'].includes(S.step)?3:4;let title,html,c='';
  switch(S.step){
    case 'weigh':title=placed?'الشريحة التالية':'زن شريحة بطاطس';html=`<p class="p3-txt">اضغط على شريحة على لوح التقطيع لتنتقل إلى الميزان الرقمي. وُضع ${placed} من 3 شرائح.</p>`;c=`<button class="p3-b pri" data-a="wg">⚖ زن الشريحة التالية</button>`;break;
    case 'read0':title='اقرأ كتلة الشريحة';html=`<p class="p3-txt">انظر إلى شاشة الميزان: <b>${st.m0.toFixed(2)} g</b>.</p>`;c=`<button class="p3-b pri" data-a="r0">📝 سجّل الكتلة</button>`;break;
    case 'place':title='ضع الشريحة في محلول';html=`<p class="p3-txt">اختر الكأس الذي توضع فيه الشريحة.</p>`;c=`<div class="p3-acts" style="flex-direction:column;align-items:stretch">${SOLS.map((s,k)=>stripOn(k)?'':`<button class="p3-b" data-a="pl" data-v="${k}">${s.name}</button>`).join('')}</div>`;break;
    case 'pred':title='توقّع قبل الانتظار';html=`<p class="p3-txt">في أيّ محلول تتوقع أن <b>تزداد</b> كتلة الشريحة بعد 30 دقيقة؟</p>`;c=`<div class="p3-acts" style="flex-direction:column;align-items:stretch">${SOLS.map((s,k)=>`<button class="p3-b" data-a="pr" data-v="${k}">${s.name}</button>`).join('')}</div>`;break;
    case 'wait':title='اترك الشرائح في المحاليل';html=`<p class="p3-txt">توقعت: <b>${SOLS[S.pred].name}</b>. مرّر الزمن وراقب حجم الشرائح داخل الكؤوس.</p>`;c=`<button class="p3-b pri" data-a="wt">⏱ مرّر 30 دقيقة</button>`;break;
    case 'out':title='أخرج شريحة وزنها';html=`<p class="p3-txt">مرّت ${S.clock} دقيقة. أخرج شريحة من كأسها لتلاحظ مرونتها ثم تزنها.</p>`;c=`<div class="p3-acts" style="flex-direction:column;align-items:stretch">${SOLS.map((s,k)=>{const x=stripOn(k);return x&&!x.done&&x.loc==='beaker'?`<button class="p3-b" data-a="ot" data-v="${x.i}">${s.name}</button>`:'';}).join('')}</div>`;break;
    case 'read1':title='الكتلة بعد 30 دقيقة — '+SOLS[st.sol].name;html=`<p class="p3-txt">قراءة الميزان: <b>${st.m1.toFixed(2)} g</b>.</p>`;c=`<button class="p3-b pri" data-a="r1">📝 سجّل الكتلة</button>`;break;
    case 'dir':{const dm=st.m1-st.m0;title='ماذا حدث للماء؟';html=`<p class="p3-txt">التغيّر = ${st.m1.toFixed(2)} − ${st.m0.toFixed(2)} = <b>${(dm>=0?'+':'')+dm.toFixed(2)} g</b></p>`;c=`<div class="p3-acts" style="flex-direction:column;align-items:stretch">${Object.entries(DIR).map(([k,v])=>`<button class="p3-b" data-a="dr" data-v="${k}">${v}</button>`).join('')}</div>`;break;}
    case 'next':{const s=SOLS[st.sol];title=s.name+': '+DIR[s.dir];html=`<p class="p3-ok">${s.cap}</p>`;c=`<button class="p3-b pri" data-a="nx">${doneN<3?'الشريحة التالية':'عرض الخلاصة'}</button>`;break;}
    default:{const pr=SOLS[S.pred];title='خلاصة التجربة';html=`<p class="${pr.dir==='in'?'p3-ok':'p3-txt'}">${pr.dir==='in'?'توقّعك كان صحيحًا: زادت الكتلة في الماء المقطر.':'زادت الكتلة في الماء المقطر، لا في '+pr.name+'.'} ينتقل الماء بالخاصية الأسموزية من المحلول الأقل تركيزًا للمواد الذائبة إلى الأعلى تركيزًا، دون أن تبذل الخلية طاقة.</p>`;}}
  sec.steps(NAMES,k,title,html);sec.$('.osC').innerHTML=c;sync();}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>المحلول</th><th>قبل</th><th>بعد</th><th>التغيّر</th><th>اتجاه الماء</th></tr></thead><tbody>${SOLS.map((s,k)=>{const x=stripOn(k);return `<tr><td>${s.name}</td><td class="n">${x&&x.read0?x.m0.toFixed(2):'—'}</td><td class="n">${x&&x.read1?x.m1.toFixed(2):'—'}</td><td class="n" dir="ltr">${x&&x.read1?((x.m1-x.m0>=0?'+':'')+(x.m1-x.m0).toFixed(2)):'—'}</td><td>${x&&x.done?DIR[s.dir]:'—'}</td></tr>`;}).join('')}</tbody></table><p class="x-note">الكتل بوحدة g، والزمن ${WAIT} دقيقة.</p>`;}
function sync(){sec.$$('.osC button').forEach(b=>b.disabled=S.busy);}
X.side(sec,{wg:()=>{const st=nextBoard();if(st&&!S.busy)toBal(st);},r0:read0,pl:b=>place(+b.dataset.v),pr:b=>pred(+b.dataset.v),wt:wait30,ot:b=>takeOut(S.strips[+b.dataset.v]),r1:read1,dr:b=>dir(b.dataset.v),nx});
pose();render();renderNB();
};

/* =====================================================================
   البناء الضوئي في نبات الإيلوديا
   ===================================================================== */
const PHOTO={};EXP_MODS.photo=PHOTO;
PHOTO.init=function(){gm();
const PRED={up:'يزداد',same:'لا يتغيّر',down:'يقل'};
const S={step:'set',d:20,lamp:true,bic:false,trials:[],pred:null,n:0,shown:0,sched:[],t:0,dur:12,busy:false};P3.dbg.photo=S;
const rate=()=>{if(!S.lamp)return 0;const I=Math.pow(10/S.d,2);return 48*I/(I+.25)*(S.bic?1:.4);};
const NAMES=['اضبط','توقّع','عُدّ','سجّل'];
const sec=Y.sec('photo',{grade:'ثالث متوسط',lesson:'أنشطة الخلية',
  hud:`<div class="p3-row">${X.m('عدّاد الفقاعات','phN',1)}${X.m('الزمن','phT',1)}</div><div class="p3-row">${X.m('بُعد المصباح','phD')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4>${X.rng('بُعد المصباح عن النبات','phR',10,50,5,20,' cm')}
    <div class="p3-acts"><button class="p3-b" data-a="lp">💡 المصباح: مضاء</button><button class="p3-b" data-a="bc">🧂 أضف بيكربونات الصوديوم</button></div>
    <div class="phC"></div></div>`,
  report:()=>({rows:S.trials.length?S.trials.map((x,i)=>[String(i+1),String(x.d),x.lamp?'مضاء':'مطفأ',x.bic?'مضافة':'غير مضافة',String(x.n)]):[['','','','','']]})});
const L=new Lab(sec,{target:V(.3,.6,.4),dist:a=>Math.max(5.4,8.4/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
const BX=-1.4,BZ=.4,BR=.42,BH=1.05,WL=.9;
const bk=X.vessel(BR,BH,{level:WL,col:0x9fd0f0,op:.22});bk.lm.userData.see=1;bk.g.position.set(BX,0,BZ);L.add(bk.g);
/* elodea */
const pl=new THREE.Group();pl.position.set(BX,.03,BZ);L.add(pl);
const stemPts=[];for(let i=0;i<=12;i++){const t=i/12;stemPts.push(V(Math.sin(t*3)*.06,t*.78,Math.cos(t*2.3)*.03));}
const stemC=new THREE.CatmullRomCurve3(stemPts);const stem=new THREE.Mesh(new THREE.TubeGeometry(stemC,40,.016,8),KIT.mat(0x3f7a24,{roughness:.6}));pl.add(stem);
const leafG=new THREE.SphereGeometry(1,10,6);const leafM=KIT.mat(0x1f7a1f,{roughness:.55});
for(let i=1;i<24;i++){const t=i/24,p=stemC.getPoint(t);for(let s=0;s<3;s++){const lf=new THREE.Mesh(leafG,leafM);lf.scale.set(.075,.012,.024);const a=s/3*Math.PI*2+i*.7;lf.position.copy(p).add(V(Math.cos(a)*.07,0,Math.sin(a)*.07));lf.rotation.set(0,-a,.5);pl.add(lf);}}
const tip=stemC.getPoint(1).add(pl.position);
L.label('نبات الإيلوديا في الماء',V(BX,BH+.25,BZ),'');
/* ruler + lamp */
const PX=.06,X0=BX+BR+.12;const lampX=d=>X0+d*PX;
const rul=new THREE.Mesh(new THREE.BoxGeometry(55*PX+.1,.02,.16),new THREE.MeshStandardMaterial({map:canvasTex(2048,96,c=>{c.fillStyle='#f6d34a';c.fillRect(0,0,2048,96);c.fillStyle='#10302c';c.strokeStyle='#10302c';c.font='bold 32px "IBM Plex Mono",monospace';c.textAlign='center';
  for(let i=0;i<=55;i++){const x=(.05/(55*PX+.1))*2048+i*(2048*PX/(55*PX+.1));c.lineWidth=i%5?2:4;c.beginPath();c.moveTo(x,0);c.lineTo(x,i%10?(i%5?18:30):40);c.stroke();if(!(i%10))c.fillText(String(i),x,78);}}),roughness:.7}));
rul.position.set(X0+55*PX/2,.01,BZ+.45);L.add(rul);L.label('المسطرة (cm)',V(X0+1.65,.1,BZ+.75),'');
const lampG=new THREE.Group();{const bs=Y.cyl(.16,.18,.05,0x2b3036,28);bs.position.y=.025;const po=Y.cyl(.025,.025,.62,0x8e969c,12,{metalness:.8});po.position.y=.35;
  const sh=new THREE.Mesh(new THREE.ConeGeometry(.2,.26,28,1,true),KIT.mat(0x2f6fbf,{side:THREE.DoubleSide}));sh.rotation.z=Math.PI/2;sh.position.set(-.08,.62,0);
  const bu=new THREE.Mesh(new THREE.SphereGeometry(.075,20,14),new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffdd88,emissiveIntensity:1.4}));bu.position.set(-.13,.62,0);lampG.add(bs,po,sh,bu);lampG.userData.bu=bu;castAll(lampG);}
L.add(lampG);const lt=new THREE.PointLight(0xffe6a8,1.6,3.5);lt.position.set(-.2,.62,0);lampG.add(lt);
const beam=new THREE.Mesh(new THREE.ConeGeometry(.42,1,24,1,true),new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide}));beam.userData.noEdge=1;L.add(beam);
const lpPos=V(0,1.05,BZ);L.label('المصباح',lpPos,'');
/* bicarbonate jar */
const jar=new THREE.Group();{const j=Y.cyl(.12,.12,.28,0xf7f7f2,28);j.position.y=.14;const lid=Y.cyl(.125,.125,.06,0x2e7fbf,28);lid.position.y=.31;jar.add(j,lid);
  const lb=P3.card([{t:'NaHCO₃',s:70}],.22,.1,{bd:'#2e7fbf'});lb.position.set(0,.15,.125);jar.add(lb);castAll(jar);}
jar.position.set(-2.45,0,.9);L.add(jar);L.label('بيكربونات الصوديوم',V(-2.45,.5,.9),'');L.onTap(jar,()=>addBic());
const bub=Bubbles(80,{op:.85});L.scene.add(bub.mesh);const powder=Bubbles(40,{col:0xffffff,op:.9});L.scene.add(powder.mesh);
function pose(){const x=lampX(S.d);lampG.position.set(x,0,BZ);lpPos.set(x,1.05,BZ);
  const a=V(x-.13,.62,BZ),b=tip.clone();const d=a.clone().sub(b);beam.visible=S.lamp;beam.position.copy(a).add(b).multiplyScalar(.5);beam.scale.set(1,d.length(),1);beam.quaternion.setFromUnitVectors(V(0,-1,0),d.clone().normalize().negate());
  lampG.userData.bu.material.emissiveIntensity=S.lamp?1.4:0;lt.intensity=S.lamp?1.6:0;
  X.txt(sec,'phD',S.d+' cm');sec.$('[data-a="lp"]').textContent=S.lamp?'💡 المصباح: مضاء':'⚫ المصباح: مطفأ';}
P3.loop(L,(dt,t)=>{bub.update(dt,t);powder.update(dt,t);for(let i=bub.B.length-1;i>=0;i--)if(bub.B[i].y>=WL-.02)bub.B.splice(i,1);
  if(S.step==='count'){S.t+=dt;while(S.sched.length&&S.t>=S.sched[0]){S.sched.shift();bub.spawn(tip.x+(Math.random()-.5)*.02,tip.y,tip.z,.018+Math.random()*.012,WL,.25);S.shown++;P3.tone(1400,.03,'sine',.04);}
    X.txt(sec,'phN',String(S.shown));X.txt(sec,'phT',Math.min(60,Math.round(S.t/S.dur*60))+' s');
    if(S.t>=S.dur&&!S.sched.length){S.step='read';render();}}});
function setD(v){if(S.step!=='set')return;S.d=v;sec.$('#phR-o').textContent=v+' cm';P3.click();pose();}
function toggle(){if(S.step!=='set')return;S.lamp=!S.lamp;P3.click();pose();}
async function addBic(){if(S.bic||S.step!=='set'||S.busy)return;S.busy=true;sync();const h=jar.position.clone();await L.arc(jar,V(BX+.3,BH+.35,BZ),800,.6);await L.tw(400,q=>jar.rotation.z=q*2.2);
  for(let i=0;i<30;i++)powder.spawn(BX+(Math.random()-.5)*.4,WL-.05,BZ+(Math.random()-.5)*.3,.012,0,-.3);
  await L.tw(1200,()=>{});await L.tw(400,q=>jar.rotation.z=2.2*(1-q));await L.arc(jar,h,700,.6);powder.clear();S.bic=true;S.busy=false;toast('أُضيفت بيكربونات الصوديوم: مصدر لثاني أكسيد الكربون.');sync();render();}
function go(){if(S.step!=='set')return;if(S.trials.length){S.step='pred';render();return;}start();}
function start(){const n=Math.max(0,Math.round(rate()*(.92+Math.random()*.16)));S.n=n;S.shown=0;S.t=0;S.sched=Array.from({length:n},(_,i)=>(i+.2+Math.random()*.6)/Math.max(n,1)*S.dur).sort((a,b)=>a-b);S.step='count';L.focus(V(BX+.9,1.0,BZ+1.8),V(BX,.6,BZ),800);render();}
function pred(k){S.pred=k;P3.click();start();}
function rec(){const prev=S.trials.slice(-1)[0];S.trials.push({d:S.d,lamp:S.lamp,bic:S.bic,n:S.n});
  if(prev&&S.pred){const diff=S.n-prev.n,act=Math.abs(diff)<=2?'same':diff>0?'up':'down';toast(act===S.pred?'✓ توقّعك صحيح.':'لم يتحقق توقّعك — قارن الظروف في المحاولتين.');}
  S.step='res';P3.good();render();renderNB();}
function again(){S.step='set';S.pred=null;bub.clear();X.txt(sec,'phN','0');X.txt(sec,'phT','0 s');L.home(600);render();}
function render(){const prev=S.trials.slice(-1)[0];const k=S.step==='set'?0:S.step==='pred'?1:S.step==='count'?2:3;let title,html,c='';
  if(S.step==='set'){title=S.trials.length?'المحاولة '+(S.trials.length+1)+': غيّر متغيّرًا واحدًا':'اضبط التجربة';html=`<p class="p3-txt">حرّك المصباح على المسطرة لتغيير المسافة بينه وبين النبات${S.trials.length?'، أو أطفئه، أو أضف بيكربونات الصوديوم':''}.</p>`;c=`<button class="p3-b pri" data-a="go">▶ ابدأ العدّ لمدة دقيقة</button>`;}
  else if(S.step==='pred'){title='توقّع قبل العدّ';html=`<p class="p3-txt">المحاولة السابقة: ${prev.d} cm، المصباح ${prev.lamp?'مضاء':'مطفأ'}، ${prev.bic?'مع':'بدون'} بيكربونات ← <b>${prev.n}</b> فقاعة. الآن: ${S.d} cm، المصباح ${S.lamp?'مضاء':'مطفأ'}، ${S.bic?'مع':'بدون'} بيكربونات. عدد الفقاعات سـ:</p>`;c=`<div class="p3-acts">${Object.entries(PRED).map(([k,v])=>`<button class="p3-b" data-a="pd" data-v="${k}">${v}</button>`).join('')}</div>`;}
  else if(S.step==='count'){title='جارٍ العدّ…';html=`<p class="p3-txt">راقب الفقاعات الخارجة من ساق النبات. الزمن مُسرَّع: الدقيقة تمرّ في ${S.dur} ثانية.</p>`;}
  else if(S.step==='read'){title='سجّل النتيجة';html=`<p class="p3-txt">انتهت الدقيقة. عدّاد الفقاعات: <b>${S.n}</b> فقاعة/دقيقة.</p>`;c=`<button class="p3-b pri" data-a="rc">📝 سجّل في الدفتر</button>`;}
  else{const ds=new Set(S.trials.filter(x=>x.lamp).map(x=>x.d));title=S.n+' فقاعة في الدقيقة';html=`<p class="p3-ok">${!S.lamp?'دون ضوء يكاد يتوقف خروج الفقاعات؛ فالنبات يحتاج إلى طاقة الضوء ليقوم بالبناء الضوئي.':'الفقاعات معظمها غاز الأكسجين الناتج من البناء الضوئي؛ وكلما زاد عددها كانت العملية أسرع.'}${ds.size>=3?' لاحظ في الرسم البياني: كلما اقترب المصباح (زادت شدة الضوء) زاد عدد الفقاعات.':' جرّب ثلاث مسافات مختلفة على الأقل لترسم العلاقة.'}</p>`;c=`<button class="p3-b pri" data-a="ag">محاولة جديدة</button>`;}
  sec.steps(NAMES,k,title,html);sec.$('.phC').innerHTML=c;sync();}
function renderNB(){const T=S.trials;const on=T.filter(x=>x.lamp);const ser=[{c:'#2f8a2a',name:'بدون بيكربونات',dots:true,pts:on.filter(x=>!x.bic).map(x=>[x.d,x.n]).sort((a,b)=>a[0]-b[0])},{c:'#2e7fbf',name:'مع بيكربونات',dots:true,pts:on.filter(x=>x.bic).map(x=>[x.d,x.n]).sort((a,b)=>a[0]-b[0])}].filter(s=>s.pts.length);
  sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>#</th><th>المسافة</th><th>المصباح</th><th>البيكربونات</th><th>الفقاعات</th></tr></thead><tbody>${T.length?T.map((x,i)=>`<tr><td>${i+1}</td><td class="n">${x.d} cm</td><td>${x.lamp?'مضاء':'مطفأ'}</td><td>${x.bic?'مضافة':'—'}</td><td class="n">${x.n}</td></tr>`).join(''):'<tr><td colspan="5">—</td></tr>'}</tbody></table>`+
    (ser.length?KIT.chart({w:330,h:190,xl:'المسافة (cm)',yl:'فقاعة/دقيقة',xmin:0,xmax:50,ymin:0,ymax:50,xticks:[0,10,20,30,40,50],series:ser}):'');}
function sync(){const lock=S.step!=='set'||S.busy;sec.$('#phR').disabled=lock;sec.$('[data-a="lp"]').disabled=lock;sec.$('[data-a="bc"]').disabled=lock||S.bic;sec.$$('.phC button').forEach(b=>b.disabled=S.busy);}
X.side(sec,{lp:toggle,bc:addBic,go,pd:b=>pred(b.dataset.v),rc:rec,ag:again});
sec.$('#phR').addEventListener('input',e=>setD(+e.target.value));
pose();render();renderNB();
};

/* =====================================================================
   التنفس الخلوي والتخمر في الخميرة
   ===================================================================== */
const YEAST={};EXP_MODS.yeast=YEAST;
YEAST.init=function(){gm();
const F=[
  {id:'cold',name:'ماء بارد 5°س + سكر',short:'بارد 5°س',lb:'ماء بارد',T:5,sugar:true,rate:.9,ans:'low',water:0x9fd0f0,bal:0xd8402f},
  {id:'warm',name:'ماء دافئ 35°س + سكر',short:'دافئ 35°س',lb:'ماء دافئ',T:35,sugar:true,rate:3.2,ans:'high',water:0x8fc0e0,bal:0x2f73c9},
  {id:'hot',name:'ماء ساخن 70°س + سكر',short:'ساخن 70°س',lb:'ماء ساخن',T:70,sugar:true,rate:0,ans:'none',water:0xe0b48a,bal:0xe0a21f},
  {id:'ctrl',name:'ماء دافئ 35°س بدون سكر (ضابط)',short:'دافئ بدون سكر',lb:'ماء دافئ',T:35,sugar:false,rate:.04,ans:'none',water:0x8fc0e0,bal:0x7b4cc0}];
const ACT={high:'نشاط مرتفع',low:'نشاط منخفض',none:'لا يوجد نشاط'};
const TIMES=[10,20,30,40];
const vol=(f,tm)=>f.rate*tm*(1-tm/400);const circ=v=>{const r=Math.cbrt(3*Math.max(v,0)/(4*Math.PI));return Math.max(9,2*Math.PI*r);};
const S={step:'pred',t:0,at:0,pred:null,C:{},lime:{},act:{},checked:false,busy:false};F.forEach(f=>S.C[f.id]={});P3.dbg.yeast=S;
const NAMES=['توقّع','مرّر الزمن','ماء الجير','فسّر'];
const sec=Y.sec('yeast',{grade:'ثالث متوسط',lesson:'أنشطة الخلية',
  hud:`<div class="p3-row">${X.m('الزمن','ysT',1)}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="ysC"></div></div>`,
  report:()=>({rows:F.map(f=>[f.name,...TIMES.map(tm=>S.C[f.id][tm]!=null?S.C[f.id][tm].toFixed(1):''),S.lime[f.id]==null?'':(S.lime[f.id]?'تعكّر':'بقي صافيًا')])})});
const L=new Lab(sec,{target:V(0,.5,.4),dist:a=>Math.max(5.2,8.4/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
const XS=[-2.1,-.7,.7,2.1];const steam=X.steam(L,50);
const U=F.map((f,i)=>{const x=XS[i];const bath=X.glassBox(1.1,.7,.8);bath.position.set(x,0,.3);L.add(bath);
  const w=new THREE.Mesh(new THREE.BoxGeometry(1.06,.5,.76),G.water(f.water,.7));w.position.set(x,.27,.3);w.material.userData.see=1;w.material.opacity=.38;L.add(w);
  const fl=new THREE.Group();fl.position.set(x,.03,.3);L.add(fl);
  const pts=[[0,0],[.26,0],[.28,.03],[.28,.08],[.1,.42],[.08,.46],[.08,.62],[.095,.64],[.07,.645],[.07,.47],[.09,.43],[.25,.08],[.25,.03],[0,.02]].map(p=>new THREE.Vector2(p[0],p[1]));
  const gl=new THREE.Mesh(new THREE.LatheGeometry(pts,40),G.glass);gl.renderOrder=4;fl.add(gl);
  const lq=new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,.2,32),KIT.mat(f.sugar?0xd8bf8c:0xcdb88f,{roughness:.6}));lq.position.y=.12;lq.material.userData.liq=1;fl.add(lq);
  const foam=new THREE.Mesh(new THREE.CylinderGeometry(.155,.16,.04,32),KIT.mat(0xf6ead0,{roughness:.9}));foam.position.y=.23;foam.scale.y=.01;fl.add(foam);
  const bal=new THREE.Mesh(new THREE.SphereGeometry(1,32,22),KIT.phys(f.bal,{roughness:.35,clearcoat:.6}));bal.castShadow=true;fl.add(bal);
  const neck=Y.cyl(.085,.085,.08,f.bal,24);neck.position.y=.64;fl.add(neck);
  const th=new THREE.Group();{const tb=Y.cyl(.025,.025,.8,0xeef4f6,12);tb.material=new THREE.MeshPhysicalMaterial({color:0xeef4f6,roughness:.2,transparent:true,opacity:.6});tb.material.userData.glass=1;tb.position.y=.4;
    const hT=.08+f.T/80*.6;const red=Y.cyl(.011,.011,hT,0xd0302a,8);red.position.y=.05+hT/2;const blb=new THREE.Mesh(new THREE.SphereGeometry(.03,12,10),KIT.mat(0xd0302a));blb.position.y=.03;th.add(tb,red,blb);}
  th.position.set(x+.4,.05,.45);L.add(th);
  const tc=P3.card([{t:f.T+'°C',s:110}],.3,.14,{bd:'#ffffff'});tc.position.set(x+.4,.95,.47);L.add(tc);
  if(f.T<10)for(let k=0;k<4;k++){const ic=new THREE.Mesh(RBox(.12,.1,.12,.02),new THREE.MeshPhysicalMaterial({color:0xe8f6ff,roughness:.1,clearcoat:1}));ic.position.set(x-.38+k*.17,.5,.3+(k%2?.2:-.2));ic.rotation.y=k;L.add(ic);}
  const c=P3.card([{t:f.lb,s:60},{t:f.sugar?'+ سكر':'بدون سكر (ضابط)',s:44}],.85,.22,{bd:'#ffffff'});c.position.set(x,.18,.3+.42);L.add(c);
  const tape=new THREE.Mesh(new THREE.TorusGeometry(1,.06,8,40),KIT.mat(0xf6d34a));tape.rotation.x=Math.PI/2;tape.visible=false;fl.add(tape);
  const tp=V(x,1.6,.3);const tag=L.label('',tp,'y-hide y-num');tag.style.display='none';
  /* lime-water tube */
  const tt=TestTube(.07,.5);tt.seg(0,.28);setCol(tt.lm,0xeef6f6);tt.g.position.set(x-.32,.0,.85);tt.g.visible=false;L.add(tt.g);
  const pipe=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x,1.0,.3),V(x-.15,1.3,.55),V(x-.32,.75,.85),V(x-.32,.15,.85)]),30,.012,8),KIT.mat(0xd8dde0));pipe.visible=false;L.add(pipe);
  return {f,x,fl,bal,foam,tape,tag,tp,tt,pipe,sq:1};});
const limeL=L.label('ماء الجير',V(XS[0]-.32,.8,.85),'y-hide');
const bubs=Bubbles(120,{op:.8});L.scene.add(bubs.mesh);
function pose(){U.forEach(u=>{const c=circ(vol(u.f,S.at));const R=Math.max(.06,(c/(2*Math.PI))*.07-.05)*u.sq;u.bal.scale.set(R,R*1.15,R);u.bal.position.y=.68+R*1.05;u.foam.scale.y=.01+Math.min(1,vol(u.f,S.at)/60)*2;u.foam.position.y=.23+u.foam.scale.y*.02;});X.txt(sec,'ysT',Math.round(S.at)+' min');}
P3.loop(L,(dt,t)=>{bubs.update(dt,t);U.forEach(u=>{if(Math.random()<u.f.rate*dt*1.5)bubs.spawn(u.x+(Math.random()-.5)*.25,.08,.3+(Math.random()-.5)*.15,.008+Math.random()*.008,.22,.15);});
  for(let i=bubs.B.length-1;i>=0;i--)if(bubs.B[i].y>=.22)bubs.B.splice(i,1);if(Math.random()<dt*6)steam.emit(V(XS[2]+(Math.random()-.5)*.8,.55,.3),.4,.25,.35,.3);steam.tick(dt);});
function pred(id){S.pred=id;S.step='time';P3.click();render();}
async function adv(){if(S.busy||S.t>=40)return;S.busy=true;sync();U.forEach(u=>{u.tape.visible=false;u.tag.classList.add('y-hide');});const t0=S.t,t1=t0+10;
  await L.tw(2600,q=>{S.at=t0+10*q;pose();});S.at=t1;S.t=t1;pose();
  F.forEach(f=>S.C[f.id][t1]=Math.round((circ(vol(f,t1))+(Math.random()-.5)*.3)*10)/10);
  U.forEach(u=>{const R=u.bal.scale.x;u.tape.visible=true;u.tape.scale.set(R*1.02,R*1.02,R*.6);u.tape.position.y=u.bal.position.y;u.tag.classList.remove('y-hide');u.tag.textContent=S.C[u.f.id][t1].toFixed(1)+' cm';});
  U.forEach(u=>u.tp.set(u.x,u.bal.position.y+u.bal.scale.y+.3,.3));
  P3.click();S.busy=false;if(t1>=40)S.step='lime';render();renderNB();}
async function lime(){if(S.busy)return;S.busy=true;sync();U.forEach(u=>{u.tape.visible=false;u.tag.classList.add('y-hide');u.tt.g.visible=true;u.pipe.visible=true;});
  limeL.classList.remove('y-hide');L.focus(V(0,1.6,4.6),V(0,.6,.6),800);
  const pos=F.map(f=>vol(f,40)>15);
  await L.tw(3600,q=>{U.forEach((u,i)=>{const v=vol(u.f,40);if(v>2&&Math.random()<.4)bubs.spawn(u.x-.32+(Math.random()-.5)*.04,.05,.85,.01,.28,.2);
    if(pos[i]){u.tt.lm.color.copy($lc(0xeef6f6)).lerp($lc(0xf2f2ea),q);u.tt.lm.opacity=.45+.5*q;}u.sq=1-.25*q*Math.min(1,v/30);});pose();});
  F.forEach((f,i)=>S.lime[f.id]=pos[i]);S.step='cls';S.busy=false;P3.good();toast('تعكّر ماء الجير في الأنابيب التي وصلها غاز ثاني أكسيد الكربون.');render();renderNB();}
sec.$('.p3-side').addEventListener('change',e=>{const s=e.target.closest('select');if(!s)return;S.act[s.dataset.id]=s.value;S.checked=false;render();});
function chk(){if(F.some(f=>!S.act[f.id])){toast('صنّف القوارير الأربع.');return;}S.checked=true;const ok=F.every(f=>S.act[f.id]===f.ans);if(ok){S.step='done';P3.good();}else toast('راجع: المحيط بعد 40 دقيقة ونتيجة ماء الجير.');render();}
function render(){const k=S.step==='pred'?0:S.step==='time'?1:S.step==='lime'?2:3;let title,html,c='';
  if(S.step==='pred'){title='في كل قارورة: خميرة جافة وماء';html=`<p class="p3-txt">وضعنا بالونًا على فوهة كل قارورة. في أيّ قارورة تتوقع أن <b>ينتفخ البالون أكثر</b>؟</p>`;c=`<div class="p3-acts" style="flex-direction:column;align-items:stretch">${F.map(f=>`<button class="p3-b" data-a="pd" data-v="${f.id}">${f.name}</button>`).join('')}</div>`;}
  else if(S.step==='time'){title='مرّت '+S.t+' دقيقة';html=`<p class="p3-txt">مرّر الزمن 10 دقائق في كل مرة؛ يُقاس محيط كل بالون بشريط القياس ويظهر فوقه.</p>`;c=`<button class="p3-b pri" data-a="ad">⏱ مرّر 10 دقائق</button>`;}
  else if(S.step==='lime'){title='ما الغاز الذي نفخ البالونات؟';html=`<p class="p3-txt">مرّر الغاز من كل بالون في أنبوب فيه <b>ماء الجير</b> الصافي، ولاحظ أيّ الأنابيب يتعكّر.</p>`;c=`<button class="p3-b pri" data-a="lm">🧪 اختبر الغاز بماء الجير</button>`;}
  else{const pr=F.find(f=>f.id===S.pred);title=S.step==='done'?'أحسنت!':'صنّف نشاط الخميرة';
    html=S.step==='done'?`<p class="p3-ok">${pr.id==='warm'?'توقّعك صحيح. ':''}الخميرة تنشط في الماء الدافئ مع السكر وتُطلق غاز ثاني أكسيد الكربون الذي يعكّر ماء الجير؛ والبرودة تبطئها، والحرارة العالية تقتلها، ودون سكر لا تجد غذاءً.</p>`:`<p class="p3-txt">اعتمد على محيط البالون بعد 40 دقيقة ونتيجة ماء الجير.</p>`;
    c=`<table class="p3-t y-cls"><tbody>${F.map(f=>`<tr><td><b>${f.short}</b><br><small>${S.C[f.id][40].toFixed(1)} cm · ${S.lime[f.id]?'تعكّر':'صافٍ'}</small></td><td><select data-id="${f.id}" ${S.step==='done'?'disabled':''}><option value="">اختر</option>${Object.entries(ACT).map(([k,v])=>`<option value="${k}" ${S.act[f.id]===k?'selected':''}>${v}</option>`).join('')}</select>${S.checked&&S.act[f.id]?(S.act[f.id]===f.ans?' ✓':' ✗'):''}</td></tr>`).join('')}</tbody></table>${S.step==='done'?'':'<div class="p3-acts"><button class="p3-b pri" data-a="ck">تحقّق</button></div>'}`;}
  sec.steps(NAMES,k,title,html);sec.$('.ysC').innerHTML=c;sync();}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>القارورة</th>${TIMES.map(t=>`<th>${t} د</th>`).join('')}<th>ماء الجير</th></tr></thead><tbody>${F.map(f=>`<tr><td>${f.short}</td>${TIMES.map(t=>`<td class="n">${S.C[f.id][t]!=null?S.C[f.id][t].toFixed(1):'—'}</td>`).join('')}<td>${S.lime[f.id]==null?'—':S.lime[f.id]?'تعكّر':'صافٍ'}</td></tr>`).join('')}</tbody></table><p class="x-note">محيط البالون بوحدة cm.</p>`+
  (S.t?KIT.chart({w:330,h:190,xl:'الزمن (دقيقة)',yl:'المحيط (cm)',xmin:0,xmax:40,ymin:0,ymax:30,xticks:[0,10,20,30,40],series:F.map(f=>({c:hex6(f.bal),name:f.short,dots:true,pts:TIMES.filter(t=>S.C[f.id][t]!=null).map(t=>[t,S.C[f.id][t]])}))}):'');}
function sync(){sec.$$('.ysC button').forEach(b=>b.disabled=S.busy);}
X.side(sec,{pd:b=>pred(b.dataset.v),ad:adv,lm:lime,ck:chk});
pose();render();renderNB();
};


/* =====================================================================
   النقل عبر الغشاء البلازمي
   ===================================================================== */
const TRANS={};EXP_MODS.trans=TRANS;
TRANS.init=function(){gm();
const MOL=[
  {id:'o2',tx:'O₂',name:'الأكسجين',col:0x0f7fd0,r:.085,out:16,in:3},
  {id:'co2',tx:'CO₂',name:'ثاني أكسيد الكربون',col:0x12955a,r:.09,out:3,in:16},
  {id:'h2o',tx:'H₂O',name:'الماء',col:0x1a3fc0,r:.08,out:16,in:4},
  {id:'na',tx:'Na⁺',name:'أيون الصوديوم',col:0xe08a00,r:.08,out:14,in:5},
  {id:'glc',tx:'C₆H₁₂O₆',name:'الجلوكوز',col:0x7a2fc0,r:.1,out:14,in:3},
  {id:'prot',tx:'بروتين',name:'بروتين كبير',col:0xc8203a,r:.24,out:1,in:0}];
const RT=[{id:'lip',name:'طبقة الدهون',x:-2.25,col:0x9fe3bf},{id:'aqp',name:'قناة الماء',x:-1.35,col:0x3fb0e0},{id:'ion',name:'قناة أيونية',x:-.45,col:0x8a6ae0},
  {id:'glc',name:'ناقل الجلوكوز',x:.45,col:0xd070d0},{id:'pump',name:'مضخة الصوديوم',x:1.35,col:0x2fbf7f},{id:'ves',name:'الحويصلات',x:2.3,col:0xe0607a}];
const PROT=['aqp','ion','glc','pump'];
const MODES=[{id:'diff',name:'الانتشار'},{id:'fac',name:'النقل المُدعَّم'},{id:'act',name:'النقل النشط'},{id:'endo',name:'الإدخال الخلوي (البلعمة)'},{id:'exo',name:'الإخراج الخلوي'}];
const KIND={passive:'نقل سلبي (دون طاقة)',active:'نقل نشط (يستهلك طاقة)'};
const mol=id=>MOL.find(m=>m.id===id),route=id=>RT.find(r=>r.id===id);
const S={m:null,r:null,gate:false,busy:false,phase:'pick',tests:0,last:null,answered:null,atp:0,disc:new Set(),log:[],res:{}};MODES.forEach(m=>S.res[m.id]={done:false});P3.dbg.trans=S;
function rule(m,r){const P='passive',A='active';
  if(m==='o2'||m==='co2'){if(r==='lip')return{ok:1,mode:'diff',kind:P,why:`انتشار بسيط: ${mol(m).name} جزيء صغير غير قطبي يذوب في طبقة الدهون فيعبرها مباشرة من التركيز المرتفع إلى المنخفض دون طاقة.`};
    return{ok:0,why:r==='ves'?'الحويصلات تنقل المواد الكبيرة جدًا فقط.':`هذا الممر بروتين متخصص بمادة أخرى. فكّر: ${mol(m).name} جزيء صغير غير قطبي، فأين يذوب؟`};}
  if(m==='h2o'){if(r==='aqp')return{ok:1,mode:'osmo',kind:P,why:'الخاصية الأسموزية: ينتشر الماء عبر قنوات الماء البروتينية من حيث تركيزه المرتفع إلى المنخفض دون طاقة.'};
    if(r==='lip')return{ok:0,why:'يعبر قليل جدًا من الماء طبقة الدهون وببطء شديد. ابحث عن الممر البروتيني المتخصص بالماء.'};
    return{ok:0,why:r==='ves'?'الحويصلات تنقل المواد الكبيرة جدًا فقط.':'هذا البروتين متخصص بمادة أخرى غير الماء.'};}
  if(m==='na'){if(r==='ion')return S.gate?{ok:1,mode:'fac',kind:P,why:'نقل مُدعَّم: تعبر أيونات الصوديوم المشحونة من خلال قناة بروتينية من التركيز المرتفع (خارج الخلية) إلى المنخفض (داخلها) دون طاقة.'}
      :{ok:0,gate:1,why:'القناة الأيونية مغلقة 🔒. افتح البوابة الأيونية من لوحة التحكم ثم أعد التجربة.'};
    if(r==='pump')return{ok:1,mode:'act',kind:A,why:'نقل نشط: تضخ المضخة البروتينية أيونات الصوديوم من داخل الخلية (تركيز منخفض) إلى خارجها (تركيز مرتفع) عكس اتجاه التركيز، وتستهلك جزيء ATP في كل مرة.'};
    if(r==='lip')return{ok:0,why:'الأيونات مشحونة كهربائيًا فلا تذوب في طبقة الدهون، وتحتاج إلى بروتين.'};
    return{ok:0,why:r==='ves'?'الحويصلات تنقل المواد الكبيرة جدًا فقط.':'هذا البروتين متخصص بمادة أخرى غير الأيونات.'};}
  if(m==='glc'){if(r==='glc')return{ok:1,mode:'fac',kind:P,why:'نقل مُدعَّم: يرتبط الجلوكوز بالبروتين الناقل فيتغيّر شكله وينقله إلى الجهة الأخرى مع اتجاه التركيز دون طاقة.'};
    if(r==='lip')return{ok:0,why:'الجلوكوز جزيء كبير نسبيًا وقطبي، فلا يعبر طبقة الدهون.'};
    return{ok:0,why:r==='ves'?'الحويصلات تنقل المواد الكبيرة جدًا فقط.':'هذا البروتين متخصص بمادة أخرى غير الجلوكوز.'};}
  if(m==='prot'){if(r==='ves')return{ok:1,mode:'endo',kind:A,why:'إدخال خلوي: يحيط الغشاء بالمادة الكبيرة فتتكوّن حويصلة تنفصل داخل الخلية، ويستهلك ذلك طاقة.'};
    return{ok:0,why:'البروتين الكبير أكبر بكثير من أن يمر عبر طبقة الدهون أو أي قناة أو ناقل.'};}
  return{ok:0,why:''};}
const NAMES=['اختر المادة','اختر الطريق','شغّل','فسّر'];
const sec=Y.sec('trans',{grade:'ثالث متوسط',lesson:'أنشطة الخلية',
  hud:`<div class="p3-row">${X.m('خارج الخلية','trO',1)}${X.m('داخل الخلية','trI',1)}${X.m('ATP','trA')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">① اختر المادة</h4><div class="x-grid3">${MOL.map(m=>`<button class="p3-b" data-a="m" data-v="${m.id}"><b style="color:${hex6(m.col)}">${m.tx}</b> ${m.name}</button>`).join('')}</div>
    <div class="p3-acts"><span class="p3-lab">البوابة الأيونية:</span><button class="p3-b" data-a="gt">🔒 مغلقة</button></div></div>
    <div class="p3-box"><h4 class="p3-h">② اختر طريق العبور</h4><div class="x-grid3">${RT.map(r=>`<button class="p3-b" data-a="r" data-v="${r.id}">${r.name}</button>`).join('')}</div>
    <div class="p3-acts"><button class="p3-b pri" data-a="go">▶ شغّل التجربة</button></div><div class="trC"></div></div>`,
  report:()=>({rows:MODES.map(m=>{const r=S.res[m.id];return [m.name,r.done?`${r.ob} ← ${r.oa}`:'',r.done?`${r.ib} ← ${r.ia}`:'',r.done?String(r.atp):''];})})});
const L=new Lab(sec,{target:V(0,1.15,0),dist:a=>Math.max(6.6,10.6/a),exposure:.9});buildRoom(L);
const toast=m=>L.toast(m);
const OY=.25,MT=OY+1.25,MB=OY+.85,MC=OY+1.05,OUT0=MT+.15,OUT1=OY+2.15,IN0=OY+.1,IN1=MB-.15,XL=-2.8,XR=2.8,Z0=-.25,Z1=.25;
/* backdrops */
const bp=(y0,y1,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(XR-XL+.3,y1-y0,.04),KIT.mat(c,{roughness:.9}));m.position.set(0,(y0+y1)/2,-.5);m.receiveShadow=true;L.add(m);return m;};
bp(MT+.02,OUT1+.12,0xbfe3f7);bp(IN0-.08,MB-.02,0xf7e3a6);
const stand=Y.box(XR-XL+.4,OY-.02,1.0,0x2b3036);stand.position.set(0,(OY-.02)/2,0);L.add(stand);
const lo=P3.card([{t:'خارج الخلية',s:70}],.9,.18,{bd:'#ffffff'});lo.position.set(XL-.1,OUT1-.05,-.45);L.add(lo);
const li=P3.card([{t:'داخل الخلية',s:70}],.9,.18,{bd:'#ffffff'});li.position.set(XL-.1,IN0+.12,-.45);L.add(li);
/* membrane */
const lipX=x=>!PROT.some(p=>Math.abs(x-route(p).x)<.26);
const xs=[];for(let x=XL+.07;x<=XR;x+=.13)if(lipX(x))xs.push(x);
const zs=[-.18,.0,.18];const nH=xs.length*zs.length*2;
const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.062,14,10),KIT.mat(0x5fc79a,{roughness:.45}),nH);
const tails=new THREE.InstancedMesh(new THREE.CylinderGeometry(.014,.014,.15,6),KIT.mat(0xd6b676,{roughness:.7}),nH*2);
{const d=new THREE.Object3D();let i=0,j=0;xs.forEach(x=>zs.forEach(z=>{[MT-.03,MB+.03].forEach((y,k)=>{d.position.set(x,y,z);d.rotation.set(0,0,0);d.scale.set(1,1,1);d.updateMatrix();heads.setMatrixAt(i++,d.matrix);
  [-.022,.022].forEach(o=>{d.position.set(x+o,k?y+.1:y-.1,z);d.updateMatrix();tails.setMatrixAt(j++,d.matrix);});});}));}
heads.castShadow=true;L.add(heads);L.add(tails);
L.label('الغشاء البلازمي',V(XL+.3,MT+.35,.3),'');
/* proteins */
const PG={};
const pmat=c=>KIT.mat(c,{roughness:.4});
{const x=route('aqp').x,g=new THREE.Group();[-1,1].forEach(s=>{const c=Y.cyl(.1,.1,.5,0x3fb0e0,20);c.position.set(s*.13,MC,0);g.add(c);});PG.aqp=g;L.add(g);}
{const x=route('ion').x,g=new THREE.Group();const ga=new THREE.Group(),gb=new THREE.Group();[[-1,ga],[1,gb]].forEach(([s,h])=>{const c=Y.cyl(.1,.1,.5,0x8a6ae0,20);c.position.set(s*.13,MC,0);h.add(c);const gate=Y.box(.12,.05,.3,0x5a3ab0);gate.position.set(s*.06,MT+.02,0);h.add(gate);g.add(h);});
  g.userData.ga=ga;g.userData.gb=gb;PG.ion=g;L.add(g);}
{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.5,24,1,false,.4,Math.PI*2-.8),pmat(0xd070d0));b.position.y=MC;b.rotation.y=-Math.PI/2+.0;g.add(b);PG.glc=g;L.add(g);}
{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.24,24,16),pmat(0x2fbf7f));b.scale.set(1,1.15,1);b.position.y=MC;g.add(b);g.userData.b=b;PG.pump=g;L.add(g);
  const at=P3.card([{t:'ATP',s:90}],.26,.12,{bg:'#ffcf5a',bd:'#ffcf5a'});at.position.set(.3,MB-.12,.2);g.add(at);}
PROT.forEach(id=>{PG[id].position.x=route(id).x;PG[id].traverse(o=>{if(o.isMesh)o.castShadow=true;});});
RT.forEach(r=>{const c=P3.card([{t:r.name,s:52}],.78,.15,{bd:hex6(r.col)});c.position.set(r.x,.12,.56);L.add(c);L.onTap(c,()=>pickR(r.id));if(PG[r.id])L.onTap(PG[r.id],()=>pickR(r.id));});
const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.03,10,40),new THREE.MeshBasicMaterial({color:0xe0703f}));ring.position.set(0,MC,.3);ring.visible=false;ring.userData.noEdge=1;L.add(ring);
const xm=P3.card([{t:'✗',s:200,c:'#ffffff'}],.3,.3,{bg:'#c0392b',bd:'#c0392b'});xm.visible=false;L.add(xm);
const atpS=P3.card([{t:'ATP',s:90}],.3,.14,{bg:'#ffcf5a',bd:'#ffcf5a'});atpS.visible=false;L.add(atpS);
/* particles */
let parts=[];const PM={};
const sphere=new THREE.SphereGeometry(1,20,14);
function clearParts(){parts.forEach(p=>L.scene.remove(p.o));parts=[];}
const R=(a,b)=>a+Math.random()*(b-a);
function addP(m,side,pos){const M=mol(m)||{col:0xd04060,r:.06};const o=new THREE.Mesh(sphere,KIT.mat(M.col,{roughness:.35}));o.scale.setScalar(M.r);o.castShadow=true;
  const p={m,side,o,r:M.r,st:'free',v:V(R(-1,1),R(-1,1),R(-1,1)).normalize().multiplyScalar(m==='prot'?.12:.45)};
  o.position.copy(pos||V(R(XL+.2,XR-.2),side>0?R(OUT0+p.r,OUT1-p.r):R(IN0+p.r,IN1-p.r),R(Z0,Z1)));L.scene.add(o);parts.push(p);return p;}
function spawn(m){clearParts();const M=mol(m);for(let i=0;i<M.out;i++)addP(m,1);for(let i=0;i<M.in;i++)addP(m,-1);if(m==='prot')parts[0].o.position.set(route('ves').x-.9,OUT0+.45,0);counts();}
const cnt=()=>({o:parts.filter(p=>p.side>0).length,i:parts.filter(p=>p.side<0).length});
function counts(){const c=cnt();X.txt(sec,'trO',parts.length?String(c.o):'—');X.txt(sec,'trI',parts.length?String(c.i):'—');X.txt(sec,'trA',String(S.atp));}
function pass(p,pts,dur){return new Promise(res=>{p.st='pass';p.pts=pts;p.t=0;p.dur=dur;p.res=res;});}
let run=null,flashT=0;
P3.loop(L,(dt,t)=>{parts.forEach(p=>{if(p.st==='free'){const sp=p.m==='prot'?.12:.45;p.v.add(V(R(-1,1),R(-1,1),R(-1,1)).multiplyScalar(dt*2)).normalize().multiplyScalar(sp);const o=p.o.position;o.addScaledVector(p.v,dt);
      const y0=p.side>0?OUT0+p.r:IN0+p.r,y1=p.side>0?OUT1-p.r:IN1-p.r;
      if(o.x<XL+p.r||o.x>XR-p.r)p.v.x*=-1;if(o.y<y0||o.y>y1)p.v.y*=-1;if(o.z<Z0||o.z>Z1)p.v.z*=-1;o.x=clamp(o.x,XL+p.r,XR-p.r);o.y=clamp(o.y,y0,y1);o.z=clamp(o.z,Z0,Z1);}
    else if(p.st==='pass'){p.t+=dt/p.dur;const n=p.pts.length-1,k=Math.min(n,p.t*n),i=Math.min(n-1,Math.floor(k)),f=k-i,a=p.pts[i],b=p.pts[i+1];const e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2;p.o.position.lerpVectors(a,b,e);
      if(p.t>=1){p.st='free';const r=p.res;p.res=null;r&&r();}}});
  if(run&&run.on)feed(dt);if(flashT>0){flashT-=dt;if(flashT<=0){xm.visible=false;atpS.visible=false;}}
  if(PG.pump.userData.kick>0){PG.pump.userData.kick-=dt;const k=PG.pump.userData.kick;PG.pump.userData.b.scale.set(1+k*.4,1.15-k*.4,1+k*.4);}});
function flashX(x){xm.position.set(x,MT+.45,.35);xm.visible=true;flashT=.7;P3.tone(220,.08,'square',.04);}
function flashA(x){atpS.position.set(x+.35,MB-.25,.4);atpS.visible=true;flashT=.7;P3.click();}
function feed(dt){const r=run;r.acc+=dt;
  if(!r.ok){if(r.acc>.7){r.acc=0;const pool=parts.filter(p=>p.st==='free');if(!pool.length)return;const p=pool[Math.floor(Math.random()*pool.length)];const top=p.side>0;const x=r.sx!=null?r.sx:p.o.position.x;
      const at=V(x,top?MT+.12:MB-.12,0),back=p.o.position.clone();pass(p,[back,at,back],1.0);flashX(x);}return;}
  const iv=r.route==='lip'?.32:r.route==='pump'?.7:r.route==='glc'?.75:.5;if(r.acc<iv||r.busy>=(r.route==='glc'||r.route==='pump'?1:2))return;r.acc=0;
  const c=cnt(),side=r.route==='pump'?-1:(Math.random()<c.o/Math.max(1,c.o+c.i)?1:-1);const pool=parts.filter(p=>p.st==='free'&&p.side===side);if(!pool.length)return;
  let p;if(r.route==='lip'){const cand=pool.filter(q=>lipX(q.o.position.x));if(!cand.length)return;p=cand[Math.floor(Math.random()*cand.length)];}
  else p=pool.reduce((a,b)=>a.o.position.distanceTo(V(r.sx,MC,0))<b.o.position.distanceTo(V(r.sx,MC,0))?a:b);
  const top=side>0,sx=r.route==='lip'?p.o.position.x:r.sx,z=r.route==='lip'?p.o.position.z:0;
  const yIn=top?MT+.1:MB-.1,yOut=top?MB-.1:MT+.1,land=V(sx+R(-.3,.3),top?R(IN0+p.r+.05,IN1-p.r):R(OUT0+p.r,OUT1-p.r-.1),R(Z0,Z1));
  r.busy++;const st=p.o.position.clone();
  pass(p,[st,V(sx,yIn,z)],.35+st.distanceTo(V(sx,yIn,z))*.6).then(()=>{if(r.route==='pump'){S.atp++;flashA(sx);PG.pump.userData.kick=.3;counts();}
    return pass(p,[V(sx,yIn,z),V(sx,MC,z),V(sx,yOut,z),land],.8);}).then(()=>{p.side=top?-1:1;r.busy--;counts();});}
const wait=ms=>L.tw(ms,()=>{});
/* vesicle */
let ves=null;
function shell(cx,cy,frac,inner){if(ves){L.scene.remove(ves);ves.traverse(o=>o.geometry&&o.geometry.dispose());}if(frac<=0){ves=null;return;}
  const g=new THREE.Group();const th=Math.PI*frac;
  const out=new THREE.Mesh(new THREE.SphereGeometry(.38,28,18,0,Math.PI*2,Math.PI-th,th),KIT.mat(0x5fc79a,{roughness:.45,side:THREE.DoubleSide}));
  const inn=new THREE.Mesh(new THREE.SphereGeometry(.28,28,18,0,Math.PI*2,Math.PI-th,th),KIT.mat(0xd6b676,{roughness:.7,side:THREE.DoubleSide}));
  if(inner)out.rotation.x=inn.rotation.x=Math.PI;
  out.material.transparent=true;out.material.opacity=.55;g.add(out,inn);g.position.set(cx,cy,0);L.scene.add(g);ves=g;}
async function endo(){const x0=route('ves').x,p=parts[0];p.st='lock';const s0=p.o.position.clone(),cy=MT+.1;
  await L.tw(1400,q=>p.o.position.lerpVectors(s0,V(x0,cy+.05,0),ease(q)));toast('يمتد الغشاء حول المادة الكبيرة ويحيط بها…');
  await L.tw(1800,q=>shell(x0,cy,q,false));S.atp++;flashA(x0-.4);counts();await wait(300);
  shell(x0,cy,1,false);await L.tw(2000,q=>{const y=cy+(IN0+.4-cy)*ease(q);ves.position.y=y;p.o.position.y=y+.05;if(y<MC)p.side=-1;});p.side=-1;p.st='free';p.o.position.y=IN0+.45;shell(0,0,0);counts();}
async function exo(){const x0=route('ves').x;clearParts();S.atp=0;const cy0=IN0+.4;
  const ps=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const p=addP('exo',-1,V(x0+Math.cos(a)*.13,cy0+Math.sin(a)*.13,0));p.st='lock';p.off=V(Math.cos(a)*.13,Math.sin(a)*.13,0);ps.push(p);}counts();
  toast('حويصلة داخل الخلية تحمل مواد إلى الغشاء…');shell(x0,cy0,1,true);
  await L.tw(2000,q=>{const y=cy0+(MC-cy0)*ease(q);ves.position.y=y;ps.forEach(p=>p.o.position.copy(p.off).add(V(x0,y,0)));});
  S.atp++;flashA(x0-.4);toast('تندمج الحويصلة بالغشاء فتنفتح نحو الخارج…');
  await L.tw(1300,q=>shell(x0,MC,1-q,true));shell(0,0,0);
  const st=ps.map(p=>p.o.position.clone()),tg=ps.map(()=>V(x0+R(-1.4,.3),R(OUT0+.15,OUT1-.15),R(Z0,Z1)));
  await L.tw(1700,q=>ps.forEach((p,i)=>{p.o.position.lerpVectors(st[i],tg[i],ease(q));if(p.o.position.y>MT)p.side=1;}));ps.forEach(p=>{p.side=1;p.st='free';});counts();}
async function go(){if(S.busy||!S.m||!S.r)return;S.busy=true;S.phase='run';S.answered=null;const Rl=rule(S.m,S.r),rt=route(S.r);S.atp=0;spawn(S.m);sync();render();
  const c0=cnt();run={on:true,ok:Rl.ok,route:S.r,sx:S.r==='lip'?null:rt.x,acc:.3,busy:0};P3.click();
  if(Rl.ok&&S.m==='prot'){run.on=false;await endo();}
  else{await wait(Rl.ok?(S.r==='pump'?9000:8500):3600);run.on=false;await new Promise(r=>{const w=()=>parts.some(p=>p.st==='pass')?setTimeout(w,100):r();w();});}
  const c1=cnt();run=null;S.tests++;S.last={m:S.m,r:S.r,R:Rl,ob:c0.o,ib:c0.i,oa:c1.o,ia:c1.i,atp:S.atp};S.log.unshift({m:S.m,r:S.r,ok:Rl.ok});
  if(Rl.ok){S.disc.add(S.m);const md=Rl.mode==='osmo'?null:Rl.mode;if(md)Object.assign(S.res[md],{done:true,ob:c0.o,oa:c1.o,ib:c0.i,ia:c1.i,atp:S.atp});S.phase='ask';P3.good();}else{S.phase='fail';P3.bad&&P3.bad();}
  S.busy=false;counts();sync();render();renderNB();}
async function goExo(){if(S.busy)return;S.busy=true;S.phase='run';sync();render();await exo();S.tests++;
  Object.assign(S.res.exo,{done:true,ob:0,oa:8,ib:8,ia:0,atp:S.atp});S.log.unshift({m:'exo',r:'ves',ok:1});
  S.last={m:'exo',r:'ves',R:{ok:1,mode:'exo',kind:'active',why:'إخراج خلوي: تندمج الحويصلة بالغشاء البلازمي فتُخرج محتوياتها خارج الخلية، ويستهلك ذلك طاقة.'},ob:0,ib:8,oa:8,ia:0,atp:S.atp};
  S.phase='ask';S.answered=null;S.busy=false;P3.good();sync();render();renderNB();}
function pickM(id){if(S.busy)return;S.m=id;S.phase='pick';S.last=null;S.atp=0;spawn(id);P3.click();sync();render();}
function pickR(id){if(S.busy)return;S.r=id;if(S.phase!=='pick'){S.phase='pick';S.last=null;}ring.visible=true;ring.position.x=route(id).x;ring.scale.setScalar(id==='lip'||id==='ves'?1.3:1);P3.click();sync();render();}
function gate(){if(S.busy)return;S.gate=!S.gate;const g=PG.ion.userData;L.tw(400,q=>{const k=S.gate?q:1-q;g.ga.position.x=-k*.08;g.gb.position.x=k*.08;});P3.click();sync();}
function ans(k){if(S.phase!=='ask')return;const ok=k===S.last.R.kind;S.answered={ok};if(ok){S.phase='done';P3.good();}else toast('ليس تمامًا. هل ظهرت جزيئات ATP؟ وهل تحركت المادة مع اتجاه التركيز أم عكسه؟');render();}
function render(){const k=S.phase==='run'?2:['ask','fail','done'].includes(S.phase)?3:S.m?(S.r?2:1):0;let title,html,c='';
  if(S.phase==='run'){title='التجربة تعمل…';html=`<p class="p3-txt">راقب الجزيئات وعدّادات خارج الخلية وداخلها.</p>`;}
  else if(S.last&&S.phase!=='pick'){const Lt=S.last,M=Lt.m==='exo'?{name:'مواد إفرازية'}:mol(Lt.m);
    const res=`<table class="p3-t"><tbody><tr><td>خارج الخلية</td><td class="n" dir="ltr">${Lt.ob} → ${Lt.oa}</td></tr><tr><td>داخل الخلية</td><td class="n" dir="ltr">${Lt.ib} → ${Lt.ia}</td></tr><tr><td>ATP المستهلك</td><td class="n">${Lt.atp}</td></tr></tbody></table>`;
    if(S.phase==='fail'){title='✗ لم تعبر '+M.name+' عبر '+route(Lt.r).name;html=`<p class="p3-txt">${Lt.R.why}</p>`;c=res;}
    else if(S.phase==='ask'){title='✓ عبرت '+M.name+' عبر '+route(Lt.r).name;html=`<p class="p3-txt">ما نوع النقل الذي شاهدته؟</p>`;c=res+`<div class="p3-acts"><button class="p3-b" data-a="k" data-v="passive">نقل سلبي</button><button class="p3-b" data-a="k" data-v="active">نقل نشط</button></div>`;}
    else{title='✓ '+KIND[Lt.R.kind];html=`<p class="p3-ok">${Lt.R.why}</p>`;c=res+(Lt.m==='prot'?`<div class="p3-acts"><button class="p3-b pri" data-a="ex">شاهد العكس: الإخراج الخلوي</button></div>`:'');}}
  else{title=!S.m?'اختر المادة':!S.r?'اختر طريق العبور':'شغّل التجربة';html=`<p class="p3-txt">${hint('trans')}</p><p class="x-note">نفترض وجود فرق في التركيز بين جهتي الغشاء؛ والنموذج يركّز على دخول المادة وخروجها والنفاذية الاختيارية.</p>`;}
  sec.steps(NAMES,k,title,html);sec.$('.trC').innerHTML=c;}
function renderNB(){sec.$('.p3-nb').innerHTML=`<p class="x-note">المواد المكتشفة: ${S.disc.size} من 6 · الاختبارات: ${S.tests}</p><table class="p3-t"><thead><tr><th>المادة</th><th>طريق العبور</th><th>النتيجة</th></tr></thead><tbody>${S.log.length?S.log.slice(0,8).map(x=>`<tr><td>${x.m==='exo'?'مواد إفرازية':mol(x.m).name}</td><td>${route(x.r).name}</td><td>${x.ok?'عبرت':'لم تعبر'}</td></tr>`).join(''):'<tr><td colspan="3">—</td></tr>'}</tbody></table>
  <table class="p3-t"><tbody>${MODES.map(m=>`<tr><td>${m.name}</td><td>${S.res[m.id].done?'✓':'—'}</td></tr>`).join('')}</tbody></table>`;}
function sync(){sec.$$('[data-a="m"]').forEach(b=>{b.disabled=S.busy;b.setAttribute('aria-pressed',b.dataset.v===S.m);b.classList.toggle('done',S.disc.has(b.dataset.v));});
  sec.$$('[data-a="r"]').forEach(b=>{b.disabled=S.busy;b.setAttribute('aria-pressed',b.dataset.v===S.r);});
  sec.$('[data-a="go"]').disabled=S.busy||!S.m||!S.r;const g=sec.$('[data-a="gt"]');g.disabled=S.busy;g.textContent=S.gate?'🔓 مفتوحة':'🔒 مغلقة';}
X.side(sec,{m:b=>pickM(b.dataset.v),r:b=>pickR(b.dataset.v),gt:gate,go,k:b=>ans(b.dataset.v),ex:goExo});
counts();sync();render();renderNB();
};

X.reg(['cellm','osmo','photo','yeast','trans']);
})();
