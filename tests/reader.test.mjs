import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRows,inferInk} from '../dist/reader.mjs'
const red='#ff0000', black='#000000', green='#00ff00'
function row(txt,color=black,page=1){
  return {txt,ink:Array(txt.replace(/\s/g,'').length).fill(color),page}
}
test('an accent on the letter or the full answer can identify the key',()=>{
 assert.equal(inferInk([[black],[black,red],[black],[black]]),1)
 assert.equal(inferInk([[black],[red],[black],[black]]),1)
 assert.equal(inferInk([[green],[black],[black]]),0)
})
test('no unique key stays pending',()=>{
 for(let groups of [[[red],[black],[red],[black]],[[red],[black],[green],[black]],[[black],[black],[black]],[[black],[black],[]]]){
    assert.equal(inferInk(groups),null)
 }
 assert.equal(inferInk([[red],[black],[green],[black]],green),2)
 assert.equal(inferInk([[red],[black],[red],[black]],red),null)
})
test('page numbers, missing labels, wrapped text and multiple selection',()=>{
 const {result,issues}=parseRows([row('1. One case'),row('continues here?'),row('A. alpha'),row('B. beta',green,2),row('extra info',green,2),row('C. gamma',black,2),
 row('Q2. Another test?',black,2),row('A. alpha'),row('C. incomplete item'),row('D. wrong'),
 row('Question 3: Select all that apply.',black,3),row('A) red',red),row('B) green'),row('C) blue')],'test.pdf','test')
 assert.equal(result.length,2);assert.equal(issues.length,1)
 assert.deepEqual(result[0].src,[{file:'test.pdf',page:1,key:1}])
 assert.equal(result[0].text,'One case continues here?');assert.equal(result[0].opts[1],'beta extra info')
 assert.equal(result[1].hold,true)
})
test('Arabic annotations and standalone content are not appended to English questions; notes remain separate',()=>{
  const {result,resources}=parseRows([row('ABG interpretation'),row('Useful study notes'),row('1. Which value is measured in mmHg?'),row('A. pH'),row('B. PCO2 ✓',red),row('C. HCO3'),row('D. Pulse rate'),row('الناس للناس..... و مازالت الدنيا بخيرلبك ولتهدء روحك فق ليطمئنف'),row('Explanation: a source rationale'),row('2. Which option is correct?'),row('A. mixed عربي'),row('B. example'),row('C. text')],'real.pdf','General');
  assert.equal(result.length,2);assert.equal(result[0].key,1);assert.equal(result[0].opts[1],'PCO2');assert.equal(result[0].opts[3],'Pulse rate');assert.equal(result[0].why,'a source rationale');assert.equal(result[1].hold,true);assert.ok(resources.some(x=>x.text.includes('Useful study notes')));
})
test('a red answer and conflicting explicit check mark require review',()=>{
 const {result}=parseRows([row('1. Which is correct?'),row('A. Alpha ✓',black),row('B. Beta',red),row('C. Gamma'),row('D. Delta')],'real.pdf','General')
 assert.equal(result[0].hold,true);assert.equal(result[0].conflict,true)
})
test('explicit answer line is a source key, not an option or an invented clinical answer',()=>{
 let {result}=parseRows([row('15) Which option?'),row('A. Alpha'),row('B. Beta'),row('C. Gamma'),row('Answer: B')],'test.pdf','General');
 assert.equal(result[0].key,1);assert.equal(result[0].explicitKey,1);assert.equal(result[0].hold,false);
})
