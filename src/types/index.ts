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
  | 'calendar_click'
  | 'showcase_click';

export type CardTheme = 'ivory' | 'obsidian' | 'emerald' | 'indigo' | 'sunset' | 'frost' | 'light' | 'dark';

export type CardType = 'business' | 'event_pass' | 'product_showcase' | 'creator';

export type PlanTier = 'starter' | 'pro' | 'enterprise';

export type MemberRole = 'owner' | 'admin' | 'member';

export interface BillingSummary {
  workspace_id: string;
  plan: 'starter' | 'pro' | 'team' | 'enterprise';
  status: string;
  billing_interval?: 'month' | 'year';
  current_period_end?: string;
  cancel_at_period_end?: boolean;
  seat_limit: number;
  configured: boolean;
}

export type WorkspacePurpose = 'business' | 'event' | 'product' | 'creator';

export interface ChannelVisibility {
  email?: boolean;
  phone?: boolean;
  linkedin?: boolean;
  whatsapp?: boolean;
  calendar?: boolean;
  website?: boolean;
}

export interface CardArtworkSettings {
  focal_x: number;
  overlay_strength: number;
}

export interface EventPassDetails {
  event_name?: string;
  pass_role?: string; // e.g. "Keynote Speaker", "VIP Delegate", "Exhibitor", "Attendee"
  ticket_code?: string; // e.g. "PASS-9042"
  event_dates?: string; // e.g. "Oct 14-16, 2026"
  venue?: string; // e.g. "Moscone Center, SF"
  schedule_url?: string;
}

export interface ProductShowcaseDetails {
  item_name?: string;
  tagline?: string;
  price_label?: string; // e.g. "$4,500,000", "$99 / mo"
  highlights?: string[]; // e.g. ["Ocean View", "Private Pool", "Smart Automation"]
  brochure_url?: string;
  cta_label?: string; // e.g. "Inquire & Book Tour"
}

export interface CreatorDetails {
  creator_badge?: string; // e.g. "AI Researcher & 3D Artist"
  featured_project_title?: string;
  featured_project_url?: string;
  portfolio_url?: string;
  github_url?: string;
  youtube_url?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id?: string;
  user_email: string;
  user_name: string;
  user_avatar?: string;
  role: MemberRole;
  invited_at: string;
  status?: 'pending' | 'active';
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  purpose?: WorkspacePurpose;
  owner_id?: string;
  zuntra_owner_id?: string;
  card_settings?: Record<string, unknown>;
  member_role?: MemberRole;
  logo_url: string;
  website: string;
  primary_color: string;
  secondary_color: string;
  default_bio?: string;
  default_theme?: CardTheme;
  plan_tier: PlanTier;
  card_limit?: number;
  account_mode?: 'company' | 'individual';
  created_at: string;
}

export type Workspace = Organization;

export type CardTemplateId = 
  | 'minimal' 
  | 'banner' 
  | 'showcase' 
  | 'executive' 
  | 'creator' 
  | 'consultant' 
  | 'event_pass' 
  | 'local_business' 
  | 'agency'
  | 'portrait'
  | 'linen'
  | 'folio'
  | 'signal'
  | 'botanical'
  | 'compact'
  | 'monochrome'
  | 'atelier'
  | 'ledger'
  | 'blueprint'
  | 'terracotta'
  | 'coastal'
  | 'noir'
  | 'glass'
  | 'connect'
  | 'cover_story'
  | 'photo'
  | 'company_card'
  | 'scan_share'
  | 'profile'
  | 'centered'
  | 'colorblock'
  | 'classic'
  | 'poster'
  | 'bento'
  | 'aura'
  | 'credit'
  | 'vivid';

export interface Employee {
  id: string;
  organization_id?: string;
  employee_id: string;
  card_type?: CardType;
  full_name: string;
  company_name?: string;
  slug: string;
  profile_photo_url: string;
  cover_photo_url?: string;
  artwork_settings?: CardArtworkSettings;
  /** Optional per-card accent colour (#rrggbb). Falls back to the workspace brand colour. */
  accent_color?: string;
  /** Up to five extra links with the owner's own wording, e.g. "Book an appointment". */
  instagram_url?: string;
  custom_links?: { label: string; url: string }[];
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
  card_template?: CardTemplateId;
  channel_visibility?: ChannelVisibility;
  location: string;
  is_active: boolean;
  // Multi-purpose details
  event_details?: EventPassDetails;
  product_details?: ProductShowcaseDetails;
  creator_details?: CreatorDetails;
  created_at: string;
  updated_at: string;
}

export interface LeadContact {
  id: string;
  organization_id?: string;
  employee_id: string;
  employee_name?: string;
  card_type?: CardType;
  name: string;
  email: string;
  phone: string;
  company?: string;
  note?: string;
  status?: 'new' | 'contacted' | 'qualified' | 'won' | 'lost';
  tags?: string[];
  assigned_user_id?: string;
  next_follow_up_at?: string;
  deleted_at?: string;
  updated_at?: string;
  created_at: string;
  /** Campaign (event) the lead was captured in. */
  campaign_id?: string | null;
  /** Answers to the campaign's custom form fields, keyed by field label. */
  custom_answers?: Record<string, string>;
  /** Admin-only metadata stamped by the campaign (source, region, topic ...). */
  hidden_data?: Record<string, string>;
}

export type CampaignFieldType = 'text' | 'longtext' | 'choice';
export interface CampaignField {
  id: string;
  label: string;
  type: CampaignFieldType;
  required: boolean;
  options: string[];
}
export interface CampaignForm { fields: CampaignField[]; gate: boolean }
export interface Campaign {
  id: string;
  name: string;
  description: string;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  form: CampaignForm;
  hidden_fields: Record<string, string>;
  archived_at: string | null;
  created_at: string;
  lead_count: number;
}
/** What a visitor's card needs to show the running campaign's form. */
export interface CardLeadForm { campaign_id: string; campaign_name: string; fields: CampaignField[]; gate: boolean }
export interface CampaignInsights {
  leads: number;
  by_status: Record<string, number>;
  by_card: { card_id: string; name: string; count: number }[];
  by_day: { day: string; count: number }[];
  top_tags: { tag: string; count: number }[];
  card_views: number;
  qr_scans: number;
}

export interface Webhook {
  id: string;
  name: string;
  url: string;
  is_active: boolean;
  /** Last four characters of the signing secret. The full secret is only shown once, when it is created or rotated. */
  secret_hint: string;
  last_status: number | null;
  last_attempt_at: string | null;
  last_error: string | null;
  created_at: string;
  pending: number;
}
export interface WebhookDelivery {
  id: number;
  event: string;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
  response_status: number | null;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
}

export interface LeadActivity {
  id: string;
  lead_id: string;
  actor_user_id?: string;
  action: 'created' | 'status_changed' | 'note_updated' | 'assigned' | 'follow_up_set' | 'archived' | 'restored';
  details?: Record<string, unknown>;
  created_at: string;
}

export interface Department {
  id: string;
  organization_id?: string;
  name: string;
  created_at: string;
  employee_count?: number;
}

export interface CardEvent {
  id: string;
  organization_id?: string;
  employee_id: string;
  event_type: CardEventType;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface CompanySettings {
  card_settings?: { indexable: boolean; allowPublicQrDownload: boolean; showDirectCall: boolean; showWhatsApp: boolean };
  id: string;
  company_name: string;
  logo_url: string;
  website: string;
  primary_color: string;
  secondary_color: string;
  default_bio: string;
  default_theme?: CardTheme;
  account_mode?: 'company' | 'individual';
}

export interface AnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  totalQrScans: number;
  totalContactSaves: number;
  totalContactExchanges: number;
  totalShares: number;
  totalLinkClicks: number;
  sourceBreakdown: Record<string, number>;
  deviceBreakdown: Record<string, number>;
  eventsByDate: { date: string; views: number; interactions: number }[];
  eventsByType: Record<CardEventType, number>;
}

export interface EventTicketType {
  id: string;
  name: string;
  price_label?: string;
  badge_color?: string;
}

export interface EventItem {
  id: string;
  organization_id?: string;
  name: string;
  slug: string;
  date: string;
  venue: string;
  description: string;
  banner_url?: string;
  expected_attendees?: number;
  ticket_types: EventTicketType[];
  created_at: string;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  name: string;
  email: string;
  company?: string;
  ticket_type: string;
  ticket_code: string;
  checked_in: boolean;
  checked_in_at?: string;
  created_at: string;
}

export interface AuditLogItem {
  id: string;
  organization_id?: string;
  actor_name: string;
  actor_email: string;
  action: string;
  target_type: string;
  target_name: string;
  department_name?: string;
  ip_address?: string;
  timestamp: string;
}

export interface CustomizationRequest {
  id: string;
  department_id?: string;
  department_name: string;
  requester_name: string;
  requester_role?: string;
  request_type?: string;
  title?: string;
  field_requested?: string;
  reason: string;
  current_setting?: string;
  requested_setting?: string;
  submitted_at?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at?: string;
}
