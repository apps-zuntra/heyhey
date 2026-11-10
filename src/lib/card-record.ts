import type { Employee } from '../types';

type RecordData = Record<string, any>;
const contacts = { email: 'email', phone: 'phone', linkedin: 'linkedin_url', website: 'website_url', whatsapp: 'whatsapp_number', calendar: 'calendar_url' } as const;
const detailKeys = ['employee_id', 'company_name', 'card_type', 'department_id', 'location', 'artwork_settings', 'accent_color', 'instagram_url', 'custom_links', 'event_details', 'product_details', 'creator_details'] as const;

/** Supports both the original Employee rows and the custom-RPC card schema. */
export function employeeFromRecord(row: RecordData): Employee {
  const meta = row.meta && typeof row.meta === 'object' ? row.meta : {};
  const result: RecordData = { ...row };
  for (const key of detailKeys) result[key] = row[key] ?? meta[key];
  Object.assign(result, {
    id: row.id, organization_id: row.organization_id ?? row.org_id,
    employee_id: result.employee_id ?? '', full_name: row.full_name ?? row.name ?? '',
    job_title: row.job_title ?? row.title ?? '', slug: row.slug ?? '',
    profile_photo_url: row.profile_photo_url ?? row.avatar_url ?? '', cover_photo_url: row.cover_photo_url ?? row.cover_url ?? '',
    department_id: result.department_id ?? '', department_name: row.department_name ?? row.department ?? '',
    bio: row.bio ?? '', location: result.location ?? '',
    card_template: row.card_template ?? (row.template_id === 'business' ? 'minimal' : row.template_id) ?? 'minimal',
    theme_preference: row.theme_preference ?? row.theme ?? 'ivory',
    is_active: row.is_active ?? true, channel_visibility: { ...row.channel_visibility },
    created_at: row.created_at ?? '', updated_at: row.updated_at ?? '',
  });
  for (const [type, field] of Object.entries(contacts)) {
    const channel = Array.isArray(row.channels) ? row.channels.find((c: RecordData) => c.type === type) : undefined;
    result[field] = row[field] ?? channel?.value ?? '';
    if (channel) result.channel_visibility[type] = channel.hidden !== true;
  }
  return result as Employee;
}

/** Explicit public metadata only: private contact values belong exclusively in channels. */
export function employeeToRecord(employee: Partial<Employee>, previous?: RecordData): RecordData {
  const merged = { ...(previous ? employeeFromRecord(previous) : {}), ...employee } as Partial<Employee>;
  const meta: RecordData = {};
  for (const key of detailKeys) if (merged[key] !== undefined) meta[key] = merged[key];
  const visibility = { ...(previous ? employeeFromRecord(previous).channel_visibility : {}), ...employee.channel_visibility };
  return {
    ...employee,
    name: merged.full_name, title: merged.job_title, avatar_url: merged.profile_photo_url,
    cover_url: merged.cover_photo_url, department: merged.department_name ?? '',
    template_id: merged.card_template ?? 'minimal', theme: merged.theme_preference ?? 'ivory', meta,
    channels: Object.entries(contacts).map(([type, field]) => ({ type, value: merged[field] ?? '', hidden: visibility[type as keyof typeof visibility] === false })),
  };
}
