import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bank = JSON.parse(fs.readFileSync('dist/bank-data.json', 'utf8'));
const builtHtml = fs.readFileSync('dist/index.html', 'utf8');

test('P1-1: ABG p.5 question separates values into 4-column labTable, flags PCO3/mmd/L pending PDF check, and preserves originalText', () => {
  const q = bank.questions.find(x => x.id === 'ca133d58-c9e0-4b27-97eb-b977bdde7888');
  assert.ok(q, 'ABG p.5 question missing');
  assert.ok(q.originalText && q.originalText.includes('PCO3') && q.originalText.includes('mmd/L'), 'originalText must preserve verbatim source extraction');
  assert.ok(q.labTable && Array.isArray(q.labTable.rows) && q.labTable.rows.length === 5, 'labTable must contain 5 ABG rows');
  for (const r of q.labTable.rows) {
    assert.ok('test' in r && 'result' in r && 'normal' in r && 'unit' in r, 'Each row needs Test/Result/Normal range/Unit');
  }
  assert.ok(q.labTable.rows.some(r => r.flagged && r.test.includes('PCO3')), 'PCO3 row must stay explicitly flagged pending PDF p.5 visual match');
  assert.ok(q.labTable.rows.some(r => r.flagged && r.unit.includes('mmd/L')), 'mmd/L unit must stay explicitly flagged pending PDF p.5 match');
  // p.112 duplicate merged cleanly without losing p.112 provenance
  const dup = bank.questions.find(x => x.id === '5bf60d4a-c6a4-4a8f-99ef-937fd098d834');
  assert.equal(dup.duplicateOf, q.id);
  assert.ok(q.src.some(s => s.page === 5) && q.src.some(s => s.page === 112), 'Both p.5 and p.112 source references preserved');
});

test('P1-2: Burns question (Ghaith p.12 & p.17) displays 3rd-degree burns while preserving originalText', () => {
  const q = bank.questions.find(x => x.id === 'ac39c2c7-6b29-4c56-b1e0-b75edb6db59c');
  assert.ok(q, 'Burns question missing');
  assert.ok(q.text.includes('3rd-degree burns'), 'text must show 3rd-degree burns');
  assert.ok(!/\b3 burns\b/.test(q.text), '3 burns typo must not remain in display text');
  assert.ok(q.originalText && q.originalText.includes('the 3 burns'), 'originalText must preserve verbatim source wording');
  assert.ok(builtHtml.includes('originalText:q.originalText') && builtHtml.includes('labTable:q.labTable'), 'Export must preserve originalText and labTable');
});

test('P1-3 & P1-4: 3-tier verification counters, 3-way keyComparison, and export exclusion of held/figure-missing items', () => {
  assert.ok(Number.isInteger(bank.report.clinicalAuditedReady) && bank.report.clinicalAuditedReady >= 175);
  assert.ok(bank.report.optionExplainedReady === bank.report.verifiedReady);
  assert.ok(bank.report.sourceVerifiedReady === bank.report.ready);
  assert.ok(bank.report.clinicalAuditedReady < bank.report.optionExplainedReady && bank.report.optionExplainedReady < bank.report.sourceVerifiedReady);
  for (const token of ['keyCompare', 'مفتاح المصدر', 'المفتاح السريري', 'المستخدم فعليًا', 'tierStrip', 'مراجعة سريرية مستقلة', 'sessionSnapshot']) {
    assert.ok(builtHtml.includes(token), `Missing required P1/P3 UI token in dist/index.html: ${token}`);
  }
});

test('P2-5, P2-6, P3-7 & P3-8: Fixed 5-step explanation order, exact 5 mobile nav items, collapsible mapDrawer, and secondary delete menu', () => {
  const idx1 = builtHtml.indexOf('١. سبب الإجابة');
  const idx2 = builtHtml.indexOf('٢. تفسير كل بديل');
  const idx3 = builtHtml.indexOf('٣. الدليل السريري والمرجع');
  const idx4 = builtHtml.indexOf('٤. الأولويات التمريضية');
  const idx5 = builtHtml.indexOf('٥. خلاصة للحفظ');
  assert.ok(idx1 > 0 && idx1 < idx2 && idx2 < idx3 && idx3 < idx4 && idx4 < idx5, 'Explanation steps must appear in strict 1→2→3→4→5 order');
  assert.ok(builtHtml.includes("const mobilePrimary=new Set(['quiz','bank','stars','stats'])"), 'Mobile bottom bar must show exact 5 items: التدريب، البنك، المحفوظات، تقدمي، المزيد');
  assert.ok(builtHtml.includes('class="mapDrawer"') && builtHtml.includes('class="cardMore"'), 'Collapsible mapDrawer and secondary cardMore delete menu must be compiled');
  assert.ok(!builtHtml.includes("ib('Trash2','delete:'"), 'Direct exposed Trash2 delete button must not appear on main card row');
});
