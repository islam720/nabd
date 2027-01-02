const $=id=>document.getElementById(id)
const app=$('app'), dlg=$('sheet')
const shareData=JSON.parse($('payload').textContent)
const shared=Boolean(shareData)
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(n,w=20)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[n]}</svg>`
const act=(command,label,style='secondary',ic='',attrs='')=>`<button type="button" class="${style}" data-do="${command}" ${attrs}>${ic?icon(ic,19):''}${label}</button>`
const ib=(name,cmd,title,on=false)=>act(cmd,icon(name,21),'ib'+(on?' on':''),'',`title="${html(title)}" aria-label="${html(title)}"`)
const opt=(name,v,selected)=>`<option value="${html(v)}" ${String(v)===String(selected)?'selected':''}>${html(name)}</option>`
const abc=i=>Number.isInteger(i)?String.fromCharCode(65+i):'—'
const optionsFrom=(list,sel)=>list.map(a=>opt(a,a,sel)).join('')
const newId=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2)
const sig=q=>JSON.stringify([q.text,...q.opts].map(s=>s.normalize('NFKC').trim().replace(/\s+/g,' ')))
const originalKeyOf=q=>Object.prototype.hasOwnProperty.call(q,'originalKey')?q.originalKey:q.key
const keyOf=q=>q.fix??(q.reviewStatus==='verified'&&Number.isInteger(q.reviewedKey)?q.reviewedKey:q.key)
const isArabic=s=>/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/.test(s)
const sourceQuestion=q=>!!q&&!q.demo&&(!!q.src?.some(s=>s.file)||(shared&&q.id?.startsWith('copy')))
const structureIssue=q=>q?.parseIssue||((isArabic((q?.text||'')+' '+(q?.opts||[]).join(' ')))?'نص غير إنجليزي أو تعليق داخل السؤال؛ يحتاج مراجعة المصدر':'')
const validFigure=q=>!!q?.sourceFigure&&typeof q.sourceFigure.path==='string'&&/^figures\/[0-9a-f-]{36}\.png$/.test(q.sourceFigure.path)&&q.sourceFigure.path==='figures/'+q.id+'.png'
const figureReady=q=>!q?.figureBlocked&&(!q?.figureRequired||validFigure(q))
const ready=q=>sourceQuestion(q)&&figureReady(q)&&!q.duplicateOf&&!structureIssue(q)&&!q.hold&&Number.isInteger(keyOf(q))&&keyOf(q)>=0&&keyOf(q)<q.opts.length
const hasVerifiedKey=q=>ready(q)&&q.reviewStatus==='verified'&&Number.isInteger(q.reviewedKey)&&keyOf(q)===q.reviewedKey&&!q.manualOverride
const verifiedReady=q=>hasVerifiedKey(q)&&Array.isArray(q.optionWhy)&&q.optionWhy.length===q.opts.length&&q.optionWhy.every(x=>typeof x==='string'&&x.trim())
const clinicalAudited=q=>verifiedReady(q)&&(q.clinicalReviewed===true||String(q.whyOrigin||'').includes('مراجعة سريرية مستقلة'))
let noticeTimer
function toast(s){clearTimeout(noticeTimer);$('toast').textContent=s;$('toast').classList.add('visible');noticeTimer=setTimeout(()=>$('toast').classList.remove('visible'),3800)}
function modal(title,body,footer='',wide=false,keep=false){
  let scroll=keep?dlg.querySelector('.dialogBody')?.scrollTop:0
  dlg.className=wide?'wide':''
  dlg.innerHTML=`<div class="dialogTop"><h2 id="dt">${html(title)}</h2>${ib('X','close','إغلاق')}</div><div class="dialogBody">${body}</div>${footer?'<div class="dialogFoot">'+footer+'</div>':''}`
  if(!dlg.open)dlg.showModal()
  dlg.querySelector('.dialogBody').scrollTop=scroll||0
}
function close(){dlg.close();dlg.innerHTML=''}
function empty(iconName,title,sub='',button=''){
  return `<div class="empty"><span>${icon(iconName,34)}</span><h3>${title}</h3><p>${sub}</p>${button}</div>`
}
let extractionReview=[],conditionsData=[];
let db,all=new Map(),resources=new Map(),stats={},sess=null,view='quiz',tickId,transient=false,bankMeta={},topicsData=[],deletedIds=new Set()
const allQ=()=>Array.from(all.values()).filter(sourceQuestion)
const primary=()=>allQ().filter(q=>!q.duplicateOf)
const sourceLinks=[] // Public site: original Drive file addresses remain private; retain source filenames/page numbers.
function fileLink(file){return sourceLinks.find(([tag])=>String(file).includes(tag))?.[1]||''}
const state=q=>stats[q.id]||{}
const missed=q=>ready(q)&&state(q).last!=null&&state(q).last!==keyOf(q)
const answered=s=>Object.keys(s.seen).filter(id=>s.seen[id]&&ready(all.get(id)))
function volatile(){
 transient=true
 $('status').innerHTML='التخزين المحلي غير متاح. احفظ نسخة من الأسئلة قبل مغادرة الصفحة.'
}
async function boot(){
 let init=null,items=[],history=[],materials=[],meta=null,aux=null
 try{
  db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(shared?'nabd-copy-'+shareData.code:'nabd-study-v1',2)
    req.onupgradeneeded=()=>{for(let n of ['bank','score','session','resources'])if(!req.result.objectStoreNames.contains(n))req.result.createObjectStore(n)}
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
  })
  const tx=db.transaction(['bank','score','session','resources'])
  const read=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})
  ;[items,history,init,materials,meta,aux]=await Promise.all([read(tx.objectStore('bank').getAll()),read(tx.objectStore('score').getAll()),read(tx.objectStore('session').get('current')),read(tx.objectStore('resources').getAll()),read(tx.objectStore('session').get('bankMeta')),read(tx.objectStore('session').get('bankAux'))])
 }catch{volatile()}
 for(let q of shared?shareData.questions:[])if(sourceQuestion(q))all.set(q.id,q)
 for(let q of items)if(sourceQuestion(q))all.set(q.id,q)
 for(let item of history)stats[item.id]=item
 for(let material of materials)resources.set(material.id,material)
 bankMeta=meta||{};deletedIds=new Set(bankMeta.deleted||[])
 if(aux){topicsData=aux.topics||[];extractionReview=aux.extractionReview||[];conditionsData=aux.conditions||[]}
 if(!shared){
   try{
     let needBank=!items.length||!aux
     try{
       const mr=await fetch('./bank-manifest.json',{cache:'no-store'})
       if(mr.ok){
         const manifest=await mr.json()
         if(manifest?.version&&manifest.version!==bankMeta.version)needBank=true
       }else needBank=true
     }catch{needBank=true}
     if(needBank){
       const response=await fetch('./bank-data.json',{cache:'no-store'})
       if(response.ok){
         const base=await response.json()
         if(base.type==='nabd-questions-1'&&Array.isArray(base.questions)){
           bankMeta.report=base.report||{}
           topicsData=base.topics||[];extractionReview=base.extractionReview||[];conditionsData=base.conditions||[]
           let noteList=[]
           try{const nr=await fetch('./source-notes.json',{cache:'no-store'});if(nr.ok){noteList=await nr.json();for(const r of noteList)resources.set(r.id,r)}}catch{}
           const changed=[]
           for(const q of base.questions){
             if(!sourceQuestion(q)||deletedIds.has(q.id))continue
             let old=all.get(q.id)
             let next={...old,...q}
             if(old?.note!==undefined)next.note=old.note
             if(old?.manualOverride){next.manualOverride=true;next.fix=old.fix;next.hold=!!old.hold}
             if(old&&Number.isInteger(old.fix)&&old.fix!==q.fix){next.fix=old.fix;if(!q.parseIssue&&!q.duplicateOf)next.hold=!!old.hold}
             if(old?.note&&old.hold)next.hold=true
             if(structureIssue(next)||next.duplicateOf||!figureReady(next))next.hold=true
             all.set(q.id,next);changed.push(next)
           }
           bankMeta.version=base.version;bankMeta.deleted=[...deletedIds]
           await save({questions:changed,materials:noteList,session:false,meta:true,aux:{topics:topicsData,extractionReview,conditions:conditionsData}})
         }
       }
     }else if(!resources.size){
       try{const nr=await fetch('./source-notes.json');if(nr.ok){const nl=await nr.json();for(const r of nl)resources.set(r.id,r);await save({materials:nl,session:false})}}catch{}
     }
   }catch(e){console.warn('Unable to refresh supplied bank',e)}
 }
 if(init&&init.ids.length){
   const ids=init.ids.filter(id=>ready(all.get(id)))
   if(ids.length)sess={...init,ids,pos:Math.min(init.pos||0,ids.length-1)}
 }
 if(!sess)sess=buildSession(primary().filter(verifiedReady).slice(0,50))

 render()
}
function save({questions=[],records=[],remove=[],materials=[],session=true,meta=false,aux=null}={}){
 if(!db||transient)return Promise.resolve(false)
 return new Promise(resolve=>{
  try{
   let tx=db.transaction(['bank','score','session','resources'],'readwrite')
   tx.oncomplete=()=>resolve(true)
   tx.onabort=()=>{volatile();resolve(false)}
   for(const q of questions)tx.objectStore('bank').put(q,q.id)
   for(const r of records)tx.objectStore('score').put(r,r.id)
   for(const r of materials)tx.objectStore('resources').put(r,r.id)
   if(meta)tx.objectStore('session').put({...bankMeta,deleted:[...deletedIds]},'bankMeta')
   if(aux)tx.objectStore('session').put(aux,'bankAux')
   for(const id of remove){tx.objectStore('bank').delete(id);tx.objectStore('score').delete(id)}
   if(session)tx.objectStore('session').put(sess,'current')
  }catch{volatile();resolve(false)}
 })
}
function modify(q,changes){let r=stats[q.id]={...state(q),id:q.id,...changes};save({records:[r],session:false})}
function record(q,i){let r=state(q);stats[q.id]={...r,id:q.id,last:i,tries:(r.tries||0)+1,at:Date.now()};return stats[q.id]}
function buildSession(list,minutes=0,examMeta=null){
 return {ids:list.map(q=>q.id),pos:0,exam:minutes>0,examMeta,block:0,onBreak:false,breakDeadline:null,deadline:minutes>0?Date.now()+minutes*60000:null,picks:{},seen:{},done:false,page:0}
}
function newSession(list,minutes=0,examMeta=null){
 if(!list.length)return toast('لا توجد أسئلة جاهزة في هذه المجموعة.')
 sess=buildSession(list,minutes,examMeta);save();view='quiz';close();render();window.scrollTo(0,0)
}
function toggleSide(id,what){
 const q=all.get(id)
 if(!q)return
 const flag=what==='flag'
 modify(q,{[what]:!state(q)[what]})
 toast(state(q)[what]?(flag?'أُضيف السؤال إلى قائمة المراجعة':'أُضيف السؤال إلى المحفوظات'):(flag?'أُزيلت علامة المراجعة':'أُزيل السؤال من المحفوظات'))
 render()
}
function badge(label,style=''){return `<span class="badge ${style}">${html(label)}</span>`}
function source(q){
 if(q.demo)return 'سؤال تجريبي من نبض'
 if(shared&&q.id.startsWith('copy'))return 'نسخة مشاركة'
 return q.src?.length?q.src.map(s=>`<bdi>${html(s.file)}</bdi>${s.page?' · ص '+html(s.page):''}`).join('، '):'إضافة يدوية'
}
