import { createClient } from '@supabase/supabase-js';
import type { AuditEntry, CmsSession, CmsStaff, ContentItem, ContentType, DashboardData, Revision, StaffMember, StaffRole } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const configured = Boolean(url && key && !url.includes('your-project'));
const supabase = configured ? createClient(url!, key!, { auth: { persistSession: false } }) : null;
const SESSION_KEY = 'zuntra_cms_session';

function client() {
  if (!supabase) throw new Error('Add the Supabase URL and publishable key to open the live CMS.');
  return supabase;
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(name, args);
  if (error) throw new Error(error.message);
  if (data && typeof data === 'object' && 'error' in data && (data as { error?: string }).error) {
    throw new Error((data as { error: string }).error);
  }
  return data as T;
}

export function loadSession(): CmsSession | null {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') as CmsSession | null;
    if (!session?.token || Date.parse(session.expires_at) <= Date.now()) return null;
    return session;
  } catch { return null; }
}

export function clearSession() { localStorage.removeItem(SESSION_KEY); }

export async function signIn(email: string, password: string): Promise<CmsSession> {
  const result = await rpc<Record<string, string>>('zuntra_login', {
    p_email: email.trim().toLowerCase(), p_password: password,
  });
  const session: CmsSession = {
    token: result.token,
    expires_at: result.expires_at,
    user: { id: result.id, email: result.email, full_name: result.full_name, avatar_url: result.avatar_url },
  };
  if (!session.token) throw new Error('The server did not return a valid session.');
  await rpc('zuntra_cms_me', { p_token: session.token });
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function restore(session: CmsSession): Promise<CmsStaff> {
  return rpc<CmsStaff>('zuntra_cms_me', { p_token: session.token });
}

export async function signOut(session: CmsSession | null) {
  if (session?.token) await client().rpc('zuntra_signout', { p_token: session.token });
  clearSession();
}

export const cmsApi = {
  dashboard: (token: string) => rpc<DashboardData>('zuntra_cms_dashboard', { p_token: token }),
  list: (token: string, type?: ContentType) => rpc<ContentItem[]>('zuntra_cms_list_content', { p_token: token, p_type: type || null }),
  save: (token: string, item: Partial<ContentItem>) => rpc<ContentItem>('zuntra_cms_save_content', { p_token: token, p_data: item }),
  archive: (token: string, id: string) => rpc<ContentItem>('zuntra_cms_archive_content', { p_token: token, p_id: id }),
  revisions: (token: string, id: string) => rpc<Revision[]>('zuntra_cms_list_revisions', { p_token: token, p_content_id: id }),
  restoreRevision: (token: string, revisionId: number) => rpc<ContentItem>('zuntra_cms_restore_revision', { p_token: token, p_revision_id: revisionId }),
  staff: (token: string) => rpc<StaffMember[]>('zuntra_cms_list_staff', { p_token: token }),
  saveStaff: (token: string, email: string, role: StaffRole) => rpc<StaffMember>('zuntra_cms_save_staff', { p_token: token, p_email: email, p_role: role }),
  removeStaff: (token: string, userId: string) => rpc<boolean>('zuntra_cms_remove_staff', { p_token: token, p_user_id: userId }),
  audit: (token: string) => rpc<AuditEntry[]>('zuntra_cms_audit', { p_token: token }),
  upload: async (token: string, file: File) => {
    if (file.size > 5 * 1024 * 1024) throw new Error('Files must be smaller than 5 MB.');
    const data = await new Promise<string>((resolve, reject) => { const reader=new FileReader(); reader.onerror=()=>reject(new Error('Could not read the file.')); reader.onload=()=>resolve(String(reader.result).split(',')[1]||''); reader.readAsDataURL(file); });
    const { data: result, error } = await client().functions.invoke('cms-media-upload', { body:{ name:file.name, type:file.type, data }, headers:{ 'x-zuntra-session':token } });
    if (error) throw new Error(error.message); if (result?.error) throw new Error(result.error); return result as {url:string;path:string};
  },
  operationsOverview: (token:string) => rpc<Record<string,number>>('zuntra_cms_ops_overview',{p_token:token}),
  operationsList: (token:string,resource:string,query='') => rpc<Record<string,unknown>[]>('zuntra_cms_ops_list',{p_token:token,p_resource:resource,p_query:query,p_limit:50,p_offset:0}),
  operationsAction: (token:string,action:string,id:string) => rpc<boolean>('zuntra_cms_ops_action',{p_token:token,p_action:action,p_id:id}),
};
