import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const store=fs.readFileSync('src/store.js','utf8');
const predicates=store.slice(store.indexOf('const originalKeyOf='),store.indexOf('let noticeTimer'));
const bank=JSON.parse(fs.readFileSync('dist/bank-data.json','utf8'));
const ctx=vm.createContext({shared:false});
vm.runInContext(predicates+';globalThis.api={ready,hasVerifiedKey,verifiedReady,keyOf}',ctx);
const {ready,hasVerifiedKey,verifiedReady,keyOf}=ctx.api;
test('strict verified practice pool and user overrides',()=>{
 const primary=bank.questions.filter(q=>!q.duplicateOf);
 const eligible=primary.filter(verifiedReady);
 assert.equal(eligible.length,1037);
 assert.equal(primary.filter(ready).length,2100);
 assert.ok(eligible.every(q=>q.reviewStatus==='verified'&&q.reviewedKey===keyOf(q)&&q.optionWhy.length===q.opts.length));
 const q=eligible.find(q=>q.opts.length>1), other=(q.reviewedKey+1)%q.opts.length;
 assert.ok(!verifiedReady({...q,fix:other}));
 assert.ok(!hasVerifiedKey({...q,fix:other}));
 assert.ok(!verifiedReady({...q,manualOverride:true}));
 assert.ok(!verifiedReady({...q,hold:true}));
 assert.ok(!verifiedReady({...q,optionWhy:[]}));
 assert.ok(!verifiedReady({...q,figureRequired:true,sourceFigure:null}));
 assert.ok(!verifiedReady({...q,reviewStatus:'needs_review'}));
 assert.ok(verifiedReady({...q,fix:q.reviewedKey}));
});
test('default entry, case and source selectors are connected to predicate',()=>{
 const quiz=fs.readFileSync('src/quiz.js','utf8'),insights=fs.readFileSync('src/insights.js','utf8'),app=fs.readFileSync('src/app.js','utf8'),bankjs=fs.readFileSync('src/bank.js','utf8');
 assert.ok(store.includes('buildSession(primary().filter(verifiedReady).slice(0,50))'));
 assert.ok(quiz.includes("src==='source'?ready:verifiedReady"));
 assert.ok(quiz.includes("ids=allIds.filter(id=>verifiedReady(all.get(id)))"));
 assert.ok(insights.includes('eligible=ids.map(id=>all.get(id)).filter(verifiedReady)'));
 assert.ok(app.includes("filter=where==='bank'?'fullreview':''"));
 assert.ok(bankjs.includes("const qs=primary().filter(verifiedReady)"));
 assert.ok(insights.includes('q.reviewReason||q.reason'));
});
