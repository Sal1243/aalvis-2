import {z} from 'zod';
export const enquirySchema = z.object({
  name:z.string().trim().min(2).max(120),
  email:z.string().trim().email().max(254),
  phone:z.string().trim().max(40).optional().default(''),
  country:z.string().trim().max(100).optional().default(''),
  language:z.enum(['en','fr','de','es','it','pt','nl']),
  collection:z.string().trim().max(160).optional().default(''),
  piece:z.string().trim().max(160).optional().default(''),
  message:z.string().trim().min(5).max(4000),
  website:z.string().max(0).optional().default('')
}).strict();
