import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync(new URL('../dist/bank-data.json',import.meta.url),'utf8'));
const map=new Map(data.questions.map(q=>[q.id,q]));
test('clinical lessons are linked only to real source questions and contain evidence, mechanisms, decisions, and transfer examples',()=>{
 const lessons=data.conditions.filter(g=>g.clinicalLesson);assert.equal(lessons.length,data.report.clinicalDeepLessons);
 for(const g of lessons){const l=g.clinicalLesson;for(const k of ['mechanism','clues','assessment','decisions','transfer','pitfalls','references'])assert.ok(l[k]?.length,k);for(const id of g.questionIds)assert.ok(map.get(id)?.src?.length);for(const r of l.references)assert.match(r.url,/^https:\/\//)}
});
test('exact source figures exist and missing or ambiguous figures are held',()=>{
 const qs=data.questions.filter(x=>!x.duplicateOf),figs=qs.filter(q=>q.sourceFigure);
 assert.equal(figs.length,data.report.sourceFigures);
 for(const q of figs){assert.equal(q.sourceFigure.path,'figures/'+q.id+'.png');assert.ok(q.sourceFigure.page>0);const f=new URL('../dist/'+q.sourceFigure.path,import.meta.url);assert.ok(fs.statSync(f).size>1000);assert.equal(fs.readFileSync(f).subarray(0,8).toString('hex'),'89504e470d0a1a0a')}
 for(const q of qs.filter(x=>x.figureBlocked))assert.equal(q.hold,true);
 for(const q of qs.filter(x=>x.figureRequired&&!x.sourceFigure))assert.ok(q.hold&&q.figureBlocked)
});
