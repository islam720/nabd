// Official Saudi (SCFHS SNLE) & UAE (DHA / DOH-HAAD) Licensing Exam Simulator
const SNLE_DOMAINS=[
 {id:'adult',label:'تمريض البالغين (Adult Nursing)',weight:40,topics:['الجهاز الهضمي والتغذية','الكلى والسوائل والشوارد','الطوارئ والعناية الحرجة','الجراحة والجروح والحروق','الجهاز التنفسي','الصحة النفسية','الغدد الصماء والسكر','الأورام والمناعة','غازات الدم وتوازن الحمض والقاعدة (ABG)','القلب والأوعية والدم','الأعصاب والعظام والحواس']},
 {id:'maternal_child',label:'الأمومة والطفولة (Maternal-Child)',weight:30,topics:['الأمومة والولادة','تمريض الأطفال وحديثي الولادة']},
 {id:'fundamentals',label:'أساسيات التمريض والأدوية والعدوى (Fundamentals)',weight:20,topics:['الأساسيات وسلامة المريض','الأدوية والحسابات','مكافحة العدوى والصحة العامة']},
 {id:'management',label:'الإدارة والقيادة والأخلاقيات (Management & Leadership)',weight:10,topics:['الإدارة والقيادة والبحث والأخلاقيات']}
];
const DHA_DOMAINS=[
 {id:'adult_medsurg',label:'البالغين الباطني والجراحي (Adult Med-Surg)',weight:30,topics:['الجهاز الهضمي والتغذية','الكلى والسوائل والشوارد','الجراحة والجروح والحروق','الجهاز التنفسي','الغدد الصماء والسكر','الأورام والمناعة','القلب والأوعية والدم','الأعصاب والعظام والحواس','الصحة النفسية']},
 {id:'critical',label:'الطوارئ والعناية الحرجة وABG (Critical & Emergency)',weight:20,topics:['الطوارئ والعناية الحرجة','غازات الدم وتوازن الحمض والقاعدة (ABG)']},
 {id:'maternal',label:'الأمومة والولادة (Maternal & Newborn)',weight:15,topics:['الأمومة والولادة']},
 {id:'peds',label:'تمريض الأطفال (Pediatric Nursing)',weight:15,topics:['تمريض الأطفال وحديثي الولادة']},
 {id:'pharm_fund',label:'الأدوية والأساسيات والعدوى (Pharmacology & Safety)',weight:10,topics:['الأدوية والحسابات','الأساسيات وسلامة المريض','مكافحة العدوى والصحة العامة']},
 {id:'ethics_mgmt',label:'الإدارة والأخلاقيات (Leadership & Governance)',weight:10,topics:['الإدارة والقيادة والبحث والأخلاقيات']}
];
const DOH_DOMAINS=[
 {id:'adult_medsurg',label:'البالغين الباطني والجراحي (Adult Med-Surg)',weight:30,topics:['الجهاز الهضمي والتغذية','الكلى والسوائل والشوارد','الجراحة والجروح والحروق','الجهاز التنفسي','الغدد الصماء والسكر','الأورام والمناعة','القلب والأوعية والدم','الأعصاب والعظام والحواس','الصحة النفسية']},
 {id:'critical',label:'الطوارئ والعناية الحرجة وABG (Critical Care)',weight:20,topics:['الطوارئ والعناية الحرجة','غازات الدم وتوازن الحمض والقاعدة (ABG)']},
 {id:'maternal_child',label:'الأمومة والطفولة (Maternal & Pediatric)',weight:25,topics:['الأمومة والولادة','تمريض الأطفال وحديثي الولادة']},
 {id:'pharm_fund',label:'الأدوية والأساسيات والعدوى (Pharmacology & Fundamentals)',weight:15,topics:['الأدوية والحسابات','الأساسيات وسلامة المريض','مكافحة العدوى والصحة العامة']},
 {id:'ethics_mgmt',label:'الإدارة والأخلاقيات (Professional Practice)',weight:10,topics:['الإدارة والقيادة والبحث والأخلاقيات']}
];
const EXAM_PRESETS=[
 {
  id:'snle-full',country:'SA',badge:'السعودية · SCFHS',
  title:'SNLE الكامل — محاكاة رسمية (جزآن)',
  shortTitle:'SNLE السعودية (200 سؤال)',
  code:'SNLE · SCFHS',
  total:200,blocks:2,blockSize:100,blockMinutes:120,breakMinutes:30,
  passPercent:50,scaledPass:500,scaledMin:200,scaledMax:800,
  passLabel:'500 / 800 (مقياس سيكومتري رسمي)',
  timingLabel:'200 سؤال · جزآن × 120 دقيقة + استراحة 30 دقيقة (~72 ثانية/سؤال)',
  sourceNote:'مطابق لدليل المتقدم الرسمي لاختبار رخصة التمريض السعودي (SCFHS SNLE): 4 محاور (±5%)، ودرجة النجاح 500 على مقياس 200–800، مع إمكانية وجود حتى 10% أسئلة تجريبية غير محسوبة في الاختبار الحقيقي.',
  domains:SNLE_DOMAINS
 },
 {
  id:'snle-half',country:'SA',badge:'السعودية · SCFHS',
  title:'SNLE بلوك واحد — محاكاة مركّزة',
  shortTitle:'SNLE بلوك واحد (100 سؤال)',
  code:'SNLE Block · SCFHS',
  total:100,blocks:1,blockSize:100,blockMinutes:120,breakMinutes:0,
  passPercent:50,scaledPass:500,scaledMin:200,scaledMax:800,
  passLabel:'500 / 800 (نفس توقيت البلوك الرسمي)',
  timingLabel:'100 سؤال · 120 دقيقة متصلة (نفس إيقاع البلوك الأول في SNLE)',
  sourceNote:'مثالي للتدريب اليومي بنفس أوزان البلوبرنت السعودي الرسمي (40% بالغين · 30% أمومة وطفولة · 20% أساسيات · 10% إدارة وقيادة) وبنفس الزمن لكل سؤال.',
  domains:SNLE_DOMAINS
 },
 {
  id:'dha-rn',country:'AE',badge:'الإمارات · DHA دبي',
  title:'DHA دبي — Registered Nurse',
  shortTitle:'DHA دبي (150 سؤال)',
  code:'DHA · RNT0312',
  total:150,blocks:1,blockSize:150,blockMinutes:180,breakMinutes:0,
  passPercent:50,safeTarget:60,scaledPass:null,
  passLabel:'50% رسمي (هدف أمان تدريبي 60%+)',
  timingLabel:'150 سؤال · 180 دقيقة متصلة (~72 ثانية/سؤال)',
  sourceNote:'مطابق لدليل DHA CBT الرسمي للممرض المسجل (RNT0312): 150 سؤالًا في 3 ساعات ودرجة النجاح الرسمية 50% (تُعرض رسميًا كـ PASS/FAIL).',
  domains:DHA_DOMAINS
 },
 {
  id:'doh-rn',country:'AE',badge:'الإمارات · DOH أبوظبي',
  title:'DOH / HAAD أبوظبي — Pearson VUE',
  shortTitle:'DOH أبوظبي (150 سؤال)',
  code:'DOH / HAAD · RN',
  total:150,blocks:1,blockSize:150,blockMinutes:180,breakMinutes:0,
  passPercent:60,scaledPass:null,
  passLabel:'Pass/Fail (عتبة أمان تدريبية 60%)',
  timingLabel:'150 سؤال · 180 دقيقة متصلة (تركيز حالات سريرية وأدوية)',
  sourceNote:'محاكاة لاختبار دائرة الصحة بأبوظبي (DOH / HAAD سابقًا عبر Pearson VUE): 150 سؤالًا في 3 ساعات، مع ملاحظة أن DOH لا تنشر نسبة نجاح ثابتة وتعلن النتيجة Pass/Fail فقط.',
  domains:DOH_DOMAINS
 },
 {
  id:'quick-shift',country:'QUICK',badge:'تدريب سريع',
  title:'وضع الشيفت السريع (Quick Shift)',
  shortTitle:'شيفت سريع (5 أسئلة)',
  code:'Quick Shift',
  total:5,blocks:1,blockSize:5,blockMinutes:5,breakMinutes:0,
  passPercent:60,scaledPass:null,
  passLabel:'60% (3/5 فأكثر)',
  timingLabel:'5 أسئلة موثّقة · 5 دقائق (مناسب للاستراحات السريعة)',
  sourceNote:'جلسة سريعة ومكثفة من الأسئلة الموثّقة فقط للمراجعة أثناء المناوبة أو المواصلات.',
  domains:SNLE_DOMAINS
 }
];
const getPreset=id=>EXAM_PRESETS.find(p=>p.id===id)||null;
function shuffleList(arr){
 const a=[...arr];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function domainOfQuestion(q,domains){
 if(!q||!Array.isArray(domains))return null;
 return domains.find(d=>d.topics.includes(q.topic))||domains[0]||null;
}
function selectBlueprintQuestions(preset){
 const eligible=primary().filter(verifiedReady);
 const used=new Set(), picked=[], summary=[];
 const totalWanted=Math.min(preset.total,eligible.length);
 let allocated=0;
 const targets=preset.domains.map((d,idx)=>{
  const t=idx===preset.domains.length-1?Math.max(0,totalWanted-allocated):Math.round(totalWanted*d.weight/100);
  allocated+=t;
  return {domain:d,target:t};
 });
 for(const {domain,target} of targets){
  const pool=shuffleList(eligible.filter(q=>!used.has(q.id)&&domain.topics.includes(q.topic)));
  const take=pool.slice(0,target);
  for(const q of take){used.add(q.id);picked.push(q)}
  summary.push({id:domain.id,label:domain.label,weight:domain.weight,target,actual:take.length,available:pool.length});
 }
 if(picked.length<totalWanted){
  const extra=shuffleList(eligible.filter(q=>!used.has(q.id))).slice(0,totalWanted-picked.length);
  for(const q of extra){used.add(q.id);picked.push(q)}
 }
 return {questions:shuffleList(picked),summary,totalEligible:eligible.length};
}
function startPresetExam(presetId){
 const preset=getPreset(presetId);
 if(!preset)return;
 const {questions,summary}=selectBlueprintQuestions(preset);
 if(!questions.length)return toast('لا توجد أسئلة موثّقة متاحة لبدء المحاكاة.');
 const actualBlocks=preset.blocks>1&&questions.length>preset.blockSize?preset.blocks:1;
 const meta={
  id:preset.id,country:preset.country,badge:preset.badge,title:preset.title,shortTitle:preset.shortTitle,code:preset.code,
  passPercent:preset.passPercent,safeTarget:preset.safeTarget||null,scaledPass:preset.scaledPass,
  scaledMin:preset.scaledMin||200,scaledMax:preset.scaledMax||800,passLabel:preset.passLabel,
  blocks:actualBlocks,blockSize:actualBlocks>1?Math.ceil(questions.length/actualBlocks):questions.length,
  blockMinutes:preset.blockMinutes,breakMinutes:preset.breakMinutes,
  domains:preset.domains.map(d=>({id:d.id,label:d.label,weight:d.weight,topics:d.topics})),
  blueprintSummary:summary
 };
 sess=buildSession(questions,preset.blockMinutes,meta);
 save();view='quiz';close();render();window.scrollTo(0,0);
 toast('بدأت محاكاة '+preset.shortTitle+' · '+questions.length+' سؤال موثّق');
}
function blockBounds(s=sess){
 const len=s?.ids?.length||0;
 if(!s?.examMeta||!(s.examMeta.blocks>1))return {start:0,end:len,block:0,blocks:1};
 const b=Math.min(s.block||0,s.examMeta.blocks-1);
 const size=s.examMeta.blockSize||Math.ceil(len/s.examMeta.blocks);
 const start=b*size;
 const end=b===s.examMeta.blocks-1?len:Math.min(len,start+size);
 return {start,end,block:b,blocks:s.examMeta.blocks};
}
function activeBlockIds(s=sess){
 const {start,end}=blockBounds(s);
 return (s?.ids||[]).slice(start,end);
}
function enterBreak(timedOut=false){
 if(!sess||sess.done||sess.onBreak)return;
 const m=sess.examMeta;
 if(!m||!(m.blocks>1)||(sess.block||0)>=m.blocks-1)return finish(timedOut);
 sess.onBreak=true;
 sess.block1TimedOut=timedOut;
 sess.breakDeadline=Date.now()+(m.breakMinutes||30)*60000;
 save();close();render();window.scrollTo(0,0);
}
function startNextBlock(){
 if(!sess||!sess.onBreak||!sess.examMeta)return;
 const m=sess.examMeta;
 sess.onBreak=false;
 sess.breakDeadline=null;
 sess.block=(sess.block||0)+1;
 const {start}=blockBounds(sess);
 sess.pos=start;
 sess.deadline=Date.now()+(m.blockMinutes||120)*60000;
 save();close();render();window.scrollTo(0,0);
 toast('بدأ الجزء '+(sess.block+1)+' من '+m.blocks+' · '+m.blockMinutes+' دقيقة');
}
function breakRemaining(){
 const sec=Math.max(0,Math.ceil(((sess?.breakDeadline||0)-Date.now())/1000));
 return Math.floor(sec/60).toString().padStart(2,'0')+':'+(sec%60).toString().padStart(2,'0');
}
function breakScreen(){
 const m=sess.examMeta, b1Ids=sess.ids.slice(0,m.blockSize), b1Ans=b1Ids.filter(id=>sess.picks[id]!=null).length;
 return `<section class="panel breakCard">
  ${badge('استراحة مجدولة · '+m.code,'blue')}
  <h1>استراحة بين الجزأين (SNLE)</h1>
  <p class="muted">${sess.block1TimedOut?'انتهى وقت الجزء الأول تلقائيًا وتم حفظ إجاباتك.':'أنهيت الجزء الأول بنجاح وتم قفل إجاباته تمامًا مثل نظام برومترك الرسمي.'}</p>
  <div class="breakClock" aria-live="polite">${icon('Timer',22)} <bdi class="timer">${breakRemaining()}</bdi></div>
  <div class="metrics"><div>أجبت في الجزء الأول<bdi>${b1Ans} / ${b1Ids.length}</bdi></div><div>المتبقي في الجزء الثاني<bdi>${sess.ids.length-b1Ids.length} سؤال</bdi></div><div>مدة الجزء الثاني<bdi>${m.blockMinutes} دقيقة</bdi></div><div>نوع الأسئلة<bdi>موثّقة 100%</bdi></div></div>
  <div class="notice"><span>في اختبار SNLE الرسمي لدى SCFHS، لديك استراحة اختيارية حتى 30 دقيقة بين البلوك الأول والثاني، ولا يمكن الرجوع لأسئلة البلوك الأول بعد إنهائه. يمكنك بدء الجزء الثاني في أي لحظة.</span></div>
  <div class="row center">${act('startBlock2','ابدأ الجزء الثاني الآن (الأسئلة '+(m.blockSize+1)+'–'+sess.ids.length+')','primary','Play')}${act('submit','إنهاء الاختبار وعرض النتيجة الآن','secondary','CircleStop')}</div>
 </section>`;
}
function examHubModal(){
 const vrCount=primary().filter(verifiedReady).length;
 const card=p=>{
  const avail=Math.min(p.total,vrCount);
  const domainsList=p.domains.map(d=>`<span>${html(d.label.split(' (')[0])} <b>${d.weight}%</b></span>`).join('');
  return `<article class="examPresetCard">
   <div class="spread"><div>${badge(p.badge,p.country==='SA'?'':'blue')} <h3>${html(p.title)}</h3></div><span class="muted"><bdi>${avail} سؤال</bdi></span></div>
   <p class="examMetaLine">${icon('Timer',15)} ${html(p.timingLabel)}</p>
   <p class="examMetaLine">${icon('CircleCheck',15)} درجة النجاح: <b>${html(p.passLabel)}</b></p>
   <div class="domainChips">${domainsList}</div>
   <p class="muted examNote">${html(p.sourceNote)}</p>
   <div class="row">${act('preset:'+p.id,'ابدأ المحاكاة الآن','primary','Play',avail?'':'disabled')}</div>
  </article>`;
 };
 const compareTable=`<details class="criteriaDetails"><summary>مقارنة المعايير الرسمية: السعودية (SCFHS SNLE) مقابل الإمارات (DHA · DOH)</summary>
  <div class="labScroll" dir="rtl"><table class="criteriaTable"><thead><tr><th>المعيار</th><th>السعودية (SCFHS SNLE)</th><th>دبي (DHA · RNT0312)</th><th>أبوظبي (DOH / HAAD)</th></tr></thead><tbody>
   <tr><td><b>عدد الأسئلة</b></td><td>200 MCQ (حتى 10% تجريبية)</td><td>150 MCQ</td><td>150 MCQ</td></tr>
   <tr><td><b>الوقت والنظام</b></td><td>جزآن × 100 سؤال (120 د لكل جزء + 30 د استراحة)</td><td>جلسة متصلة 180 دقيقة (3 ساعات)</td><td>جلسة متصلة 180 دقيقة (3 ساعات)</td></tr>
   <tr><td><b>الزمن لكل سؤال</b></td><td>~72 ثانية</td><td>~72 ثانية</td><td>~72 ثانية</td></tr>
   <tr><td><b>درجة النجاح</b></td><td>500 على مقياس 200–800 (سيكومتري)</td><td>50% رسمي (يُنصح بـ 60%+ للتدريب)</td><td>Pass/Fail غير منشورة (يُنصح بـ 60%+)</td></tr>
   <tr><td><b>المحاور الرسمية (Blueprint)</b></td><td>بالغين 40% · أمومة وطفولة 30% · أساسيات 20% · إدارة وقيادة 10% (±5%)</td><td>بالغين 30% · حرجة وطوارئ 20% · أمومة 15% · أطفال 15% · أدوية 10% · إدارة 10%</td><td>سيناريوهات سريرية مركّبة: بالغين 30% · حرجة 20% · أمومة وطفولة 25% · أدوية 15% · إدارة 10%</td></tr>
   <tr><td><b>المحاولات والجهة</b></td><td>Prometric · حتى 4 محاولات سنويًا</td><td>Prometric · حتى 3 محاولات في الإمارات</td><td>Pearson VUE · حتى 3 محاولات في الإمارات</td></tr>
  </tbody></table></div>
  <p class="muted" style="margin-top:8px">المصادر المرجعية: دليل المتقدم الرسمي لاختبار SNLE (هيئة التخصصات الصحية SCFHS)، ودليل التقييم الإلكتروني الرسمي لهيئة الصحة بدبي (DHA CBT Guideline)، ودليل Pearson VUE لدائرة الصحة بأبوظبي (DOH).</p>
 </details>`;
 modal('الامتحانات التجريبية الرسمية (السعودية والإمارات)',`
  <div class="notice"><span>تُسحب أسئلة المحاكاة <b>حصريًا من البنك الموثّق المشروح (${vrCount} سؤالًا)</b> بدون أي أسئلة معلّقة أو مشوّهة، وبدون إظهار الإجابات أثناء الحل حتى التسليم النهائي.</span></div>
  ${compareTable}
  <h3 class="presetGroupTitle">🇸🇦 امتحانات السعودية — هيئة التخصصات الصحية (SCFHS · SNLE)</h3>
  <div class="presetGrid">${EXAM_PRESETS.filter(p=>p.country==='SA').map(card).join('')}</div>
  <h3 class="presetGroupTitle">🇦🇪 امتحانات الإمارات — دبي (DHA) وأبوظبي (DOH / HAAD)</h3>
  <div class="presetGrid">${EXAM_PRESETS.filter(p=>p.country==='AE').map(card).join('')}</div>
  <h3 class="presetGroupTitle">⚡ تدريب سريع بين المناوبات</h3>
  <div class="presetGrid">${EXAM_PRESETS.filter(p=>p.country==='QUICK').map(card).join('')}</div>
 `,act('close','إغلاق')+act('setup','إعداد جلسة مخصّصة','secondary','SlidersHorizontal'),true);
}
function domainBreakdownHTML(s){
 const m=s?.examMeta;
 const domains=m?.domains||SNLE_DOMAINS;
 const verifiedIds=(s?.ids||[]).filter(id=>verifiedReady(all.get(id)));
 if(!verifiedIds.length)return '';
 const rows=domains.map(d=>{
  const dIds=verifiedIds.filter(id=>d.topics.includes(all.get(id)?.topic));
  if(!dIds.length)return null;
  const right=dIds.filter(id=>s.seen[id]&&s.picks[id]===keyOf(all.get(id))).length;
  const pct=Math.round(right/dIds.length*100);
  return {id:d.id,label:d.label,weight:d.weight,total:dIds.length,right,pct,topics:d.topics};
 }).filter(Boolean);
 if(!rows.length)return '';
 const weakest=[...rows].sort((a,b)=>a.pct-b.pct)[0];
 const overallRight=verifiedIds.filter(id=>s.seen[id]&&s.picks[id]===keyOf(all.get(id))).length;
 const overallPct=Math.round(overallRight/verifiedIds.length*100);
 let statusBanner='';
 if(m){
  if(m.scaledPass){
   const scaled=Math.round(m.scaledMin+(overallRight/verifiedIds.length)*(m.scaledMax-m.scaledMin));
   const passed=scaled>=m.scaledPass;
   statusBanner=`<div class="examVerdict ${passed?'ok':'no'}"><strong>${passed?'اجتياز تقديري لمعيار SNLE':'دون عتبة النجاح التقديرية لـ SNLE'}</strong><p>الدرجة التقديرية على مقياس SNLE: <bdi><b>${scaled} / ${m.scaledMax}</b></bdi> (عتبة النجاح الرسمية: <bdi>${m.scaledPass}</bdi> · نسبتك الخام: <bdi>${overallPct}%</bdi>)</p><small>ملاحظة شفافة: درجة SNLE الفعلية لدى SCFHS تخضع للمعادلة السيكومترية ووزن الأسئلة التجريبية؛ هذا المقياس للتقريب التدريبي فقط.</small></div>`;
  }else{
   const passed=overallPct>=m.passPercent;
   const safeOk=!m.safeTarget||overallPct>=m.safeTarget;
   statusBanner=`<div class="examVerdict ${passed?'ok':'no'}"><strong>${passed?(safeOk?'اجتياز قوي لمعيار '+m.code:'اجتياز الحد الأدنى لـ '+m.code+' (استهدف '+m.safeTarget+'%+ للأمان)'):'دون عتبة الاجتياز لمعيار '+m.code}</strong><p>نتيجتك: <bdi><b>${overallPct}%</b></bdi> · المعيار: <bdi>${html(m.passLabel)}</bdi></p></div>`;
  }
 }
 return `${statusBanner}<section class="panel list">
  <div class="spread wrap"><div><h2>تقرير الأداء حسب محاور الامتحان (Blueprint)</h2><p class="muted">${m?html(m.title):'توزيع أدائك على المحاور الأربعة الأساسية'}</p></div>${weakest?act('weakDomain:'+weakest.id,'تدرّب على أضعف محور ('+weakest.pct+'%)','primary','Target'):''}</div>
  <div class="domainReport">${rows.map(r=>`<div class="domainRow"><div class="spread"><b>${html(r.label)}</b><span class="muted"><bdi>${r.right} / ${r.total} (${r.pct}%)</bdi>${m?' · وزن البلوبرنت '+r.weight+'%':''}</span></div><div class="progress"><div style="width:${r.pct}%;background:${r.pct>=70?'var(--emerald)':r.pct>=50?'var(--accent)':'var(--red)'}"></div></div></div>`).join('')}</div>
 </section>`;
}
function practiceWeakDomain(domainId){
 const domains=sess?.examMeta?.domains||SNLE_DOMAINS;
 const d=domains.find(x=>x.id===domainId);
 if(!d)return;
 const pool=shuffleList(primary().filter(q=>verifiedReady(q)&&d.topics.includes(q.topic)));
 if(!pool.length)return toast('لا توجد أسئلة موثّقة إضافية في هذا المحور حاليًا.');
 newSession(pool.slice(0,25),0);
 toast('بدأت جلسة مركّزة على محور: '+d.label);
}
