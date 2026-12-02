/* Generate an offline review file only; this script never writes to Sanity or to approved values. */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const target=process.argv[2];const names={fr:'French',de:'German',es:'Spanish',it:'Italian',pt:'Portuguese',nl:'Dutch'};
if(!names[target]){console.error('Usage: node --env-file=.env.local scripts/draft-translations.mjs fr|de|es|it|pt|nl');process.exit(1);}
const {AI_TRANSLATION_API_URL:url,AI_TRANSLATION_API_KEY:key,AI_TRANSLATION_MODEL:model}=process.env;
if(!url||!key||!model){console.error('Configure AI_TRANSLATION_API_URL, AI_TRANSLATION_API_KEY and AI_TRANSLATION_MODEL.');process.exit(1);}
const english=JSON.parse(await readFile('messages/en.json','utf8'));
const requested=process.argv.slice(3);const input=requested.length?Object.fromEntries(requested.filter(k=>k in english).map(k=>[k,english[k]])):english;
const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`},body:JSON.stringify({model,temperature:.2,messages:[{role:'system',content:`Translate this luxury jewellery concept copy from English into ${names[target]}. Preserve all JSON keys and placeholders exactly. Do not invent product facts. Return only a JSON object of strings. This is an unapproved draft for human review.`},{role:'user',content:JSON.stringify(input)}]})});
if(!response.ok)throw new Error(`Translation service returned HTTP ${response.status}`);
const data=await response.json();const text=data.choices?.[0]?.message?.content?.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'');
const proposed=JSON.parse(text);const filtered=Object.fromEntries(Object.keys(input).filter(k=>typeof proposed[k]==='string').map(k=>[k,proposed[k]]));
await mkdir('drafts',{recursive:true});const filename=`drafts/${target}-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
await writeFile(filename,JSON.stringify({status:'DRAFT — HUMAN REVIEW REQUIRED',locale:target,entries:filtered},null,2)+'\n',{flag:'wx'});
console.log(`Draft saved to ${filename}. Review it and manually copy approved values into Studio. No approved content was changed.`);
