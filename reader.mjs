// Map the fill color of each drawn glyph to the corresponding PDF.js text item.
// Color is accepted only when the glyph sequence can be aligned.
function clean(str){return str.normalize('NFKC').replace(/[\s\u200b-\u200f\u202a-\u202e\u00ad]/g,'')}
function paints(ops,O){
  let color='#000000', stack=[], stream=[], colors=[]
  for(let n=0;n<ops.fnArray.length;n++){
    const op=ops.fnArray[n], args=ops.argsArray[n]
    if(op===O.save||op===O.paintFormXObjectBegin)stack.push(color)
    else if(op===O.restore||op===O.paintFormXObjectEnd)color=stack.pop()||'#000000'
    else if(op===O.setFillRGBColor)color=/^#[a-f\d]{6}$/i.test(args[0])?args[0].toLowerCase():null
    else if(op===O.setFillColorN)color=null
    else if(op===O.showText||op===O.showSpacedText){
      for(const glyph of args[0])if(glyph&&glyph.unicode){
        let s=clean(glyph.unicode)
        stream.push(s)
        for(let i=0;i<s.length;i++)colors.push(color)
      }
    }
  }
  let all=stream.join(''), cursor=0
  return text=>{
    let value=clean(text)
    if(!value)return []
    const start=all.slice(cursor,cursor+value.length+100).indexOf(value)
    if(start<0)return Array(value.length).fill(null)
    cursor+=start+value.length
    return colors.slice(cursor-value.length,cursor)
  }
}
function rowsOf(content,ops,O,view,page){
  const get=paints(ops,O)
  let parts=content.items.filter(i=>i.str?.trim()).map(i=>{
    let [x,y]=view.convertToViewportPoint(i.transform[4],i.transform[5])
    return {x,y,w:i.width,h:i.height||10,txt:i.str,ink:get(i.str)}
  }).sort((a,b)=>a.y-b.y)
  const lines=[]
  for(let p of parts){
    let l=lines.at(-1)
    if(!l||Math.abs(l.y-p.y)>Math.max(2,p.h*0.32))lines.push(l={y:p.y,parts:[]})
    l.parts.push(p)
  }
  const out=[]
  for(let l of lines){
    let s='',inks=[],end=null
    for(let p of l.parts.sort((a,b)=>a.x-b.x)){
      if(end!==null&&p.x-end>p.h*0.11&&!/\s$/.test(s))s+=' '
      s+=p.txt; inks.push(...p.ink);end=p.x+p.w
    }
    s=s.trim()
    if(/^\{\s*\d+\s*\}$/.test(s)||/^[-–—]\s*\d+\s*[-–—]$/.test(s)||/^(?:(?:page|صفحة)\s*)?\d+(?:\s*(?:of|\/)\s*\d+)?$/i.test(s)||/^(?:https?:\/\/|www\.)/i.test(s))continue
    // Allow A-D on one line if there is at least a pair of option labels.
    const labels=[...s.matchAll(/(?:^|\s+)\(?[A-Fa-f][.)\-:](?=\s)/g)]
    let cuts=labels.length>=2?[...new Set([0,...labels.map(m=>m.index),s.length])]:[0,s.length]
    for(let j=1;j<cuts.length;j++){
      let left=cuts[j-1],right=cuts[j],txt=s.slice(left,right).trim()
      if(txt)out.push({txt,page,x:l.parts[0]?.x??0,ink:inks.slice(clean(s.slice(0,left)).length,clean(s.slice(0,right)).length)})
    }
  }
  return out
}
function colorTags(inks){
  const sets=new Map()
  for(let c of inks)if(c)sets.set(c,(sets.get(c)||0)+1)
  return [...sets].sort((a,b)=>b[1]-a[1]).filter(([,n])=>n>0).map(([c])=>c)
}
export function inferInk(groups,chosen='auto'){
  if(!groups?.length||groups.some(g=>g.length===0))return null
  if(chosen!=='auto'){
    const indices=groups.map((g,i)=>g.includes(chosen)?i:-1).filter(i=>i!==-1)
    return indices.length===1?indices[0]:null
  }
  if(groups.length<3)return null
  const colors=[...new Set(groups.flat())]
  if(colors.length!==2)return null
  const votes=colors.map(c=>groups.filter(g=>g.includes(c)).length)
  const rare=votes.indexOf(1)
  if(rare===-1||votes[1-rare]<groups.length-1)return null
  return groups.findIndex(g=>g.includes(colors[rare]))
}
const arabic=/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
const heading=/^(?:chapter\s+\d+|unit\s+\d+|table\s+\d+|(?:study\s+)?notes?\s*[:–—]|summary\s*[:–—]|important\s*[:–—]|references?\s*[:–—]|rationale\s*[:–—]|explanation\s*[:–—]|correct (?:answer|option)\s*[:–—]|answer\s*[:–—]|ans\s*[:–—])/i;
const rationale=/^(?:rationale|explanation|reason|شرح|التفسير|الشرح)\s*[:.\-–—]\s*(.*)$/i;
const answerLine=/^(?:correct (?:answer|option)|answer|ans|الإجابة|الاجابة)\s*[:.\-–—]\s*(.*)$/i;
const questionish=s=>/\?\s*$|\b(?:which|what|when|where|why|how|who|most appropriate|best response|priority|except|select|should|first action|following)\b/i.test(s);
export function parseRows(rows,file,topic){
  let pending=[],step=null,result=[],issues=[],resources=[],explaining=null;
  const label=/^\(?([A-Fa-f])(?:\s*[.):-]|\s*[-–])\s*(.*)$/;
  const number=/^(?:(?:question|q)\s*\.?\s*#?\s*\d+\s*(?:[.):\-–]\s*)?|\(?\d{1,5}\s*[.):\-–]\s*(?!\d))(.+)?$/i;
  function resource(txt,page){if(txt.trim())resources.push({txt:txt.trim(),page})}
  function flushPending(){for(const r of pending)resource(r.txt,r.page);pending=[]}
  function finish(){
    if(!step)return null;
    const {stem,page,answers}=step;
    const mark=/[✅✔✓☑]\ufe0f?/u;
    const marked=answers.map((a,i)=>mark.test(a.txt)?i:-1).filter(i=>i>=0);
    const opts=answers.map(a=>a.txt.replace(/[✅✔✓☑]\ufe0f?/gu,'').trim());
    let q=null;
    const trueFalse=opts.length===2&&opts.every(x=>/^(?:true|false|yes|no)$/i.test(x));
    if(!stem||opts.length<2||opts.some(t=>!t)||step.broken||new Set(opts.map(t=>t.toLowerCase())).size!==opts.length){issues.push(page);resource(stem+'\n'+opts.join('\n'),page)}
    else{
      const inks=answers.map(a=>colorTags(a.ink));
      const risk=step.risk||arabic.test(stem)||opts.some(t=>arabic.test(t))||(!step.numbered&&!questionish(stem));
      const colorKey=risk?null:inferInk(inks);
      const symbolKey=marked.length===1?marked[0]:null;
      const conflict=marked.length>1||(symbolKey!=null&&colorKey!=null&&symbolKey!==colorKey);
      const key=risk||conflict?null:(symbolKey??colorKey);
      q={text:stem,opts,inks,key,topic,hold:key===null,fix:null,src:[{file,page,key}],risk,conflict,symbolKey,parseIssue:risk?'نص السؤال أو حدود الاختيارات بحاجة لمراجعة':''};
      result.push(q);
    }
    step=null;return q;
  }
  for(let line of rows){
    const {page}=line;
    const txt=line.txt
      .replace(/الناس للناس\.{3,}\s*و مازالت الدنيا بخيرلبك ولتهدء روحك فق ليطمئنف/g,' ')
      .replace(/و مازالت الدنيا بخيرلبك ولتهدء روحك فق ليطمئنف\s*الناس للناس\.{3,}/g,' ')
      .replace(/ِ\s*َرأ ضْلأ اِ فيِ فَيَمأكُثُِ ِ َِوَأَمَّا ِمَا ِيَنأفَع ُِالنَّاس\s*\{\s*\d+\s*\}/g,' ').trim();
    const ink=txt===line.txt?line.ink:[];
    if(!txt?.trim())continue;
    let num=txt.match(number),opt=txt.match(label),why=txt.match(rationale),ans=txt.match(answerLine);
    if(why||ans){
      const previous=finish();
      flushPending();
      if(ans&&previous){
        const match=ans[1].trim().match(/^\(?([A-Fa-f])\)?[.\s]*$/);
        if(match){
          const k=match[1].toUpperCase().charCodeAt(0)-65;
          if(k<previous.opts.length){
            previous.explicitKey=k;
            if(previous.key!=null&&previous.key!==k){previous.conflict=true;previous.key=null;previous.hold=true}
            else if(!previous.risk&&!previous.conflict){previous.key=k;previous.hold=false;previous.keyOrigin='مفتاح مكتوب في الملف';previous.src[0].key=k}
          }
        }else resource(txt,page);
      }else if(why){
        const last=previous||result.at(-1);
        resource(txt,page);explaining=last&&last.src[0].page===page?last:null;
        if(explaining&&why[1]){explaining.why=why[1];explaining.whyOrigin='pdf';explaining.whyPage=page}
      }else resource(txt,page);
      continue;
    }
    if(num&&!/^\d+\.\d/.test(txt)){
      finish();flushPending();explaining=null;pending=[{txt:num[1]||'',page,numbered:true}];continue;
    }
    if(opt){
      explaining=null;
      let i=opt[1].toUpperCase().charCodeAt(0)-65;
      if(i===0){
        if(step)finish();
        // Discard headings and unrelated earlier prose before a plausible stem.
        let chosen=pending;const numbered=pending.findIndex(r=>r.numbered);
        if(numbered>=0)chosen=pending.slice(numbered);
        else{
          let lastStart=pending.findLastIndex(r=>questionish(r.txt));
          if(lastStart>0&&pending[lastStart].txt.length>35)chosen=pending.slice(lastStart);
        }
        for(const r of pending.slice(0,pending.length-chosen.length))resource(r.txt,r.page);
        step={stem:chosen.map(r=>r.txt).join(' ').trim(),page:chosen[0]?.page||page,answers:[],risk:false,numbered:chosen.some(r=>r.numbered)};
        pending=[];
      }
      if(!step){resource(txt,page);continue}
      if(step.answers.length!==i)step.broken=true;
      step.answers.push({txt:opt[2],ink:[...ink],x:line.x});
      if(arabic.test(opt[2]))step.risk=true;
      continue;
    }
    if(explaining){
      if(!questionish(txt)&&!heading.test(txt)){
        resource(txt,page);explaining.why=(explaining.why?explaining.why+'\n':'')+txt;continue
      }
      explaining=null;
    }
    // Arabic commentary and recognizable study headings are kept as reference text.
    if(arabic.test(txt)||heading.test(txt)||/^[A-Z][A-Z /()&-]{3,70}$/.test(txt)){
      if(step?.answers.length>=2)finish();
      if(!step&&pending.length&&!pending.some(r=>r.numbered))flushPending();
      resource(txt,page);continue
    }
    if(step?.answers.length>=2&&questionish(txt)){
      finish();pending=[line];continue
    }
    if(step){
      const a=step.answers.at(-1);
      if(step.answers.length>=4&&a&&line.x!=null&&a.x!=null&&line.x<=a.x+3){
        finish();resource(txt,page);continue
      }
      if(a){a.txt+=' '+txt;a.ink.push(...ink)}
    }else{pending.push(line);if(pending.length>14)resource(pending.shift().txt,page)}
  }
  finish();flushPending();
  for(const q of result){
    if(/select all|multiple (?:answers|responses)|choose (?:two|three|all)/i.test(q.text)){
      q.risk=true;q.hold=true;q.key=null;q.src[0].key=null;q.parseIssue='سؤال متعدد الإجابات؛ يحتاج مراجعة مستقلة'
    }
  }
  const pages=new Map();
  for(const r of resources){const old=pages.get(r.page)||[];old.push(r.txt);pages.set(r.page,old)}
  return {result,issues,resources:[...pages].map(([page,lines])=>({file,page,text:lines.join('\n'),topic}))};
}
export async function readPdf(file,topic,progress,cancelled=()=>false){
  const pdfjs=await import('./pdf/pdf.min.mjs')
  const node=typeof window==='undefined'
  const root=node?decodeURIComponent(new URL('./pdf/',import.meta.url).pathname):new URL('./pdf/',import.meta.url).href
  pdfjs.GlobalWorkerOptions.workerSrc=node?'./pdf.worker.min.mjs':root+'pdf.worker.min.mjs'
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),standardFontDataUrl:root+'standard_fonts/',wasmUrl:root+'wasm/',isEvalSupported:false})
  const rows=[],scan=[],failed=[]
  try{
    const pdf=await task.promise
    for(let n=1;n<=pdf.numPages;n++){
      if(cancelled())throw Error('cancel')
      progress(n,pdf.numPages)
      let page
      try{
        page=await pdf.getPage(n)
        let data=await page.getTextContent()
        if(!data.items.some(i=>i.str?.trim())){scan.push(n);continue}
        const ops=await page.getOperatorList()
        const pageRows=rowsOf(data,ops,pdfjs.OPS,page.getViewport({scale:1}),n)
        if(!pageRows.length)scan.push(n)
        rows.push(...pageRows)
      }catch{failed.push(n)}
      finally{page?.cleanup()}
      if(n%10===0)await new Promise(r=>setTimeout(r,0))
    }
    let {result,issues,resources}=parseRows(rows,file.name,topic)
    return {result,issues,resources,scan,failed,pages:pdf.numPages}
  }finally{await task.destroy()}
}
