import {defineField,defineType} from 'sanity';
import keys from '../translation-keys.json';
const languages=[{title:'English',name:'en'},{title:'Français',name:'fr'},{title:'Deutsch',name:'de'},{title:'Español',name:'es'},{title:'Italiano',name:'it'},{title:'Português',name:'pt'},{title:'Nederlands',name:'nl'}];
const localizedString=defineType({name:'localizedString',title:'Approved translations',type:'object',description:'These fields are published only when this document is published. English is the fallback.',fields:languages.map(l=>defineField({name:l.name,title:l.title,type:'string'}))});
const localizedText=defineType({name:'localizedText',title:'Approved translations',type:'object',description:'Review translations before publishing. English is the fallback.',fields:languages.map(l=>defineField({name:l.name,title:l.title,type:'text',rows:3}))});
const siteSettings=defineType({name:'siteSettings',title:'Site settings & images',type:'document',fields:[
 defineField({name:'label',title:'Internal label',type:'string',initialValue:'AALVIS site settings'}),
 defineField({name:'heroImage',title:'Hero image',type:'image',options:{hotspot:true}}),
 defineField({name:'storyImage',title:'Story image',type:'image',options:{hotspot:true}}),
 defineField({name:'craftImage',title:'Craft image',type:'image',options:{hotspot:true}}),
 defineField({name:'philosophyImage',title:'Philosophy image',type:'image',options:{hotspot:true}}),
 defineField({name:'whatsappNumber',title:'WhatsApp number',type:'string',description:'International digits only; leave empty to use the recipient chooser.',validation:r=>r.regex(/^\d{7,15}$/,{invert:false}).warning('Use 7–15 international digits without spaces or +.')}),
 defineField({name:'contactEmail',title:'Public contact email',type:'email'}),
 defineField({name:'instagramUrl',title:'Instagram URL',type:'url'}),defineField({name:'pinterestUrl',title:'Pinterest URL',type:'url'}),
 defineField({name:'seoTitle',title:'SEO title',type:'localizedString'}),defineField({name:'seoDescription',title:'SEO description',type:'localizedText'})],preview:{select:{title:'label',media:'heroImage'}}});
const collection=defineType({name:'collection',title:'Collections',type:'document',fields:[
 defineField({name:'title',title:'Collection name',type:'localizedString'}),defineField({name:'slug',title:'URL slug',type:'slug',options:{source:'title.en',maxLength:80},validation:r=>r.required()}),
 defineField({name:'description',title:'Introduction',type:'localizedText'}),defineField({name:'image',title:'Collection image',type:'image',options:{hotspot:true},validation:r=>r.required()}),
 defineField({name:'order',title:'Display order',type:'number',initialValue:10})],preview:{select:{title:'title.en',media:'image',subtitle:'slug.current'}}});
const piece=defineType({name:'piece',title:'Jewellery pieces',type:'document',fields:[
 defineField({name:'name',title:'Piece name',type:'localizedString'}),defineField({name:'slug',title:'URL identifier',type:'slug',options:{source:'name.en',maxLength:80},validation:r=>r.required()}),
 defineField({name:'description',title:'Description',type:'localizedText'}),defineField({name:'details',title:'Client-approved details only',type:'localizedText',description:'Never add unverified purity, gemstone, certification or provenance claims.'}),
 defineField({name:'image',title:'Piece photograph',type:'image',options:{hotspot:true},validation:r=>r.required()}),
 defineField({name:'collections',title:'Collections',type:'array',of:[{type:'reference',to:[{type:'collection'}]}]}),defineField({name:'order',title:'Display order',type:'number',initialValue:10})],preview:{select:{title:'name.en',media:'image',subtitle:'slug.current'}}});
const campaign=defineType({name:'campaign',title:'Campaign gallery',type:'document',fields:[
 defineField({name:'title',title:'Caption',type:'localizedString'}),defineField({name:'alt',title:'Accessible image description',type:'localizedString'}),
 defineField({name:'image',title:'Campaign image',type:'image',options:{hotspot:true},validation:r=>r.required()}),defineField({name:'order',title:'Display order',type:'number',initialValue:10})],preview:{select:{title:'title.en',media:'image'}}});
const testimonial=defineType({name:'testimonial',title:'Testimonials (approved only)',type:'document',description:'These are stored for future use; unpublished on the demo until verified and integrated.',fields:[defineField({name:'quote',title:'Quote',type:'localizedText'}),defineField({name:'attribution',title:'Attribution',type:'string'}),defineField({name:'approval',title:'Client approval',type:'boolean',initialValue:false})],preview:{select:{title:'attribution',subtitle:'quote.en'}}});
const translation=defineType({name:'translation',title:'UI & editorial translations',type:'document',description:'Draft suggestions never display publicly. Copy reviewed copy into Approved value and publish this document to make it visible.',fields:[
 defineField({name:'locale',title:'Language',type:'string',options:{list:languages.map(l=>({title:l.title,value:l.name}))},validation:r=>r.required()}),
 defineField({name:'entries',title:'Translation entries',type:'array',of:[{type:'object',fields:[
  defineField({name:'key',title:'Text key',type:'string',options:{list:keys.map(key=>({title:key,value:key}))},validation:r=>r.required()}),
  defineField({name:'approvedValue',title:'Approved value — visible after publish',type:'text',rows:3}),
  defineField({name:'draftValue',title:'Draft suggestion — never shown publicly',type:'text',rows:3})],preview:{select:{title:'key',subtitle:'approvedValue'}}}]} )],preview:{select:{title:'locale'}}});
const presenceLocation=defineType({name:'presenceLocation',title:'Global presence locations',type:'document',fields:[
 defineField({name:'city',title:'City',type:'string',validation:r=>r.required()}),
 defineField({name:'country',title:'Country',type:'string',validation:r=>r.required()}),
 defineField({name:'region',title:'Region',type:'string',description:'Used for the region total on the Global Presence page.',options:{list:['Asia','Europe','Middle East','North America','South America','Africa','Oceania']},validation:r=>r.required()}),
 defineField({name:'branches',title:'Number of branches',type:'number',validation:r=>r.min(0).integer().required()}),
 defineField({name:'lat',title:'Latitude',type:'number',validation:r=>r.min(-90).max(90).required()}),
 defineField({name:'lng',title:'Longitude',type:'number',validation:r=>r.min(-180).max(180).required()}),
 defineField({name:'description',title:'Short description',type:'localizedText'}),
 defineField({name:'image',title:'Optional branch photograph',type:'image',options:{hotspot:true}}),
 defineField({name:'sample',title:'Sample data (not to be published as fact)',type:'boolean',initialValue:true,description:'Leave on until the client approves the real address and branch count.'}),
 defineField({name:'order',title:'Display order',type:'number',initialValue:10})],preview:{select:{title:'city',subtitle:'country',media:'image'}}});
export const schemaTypes=[localizedString,localizedText,siteSettings,collection,piece,campaign,testimonial,translation,presenceLocation];
