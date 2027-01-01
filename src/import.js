let batch=null,batchPage=0,reviewOnly=false,job=0,infer=null,batchTheme='تمريض',customInk='auto'
function add(){
 if(editingLocked())return
 job++
 const file=shared?'ملف بنك أسئلة من نبض':'ملفات PDF أو بنك أسئلة من نبض'
 modal('إضافة أسئلة',`
 <label>موضوع الأسئلة الجديدة<input id="fileTopic" maxlength="100" value="تمريض" dir="auto"></label>
 <label class="drop">${icon('FileUp',34)}<strong>${file}</strong><span>${shared?'استيراد ملف JSON':'اختار ملف أو أكتر من جهازك'}</span><input id="file" type="file" multiple accept="${shared?'':'.pdf,application/pdf,'}.json,application/json"></label>
 ${!shared?`<div class="notice"><div>${icon('Info')}</div><span>جرّب ملف PDF نصّي فيه اختيارات A وB وC وD. نكتشف لون الخط المختلف ونعرِض النتيجة قبل الحفظ. الصفحات المصوّرة والأسئلة متعددة الإجابات تحتاج مراجعة منفصلة.</span></div>`:''}
 
 <small>الملفات تُقرأ على جهازك. نحتفظ بالأسئلة واسم الملف ورقم الصفحة داخل المتصفح.</small>`)
}
function sanitize(q){
 const txt=(s,len)=>typeof s==='string'?s.trim().slice(0,len):''
 const text=txt(q?.text,15000),opts=Array.isArray(q?.opts)?q.opts.map(a=>txt(a,5000)):[]
 if(!text||opts.length<2||opts.length>6||opts.some(s=>!s))return null
 const num=n=>Number.isInteger(n)&&n>=0&&n<opts.length?n:null
 const sources=Array.isArray(q.src)?q.src.slice(0,100).map(s=>({file:txt(s?.file,255),key:num(s?.key),page:Number.isInteger(s?.page)?s.page:null})):[]
 return {text,opts,topic:txt(q.topic,100)||batchTheme,key:num(q.key),fix:num(q.fix),src:sources,conflict:!!q.conflict,note:txt(q.note,3000),hold:!!q.hold||num(q.fix??q.key)===null,why:txt(q.why,9000),whyEn:txt(q.whyEn,9000),reasonEn:txt(q.reasonEn,5000),optionWhyEn:Array.isArray(q.optionWhyEn)&&q.optionWhyEn.length===opts.length?q.optionWhyEn.map(s=>txt(s,5000)):[],priorityOrderEn:txt(q.priorityOrderEn,5000),whyOrigin:txt(q.whyOrigin,200),referenceUrl:safeReference(q.referenceUrl),referenceLabel:txt(q.referenceLabel,200),reviewStatus:txt(q.reviewStatus,40),reviewedKey:num(q.reviewedKey),optionWhy:Array.isArray(q.optionWhy)&&q.optionWhy.length===opts.length?q.optionWhy.map(s=>txt(s,5000)):[],priorityOrder:txt(q.priorityOrder,5000),englishKeywords:Array.isArray(q.englishKeywords)?q.englishKeywords.slice(0,14).map(s=>txt(s,120)).filter(Boolean):[],sourceContext:Array.isArray(q.sourceContext)?q.sourceContext.slice(0,40).filter(r=>Array.isArray(r)&&r.length===2).map(r=>[txt(r[0],80),txt(r[1],2000)]):[],sourceContextPage:Number.isInteger(q.sourceContextPage)?q.sourceContextPage:null,sourceComments:Array.isArray(q.sourceComments)?q.sourceComments.slice(0,6).map(c=>({option:Number.isInteger(c.option)?c.option:null,text:txt(c.text,9000)})).filter(c=>c.text):[],parseIssue:txt(q.parseIssue,300),concept:txt(q.concept,150),duplicateOf:txt(q.duplicateOf,100),originalKey:num(q.originalKey),keyOrigin:txt(q.keyOrigin,100),ref:Number.isInteger(q.ref)&&reading[q.ref]?q.ref:null}
}
async function loadFiles(files){
 if(!files.length)return
 batchTheme=$('fileTopic').value.trim()||'تمريض'
 let token=++job,qs=[],reports=[],materials=[]
 modal('قراءة الملفات',`<div id="loadName" dir="auto"></div><progress id="work" max="100"></progress><p class="muted" id="loadProgress"></p>`,act('close','إلغاء'))
 for(const [index,f] of files.entries()){
  if(token!==job)return
  $('loadName').textContent=f.name
  const update=(n,total)=>{if(token===job){$('work').value=100*(index+n/total)/files.length;$('loadProgress').textContent='ملف '+(index+1)+' من '+files.length+' · صفحة '+n+' من '+total}}
  try{
    if(!shared&&/\.pdf$/i.test(f.name)){
      let reader=await import('./reader.mjs');infer=reader.inferInk
      let {result,scan,issues,failed,pages,resources:notes}=await reader.readPdf(f,batchTheme,update,()=>token!==job)
      for(let q of result)qs.push(q)
      for(let note of notes||[])materials.push(note)
      let problems=[['بدون نص',scan],['تعذّرت قراءة الصفحات',failed],['أسئلة غير مكتملة بصفحات',issues]].filter(a=>a[1].length).map(([label,p])=>label+' '+p.slice(0,10).join('، ')+(p.length>10?' …':'')).join(' · ')
      reports.push(f.name+' · '+pages+' صفحة · '+result.length+' سؤال · '+(notes||[]).length+' صفحة معلومات'+(problems?' · '+problems:''))
    }else{
      let json=JSON.parse(await f.text())
      if(json.type!=='nabd-questions-1'||!Array.isArray(json.questions))throw Error('type')
      let list=json.questions.map(sanitize).filter(q=>q&&sourceQuestion(q))
      if(Array.isArray(json.resources))for(const r of json.resources)if(r&&typeof r.text==='string'&&typeof r.file==='string')materials.push({file:r.file.slice(0,255),page:Number.isInteger(r.page)?r.page:null,text:r.text.slice(0,15000),title:String(r.title||'معلومات من ملف').slice(0,150),topic:String(r.topic||'ملخصات المصدر').slice(0,100)})
      for(let q of list)qs.push(q)
      reports.push(f.name+' · '+list.length+' سؤال · تم تجاهل '+(json.questions.length-list.length))
    }
  }catch(err){
    if(token!==job)return
    reports.push(f.name+' · '+(err.name==='PasswordException'?'الملف محمي بكلمة مرور':'تعذّرت القراءة. اختار ملف PDF نصّي أو JSON صادر من نبض.'))
  }
 }
 if(token!==job)return
 batch={qs,reports,materials};batchPage=0;reviewOnly=false;customInk='auto'
 if(!qs.length&&materials.length)return modal('معلومات وملاحظات من الملف',`<p>تم استخراج نصوص تعليمية من ${materials.length} صفحة مع المصدر. لا توجد أسئلة سليمة جاهزة.</p>${fileReport()}`,act('add','رجوع')+act('commitNotes','حفظ المعلومات','primary','Save'))
 if(!qs.length)return modal('لم نعثر على أسئلة',`<p>جرّب ملفًا آخر بأسئلة مرقمة واختيارات كل منها على سطر منفصل. ممكن كمان تضيف السؤال يدويًا.</p>${fileReport()}`,act('add','ملف آخر'))
 preview()
}
function fileReport(){
 return '<details class="report" '+(batch.qs.length?'':'open')+'><summary>تقرير الملفات ('+batch.reports.length+')</summary>'+batch.reports.map(s=>'<p class="muted" dir="auto">'+html(s)+'</p>').join('')+'</details>'
}
function prepare(){
 const index=new Map(allQ().map(q=>[sig(q),q])),changes=new Map(),inks=new Set()
 let dupe=0
 for(let inQ of batch.qs){
   const s=sig(inQ)
   let q={...inQ};if(!q.src?.length)continue
   if(q.inks){
    for(const c of q.inks.flat())inks.add(c)
    const colorKey=q.risk?null:infer(q.inks,customInk)
    const symbol=Number.isInteger(q.symbolKey)?q.symbolKey:null
    const explicit=Number.isInteger(q.explicitKey)?q.explicitKey:null
    const keys=[...new Set([symbol,colorKey,explicit].filter(x=>x!==null))]
    const conflict=keys.length>1||!!q.conflict
    q.key=q.risk||conflict?null:(explicit??symbol??colorKey)
    q.hold=q.key===null;q.conflict=!!q.conflict||conflict;q.src=q.src.map(r=>({...r,key:q.key}));q.keyOrigin=explicit!=null?'مفتاح مكتوب في الملف':symbol!=null?'علامة صريحة في الاختيار':'لون الخط في المصدر'
   }
   const old=changes.get(s)||index.get(s)
   if(old){
    dupe++
    const src=[...old.src]
    for(let ref of q.src)if(!src.some(e=>e.file===ref.file&&e.page===ref.page&&e.key===ref.key))src.push(ref)
    const diff=old.key!=null&&q.key!=null&&old.key!==q.key&&!old.src.some(e=>e.key===q.key)&&old.fix!==q.key
    const conflict=old.conflict||q.conflict||diff
    if(old.demo)continue
    q={...old,src,hold:old.hold||diff||q.conflict,conflict}
    if(!Number.isInteger(old.key)&&Number.isInteger(inQ.key)&&!conflict&&!structureIssue(old)){q.key=inQ.key;q.hold=false}
    if(!old.why&&inQ.why){q.why=inQ.why;q.whyOrigin=inQ.whyOrigin;q.whyPage=inQ.whyPage}
   }
   changes.set(s,q)
 }
 batch.list=Array.from(changes.values())
 batch.newCount=batch.list.filter(q=>!q.id).length
 batch.held=batch.list.filter(q=>!ready(q))
 batch.dup=dupe;batch.colors=Array.from(inks)
}
function preview(recalc=true){
 if(recalc)prepare()
 const active=reviewOnly?batch.held:batch.list
 let pages=Math.ceil(active.length/8)
 batchPage=Math.max(0,Math.min(batchPage,pages-1))
 modal('مراجعة الأسئلة قبل الحفظ',`
 <div class="summary"><b>${batch.newCount} جديد</b><span>${batch.dup} مكرّر</span><span>${batch.held.length} معلّق</span><span>${batch.materials.length} صفحات معلومات</span></div>
 ${fileReport()}
 ${batch.colors.length?`<label>لون خط الإجابة في ملفات PDF<select id="colorPick">${opt('تلقائي · اختيار واحد مختلف','auto',customInk)}${batch.colors.map(c=>opt(colorName(c)+' '+c,c,customInk)).join('')}</select></label>`:''}
 <p class="helper">راجع النص والمفتاح مقابل الملف. اللون يبيّن الإجابة المعلّمة فقط. يُحفظ أي سؤال غامض أو متعارض للمراجعة دون احتسابه.</p>
 <label class="check"><input type="checkbox" id="reviewOnly" ${reviewOnly?'checked':''}>عرض المعلّق فقط</label>
 ${active.slice(batchPage*8,batchPage*8+8).map((q,i)=>`<div class="previewQ"><div class="spread"><span class="muted">${source(q)}</span>${badge(ready(q)?'المفتاح '+abc(keyOf(q)):q.conflict?'تعارض':'معلّق',ready(q)?'':'amber')}</div>
 <h4 dir="auto">${html(q.text)}</h4>
 ${q.opts.map((o,j)=>`<div dir="auto" class="readopt ${ready(q)&&keyOf(q)===j?'detected':''}"><bdi>${abc(j)}.</bdi> ${html(o)} ${(q.inks?.[j]||[]).map(c=>`<i title="${c}" style="background:${c}"></i>`).join('')}</div>`).join('')}
 ${!q.id?act('exclude:'+(batchPage*8+i),'استبعاد السؤال','link'):''}</div>`).join('')||'<p>لا توجد أسئلة هنا.</p>'}
 ${paginate(batchPage,pages,'batchpage')}`,
 act('add','رجوع')+act('commit','حفظ في البنك','primary','Save',batch.list.length?'':'disabled'),true)
}
function colorName(c){const a=parseInt(c.slice(1,3),16),b=parseInt(c.slice(3,5),16),d=parseInt(c.slice(5,7),16);return Math.max(a,b,d)-Math.min(a,b,d)<25?(a<50?'أسود':'رمادي'):a>b&&a>d?'مائل للأحمر':b>d?'مائل للأخضر':'مائل للأزرق'}
function saveMaterials(list){
 const changed=[]
 for(const item of list){const id='src-'+item.file+'-'+item.page+'-'+item.text.slice(0,70);if(!resources.has(id)){const r={...item,id,kind:'text',title:item.title||'معلومات مستخرجة من الملف'};resources.set(id,r);changed.push(r)}}
 if(changed.length)save({materials:changed,session:false});return changed.length
}
function commitNotes(){const n=saveMaterials(batch.materials);batch=null;close();navigate('notes');toast('تم حفظ '+n+' صفحة معلومات.')}
function commit(){
 const list=batch.list.map(q=>{const {inks,risk,...rest}=q;return {...rest,id:q.id||newId()}})
 for(let q of list)all.set(q.id,q)
 save({questions:list})
 const eligible=list.filter(ready)
 const addedNotes=saveMaterials(batch.materials)
 let msg=`اتضاف ${batch.newCount} سؤال جديد، واتدمج ${batch.dup} تكرار. عدد الأسئلة المعلّقة في الدفعة ${batch.held.length}. اتضاف ${addedNotes} صفحة معلومات.`
 close();navigate('bank');batch=null
 modal('تم تحديث البنك','<p>'+msg+'</p>',act('close','عرض البنك')+(eligible.length?act('setup','ابدأ التدريب','primary','Play'):act('held','مراجعة المعلّق','primary')))
}
function showShare(){
 if(editingLocked())return
 const hasMine=allQ().some(q=>!q.demo)
 modal('مشاركة الأسئلة',`
 <p>حمّل نسخة تفاعلية وابعتها لأصحابك. يفتحوا الملف في المتصفح ويحلّوا الأسئلة على جهازهم من غير حساب.</p>
 <label>اختار المجموعة<select id="shareSet">${opt('المراجعة الموثوقة فقط (موصى بها)','fullreview','fullreview')}${opt('الجلسة الحالية (المؤهلة فقط)','session','')}${opt('المحفوظات (المؤهلة فقط)','stars','')}${opt('كل الأسئلة الجاهزة بمفتاح صالح','all','')}</select></label>
 <div class="notice">${icon('ShieldCheck')}<span>يتم استبعاد الأسئلة المعلّقة أو المشوّهة أو ذات الصور المفقودة تلقائيًا من التصدير كاختبار صالح. لا يتضمن الملف نتائجك أو ملاحظاتك.</span></div>
 ${act('htmlshare','تنزيل نسخة تفاعلية HTML','primary full','Download')}
 <hr><h3>نسخة من بنك الأسئلة</h3><p class="helper">للاستيراد من «إضافة أسئلة» على جهاز آخر. تشمل أسئلة ملفاتك ومصادرها وتعديلات المفاتيح والنص الأصلي، دون سجل الأداء أو الملاحظات الشخصية.</p>
 ${act('jsonshare','تصدير البنك بصيغة JSON','secondary full','FileJson',hasMine?'':'disabled')}
 <hr><h3>نسخة احتياطية لتقدّمك وملاحظاتك وموضع السؤال</h3><p class="helper">تشمل سجل إجاباتك، المحفوظات، علامات المراجعة، ملاحظاتك الشخصية، وموضع سؤالك الحالي لاستعادتها من شاشة «تقدّمي».</p>
 ${act('exportProgress','تصدير التقدم والملاحظات','secondary full','Download')}`)
}
function exportProgress(){
 const customNotes={},customFixes={}
 for(const q of all.values()){
  if(q.note)customNotes[q.id]=q.note
  if(q.manualOverride&&Number.isInteger(q.fix))customFixes[q.id]={fix:q.fix,hold:!!q.hold}
 }
 const sessionSnapshot=sess&&Array.isArray(sess.ids)&&sess.ids.length?{ids:sess.ids,pos:sess.pos,currentId:sess.ids[sess.pos]||null,picks:sess.picks||{},seen:sess.seen||{},exam:!!sess.exam,done:!!sess.done}:null
 download(JSON.stringify({type:'nabd-progress-1',exportedAt:new Date().toISOString(),stats,customNotes,customFixes,sessionSnapshot},null,2),'application/json','Nabd-Progress-Backup.json')
 close();toast('تم تنزيل نسخة التقدّم والملاحظات وموضع سؤالك الحالي.')
}
async function importProgress(file){
 if(!file)return
 try{
  const data=JSON.parse(await file.text())
  if(data?.type!=='nabd-progress-1'||!data.stats||typeof data.stats!=='object')throw Error('format')
  const records=[],questions=[]
  let restoredStats=0,restoredNotes=0,restoredSession=false
  for(const [id,rec] of Object.entries(data.stats)){
   if(!rec||typeof rec!=='object')continue
   const clean={id}
   if(Number.isInteger(rec.last))clean.last=rec.last
   if(Number.isInteger(rec.tries))clean.tries=rec.tries
   if(Number.isFinite(rec.at))clean.at=rec.at
   if(typeof rec.star==='boolean')clean.star=rec.star
   if(typeof rec.flag==='boolean')clean.flag=rec.flag
   if(typeof rec.personalNote==='string'&&rec.personalNote.trim()){clean.personalNote=rec.personalNote.trim().slice(0,8000);restoredNotes++}
   stats[id]={...stats[id],...clean};records.push(stats[id]);restoredStats++
  }
  if(data.customNotes&&typeof data.customNotes==='object'){
   for(const [id,note] of Object.entries(data.customNotes)){
    const q=all.get(id);if(q&&typeof note==='string'){q.note=note.slice(0,3000);questions.push(q)}
   }
  }
  if(data.sessionSnapshot&&Array.isArray(data.sessionSnapshot.ids)){
   const validIds=data.sessionSnapshot.ids.filter(id=>all.has(id)&&ready(all.get(id)))
   if(validIds.length){
    const targetPos=data.sessionSnapshot.currentId?validIds.indexOf(data.sessionSnapshot.currentId):data.sessionSnapshot.pos
    const picks={},seen={}
    for(const id of validIds){
     if(Number.isInteger(data.sessionSnapshot.picks?.[id]))picks[id]=data.sessionSnapshot.picks[id]
     if(data.sessionSnapshot.seen?.[id])seen[id]=true
    }
    sess={ids:validIds,pos:targetPos>=0&&targetPos<validIds.length?targetPos:0,exam:false,deadline:null,picks,seen,done:!!data.sessionSnapshot.done,page:0}
    restoredSession=true
   }
  }
  await save({records,questions,session:restoredSession})
  render();toast('تم استعادة تقدّم '+restoredStats+' سؤالاً و'+restoredNotes+' ملاحظة'+(restoredSession?' والرجوع لنفس السؤال.':'.'))
 }catch{toast('ملف النسخة الاحتياطية غير صالح. اختر ملف Nabd-Progress-Backup.json.')}
}
function download(data,mime,name){
 let url=URL.createObjectURL(new Blob([data],{type:mime}))
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function exportData(kind){
 if(kind==='jsonshare'){
   download(JSON.stringify({type:'nabd-questions-1',questions:allQ().map(q=>{const {note,...rest}=q;return rest}),resources:[...resources.values()].filter(r=>r.kind==='text')}),'application/json','Nabd-Bank.json')
 }else{
   const scope=$('shareSet').value
   const base=scope==='session'?sess.ids.map(id=>all.get(id)):matching(primary(),scope)
   const list=base.filter(q=>ready(q)&&!q.figureRequired&&(scope==='fullreview'?verifiedReady(q):true))
   if(!list.length){let warn=dlg.querySelector('.notice');warn.textContent='مفيش أسئلة مؤهلة للتصدير في المجموعة دي. اختار مجموعة تانية.';return}
   const questions=list.map((q,i)=>({id:'copy'+i,topic:q.topic,text:q.text,originalText:q.originalText||'',labTable:q.labTable||null,opts:q.opts,key:q.key,originalKey:originalKeyOf(q),fix:q.fix,src:[],hold:false,why:q.why||'',whyEn:q.whyEn||'',reasonEn:q.reasonEn||'',optionWhyEn:q.optionWhyEn||[],priorityOrderEn:q.priorityOrderEn||'',takeaway:q.takeaway||'',takeawayEn:q.takeawayEn||'',clinicalReviewed:!!q.clinicalReviewed,whyOrigin:q.whyOrigin||'',referenceUrl:q.referenceUrl||'',referenceLabel:q.referenceLabel||'',reviewStatus:q.reviewStatus||'',reviewedKey:q.reviewedKey??null,optionWhy:q.optionWhy||[],priorityOrder:q.priorityOrder||'',englishKeywords:q.englishKeywords||[],sourceContext:q.sourceContext||[],sourceContextPage:q.sourceContextPage||null,concept:q.concept||'',demo:false}))
   const doc=document.createElement('html')
   doc.lang='ar';doc.dir='rtl'
   const head=document.createElement('head')
   for(let node of document.head.querySelectorAll('title,meta,link[rel=icon],style:not([id])'))if(node.tagName!=='STYLE'||node===document.querySelector('head > style:not([id])'))head.append(node.cloneNode(true))
   doc.append(head)
   const body=document.createElement('body')
   for(const id of ['logo','hero-art','header','status','app','sheet','toast','payload','main-js']){
      let n=$(id).cloneNode(['logo','hero-art','main-js'].includes(id))
      if(id==='payload')n.textContent=JSON.stringify({code:newId(),questions}).replaceAll('<','\\u003c')
      if(id==='sheet')n.removeAttribute('open')
      if(id==='toast')n.className=''
      body.append(n)
   }
   doc.append(body)
   const license=Array.from(document.body.childNodes).filter(n=>n.nodeType===8&&n.textContent.includes('Lucide')).map(n=>'<!--'+n.textContent+'-->').join('')
   download('<!DOCTYPE html>'+doc.outerHTML+license,'text/html;charset=utf-8','Nabd-Study.html')
 }
 close();toast('تم تجهيز النسخة للتنزيل.')
}
