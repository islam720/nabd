let filter='fullreview',query='',topic='',concept='',caseIds=null,caseLabel='',pageNo=0
function bank(){
 const stars=view==='stars',held=primary().filter(q=>!ready(q)).length
 const current=stars?primary().filter(q=>state(q).star):primary()
 const cClinical=primary().filter(clinicalAudited).length,cFull=primary().filter(verifiedReady).length,cSource=primary().filter(ready).length
 return `<section class="panel list">
 <div class="spread wrap"><div><h1>${stars?'المحفوظات':'بنك الأسئلة'}</h1><p class="muted">${current.length} سؤال${held&&!stars?' · معلّق للمراجعة '+held:''}</p></div>
 <div class="row">${stars?act('setup:stars','تدرّب على المحفوظات','primary','BookOpen',current.some(verifiedReady)?'':'disabled'):act('add','إضافة أسئلة','primary','Plus')}</div></div>
 ${held&&!stars?`<div class="notice warn">الأسئلة المعلّقة (${held}) مستبعدة تمامًا من الدرجات وتصدير الاختبارات الصالحة. ${act('held','مراجعة الأسئلة المعلّقة','link')}</div>`:''}
 ${!stars?`<div class="tierStrip" role="region" aria-label="مستويات التحقق"><div><b>${cClinical}</b><span>مراجعة سريرية مستقلة</span></div><div><b>${cFull}</b><span>مكتمل شرح الاختيارات + مرجع</span></div><div><b>${cSource}</b><span>قابل للحل بمفتاح مصدر</span></div><div><b>${held}</b><span>معلّق / يحتاج تدقيق</span></div></div>`:''}
 ${!stars&&extractionReview.length?act('extractReview','مراجعة '+extractionReview.length+' حالة استخراج إضافية','secondary','FileText'):''}
 <div class="filters"><div class="search">${icon('Search')}<input type="search" dir="auto" placeholder="ابحث في الأسئلة والاختيارات" id="search" aria-label="بحث" value="${html(query)}"></div>
 <select id="scope" aria-label="مجموعة الأسئلة">${[['شرح كل الاختيارات الموثوق','fullreview'],['مراجعة سريرية مستقلة فقط','clinical'],['كل أسئلة الملفات (تشمل مفاتيح غير مؤكدة)',''],['أسئلتي','mine'],['بانتظار التصحيح','held'],['شرح مدعوم بالمراجع','reviewed'],['شرح لم يُراجع','unreviewed'],['أخطائي','errors'],['محدّدة للمراجعة','flags'],['لم أحلّها','new']].map(([t,v])=>opt(t,v,filter)).join('')}</select>
 <select id="byTopic" aria-label="الموضوع">${opt('كل الموضوعات','','')+optionsFrom([...new Set(current.map(q=>q.topic))],topic)}</select></div>
 ${concept?'<div class="notice">فكرة محددة: '+html(concept)+'</div>':''}${caseLabel?'<div class="notice">حالة أو إجراء: '+html(caseLabel)+' '+act('view:bank','إظهار البنك كاملًا','link')+'</div>':''}<div id="rows"></div></section>`
}
function paginate(page,pages,prefix){
 return pages<=1?'':`<div class="spread pages">${act(prefix+':'+(page-1),'السابق','secondary','',page?'':'disabled')} <bdi>${page+1} / ${pages}</bdi> ${act(prefix+':'+(page+1),'التالي','secondary','',page+1<pages?'':'disabled')}</div>`
}
function rows(){
 let list=matching(primary(),filter).filter(q=>(!caseIds||caseIds.has(q.id))&&(!concept||q.concept===concept)&&(view!=='stars'||state(q).star)&&(!topic||q.topic===topic)&&(!query||[q.text,q.originalText||'',...q.opts,...q.src.map(s=>s.file)].join(' ').toLowerCase().includes(query.toLowerCase().trim())))
 if(!list.length)return $('rows').innerHTML=empty('Bookmark',view==='stars'&&!query&&!filter&&!topic?'لا توجد أسئلة محفوظة بعد':'لا توجد نتائج',view==='stars'?'اضغط على علامة الحفظ بجوار السؤال للرجوع إليه لاحقًا.':'جرّب تغيير البحث أو اختيار مجموعة أخرى.')
 const pages=Math.ceil(list.length/20)
 pageNo=Math.min(pageNo,pages-1)
 
 $('rows').innerHTML=`<div class="muted">${list.length} نتيجة</div>`+list.slice(pageNo*20,(pageNo+1)*20).map(q=>`<article class="entry">
 <div class="spread"><div class="row">${badge(q.topic)}${reviewLabel(q)}${!ready(q)?badge('معلّق','amber'):q.fix!=null?badge('مفتاح مُعدّل','blue'):missed(q)?badge('إجابة خاطئة','rose'):state(q).last!=null?badge('إجابة صحيحة'):''}</div><div class="group">${ib('Flag','flag:'+q.id,'تحديد للمراجعة',state(q).flag)}${ib(state(q).star?'BookmarkCheck':'Bookmark','star:'+q.id,'حفظ السؤال',state(q).star)}</div></div>
 <h3 dir="auto">${html(q.text)}</h3>${labTableHTML(q,true)}<p class="muted">${source(q)} ${q.sourceFigure?'· صورة أصلية مرفقة':q.figureRequired?'· صورة غائبة أو غير صالحة':''}</p>
 <div class="row entryActions">${ready(q)?act('practice:'+q.id,verifiedReady(q)?'حل السؤال':'تدريب مصدر (غير مؤكد)','secondary','BookOpen'):''}${act('personal:'+q.id,state(q).personalNote?'ملاحظتي':'أضف ملاحظة','link','PencilLine')}${act('edit:'+q.id,'مراجعة المفتاح','link','SquarePen')}${!q.demo?`<details class="cardMore"><summary title="خيارات إضافية" aria-label="خيارات إضافية">⋯</summary><div class="cardMoreMenu">${act('delete:'+q.id,'حذف السؤال','danger','Trash2')}</div></details>`:''}</div>
 </article>`).join('')+paginate(pageNo,pages,'page')
}
function editingLocked(){
 if(sess.exam&&!sess.done){toast('أنهِ الاختبار أولًا لمراجعة مفاتيح الإجابة أو تغيير الأسئلة.');return true}
 return false
}
function formError(text){
 const el=dlg.querySelector('.dialogFoot')
 if(!el)return toast(text)
 let box=dlg.querySelector('.error')
 if(!box){box=document.createElement('span');box.className='error';el.prepend(box)}
 box.textContent=text
}
function editQuestion(id){
 if(editingLocked())return
 let q=all.get(id)
 if(!q)return
 modal('مراجعة مفتاح الإجابة',`<div class="muted">${source(q)}</div>
 <h3 dir="auto">${html(q.text)}</h3>
 ${labTableHTML(q)}${sourceContext(q)}${sourceFigure(q)}
 ${structureIssue(q)?'<div class="notice warn">'+html(structureIssue(q))+'</div>':''}
 ${keyComparison(q)}
 <div data-explanation-id="${html(id)}">${questionExplanation(q,true)}</div>
 <p class="helper">اختر الإجابة بعد المراجعة، أو علّق السؤال لو محتاج تتأكد.</p>
 ${q.conflict?'<p class="notice warn">المصادر اختلفت في الإجابة. راجعها قبل اعتماد أي اختيار.</p>':''}
 ${q.sourceEvidence?.length?`<details><summary>نتيجة إعادة قراءة ملفات PDF الأصلية</summary>${q.sourceEvidence.map(s=>`<p class="muted" dir="auto">${html(s.file)} · ص ${s.page} · ${abc(s.key)} · ${html(s.method)}</p>`).join('')}</details>`:''}
 ${q.src?.length?`<details><summary>مصادر الإجابات</summary>${q.src.map(s=>`<p class="muted">${fileLink(s.file)?'<a href="'+html(fileLink(s.file))+'" target="_blank" rel="noopener noreferrer" dir="auto">'+html(s.file)+'</a>':'<bdi>'+html(s.file)+'</bdi>'} · ص ${html(s.page)||'—'} · <bdi>${abc(s.key)}</bdi></p>`).join('')}</details>`:''}
 <div class="radios">${q.opts.map((s,i)=>`<label dir="auto"><input type="radio" name="key" value="${i}" ${keyOf(q)===i?'checked':''}><bdi>${abc(i)}.</bdi> <span dir="auto">${html(s)}</span></label>`).join('')}</div>
 <label>سبب التصحيح أو المرجع (اختياري)<textarea id="note" maxlength="3000" dir="auto">${html(q.note)}</textarea></label>
 ${q.fix!=null||q.hold?act('revert:'+id,'استرجاع المفتاح الأصلي','link','RotateCcw'):''}
 <small>يظل المفتاح الأصلي محفوظًا دون تغيير صامت. اعتماد مفتاح يدوي مختلف قرار محلي للتدريب، لا تحقق طبي مستقل؛ لا يدخل في المجموعة الموثوقة. تعود الإجابات المجهولة أو المتعارضة إلى المراجعة عند الاسترجاع.</small>`,
 act('hold:'+id,'تعليق السؤال','secondary','Flag')+act('correct:'+id,'اعتماد الإجابة','primary','Check'))
}
function updateKey(a,id){
 const q=all.get(id)
 if(a==='correct'){
  if(structureIssue(q)||q.duplicateOf)return formError('راجع نص السؤال الأصلي أولًا؛ لا نعتمد سؤالًا ملتبسًا.')
  const r=dlg.querySelector('input[name=key]:checked')
  if(!r)return formError('اختر إجابة لاعتمادها.')
  const chosen=+r.value;q.fix=chosen===q.key&&!q.conflict&&!(q.reviewStatus==='verified'&&q.reviewedKey!==chosen)?null:chosen;q.manualOverride=q.reviewStatus!=='verified'||chosen!==q.reviewedKey;q.hold=!figureReady(q)
 }
 if(a==='hold')q.hold=true
 if(a==='revert'){q.fix=null;q.manualOverride=false;q.hold=q.key==null||!!q.conflict||q.reviewStatus==='needs_review'||!figureReady(q)}
 q.note=a==='revert'?'':$('note').value.trim()
 save({questions:[q]});close();render();toast(q.hold?'تم تعليق السؤال واستبعاده من الدرجات.':'تم تحديث المفتاح المحلي مع الاحتفاظ بالأصل؛ التعديل ليس تحققًا طبيًا مستقلًا.')
}
function progressView(){
 const qs=primary().filter(verifiedReady),attempts=qs.filter(q=>state(q).last!=null),correct=attempts.filter(q=>!missed(q)),wrong=attempts.length-correct.length
 const ratio=attempts.length?Math.round(100*correct.length/attempts.length)+'%':'—'
 const data=new Map()
 for(let q of qs){if(!data.has(q.topic))data.set(q.topic,[0,0,0]);let it=data.get(q.topic);it[0]++;if(state(q).last!=null){it[1]++;if(!missed(q))it[2]++}}
 return `<section class="panel list"><div class="spread wrap"><h1>تقدّمي</h1>${act('setup:errors','تدرّب على أخطائك','secondary','RotateCcw',wrong?'':'disabled')}</div>
 <p class="muted">الحساب للأسئلة الموثوقة ذات الشرح الكامل حسب آخر إجابة ومفتاحها الطبي الحالي. المحاولات الأخرى محفوظة ولا تدخل في النسبة: ${primary().filter(q=>!verifiedReady(q)&&state(q).last!=null).length}.</p>
 <div class="metrics">${[['أسئلة حلّيتها',attempts.length],['إجابات صحيحة',correct.length],['أخطاء للمراجعة',wrong],['نسبة الصح',ratio]].map(([n,v])=>`<div><span>${n}</span><bdi>${v}</bdi></div>`).join('')}</div>
 <h2>الأداء حسب الموضوع</h2>
 ${[...data].map(([name,[total,count,ok]])=>`<div class="topic"><div class="spread"><b>${html(name)}</b>${act('topic:'+encodeURIComponent(name),'تدرّب','link','BookOpen')}</div><div class="progress"><div style="width:${100*count/total}%"></div></div><div class="spread muted"><span>أجبت عن ${count} من ${total}</span><span>${ok} صحيحة</span></div></div>`).join('')}
 <div class="notice">${icon('Info')} <span>تقدّمك وملاحظاتك محفوظة في هذا المتصفح. احتفظ بنسخة احتياطية كاملة لاستعادتها على أي جهاز آخر أو بعد مسح البيانات.</span></div>
 <div class="backupRow">${act('exportProgress','تصدير التقدم والملاحظات (JSON)','secondary','Download')}<label class="secondary fileBtn">${icon('Upload')}<span>استيراد نسخة التقدم</span><input id="progressFile" type="file" accept=".json,application/json" hidden></label></div></section>`
}
