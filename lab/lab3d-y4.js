/* =====================================================================
   المختبر الافتراضي الذكي — تحويل التجارب إلى 3D (٤): المرحلة الثانوية
   المعايرة · سرعة التفاعل · قوانين الغازات · قانون أوم · المقذوفات · الانكسار · الإنزيمات
   الشرح والأسئلة وأعمدة التقرير مأخوذة كما هي من النسخة الأصلية (lab2d-content.js)
   إعداد أ. علي البقاشي — مدرسة أبي الدرداء المتوسطة
   ===================================================================== */
(function(){
'use strict';
if(typeof THREE==='undefined'||typeof Lab==='undefined'||!window.P3X||!window.X3||!window.Y3)return;
const {P3,G,gm,TestTube,Bubbles,setCol,$lc,hex6,clamp}=window.P3X;const {X}=window.X3;const Y=window.Y3;
const CC=window.L2C||{};const hint=id=>CC[id]?CC[id].hint:'';
const css=document.createElement('style');css.textContent=`
.w-ov{position:absolute;top:10px;right:10px;z-index:3;background:#0b1a18;border-radius:14px;border:2px solid #2a4a44;padding:8px;color:#e9fff7;font-weight:800;font-size:.9rem;text-align:center}
.w-ov canvas{display:block;width:240px;height:240px;border-radius:50%}
.w-in{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap}.w-in input{width:110px;font:inherit;font-weight:800;font-size:1.1rem;padding:6px 8px;border-radius:10px;border:2px solid #9fb8b2;text-align:center}
@media (max-width:880px){.w-ov canvas{width:160px;height:160px}.w-ov{font-size:.78rem}}`;document.head.appendChild(css);
const numIn=unit=>`<div class="w-in"><input type="number" step="any" inputmode="decimal" class="wv"><b>${unit}</b><button class="p3-b pri" data-a="ck">تحقّق</button></div>`;
const val=sec=>{const i=sec.$('.wv');return i?parseFloat(i.value):NaN;};
/* magnifier: a round lens over a scale, centred on the reading, red index line */
function lens(sec,title){const d=document.createElement('div');d.className='w-ov';d.innerHTML=`<div>${title}</div><canvas width="480" height="480"></canvas>`;d.style.display='none';sec.$('.p3-stage').appendChild(d);const c=d.querySelector('canvas').getContext('2d');
  return {el:d,hide(){d.style.display='none';},show(v,o){d.style.display='';const W=480;c.fillStyle='#fffdf6';c.fillRect(0,0,W,W);const ppu=o.ppu,dir=o.down?1:-1;c.strokeStyle='#10302c';c.fillStyle='#10302c';c.textAlign='center';
    const vert=o.vert!==false;const lo=Math.floor((v-W/2/ppu)/o.minor)*o.minor,hi=v+W/2/ppu;
    for(let t=Math.max(o.min,lo);t<=Math.min(o.max,hi)+1e-9;t+=o.minor){const p=W/2+(t-v)*ppu*(vert?dir:1);const maj=Math.abs(t/o.major-Math.round(t/o.major))<1e-6;c.lineWidth=maj?5:2.5;
      if(vert){c.beginPath();c.moveTo(W*.18,p);c.lineTo(W*.18+(maj?90:50),p);c.stroke();if(maj){c.font='bold 44px "IBM Plex Mono",monospace';c.fillText((o.fmt||(x=>String(+x.toFixed(2))))(t),W*.62,p+15);}}
      else{c.beginPath();c.moveTo(p,W*.2);c.lineTo(p,W*.2+(maj?90:50));c.stroke();if(maj){c.font='bold 44px "IBM Plex Mono",monospace';c.fillText((o.fmt||(x=>String(+x.toFixed(2))))(t),p,W*.66);}}}
    c.strokeStyle='#d0302a';c.lineWidth=5;c.beginPath();if(vert){c.moveTo(0,W/2);c.lineTo(W,W/2);}else{c.moveTo(W/2,0);c.lineTo(W/2,W);}c.stroke();
    if(o.unit){c.fillStyle='#5b4f33';c.font='bold 30px sans-serif';c.fillText(o.unit,W/2,W*.9);}
    const g=c.createRadialGradient(W/2,W/2,W*.38,W/2,W/2,W*.52);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.9)');c.fillStyle=g;c.fillRect(0,0,W,W);}};}
const qHTML=(Q,S)=>Q.map((q,i)=>`<p class="p3-lab" style="margin:8px 0 4px">${i+1}. ${q.q}</p><div class="p3-acts" style="flex-direction:column;align-items:stretch">${Object.entries(q.o).map(([k,v])=>`<button class="p3-b" data-qi="${i}" data-v="${k}" aria-pressed="${S.qa[i]===k}">${v}${S.qc&&S.qa[i]===k?(k===q.a?' ✓':' ✗'):''}</button>`).join('')}</div>`).join('')+`<div class="p3-acts"><button class="p3-b pri" data-a="qc">تحقّق من الإجابات</button></div>`;
const qWire=(sec,S,re)=>sec.$('.p3-side').addEventListener('click',e=>{const b=e.target.closest('[data-qi]');if(!b)return;S.qa[+b.dataset.qi]=b.dataset.v;S.qc=false;P3.click();re();});
const qCheck=(L,Q,S,re,extra)=>{S.qc=true;const n=Q.filter((x,i)=>S.qa[i]===x.a).length;L.toast(n===Q.length?'✓ أحسنت، إجاباتك كلها صحيحة.':`${n} من ${Q.length} صحيحة.${extra||''}`);n===Q.length?P3.good():(P3.bad&&P3.bad());re();};
const tubeM=(pts,r,c)=>{const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(8,pts.length*10),r,8),KIT.mat(c,{roughness:.5}));m.castShadow=true;return m;};
const stand=(L,x,z,h)=>{const g=new THREE.Group();const b=Y.box(.8,.05,.5,0x2b3036);b.position.y=.025;const p=Y.cyl(.022,.022,h,0x8e969c,12,{metalness:.8});p.position.set(-.25,h/2,-.1);g.add(b,p);castAll(g);g.position.set(x,0,z);L.add(g);return g;};

/* =====================================================================
   المعايرة بين حمض وقاعدة
   ===================================================================== */
const TITR={};EXP_MODS.titr=TITR;
TITR.init=function(){gm();
const CB=.100,VA=25.0;
const S={CA:Math.round((.08+Math.random()*.05)*1000)/1000,vb:0,pts:[],pink:null,step:'ti',ve:null,busy:false,flow:false};P3.dbg.titr=S;
function pH(v){const h=S.CA*VA/1000,oh=CB*v/1000,vt=(VA+v)/1000;if(Math.abs(h-oh)<1e-9)return 7;if(h>oh)return -Math.log10((h-oh)/vt);return 14+Math.log10((oh-h)/vt);}
S.pts=[[0,+pH(0).toFixed(2)]];
const NAMES=['أضف القاعدة','اقرأ السحاحة','احسب التركيز'];
const sec=Y.sec('titr',{grade:'المرحلة الثانوية',lesson:'الأحماض والقواعد',
  hud:`<div class="p3-row">${X.m('جهاز pH','tiP',1)}${X.m('اللون','tiC')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="tiCtl"></div></div>`,
  report:()=>{const P=S.pts,sm=P.filter((p,i)=>i===P.length-1||Math.abs(p[0]-Math.round(p[0]))<.001||Math.abs(p[1]-7)<2.5);return {rows:sm.length?sm.map(p=>[p[0].toFixed(2),p[1].toFixed(2),p[1]>8.2?'وردي':'عديم اللون']):[['','','']]};}});
const L=new Lab(sec,{target:V(0,1.0,.4),dist:a=>Math.max(4.4,6.8/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
stand(L,0,.4,2.6);const clampA=Y.box(.32,.05,.06,0x2b3036);clampA.position.set(-.1,1.9,.3);L.add(clampA);
/* burette */
const BR=.055,BT=2.45,BB=1.05,BL=BT-BB;const yOf=v=>BT-.08-v/50*(BL-.12);
const bur=new THREE.Mesh(new THREE.CylinderGeometry(BR,BR,BL,24,1,true),new THREE.MeshPhysicalMaterial({color:0xe6f2f6,roughness:.15,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));bur.material.userData.glass=1;bur.position.set(0,(BT+BB)/2,.4);L.add(bur);
const gradT=canvasTex(128,1024,c=>{c.strokeStyle='#10302c';c.fillStyle='#10302c';c.font='bold 40px "IBM Plex Mono",monospace';for(let v=0;v<=50;v++){const y=1024*(.08+v/50*(BL-.12))/BL;c.lineWidth=v%5?3:6;c.beginPath();c.moveTo(0,y);c.lineTo(v%5?30:60,y);c.stroke();if(v%10===0)c.fillText(String(v),64,y+14);}});
const grad=new THREE.Mesh(new THREE.CylinderGeometry(BR+.004,BR+.004,BL,24,1,true,-.6,1.2),new THREE.MeshBasicMaterial({map:gradT,transparent:true,depthWrite:false}));grad.position.copy(bur.position);grad.userData.noEdge=1;L.add(grad);
const lq=new THREE.Mesh(new THREE.CylinderGeometry(BR-.01,BR-.01,1,20),new THREE.MeshStandardMaterial({color:0xcfe6f2,transparent:true,opacity:.75}));lq.material.userData.see=1;L.add(lq);
const tip=Y.cyl(.012,.006,.18,0xd8e4e8,10);tip.position.set(0,BB-.12,.4);L.add(tip);
const cock=Y.box(.18,.035,.035,0x1f6fb2);cock.position.set(0,BB-.02,.4);L.add(cock);
L.label('سحاحة: هيدروكسيد الصوديوم 0.100 M',V(0,BT+.18,.4),'');
/* flask */
const fl=new THREE.Group();fl.position.set(0,0,.4);L.add(fl);
const pts=[[0,0],[.3,0],[.32,.03],[.32,.06],[.1,.42],[.07,.45],[.07,.56],[.085,.58],[.06,.585],[.06,.46],[.08,.43],[.29,.06],[.29,.03],[0,.02]].map(p=>new THREE.Vector2(p[0],p[1]));
const flg=new THREE.Mesh(new THREE.LatheGeometry(pts,40),G.glass);flg.renderOrder=4;fl.add(flg);
const fliq=new THREE.Mesh(new THREE.CylinderGeometry(.2,.28,.16,32),new THREE.MeshStandardMaterial({color:0xf3f6f7,transparent:true,opacity:.85}));fliq.position.y=.1;fliq.material.userData.see=1;fl.add(fliq);
const tile=Y.box(.7,.02,.7,0xffffff);tile.position.set(0,.01,.4);L.add(tile);fl.position.y=.02;
L.label('دورق: 25 mL حمض HCl + فينولفثالين',V(.75,.35,.6),'');
const meter=new THREE.Group();{const b=Y.box(.34,.5,.2,0x2b3036);b.position.y=.25;meter.add(b);}meter.position.set(.9,0,.2);L.add(meter);const lcd=KIT.lcd(.28,.1);lcd.m.position.set(.9,.38,.305);L.add(lcd.m);
const probe=tubeM([V(.9,.5,.2),V(.6,.85,.3),V(.12,.75,.4),V(.12,.12,.4)],.01,0x222222);L.add(probe);L.label('جهاز pH',V(.9,.65,.2),'');
const drops=[];const dm=new THREE.MeshStandardMaterial({color:0xcfe6f2});dm.userData.see=1;
P3.loop(L,(dt)=>{for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.position.y-=dt*2.2;if(d.position.y<.2){L.scene.remove(d);drops.splice(i,1);}}cock.rotation.y=S.flow?Math.PI/2:0;});
function col(p){const k=clamp((p-8.2)/1.6,0,1);return new THREE.Color().setRGB((243-17*k)/255,(246-185*k)/255,(247-104*k)/255);}
const Lns=lens(sec,'مكبّر تدريج السحاحة');
function draw(){const y=yOf(S.vb);lq.scale.y=Math.max(.001,y-BB);lq.position.set(0,(y+BB)/2,.4);const p=pH(S.vb);fliq.material.color.copy(col(p));fliq.scale.set(1,1+S.vb/40,1);fliq.position.y=.1+S.vb/40*.08;
  lcd.set(p.toFixed(2));X.txt(sec,'tiP',p.toFixed(2));X.txt(sec,'tiC',p>8.2?'وردي':'عديم اللون');}
function addV(dv){if(S.step!=='ti')return;const v=Math.min(50,Math.round((S.vb+dv)*100)/100);S.vb=v;const p=pH(v);S.pts.push([v,+p.toFixed(2)]);
  const d=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),dm);d.position.set(0,BB-.22,.4);L.scene.add(d);drops.push(d);
  if(p>8.2&&S.pink==null){S.pink=v;S.flow=false;S.step='read';P3.good();toast('تحوّل اللون إلى الوردي وثبت عند هذه الإضافة. هذه نقطة النهاية.');Lns.show(S.vb,{minor:.1,major:.5,ppu:400,down:true,min:0,max:50,unit:'mL'});render();}
  draw();renderNB();}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function step(dv){if(S.busy||S.step!=='ti')return;S.busy=true;S.flow=true;sync();const n=Math.max(1,Math.round(dv/.1));
  if(n<=10){for(let i=0;i<n&&S.step==='ti';i++){await wait(dv<=.1?350:120);addV(.1);}}else{const st=Math.round(dv/.5);for(let i=0;i<st&&S.step==='ti';i++){await wait(90);addV(.5);}}
  S.flow=false;S.busy=false;sync();}
function check(){const x=val(sec);if(isNaN(x)){toast('اكتب الرقم أولًا.');return;}
  if(S.step==='read'){if(Math.abs(x-S.pink)<=.06){S.ve=S.pink;S.step='calc';P3.good();toast(`✓ حجم القاعدة عند نقطة النهاية = ${S.pink.toFixed(2)} mL.`);Lns.hide();}else{P3.bad&&P3.bad();toast('اقرأ أسفل التقعّر (السطح) عند الخط الأحمر في المكبّر؛ كل خط صغير = 0.1 mL.');}}
  else if(S.step==='calc'){const e=CB*S.ve/VA;if(Math.abs(x-e)<=.003){S.step='done';P3.good();toast(`✓ تركيز الحمض ≈ ${e.toFixed(3)} M (القيمة الفعلية للعيّنة ${S.CA.toFixed(3)} M).`);}else{P3.bad&&P3.bad();toast('تركيز الحمض = (0.100 × حجم القاعدة) ÷ 25.0');}}
  render();}
function again(){S.CA=Math.round((.08+Math.random()*.05)*1000)/1000;S.vb=0;S.pink=null;S.ve=null;S.step='ti';S.pts=[[0,+pH(0).toFixed(2)]];Lns.hide();draw();render();renderNB();}
function render(){const k={ti:0,read:1,calc:2,done:2}[S.step];let title,html,c='';
  if(S.step==='ti'){title='أضف القاعدة تدريجيًا';html=`<p class="p3-txt">أضف بسرعة في البداية، ثم أبطئ (قطرة قطرة) عندما يقترب الرقم الهيدروجيني من 7، حتى يتحول اللون إلى الوردي ويثبت.</p>`;c=`<div class="p3-acts"><button class="p3-b" data-a="ad" data-v="5">+5 mL</button><button class="p3-b" data-a="ad" data-v="1">+1 mL</button><button class="p3-b" data-a="ad" data-v="0.1">💧 قطرة</button></div>`;}
  else if(S.step==='read'){title='اقرأ حجم القاعدة المضافة';html=`<p class="p3-txt">اقرأ السحاحة في المكبّر (القراءة الابتدائية 0.00 mL).</p>`;c=numIn('mL');}
  else if(S.step==='calc'){title='احسب تركيز الحمض';html=`<p class="p3-txt">M<sub>a</sub> × 25.0 = 0.100 × ${S.ve.toFixed(2)}</p>`;c=numIn('M');}
  else{title='أحسنت!';html=`<p class="p3-ok">تركيز الحمض ≈ ${(CB*S.ve/VA).toFixed(3)} M.</p>`;c=`<button class="p3-b" data-a="ag">↺ عيّنة جديدة</button>`;}
  sec.steps(NAMES,k,title,html);sec.$('.tiCtl').innerHTML=c;sync();}
function renderNB(){const P=S.pts;sec.$('.p3-nb').innerHTML=KIT.chart({w:330,h:190,xl:'حجم القاعدة (mL)',yl:'pH',xmin:0,xmax:50,ymin:0,ymax:14,xticks:[0,10,20,30,40,50],series:[{c:'#c0307a',name:'pH',pts:P.map(p=>[p[0],p[1]])}]})+`<p class="x-note">آخر قراءة: ${P[P.length-1][0].toFixed(2)} mL ← pH ${P[P.length-1][1].toFixed(2)}</p>`;}
function sync(){sec.$$('.tiCtl [data-a="ad"]').forEach(b=>b.disabled=S.busy);}
X.side(sec,{ad:b=>step(+b.dataset.v),ck:check,ag:again});
draw();render();renderNB();
};

/* =====================================================================
   العوامل المؤثرة في سرعة التفاعل
   ===================================================================== */
const RATE={};EXP_MODS.rate=RATE;
RATE.init=function(){gm();
const VMAX=48,TS=[10,20,30,40,50,60],FORM={ribbon:'شريط',powder:'مسحوق'};
const Q=[{q:'عند زيادة تركيز الحمض، سرعة التفاعل:',o:{up:'تزداد',down:'تقل',same:'لا تتغير'},a:'up'},{q:'عند رفع درجة الحرارة، سرعة التفاعل:',o:{up:'تزداد',down:'تقل',same:'لا تتغير'},a:'up'},
  {q:'المغنيسيوم المسحوق مقارنة بالشريط (الكتلة نفسها) يتفاعل:',o:{fast:'أسرع',slow:'أبطأ',same:'بالسرعة نفسها'},a:'fast'},{q:'الحجم النهائي للغاز في جميع المحاولات (الكتلة نفسها من المغنيسيوم):',o:{same:'متساوٍ تقريبًا',diff:'مختلف كثيرًا'},a:'same'},
  {q:'الغاز الناتج من تفاعل المغنيسيوم مع حمض الهيدروكلوريك هو:',o:{h2:'الهيدروجين',co2:'ثاني أكسيد الكربون',o2:'الأكسجين'},a:'h2'}];
const S={C:1,T:20,form:'ribbon',runs:[],last:null,step:'set',v:0,t:0,qa:{},qc:false,busy:false};P3.dbg.rate=S;
const kOf=()=>.016*S.C*Math.pow(2,(S.T-20)/10)*(S.form==='powder'?3:1);
const sec=Y.sec('rate',{grade:'المرحلة الثانوية',lesson:'سرعة التفاعلات الكيميائية',
  hud:`<div class="p3-row">${X.m('الزمن','rtT',1)}${X.m('حجم الغاز','rtV')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="rtC"></div></div>`,
  report:()=>({rows:S.runs.length?S.runs.map((r,i)=>[String(i+1),String(r.C),String(r.T),FORM[r.form],...TS.map(t=>r.v[t].toFixed(1))]):[['','','','','','','','','','']]})});
const L=new Lab(sec,{target:V(.3,.6,.4),dist:a=>Math.max(4.6,7.2/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
const FX=-1.2;const fl=new THREE.Group();fl.position.set(FX,0,.4);L.add(fl);
const pts=[[0,0],[.34,0],[.36,.03],[.36,.06],[.12,.5],[.09,.53],[.09,.66],[0,.66]].map(p=>new THREE.Vector2(p[0],p[1]));
const glass=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.34,0],[.36,.03],[.36,.06],[.12,.5],[.09,.53],[.09,.64],[.1,.66],[.075,.665],[.075,.54],[.1,.51],[.33,.06],[.33,.03],[0,.02]].map(p=>new THREE.Vector2(p[0],p[1])),40),G.glass);glass.renderOrder=4;fl.add(glass);
const acid=new THREE.Mesh(new THREE.CylinderGeometry(.24,.32,.2,32),new THREE.MeshStandardMaterial({color:0xcfe8f4,transparent:true,opacity:.7}));acid.material.userData.see=1;acid.position.y=.12;fl.add(acid);
const bung=Y.cyl(.09,.08,.07,0xb04a2a,20);bung.position.y=.68;fl.add(bung);
const bath=X.glassBox(1.0,.32,.8);bath.position.set(FX,0,.4);L.add(bath);const bw=new THREE.Mesh(new THREE.BoxGeometry(.96,.28,.76),new THREE.MeshStandardMaterial({color:0x9fd0f0,transparent:true,opacity:.35}));bw.material.userData.see=1;bw.position.set(FX,.15,.4);L.add(bw);
const th=Y.cyl(.012,.012,.6,0xd0302a,8);th.position.set(FX+.4,.35,.6);L.add(th);const thc=P3.card([{t:'20°C',s:110}],.26,.12,{bd:'#ffffff'});thc.position.set(FX+.4,.72,.62);L.add(thc);
L.label('دورق: حمض HCl (50 mL)',V(FX,1.0,.4),'');
/* syringe */
const SX0=-.2,SL=2.2,SY=.95;const syr=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,SL,28,1,true),new THREE.MeshPhysicalMaterial({color:0xe6f2f6,roughness:.15,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));syr.material.userData.glass=1;
syr.rotation.z=Math.PI/2;syr.position.set(SX0+SL/2,SY,.4);L.add(syr);
const sgT=canvasTex(1024,96,c=>{c.strokeStyle='#10302c';c.fillStyle='#10302c';c.font='bold 30px "IBM Plex Mono",monospace';c.textAlign='center';for(let v=0;v<=60;v++){const x=24+v/60*(1024-48);c.lineWidth=v%10?2:5;c.beginPath();c.moveTo(x,0);c.lineTo(x,v%10?(v%5?16:26):36);c.stroke();if(!(v%10))c.fillText(String(v),x,74);}});
const sg=new THREE.Mesh(new THREE.PlaneGeometry(SL,.2),new THREE.MeshBasicMaterial({map:sgT,transparent:true}));sg.position.set(SX0+SL/2,SY,.495);sg.userData.noEdge=1;L.add(sg);
const xOf=v=>SX0+.047+v/60*(SL-.094);
const pl=new THREE.Group();{const h=Y.cyl(.085,.085,.05,0x2b3036,24);h.rotation.z=Math.PI/2;const r=Y.cyl(.015,.015,SL,0xd8dde0,8);r.rotation.z=Math.PI/2;r.position.x=SL/2;const e=Y.cyl(.1,.1,.03,0x2b3036,24);e.rotation.z=Math.PI/2;e.position.x=SL;pl.add(h,r,e);castAll(pl);}L.add(pl);
const gasM=new THREE.Mesh(new THREE.CylinderGeometry(.084,.084,1,20),new THREE.MeshStandardMaterial({color:0xfff8d0,transparent:true,opacity:.35}));gasM.material.userData.see=1;gasM.rotation.z=Math.PI/2;L.add(gasM);
L.add(tubeM([V(FX,.7,.4),V(FX,1.1,.4),V(SX0-.25,1.1,.4),V(SX0-.25,SY,.4),V(SX0,SY,.4)],.015,0xd8dde0));
const sst=stand(L,.9,.55,1.2);L.label('محقن الغاز (mL)',V(SX0+SL/2,SY+.3,.4),'');
const mg=new THREE.Mesh(new THREE.BoxGeometry(.3,.006,.04),KIT.mat(0xb8bcbf,{metalness:.8,roughness:.3}));const mgP=new THREE.Mesh(new THREE.SphereGeometry(.08,16,8,0,Math.PI*2,0,Math.PI/2),KIT.mat(0x9a9ea2,{roughness:.8}));
const dish=Y.cyl(.2,.18,.03,0xeeeeee,28);dish.position.set(-.1,.015,1.1);L.add(dish);mg.position.set(-.1,.04,1.1);mgP.position.set(-.1,.03,1.1);L.add(mg,mgP);L.label('المغنيسيوم 0.05 g',V(-.1,.25,1.2),'');
const bub=Bubbles(120,{op:.8});L.scene.add(bub.mesh);
P3.loop(L,(dt,t)=>{bub.update(dt,t);for(let i=bub.B.length-1;i>=0;i--)if(bub.B[i].y>=.2)bub.B.splice(i,1);});
const Lns=lens(sec,'مكبّر تدريج المحقن');
function draw(){const x=xOf(S.v);pl.position.set(x,SY,.4);gasM.scale.y=Math.max(.001,x-(SX0+.02));gasM.position.set((x+SX0+.02)/2,SY,.4);X.txt(sec,'rtV',S.step==='run'?S.v.toFixed(1)+' mL':'—');
  mg.visible=S.form==='ribbon'&&S.step==='set';mgP.visible=S.form==='powder'&&S.step==='set';thc.material.map&&0;}
function setThermo(){const c=P3.card([{t:S.T+'°C',s:110}],.26,.12,{bd:'#ffffff'});thc.material=c.material;bw.material.color.set(S.T>=40?0xf0c0a0:S.T>=30?0xd8d8e8:0x9fd0f0);}
async function run(){if(S.busy||S.step!=='set')return;S.busy=true;S.step='run';sync();render();const k=kOf(),noise=1+(Math.random()-.5)*.04;
  const piece=S.form==='ribbon'?mg.clone():mgP.clone();L.scene.add(piece);await L.arc(piece,V(FX,.75,.4),800,1.2);await L.tw(400,q=>piece.position.y=.75-.6*q);P3.click();
  const row={C:S.C,T:S.T,form:S.form,v:{}};S.v=0;
  await L.tw(9000,f=>{const t=60*f;S.v=VMAX*(1-Math.exp(-k*noise*t));const r=k*noise*Math.exp(-k*noise*t)*60;for(let i=0;i<Math.min(4,r*2);i++)if(Math.random()<.6)bub.spawn(FX+(Math.random()-.5)*.2,.04,.4+(Math.random()-.5)*.2,.008+Math.random()*.008,.2,.3);
    piece.scale.setScalar(Math.max(.05,1-f*1.2));X.txt(sec,'rtT',Math.floor(t)+' s');draw();});
  TS.forEach(t=>row.v[t]=Math.round(VMAX*(1-Math.exp(-k*noise*t))*10)/10);S.v=row.v[60];L.scene.remove(piece);draw();S.last=row;S.busy=false;S.step='read';
  Lns.show(S.v,{minor:1,major:5,ppu:28,vert:false,min:0,max:60,unit:'mL'});sync();render();}
function check(){const x=val(sec);if(isNaN(x)){toast('اكتب الرقم أولًا.');return;}
  if(S.step==='read'){if(Math.abs(x-S.last.v[60])<=.3){S.step='rate';P3.good();toast(`✓ حجم الغاز بعد 60 s ≈ ${S.last.v[60].toFixed(1)} mL.`);Lns.hide();}else{P3.bad&&P3.bad();toast('اقرأ التدريج عند الخط الأحمر في المكبّر؛ كل خط صغير = 1 mL.');}}
  else if(S.step==='rate'){const e=S.last.v[20]/20;if(Math.abs(x-e)<=.03){S.runs.push(S.last);S.step='set';S.v=0;X.txt(sec,'rtT','0 s');P3.good();toast(`✓ متوسط السرعة في أول 20 s ≈ ${e.toFixed(2)} mL/s.`);draw();renderNB();}
    else{P3.bad&&P3.bad();toast(`متوسط السرعة = حجم الغاز عند 20 s ÷ 20 = ${S.last.v[20].toFixed(1)} ÷ 20.`);}}
  render();}
qWire(sec,S,()=>render());
function render(){let title,html,c='';
  if(S.step==='set'){title=S.runs.length?'المحاولة '+(S.runs.length+1)+': غيّر عاملًا واحدًا':'اختر ظروف التفاعل';html=`<p class="p3-txt">${hint('rate')}</p>`;
    c=`<p class="p3-lab">تركيز الحمض:</p><div class="p3-acts">${[.5,1,2].map(v=>`<button class="p3-b" data-a="c" data-v="${v}" aria-pressed="${S.C===v}">${v} M</button>`).join('')}</div>
      <p class="p3-lab">درجة الحرارة:</p><div class="p3-acts">${[20,30,40].map(v=>`<button class="p3-b" data-a="t" data-v="${v}" aria-pressed="${S.T===v}">${v}°س</button>`).join('')}</div>
      <p class="p3-lab">المغنيسيوم:</p><div class="p3-acts">${Object.entries(FORM).map(([k,v])=>`<button class="p3-b" data-a="f" data-v="${k}" aria-pressed="${S.form===k}">${v}</button>`).join('')}</div>
      <div class="p3-acts"><button class="p3-b pri" data-a="go">⬇ أسقط المغنيسيوم في الدورق</button></div>`+(S.runs.length>=3?`<h4 class="p3-h" style="margin-top:10px">استنتج</h4>`+qHTML(Q,S):'');}
  else if(S.step==='run'){title='التفاعل جارٍ…';html=`<p class="p3-txt">راقب الفقاعات واندفاع مكبس المحقن. الزمن مُسرَّع.</p>`;}
  else if(S.step==='read'){title='اقرأ حجم الغاز بعد 60 s';html=`<p class="p3-txt">اقرأ تدريج المحقن في المكبّر.</p>`;c=numIn('mL');}
  else{title='احسب متوسط سرعة التفاعل في أول 20 s';html=`<p class="p3-txt">حجم الغاز عند 20 s = ${S.last.v[20].toFixed(1)} mL. السرعة = الحجم ÷ الزمن.</p>`;c=numIn('mL/s');}
  sec.steps(['اختر الظروف','شغّل','اقرأ','احسب'],{set:0,run:1,read:2,rate:3}[S.step],title,html);sec.$('.rtC').innerHTML=c;sync();}
const COLS=['#2f6fbf','#c0392b','#2a9d8f','#e0a21f','#7b4cc0','#555'];
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>#</th><th>M</th><th>°س</th><th>Mg</th><th>20 s</th><th>60 s</th></tr></thead><tbody>${S.runs.length?S.runs.map((r,i)=>`<tr><td>${i+1}</td><td class="n">${r.C}</td><td class="n">${r.T}</td><td>${FORM[r.form]}</td><td class="n">${r.v[20].toFixed(1)}</td><td class="n">${r.v[60].toFixed(1)}</td></tr>`).join(''):'<tr><td colspan="6">—</td></tr>'}</tbody></table>`+
  (S.runs.length?KIT.chart({w:330,h:190,xl:'الزمن (s)',yl:'حجم الغاز (mL)',xmin:0,xmax:60,ymin:0,ymax:50,xticks:[0,10,20,30,40,50,60],series:S.runs.map((r,i)=>({c:COLS[i%6],name:'#'+(i+1),dots:true,pts:[[0,0],...TS.map(t=>[t,r.v[t]])]}))}):'');}
function sync(){sec.$$('.rtC button').forEach(b=>b.disabled=S.busy);}
X.side(sec,{c:b=>{S.C=+b.dataset.v;render();},t:b=>{S.T=+b.dataset.v;setThermo();render();},f:b=>{S.form=b.dataset.v;draw();render();},go:run,ck:check,qc:()=>qCheck(L,Q,S,render)});
setThermo();draw();render();renderNB();
};

/* =====================================================================
   قوانين الغازات: بويل وشارل
   ===================================================================== */
const GAS={};EXP_MODS.gas=GAS;
GAS.init=function(){gm();
const PV=4000,VC0=40,TC0=293;
const Q=[{q:'عند تقليل حجم الغاز إلى النصف (مع ثبات درجة الحرارة) يصبح ضغطه:',o:{dbl:'ضعف ما كان',half:'نصف ما كان',same:'كما هو'},a:'dbl'},{q:'العلاقة بين الضغط والحجم (قانون بويل):',o:{inv:'عكسية',dir:'طردية',none:'لا علاقة'},a:'inv'},
  {q:'العلاقة بين الحجم ودرجة الحرارة بالكلفن (قانون شارل):',o:{inv:'عكسية',dir:'طردية',none:'لا علاقة'},a:'dir'},{q:'حاصل ضرب الضغط × الحجم في جدول بويل:',o:{c:'ثابت تقريبًا',up:'يزداد',down:'يقل'},a:'c'},
  {q:'درجة الحرارة التي يصبح عندها حجم الغاز صفرًا نظريًا (الصفر المطلق):',o:{a:'−273 °س',b:'0 °س',c:'−100 °س'},a:'a'}];
const S={mode:'b',vB:40,tC:20,logB:[],logC:[],qa:{},qc:false};P3.dbg.gas=S;
const pB=()=>PV/S.vB,vC=()=>VC0*(S.tC+273)/TC0;
const sec=Y.sec('gas',{grade:'المرحلة الثانوية',lesson:'الغازات',
  hud:`<div class="p3-row">${X.m('بويل: الحجم','gsV',1)}${X.m('شارل: الحرارة','gsT')}</div>`,
  side:`<div class="p3-box"><div class="p3-acts"><button class="p3-b" data-a="m" data-v="b">قانون بويل</button><button class="p3-b" data-a="m" data-v="c">قانون شارل</button></div><div class="gsC"></div></div>`,
  report:()=>{const n=Math.max(S.logB.length,S.logC.length,1),rows=[];for(let i=0;i<n;i++){const b=S.logB[i],c=S.logC[i];rows.push([b?String(b.v):'',b?b.p.toFixed(1):'',c?String(c.t):'',c?c.v.toFixed(1):'']);}return {rows};}});
const L=new Lab(sec,{target:V(0,.8,.4),dist:a=>Math.max(4.6,7.2/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
const syrMat=()=>{const m=new THREE.MeshPhysicalMaterial({color:0xe6f2f6,roughness:.15,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false});m.userData.glass=1;return m;};
/* Boyle: vertical syringe + dial gauge */
const BX=-1.4,B0=.3,BK=1.4/100;const bs=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,1.5,28,1,true),syrMat());bs.position.set(BX,B0+.75,.4);L.add(bs);
const bT=canvasTex(128,1024,c=>{c.strokeStyle='#10302c';c.fillStyle='#10302c';c.font='bold 40px "IBM Plex Mono",monospace';for(let v=0;v<=100;v+=5){const y=1024-(v*BK/1.5)*1024-8;c.lineWidth=v%10?3:6;c.beginPath();c.moveTo(0,y);c.lineTo(v%10?30:56,y);c.stroke();if(v%20===0)c.fillText(String(v),60,y+14);}});
const bg=new THREE.Mesh(new THREE.CylinderGeometry(.104,.104,1.5,24,1,true,-.6,1.2),new THREE.MeshBasicMaterial({map:bT,transparent:true,depthWrite:false}));bg.position.copy(bs.position);bg.userData.noEdge=1;L.add(bg);
const bgas=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,1,20),new THREE.MeshStandardMaterial({color:0xfff2c0,transparent:true,opacity:.45}));bgas.material.userData.see=1;L.add(bgas);
const bpl=new THREE.Group();{const h=Y.cyl(.095,.095,.04,0x2b3036,24);const r=Y.cyl(.015,.015,1.2,0xd8dde0,8);r.position.y=.6;const e=Y.cyl(.12,.12,.03,0x2b3036,24);e.position.y=1.2;bpl.add(h,r,e);castAll(bpl);}L.add(bpl);
const bbase=Y.box(.5,.3,.5,0x2b3036);bbase.position.set(BX,.15,.4);L.add(bbase);
const gauge=new THREE.Group();gauge.position.set(-.5,.9,.4);L.add(gauge);{const f=Y.cyl(.36,.36,.06,0xffffff,48);f.rotation.x=Math.PI/2;gauge.add(f);const rim=new THREE.Mesh(new THREE.TorusGeometry(.36,.03,10,48),KIT.mat(0x2b3036,{metalness:.5}));gauge.add(rim);
  const face=new THREE.Mesh(new THREE.CircleGeometry(.34,48),new THREE.MeshBasicMaterial({map:canvasTex(512,512,c=>{c.fillStyle='#fff';c.fillRect(0,0,512,512);c.translate(256,256);c.strokeStyle='#111';c.fillStyle='#111';c.textAlign='center';c.font='bold 34px "IBM Plex Mono",monospace';
    for(let v=0;v<=250;v+=5){const a=Math.PI*.75+v/250*Math.PI*1.5,big=v%25===0;c.lineWidth=big?5:2;c.beginPath();c.moveTo(Math.cos(a)*236,Math.sin(a)*236);c.lineTo(Math.cos(a)*(big?196:216),Math.sin(a)*(big?196:216));c.stroke();if(v%50===0)c.fillText(String(v),Math.cos(a)*160,Math.sin(a)*160+12);}
    c.font='bold 30px sans-serif';c.fillText('kPa',0,90);})}));face.position.z=.035;face.userData.noEdge=1;gauge.add(face);}
const ndl=Y.box(.014,.28,.01,0xd0302a);ndl.geometry.translate(0,.12,0);ndl.position.z=.045;gauge.add(ndl);const hub=Y.cyl(.03,.03,.02,0x111111,16);hub.rotation.x=Math.PI/2;hub.position.z=.05;gauge.add(hub);
const gst=Y.box(.06,.5,.06,0x5c666d);gst.position.set(-.5,.35,.35);L.add(gst);
L.add(tubeM([V(BX,B0,.4),V(BX,.32,.7),V(-.5,.32,.7),V(-.5,.55,.42)],.018,0x333333));
L.label('قانون بويل: محقن مغلق + مقياس ضغط',V(-1.0,1.95,.4),'');
/* Charles: horizontal syringe in a heated water bath */
const CXc=1.3,cb=X.glassBox(1.4,.45,.6);cb.position.set(CXc,.06,.4);L.add(cb);const cw=new THREE.Mesh(new THREE.BoxGeometry(1.36,.38,.56),new THREE.MeshStandardMaterial({color:0x9fd0f0,transparent:true,opacity:.35}));cw.material.userData.see=1;cw.position.set(CXc,.26,.4);L.add(cw);
const hp=Y.box(1.5,.06,.7,0x2b3036);hp.position.set(CXc,.03,.4);L.add(hp);
const CSX=CXc-.55,CSL=1.25,CY=.28;const cs=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,CSL,24,1,true),syrMat());cs.rotation.z=Math.PI/2;cs.position.set(CSX+CSL/2,CY,.4);L.add(cs);
const cT=canvasTex(1024,96,c=>{c.strokeStyle='#10302c';c.fillStyle='#10302c';c.font='bold 30px "IBM Plex Mono",monospace';c.textAlign='center';for(let v=0;v<=60;v++){const x=24+v/60*(1024-48);c.lineWidth=v%10?2:5;c.beginPath();c.moveTo(x,0);c.lineTo(x,v%10?(v%5?16:26):36);c.stroke();if(!(v%10))c.fillText(String(v),x,74);}});
const cg=new THREE.Mesh(new THREE.PlaneGeometry(CSL,.14),new THREE.MeshBasicMaterial({map:cT,transparent:true}));cg.position.set(CSX+CSL/2,CY+.12,.42);cg.userData.noEdge=1;L.add(cg);
const cxOf=v=>CSX+.03+v/60*(CSL-.06);
const cpl=Y.cyl(.065,.065,.04,0x2b3036,24);cpl.rotation.z=Math.PI/2;L.add(cpl);const cgas=new THREE.Mesh(new THREE.CylinderGeometry(.064,.064,1,20),new THREE.MeshStandardMaterial({color:0xfff2c0,transparent:true,opacity:.45}));cgas.material.userData.see=1;cgas.rotation.z=Math.PI/2;L.add(cgas);
const cth=Y.cyl(.012,.012,.6,0xd0302a,8);cth.position.set(CXc+.6,.45,.55);L.add(cth);
L.label('قانون شارل: محقن في حمام مائي',V(CXc,.85,.4),'');
const Lns=lens(sec,'مكبّر تدريج المحقن');
function draw(){const yP=B0+S.vB*BK;bpl.position.set(BX,yP,.4);bgas.scale.y=Math.max(.001,yP-B0);bgas.position.set(BX,(yP+B0)/2,.4);setNeedle();
  const x=cxOf(vC());cpl.position.set(x,CY,.4);cgas.scale.y=Math.max(.001,x-CSX);cgas.position.set((x+CSX)/2,CY,.4);const k=S.tC/80;cw.material.color.setRGB((159+80*k)/255,(208-40*k)/255,(240-90*k)/255);hp.material.emissive&&hp.material.emissive.setRGB(.5*k,.1*k,0);
  X.txt(sec,'gsV',S.vB+' mL');X.txt(sec,'gsT',S.tC+' °س');
  if(S.mode==='c')Lns.show(vC(),{minor:.5,major:5,ppu:40,vert:false,min:0,max:60,unit:'mL'});else Lns.hide();}
const pAng=p=>Math.PI*.75+p/250*Math.PI*1.5;
function setNeedle(){const a=pAng(pB());ndl.rotation.z=-(a-Math.PI*1.5);}
function setV(v){v=clamp(Math.round(v/5)*5,20,80);if(v===S.vB)return;S.vB=v;P3.click();draw();setNeedle();render();}
function setT(t){S.tC=t;P3.click();draw();render();}
function mode(m){S.mode=m;sec.$$('[data-a="m"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===m));L.focus(m==='b'?V(-.9,1.2,3.0):V(CXc,.9,2.4),m==='b'?V(-.9,.9,.4):V(CXc,.3,.4),800);draw();render();}
function check(){const x=val(sec);if(isNaN(x)){toast('اكتب الرقم أولًا.');return;}
  if(S.mode==='b'){if(Math.abs(x-pB())<=3.01){S.logB=S.logB.filter(r=>r.v!==S.vB);S.logB.push({v:S.vB,p:Math.round(pB()*10)/10});S.logB.sort((a,b)=>a.v-b.v);P3.good();toast(`✓ الضغط ≈ ${pB().toFixed(1)} kPa. الضغط × الحجم = ${(pB()*S.vB).toFixed(0)}.`);}else{P3.bad&&P3.bad();toast('اقرأ موضع المؤشر الأحمر على مقياس الضغط؛ كل خط صغير = 5 kPa.');}}
  else{if(Math.abs(x-vC())<=.3){S.logC=S.logC.filter(r=>r.t!==S.tC);S.logC.push({t:S.tC,v:Math.round(vC()*10)/10});S.logC.sort((a,b)=>a.t-b.t);P3.good();toast(`✓ الحجم ≈ ${vC().toFixed(1)} mL عند ${S.tC+273} K.`);}else{P3.bad&&P3.bad();toast('اقرأ التدريج عند الخط الأحمر في العدسة؛ كل خط صغير = 0.5 mL.');}}
  render();renderNB();}
qWire(sec,S,()=>render());
function render(){const ready=S.logB.length>=4&&S.logC.length>=4;let title,html,c;
  if(S.mode==='b'){title='بويل: الحجم '+S.vB+' mL';html=`<p class="p3-txt">الحرارة ثابتة. غيّر حجم الغاز بتحريك ذراع المحقن، ثم اقرأ مقياس الضغط.</p>`;c=`<div class="p3-acts"><button class="p3-b" data-a="dv" data-v="-5">⬇ اضغط (−5 mL)</button><button class="p3-b" data-a="dv" data-v="5">⬆ اسحب (+5 mL)</button></div>`+numIn('kPa');}
  else{title='شارل: الحرارة '+S.tC+' °س';html=`<p class="p3-txt">الضغط ثابت. غيّر حرارة الحمام المائي، ثم اقرأ حجم الغاز في المحقن بالعدسة.</p>`;c=`<div class="p3-acts">${[0,20,40,60,80].map(t=>`<button class="p3-b" data-a="tt" data-v="${t}" aria-pressed="${S.tC===t}">${t}°</button>`).join('')}</div>`+numIn('mL');}
  if(ready)c+=`<h4 class="p3-h" style="margin-top:10px">استنتج</h4>`+qHTML(Q,S);else html+=`<p class="x-note">سجّل 4 قراءات على الأقل لكل قانون (بويل ${S.logB.length}/4، شارل ${S.logC.length}/4).</p>`;
  sec.steps(['بويل','شارل','استنتج'],ready?2:S.mode==='b'?0:1,title,html);sec.$('.gsC').innerHTML=c;}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>V (mL)</th><th>P (kPa)</th><th>P×V</th></tr></thead><tbody>${S.logB.length?S.logB.map(r=>`<tr><td class="n">${r.v}</td><td class="n">${r.p.toFixed(1)}</td><td class="n">${(r.p*r.v).toFixed(0)}</td></tr>`).join(''):'<tr><td colspan="3">—</td></tr>'}</tbody></table>
  <table class="p3-t"><thead><tr><th>T (°س)</th><th>T (K)</th><th>V (mL)</th></tr></thead><tbody>${S.logC.length?S.logC.map(r=>`<tr><td class="n">${r.t}</td><td class="n">${r.t+273}</td><td class="n">${r.v.toFixed(1)}</td></tr>`).join(''):'<tr><td colspan="3">—</td></tr>'}</tbody></table>`+
  (S.logB.length?KIT.chart({w:330,h:170,xl:'الحجم (mL)',yl:'الضغط (kPa)',xmin:0,xmax:100,ymin:0,ymax:250,xticks:[0,20,40,60,80,100],series:[{c:'#2f6fbf',name:'بويل',dots:true,pts:S.logB.map(r=>[r.v,r.p])}]}):'');}
X.side(sec,{m:b=>mode(b.dataset.v),dv:b=>setV(S.vB+(+b.dataset.v)),tt:b=>setT(+b.dataset.v),ck:check,qc:()=>qCheck(L,Q,S,render)});
setNeedle();mode('b');renderNB();
};

/* =====================================================================
   قانون أوم
   ===================================================================== */
const OHM={};EXP_MODS.ohm=OHM;
OHM.init=function(){gm();
const COMP={r10:{name:'مقاوم 10 Ω',R:10},r20:{name:'مقاوم 20 Ω',R:20},lamp:{name:'مصباح فتيل',R:0}};
const Q=[{q:'منحنى (التيار – الجهد) للمقاوم الثابت:',o:{line:'خط مستقيم يمر بنقطة الأصل',curve:'منحنى',flat:'خط أفقي'},a:'line'},{q:'المقاوم الذي منحناه أقل ميلًا في رسم (التيار – الجهد) مقاومته:',o:{more:'أكبر',less:'أصغر'},a:'more'},
  {q:'هل يحقق مصباح الفتيل قانون أوم؟',o:{no:'لا، تزداد مقاومته بارتفاع حرارته',yes:'نعم، مقاومته ثابتة'},a:'no'},{q:'المقاومة تساوي:',o:{a:'الجهد ÷ التيار',b:'التيار ÷ الجهد',c:'الجهد × التيار'},a:'a'}];
const S={V:0,comp:'r10',log:[],qa:{},qc:false};P3.dbg.ohm=S;
const I=()=>S.comp==='lamp'?S.V/(4+3.2*Math.sqrt(S.V)):S.V/COMP[S.comp].R;
const sec=Y.sec('ohm',{grade:'المرحلة الثانوية',lesson:'الكهرباء التيارية',
  hud:`<div class="p3-row">${X.m('الفولتميتر','ohV',1)}${X.m('الأميتر','ohA',1)}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="p3-acts">${Object.entries(COMP).map(([k,c])=>`<button class="p3-b" data-a="cp" data-v="${k}">${c.name}</button>`).join('')}</div>${X.rng('جهد المصدر','ohR',0,12,1,0,' V')}<div class="ohC"></div></div>`,
  report:()=>({rows:S.log.length?S.log.map(r=>[COMP[r.c].name,r.V.toFixed(1),r.I.toFixed(3)]):[['','','']]})});
const L=new Lab(sec,{target:V(0,.4,.4),dist:a=>Math.max(4.2,6.6/a),exposure:.9});buildRoom(L);
const toast=m=>L.toast(m);
const board=Y.box(3.8,.06,2.0,0xc89a62,{roughness:.7});board.position.set(0,.03,.3);L.add(board);const BY=.06;
const ps=new THREE.Group();{const b=Y.box(.8,.45,.5,0x2f6fbf);b.position.y=.225;ps.add(b);const k=Y.cyl(.08,.08,.06,0x111111,24);k.rotation.x=Math.PI/2;k.position.set(.22,.2,.26);ps.add(k);ps.userData.k=k;
  const mk=Y.box(.012,.06,.01,0xffffff);mk.position.set(0,.04,.035);k.add(mk);castAll(ps);}ps.position.set(-1.4,BY,-.2);L.add(ps);const psl=KIT.lcd(.36,.12);psl.m.position.set(-1.55,BY+.3,.055);L.add(psl.m);L.label('مصدر الجهد',V(-1.4,.75,-.2),'');
const meter=(x,z,lb)=>{const g=new THREE.Group();const b=Y.box(.5,.3,.3,0xf0f0ee,{phys:true});b.position.y=.15;g.add(b);castAll(g);g.position.set(x,BY,z);L.add(g);const l=KIT.lcd(.42,.14);l.m.position.set(x,BY+.17,z+.155);L.add(l.m);L.label(lb,V(x,.6,z),'');return l;};
const am=meter(1.25,1.0,'الأميتر'),vm=meter(.2,-.75,'الفولتميتر');
const holder=Y.box(.6,.06,.25,0x2b3036);holder.position.set(.2,BY+.03,.35);L.add(holder);
const res=new THREE.Group();{const body=Y.cyl(.07,.07,.36,0xd8c49a,24);body.rotation.z=Math.PI/2;res.add(body);res.userData.bands=[-.1,-.03,.04,.12].map(x=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.072,.072,.03,24),KIT.mat(0x111111));b.rotation.z=Math.PI/2;b.position.x=x;res.add(b);return b;});
  const leads=Y.cyl(.008,.008,.6,0xb9c0c4,8,{metalness:.8});leads.rotation.z=Math.PI/2;res.add(leads);castAll(res);}res.position.set(.2,BY+.17,.35);L.add(res);
const lampG=new THREE.Group();{const sk=Y.cyl(.05,.05,.1,0xb9c0c4,16,{metalness:.8});sk.position.y=.05;const gl=new THREE.Mesh(new THREE.SphereGeometry(.12,24,16),new THREE.MeshStandardMaterial({color:0xd8d8d0,emissive:0xff9a00,emissiveIntensity:0,transparent:true,opacity:.95}));gl.material.userData.see=1;gl.position.y=.2;
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:P3.glowTex(),color:0xffb020,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));halo.position.y=.2;lampG.add(sk,gl,halo);lampG.userData={gl,halo};castAll(lampG);}
lampG.position.set(.2,BY+.06,.35);L.add(lampG);const compL=L.label('',V(.2,.62,.35),'');
const W=(pts)=>L.add(tubeM(pts.map(p=>V(p[0],BY+.03,p[1])),.018,0xa01010));
W([[-1.1,-.2],[-1.1,.35],[-.1,.35]]);W([[.5,.35],[1.25,.35],[1.25,.85]]);W([[1.0,1.0],[-1.7,1.0],[-1.7,-.2]]);W([[-.1,.35],[-.1,-.65]]);W([[.5,.35],[.5,-.65]]);
function draw(){const i=I();psl.set(S.V.toFixed(1)+' V');vm.set(S.V.toFixed(2)+' V');am.set(i.toFixed(3)+' A');X.txt(sec,'ohV',S.V.toFixed(2)+' V');X.txt(sec,'ohA',i.toFixed(3)+' A');ps.userData.k.rotation.z=-(S.V/12)*Math.PI*1.5+.75*Math.PI;
  const isL=S.comp==='lamp';res.visible=!isL;lampG.visible=isL;compL.textContent=COMP[S.comp].name;
  if(!isL){const cols=S.comp==='r10'?[0x8b4513,0x111111,0x111111,0xd4af37]:[0xd9452e,0x111111,0x111111,0xd4af37];res.userData.bands.forEach((b,k)=>b.material.color.copy($lc(cols[k])));}
  else{const p=Math.min(1,S.V*i/12);lampG.userData.gl.material.emissiveIntensity=p>0?.3+.7*p:0;lampG.userData.halo.material.opacity=p>0?.3+.6*p:0;lampG.userData.halo.scale.setScalar(.3+.6*p);}
  sec.$$('[data-a="cp"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.comp));}
function setV(v){S.V=clamp(Math.round(v),0,12);sec.$('#ohR').value=S.V;sec.$('#ohR-o').textContent=S.V+' V';P3.click();draw();render();}
function rec(){if(S.V<=0){toast('ارفع الجهد أولًا.');return;}const i=+I().toFixed(3);S.log=S.log.filter(r=>!(r.c===S.comp&&r.V===S.V));S.log.push({c:S.comp,V:S.V,I:i});S.log.sort((a,b)=>a.c.localeCompare(b.c)||a.V-b.V);P3.good();
  toast(`✓ سُجّل: ${S.V.toFixed(1)} V ← ${i.toFixed(3)} A. المقاومة = ${(S.V/i).toFixed(1)} Ω.`);render();renderNB();}
qWire(sec,S,()=>render());
function render(){const n=k=>S.log.filter(r=>r.c===k).length,ready=Object.keys(COMP).filter(k=>n(k)>=3).length>=2;let html=`<p class="p3-txt">${hint('ohm')} اقرأ الأميتر والفولتميتر ثم سجّل القراءة. اجمع 3 قراءات على الأقل لعنصرين.</p>`;
  let c=`<div class="p3-acts"><button class="p3-b pri" data-a="rc">📝 سجّل القراءة</button></div>`;if(ready)c+=`<h4 class="p3-h" style="margin-top:10px">استنتج</h4>`+qHTML(Q,S);
  sec.steps(['غيّر الجهد','اقرأ وسجّل','استنتج'],ready?2:S.log.length?1:0,COMP[S.comp].name+' — '+S.V+' V',html);sec.$('.ohC').innerHTML=c;}
const COL={r10:'#0f6b5e',r20:'#e0703f',lamp:'#8e44ad'};
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>العنصر</th><th>V</th><th>I (A)</th><th>R (Ω)</th></tr></thead><tbody>${S.log.length?S.log.map(r=>`<tr><td>${COMP[r.c].name}</td><td class="n">${r.V}</td><td class="n">${r.I.toFixed(3)}</td><td class="n">${(r.V/r.I).toFixed(1)}</td></tr>`).join(''):'<tr><td colspan="4">—</td></tr>'}</tbody></table>`+
  (S.log.length?KIT.chart({w:330,h:190,xl:'الجهد (V)',yl:'التيار (A)',xmin:0,xmax:12,ymin:0,ymax:1.2,xticks:[0,2,4,6,8,10,12],legend:true,series:Object.keys(COMP).filter(k=>S.log.some(r=>r.c===k)).map(k=>({c:COL[k],name:COMP[k].name,dots:true,pts:[[0,0],...S.log.filter(r=>r.c===k).map(r=>[r.V,r.I])]}))}):'');}
X.side(sec,{cp:b=>{S.comp=b.dataset.v;P3.click();draw();render();},rc:rec,qc:()=>qCheck(L,Q,S,render,' ارجع إلى الرسم البياني.')});
sec.$('#ohR').addEventListener('input',e=>setV(+e.target.value));
draw();render();renderNB();
};

/* =====================================================================
   حركة المقذوفات
   ===================================================================== */
const PROJ={};EXP_MODS.proj=PROJ;
PROJ.init=function(){gm();
const GR=9.8,H0=.3;
const Q=[{q:'زاوية الإطلاق التي تعطي أكبر مدى أفقي (على أرض مستوية):',o:{a30:'30°',a45:'45°',a60:'60°'},a:'a45'},{q:'المدى عند الإطلاق بزاوية 30° مقارنة بزاوية 60° (السرعة نفسها):',o:{same:'متساوٍ تقريبًا',more:'أكبر',less:'أصغر'},a:'same'},
  {q:'عند مضاعفة سرعة الإطلاق (الزاوية نفسها) فإن المدى:',o:{x2:'يتضاعف',x4:'يتضاعف أربع مرات',same:'لا يتغير'},a:'x4'},{q:'المركبة الأفقية لسرعة المقذوف أثناء الطيران (بإهمال مقاومة الهواء):',o:{c:'ثابتة',up:'تزداد',down:'تتناقص'},a:'c'}];
const S={ang:45,v0:8,step:'aim',log:[],last:null,qa:{},qc:false,busy:false};P3.dbg.proj=S;
const sec=Y.sec('proj',{grade:'المرحلة الثانوية',lesson:'الحركة في بعدين',
  hud:`<div class="p3-row">${X.m('الزاوية','pjA',1)}${X.m('السرعة','pjV')}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4>${X.rng('زاوية الإطلاق','pjAr',15,75,5,45,'°')}${X.rng('سرعة الإطلاق','pjVr',4,12,1,8,' m/s')}<div class="pjC"></div></div>`,
  report:()=>({rows:S.log.length?S.log.map((r,i)=>[String(i+1),String(r.ang),String(r.v0),r.R.toFixed(2),r.H.toFixed(2),r.T.toFixed(2)]):[['','','','','','']]})});
const L=new Lab(sec,{target:V(.5,.6,0),dist:a=>Math.max(6.0,9.2/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
const PX=.4;/* units per metre */const X0=-1.8;const sx=m=>X0+m*PX,sy=m=>m*PX;
const field=new THREE.Mesh(new THREE.BoxGeometry(7.6,.04,1.6),KIT.mat(0x5e9e4a,{roughness:.9}));field.position.set(X0+3.5,.02,0);field.receiveShadow=true;L.add(field);
const tapeT=canvasTex(2048,128,c=>{c.fillStyle='#f6d34a';c.fillRect(0,0,2048,128);c.fillStyle='#10302c';c.strokeStyle='#10302c';c.font='bold 40px "IBM Plex Mono",monospace';c.textAlign='center';for(let i=0;i<=160;i++){const x=i/160*2048;c.lineWidth=i%10?2:5;c.beginPath();c.moveTo(x,0);c.lineTo(x,i%10?(i%5?20:32):46);c.stroke();if(!(i%10))c.fillText(String(i/10),x,96);}});
const tape=new THREE.Mesh(new THREE.PlaneGeometry(16*PX,.16),new THREE.MeshStandardMaterial({map:tapeT,roughness:.7}));tape.rotation.x=-Math.PI/2;tape.position.set(X0+8*PX,.045,.35);L.add(tape);L.label('شريط قياس (m)',V(X0+8*PX,.15,.6),'');
const lg=new THREE.Group();lg.position.set(X0,0,0);L.add(lg);const lb=Y.box(.35,.2,.35,0x2b3036);lb.position.y=.1;lg.add(lb);
const barrel=new THREE.Group();barrel.position.y=sy(H0)-.0;lg.add(barrel);const br=Y.cyl(.07,.08,.38,0x3d6fb2,20,{metalness:.4});br.rotation.z=-Math.PI/2;br.position.x=.19;barrel.add(br);
const prot=new THREE.Mesh(new THREE.CircleGeometry(.3,32,0,Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,side:THREE.DoubleSide}));prot.position.set(X0,sy(H0),.12);prot.userData.noEdge=1;L.add(prot);
const ball=new THREE.Mesh(new THREE.SphereGeometry(.06,20,14),KIT.mat(0xe0703f,{roughness:.35}));ball.castShadow=true;L.add(ball);
const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(.02,8,6),new THREE.MeshBasicMaterial({color:0xffe060}),200);dots.count=0;L.add(dots);
const mark=new THREE.Mesh(new THREE.TorusGeometry(.08,.015,8,24),new THREE.MeshBasicMaterial({color:0xd0302a}));mark.rotation.x=Math.PI/2;mark.visible=false;L.add(mark);
const Lns=lens(sec,'مكبّر شريط القياس');
function aim(){const a=S.ang*Math.PI/180;barrel.rotation.z=a;ball.position.set(X0+Math.cos(a)*.38,sy(H0)+Math.sin(a)*.38,0);X.txt(sec,'pjA',S.ang+'°');X.txt(sec,'pjV',S.v0+' m/s');}
async function fire(){if(S.busy||S.step!=='aim')return;S.busy=true;sync();const a=S.ang*Math.PI/180,vx=S.v0*Math.cos(a),vy=S.v0*Math.sin(a),y0=H0+.9*Math.sin(a)*.9,x0=.9*Math.cos(a)*.9;
  const T=(vy+Math.sqrt(vy*vy+2*GR*y0))/GR,R=x0+vx*T,H=y0+vy*vy/(2*GR);dots.count=0;mark.visible=false;Lns.hide();P3.whoosh();const d=new THREE.Object3D();let last=-1;
  await L.tw(Math.max(900,T*900),k=>{const t=k*T,x=x0+vx*t,y=y0+vy*t-.5*GR*t*t;ball.position.set(sx(x),sy(Math.max(0,y))+.06,0);const di=Math.floor(t/.06);if(di!==last&&dots.count<200){last=di;d.position.copy(ball.position);d.updateMatrix();dots.setMatrixAt(dots.count++,d.matrix);dots.instanceMatrix.needsUpdate=true;}});
  P3.click();S.last={ang:S.ang,v0:S.v0,R,H,T};mark.position.set(sx(R),.05,0);mark.visible=true;S.step='read';S.busy=false;Lns.show(R,{minor:.1,major:.5,ppu:320,vert:false,min:0,max:16,unit:'m'});sync();render();}
function check(){const x=val(sec);if(isNaN(x)){toast('اكتب الرقم أولًا.');return;}const r=S.last;
  if(Math.abs(x-r.R)<=.06){S.log.push({...r});S.step='aim';P3.good();toast(`✓ المدى ≈ ${r.R.toFixed(2)} m. أقصى ارتفاع ${r.H.toFixed(2)} m، وزمن الطيران ${r.T.toFixed(2)} s.`);Lns.hide();aim();renderNB();}
  else{P3.bad&&P3.bad();toast('اقرأ شريط القياس في المكبّر عند الخط الأحمر؛ كل خط صغير = 0.1 m.');}render();}
qWire(sec,S,()=>render());
function render(){let title,html,c='';const ready=S.log.length>=5;
  if(S.step==='aim'){title='اضبط الإطلاق';html=`<p class="p3-txt">${hint('proj')} (أطلقت ${S.log.length} مرة؛ نحتاج 5 مرات على الأقل.)</p>`;c=`<div class="p3-acts"><button class="p3-b pri" data-a="fi">🚀 أطلق</button></div>`+(ready?`<h4 class="p3-h" style="margin-top:10px">استنتج</h4>`+qHTML(Q,S):'');}
  else{title='اقرأ المدى الأفقي';html=`<p class="p3-txt">اقرأ موضع سقوط الكرة على شريط القياس في المكبّر.</p>`;c=numIn('m');}
  sec.steps(['اضبط','أطلق واقرأ','استنتج'],ready&&S.step==='aim'?2:S.step==='aim'?0:1,title,html);sec.$('.pjC').innerHTML=c;sync();}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>#</th><th>°</th><th>m/s</th><th>المدى</th><th>الارتفاع</th><th>الزمن</th></tr></thead><tbody>${S.log.length?S.log.map((r,i)=>`<tr><td>${i+1}</td><td class="n">${r.ang}</td><td class="n">${r.v0}</td><td class="n">${r.R.toFixed(2)}</td><td class="n">${r.H.toFixed(2)}</td><td class="n">${r.T.toFixed(2)}</td></tr>`).join(''):'<tr><td colspan="6">—</td></tr>'}</tbody></table>`;}
function sync(){const lock=S.busy||S.step!=='aim';sec.$('#pjAr').disabled=lock;sec.$('#pjVr').disabled=lock;sec.$$('.pjC button').forEach(b=>b.disabled=S.busy);}
X.side(sec,{fi:fire,ck:check,qc:()=>qCheck(L,Q,S,render)});
sec.$('#pjAr').addEventListener('input',e=>{S.ang=+e.target.value;sec.$('#pjAr-o').textContent=S.ang+'°';aim();});
sec.$('#pjVr').addEventListener('input',e=>{S.v0=+e.target.value;sec.$('#pjVr-o').textContent=S.v0+' m/s';aim();});
aim();render();renderNB();
};

/* =====================================================================
   انكسار الضوء
   ===================================================================== */
const REFR={};EXP_MODS.refr=REFR;
REFR.init=function(){gm();
const N=1.50,crit=Math.asin(1/N)*180/Math.PI,D=Math.PI/180,sin=d=>Math.sin(d*D);
const Q=[{q:'عند انتقال الضوء من الهواء إلى الزجاج ينكسر:',o:{to:'مقتربًا من العمود المقام',away:'مبتعدًا عن العمود المقام',none:'لا ينكسر'},a:'to'},{q:'النسبة (جا زاوية السقوط ÷ جا زاوية الانكسار) في جدولك:',o:{c:'ثابتة تقريبًا',up:'تزداد',down:'تقل'},a:'c'},
  {q:'عندما يسقط الضوء عموديًا على السطح (زاوية 0°):',o:{s:'يمر دون أن ينحرف',b:'ينكسر بزاوية كبيرة',r:'ينعكس كليًا'},a:'s'},{q:'يحدث الانعكاس الكلي الداخلي عندما ينتقل الضوء:',o:{a:'من الزجاج إلى الهواء بزاوية أكبر من الزاوية الحرجة',b:'من الهواء إلى الزجاج بأي زاوية',c:'من الزجاج إلى الهواء بزاوية صغيرة'},a:'a'}];
const S={mode:'ag',i:30,log:[],step:'read',nOK:false,qa:{},qc:false};P3.dbg.refr=S;
function res(){const s=sin(S.i);if(S.mode==='ag')return{r:Math.asin(s/N)/D,tir:false};const x=N*s;return x>1?{r:null,tir:true}:{r:Math.asin(x)/D,tir:false};}
const sec=Y.sec('refr',{grade:'المرحلة الثانوية',lesson:'الضوء',
  hud:`<div class="p3-row">${X.m('زاوية السقوط','rfI',1)}${X.m('الاتجاه','rfM')}</div>`,
  side:`<div class="p3-box"><div class="p3-acts"><button class="p3-b" data-a="m" data-v="ag">من الهواء إلى الزجاج</button><button class="p3-b" data-a="m" data-v="ga">من الزجاج إلى الهواء</button></div>${X.rng('زاوية السقوط','rfR',0,80,5,30,'°')}<div class="rfC"></div></div>`,
  report:()=>({rows:S.log.length?S.log.map(q=>[q.mode==='ag'?'هواء ← زجاج':'زجاج ← هواء',String(q.i),q.tir?'انعكاس كلي':q.r.toFixed(1)]):[['','','']]})});
const L=new Lab(sec,{target:V(0,.3,.2),dist:a=>Math.max(3.6,5.6/a),exposure:.85});buildRoom(L);
const toast=m=>L.toast(m);
const RR=1.1,OY=.09;
const disc=new THREE.Mesh(new THREE.CylinderGeometry(RR+.2,RR+.2,.04,96),new THREE.MeshStandardMaterial({roughness:.8,map:canvasTex(1024,1024,c=>{c.fillStyle='#fbfaf4';c.fillRect(0,0,1024,1024);c.translate(512,512);c.strokeStyle='#222';c.fillStyle='#222';c.textAlign='center';c.font='bold 30px "IBM Plex Mono",monospace';
  for(let d=0;d<360;d+=2){const a=d*D,l=d%10?16:d%30?28:40,r=500;c.lineWidth=d%10?2:4;c.beginPath();c.moveTo(Math.sin(a)*r,-Math.cos(a)*r);c.lineTo(Math.sin(a)*(r-l),-Math.cos(a)*(r-l));c.stroke();
    if(d%30===0){const lab=d<=90?d:d<=180?180-d:d<=270?d-180:360-d;c.fillText(String(lab),Math.sin(a)*(r-66),-Math.cos(a)*(r-66)+10);}}
  c.setLineDash([16,12]);c.lineWidth=3;c.beginPath();c.moveTo(0,-500);c.lineTo(0,500);c.stroke();c.setLineDash([]);c.lineWidth=3;c.beginPath();c.moveTo(-500,0);c.lineTo(500,0);c.stroke();})}));
disc.position.set(0,.02,0);disc.receiveShadow=true;L.add(disc);
const block=new THREE.Mesh(new THREE.CylinderGeometry(RR*.78,RR*.78,.12,64,1,false,Math.PI/2,Math.PI),new THREE.MeshPhysicalMaterial({color:0xcfe9f4,roughness:.08,transparent:true,opacity:.55,clearcoat:1}));block.material.userData.glass=1;block.position.set(0,OY,0);L.add(block);
L.label('قالب زجاجي نصف دائري',V(0,.3,RR*.5),'');L.label('العمود المقام',V(0,.15,-RR-.15),'');
const laser=new THREE.Group();{const b=Y.box(.34,.12,.14,0x2b3036);b.position.x=-.17;const tipm=Y.cyl(.03,.03,.04,0xd0302a,12);tipm.rotation.z=Math.PI/2;laser.add(b,tipm);castAll(laser);}L.add(laser);
const bm=new THREE.MeshBasicMaterial({color:0xff2a1a});const beams=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,8),bm);m.userData.noEdge=1;L.add(m);return m;});
const glows=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1,8),new THREE.MeshBasicMaterial({color:0xff4030,transparent:true,opacity:.25,depthWrite:false}));m.userData.noEdge=1;L.add(m);return m;});
function seg(i,a,b,op=1){const m=beams[i],g=glows[i];if(!a){m.visible=g.visible=false;return;}m.visible=g.visible=true;const d=b.clone().sub(a);[m,g].forEach(o=>{o.position.copy(a).add(b).multiplyScalar(.5);o.scale.set(1,d.length(),1);o.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());});m.material.opacity=op;}
/* polar point on table plane: angle from normal (z axis), side +z = "air" (behind), -z = glass half */
const P=(ang,glassSide,r=RR)=>V(Math.sin(ang*D)*r,OY,(glassSide?1:-1)*Math.cos(ang*D)*r);
const Lns=lens(sec,'مكبّر المنقلة (درجات)');
function draw(){const r=res(),O=V(0,OY,0);X.txt(sec,'rfI',S.i+'°');X.txt(sec,'rfM',S.mode==='ag'?'هواء ← زجاج':'زجاج ← هواء');
  /* block occupies z>0 half. ag: laser from air (z<0) toward centre; ga: from glass (z>0) */
  /* the glass half-block lies on the z<0 side; air is z>0 */
  const g=S.mode==='ga',si=Math.sin(S.i*D),ci=Math.cos(S.i*D);const src=V(-si*(RR+.35),OY,(g?-1:1)*ci*(RR+.35));laser.position.copy(src);laser.lookAt(O);laser.rotateY(-Math.PI/2);
  seg(0,src,O);
  if(r.tir){seg(1,O,V(si*RR,OY,-ci*RR));seg(2,null);Lns.hide();}
  else{seg(1,O,V(Math.sin(r.r*D)*RR,OY,(g?1:-1)*Math.cos(r.r*D)*RR));seg(2,O,V(si*RR*.8,OY,(g?-1:1)*ci*RR*.8),.25);Lns.show(r.r,{minor:1,major:5,ppu:22,vert:false,min:0,max:90,unit:'°'});}
  sec.$$('[data-a="m"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.mode));}
function setI(v){S.i=clamp(Math.round(v/5)*5,0,80);sec.$('#rfR').value=S.i;sec.$('#rfR-o').textContent=S.i+'°';P3.click();draw();render();}
function check(){const x=val(sec);if(isNaN(x)){toast('اكتب الرقم أولًا.');return;}
  if(S.step==='n'){if(Math.abs(x-N)<=.06){S.nOK=true;S.step='read';P3.good();toast('✓ معامل انكسار الزجاج ≈ 1.5، وهو ثابت لا يتغير بتغيّر زاوية السقوط.');}else{P3.bad&&P3.bad();toast('معامل الانكسار = جا زاوية السقوط ÷ جا زاوية الانكسار.');}render();return;}
  const r=res();if(r.tir)return;if(Math.abs(x-r.r)<=1.01){S.log=S.log.filter(q=>!(q.mode===S.mode&&q.i===S.i));S.log.push({mode:S.mode,i:S.i,r:Math.round(r.r*2)/2,tir:false});S.log.sort((a,b)=>a.mode.localeCompare(b.mode)||a.i-b.i);P3.good();toast(`✓ زاوية الانكسار ≈ ${r.r.toFixed(1)}°.`);
    if(!S.nOK&&S.log.filter(q=>q.mode==='ag'&&q.i>0).length>=3)S.step='n';}
  else{P3.bad&&P3.bad();toast('اقرأ الزاوية في مكبّر المنقلة عند الخط الأحمر؛ تُقاس الزاوية من العمود المقام.');}render();renderNB();}
function recTIR(){S.log=S.log.filter(q=>!(q.mode==='ga'&&q.i===S.i));S.log.push({mode:'ga',i:S.i,r:null,tir:true});S.log.sort((a,b)=>a.mode.localeCompare(b.mode)||a.i-b.i);P3.good();toast(`✓ انعكاس كلي داخلي عند ${S.i}°: الزاوية أكبر من الزاوية الحرجة (نحو ${crit.toFixed(0)}°).`);render();renderNB();}
qWire(sec,S,()=>render());
function render(){const r=res(),ag=S.log.filter(q=>q.mode==='ag'&&q.i>0),ready=ag.length>=4&&S.log.some(q=>q.tir);let title,html,c='';
  if(S.step==='n'){const q=ag[ag.length-1];title='احسب معامل انكسار الزجاج';html=`<p class="p3-txt">جا ${q.i}° ÷ جا ${q.r}° = ${sin(q.i).toFixed(3)} ÷ ${sin(q.r).toFixed(3)}</p>`;c=numIn('');}
  else if(r.tir){title='لا يخرج شعاع إلى الهواء!';html=`<p class="p3-txt">انعكس الضوء كله داخل الزجاج. سجّل هذه الملاحظة.</p>`;c=`<button class="p3-b pri" data-a="tr">سجّل: انعكاس كلي داخلي</button>`;}
  else{title=(S.mode==='ag'?'هواء ← زجاج':'زجاج ← هواء')+': السقوط '+S.i+'°';html=`<p class="p3-txt">${hint('refr')}${S.mode==='ga'?' جرّب زوايا كبيرة حتى يحدث الانعكاس الكلي.':''}</p>`;c=numIn('°');}
  if(ready&&S.step!=='n')c+=`<h4 class="p3-h" style="margin-top:10px">استنتج</h4>`+qHTML(Q,S);
  sec.steps(['اقرأ الزوايا','معامل الانكسار','الانعكاس الكلي','استنتج'],ready?3:S.step==='n'?1:S.nOK?2:0,title,html);sec.$('.rfC').innerHTML=c;}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>الاتجاه</th><th>السقوط</th><th>الانكسار</th><th>جا س ÷ جا ك</th></tr></thead><tbody>${S.log.length?S.log.map(q=>`<tr><td>${q.mode==='ag'?'هواء ← زجاج':'زجاج ← هواء'}</td><td class="n">${q.i}°</td><td class="n">${q.tir?'انعكاس كلي':q.r.toFixed(1)+'°'}</td><td class="n">${!q.tir&&q.i>0?(q.mode==='ag'?sin(q.i)/sin(q.r):sin(q.r)/sin(q.i)).toFixed(2):'—'}</td></tr>`).join(''):'<tr><td colspan="4">—</td></tr>'}</tbody></table>`;}
X.side(sec,{m:b=>{S.mode=b.dataset.v;if(S.step==='n')S.step='read';P3.click();draw();render();},ck:check,tr:recTIR,qc:()=>qCheck(L,Q,S,render)});
sec.$('#rfR').addEventListener('input',e=>setI(+e.target.value));
draw();render();renderNB();
};

/* =====================================================================
   نشاط الإنزيمات وأثر درجة الحرارة
   ===================================================================== */
const ENZ={};EXP_MODS.enz=ENZ;
ENZ.init=function(){gm();
const TEMPS=[0,20,37,60,80];const foam=T=>T<=37?6*Math.exp(-(((T-37)/22)**2)):6*Math.exp(-(((T-37)/15)**2));
const Q=[{q:'درجة الحرارة التي كان عندها نشاط الإنزيم أكبر:',o:{t20:'20 °س',t37:'37 °س',t80:'80 °س'},a:'t37'},{q:'قلّ نشاط الإنزيم كثيرًا عند 80 °س لأن:',o:{den:'الإنزيم بروتين يتلف (يتغيّر شكله) بالحرارة العالية',cold:'الجزيئات تتحرك ببطء',sub:'المادة المتفاعلة نفدت'},a:'den'},
  {q:'قلّ نشاط الإنزيم عند 0 °س لأن:',o:{slow:'الجزيئات تتحرك ببطء فتقل التصادمات',den:'الإنزيم تلف نهائيًا',none:'لا يوجد إنزيم في البطاطس'},a:'slow'},{q:'الغاز الذي أعاد إشعال الشظية المتوهجة:',o:{o2:'الأكسجين',co2:'ثاني أكسيد الكربون',h2:'الهيدروجين'},a:'o2'},
  {q:'الإنزيم:',o:{cat:'عامل مساعد حيوي يسرّع التفاعل ولا يُستهلك',fuel:'مادة غذائية تُستهلك في التفاعل',prod:'ناتج من نواتج التفاعل'},a:'cat'}];
const S={step:'add',res:{},tru:{},cur:0,splint:false,qa:{},qc:false,busy:false};P3.dbg.enz=S;
const sec=Y.sec('enz',{grade:'المرحلة الثانوية',lesson:'الإنزيمات',
  hud:`<div class="p3-row">${X.m('الزمن','ezT',1)}</div>`,
  side:`<div class="p3-box"><h4 class="p3-h">لوحة التحكم</h4><div class="ezC"></div></div>`,
  report:()=>({rows:TEMPS.map(T=>[String(T),S.res[T]!=null?S.res[T].toFixed(1):''])})});
const L=new Lab(sec,{target:V(0,.6,.4),dist:a=>Math.max(5.0,7.8/a),exposure:.95});buildRoom(L);
const toast=m=>L.toast(m);
const U=.12;/* units per cm of foam */const XS=TEMPS.map((_,i)=>-2.0+i*1.0);
const U2=TEMPS.map((T,i)=>{const x=XS[i];const bt=X.glassBox(.7,.45,.6);bt.position.set(x,0,.4);L.add(bt);const w=new THREE.Mesh(new THREE.BoxGeometry(.66,.38,.56),new THREE.MeshStandardMaterial({color:T<10?0xbfe6ff:T>50?0xf0b890:0xbfe0e8,transparent:true,opacity:.4}));w.material.userData.see=1;w.position.set(x,.21,.4);L.add(w);
  const tt=TestTube(.08,1.2);tt.g.position.set(x,.05,.4);L.add(tt.g);tt.seg(0,.3);setCol(tt.lm,0xdfeef3);tt.lm.userData.see=1;
  const fm=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,1,20),KIT.mat(0xfaf8f0,{roughness:.9}));fm.position.set(x,.38,.4);fm.scale.y=.001;L.add(fm);
  const ruler=new THREE.Mesh(new THREE.PlaneGeometry(.1,8*U),new THREE.MeshStandardMaterial({map:canvasTex(96,768,c=>{c.fillStyle='#f3efe2';c.fillRect(0,0,96,768);c.strokeStyle='#333';c.fillStyle='#222';c.font='bold 28px monospace';for(let mm=0;mm<=80;mm++){const y=768-mm*9.6;c.lineWidth=mm%10?1.5:4;c.beginPath();c.moveTo(0,y);c.lineTo(mm%10?20:mm%5?28:44,y);c.stroke();if(mm%10===0&&mm)c.fillText(String(mm/10),50,y+10);}}),roughness:.7}));
  ruler.position.set(x+.14,.38+4*U,.48);L.add(ruler);const c=P3.card([{t:T+'°C',s:110}],.32,.14,{bd:'#ffffff'});c.position.set(x,.15,.72);L.add(c);
  const pot=new THREE.Mesh(RBox(.08,.06,.08,.015),KIT.mat(0xe9d9a0,{roughness:.8}));pot.position.set(x-.1,.03,1.05);L.add(pot);
  if(T<10)for(let k=0;k<3;k++){const ic=new THREE.Mesh(RBox(.1,.08,.1,.02),new THREE.MeshPhysicalMaterial({color:0xe8f6ff,roughness:.1,clearcoat:1}));ic.position.set(x-.2+k*.18,.44,.25);L.add(ic);}
  return {T,x,tt,fm,pot};});
L.label('فوق أكسيد الهيدروجين 5 mL في كل أنبوب',V(0,1.75,.4),'');L.label('قطع البطاطس',V(0,.25,1.15),'');
const steam=X.steam(L,30);const bub=Bubbles(150,{op:.8});L.scene.add(bub.mesh);
const spl=new THREE.Group();{const s=Y.cyl(.012,.012,.6,0xc9a36b,8);s.position.y=.3;const ember=new THREE.Mesh(new THREE.SphereGeometry(.02,10,8),new THREE.MeshBasicMaterial({color:0xff5010}));ember.position.y=.6;spl.add(s,ember);spl.userData.ember=ember;castAll(spl);}
spl.position.set(2.6,0,1.0);spl.rotation.z=.3;L.add(spl);const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:P3.glowTex(),color:0xffa020,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));fl.scale.setScalar(.25);spl.add(fl);fl.position.y=.65;
L.label('شظية متوهجة',V(2.6,.85,1.0),'');
let H=TEMPS.map(()=>0);
P3.loop(L,(dt,t)=>{bub.update(dt,t);for(let i=bub.B.length-1;i>=0;i--)if(bub.B[i].y>=bub.B[i].top-.001)bub.B.splice(i,1);if(Math.random()<dt*5)steam.emit(V(XS[4]+(Math.random()-.5)*.5,.45,.4),.3,.2,.3,.25);steam.tick(dt);
  if(S.splint)fl.material.opacity=.6+.3*Math.sin(t*20);});
function pose(){U2.forEach((u,i)=>{const h=H[i]*U;u.fm.scale.y=Math.max(.001,h);u.fm.position.y=.38+h/2;});}
const Lns=lens(sec,'مكبّر المسطرة (cm)');
const showLens=()=>{const T=TEMPS[S.cur];Lns.show(S.tru[T],{minor:.1,major:1,ppu:120,down:false,min:0,max:8,unit:'cm'});};
async function add(){if(S.busy||S.step!=='add')return;S.busy=true;sync();
  for(const u of U2){await L.arc(u.pot,V(u.x,1.4,.4),500,1.4);await L.tw(300,q=>u.pot.position.y=1.4-.98*q);u.pot.visible=false;}
  TEMPS.forEach(T=>S.tru[T]=Math.max(0,Math.round((foam(T)+(Math.random()-.5)*.2)*10)/10));S.step='wait';render();
  await L.tw(6000,k=>{TEMPS.forEach((T,i)=>{H[i]=S.tru[T]*(1-Math.exp(-k*3))/(1-Math.exp(-3));if(Math.random()<S.tru[T]/6*.8)bub.spawn(XS[i]+(Math.random()-.5)*.06,.12,.4,.008,.36,.25);});pose();X.txt(sec,'ezT',Math.round(k*60)+' s');});
  S.busy=false;S.step='read';S.cur=0;L.focus(V(XS[0]+.6,1.1,1.9),V(XS[0],.6,.4),800);showLens();sync();render();}
function check(){const x=val(sec);if(isNaN(x)){toast('اكتب الرقم أولًا.');return;}const T=TEMPS[S.cur];
  if(Math.abs(x-S.tru[T])<=.15){S.res[T]=S.tru[T];P3.good();toast(`✓ ارتفاع الرغوة عند ${T}°C ≈ ${S.tru[T].toFixed(1)} cm.`);const nx=TEMPS.findIndex(t=>S.res[t]==null);
    if(nx>=0){S.cur=nx;L.focus(V(XS[nx]+.6,1.1,1.9),V(XS[nx],.6,.4),700);showLens();}else{S.step='splint';Lns.hide();L.home(700);}}
  else{P3.bad&&P3.bad();toast('اقرأ المسطرة في العدسة المكبّرة عند الخط الأحمر (قمة الرغوة).');}render();renderNB();}
async function splint(){if(S.busy||S.step!=='splint')return;S.busy=true;sync();const u=U2[2];await L.arc(spl,V(u.x+.05,.9+H[2]*U,.4),900,1.6);spl.rotation.z=.1;
  await L.tw(800,()=>{});S.splint=true;fl.material.opacity=.8;spl.userData.ember.material.color.set(0xffd040);P3.good();S.busy=false;S.step='q';toast('✓ اشتعلت الشظية المتوهجة من جديد داخل الأنبوب: الغاز الناتج يساعد على الاشتعال.');render();renderNB();}
qWire(sec,S,()=>render());
function render(){const idx={add:0,wait:0,read:1,splint:2,q:3}[S.step];let title,html,c='';
  if(S.step==='add'){title='ابدأ التفاعل';html=`<p class="p3-txt">في كل أنبوب 5 mL من فوق أكسيد الهيدروجين داخل حمام مائي بدرجة حرارة مختلفة. أضف قطعة بطاطس (فيها إنزيم الكاتاليز) إلى كل أنبوب.</p>`;c=`<button class="p3-b pri" data-a="ad">🥔 أضف قطع البطاطس</button>`;}
  else if(S.step==='wait'){title='راقب الرغوة لمدة دقيقة…';html=`<p class="p3-txt">الرغوة فقاعات غاز ينتج من تحلل فوق أكسيد الهيدروجين بفعل الإنزيم.</p>`;}
  else if(S.step==='read'){title='قِس ارتفاع الرغوة عند '+TEMPS[S.cur]+'°C';html=`<p class="p3-txt">اقرأ المسطرة في العدسة المكبّرة عند الخط الأحمر (قمة الرغوة).</p>`;c=numIn('cm');}
  else if(S.step==='splint'){title='ما الغاز الناتج؟';html=`<p class="p3-txt">قرّب شظية متوهجة من فوهة الأنبوب الذي فيه أكثر رغوة (37°C).</p>`;c=`<button class="p3-b pri" data-a="sp">🔥 اختبر بالشظية المتوهجة</button>`;}
  else{title='استنتج';html=`<p class="p3-txt">أجب عن الأسئلة.</p>`;c=qHTML(Q,S);}
  sec.steps(['أضف البطاطس','قِس الرغوة','اختبر الغاز','استنتج'],idx,title,html);sec.$('.ezC').innerHTML=c;sync();}
function renderNB(){sec.$('.p3-nb').innerHTML=`<table class="p3-t"><thead><tr><th>°س</th><th>ارتفاع الرغوة (cm)</th></tr></thead><tbody>${TEMPS.map(T=>`<tr><td class="n">${T}</td><td class="n">${S.res[T]!=null?S.res[T].toFixed(1):'—'}</td></tr>`).join('')}</tbody></table>`+
  (Object.keys(S.res).length?KIT.chart({w:330,h:180,xl:'درجة الحرارة (°س)',yl:'الرغوة (cm)',xmin:0,xmax:80,ymin:0,ymax:7,xticks:[0,20,40,60,80],series:[{c:'#2a9d8f',name:'الرغوة',dots:true,pts:TEMPS.filter(T=>S.res[T]!=null).map(T=>[T,S.res[T]])}]}):'')+(S.splint?'<p class="x-note">اختبار الشظية: اشتعلت الشظية المتوهجة من جديد.</p>':'');}
function sync(){sec.$$('.ezC button').forEach(b=>b.disabled=S.busy);}
X.side(sec,{ad:add,ck:check,sp:splint,qc:()=>qCheck(L,Q,S,render)});
render();renderNB();
};

X.reg(['titr','rate','gas','ohm','proj','refr','enz']);
})();
