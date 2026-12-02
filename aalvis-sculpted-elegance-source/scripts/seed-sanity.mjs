/* Creates only draft documents with createIfNotExists. It never overwrites a published
   document or an existing draft. Run only against the project you administer. */
import {readFile} from 'node:fs/promises';
const project=process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset=process.env.NEXT_PUBLIC_SANITY_DATASET||'production';
const token=process.env.SANITY_WRITE_TOKEN;
if(!project||!token){console.error('Set NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_WRITE_TOKEN first.');process.exit(1);}
const base=`https://${project}.api.sanity.io/v2024-01-01`;const auth={Authorization:`Bearer ${token}`};
const langs=['en','fr','de','es','it','pt','nl'];
const messages=Object.fromEntries(await Promise.all(langs.map(async l=>[l,JSON.parse(await readFile(`messages/${l}.json`,'utf8'))])));
const loc=(key)=>Object.fromEntries(langs.map(l=>[l,messages[l][key]||messages.en[key]||'']));
const imageNames=['hero','campaign1','campaign2','craft','gold','diamond','ring','necklace','earrings','bracelet'];const assets={};
for(const name of imageNames){
  const file=await readFile(`public/images/${name}.webp`);
  const response=await fetch(`${base}/assets/images/${dataset}?filename=${name}.webp`,{method:'POST',headers:{...auth,'Content-Type':'image/webp'},body:file});
  if(!response.ok)throw new Error(`Asset upload failed (${response.status}): ${await response.text()}`);
  assets[name]=(await response.json()).document._id;console.log('Uploaded',name);
}
const image=name=>({_type:'image',asset:{_type:'reference',_ref:assets[name]}});
const collections=[['gold','c1','gold'],['diamond','c2','diamond'],['rings','c3','ring'],['necklaces','c4','necklace'],['earrings','c5','earrings'],['bracelets','c6','bracelet']];
const pieces=[['sculpted-band','p1n','ring',['rings','diamond']],['golden-hour-pendant','p2n','necklace',['necklaces','gold']],['pearl-drop','p3n','earrings',['earrings','diamond']],['heritage-cuff','p4n','bracelet',['bracelets','gold']]];
const docs=[{_id:'drafts.aalvis-site',_type:'siteSettings',label:'AALVIS concept settings',heroImage:image('hero'),storyImage:image('campaign1'),craftImage:image('craft'),philosophyImage:image('campaign2'),seoTitle:loc('seo_title'),seoDescription:loc('seo_description')}];
collections.forEach(([slug,key,img],i)=>docs.push({_id:`drafts.collection-${slug}`,_type:'collection',title:loc(key),slug:{_type:'slug',current:slug},description:loc('collection_intro'),image:image(img),order:i+1}));
pieces.forEach(([slug,key,img,cats],i)=>docs.push({_id:`drafts.piece-${slug}`,_type:'piece',name:loc(key),slug:{_type:'slug',current:slug},description:loc('product_description'),image:image(img),collections:cats.map(cat=>({_type:'reference',_ref:`collection-${cat}`,_weak:true,_key:cat})),order:i+1}));
['campaign1','campaign2','hero','necklace','earrings'].forEach((img,i)=>docs.push({_id:`drafts.campaign-${i+1}`,_type:'campaign',title:loc(`camp${i+1}`),alt:loc('product_disclaimer'),image:image(img),order:i+1}));
langs.forEach(l=>docs.push({_id:`drafts.translation-${l}`,_type:'translation',locale:l,entries:Object.entries(messages[l]).map(([key,value])=>({_key:key,_type:'object',key,draftValue:value}))}));
const res=await fetch(`${base}/data/mutate/${dataset}`,{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({mutations:docs.map(createIfNotExists=>({createIfNotExists}))})});
if(!res.ok)throw new Error(`Draft creation failed (${res.status}): ${await res.text()}`);
console.log(`Created or retained ${docs.length} draft documents. Review in Studio; nothing was published or overwritten.`);
