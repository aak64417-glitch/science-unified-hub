/* ===== مسار التقدم — تقارير ملف الإنجاز الإضافية + استعراض البرامج الإثرائية (لوحة المعلم) =====
   1) تقرير المشاركة والاستفادة في الخطة العلاجية (دون أسماء): من فُعّلت له الخطة، ومن دخل، ومن تدرّب، ومن استفاد، ومن لم يشارك + إعادة القياس.
   2) تقرير البرامج الإثرائية المقدَّمة للطلاب (دون أسماء): تقرير مستقل لكل برنامج بمحتواه ومؤشرات تنفيذه.
   3) استعراض البرامج الإثرائية لجميع الصفوف بمحتواها كاملًا، مع تجربتها كطالب.
   كل الأرقام تُحسب لحظيًا من سجل المنصة عند فتح التقرير. */
(function(){
"use strict";
if(!document.getElementById("reportWrap"))return;
const PRG=window.PROGRAMS||[],PK=p=>"برنامج:"+p.id,GN=["","الأول المتوسط","الثاني المتوسط","الثالث المتوسط"],TERM=["","الفصل الدراسي الأول","الفصل الدراسي الثاني"];
const CNS={1:"مانع المعيدي",3:"يحيى العيسى"};
const eCls=s=>String(s.class_name||"").replace(/^إثراء\s*/,""),eGrade=s=>classGrade(eCls(s)),enAct=()=>enrStudents.filter(x=>x.active);
const purple=h=>h.replace('class="rp-head"','class="rp-head en-head"').replace("🧬","🌟");
const nowDate=()=>new Date().toLocaleDateString("ar-SA",{timeZone:"Asia/Riyadh",dateStyle:"long"});
const rpCls=()=>$("rpClass").value;

/* =================== 1) الخطة العلاجية: المشاركة والاستفادة =================== */
const CAT={high:["أتقن (80% فأكثر)","#2f9e44"],mid:["استفاد (50–79%)","#1c7ed6"],low:["مشاركة محدودة (أقل من 50%)","#f08c00"],visit:["دخل ولم يتدرّب","#e8590c"],none:["لم يشارك (لم يدخل)","#e03131"]};
function remData(){const cls=rpCls();
 const pool=students.filter(x=>x.active&&!isArch(x.class_name)&&(cls==="all"||x.class_name===cls));
 const st=pool.map(s=>{const x=studentStats(s);x.g=studentGrade(s);x.cat=!x.keys.length?"na":x.attempts?(x.progress>=80?"high":x.progress>=50?"mid":"low"):(x.loginN?"visit":"none");return x});
 const planned=st.filter(x=>x.cat!=="na"),cnt={};Object.keys(CAT).forEach(k=>cnt[k]=planned.filter(x=>x.cat===k).length);
 const entered=planned.filter(x=>x.loginN||x.attempts).length,trained=planned.filter(x=>x.attempts).length,benefited=cnt.high+cnt.mid;
 /* إعادة القياس: المحاولة الأولى مقابل أفضل محاولة لكل مهارة تدرّب عليها الطالب أكثر من مرة */
 const ids=new Set(pool.map(s=>s.id)),seq={};
 results.filter(r=>ids.has(r.student_id)&&+r.total_count>0&&r.assessment_kind!==REVIEW_KIND).forEach(r=>{const k=r.student_id+"|"+r.lesson_key+"|"+r.skill_title;(seq[k]=seq[k]||[]).push(r)});
 let rm=0,f=0,b=0;const impSt=new Set(),rmSt=new Set();
 Object.entries(seq).forEach(([k,a])=>{if(a.length<2)return;a.sort((x,y)=>String(x.recorded_at).localeCompare(String(y.recorded_at)));const r0=a[0].correct_count/a[0].total_count,rb=Math.max(...a.map(r=>r.correct_count/r.total_count));rm++;f+=r0;b+=rb;const sid=k.split("|")[0];rmSt.add(sid);if(rb>r0)impSt.add(sid)});
 const grp=(key,list)=>[...new Set(list.map(key))].sort((a,b)=>typeof a==="number"?a-b:classSort(a,b)).map(v=>{const x=list.filter(q=>key(q)===v),p=x.filter(q=>q.cat!=="na");
  return {v,n:x.length,planned:p.length,trained:p.filter(q=>q.attempts).length,ben:p.filter(q=>q.cat==="high"||q.cat==="mid").length,mast:p.filter(q=>q.cat==="high").length,non:p.filter(q=>q.cat==="none"||q.cat==="visit").length,prog:p.length?Math.round(p.reduce((a,q)=>a+q.progress,0)/p.length):0}});
 const perLesson=LESSON_TITLES.map((t,i)=>{const asg=planned.filter(x=>x.keys.some(k=>lessonIdx(k)===i));if(!asg.length)return null;const pp=asg.map(x=>x.per.find(q=>lessonIdx(q.k)===i)).filter(Boolean);
  return {t,n:asg.length,tr:asg.filter(x=>results.some(r=>r.student_id===x.s.id&&lessonIdx(r.lesson_key)===i)).length,m:pp.filter(p=>p.m>=p.need).length}}).filter(Boolean).sort((a,b)=>b.n-a.n||b.m-a.m);
 return {cls,pool,st,planned,cnt,entered,trained,benefited,rm,f:rm?Math.round(f*100/rm):0,b:rm?Math.round(b*100/rm):0,imp:impSt.size,rmSt:rmSt.size,
  grades:grp(x=>x.g,st),classes:grp(x=>x.s.class_name,st),perLesson,avgP:planned.length?Math.round(planned.reduce((a,x)=>a+x.progress,0)/planned.length):0,
  secs:planned.reduce((a,x)=>a+x.secs,0),attempts:planned.reduce((a,x)=>a+x.attempts,0),logins:planned.reduce((a,x)=>a+x.loginN,0)}}
function funnel(rows,top){top=top||1;return `<div class="mr-fun">${rows.map((r,i)=>`<div class="mr-fr"><span class="mr-fl">${r[1]}</span><div class="mr-fb"><i style="width:${Math.max(r[0]?7:0,Math.round(r[0]*100/top))}%;background:${r[2]}"></i></div><b>${r[0]}<small>${i?" ("+pct(r[0],top)+"%)":""}</small></b></div>`).join("")}</div>`}
function catStrip(d){const keys=Object.keys(CAT),n=d.planned.length||1;return `<div class="rp-strip">${keys.map(k=>d.cnt[k]?`<i style="flex:${d.cnt[k]};background:${CAT[k][1]}">${d.cnt[k]}</i>`:"").join("")||'<i style="flex:1;background:#dee2e6">لا بيانات بعد</i>'}</div><div class="rp-legend">${keys.map(k=>`<span><i style="background:${CAT[k][1]}"></i>${CAT[k][0]}: <b>${d.cnt[k]}</b> (${pct(d.cnt[k],n)}%)</span>`).join("")}</div>`}
function grpTable(rows,label,fmt){return rows.length?`<div class="rp-tw"><table class="rp-t"><thead><tr><th>${label}</th><th>المستهدفون</th><th>فُعّلت لهم الخطة</th><th>تدرّبوا</th><th>استفادوا</th><th>أتقنوا</th><th>لم يشاركوا</th><th>نسبة المشاركة</th><th>متوسط التقدم</th></tr></thead><tbody>${rows.map(x=>`<tr><td class="nm">${escR(fmt(x.v))}</td><td>${x.n}</td><td>${x.planned}</td><td>${x.trained}</td><td style="color:#1c7ed6;font-weight:800">${x.ben}</td><td style="color:#2f9e44;font-weight:800">${x.mast}</td><td style="color:#c92a2a;font-weight:800">${x.non}</td><td><b>${pct(x.trained,x.planned)}%</b></td><td><b>${x.prog}%</b></td></tr>`).join("")}</tbody></table></div>`:'<p class="rp-empty">لا يوجد طلاب في الخطة بعد.</p>'}
function remHtml(){const d=remData(),P=d.planned.length,grade=d.cls!=="all"?GN[classGrade(d.cls)]:(d.grades.length===1?GN[d.grades[0].v]:"المرحلة المتوسطة");
 const sum=P?`استهدفت الخطة العلاجية <b>${d.pool.length}</b> طالبًا، فُعّلت دروس علاجية لـ <b>${P}</b> منهم. دخل المنصة <b>${d.entered}</b> طالبًا (${pct(d.entered,P)}%)، وفعّل الخطة وتدرّب فعليًا <b>${d.trained}</b> طالبًا (${pct(d.trained,P)}%)، واستفاد منها بإتقان 50% فأكثر من مهارات دروسه <b>${d.benefited}</b> طالبًا (${pct(d.benefited,P)}%)، منهم <b>${d.cnt.high}</b> أتقنوا 80% فأكثر. ولم يشارك <b>${d.cnt.none+d.cnt.visit}</b> طالبًا (${d.cnt.none} لم يدخلوا، و${d.cnt.visit} دخلوا دون تدريب) وأُحيلوا للمتابعة.`:"لم تُفعَّل دروس علاجية للطلاب بعد.";
 const recs=[d.cnt.none?`التواصل مع أولياء أمور ${d.cnt.none} طالب لم يدخلوا المنصة، وإعادة إرسال بطاقات الباركود لهم.`:"",d.cnt.visit?`توجيه ${d.cnt.visit} طالب دخلوا دون تدريب لإكمال أول مهارة داخل الحصة.`:"",d.cnt.low?`تكليف ${d.cnt.low} طالب مشاركتهم محدودة بتدريب قصير متابَع، وإعادة قياس مهاراتهم.`:"",d.cnt.high?`إنهاء الخطة العلاجية لـ ${d.cnt.high} طالب أتقنوا مهاراتهم، وإشراكهم أقرانًا مساعدين.`:"","إعادة قياس المشاركة والإتقان بعد أسبوعين وتوثيق الأثر."].filter(Boolean);
 return `<div class="rp">${rpHead("تقرير المشاركة والاستفادة في الخطة العلاجية","منصة مسار التقدم — مادة العلوم — "+grade+(d.cls!=="all"?" — الفصل "+escR(d.cls):" — جميع الفصول"))}
 <h2>بيانات التقرير</h2><p><b>معلم المادة:</b> علي طاهر البقاشي &nbsp;•&nbsp; <b>مدير المدرسة:</b> فوزي محمد الهلال &nbsp;•&nbsp; <b>تاريخ الإصدار:</b> ${escR(nowDate())} &nbsp;•&nbsp; <b>مصدر البيانات:</b> سجل منصة مسار التقدم (دخول الطلاب ومحاولات التدريب)</p>
 <div class="mr-sum">${sum}</div>
 ${tiles([[d.pool.length,"طالبًا مستهدفًا في الخطة"],[P,"فُعّلت لهم دروس علاجية"],[d.trained+" ("+pct(d.trained,P)+"%)","فعّلوا الخطة وتدرّبوا"],[d.benefited+" ("+pct(d.benefited,P)+"%)","استفادوا (50% فأكثر)"],[d.cnt.high,"أتقنوا (80% فأكثر)"],[d.cnt.none+d.cnt.visit,"لم يشاركوا — للمتابعة"]])}
 <h2>مسار المشاركة: من التفعيل إلى الإتقان</h2>${funnel([[d.pool.length,"مستهدفون في الخطة","#0d2f63"],[P,"فُعّلت لهم دروس علاجية","#1c4f8a"],[d.entered,"دخلوا المنصة","#7048e8"],[d.trained,"فعّلوا الخطة وتدرّبوا","#0b7285"],[d.benefited,"استفادوا (50% فأكثر)","#1c7ed6"],[d.cnt.high,"أتقنوا (80% فأكثر)","#2f9e44"]],d.pool.length)}
 <h2>تصنيف الطلاب حسب المشاركة والاستفادة</h2>${catStrip(d)}
 ${d.grades.length>1?`<h2>المشاركة حسب الصف</h2>${grpTable(d.grades,"الصف",g=>GN[g])}`:""}
 <h2>المشاركة حسب الفصل</h2>${grpTable(d.classes,"الفصل",c=>"الفصل "+c)}
 <h2>إعادة القياس وأثر التدريب</h2>${d.rm?`<div class="rp-2"><div>${hbars([["المحاولة الأولى",d.f,"#f08c00"],["أفضل محاولة بعد التدريب",d.b,"#2f9e44"]])}</div><div class="rp-box good"><b>أثر الخطة</b><ul><li>أُعيد قياس <b>${d.rm}</b> مهارة لـ <b>${d.rmSt}</b> طالبًا.</li><li>ارتفعت الدقة من <b>${d.f}%</b> إلى <b>${d.b}%</b> (${d.b-d.f>=0?"+":""}${d.b-d.f} نقطة).</li><li>تحسّن أداء <b>${d.imp}</b> طالبًا بعد إعادة التدريب.</li></ul></div></div>`:'<p class="rp-empty">لا توجد مهارات أُعيد التدريب عليها بعد؛ تظهر المقارنة عند تكرار الطلاب للتدريب.</p>'}
 ${d.perLesson.length?`<h2>الدروس العلاجية المفعّلة والمستفيدون منها</h2><div class="rp-tw"><table class="rp-t"><thead><tr><th>#</th><th>الدرس</th><th>فُعّل لـ</th><th>تدرّبوا</th><th>أتقنوا مهاراته</th><th>نسبة الإتقان</th></tr></thead><tbody>${d.perLesson.slice(0,12).map((l,i)=>`<tr><td>${i+1}</td><td class="nm">${escR(l.t)}</td><td>${l.n}</td><td>${l.tr}</td><td>${l.m}</td><td class="pc">${bar(pct(l.m,l.n))}<b>${pct(l.m,l.n)}%</b></td></tr>`).join("")}</tbody></table></div>`:""}
 <h2>الشواهد الرقمية</h2><div class="rp-ev">مرات الدخول المسجلة: <b>${d.logins}</b> &nbsp;•&nbsp; محاولات التدريب: <b>${d.attempts}</b> &nbsp;•&nbsp; زمن التدريب الكلي: <b>${fmtMin(d.secs)}</b> &nbsp;•&nbsp; متوسط التقدم في الخطة: <b>${d.avgP}%</b><br>يُسجَّل دخول كل طالب ببطاقة باركود شخصية، وتُحفظ كل محاولة تدريب بتاريخها وزمنها ونتيجتها.</div>
 <h2>الإجراءات والتوصيات</h2><ul>${recs.map(r=>`<li>${r}</li>`).join("")}</ul>${typeof recsHtml==="function"?recsHtml(false):""}
 <p class="rp-note">التقرير لا يتضمن أسماء الطلاب. «فُعّلت لهم الخطة» = كُلّف بدرس علاجي واحد على الأقل • «تدرّبوا» = سُجّلت لهم محاولة تدريب • «استفادوا» = أتقنوا 50% فأكثر من مهارات دروسهم المكلّفة (الإتقان = 80% في المهارة) • «لم يشاركوا» = لم يدخلوا، أو دخلوا دون تدريب.</p>
 <div class="rp-sign"><div>معلم المادة<br><b>علي طاهر البقاشي</b></div><div>المرشد الطلابي<br><b>${d.cls!=="all"&&CNS[classGrade(d.cls)]?CNS[classGrade(d.cls)]:COUNSELOR}</b></div><div>مدير المدرسة<br><b>فوزي محمد الهلال</b></div></div></div>`}

/* =================== 2) البرامج الإثرائية الموضوعية =================== */
function pStat(s,p){const rs=enrAll.filter(r=>r.student_id===s.id&&String(r.skill_title||"").startsWith("برنامج:"+p.id+":"));
 const ses=p.sessions.map((x,si)=>{const pre="برنامج:"+p.id+":"+(si+1)+" — ",q=rs.filter(r=>r.skill_title===pre+"تحدي التفكير"),best=q.length?Math.max(...q.map(r=>+r.correct_count||0)):null,task=rs.some(r=>r.skill_title===pre+"المهمة الإبداعية"),lab=rs.some(r=>r.skill_title===pre+"المختبر الافتراضي");
  return {best,n:x.q.length,task,lab,done:best!=null&&best>=x.q.length-1&&task}});
 return {on:enrAssignments.some(a=>a.student_id===s.id&&a.enabled&&a.lesson_key===PK(p)),ses,done:ses.filter(x=>x.done).length,started:rs.length>0,secs:rs.reduce((a,r)=>a+(+r.seconds_spent||0),0)}}
function prgData(p){const c=rpCls(),stu=enAct().filter(s=>eGrade(s)===p.g&&(c==="all"||eCls(s)===c)),st=stu.map(s=>pStat(s,p)),on=st.filter(x=>x.on||x.started),N=p.sessions.length;
 const per=p.sessions.map((x,i)=>{const a=on.map(y=>y.ses[i]),q=a.filter(y=>y.best!=null);return {lab:a.filter(y=>y.lab).length,tried:q.length,acc:pct(q.reduce((s,y)=>s+y.best,0),q.reduce((s,y)=>s+y.n,0)),task:a.filter(y=>y.task).length,done:a.filter(y=>y.done).length}});
 const full=on.filter(x=>x.done===N).length,prog=on.filter(x=>x.started&&x.done<N).length;
 return {stu,on,N,per,full,prog,notyet:on.length-full-prog,started:on.filter(x=>x.started).length,avgS:on.length?(on.reduce((a,x)=>a+x.done,0)/on.length).toFixed(1):"0",
  labs:per.reduce((a,x)=>a+x.lab,0),tasks:per.reduce((a,x)=>a+x.task,0),product:per[N-1]?per[N-1].task:0,secs:on.reduce((a,x)=>a+x.secs,0),comp:pct(on.reduce((a,x)=>a+x.done,0),on.length*N)}}
const offered=()=>PRG.filter(p=>enAct().some(s=>eGrade(s)===p.g&&pStat(s,p).on||enrAll.some(r=>r.student_id===s.id&&String(r.skill_title||"").startsWith("برنامج:"+p.id+":"))));
function prgHtml(p){const d=prgData(p),n=d.on.length||1,c=rpCls(),cn=CNS[p.g];
 const scis=[...new Set(p.sessions.map(s=>s.sci&&s.sci.n).filter(Boolean))],jobs=[...new Set(p.sessions.map(s=>s.job&&s.job.n).filter(Boolean))];
 const recs=[d.notyet?`متابعة ${d.notyet} طالب فُعّل لهم البرنامج ولم يبدأوا، وتشجيعهم على الدخول بالباركود.`:"",d.prog?`دعم ${d.prog} طالب ما زالوا في منتصف البرنامج لإكمال الجلسات المتبقية والمنتج النهائي.`:"",d.full?`تكريم ${d.full} طالب أكملوا البرنامج، وعرض منتجاتهم في الإذاعة المدرسية أو معرض العلوم.`:"","ترشيح المتفوقين في البرنامج للمسابقات العلمية (موهبة، أولمبياد العلوم) وإشراكهم في دعم زملائهم."].filter(Boolean);
 return `<div class="rp">${purple(rpHead("تقرير برنامج إثرائي: "+escR(p.t),"الخطة الإثرائية للطلاب المتميزين — منصة مسار التقدم — علوم "+GN[p.g]+" — "+TERM[p.term]+(c!=="all"?" — الفصل "+escR(c):"")))}
 <div class="mr-pb"><div class="mr-pi">${p.ic}</div><div><b>${escR(p.t)}</b><p>${escR(p.idea)}</p><span>🎯 المنتج النهائي: ${escR(p.product)}</span></div></div>
 <h2>بيانات التنفيذ</h2><p><b>المعلم المنفذ:</b> علي طاهر البقاشي &nbsp;•&nbsp; <b>الفئة المستهدفة:</b> الطلاب المتميزون في علوم ${GN[p.g]} &nbsp;•&nbsp; <b>مدة البرنامج:</b> ${d.N} جلسات &nbsp;•&nbsp; <b>بيئة التنفيذ:</b> منصة مسار التقدم (دخول بباركود شخصي) &nbsp;•&nbsp; <b>تاريخ التقرير:</b> ${escR(nowDate())}</p>
 <h2>أهداف البرنامج</h2><ul><li>إثراء معارف الطلاب المتميزين بما يتجاوز محتوى الكتاب المدرسي عبر قصة علمية متصلة يعيش فيها الطالب دور المختص.</li><li>تنمية مهارات الاستقصاء العلمي والتفكير العليا بمختبرات افتراضية ينفذها الطالب وتحديات مع تبرير فوري.</li><li>ربط العلم بالعلماء والمهن العلمية: ${escR(jobs.join("، "))}.</li><li>تنمية الإبداع بإنتاج منتج نهائي: ${escR(p.product)}.</li></ul>
 <h2>جلسات البرنامج ومؤشرات إنجازها</h2><div class="rp-tw"><table class="rp-t mr-st"><thead><tr><th>#</th><th>الجلسة</th><th>المعرفة الإثرائية</th><th>المختبر الافتراضي</th><th>أنجزوا المختبر</th><th>دقة التحدي</th><th>أنجزوا المهمة</th><th>أكملوا الجلسة</th></tr></thead><tbody>${p.sessions.map((s,i)=>`<tr><td>${i+1}</td><td class="nm">${s.ic||""} ${escR(s.t)}</td><td class="nm">${escR(s.read&&s.read.h||"—")}</td><td class="nm">${escR(s.lab&&s.lab.title||"—")}</td><td>${d.per[i].lab}</td><td>${d.per[i].tried?d.per[i].acc+"%":"—"}</td><td>${d.per[i].task}</td><td><b>${d.per[i].done}</b></td></tr>`).join("")}</tbody></table></div>
 <h2>مؤشرات التنفيذ</h2>${tiles([[d.on.length,"طالبًا قُدّم لهم البرنامج"],[d.started+" ("+pct(d.started,d.on.length)+"%)","بدأوا البرنامج"],[d.full,"أكملوا البرنامج كاملًا"],[d.comp+"%","نسبة إنجاز الجلسات"],[d.labs+" • "+d.tasks,"مختبرًا منجزًا • مهمة منفذة"],[d.product,"منتجًا نهائيًا قُدّم"]])}
 <div class="rp-2"><div><h2>حالة الطلاب في البرنامج</h2><div class="rp-strip">${[[d.full,"#2f9e44"],[d.prog,"#1c7ed6"],[d.notyet,"#e03131"]].map(x=>x[0]?`<i style="flex:${x[0]};background:${x[1]}">${x[0]}</i>`:"").join("")||'<i style="flex:1;background:#dee2e6">لا بيانات بعد</i>'}</div><div class="rp-legend"><span><i style="background:#2f9e44"></i>أكمل البرنامج: <b>${d.full}</b> (${pct(d.full,n)}%)</span><span><i style="background:#1c7ed6"></i>قيد الإنجاز: <b>${d.prog}</b> (${pct(d.prog,n)}%)</span><span><i style="background:#e03131"></i>لم يبدأ: <b>${d.notyet}</b> (${pct(d.notyet,n)}%)</span></div></div>
 <div><h2>إكمال الجلسات</h2>${hbars(p.sessions.map((s,i)=>["الجلسة "+(i+1),pct(d.per[i].done,d.on.length),"#7048e8"]))}</div></div>
 <h2>العلماء والمهن العلمية في البرنامج</h2><div class="mr-chips">${scis.map(x=>`<span class="sc">🧑‍🔬 ${escR(x)}</span>`).join("")}${jobs.map(x=>`<span class="jb">💼 ${escR(x)}</span>`).join("")}</div>
 <h2>الشواهد الرقمية</h2><div class="rp-ev">متوسط الجلسات المكتملة لكل طالب: <b>${d.avgS} من ${d.N}</b> &nbsp;•&nbsp; المختبرات الافتراضية المنجزة: <b>${d.labs}</b> &nbsp;•&nbsp; المهام والمنتجات المنفذة: <b>${d.tasks}</b> &nbsp;•&nbsp; زمن العمل في البرنامج: <b>${fmtMin(d.secs)}</b><br>تُسجَّل كل جلسة رقميًا (المختبر، والتحدي، والمهمة) بتاريخها وزمنها، ويرفع الطالب صور منتجه أو ملفه من صفحته.</div>
 <h2>التوصيات</h2><ul>${recs.map(r=>`<li>${r}</li>`).join("")}</ul>
 <p class="rp-note">التقرير لا يتضمن أسماء الطلاب؛ الأرقام مجمّعة ومحسوبة آليًا من سجل المنصة حتى تاريخ إصداره. «أكمل الجلسة» = أجاب التحدي بخطأ واحد على الأكثر ونفّذ مهمتها.</p>
 <div class="rp-sign"><div>معلم المادة<br><b>علي طاهر البقاشي</b></div><div>المرشد الطلابي<br><b>${cn||"&nbsp;"}</b></div><div>مدير المدرسة<br><b>فوزي محمد الهلال</b></div></div></div>`}
function prgDoc(){const v=$("mrPrgSel").value;let list=v==="all"?offered():PRG.filter(p=>p.id===v);
 if(!list.length)return `<div class="rp">${purple(rpHead("تقرير البرامج الإثرائية المقدَّمة للطلاب","منصة مسار التقدم"))}<p class="rp-empty" style="margin-top:16px">لم يُقدَّم أي برنامج إثرائي للطلاب بعد. فعّل برنامجًا من «البرامج الإثرائية الموضوعية» ثم أعد فتح التقرير، أو اختر برنامجًا محددًا من القائمة.</p></div>`;
 return list.map(prgHtml).join("")}

/* =================== أدوات التقرير المشتركة =================== */
const MINE={remPart:()=>remHtml(),enPrg:()=>prgDoc()};
const isMine=()=>!!MINE[$("reportWrap").dataset.kind];
function openRep(kind){$("reportDoc").innerHTML=MINE[kind]();$("reportWrap").dataset.kind=kind;$("rpStatus").textContent="";$("reportWrap").classList.remove("hide");$("reportWrap").scrollIntoView({behavior:"smooth"})}
const fileName=()=>$("reportWrap").dataset.kind==="remPart"?"تقرير-المشاركة-والاستفادة-الخطة-العلاجية":"تقرير-البرامج-الإثرائية-مسار-التقدم";
{const oc=$("rpClass").onchange;$("rpClass").onchange=function(){if(!$("reportWrap").classList.contains("hide")&&isMine()){$("reportDoc").innerHTML=MINE[$("reportWrap").dataset.kind]();return}return oc&&oc.apply(this,arguments)}}
{const op=$("rpPdf").onclick;$("rpPdf").onclick=async function(){if(!isMine())return op&&op.apply(this,arguments);const st=$("rpStatus");st.textContent="جارٍ إنشاء PDF…";
 try{if(typeof html2canvas==="undefined"||!window.jspdf)throw Error("تعذر تحميل أداة PDF؛ تحقق من الإنترنت.");const {jsPDF}=window.jspdf,pdf=new jsPDF("p","mm","a4"),m=8,w=210-m*2,ph=297-m*2;let first=true;
  for(const el of $("reportDoc").querySelectorAll(".rp")){const c=await html2canvas(el,{scale:1.7,backgroundColor:"#ffffff",useCORS:true}),h=c.height*w/c.width,img=c.toDataURL("image/jpeg",.92);let y=0;while(y<h){if(!first)pdf.addPage();first=false;pdf.addImage(img,"JPEG",m,m-y,w,h);y+=ph}}
  pdf.save(fileName()+".pdf");st.textContent="✓ تم تنزيل ملف PDF (صور واضحة تناسب الرفع إلى ملف الإنجاز)"}catch(e){st.textContent=e.message}}}
{const os=$("rpShare").onclick;$("rpShare").onclick=async function(){if(!isMine())return os&&os.apply(this,arguments);let t;
 if($("reportWrap").dataset.kind==="remPart"){const d=remData(),P=d.planned.length;t=`تقرير المشاركة والاستفادة في الخطة العلاجية — منصة مسار التقدم\nمادة العلوم — مدرسة أبي الدرداء المتوسطة\nالمعلم: علي طاهر البقاشي\nالمستهدفون: ${d.pool.length}\nفُعّلت لهم الخطة: ${P}\nتدرّبوا: ${d.trained} (${pct(d.trained,P)}%)\nاستفادوا (50% فأكثر): ${d.benefited} (${pct(d.benefited,P)}%)\nأتقنوا (80% فأكثر): ${d.cnt.high}\nلم يشاركوا: ${d.cnt.none+d.cnt.visit}`}
 else{const v=$("mrPrgSel").value,list=v==="all"?offered():PRG.filter(p=>p.id===v);t="البرامج الإثرائية للطلاب المتميزين — منصة مسار التقدم\nالمعلم: علي طاهر البقاشي\n\n"+(list.map(p=>{const d=prgData(p);return p.ic+" "+p.t+" ("+GN[p.g]+")\nقُدّم لـ "+d.on.length+" • بدأوا "+d.started+" • أكملوه "+d.full+" • إنجاز الجلسات "+d.comp+"%"}).join("\n\n")||"لم يُقدَّم برنامج بعد")}
 if(navigator.share){try{await navigator.share({title:"تقرير مسار التقدم",text:t});return}catch(e){}}try{await navigator.clipboard.writeText(t);$("rpStatus").textContent="✓ نُسخ الملخص"}catch(e){prompt("انسخ الملخص:",t)}}}
new MutationObserver(()=>{if(isMine())$("rpAddPf").classList.remove("hide")}).observe($("reportWrap"),{attributes:true,attributeFilter:["data-kind","class"]});
{const oa=$("rpAddPf").onclick;$("rpAddPf").onclick=async function(){if(!isMine())return oa&&oa.apply(this,arguments);const st=$("rpStatus"),k=$("reportWrap").dataset.kind;
 if(!window.PFStore){st.textContent="تعذر تحميل أداة ملف الإنجاز؛ تحقق من الإنترنت.";return}
 const pages=[...$("reportDoc").querySelectorAll(".rp")];if(k==="enPrg"&&!offered().length&&$("mrPrgSel").value==="all"){st.textContent="لا يوجد برنامج مقدَّم للطلاب لرفع تقريره.";return}
 if(!confirm("سيُضاف "+(pages.length>1?pages.length+" تقارير":"هذا التقرير")+" إلى ملف الإنجاز (المعيار ٥: تحسين نتائج المتعلمين) دون أي أسماء طلاب. متابعة؟"))return;
 let tk=PFStore.token();if(!tk){tk=(prompt("أدخل رمز الوصول المحفوظ في لوحة تحكم ملف الإنجاز (يُحفظ على هذا الجهاز فقط):")||"").trim();if(!tk)return;PFStore.setToken(tk)}
 const box=document.createElement("div");box.style.cssText="position:fixed;left:-3000px;top:0;width:1000px;background:#fff";document.body.appendChild(box);
 const v=$("mrPrgSel").value,progs=k==="enPrg"?(v==="all"?offered():PRG.filter(p=>p.id===v)):[],cls=rpCls(),today=new Date().toISOString().slice(0,10);
 try{for(let i=0;i<pages.length;i++){st.textContent="⏳ جارٍ تجهيز التقرير "+(i+1)+" من "+pages.length+"…";box.innerHTML=pages[i].outerHTML;
   const cv=await html2canvas(box.firstElementChild,{scale:1.5,backgroundColor:"#ffffff"}),b64=cv.toDataURL("image/jpeg",.9).split(",")[1];
   const title=k==="remPart"?"تقرير المشاركة والاستفادة في الخطة العلاجية — منصة مسار التقدم"+(cls!=="all"?" — الفصل "+cls:""):"تقرير برنامج إثرائي: "+(progs[i]?progs[i].t:"")+" — منصة مسار التقدم";
   st.textContent="⏳ جارٍ الرفع إلى ملف الإنجاز… "+(i+1)+" من "+pages.length;
   await PFStore.shared.add({title,std:5,section:k==="remPart"?"الخطة العلاجية — منصة مسار التقدم":"الخطة الإثرائية — منصة مسار التقدم",kind:"image",date:today},[{ext:"jpg",base64:b64,role:"main"}])}
  st.textContent="✓ أُضيف "+(pages.length>1?pages.length+" تقارير":"التقرير")+" إلى ملف الإنجاز (المعيار ٥) — يظهر خلال دقيقة أو دقيقتين"}
 catch(e){st.textContent="✗ "+(e.message||"تعذر الرفع")+(e.status===401||e.status===403?" — حدّث رمز الوصول من لوحة تحكم ملف الإنجاز":"");if(e.status===401)PFStore.setToken("")}finally{box.remove()}}}

/* =================== 3) استعراض البرامج الإثرائية =================== */
let VG=0;
function viewHtml(){const ps=PRG.filter(p=>p.g===VG);
 return `<div class="mr-vh"><b>📚 استعراض البرامج الإثرائية الموضوعية</b><button type="button" class="secondary" data-x>✕ إغلاق</button></div>
 <div class="mr-vt">${[1,2,3].map(g=>{const n=enAct().filter(s=>eGrade(s)===g).length;return `<button type="button" data-g="${g}" class="${g===VG?"on":""}">${GN[g]}<small>${PRG.filter(p=>p.g===g).length} برامج • ${n?n+" طالبًا متميزًا":"لا يوجد طلاب متميزون بعد"}</small></button>`}).join("")}</div>
 ${enAct().some(s=>eGrade(s)===VG)?"":`<div class="mr-vn">لتفعيل برامج ${GN[VG]}: أضف طلابه المتميزين من «إضافة طلاب متميزين» (اختر فصلهم مثل ${VG===2?"1/2":"1/3 أو 2/3"})، ثم اضغط البرنامج في قائمة «البرامج الإثرائية الموضوعية» لتفعيله لهم.</div>`}
 ${ps.map(p=>{const stu=enAct().filter(s=>eGrade(s)===p.g),on=stu.filter(s=>pStat(s,p).on).length;return `<details class="mr-vp"><summary><span class="mr-pi">${p.ic}</span><span><b>${escR(p.t)}</b><small>${TERM[p.term]} • ${p.sessions.length} جلسات • ${on?"✓ مفعّل لـ "+on+" من "+stu.length:"غير مفعّل"}</small></span></summary>
  <p class="mr-idea">${escR(p.idea)}</p><div class="mr-prod">🎯 المنتج النهائي: ${escR(p.product)}</div>
  ${p.sessions.map((s,i)=>`<div class="mr-vs"><div class="mr-vsh">الجلسة ${i+1}: ${s.ic||""} ${escR(s.t)}</div>
   <div class="mr-vg"><div><i>📖 اعرف أكثر</i><b>${escR(s.read&&s.read.h||"")}</b><span>${escR((s.read&&s.read.p||[])[0]||"")}</span></div>
   <div><i>🧑‍🔬 العالِم</i><b>${escR(s.sci&&s.sci.n||"—")}</b><span>${escR(s.sci&&s.sci.t||"")}</span></div>
   <div><i>💼 المهنة العلمية</i><b>${escR(s.job&&s.job.n||"—")}</b><span>${escR(s.job&&s.job.t||"")}</span></div>
   <div><i>🧪 المختبر الافتراضي</i><b>${escR(s.lab&&s.lab.title||"—")}</b><span>${(s.q||[]).length} أسئلة تحدٍّ في التفكير العليا مع التبرير</span></div>
   <div class="w"><i>🛠️ المهمة / المشروع</i><b>${escR(s.task&&s.task.h||"—")}</b><span>${escR(s.task&&s.task.p||"")}${s.task&&s.task.steps?" — "+s.task.steps.map(escR).join("، "):""}</span></div></div></div>`).join("")}
  <div class="row"><a class="mr-try" href="enrich.html?demo&g=${p.g}&p=${encodeURIComponent(p.id)}" target="_blank" rel="noopener">▶️ تجربة البرنامج كما يراه الطالب</a><button type="button" data-rep="${escR(p.id)}">🏅 تقرير هذا البرنامج (دون أسماء)</button></div></details>`}).join("")}`}
function openView(){let ov=$("mrView");if(!ov){ov=document.createElement("div");ov.id="mrView";ov.className="mr-ov";ov.innerHTML='<div class="mr-vbox"></div>';document.body.append(ov);
  ov.addEventListener("click",e=>{const t=e.target.closest("[data-g],[data-x],[data-rep]");if(e.target===ov||(t&&t.hasAttribute("data-x"))){ov.classList.add("hide");return}if(!t)return;
   if(t.dataset.g){VG=+t.dataset.g;ov.firstElementChild.innerHTML=viewHtml()}else if(t.dataset.rep){ov.classList.add("hide");$("mrPrgSel").value=t.dataset.rep;openRep("enPrg")}})}
 const g=[1,2,3].find(g=>enAct().some(s=>eGrade(s)===g));VG=VG||g||1;ov.firstElementChild.innerHTML=viewHtml();ov.classList.remove("hide")}

/* =================== الأزرار =================== */
{const b=document.createElement("button");b.id="rpPart";b.type="button";b.style.background="#0b7285";b.textContent="📊 تقرير المشاركة والاستفادة (لملف الإنجاز — دون أسماء)";b.onclick=()=>openRep("remPart");
 const ref=$("rpCounsel")||$("rpPortfolio");if(ref)ref.after(b)}
{const ref=$("enRpProg");if(ref){const row=document.createElement("div");row.className="row";
 row.innerHTML='<select id="mrPrgSel"><option value="all">جميع البرامج المقدَّمة للطلاب</option>'+PRG.map(p=>`<option value="${escR(p.id)}">${escR(p.ic+" "+p.t)} — ${GN[p.g]}</option>`).join("")+'</select><button id="enRpPrg" type="button" style="background:#5f3dc4">🌠 تقرير البرامج الإثرائية (لملف الإنجاز — دون أسماء)</button>';
 ref.parentElement.after(row);$("enRpPrg").onclick=()=>openRep("enPrg")}}
{const host=$("enProgs");if(host){const b=document.createElement("button");b.type="button";b.id="mrViewBtn";b.className="mr-vbtn";b.textContent="👁️ استعراض البرامج الإثرائية لجميع الصفوف بمحتواها";b.onclick=openView;host.before(b)}}

const css=document.createElement("style");css.textContent=`
.mr-sum{background:#eef6ff;border:1px solid #c5ddf7;border-radius:14px;padding:12px 16px;font-size:15.5px;margin:14px 0}
.mr-fun{display:grid;gap:8px}.mr-fr{display:grid;grid-template-columns:200px 1fr 92px;gap:10px;align-items:center;font-size:14.5px;font-weight:700}
.mr-fb{height:26px;background:#eef2f7;border-radius:8px;overflow:hidden}.mr-fb i{display:block;height:100%;border-radius:8px}
.mr-fr b{font-size:18px;text-align:left}.mr-fr small{font-size:12.5px;color:#5d7189;font-weight:700}
.mr-pb{display:flex;gap:14px;align-items:flex-start;background:#f5f0ff;border:1px solid #ddd0fb;border-radius:16px;padding:14px 16px;margin-top:14px}
.mr-pb b{font-size:20px;color:#3b1f6e}.mr-pb p{margin:4px 0 6px}.mr-pb span{display:inline-block;background:#fff;border:1px solid #d0bfff;border-radius:10px;padding:4px 10px;font-weight:700;font-size:14.5px;color:#5f3dc4}
.mr-pi{font-size:34px;width:60px;height:60px;border-radius:16px;background:#fff;display:grid;place-items:center;flex-shrink:0;box-shadow:0 2px 8px #4b259622}
.mr-st td.nm{font-size:13.5px}
.mr-chips{display:flex;flex-wrap:wrap;gap:8px}.mr-chips span{border-radius:999px;padding:5px 12px;font-weight:700;font-size:14px}.mr-chips .sc{background:#e7f5ff;color:#1864ab}.mr-chips .jb{background:#fff4e6;color:#a65b00}
.mr-pb,.mr-chips span,.mr-fb i,.mr-sum{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.mr-vbtn{margin:0 0 10px;background:#5f3dc4}
.mr-ov{position:fixed;inset:0;background:#120a2acc;z-index:9999;display:flex;justify-content:center;align-items:flex-start;padding:24px 12px;overflow:auto}
.mr-ov.hide{display:none}.mr-vbox{background:#fff;color:#1f1640;border-radius:22px;max-width:980px;width:100%;padding:18px 20px;font-family:Tajawal,Tahoma,Arial;font-weight:600;line-height:1.75}
.mr-vh{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:20px;color:#3b1f6e;margin-bottom:10px}
.mr-vt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}.mr-vt button{background:#f3effc;color:#3b1f6e;border:2px solid #e2d8fa;border-radius:14px;padding:8px;font-weight:800;font-size:16px}
.mr-vt button small{display:block;font-size:12.5px;font-weight:600;color:#6b5f8c}.mr-vt button.on{background:#5f3dc4;color:#fff;border-color:#5f3dc4}.mr-vt button.on small{color:#e5dbff}
.mr-vn{background:#fff9db;border:1px solid #ffe066;border-radius:12px;padding:8px 12px;margin-bottom:10px;font-size:14.5px}
.mr-vp{border:2px solid #ece4fb;border-radius:16px;margin:10px 0;padding:8px 12px}.mr-vp summary{display:flex;gap:12px;align-items:center;cursor:pointer;list-style:none}
.mr-vp summary b{font-size:18px;display:block}.mr-vp summary small{color:#6b5f8c;font-weight:600}.mr-vp[open]{background:#fcfaff}
.mr-idea{margin:10px 0 6px;font-size:15.5px}.mr-prod{background:#f3f0ff;border-radius:10px;padding:6px 12px;font-weight:800;color:#5f3dc4;margin-bottom:8px}
.mr-vs{border-top:1px dashed #d9cdf7;padding:10px 0}.mr-vsh{font-weight:800;font-size:16.5px;color:#4b2596;margin-bottom:6px}
.mr-vg{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.mr-vg>div{background:#fff;border:1px solid #ece4fb;border-radius:12px;padding:8px 10px;font-size:14px}.mr-vg>div.w{grid-column:1/-1}
.mr-vg i{display:block;font-style:normal;color:#7a6f96;font-size:12.5px}.mr-vg b{display:block;font-size:15px;color:#1f1640}.mr-vg span{color:#3d3460;font-weight:500}
.mr-try{display:inline-block;background:#2f9e44;color:#fff;border-radius:12px;padding:9px 14px;font-weight:800;text-decoration:none}
@media(max-width:700px){.mr-vg{grid-template-columns:1fr}.mr-vt{grid-template-columns:1fr}.mr-fr{grid-template-columns:120px 1fr 70px}}`;
document.head.append(css);
})();
