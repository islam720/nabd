import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const bank=JSON.parse(fs.readFileSync('dist/bank-data.json','utf8'));
test('translations are explicit, correctly indexed and preserve the source fields',()=>{
 const translated=bank.questions.filter(q=>q.whyEn);
 assert.equal(translated.length,420);
 for(const q of translated){
  assert.ok(q.whyEn.trim());
  if(q.optionWhyEn)assert.equal(q.optionWhyEn.length,q.opts.length);
  if(q.priorityOrder)assert.ok(q.priorityOrderEn);
  if(q.reason)assert.ok(q.reasonEn);
 }
 assert.equal(translated.filter(q=>q.optionWhyEn).length,413);
 const lessons=bank.conditions.filter(g=>g.clinicalLessonEn);
 assert.equal(lessons.length,4);
 for(const g of lessons)for(const k of ['mechanism','clues','assessment','decisions','transfer','pitfalls','references'])assert.equal(g.clinicalLessonEn[k].length,g.clinicalLesson[k].length);
});
test('language controls, UI Milestone 3/4 theme, M7 loading skeleton & offline PWA exist in the compiled UI',()=>{
 const js=fs.readFileSync('dist/index.html','utf8');
 for(const s of ['nabd-explanation-language','questionTranslationReady','Full English clinical lesson translation is being prepared','optionWhyEn','English translation pending','nabd-theme','themeToggle','#0F2942','html[data-theme="dark"]','IBM+Plex+Sans+Arabic','priorityCue','explainTag','bootSkeleton','manifest.webmanifest','serviceWorker'])assert.ok(js.includes(s),s);
 assert.ok(fs.existsSync('dist/manifest.webmanifest'), 'dist/manifest.webmanifest missing');
 assert.ok(fs.existsSync('dist/sw.js'), 'dist/sw.js missing');
 assert.ok(fs.existsSync('dist/icon.svg'), 'dist/icon.svg missing');
 const manifest = JSON.parse(fs.readFileSync('dist/manifest.webmanifest', 'utf8'));
 assert.equal(manifest.display, 'standalone');
 const sw = fs.readFileSync('dist/sw.js', 'utf8');
 assert.ok(sw.includes('bank-data.json') && sw.includes('bank-manifest.json'), 'sw.js must precache bank data');
});
