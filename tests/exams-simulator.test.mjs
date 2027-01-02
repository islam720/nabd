import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const bank = JSON.parse(fs.readFileSync('dist/bank-data.json', 'utf8'));
const storeSrc = fs.readFileSync('src/store.js', 'utf8');
const examsSrc = fs.readFileSync('src/exams.js', 'utf8');
const predicates = storeSrc.slice(storeSrc.indexOf('const originalKeyOf='), storeSrc.indexOf('let noticeTimer'));

const ctx = vm.createContext({
  shared: false,
  all: new Map(bank.questions.map(q => [q.id, q])),
  primary: () => bank.questions.filter(q => !q.duplicateOf && !q.deleted && !q.demo && q.src?.some(s => s.file)),
  html: s => String(s ?? ''),
  icon: () => '',
  act: () => '',
  badge: () => '',
  modal: () => {},
  toast: () => {},
  save: () => {},
  close: () => {},
  render: () => {},
  window: { scrollTo() {} },
  sess: null,
  view: 'quiz'
});
vm.runInContext(
  predicates + '\n' + examsSrc + '\nglobalThis.api = { EXAM_PRESETS, SNLE_DOMAINS, DHA_DOMAINS, DOH_DOMAINS, getPreset, selectBlueprintQuestions, blockBounds, verifiedReady };',
  ctx
);
const { EXAM_PRESETS, SNLE_DOMAINS, DHA_DOMAINS, DOH_DOMAINS, getPreset, selectBlueprintQuestions, blockBounds, verifiedReady } = ctx.api;

test('Saudi SNLE & UAE DHA/DOH official preset specifications and 100% blueprint weights', () => {
  assert.equal(EXAM_PRESETS.length, 5);
  for (const [name, domains] of [['SNLE', SNLE_DOMAINS], ['DHA', DHA_DOMAINS], ['DOH', DOH_DOMAINS]]) {
    const sum = domains.reduce((s, d) => s + d.weight, 0);
    assert.equal(sum, 100, `${name} blueprint weights must total 100%, got ${sum}`);
  }
  const snleFull = getPreset('snle-full');
  assert.equal(snleFull.total, 200);
  assert.equal(snleFull.blocks, 2);
  assert.equal(snleFull.blockSize, 100);
  assert.equal(snleFull.blockMinutes, 120);
  assert.equal(snleFull.breakMinutes, 30);
  assert.equal(snleFull.scaledPass, 500);

  const dha = getPreset('dha-rn');
  assert.equal(dha.total, 150);
  assert.equal(dha.blockMinutes, 180);
  assert.equal(dha.passPercent, 50);

  const doh = getPreset('doh-rn');
  assert.equal(doh.total, 150);
  assert.equal(doh.blockMinutes, 180);
});

test('weighted Blueprint generator pulls strictly verifiedReady unique questions hitting exact SNLE & UAE counts', () => {
  const snleFull = selectBlueprintQuestions(getPreset('snle-full'));
  assert.equal(snleFull.questions.length, 200);
  assert.equal(new Set(snleFull.questions.map(q => q.id)).size, 200);
  assert.ok(snleFull.questions.every(verifiedReady), 'SNLE Full must contain 100% verifiedReady questions');
  const byDom = Object.fromEntries(snleFull.summary.map(s => [s.id, s.actual]));
  assert.deepEqual(byDom, { adult: 80, maternal_child: 60, fundamentals: 40, management: 20 });

  const snleHalf = selectBlueprintQuestions(getPreset('snle-half'));
  assert.equal(snleHalf.questions.length, 100);
  assert.ok(snleHalf.questions.every(verifiedReady));
  assert.deepEqual(Object.fromEntries(snleHalf.summary.map(s => [s.id, s.actual])), { adult: 40, maternal_child: 30, fundamentals: 20, management: 10 });

  for (const id of ['dha-rn', 'doh-rn', 'quick-shift']) {
    const p = getPreset(id);
    const res = selectBlueprintQuestions(p);
    assert.equal(res.questions.length, p.total, `${id} expected ${p.total} questions`);
    assert.equal(new Set(res.questions.map(q => q.id)).size, p.total, `${id} must have unique questions`);
    assert.ok(res.questions.every(verifiedReady), `${id} must contain 100% verifiedReady questions`);
  }
});

test('SNLE 2-block bounds and compiled dist/index.html symbols work cleanly', () => {
  const mockSess = { ids: Array.from({ length: 200 }, (_, i) => 'q' + i), block: 0, examMeta: { blocks: 2, blockSize: 100 } };
  assert.deepEqual({ ...blockBounds(mockSess) }, { start: 0, end: 100, block: 0, blocks: 2 });
  mockSess.block = 1;
  assert.deepEqual({ ...blockBounds(mockSess) }, { start: 100, end: 200, block: 1, blocks: 2 });

  const dist = fs.readFileSync('dist/index.html', 'utf8');
  for (const sym of ['examHubModal', 'startPresetExam', 'breakScreen', 'domainBreakdownHTML', 'snle-full', 'dha-rn', 'doh-rn', 'RNT0312', 'SCFHS']) {
    assert.ok(dist.includes(sym), `Missing symbol in dist/index.html: ${sym}`);
  }
});
