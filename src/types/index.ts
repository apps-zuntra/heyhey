export type CardEventType = 
  | 'view' 
  | 'qr_scan' 
  | 'save_contact' 
  | 'exchange_contact'
  | 'share' 
  | 'email_click' 
  | 'phone_click' 
  | 'linkedin_click' 
  | 'website_click'
  | 'calendar_click';

export interface LeadContact {
  id: string;
  employee_id: string;
  employee_name?: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  note?: string;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  created_at: string;
  employee_count?: number;
}

export type CardTheme = 'ivory' | 'obsidian' | 'emerald' | 'indigo' | 'sunset' | 'frost' | 'light' | 'dark';

export interface ChannelVisibility {
  email?: boolean;
  phone?: boolean;
  linkedin?: boolean;
  whatsapp?: boolean;
  calendar?: boolean;
  website?: boolean;
}

export interface Employee {
  id: string;
  employee_id: string;
  full_name: string;
  slug: string;
  profile_photo_url: string;
  job_title: string;
  department_id: string;
  department_name?: string;
  bio: string;
  email: string;
  phone: string;
  linkedin_url: string;
  website_url: string;
  whatsapp_number: string;
  calendar_url?: string;
  theme_preference?: CardTheme;
  channel_visibility?: ChannelVisibility;
  location: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CardEvent {
  id: string;
  employee_id: string;
  event_type: CardEventType;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface CompanySettings {
  id: string;
  company_name: string;
  logo_url: string;
  website: string;
  primary_color: string;
  secondary_color: string;
  default_bio: string;
  default_theme?: CardTheme;
}

export interface AnalyticsSummary {
  totalViews: number;
  totalQrScans: number;
  totalContactSaves: number;
  totalShares: number;
  totalLinkClicks: number;
  eventsByDate: { date: string; views: number; interactions: number }[];
  eventsByType: Record<CardEventType, number>;
}
