import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const bank = JSON.parse(fs.readFileSync('dist/bank-data.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('dist/bank-manifest.json', 'utf8'));
const primary = bank.questions.filter(q => !q.duplicateOf);
const isVR = q => !q.duplicateOf && !q.hold && q.reviewStatus === 'verified' &&
  Number.isInteger(q.reviewedKey) && q.reviewedKey >= 0 && q.reviewedKey < (q.opts || []).length &&
  Array.isArray(q.optionWhy) && q.optionWhy.length === q.opts.length &&
  q.optionWhy.every(x => typeof x === 'string' && x.trim()) &&
  (!q.figureRequired || (q.sourceFigure && !q.figureBlocked));
const vr = primary.filter(isVR);
const norm = s => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

test('zero exact normalized-stem duplicates remain inside verifiedReady pool', () => {
  const seen = new Map();
  const dups = [];
  for (const q of vr) {
    const k = norm(q.text);
    if (seen.has(k)) dups.push([seen.get(k), q.id]);
    else seen.set(k, q.id);
  }
  assert.deepEqual(dups, [], `Found duplicate stems inside verifiedReady: ${JSON.stringify(dups)}`);
});

test('zero option-bleed or rationale-leak corruption remains inside verifiedReady pool', () => {
  const bleedPattern = /\b(?:Options [A-D],|inappropriate intervention|When this rule, is used|Which action should the|A school-aged child develops|rationale\b)/i;
  const noteBleed = /\bNOTE\s*$/;
  const bad = [];
  for (const q of vr) {
    for (const o of q.opts) {
      if (bleedPattern.test(o) || noteBleed.test(o) || o.length > 210) {
        bad.push({ id: q.id, opt: o.slice(0, 120) });
      }
    }
  }
  assert.deepEqual(bad, [], `Found corrupted options inside verifiedReady: ${JSON.stringify(bad)}`);
});

test('bilingualExplanations counter honestly reflects full English explanations rather than keyword tags', () => {
  const realWhyEn = primary.filter(q => q.whyEn && q.whyEn.trim()).length;
  assert.equal(bank.report.bilingualExplanations, realWhyEn);
  assert.equal(bank.report.fullEnglishExplanations, realWhyEn);
  assert.ok(bank.report.englishKeywordsTagged > realWhyEn);
});

test('DKA deep clinical lesson has at least one verifiedReady solvable question', () => {
  const dka = bank.conditions.find(c => c.id === 'dka');
  assert.ok(dka?.clinicalLesson);
  const map = new Map(bank.questions.map(q => [q.id, q]));
  const eligible = (dka.questionIds || []).map(id => map.get(id)).filter(q => q && isVR(q));
  assert.ok(eligible.length >= 1, 'DKA lesson must link to at least 1 verifiedReady question');
});

test('bank-manifest.json stays synchronized with bank-data.json', () => {
  assert.equal(manifest.type, 'nabd-manifest-1');
  assert.equal(manifest.version, bank.version);
  assert.equal(manifest.unique, primary.length);
  assert.equal(manifest.verifiedReady, vr.length);
});

test('dead manual question code removed and progress backup/restore compiled cleanly', () => {
  const bankSrc = fs.readFileSync('src/bank.js', 'utf8');
  assert.ok(!bankSrc.includes('function manual('));
  assert.ok(!bankSrc.includes('function saveManual('));
  const compiled = fs.readFileSync('dist/index.html', 'utf8');
  for (const sym of ['nabd-progress-1', 'exportProgress', 'importProgress', 'bank-manifest.json', 'enHeading']) {
    assert.ok(compiled.includes(sym), `Missing symbol in compiled dist/index.html: ${sym}`);
  }
});
