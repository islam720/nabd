import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const bank=JSON.parse(fs.readFileSync('dist/bank-data.json','utf8'));
test('translations are explicit, correctly indexed and preserve the source fields',()=>{
 const translated=bank.questions.filter(q=>q.whyEn);
 assert.equal(translated.length,301);
 for(const q of translated){
  assert.ok(q.whyEn.trim());
  if(q.optionWhyEn)assert.equal(q.optionWhyEn.length,q.opts.length);
  if(q.priorityOrder)assert.ok(q.priorityOrderEn);
  if(q.reason)assert.ok(q.reasonEn);
 }
 assert.equal(translated.filter(q=>q.optionWhyEn).length,294);
 const lessons=bank.conditions.filter(g=>g.clinicalLessonEn);
 assert.equal(lessons.length,4);
 for(const g of lessons)for(const k of ['mechanism','clues','assessment','decisions','transfer','pitfalls','references'])assert.equal(g.clinicalLessonEn[k].length,g.clinicalLesson[k].length);
});
test('language controls, UI Milestone 3/4 theme & unavailable translation disclosures exist in the compiled UI',()=>{
 const js=fs.readFileSync('dist/index.html','utf8');
 for(const s of ['nabd-explanation-language','questionTranslationReady','Full English clinical lesson translation is being prepared','optionWhyEn','English translation pending','nabd-theme','themeToggle','#0F2942','html[data-theme="dark"]','IBM+Plex+Sans+Arabic','priorityCue','explainTag'])assert.ok(js.includes(s),s)
});
