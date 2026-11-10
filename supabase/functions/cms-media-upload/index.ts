import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json, readJson, requiredEnv } from '../_shared/http.ts';

const allowed = new Set(['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','application/pdf']);
Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null,{headers:corsHeaders(request)});
  if (request.method !== 'POST') return json({error:'Method not allowed.'},405,request);
  try {
    const token=request.headers.get('x-zuntra-session')||''; const body=await readJson(request);
    const name=String(body.name||'file').replace(/[^a-zA-Z0-9._-]/g,'-').slice(-120); const type=String(body.type||''); const encoded=String(body.data||'');
    if (!allowed.has(type)) return json({error:'Unsupported file type.'},400,request);
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)); if(!bytes.length||bytes.length>5*1024*1024)return json({error:'Files must be between 1 byte and 5 MB.'},400,request);
    const db=createClient(requiredEnv('SUPABASE_URL'),requiredEnv('SUPABASE_SERVICE_ROLE_KEY'));
    const {error:accessError}=await db.rpc('zuntra_cms_me',{p_token:token}); if(accessError)return json({error:'CMS access denied.'},403,request);
    const path=`${new Date().toISOString().slice(0,10)}/${crypto.randomUUID()}-${name}`;
    const {error}=await db.storage.from('cms-media').upload(path,bytes,{contentType:type,upsert:false}); if(error)throw error;
    const {data}=db.storage.from('cms-media').getPublicUrl(path); return json({path,url:data.publicUrl},200,request);
  } catch(error){return json({error:error instanceof Error?error.message:'Upload failed.'},500,request);}
});
