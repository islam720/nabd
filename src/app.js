const tabs=[['quiz','التدريب','BookOpen'],['bank','البنك','Layers'],['stars','المحفوظات','Bookmark'],['stats','تقدّمي','ChartNoAxesColumn'],['insights','الموضوعات','Lightbulb'],['cases','الحالات','HeartPulse'],['notes','الملخصات','LibraryBig'],['personalnotes','ملاحظاتي','PencilLine']]
const mobilePrimary=new Set(['quiz','bank','stars','stats'])
const NABD_THEME_KEY='nabd-theme'
let moreNavOpen=false
function applyNabdTheme(t){
 const dark=t==='dark'
 document.documentElement.dataset.theme=dark?'dark':'light'
 const m=document.querySelector('meta[name="theme-color"]')
 if(m)m.content=dark?'#0B1220':'#0F2942'
 try{localStorage.setItem(NABD_THEME_KEY,dark?'dark':'light')}catch{}
}
try{applyNabdTheme(localStorage.getItem(NABD_THEME_KEY)==='dark'?'dark':'light')}catch{}
function render(){
 const dark=document.documentElement.dataset.theme==='dark'
 const secondaryActive=!mobilePrimary.has(view)
 const secondaryTabs=tabs.filter(([id])=>!mobilePrimary.has(id))
 const themeLbl=dark?'الوضع النهاري':'وضع المناوبة الليلي'
 $('header').innerHTML=`<div class="container topbar">
 <button class="logo" data-do="view:quiz">${$('logo').innerHTML}<span>نَبض</span></button>
 <nav>${tabs.map(([id,title,ic])=>act('view:'+id,title,(view===id?'tab active':'tab')+(mobilePrimary.has(id)?'':' tabExtra'),ic,view===id?'aria-current="page"':'')).join('')}${act('moreNav','المزيد','tab tabMore'+(secondaryActive||moreNavOpen?' active':''),'LayoutGrid','aria-expanded="'+moreNavOpen+'"')}</nav>
 <div class="tools">${act('toggleTheme',icon(dark?'Sun':'Moon',20),'ib themeToggleBtn'+(dark?' on':''),'','id="themeToggle" aria-pressed="'+dark+'" title="'+themeLbl+'" aria-label="'+themeLbl+'"')}${ib('Share2','share','مشاركة الأسئلة')}${act('add','إضافة أسئلة','primary','Plus')}</div>
 </div>`
 if($('moreHost'))$('moreHost').innerHTML=moreNavOpen?`<div class="moreMenuBackdrop" data-do="closeMore"></div><div class="moreMenu" role="menu" aria-label="أقسام إضافية">${secondaryTabs.map(([id,title,ic])=>act('view:'+id,title,'moreItem'+(view===id?' active':''),ic,view===id?'aria-current="page"':'')).join('')}${act('toggleTheme',dark?'تفعيل الوضع النهاري':'تفعيل الوضع الليلي','moreItem moreThemeItem',dark?'Sun':'Moon','aria-pressed="'+dark+'"')}</div>`:''
 app.className='container'
 app.innerHTML=view==='quiz'?quiz():view==='stats'?progressView():view==='insights'?insightsView():view==='cases'?conditionView():view==='notes'?notesView():view==='personalnotes'?personalNotesView():bank()
 if($('rows'))rows()
 if($('noteRows'))renderNotes()
 if($('caseRows'))renderConditionRows()
 if(sess.exam&&!sess.done&&view!=='quiz')app.insertAdjacentHTML('afterbegin',act('view:quiz',(sess.onBreak?'استراحة SNLE ':'العودة للاختبار ')+'<bdi class="timer">'+(sess.onBreak?breakRemaining():remaining())+'</bdi>','examBack','Timer'))
 clearInterval(tickId)
 if(sess.exam&&!sess.done){
   tickId=setInterval(()=>{
    if(sess.onBreak){
     if(Date.now()>=sess.breakDeadline){clearInterval(tickId);startNextBlock()}
     else document.querySelectorAll('.timer').forEach(n=>n.textContent=breakRemaining())
    }else if(Date.now()>=sess.deadline){
     clearInterval(tickId)
     const {block,blocks}=blockBounds()
     if(blocks>1&&block<blocks-1)enterBreak(true)
     else finish(true)
    }else document.querySelectorAll('.timer').forEach(n=>n.textContent=remaining())
   },500)
 }
}
function navigate(where){
 moreNavOpen=false;close();query='';topic='';concept='';caseIds=null;caseLabel='';pageNo=0;filter=where==='bank'?'fullreview':'';view=where;render();window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 if(e.target.closest('.moreMenuBackdrop')){moreNavOpen=false;return render()}
 const btn=e.target.closest('button[data-do]')
 if(!btn||btn.disabled)return
 if(sess.exam&&!sess.done&&!sess.onBreak&&Date.now()>=sess.deadline){
  const {block,blocks}=blockBounds()
  return blocks>1&&block<blocks-1?enterBreak(true):finish(true)
 }
 const [a,v]=btn.dataset.do.split(':')
 switch(a){
  case 'examHub':return examHubModal()
  case 'preset':return startPresetExam(v)
  case 'enterBreak':return enterBreak(false)
  case 'startBlock2':return startNextBlock()
  case 'weakDomain':return practiceWeakDomain(v)
  case 'toggleTheme':applyNabdTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');return render()
  case 'moreNav':moreNavOpen=!moreNavOpen;return render()
  case 'closeMore':moreNavOpen=false;return render()
  case 'lang':return setExplanationLanguage(v)
  case 'terms':return setExplanationLanguage('toggle')
  case 'view':if(v==='insights')topicFocus='';if(v==='cases'){conditionFocus='';conditionQuery='';conditionKind=''};if(v==='notes'){notesQuery='';notesPage=0};return navigate(v)
  case 'insight':topicFocus=decodeURIComponent(v);return navigate('insights')
  case 'backInsights':topicFocus='';return navigate('insights')
  case 'case':conditionFocus=decodeURIComponent(v);return navigate('cases')
  case 'casesBack':conditionFocus='';return navigate('cases')
  case 'caseSession':return caseSession(decodeURIComponent(v))
  case 'caseBank':{const g=conditionsData.find(x=>x.id===decodeURIComponent(v));navigate('bank');caseIds=new Set(conditionQuestionIds(g));caseLabel=g.label;render();return}
  case 'patternBank':{const [id,i]=v.split('|');const g=conditionsData.find(x=>x.id===decodeURIComponent(id));const pat=g.patterns[+i];navigate('bank');caseIds=new Set(pat.questionIds||[]);caseLabel=g.label+' / '+pat.name;render();return}
  case 'material':return openMaterial(decodeURIComponent(v))
  case 'notespage':notesPage=+v;renderNotes();return window.scrollTo(0,0)
  case 'personal':return personalNote(v)
  case 'savePersonal':return savePersonal(v)
  case 'conceptBank':{const [t,c]=v.split('|').map(decodeURIComponent);navigate('bank');topic=t;concept=c;render();return}
  case 'commitNotes':return commitNotes()
  case 'extractReview':extractionPage=0;return showExtractionReview()
  case 'extractPage':extractionPage=+v;return showExtractionReview()
  case 'close':job++;batch=null;return close()
  case 'mode':mode=v;$('minutesWrap').hidden=mode==='free';dlg.querySelectorAll('.modeBox').forEach(b=>b.classList.toggle('selected',b.dataset.do==='mode:'+mode));return
  case 'flag':case 'star':return toggleSide(v,a)
  case 'edit':return editQuestion(v)
  case 'hold':case 'correct':case 'revert':return updateKey(a,v)
  case 'delete':if(!editingLocked())modal('حذف السؤال؟','<p>هيتم حذف السؤال من البنك ومن الجلسة الحالية ومَسح تقدّمه على جهازك.</p>',act('close','إلغاء')+act('remove:'+v,'حذف','danger','Trash2'));return
  case 'remove':if(!all.get(v)?.demo){
    all.delete(v);delete stats[v];delete sess.picks[v];delete sess.seen[v];sess.ids=sess.ids.filter(id=>id!==v);sess.pos=Math.max(0,Math.min(sess.pos,sess.ids.length-1));deletedIds.add(v);save({remove:[v],meta:true});close();render()
  }return
  case 'practice':if(!editingLocked())newSession([all.get(v)]);return
  case 'topic':return setup('',decodeURIComponent(v))
  case 'share':return showShare()
  case 'htmlshare':case 'jsonshare':return exportData(a)
  case 'exportProgress':return exportProgress()
  case 'page':pageNo=+v;rows();window.scrollTo(0,0);return
  case 'held':navigate('bank');filter='held';render();return
  case 'setup':return setup(v||'')
  case 'add':return add()
  case 'batchpage':batchPage=+v;return preview(false)
  case 'exclude':{
    const t=(reviewOnly?batch.held:batch.list)[+v]
    batch.qs=batch.qs.filter(q=>sig(q)!==sig(t));return preview()
  }
  case 'commit':return commit()
  default:return handleQuiz(a,v)
 }
})
dlg.addEventListener('cancel',()=>{job++;batch=null})
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;pageNo=0;rows()}if(e.target.id==='notesSearch'){notesQuery=e.target.value;notesPage=0;renderNotes()}if(e.target.id==='caseSearch'){conditionQuery=e.target.value;renderConditionRows()}})
document.addEventListener('change',e=>{
 const el=e.target
 switch(el.id){
   case 'sourcePick':return syncSetup(true)
   case 'topicPick':case 'kindPick':return syncSetup()
   case 'scope':filter=el.value;pageNo=0;return rows()
   case 'byTopic':topic=el.value;concept='';pageNo=0;return rows()
   case 'caseKind':conditionKind=el.value;return renderConditionRows()
   case 'file':return loadFiles([...el.files])
   case 'progressFile':return importProgress(el.files?.[0])
   case 'colorPick':customInk=el.value;batchPage=0;return preview()
   case 'reviewOnly':reviewOnly=el.checked;batchPage=0;return preview(false)
 }
})
document.addEventListener('keydown',e=>{
 if(dlg.open||view!=='quiz'||sess.done||e.ctrlKey||e.metaKey||e.altKey)return
 if(/^[a-f1-6]$/i.test(e.key)){let idx=e.key>='1'&&e.key<='6'?+e.key-1:e.key.toUpperCase().charCodeAt(0)-65;app.querySelectorAll('.option')[idx]?.click()}
})
boot().catch(e=>{console.error(e);app.innerHTML='<p>تعذّر فتح الجلسة المحفوظة. جرّب إعادة تحميل الصفحة.</p>'})
