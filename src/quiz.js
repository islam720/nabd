function banner(){
 const m=sess.examMeta
 let title=m?m.shortTitle+(m.blocks>1?' · جزء '+((sess.block||0)+1)+'/'+m.blocks:''):(sess.exam?'اختبار بوقت':'تدريب حر')
 return `<section class="banner">${$('hero-art').innerHTML}<div class="bannerInner">
 <div class="mode">${icon(sess.exam?'Timer':'BookOpen',17)} ${html(title)}${sess.exam&&!sess.done&&!sess.onBreak?' <bdi class="timer">'+remaining()+'</bdi>':''}</div>
 <h1>برومترك التمريض</h1>
 <p>${sess.ids.some(id=>!verifiedReady(all.get(id)))?'جلسة تشمل مفاتيح مصدرية أو معدّلة؛ النتيجة الموثوقة منفصلة عنها.':'جلسة موثوقة · شرح كل الاختيارات'}</p>
 <div class="bannerBtns">${act('examHub','امتحانات السعودية والإمارات','ghost','GraduationCap')}${act('setup','جلسة مخصّصة','ghost','SlidersHorizontal')}</div>
 </div>${act('grid','الأسئلة','phoneGrid','LayoutGrid')}</section>`
}
const doneCount=()=>{const ids=activeBlockIds();return ids.filter(id=>ready(all.get(id))&&(sess.exam?sess.picks[id]!=null:sess.seen[id])).length}
const solved=id=>sess.seen[id]&&ready(all.get(id))
function mapPanel(){
 const {start:bStart,end:bEnd,block,blocks}=blockBounds()
 const ids=sess.ids.slice(bStart,bEnd), relPos=Math.max(0,sess.pos-bStart), count=doneCount(), pageStart=Math.floor(relPos/30)*30
 const isMidBlock=blocks>1&&block<blocks-1
 return `<section class="panel mapbox">
 <div class="spread"><h3>خريطة الأسئلة${blocks>1?' · الجزء '+(block+1)+' من '+blocks:''}</h3><span class="count"><bdi>${count} / ${ids.length}</bdi></span></div>
 <div class="progress"><div style="width:${ids.length?count/ids.length*100:0}%"></div></div>
 <div class="map">${ids.slice(pageStart,pageStart+30).map((id,i)=>{
   const absIdx=bStart+pageStart+i, q=all.get(id), style=!ready(q)?'held':solved(id)?(sess.picks[id]===keyOf(q)?'right':'wrong'):sess.exam&&sess.picks[id]!=null?'chosen':''
   const now=absIdx===sess.pos
   return act('goto:'+absIdx,absIdx+1,'num '+style+(now?' current':'')+(state(q).flag?' flagged':''),'','aria-label="السؤال '+(absIdx+1)+'" '+(now?'aria-current="step"':''))
 }).join('')}</div>
 ${ids.length>30?`<div class="spread">${pageStart>0?act('goto:'+(bStart+pageStart-1),'السابق','link'):'<span></span>'}<bdi class="muted">${bStart+pageStart+1} – ${bStart+Math.min(ids.length,pageStart+30)}</bdi>${ids.length>pageStart+30?act('goto:'+(bStart+pageStart+30),'التالي','link'):'<span></span>'}</div>`:''}
 <div class="legend">${sess.exam?'<span class="blueDot">تمت الإجابة</span>':'<span class="goodDot">صحيحة</span><span class="redDot">خاطئة</span>'}<span class="emptyDot">بلا إجابة</span></div>
 ${act('finish',isMidBlock?'إنهاء الجزء الأول وبدء الاستراحة':'إنهاء '+(sess.exam?'الاختبار':'الجلسة'),'secondary full','CircleStop')}
 </section>`
}
function remaining(){
 const seconds=Math.max(0,Math.ceil((sess.deadline-Date.now())/1000))
 return Math.floor(seconds/60).toString().padStart(2,'0')+':'+(seconds%60).toString().padStart(2,'0')
}
function feedback(q,choice){
 const key=keyOf(q),ok=choice===key;
 const status=q.reviewStatus,verified=hasVerifiedKey(q);
 const label=verified?'إجابة مدعومة بمرجع':q.manualOverride||q.fix!=null?'حسب المفتاح المحلي، وليس تحققًا طبيًا':'حسب مفتاح المصدر، غير مؤكّد طبيًا';
 return `<section class="feedback ${ok?'good':'bad'}"><strong>${icon(ok?'CircleCheck':'CircleX')}${ok?'إجابة مطابقة للمفتاح':'المفتاح المستخدم: '+abc(key)} · ${label}</strong>
 <p dir="ltr"><b>${html(q.opts[key]||'')}</b></p>
 ${keyComparison(q)}
 ${questionExplanation(q)}
 ${q.sourceComments?.length?'<details class="sourceComments"><summary>تعليق من ملفك الأصلي (غير مُتحقَّق)</summary><p class="muted">تم فصله من نص الاختيار حتى لا يكشف الإجابة في التدريب. لا تعتمد محتواه كإجراء طبي مؤكد.</p>'+q.sourceComments.map(c=>'<p dir="auto">'+html(c.text)+'</p>').join('')+'</details>':''}
 ${q.note?'<p class="note" dir="auto">سبب تعديل المفتاح: '+html(q.note)+'</p>':''}
  ${q.sourceDisagreesWithReview?'<div class="notice warn">المفتاح الطبي المراجع يختلف عن علامة المصدر. تم الاحتفاظ بالعلامة الأصلية للمقارنة.</div>':''}
 ${Number.isInteger(q.reviewedKey)&&q.reviewedKey!==key?'<div class="notice warn">المراجعة تقترح الاختيار '+abc(q.reviewedKey)+'، وهو مختلف عن مفتاح المصدر.</div>':''}
 ${conceptGuide(q)}${caseLinks(q)}${relatedSourceNotes(q)}
 <p class="muted">${q.fix!=null?'حسب تعديلك · المفتاح الأصلي '+abc(originalKeyOf(q)):html(q.keyOrigin||'مفتاح المصدر')} · ${source(q)}</p>
 ${state(q).personalNote?'<p class="note" dir="auto"><b>ملاحظتي:</b> '+html(state(q).personalNote)+'</p>':''}
 <div class="row">${act('personal:'+q.id,state(q).personalNote?'تعديل ملاحظتي':'أضف ملاحظة','secondary','PencilLine')}${act('edit:'+q.id,'مراجعة مفتاح الإجابة','link','SquarePen')}</div></section>`
}

function highlightStem(text){
 return html(text).replace(/\b(FIRST|PRIORITY|INITIAL|EXCEPT|BEST|MOST IMPORTANT|MOST LIKELY|MOST APPROPRIATE|IMMEDIATELY|PRIMARY|CONTRAINDICATED|LEAST|NOT)\b/gi,'<mark class="priorityCue">$1</mark>')
}
function quiz(){
 if(sess.done&&sess.ids.length)return results()
 if(sess.onBreak&&sess.examMeta)return breakScreen()
 if(!sess.ids.length)return '<section class="panel">'+empty('BookOpen','ابدأ تدريبك','اختر محاكاة رسمية للسعودية (SNLE) أو الإمارات (DHA / DOH)، أو ابدأ جلسة مخصّصة.',act('examHub','امتحانات السعودية والإمارات','primary','GraduationCap')+act('setup','جلسة مخصّصة','secondary','SlidersHorizontal')+act('view:bank','بنك الأسئلة'))+'</section>'
 const {start:bStart,end:bEnd,block,blocks}=blockBounds()
 const i=Math.max(bStart,Math.min(sess.pos,bEnd-1)), id=sess.ids[i], q=all.get(id), st=state(q), seen=solved(id), choice=sess.picks[id], key=keyOf(q), len=sess.ids.length
 const blockIds=sess.ids.slice(bStart,bEnd), isLast=i===bEnd-1, isMidBlock=blocks>1&&block<blocks-1
 const missing=blockIds.find(x=>ready(all.get(x))&&(sess.exam?sess.picks[x]==null:!sess.seen[x]))
 const finishLabel=isMidBlock?'إنهاء الجزء 1 وبدء الاستراحة':(sess.exam?'تسليم الاختبار':'عرض النتيجة')
 const nextText=(!missing&&isLast)?finishLabel:isLast?(missing===id?finishLabel:'مراجعة المتبقي'):'السؤال التالي'
 return `<div class="layout">
 <aside>${banner()}<details class="mapDrawer"><summary class="mapDrawerSummary"><span>${icon('LayoutGrid',17)} خريطة الأسئلة</span><bdi class="count">${doneCount()} / ${blockIds.length}</bdi></summary>${mapPanel()}</details></aside>
 <div class="stage">
 <article class="panel quiz">
 <div class="qtop spread">
 <div class="qtitle"><h2>السؤال <b>${i+1}</b> <span>من ${len}${blocks>1?' · جزء '+(block+1)+'/'+blocks:''}</span></h2>${badge(q.topic)}</div>
 <div class="group">${ib('Flag','flag:'+id,st.flag?'إلغاء علامة المراجعة':'تحديد للمراجعة',st.flag)}${ib(st.star?'BookmarkCheck':'Bookmark','star:'+id,st.star?'إلغاء الحفظ':'حفظ السؤال',st.star)}${ib('PencilLine','personal:'+id,'ملاحظة شخصية',!!st.personalNote)}</div>
 </div>
 ${sess.exam?'<div class="phoneTimer">'+icon('Timer',17)+' <bdi class="timer">'+remaining()+'</bdi>'+(blocks>1?' · <small>الجزء '+(block+1)+' من '+blocks+'</small>':'')+'</div>':''}
 ${ready(q)&&!verifiedReady(q)?'<div class="notice warn">هذا السؤال خارج المجموعة الموثوقة ذات الشرح الكامل. المطابقة مع المفتاح المتاح ليست حكمًا طبيًا مستقلًا.</div>':''}
 <h2 class="stem" dir="auto">${highlightStem(q.text)}</h2>${labTableHTML(q)}${sourceContext(q)}${sourceFigure(q)}
 ${ready(q)?`<div class="answers">${q.opts.map((o,j)=>{
   const style=seen?(key===j?'correct':j===choice?'incorrect':''):j===choice?'picked':''
   return `<button class="option ${style}" dir="auto" data-do="pick:${j}" aria-pressed="${choice===j}" ${seen?'disabled':''}><b>${abc(j)}</b><span>${html(o)}</span><i>${seen&&(j===key||j===choice)?icon(key===j?'Check':'X',15):''}</i></button>`
 }).join('')}</div>${seen?feedback(q,choice):''}`:`<div class="notice warn">السؤال معلّق للمراجعة ولا يدخل في النتيجة. ${act('edit:'+id,'مراجعة المفتاح','link')}</div>`}
 <div class="actions">
 <div class="group">${i>bStart?act('goto:'+(i-1),'السابق','secondary'):''}${!seen&&!sess.exam&&ready(q)&&blockIds.length>1?act('skip','تخطّي','plain'):''}</div>
 ${!seen&&!sess.exam&&ready(q)?act('verify','تحقّق من الإجابة','primary','CircleCheck'):act('next',nextText,'primary',(!missing&&isLast)?'CheckCheck':'')}
 </div>
 </article>
 <div class="footnote">${icon('Info',17)} <span>${q.demo?'أسئلة تجريبية أصلية للتدريب، غير تابعة لبرومترك.':source(q)} ${!shared&&q.demo?act('add','أضف أسئلتك من PDF','link'):''}</span></div>
 </div></div>`
}
function move(n){
 const {start,end}=blockBounds()
 if(n<start||n>=end)return
 sess.pos=n;save();close();render();window.scrollTo(0,0)
}
function handleQuiz(a,v){
 if(a==='setup')return setup()
 if(a==='start')return begin()
 if(a==='retake')return sess.examMeta?startPresetExam(sess.examMeta.id):newSession(sess.ids.map(id=>all.get(id)).filter(ready))
 if(a==='again')return newSession(sess.ids.filter(id=>solved(id)&&sess.picks[id]!==keyOf(all.get(id))).map(id=>all.get(id)))
 if(a==='finish')return confirmFinish()
 if(a==='submit')return finish()
 if(a==='grid')return modal('تقدّم الجلسة',mapPanel())
 if(a==='goto')return move(+v)
 let id=sess.ids[sess.pos],q=all.get(id)
 if(a==='pick'&&ready(q)&&!sess.seen[id]&&q.opts[+v]!=null){
   sess.picks[id]=+v;save()
   app.querySelectorAll('.option').forEach((b,j)=>{b.classList.toggle('picked',j===+v);b.setAttribute('aria-pressed',String(j===+v))})
   if(sess.exam){
    const mb=app.querySelector('.mapbox');if(mb)mb.outerHTML=mapPanel()
    const {start:bStart,end:bEnd,block,blocks}=blockBounds()
    const isMid=blocks>1&&block<blocks-1
    if(sess.pos===bEnd-1)app.querySelector('[data-do=next]').textContent=sess.ids.slice(bStart,bEnd).some(i=>ready(all.get(i))&&sess.picks[i]==null)?'مراجعة المتبقي':(isMid?'إنهاء الجزء 1 وبدء الاستراحة':'تسليم الاختبار')
   }
 }
 if(a==='verify'&&!sess.exam&&!sess.seen[id]&&ready(q)){
   let choice=sess.picks[id]
   if(choice==null)return toast('اختار إجابة الأول.')
   sess.seen[id]=true;save({records:[record(q,choice)]});render()
   app.querySelector('.actions')?.scrollIntoView({behavior:'smooth',block:'nearest'})
 }
 if(a==='next'||a==='skip'){
   const {start:bStart,end:bEnd}=blockBounds()
   if(a==='skip'){delete sess.picks[id];save()}
   if(sess.pos+1<bEnd)return move(sess.pos+1)
   const rel=sess.ids.slice(bStart,bEnd).findIndex((x,idx)=>(bStart+idx)!==sess.pos&&ready(all.get(x))&&(sess.exam?sess.picks[x]==null:!sess.seen[x]))
   if(rel>=0)return move(bStart+rel)
   if(sess.exam||a==='skip')return confirmFinish()
   finish()
 }
}
function confirmFinish(){
 const {start,end,block,blocks}=blockBounds()
 const bIds=sess.ids.slice(start,end)
 const isMidBlock=blocks>1&&block<blocks-1
 let count=bIds.filter(id=>ready(all.get(id))).length-doneCount()
 if(isMidBlock){
  const body=count?('تبقّى '+count+' سؤالًا دون إجابة في الجزء الأول. بعد الانتقال للاستراحة المجدولة (30 دقيقة) لن يمكنك الرجوع لأسئلة الجزء الأول تمامًا مثل اختبار SNLE الرسمي.'):'أجبت عن جميع أسئلة الجزء الأول (100 سؤال). هل تريد بدء الاستراحة المجدولة (30 دقيقة) قبل الجزء الثاني؟'
  return modal('إنهاء الجزء الأول وبدء الاستراحة؟',`<p>${body}</p>`,act('close','متابعة الجزء الأول')+act('enterBreak','بدء الاستراحة (30 دقيقة)','primary','Timer'))
 }
 const body=count?('عدد الأسئلة المتبقية دون إجابة مؤكدة هو '+count+'. '+(sess.exam?'ستُحسب الأسئلة التي تركتها ضمن إجمالي الاختبار.':'ستظهر نتيجتك في الأسئلة التي تحقّقت من إجاباتها.')):(sess.exam?'أجبت عن جميع أسئلة الاختبار. هل تريد التسليم وعرض النتيجة؟':'أنهيت جميع الأسئلة. هل تريد عرض النتيجة؟')
 modal(sess.exam?'تسليم الاختبار؟':'إنهاء الجلسة؟',`<p>${body}</p>`,act('close','متابعة')+act('submit','عرض النتيجة','primary','Check'))
}
function finish(timedOut=false){
 if(sess.done)return
 let records=[]
 if(sess.exam)for(let id of sess.ids){
   if(ready(all.get(id))&&sess.picks[id]!=null){sess.seen[id]=true;records.push(record(all.get(id),sess.picks[id]))}
 }
 sess.onBreak=false;sess.breakDeadline=null
 sess.done=true;sess.timedOut=timedOut;view='quiz';save({records});close();render();window.scrollTo(0,0)
}
function results(){
 let allIds=answered(sess),ids=allIds.filter(id=>verifiedReady(all.get(id))),right=ids.filter(id=>keyOf(all.get(id))===sess.picks[id]).length,total=sess.ids.filter(id=>verifiedReady(all.get(id))).length,provisional=allIds.filter(id=>ready(all.get(id))&&!verifiedReady(all.get(id))),matched=provisional.filter(id=>keyOf(all.get(id))===sess.picks[id]).length
 let den=sess.exam?total:ids.length,percent=den?Math.round(right/den*100)+'%':'—'
 const examTitle=sess.examMeta?sess.examMeta.shortTitle:(sess.exam?'نتيجة الاختبار':'نتيجة التدريب')
 return `<div class="result"><section class="panel score">
 <div class="scoreRing" style="--p:${den?percent:'0%'}"><bdi>${percent}</bdi></div>
 <h2>${html(examTitle)}${sess.timedOut?' · انتهى الوقت':''}</h2>
 <p>${right} صحيحة · ${ids.length-right} خاطئة · ${total-ids.length} بلا إجابة</p>
 <p>الدرجة تشمل الأسئلة ذات الشرح الكامل والمفتاح الطبي المراجع فقط.</p>
 ${sess.ids.some(id=>ready(all.get(id))&&!verifiedReady(all.get(id)))?'<div class="notice warn">مطابقة المفتاح خارج المجموعة الموثوقة: '+matched+' من '+provisional.length+' إجابة؛ لا تدخل في النتيجة الموثوقة.</div>':''}
 ${sess.ids.some(id=>!ready(all.get(id)))?'<p>تم استبعاد الأسئلة المعلّقة للمراجعة.</p>':''}
 <div class="row center">${act('examHub','امتحان تجريبي جديد','primary','GraduationCap')}${allIds.some(id=>sess.picks[id]!==keyOf(all.get(id)))?act('again','راجع أخطاءك','secondary','RotateCcw'):act('retake','إعادة المحاكاة','secondary','RefreshCcw')}${act('setup','جلسة مخصّصة','secondary','SlidersHorizontal')}</div></section>
 ${domainBreakdownHTML(sess)}
 <section class="panel list"><h2>مراجعة الجلسة</h2>${sess.ids.map((id,i)=>{
   const q=all.get(id),pick=sess.picks[id],ok=solved(id)&&pick===keyOf(q)
   return `<details><summary><bdi>${i+1}</bdi><span dir="auto">${html(q.text)}</span>${icon(!solved(id)?'CircleHelp':ok?'CircleCheck':'CircleX')}</summary>${sourceFigure(q)}${solved(id)?'<p>إجابتك <bdi>'+abc(pick)+'. '+html(q.opts[pick])+'</bdi></p>':''}${ready(q)?'<p>المفتاح <bdi>'+abc(keyOf(q))+'. '+html(q.opts[keyOf(q)])+'</bdi></p>'+feedback(q,solved(id)?pick:null):act('edit:'+id,'مراجعة السؤال','link')}</details>`
 }).join('')}</section></div>`
}
let mode='free'
function setup(group='',fixedTopic=''){
 mode='free'
 const mine=primary().length>0,demoOn=false
 const sourceSelect=opt('المراجعة الموثوقة فقط (موصى بها)','verified','verified')+opt('كل مفاتيح ملفاتي المتاحة (تدريب مصدر غير مؤكّد)','source','verified')
 modal('جلسة جديدة',`
 <div class="presetPromo"><div><b>هل تريد محاكاة رسمية للسعودية (SNLE) أو الإمارات (DHA / DOH)؟</b><p class="muted">توزيع موزون بالبلوبرنت الرسمي، وقت حقيقي، واستراحة SNLE المجدولة.</p></div>${act('examHub','افتح مركز الامتحانات','primary','GraduationCap')}</div>
 <div class="modes"><button class="modeBox selected" data-do="mode:free">${icon('BookOpen',23)}<b>تدريب حر</b><span>تصحيح بعد كل سؤال</span></button><button class="modeBox" data-do="mode:exam">${icon('Timer',23)}<b>اختبار بوقت</b><span>النتيجة بعد التسليم</span></button></div>
 <div class="pair"><label>المصدر<select id="sourcePick">${sourceSelect}</select></label><label>الموضوع<select id="topicPick"></select></label></div>
 <label>مجموعة الأسئلة<select id="kindPick">${[['كل الأسئلة ضمن المصدر المختار',''],['مفتاح طبي مراجع','reviewed'],['شرح كل الاختيارات الموثوق','fullreview'],['لم أحلّها','new'],['أخطائي','errors'],['المحفوظات','stars'],['محدّدة للمراجعة','flags']].map(([s,v])=>opt(s,v,group)).join('')}</select></label>
 <div class="pair"><label>عدد الأسئلة<input id="amount" type="number" min="1" value="12" inputmode="numeric"></label><label id="minutesWrap" hidden>المدة بالدقائق<input id="minutes" type="number" min="1" max="600" value="15" inputmode="numeric"></label></div>
 <label class="check"><input type="checkbox" id="mix" checked>ترتيب عشوائي للأسئلة</label>
 <div class="muted" id="availability"></div>
 ${!sess.done&&sess.ids.length?'<small>الجلسة الجديدة هتحل مكان الحالية، وهنحتفظ بأداء التدريب المسجّل.</small>':''}
 `,act('close','إلغاء')+act('start','ابدأ الآن','primary','Play'))
 if((group||fixedTopic)&&mine&&demoOn)$('sourcePick').value='all'
 syncSetup(true,fixedTopic)
}
function candidates(){
 let src=$('sourcePick').value
 return primary().filter(src==='source'?ready:verifiedReady)
}
function matching(list,kind){
 return list.filter(q=>kind==='clinical'?clinicalAudited(q):kind==='fullreview'?verifiedReady(q):kind==='reviewed'?hasVerifiedKey(q):kind==='unreviewed'?q.reviewStatus!=='verified':kind==='new'?!state(q).tries:kind==='errors'?missed(q):kind==='stars'?state(q).star:kind==='flags'?state(q).flag:kind==='held'?!ready(q):kind==='mine'?!q.demo:true)
}
function pool(){return matching(candidates().filter(q=>!$('topicPick').value||q.topic===$('topicPick').value),$('kindPick').value)}
function syncSetup(reset=false,pick=''){
 if(reset)$('topicPick').innerHTML=opt('كل الموضوعات','','')+optionsFrom([...new Set(candidates().map(q=>q.topic))],pick)
 let n=pool().length
 $('availability').textContent=n?'عدد الأسئلة المتاحة '+n+'، والحد الأقصى للجلسة 200.'+($('sourcePick').value==='source'?' تنبيه: قد تعتمد هذه الجلسة على مفاتيح غير مؤكدة؛ لن تدخل في الدرجة الموثوقة.':''):'مفيش أسئلة متاحة بالاختيارات دي.'
 $('amount').max=Math.min(200,n);$('amount').value=Math.min(20,n)
 dlg.querySelector('[data-do=start]').disabled=!n
}
function begin(){
 let list=pool(), n=+$('amount').value,m=mode==='free'?0:+$('minutes').value
 if(!Number.isInteger(n)||n<1||n>Math.min(200,list.length)||!Number.isInteger(m)||m>600||(mode==='exam'&&m<1))return formError('راجع عدد الأسئلة ومدة الاختبار.')
 if($('mix').checked)for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 newSession(list.slice(0,n),m)
}
