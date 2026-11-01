export type ContentType = 'post' | 'page' | 'faq' | 'pricing' | 'navigation' | 'media';
export type ContentStatus = 'draft' | 'review' | 'approved' | 'scheduled' | 'published' | 'archived';
export type StaffRole = 'editor' | 'reviewer' | 'publisher' | 'admin' | 'owner';

export interface CmsSession {
  token: string;
  expires_at: string;
  user: { id: string; email: string; full_name: string; avatar_url?: string };
}

export interface CmsStaff {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: StaffRole;
}

export interface ContentItem {
  id: string;
  type: ContentType;
  title: string;
  slug: string;
  excerpt: string;
  body: { text?: string; [key: string]: unknown };
  seo: { title?: string; description?: string; image_url?: string; [key: string]: unknown };
  status: ContentStatus;
  featured: boolean;
  sort_order: number;
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  updated_by_name?: string;
  created_by?: string;
  created_by_name?: string;
  assigned_to?: string | null;
  assigned_to_name?: string;
  reviewed_by?: string | null;
  reviewed_by_name?: string;
  reviewed_at?: string | null;
}

export interface DashboardData {
  total: number;
  drafts: number;
  review: number;
  scheduled: number;
  published: number;
  recent: ContentItem[];
}

export interface StaffMember extends CmsStaff { created_at?: string; updated_at?: string }
export interface Revision { id:number; content_id:string; snapshot:ContentItem; created_by_name:string; created_at:string }
export interface AuditEntry { id:number; action:string; content_id:string|null; detail:Record<string,unknown>; actor_name:string; actor_email:string; content_title?:string; created_at:string }
