import {defineConfig} from 'sanity';
import {structureTool} from 'sanity/structure';
import {visionTool} from '@sanity/vision';
import {schemaTypes} from './schemas';
const projectId=import.meta.env.SANITY_STUDIO_PROJECT_ID;
const dataset=import.meta.env.SANITY_STUDIO_DATASET || 'production';
if (!projectId) throw new Error('Set SANITY_STUDIO_PROJECT_ID in studio/.env before starting the Studio.');
export default defineConfig({name:'aalvis',title:'AALVIS — Editorial Studio',projectId,dataset,plugins:[structureTool(),visionTool()],schema:{types:schemaTypes}});
