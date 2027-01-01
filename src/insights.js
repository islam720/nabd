const safeReference=v=>{try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}};
let notesQuery='',notesPage=0,topicFocus='';
function englishSubtitle(item){
 const text=item?.englishTitle||item?.englishName;
 return typeof text==='string'&&text.trim()?'<span class="englishSubtitle" lang="en" dir="ltr">'+html(text)+'</span>':'';
}
// Explanations have independent language fields; raw source text is never rewritten.
let explanationLanguage='ar',showEnglishTerms=false;
try{explanationLanguage=localStorage.getItem('nabd-explanation-language')==='en'?'en':'ar';showEnglishTerms=localStorage.getItem('nabd-english-terms')==='true'}catch{}
const tr=(ar,en)=>explanationLanguage==='en'?en:ar;
function arabicExplanation(text){
 const v=String(text||'').replace(/\nمصطلحات Exam keywords:[^\n]*$/,'').trim();
 // Remove repeated English glosses only when they immediately follow Arabic text.
 return v.replace(/([\p{Script=Arabic}\p{Mark}])\s+\(([A-Za-z][A-Za-z /–—+,'’.-]{2,90})\)/gu,'$1');
}
function bilingualBody(text,item){return arabicExplanation(text)}
function explainText(text,en,cls=''){
 const raw=explanationLanguage==='en'?en:arabicExplanation(text);
 if(!raw)return '<p class="translationPending">English translation pending. اختر العربية لقراءة الشرح المتاح.</p>';
 return '<p class="'+html(cls)+'" dir="'+(explanationLanguage==='en'?'ltr':'rtl')+'" lang="'+explanationLanguage+'">'+html(raw)+'</p>';
}
function languageControls(available=null){
 return '<div class="languageBar"><div class="langLabel"><b>لغة الشرح</b><small>Explanation language</small></div><div class="languageButtons" role="group" aria-label="لغة الشرح">'+
 ['ar','en'].map(l=>act('lang:'+l,l==='ar'?'العربية':'English',explanationLanguage===l?'langBtn active':'langBtn','','aria-pressed="'+(explanationLanguage===l)+'"')).join('')+
 '</div>'+act('terms:toggle',showEnglishTerms?'إخفاء المصطلحات':'المصطلحات الطبية','langTerms','BookOpen','aria-pressed="'+showEnglishTerms+'"')+
 (available===false?'<small class="langAvailability">الترجمة الإنجليزية لهذا الشرح قيد الإعداد.</small>':available===true?'<small class="langAvailability">الشرح متاح باللغتين.</small>':'')+'</div>';
}
function englishKeywords(item,label='مصطلحات الامتحان · Key terms'){
 if(!showEnglishTerms)return '';
 const items=Array.isArray(item?.englishKeywords)?[...new Set(item.englishKeywords.filter(x=>typeof x==='string'&&x.trim()&&x.trim().toLowerCase()!==String(item.englishTitle||item.englishName||'').trim().toLowerCase()))].slice(0,14):[];
 return items.length?'<div class="keywordBox"><b>'+html(label)+'</b><div class="keywordChips" dir="ltr" lang="en">'+items.map(x=>'<span>'+html(x)+'</span>').join('')+'</div></div>':'';
}
function setExplanationLanguage(value){
 if(value==='toggle')showEnglishTerms=!showEnglishTerms;
 else if(value==='ar'||value==='en')explanationLanguage=value;
 try{localStorage.setItem('nabd-explanation-language',explanationLanguage);localStorage.setItem('nabd-english-terms',String(showEnglishTerms))}catch{}
 const review=document.querySelector('[data-explanation-id]');
 if(dlg.open&&review&&dlg.contains(review)){
  const q=all.get(review.dataset.explanationId);if(q)review.innerHTML=questionExplanation(q,true);
 }else{const y=window.scrollY;render();window.scrollTo(0,y)}
}
const fullExplanation=(q,suffix='')=>Array.isArray(q['optionWhy'+suffix])&&q['optionWhy'+suffix].length===q.opts.length&&q['optionWhy'+suffix].every(x=>typeof x==='string'&&x.trim());
function questionTranslationReady(q){return !!q.whyEn&&(!fullExplanation(q)||fullExplanation(q,'En'))&&(!q.priorityOrder||!!q.priorityOrderEn)&&(!(q.reviewReason||q.reason)||!!(q.reviewReasonEn||q.reasonEn))}
function labTableHTML(q,compact=false){
 if(!q?.labTable||!Array.isArray(q.labTable.rows)||!q.labTable.rows.length){
  return !compact&&q?.originalText&&q.originalText!==q.text?`<details class="rawSourceBox"><summary>النص الأصلي من المصدر (محفوظ للمطابقة)</summary><p dir="ltr">${html(q.originalText)}</p></details>`:'';
 }
 const note=explanationLanguage==='en'?(q.labTable.noteEn||q.labTable.note):q.labTable.note;
 const table=`<div class="labTableWrap"><div class="labCaption">${html(q.labTable.caption||'Lab Results')}</div><div class="labScroll" dir="ltr"><table class="labTable" dir="ltr"><thead><tr><th>Test</th><th>Result</th><th>Normal range</th><th>Unit</th></tr></thead><tbody>${q.labTable.rows.map(r=>`<tr class="${r.flagged?'labFlag':''}"><td>${html(r.test)}</td><td><b>${html(r.result)}</b></td><td>${html(r.normal)}</td><td>${html(r.unit)}</td></tr>`).join('')}</tbody></table></div>${!compact&&note?`<p class="labNote">${html(note)}</p>`:''}${!compact&&q.originalText?`<details class="rawSourceBox"><summary>النص الأصلي من المصدر (محفوظ للمطابقة)</summary><p dir="ltr">${html(q.originalText)}</p></details>`:''}</div>`;
 return compact?`<details class="labCompact"><summary>عرض جدول القيم المخبرية (${q.labTable.rows.length} قياسات)</summary>${table}</details>`:table;
}
function keyComparison(q){
 const orig=originalKeyOf(q),rev=Number.isInteger(q.reviewedKey)?q.reviewedKey:null,used=keyOf(q);
 const differs=orig!=null&&used!=null&&orig!==used;
 const usedNote=q.manualOverride||q.fix!=null?'تعديل محلي':hasVerifiedKey(q)?'مفتاح سريري مراجع':'مفتاح المصدر';
 return `<div class="keyCompare${differs?' hasDiff':''}" role="region" aria-label="مقارنة مفاتيح الإجابة"><div><small>مفتاح المصدر</small><bdi>${abc(orig)}</bdi></div><div><small>المفتاح السريري</small><bdi>${rev!=null?abc(rev):'قيد المراجعة'}</bdi></div><div><small>المستخدم فعليًا</small><bdi>${abc(used)} · <span>${usedNote}</span></bdi></div></div>`;
}
function questionExplanation(q,review=false){
 const status=q.reviewStatus;
 const hAttr=explanationLanguage==='en'?' dir="ltr" class="enHeading"':'';
 const step1=q.why?`<section class="explainStep"><h3${hAttr}>${tr('١. سبب الإجابة','1. Answer Rationale')}</h3>${explainText(q.why,q.whyEn)}</section>`:`<p class="muted">${tr('لم يُكتب شرح دقيق لهذا السؤال بعد. المفتاح من الملف وليس تحققًا طبيًا مستقلًا.','A question-specific reviewed explanation is not available yet. The source key is not independent medical verification.')}</p>`;
 const optPending=explanationLanguage==='en'&&fullExplanation(q)&&!fullExplanation(q,'En')&&!q.optionWhyEn?'<p class="translationPending">Translation of individual choices is being prepared. اختر العربية لقراءة تفسيرها.</p>':'';
 const step2=fullExplanation(q)?`<section class="explainStep optionReview"><h3${hAttr}>${tr('٢. تفسير كل بديل','2. Option-by-Option Analysis')}</h3>${optPending}${q.opts.map((o,i)=>{
  const verifiedKey=Number.isInteger(q.reviewedKey)&&q.reviewStatus==='verified';
  const isRight=verifiedKey&&i===q.reviewedKey;
  const tag=verifiedKey?`<span class="explainTag ${isRight?'ok':'no'}">${isRight?icon('Check',14)+' '+tr('الإجابة الصحيحة','Correct'):icon('X',14)+' '+tr('غير صحيح','Incorrect')}</span>`:'';
  return '<article class="explainChoice '+(verifiedKey?isRight?'explainRight':'explainWrong':'')+'"><div class="explainHead">'+tag+'<bdi>'+abc(i)+'. '+html(o)+'</bdi></div>'+explainText(q.optionWhy[i],q.optionWhyEn?.[i])+'</article>';
 }).join('')}</section>`:`<p class="muted">${tr('٢. تفسير كل بديل ما زال قيد المراجعة.','2. Option-by-option explanation is still under review.')}</p>`;
 const refUrl=safeReference(q.referenceUrl);
 const step3=refUrl?`<section class="explainStep evidenceBox"><h3${hAttr}>${tr('٣. الدليل السريري والمرجع','3. Clinical Evidence & Reference')}</h3><a href="${html(refUrl)}" target="_blank" rel="noopener noreferrer" dir="ltr">${html(q.referenceLabel||tr('مرجع الشرح السريري','Clinical Reference'))}</a></section>`:'';
 const step4=q.priorityOrder?`<section class="explainStep priorityBox"><h3${hAttr}>${tr('٤. الأولويات التمريضية','4. Nursing Priorities')}</h3>${explainText(q.priorityOrder,q.priorityOrderEn)}</section>`:'';
 const tkText=q.takeaway||(q.why?arabicExplanation(q.why).split(/[.،؛\n]/)[0].trim():'');
 const tkEn=q.takeawayEn||(q.whyEn?String(q.whyEn).split(/[.!?\n]/)[0].trim():'');
 const step5=(tkText||tkEn||q.englishKeywords?.length)?`<section class="explainStep takeawayBox"><h3${hAttr}>${tr('٥. خلاصة للحفظ','5. Key Takeaway')}</h3>${(tkText||tkEn)?explainText(tkText,tkEn):''}${englishKeywords(q)}</section>`:'';
 const warning=status==='needs_review'&&(q.reviewReason||q.reason)?'<div class="notice warn"><div><b>'+tr('تفسير مبدئي؛ لا يوجد مفتاح طبي مؤكد.','Provisional interpretation; no confirmed medical answer key.')+'</b>'+explainText(q.reviewReason||q.reason,q.reviewReasonEn||q.reasonEn)+'</div></div>':'';
 return languageControls(q.why?questionTranslationReady(q):null)+warning+step1+step2+step3+step4+step5;
}
function reviewLabel(q){
 if(clinicalAudited(q))return badge('مراجعة سريرية مستقلة','');
 if(verifiedReady(q))return badge('شرح كل الاختيارات + مرجع','blue');
 if(q.manualOverride||Number.isInteger(q.reviewedKey)&&keyOf(q)!==q.reviewedKey)return badge('مفتاح محلي مختلف عن المراجعة','amber');
 if(hasVerifiedKey(q))return badge('مفتاح مراجع (شرح مختصر)','blue');
 if(q.reviewStatus==='needs_review')return badge('يحتاج تحققًا','amber');
 if(q.whyOrigin==='pdf'&&q.why)return badge('شرح من الملف','blue');
 return badge('مفتاح المصدر فقط','');
}
function personalNote(id){
 const q=all.get(id);if(!q)return;
 modal('ملاحظتي على السؤال',`<h3 dir="ltr">${html(q.text)}</h3><label>ملاحظتك الخاصة<textarea id="personalNote" rows="5" dir="auto" maxlength="8000" placeholder="اكتب الفكرة أو نقطة تراجعها…">${html(state(q).personalNote||'')}</textarea></label><small>تُحفظ على هذا المتصفح، ولا تظهر في نسخة الأسئلة المشتركة.</small>`,act('close','إلغاء')+act('savePersonal:'+id,'حفظ الملاحظة','primary','Save'));
}
function savePersonal(id){
 const q=all.get(id);if(!q)return;
 modify(q,{personalNote:$('personalNote').value.trim()});close();render();toast('تم حفظ ملاحظتك.');
}
function relatedSourceNotes(q){
 const matched=(q.relatedNotes||[]).map(id=>resources.get(id)).filter(Boolean);if(!matched.length)return '';
 return '<div class="conceptHint"><b>صفحات ذات صلة من ملفاتك</b><p class="muted">اقتراح تلقائي بتشابه الكلمات؛ قد لا يكون شرحًا مباشرًا للسؤال.</p>'+matched.map(r=>act('material:'+encodeURIComponent(r.id),html(r.title||'صفحة من المصدر')+' · ص '+r.page,'link','BookOpen')).join(' ')+'</div>'
}
function conceptGuide(q){
 const t=topicsData.find(x=>x.topic===q.topic),c=t?.concepts?.find(x=>x.name===q.concept);
 return c?'<div class="conceptHint"><b>فكرة السؤال • '+html(c.name)+'</b>'+englishSubtitle(c)+explainText(c.explanation,c.explanationEn)+englishKeywords(c)+act('insight:'+encodeURIComponent(q.topic),'افتح شرح الموضوع','link','BookOpen')+'</div>':'';
}
function topicList(){
 const groups=new Map();
 for(const q of primary()){
  const name=q.topic||'غير مصنّف',c=q.concept||'أفكار تحتاج تصنيفًا';
  if(!groups.has(name))groups.set(name,{name,total:0,ready:0,verified:0,concepts:new Map()});
  const g=groups.get(name);g.total++;if(ready(q))g.ready++;if(q.reviewStatus==='verified')g.verified++;
  g.concepts.set(c,(g.concepts.get(c)||0)+1);
 }
 return [...groups.values()].sort((a,b)=>b.total-a.total);
}
function insightsView(){
 const groups=topicList(),total=groups.reduce((n,g)=>n+g.total,0),focus=groups.find(g=>g.name===topicFocus);
 if(focus){
  const guide=topicsData.find(t=>t.topic===focus.name);
  const concepts=[...focus.concepts].sort((a,b)=>b[1]-a[1]);
  const related=new Map();for(const q of primary().filter(q=>q.topic===focus.name))for(const id of q.relatedNotes||[])related.set(id,(related.get(id)||0)+1);
  const pages=[...related].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id])=>resources.get(id)).filter(Boolean);
  return `<section class="panel list"><div class="spread wrap"><div>${act('backInsights','كل المواضيع','link')}<h1>${html(focus.name)}</h1>${englishSubtitle(guide)}<p class="muted">${focus.total} سؤالًا فريدًا بعد التنظيف · ${focus.ready} جاهزًا بمفتاح · ${focus.verified} شرحًا مدعومًا</p></div>${act('topic:'+encodeURIComponent(focus.name),'تدرّب على الموضوع','primary','BookOpen',focus.ready?'':'disabled')}</div>
  ${languageControls(!!guide?.overviewEn)}<div class="studyOverview"><h2>${tr('الموضوع إجمالًا','Topic overview')}</h2>${explainText(guide?.overview||'هذا التصنيف يحتاج مراجعة؛ لا يوجد ملخص طبي معتمد بعد.',guide?.overviewEn)}${englishKeywords(guide)}</div>
 ${guide?.sections?.length?'<div class="lessonContent"><h2>درس مركز خطوة بخطوة</h2>'+guide.sections.map(sec=>'<article class="topicStudy"><h3>'+html(sec.title)+'</h3>'+englishSubtitle(sec)+explainText(sec.text,sec.textEn,'sourceText')+englishKeywords(sec)+'</article>').join('')+'</div>':''}
 ${guide?.examples?.length?'<div class="lessonContent"><h2>أمثلة محلولة من بنكك</h2>'+guide.examples.filter(ex=>all.has(ex.questionId)).map(ex=>{const q=all.get(ex.questionId);return '<article class="topicStudy"><h3 dir="ltr">'+html(q.text)+'</h3>'+explainText(ex.explanation,ex.explanationEn)+act('practice:'+q.id,'جرّب السؤال الأصلي','link','BookOpen',ready(q)?'':'disabled')+'</article>'}).join('')+'</div>':''}
  <h2>أفكار الأسئلة الموجودة في بنكك</h2><p class="muted">الأعداد محسوبة من نصوص أسئلتك، وقد يتطلب التصنيف اليدوي تعديلًا.</p>
  ${concepts.map(([name,n])=>{const c=guide?.concepts?.find(x=>x.name===name);return `<article class="topicStudy"><div class="spread"><div><h3>${html(name)}</h3>${englishSubtitle(c)}</div>${badge(n+' سؤال')}</div>${explainText(c?.explanation||'لم تُراجع فكرة هذه المجموعة بعد.',c?.explanationEn)}${englishKeywords(c)}${act('conceptBank:'+encodeURIComponent(focus.name)+'|'+encodeURIComponent(name),'عرض أسئلة الفكرة','link','Search')}</article>`}).join('')}
  ${pages.length?'<div class="studyOverview"><h2>ملخصات مرتبطة من ملفاتك</h2><p class="muted">صفحات مقترحة من تشابه الكلمات، اقرأ المصدر الأصلي.</p>'+pages.map(r=>act('material:'+encodeURIComponent(r.id),html(r.title||'صفحة')+' · ص '+r.page,'link','BookOpen')).join(' ')+'</div>':''}
  ${guide?.references?.length?`<h2>مراجع للمراجعة</h2><ul class="refs">${guide.references.filter(r=>safeReference(r.url)).map(r=>`<li><a href="${html(safeReference(r.url))}" target="_blank" rel="noopener noreferrer" dir="auto">${html(r.label)}</a></li>`).join('')}</ul>`:''}
  <div class="notice"><span>الملخصات تعليمية وليست بديلًا لمرجع سريري حديث. مفاتيح الملفات ليست كلها مُتحقَّقة.</span></div></section>`;
 }
 return `<section class="panel list"><div class="spread wrap"><div><h1>خريطة الموضوعات الأكثر تكرارًا</h1><p class="muted">تحليل بنكك فقط، دون تكرار الأسئلة المطابقة أو أسئلة تجريبية.</p></div>${badge(total+' سؤالًا فريدًا')}</div>
 <div class="notice"><span>التصنيف آلي مبدئي من نص السؤال، وليس وزنًا رسميًا لامتحان البرومترك. غير المصنّف يحتاج مراجعة.</span></div>
 ${groups.map((g,i)=>`<article class="topicStudy"><div class="spread wrap"><div><h3>${html(g.name)}</h3>${englishSubtitle(topicsData.find(t=>t.topic===g.name))}</div><span class="count"><bdi>${g.total}</bdi> سؤال • ${Math.round(g.total/Math.max(total,1)*100)}%</span></div><div class="progress"><div style="width:${100*g.total/Math.max(groups[0]?.total||1,1)}%"></div></div><p class="muted">${g.ready} جاهزًا · ${g.verified} شرحًا مدعومًا · ${g.concepts.size} فكرة مصنّفة</p><div class="row">${act('insight:'+encodeURIComponent(g.name),'الشرح والأفكار','primary','BookOpen')}${act('topic:'+encodeURIComponent(g.name),'تدريب','secondary','Play',g.ready?'':'disabled')}</div></article>`).join('')||empty('BookOpen','لا أسئلة للتحليل','أضف ملفاتك أولًا.')}</section>`;
}
function notesView(){
 const materials=[...resources.values()].sort((a,b)=>a.file.localeCompare(b.file)||(a.page||0)-(b.page||0));
 return `<section class="panel list"><div class="spread wrap"><div><h1>ملخصات ومعلومات</h1><p class="muted">محتوى ملفاتك الأصلي، منفصل عن الأسئلة. ${materials.length} صفحة أو مقتطف.</p></div>${act('add','إضافة ملفات','secondary','FileUp')}</div><div class="notice"><span>الصور من الصفحات الأصلية كما هي. مراجع المذاكرة المجمعة قد تحتوي معلومات قديمة أو خاطئة؛ لا تُعد مراجعة طبية معتمدة.</span></div><div class="search">${icon('Search')}<input id="notesSearch" type="search" aria-label="البحث في الملخصات" placeholder="ابحث مثل ABG أو CPR أو Infection" value="${html(notesQuery)}"></div><div id="noteRows"></div></section>`;
}
function renderNotes(){
 const term=notesQuery.trim().toLowerCase();
 let materials=[...resources.values()].filter(r=>!term||[r.file,r.title,r.text,r.topic].join(' ').toLowerCase().includes(term)).sort((a,b)=>a.file.localeCompare(b.file)||(a.page||0)-(b.page||0));
 let pages=Math.ceil(materials.length/12);notesPage=Math.max(0,Math.min(notesPage,pages-1));
 $('noteRows').innerHTML=materials.length?`<p class="muted">${materials.length} نتيجة</p><div class="materialsGrid">${materials.slice(notesPage*12,notesPage*12+12).map(r=>`<article class="materialCard">${r.image&&/^notes\/[\w-]+\.webp$/.test(r.image)?`<button data-do="material:${encodeURIComponent(r.id)}" class="thumb"><img src="${html(r.image)}" alt="صفحة ${r.page} من الملف" loading="lazy"></button>`:''}<h3>${html(r.title||'محتوى مستخرج')}</h3><small dir="auto">${html(r.file)} · ص ${html(r.page||'—')}</small><p dir="auto">${r.image?'عرض الصفحة الأصلية؛ ابحث بالكلمات الإنجليزية داخلها.':html((r.text||'').slice(0,135))}${!r.image&&(r.text||'').length>135?'…':''}</p>${act('material:'+encodeURIComponent(r.id),'افتح المحتوى','secondary','BookOpen')}</article>`).join('')}</div>${paginate(notesPage,pages,'notespage')}`:empty('BookOpen','لا توجد معلومات مطابقة','ارفع ملف PDF أو غيّر البحث.');
}
function openMaterial(id){
 const r=resources.get(id);if(!r)return;
 modal(r.title||'معلومات من الملف',`<p class="muted" dir="auto">${html(r.file)} • صفحة ${html(r.page||'—')}</p>${fileLink(r.file)?'<a href="'+html(fileLink(r.file))+'" target="_blank" rel="noopener noreferrer">الملف الأصلي على Drive</a>':''}${r.image&&/^notes\/[\w-]+\.webp$/.test(r.image)?`<a href="${html(r.image)}" target="_blank" rel="noopener"><img class="sourcePage" src="${html(r.image)}" alt="صورة الصفحة الأصلية"></a><small>اضغط الصورة لفتحها بحجم كامل.</small>`:`<pre class="sourceText" dir="auto">${html(r.text)}</pre>`}<small>معلومات المصدر كما وردت، وليست شرحًا طبيًا مُتحقَّقًا.</small>`,act('close','إغلاق'),true);
}
function personalNotesView(){
 const list=allQ().filter(q=>state(q).personalNote);
 return `<section class="panel list"><div class="spread"><h1>ملاحظاتي</h1>${badge(list.length+' ملاحظة')}</div><p class="muted">خاصة بك على هذا المتصفح فقط.</p>${list.map(q=>`<article class="entry"><h3 dir="ltr">${html(q.text)}</h3><p class="sourceText" dir="auto">${html(state(q).personalNote)}</p><div class="row">${act('personal:'+q.id,'تعديل الملاحظة','secondary','PencilLine')}${act('practice:'+q.id,'حل السؤال','link','BookOpen',ready(q)?'':'disabled')}</div></article>`).join('')||empty('PencilLine','لا ملاحظات بعد','أضف ملاحظة من شاشة السؤال.')}</section>`;
}

let extractionPage=0;
function showExtractionReview(){
 const pages=Math.ceil(extractionReview.length/8);
 extractionPage=Math.max(0,Math.min(extractionPage,pages-1));
 modal('مراجعة حالات الاستخراج',`<p class="notice warn">هذه ${extractionReview.length} حالة من إعادة قراءة PDF لم تتطابق بشكل دقيق مع البنك بعد التنظيف. قد تكون نسخة مكررة، أو سؤالًا ناقصًا، أو خيارًا اختلط بشرح. لا تدخل في الاختبارات أو الإحصائيات قبل التحقق.</p>${extractionReview.slice(extractionPage*8,extractionPage*8+8).map(q=>`<article class="entry"><small dir="auto">${html(q.file)} • ص ${q.page}</small><h3 dir="auto">${html(q.text)}</h3><ol dir="ltr" type="A">${q.opts.map(x=>'<li>'+html(x)+'</li>').join('')}</ol><p class="muted">مفتاح المصدر المقترح: ${abc(q.key)}</p>${fileLink(q.file)?'<a href="'+html(fileLink(q.file))+'" target="_blank" rel="noopener noreferrer">راجع الملف الأصلي</a>':''}</article>`).join('')}${paginate(extractionPage,pages,'extractPage')}`,act('close','إغلاق'),true,true)
}
let conditionQuery='',conditionKind='',conditionFocus='';
function conditionQuestionIds(group){return [...new Set(group?.questionIds||[])].filter(id=>all.has(id)&&!all.get(id).duplicateOf&&sourceQuestion(all.get(id)))}
function conditionCounts(g){
 const ids=conditionQuestionIds(g),idSet=new Set(ids);
 const eligible=ids.map(id=>all.get(id)).filter(verifiedReady);
 const sourceReady=ids.map(id=>all.get(id)).filter(ready).length;
 let srcHits=0;for(const id of ids)srcHits+=Math.max(1,(all.get(id)?.src||[]).length);
 let dupRecords=0;for(const q of allQ())if(q.duplicateOf&&idSet.has(q.duplicateOf))dupRecords++;
 const recurrences=Math.max(0,srcHits-ids.length)+dupRecords;
 return{ids,eligible,reviewed:eligible.length,sourceReady,recurrences};
}
function clinicalLesson(g){
 const original=g.clinicalLesson;
 if(!original)return '<div class="notice warn"><span>'+tr('هذا شرح تمهيدي، وليس درس حالة متكاملًا بعد. يجري إثراؤه من المراجع.','This is an introductory explanation, not a complete clinical lesson yet.')+'</span></div>';
 const L=explanationLanguage==='en'?g.clinicalLessonEn:original;
 if(!L)return '<div class="translationPending">Full English clinical lesson translation is being prepared. اختر العربية لقراءة الدرس الكامل.</div>';
 const ct=t=>html(explanationLanguage==='ar'?arabicExplanation(t):t);
 const body=(t)=>'<p dir="'+(explanationLanguage==='en'?'ltr':'rtl')+'" lang="'+explanationLanguage+'">'+ct(t)+'</p>';
 const steps=(L.mechanism||[]).map((text,i)=>'<div class="clinicalStep"><span aria-hidden="true">'+(i+1)+'</span>'+body(text)+'</div>').join('');
 const clues=(L.clues||[]).map(x=>'<div class="clinicalClue"><strong dir="'+(explanationLanguage==='en'?'ltr':'auto')+'">'+ct(x.sign)+'</strong>'+body(x.meaning)+'</div>').join('');
 const decisions=(L.decisions||[]).map((x,i)=>'<article class="clinicalDecision"><div class="clinicalNumber">'+(i+1)+'</div><div><h3>'+ct(x.action)+'</h3>'+body(x.why)+'</div></article>').join('');
 return `<div class="clinicalLesson" dir="${explanationLanguage==='en'?'ltr':'rtl'}" lang="${explanationLanguage}"><div class="clinicalHero"><div class="clinicalEyebrow">${tr('التفكير السريري','CLINICAL REASONING')}</div><h2>${tr('افهم الحالة قبل ما تحل','Understand the case before answering')}</h2>${body(L.goal)}<span class="clinicalBadge">${tr('شرح بالعربية','English explanation')}</span></div>
 <div class="clinicalPart"><h2>${tr('لماذا تحدث الحالة؟','Pathophysiology')}</h2><div class="clinicalFlow">${steps}</div></div>
 <div class="clinicalPart"><h2>${tr('افهم العلامات','Clinical clues')}</h2><p class="muted">${tr('اربط العلامة بما يحدث داخل الجسم، مش بالكلمة وحدها.','Connect clinical findings with the underlying mechanism.')}</p><div class="clinicalClues">${clues}</div></div>
 <div class="clinicalPart"><h2>${tr('ماذا تقيّم؟','Assessment')}</h2><ul class="clinicalList">${(L.assessment||[]).map(t=>'<li>'+ct(t)+'</li>').join('')}</ul></div>
 <div class="clinicalPart"><h2>${tr('التدخل ولماذا؟','Nursing priorities')}</h2><p class="muted">${tr('ترتيب تعليمي مشروط بحالة المريض؛ خطوات قد تتم بالتوازي.','Educational priorities depend on patient condition; interventions may be simultaneous.')}</p><div class="clinicalDecisions">${decisions}</div></div>
 <div class="clinicalPart"><h2>${tr('لو اتغيرت المعطيات','What changes the priority?')}</h2><p class="muted">${tr('فكّر أولًا ثم افتح السبب. دي مقارنات مفاهيم وليست أسئلة جديدة من خارج بنكك.','Consider the changed context before opening the explanation. These are concept comparisons, not new questions.')}</p>${(L.transfer||[]).map(x=>'<details class="clinicalTransfer"><summary>'+ct(x.change)+'</summary>'+body(x.reason)+'</details>').join('')}</div>
 <div class="clinicalWarnings"><h2>${tr('أخطاء شائعة','Common traps')}</h2><ul>${(L.pitfalls||[]).map(t=>'<li>'+ct(t)+'</li>').join('')}</ul></div>
 <div class="clinicalRefs"><b>${tr('المراجع الطبية لهذا الشرح','Clinical references')}</b><ul>${(original.references||[]).filter(r=>safeReference(r.url)).map(r=>'<li><a href="'+html(safeReference(r.url))+'" target="_blank" rel="noopener noreferrer" dir="ltr">'+html(r.label)+'</a></li>').join('')}</ul></div></div>`;
}
function conditionView(){
 const selected=conditionsData.find(g=>g.id===conditionFocus);
 if(selected){
   const c=conditionCounts(selected);
   const patterns=(selected.patterns||[]).map(p=>({...p,ids:[...new Set(p.questionIds||[])].filter(id=>c.ids.includes(id)),eligibleIds:[...new Set(p.questionIds||[])].filter(id=>all.has(id)&&verifiedReady(all.get(id)))}));
   return `<section class="panel list"><div class="spread wrap"><div>${act('casesBack','كل الحالات والإجراءات','link')}<h1>${html(selected.label)}</h1>${englishSubtitle(selected)}<p class="muted">${c.eligible.length} سؤال مؤهّل للتدريب · ${c.ids.length} سجل فريد بالمصادر${c.recurrences?' · '+c.recurrences+' تكرار في الملفات (محسوب دون دمج عشوائي)':''}</p></div><div class="row">${act('caseSession:'+encodeURIComponent(selected.id),'تدريب على '+Math.min(50,c.eligible.length)+' مؤهّل','primary','Play',c.eligible.length?'':'disabled')}${act('caseBank:'+encodeURIComponent(selected.id),'عرض الأسئلة المؤهّلة','secondary','Layers',c.eligible.length?'':'disabled')}</div></div>
   ${languageControls((!selected.clinicalLesson||!!selected.clinicalLessonEn)&&!!selected.overviewEn&&(!selected.priorities||!!selected.prioritiesEn)&&patterns.every(p=>!!p.explanationEn))}${clinicalLesson(selected)}${selected.clinicalLessonEn&&(!selected.overviewEn||selected.priorities&&!selected.prioritiesEn||patterns.some(p=>!p.explanationEn))?'<div class="notice">'+tr('الدرس السريري متاح بالإنجليزية؛ ترجمة بعض الملخصات والأولويات والأنماط قيد الإعداد.','The clinical lesson is translated; some overview, priority and question-pattern sections are pending.')+'</div>':''}<div class="studyOverview"><h2>${selected.clinicalLesson?tr('ملخص الأفكار المرتبطة بالبنك','Question-bank overview'):tr('مدخل الحالة أو الإجراء','Case or procedure overview')}</h2>${explainText(selected.overview||'لم يُراجع شرح هذه المجموعة بعد.',selected.overviewEn,'sourceText')}${englishKeywords(selected)}</div>
   ${selected.priorities?'<div class="priorityBox"><h3>'+tr('الأولويات ومتى تختلف','How priorities change')+'</h3>'+explainText(selected.priorities,selected.prioritiesEn)+'</div>':''}
   <h2>أنماط الأسئلة في ملفاتك</h2>${patterns.map((p,i)=>`<article class="topicStudy"><div class="spread"><div><h3>${html(p.name)}</h3>${englishSubtitle(p)}</div>${badge(p.eligibleIds.length+' مؤهّل / '+p.ids.length)}</div>${explainText(p.explanation,p.explanationEn,'sourceText')}${englishKeywords(p)}${p.eligibleIds.length?act('patternBank:'+encodeURIComponent(selected.id)+'|'+i,'عرض الأسئلة المؤهّلة','link','BookOpen'):'<span class="muted">لا توجد أسئلة مؤهّلة لهذا النمط بعد.</span>'}</article>`).join('')||'<p class="muted">التفصيل تحت المراجعة.</p>'}
   ${selected.references?.length?`<h2>المراجع</h2><ul class="refs">${selected.references.filter(r=>safeReference(r.url)).map(r=>`<li><a href="${html(safeReference(r.url))}" target="_blank" rel="noopener noreferrer" dir="auto">${html(r.label)}</a></li>`).join('')}</ul>`:''}
   <div class="notice"><span>التدريب مرتبط بالأسئلة المؤهّلة والموثّقة فقط. يتم إظهار عدد التكرارات في الملفات بشفافية دون دمج السجلات المختلفة عشوائيًا.</span></div></section>`
 }
 return `<section class="panel list"><div class="spread wrap"><div><h1>الحالات والإجراءات المتكررة</h1><p class="muted">تخصص أدق من الموضوعات العامة. الربط في التدريب للأسئلة المؤهّلة فقط.</p></div>${badge(conditionsData.filter(g=>g.clinicalLesson).length+' شرح موسع · '+conditionsData.length+' مجموعة')}</div>
 <div class="notice"><span>ابدأ بـ«شرح موسّع» لتتعلّم السبب، العلامات، التقييم، القرار السريري، وما يغيّر الأولوية. يتم عرض عدد الأسئلة المؤهّلة للتدريب منفصلًا عن إجمالي تكرارات المصدر دون دمج سجلات عشوائي.</span></div>
 <div class="filters"><div class="search">${icon('Search')}<input id="caseSearch" type="search" dir="auto" aria-label="ابحث عن حالة أو إجراء" placeholder="DKA، diabetes، CPR…" value="${html(conditionQuery)}"></div><select id="caseKind" aria-label="نوع المجموعة">${[['الكل',''],['شرح موسّع','deep'],['حالات مرضية','condition'],['إجراءات تمريضية','procedure'],['مفاهيم متكررة','concept']].map(([t,v])=>opt(t,v,conditionKind)).join('')}</select></div><div id="caseRows"></div></section>`
}
function renderConditionRows(){
 const term=conditionQuery.toLowerCase().trim();
 const groups=conditionsData.map(g=>({g,c:conditionCounts(g)})).filter(({g,c})=>c.ids.length&&(!conditionKind||(conditionKind==='deep'?!!g.clinicalLesson:g.kind===conditionKind))&&(!term||[g.label,g.englishTitle,g.id,g.overview,...(g.englishKeywords||[]),...(g.patterns||[]).flatMap(p=>[p.name,p.englishTitle,...(p.englishKeywords||[])])].join(' ').toLowerCase().includes(term))).sort((a,b)=>Number(!!b.g.clinicalLesson)-Number(!!a.g.clinicalLesson)||b.c.eligible.length-a.c.eligible.length||b.c.ids.length-a.c.ids.length);
 $('caseRows').innerHTML=groups.length?`<div class="casesGrid">${groups.map(({g,c})=>`<article class="caseCard"><div class="spread"><span class="modeIconSmall">${icon(g.kind==='procedure'?'ClipboardList':g.kind==='condition'?'HeartPulse':'Lightbulb',22)}</span>${badge(c.eligible.length+' مؤهّل',c.eligible.length?'':'amber')}</div>${g.clinicalLesson?'<span class="clinicalBadge">شرح موسّع · Clinical reasoning</span>':'<span class="muted">ملخص تمهيدي</span>'}<h3 dir="auto">${html(g.label)}</h3>${englishSubtitle(g)}<p class="muted">${c.ids.length} فريد${c.recurrences?' · '+c.recurrences+' تكرار مصدر':''} · ${c.sourceReady} بمفتاح مصدر</p><div class="row">${act('case:'+encodeURIComponent(g.id),'الشرح والأفكار','primary','BookOpen')}${act('caseSession:'+encodeURIComponent(g.id),'تدريب','secondary','Play',c.eligible.length?'':'disabled')}</div></article>`).join('')}</div>`:empty('Search','لا توجد حالات مطابقة','اكتب اسمًا بالإنجليزي أو العربي.');
}
function caseLinks(q){
 if(!verifiedReady(q))return '';
 const list=conditionsData.filter(g=>g.questionIds?.includes(q.id)&&conditionCounts(g).eligible.length);if(!list.length)return '';
 return '<div class="conceptHint"><b>حالات وإجراءات مرتبطة بالسؤال</b><div class="row">'+list.map(g=>act('case:'+encodeURIComponent(g.id),html(g.label)+(g.clinicalLesson?' · شرح موسّع':''),'link','BookOpen')).join(' ')+'</div></div>'
}
function caseSession(id){
 if(editingLocked())return;
 const g=conditionsData.find(x=>x.id===id);if(!g)return;
 const list=conditionCounts(g).eligible;
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 newSession(list.slice(0,50));
}

function sourceContext(q){return Array.isArray(q.sourceContext)&&q.sourceContext.length?'<div class="sourceTable"><b>الجدول الأصلي من الملف · ص '+html(q.sourceContextPage||'')+'</b><table dir="ltr"><tbody>'+q.sourceContext.map(row=>'<tr><th scope="row">'+html(row[0])+'</th><td>'+html(row[1])+'</td></tr>').join('')+'</tbody></table></div>':''}

function sourceFigure(q){
 const f=q?.sourceFigure,path=f?.path;
 if(!validFigure(q))return q?.figureRequired?'<div class="notice warn"><span>الصورة الأصلية غير متاحة أو غير صالحة لهذا السؤال. السؤال معلّق حتى تُراجع الصورة، ولن يتم عرضه في الاختبار.</span></div>':'';
 return `<figure class="questionFigure"><figcaption><strong>${html(f.kind||'شكل أصلي')} · من المصدر · صفحة ${html(f.page||'—')}</strong><span>اضغط الصورة لتكبيرها</span></figcaption><a class="figureLink" href="${html(path)}" target="_blank" rel="noopener noreferrer" aria-label="تكبير الصورة الأصلية"><img src="${html(path)}" alt="صورة السؤال الأصلية من صفحة ${html(f.page||'—')}" loading="eager"></a>${q.figureBlocked?'<p class="muted">ارتباط الصورة أو صحة السؤال يحتاج مراجعة.</p>':''}</figure>`
}
