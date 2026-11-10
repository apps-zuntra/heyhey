import { supabase } from './supabase';

export interface PublishedCmsItem {
  id:string; type:string; title:string; slug:string; excerpt:string;
  body:Record<string,unknown>; seo:Record<string,unknown>; featured:boolean;
  sort_order:number; published_at:string|null; scheduled_at:string|null;
}

export async function getPublishedCmsContent(type:string,slug?:string):Promise<PublishedCmsItem[]>{
  if(!supabase)return [];
  try{
    const {data,error}=await supabase.rpc('zuntra_cms_public_content',{p_type:type,p_slug:slug||null});
    if(error)return [];
    return Array.isArray(data)?data as PublishedCmsItem[]:[];
  }catch{return []}
}
