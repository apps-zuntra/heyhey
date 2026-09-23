import { Employee, Department, CardEvent, CompanySettings, CardEventType, AnalyticsSummary, LeadContact, ChannelVisibility } from '../types';
import { supabase, isSupabaseConfigured } from './supabase';

const STORAGE_KEYS = {
  SETTINGS: 'zuntra_company_settings',
  DEPARTMENTS: 'zuntra_departments',
  EMPLOYEES: 'zuntra_employees',
  EVENTS: 'zuntra_card_events',
  VISIBILITY: 'zuntra_channel_visibilities',
};

export const INITIAL_COMPANY_SETTINGS: CompanySettings = {
  id: 'a0000000-0000-0000-0000-000000000001',
  company_name: 'Zuntra Digital',
  logo_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop',
  website: 'https://zuntradigital.com',
  primary_color: '#CC785C',
  secondary_color: '#D97706',
  default_bio: 'Engineering high-impact AI systems, resilient cloud platforms, and modern enterprise software.',
  default_theme: 'ivory',
};

export const INITIAL_ANALYTICS: AnalyticsSummary = {
  totalViews: 0,
  totalQrScans: 0,
  totalContactSaves: 0,
  totalShares: 0,
  totalLinkClicks: 0,
  eventsByDate: [],
  eventsByType: {
    view: 0,
    qr_scan: 0,
    save_contact: 0,
    exchange_contact: 0,
    share: 0,
    email_click: 0,
    phone_click: 0,
    linkedin_click: 0,
    website_click: 0,
    calendar_click: 0,
  },
};

const INITIAL_DEPARTMENTS: Department[] = [
  { id: 'b0000000-0000-0000-0000-000000000001', name: 'Engineering', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000002', name: 'Product & Design', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000003', name: 'Go-To-Market & Sales', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000004', name: 'Operations & Strategy', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
];

const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    employee_id: 'ZD-1001',
    full_name: 'Praneeth Sivala',
    slug: 'praneeth-sivala',
    profile_photo_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop',
    job_title: 'Forward Deployed Engineer',
    department_id: 'b0000000-0000-0000-0000-000000000001',
    bio: 'Architecting resilient distributed systems, mission-critical AI pipelines, and high-throughput cloud infrastructure at Zuntra Digital.',
    email: 'praneeth.sivala@zuntradigital.com',
    phone: '+1 (415) 890-4210',
    linkedin_url: 'https://linkedin.com/in/praneeth-sivala',
    website_url: 'https://zuntradigital.com/team/praneeth',
    whatsapp_number: '+14158904210',
    calendar_url: 'https://cal.com/praneeth-sivala',
    theme_preference: 'light',
    location: 'San Francisco, CA',
    is_active: true,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000002',
    employee_id: 'ZD-1002',
    full_name: 'Elena Rostova',
    slug: 'elena-rostova',
    profile_photo_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop',
    job_title: 'Head of Product Architecture',
    department_id: 'b0000000-0000-0000-0000-000000000002',
    bio: 'Leading human-centered software architecture, design systems, and developer ergonomics across global enterprise products.',
    email: 'elena.rostova@zuntradigital.com',
    phone: '+1 (415) 890-4211',
    linkedin_url: 'https://linkedin.com/in/elena-rostova',
    website_url: 'https://zuntradigital.com',
    whatsapp_number: '+14158904211',
    location: 'New York, NY',
    is_active: true,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000003',
    employee_id: 'ZD-1003',
    full_name: 'Marcus Vance',
    slug: 'marcus-vance',
    profile_photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop',
    job_title: 'VP of Enterprise Partnerships',
    department_id: 'b0000000-0000-0000-0000-000000000003',
    bio: 'Advising Fortune 500 leadership on AI transformation, modern data infrastructure, and strategic digital capabilities.',
    email: 'marcus.vance@zuntradigital.com',
    phone: '+1 (415) 890-4212',
    linkedin_url: 'https://linkedin.com/in/marcus-vance',
    website_url: 'https://zuntradigital.com',
    whatsapp_number: '+14158904212',
    location: 'London, UK',
    is_active: true,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000004',
    employee_id: 'ZD-1004',
    full_name: 'Aisha Al-Mansoor',
    slug: 'aisha-al-mansoor',
    profile_photo_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=600&auto=format&fit=crop',
    job_title: 'Director of Strategic Operations',
    department_id: 'b0000000-0000-0000-0000-000000000004',
    bio: 'Scaling organizational infrastructure, cross-continental engineering operations, and enterprise customer success programs.',
    email: 'aisha.almansoor@zuntradigital.com',
    phone: '+1 (415) 890-4214',
    linkedin_url: 'https://linkedin.com/in/aisha-almansoor',
    website_url: 'https://zuntradigital.com',
    whatsapp_number: '+14158904214',
    location: 'Dubai, UAE',
    is_active: false, // Intentionally deactivated to test inactive state
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  }
];

// Helper: Seed mock events for realistic analytics
function generateInitialEvents(): CardEvent[] {
  const events: CardEvent[] = [];
  const employeeIds = INITIAL_EMPLOYEES.map(e => e.id);

  // Generate 80 events spread over the last 30 days
  for (let i = 0; i < 95; i++) {
    const randomDaysAgo = Math.floor(Math.random() * 28);
    const date = new Date(Date.now() - randomDaysAgo * 86400000 - Math.random() * 36000000);
    const empId = employeeIds[Math.floor(Math.random() * employeeIds.length)];
    // Weight towards 'view' and 'qr_scan'
    const typeRoll = Math.random();
    let type: CardEventType = 'view';
    if (typeRoll < 0.45) type = 'view';
    else if (typeRoll < 0.65) type = 'qr_scan';
    else if (typeRoll < 0.78) type = 'save_contact';
    else if (typeRoll < 0.88) type = 'share';
    else if (typeRoll < 0.94) type = 'email_click';
    else type = 'linkedin_click';

    events.push({
      id: `ev-${i + 1}`,
      employee_id: empId,
      event_type: type,
      created_at: date.toISOString(),
      metadata: { referrer: 'direct', platform: 'mobile' }
    });
  }

  // Pre-seed 3 realistic captured leads
  events.unshift(
    {
      id: 'lead-seed-1',
      employee_id: INITIAL_EMPLOYEES[0].id, // Praneeth
      event_type: 'exchange_contact',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      metadata: {
        name: 'Arjun Mehta',
        email: 'arjun.mehta@nexusventures.ai',
        phone: '+1 (650) 412-9981',
        company: 'Nexus AI Ventures',
        note: 'Met at SF AI Builders Summit. Interested in Zuntra enterprise infrastructure deployment.',
      }
    },
    {
      id: 'lead-seed-2',
      employee_id: INITIAL_EMPLOYEES[0].id, // Praneeth
      event_type: 'exchange_contact',
      created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
      metadata: {
        name: 'Samantha Vance',
        email: 'samantha.v@cloudscale.io',
        phone: '+1 (415) 233-8871',
        company: 'CloudScale Technologies',
        note: 'Discussed high-throughput inference caching pipelines.',
      }
    },
    {
      id: 'lead-seed-3',
      employee_id: INITIAL_EMPLOYEES[1].id, // Elena
      event_type: 'exchange_contact',
      created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
      metadata: {
        name: 'Oliver Thorne',
        email: 'oliver@thornefintech.co.uk',
        phone: '+44 20 7946 0912',
        company: 'Thorne Fintech Partners',
        note: 'Looking for a product design architecture review for their London team.',
      }
    }
  );

  return events;
}

// Local Storage helpers
function getLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function setLocal<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error('LocalStorage write failed:', err);
  }
}

// Initialize store if empty
export function initStore() {
  if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
    setLocal(STORAGE_KEYS.SETTINGS, INITIAL_COMPANY_SETTINGS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.DEPARTMENTS)) {
    setLocal(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.EMPLOYEES)) {
    setLocal(STORAGE_KEYS.EMPLOYEES, []);
  }
  if (!localStorage.getItem(STORAGE_KEYS.EVENTS)) {
    setLocal(STORAGE_KEYS.EVENTS, generateInitialEvents());
  }
}

// ============================================================================
// DATA STORE REPOSITORY API
// ============================================================================

export const dataStore = {
  // --- Company Settings ---
  async getCompanySettings(): Promise<CompanySettings> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('company_settings').select('*').limit(1).single();
      if (!error && data) return data;
    }
    return getLocal<CompanySettings>(STORAGE_KEYS.SETTINGS, INITIAL_COMPANY_SETTINGS);
  },

  async updateCompanySettings(updates: Partial<CompanySettings>): Promise<CompanySettings> {
    if (isSupabaseConfigured && supabase) {
      const current = await this.getCompanySettings();
      const { data, error } = await supabase
        .from('company_settings')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', current.id)
        .select()
        .single();
      if (!error && data) return data;
    }
    const current = getLocal<CompanySettings>(STORAGE_KEYS.SETTINGS, INITIAL_COMPANY_SETTINGS);
    const updated = { ...current, ...updates };
    setLocal(STORAGE_KEYS.SETTINGS, updated);
    return updated;
  },

  // --- Departments ---
  async getDepartments(): Promise<Department[]> {
    let depts: Department[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('departments').select('*').order('name');
      if (!error && data) {
        depts = data;
      }
    }
    if (depts.length === 0 && (!isSupabaseConfigured || !supabase)) {
      depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    }

    // Determine employee counts per department without recursively calling getEmployees()
    let empDeptIds: string[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('employees').select('department_id');
      if (!error && data) {
        empDeptIds = (data as { department_id: string }[]).map(e => e.department_id);
      }
    } else {
      const localEmps = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, []);
      empDeptIds = localEmps.map(e => e.department_id);
    }

    return depts.map((d: Department) => ({
      ...d,
      employee_count: empDeptIds.filter(id => id === d.id).length
    }));
  },

  async createDepartment(name: string): Promise<Department> {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Department name cannot be empty');

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('departments')
        .insert([{ name: trimmed }])
        .select()
        .single();
      if (!error && data) return data;
      if (error) throw new Error(error.message);
    }

    const depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    if (depts.some(d => d.name.toLowerCase() === trimmed.toLowerCase())) {
      throw new Error('Department already exists');
    }
    const newDept: Department = {
      id: `dept-${Date.now()}`,
      name: trimmed,
      created_at: new Date().toISOString(),
      employee_count: 0
    };
    depts.push(newDept);
    setLocal(STORAGE_KEYS.DEPARTMENTS, depts);
    return newDept;
  },

  async deleteDepartment(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('departments').delete().eq('id', id);
    }
    const depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    setLocal(STORAGE_KEYS.DEPARTMENTS, depts.filter(d => d.id !== id));
  },

  // --- Employees ---
  async getEmployees(): Promise<Employee[]> {
    let list: Employee[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('employees').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        list = data;
      }
    } else {
      list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, []);
    }

    // Resolve department names without circular getDepartments()
    let depts: { id: string; name: string }[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('departments').select('id, name');
      if (data) depts = data;
    } else {
      depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    }
    const deptMap = new Map(depts.map(d => [d.id, d.name]));
    const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});

    return list.map(emp => ({
      ...emp,
      channel_visibility: emp.channel_visibility || visMap[emp.id] || visMap[emp.slug] || undefined,
      department_name: deptMap.get(emp.department_id) || 'General'
    }));
  },

  async getEmployeeBySlug(slug: string): Promise<Employee | null> {
    const normalized = slug.trim().toLowerCase();
    let emp: Employee | null = null;
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('slug', normalized)
        .maybeSingle();
      if (!error && data) {
        emp = data;
      }
    } else {
      const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, []);
      emp = list.find(e => e.slug.toLowerCase() === normalized) || null;
    }

    if (!emp) return null;

    let depts: { id: string; name: string }[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('departments').select('id, name');
      if (data) depts = data;
    } else {
      depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    }
    const dept = depts.find(d => d.id === emp.department_id);
    const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
    const resolvedVis = emp.channel_visibility || visMap[emp.id] || visMap[emp.slug] || undefined;
    return { 
      ...emp, 
      channel_visibility: resolvedVis,
      department_name: dept?.name || 'General' 
    };
  },

  async createEmployee(employeeData: Omit<Employee, 'id' | 'created_at' | 'updated_at'>): Promise<Employee> {
    // Validate uniqueness of slug
    const existing = await this.getEmployeeBySlug(employeeData.slug);
    if (existing) {
      throw new Error(`The card URL slug "${employeeData.slug}" is already taken. Please choose another.`);
    }

    if (isSupabaseConfigured && supabase) {
      const insertPayload = {
        ...employeeData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      let { data, error } = await supabase
        .from('employees')
        .insert([insertPayload])
        .select()
        .single();

      // Gracefully handle if channel_visibility column is not yet in Supabase schema cache
      if (error && error.message.includes('channel_visibility')) {
        console.warn('Supabase employees table missing channel_visibility column, saving with fallback storage...');
        const { channel_visibility, ...payloadWithoutCol } = insertPayload;
        const retryResult = await supabase
          .from('employees')
          .insert([payloadWithoutCol])
          .select()
          .single();

        if (!retryResult.error && retryResult.data) {
          if (employeeData.channel_visibility) {
            const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
            visMap[retryResult.data.id] = employeeData.channel_visibility;
            visMap[retryResult.data.slug] = employeeData.channel_visibility;
            setLocal(STORAGE_KEYS.VISIBILITY, visMap);
          }
          return {
            ...retryResult.data,
            channel_visibility: employeeData.channel_visibility
          };
        }
        error = retryResult.error;
      }

      if (!error && data) {
        if (employeeData.channel_visibility) {
          const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
          visMap[data.id] = employeeData.channel_visibility;
          visMap[data.slug] = employeeData.channel_visibility;
          setLocal(STORAGE_KEYS.VISIBILITY, visMap);
        }
        return data;
      }
      if (error) throw new Error(error.message);
    }

    const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, []);
    const newEmp: Employee = {
      ...employeeData,
      id: `emp-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    list.unshift(newEmp);
    setLocal(STORAGE_KEYS.EMPLOYEES, list);
    if (employeeData.channel_visibility) {
      const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
      visMap[newEmp.id] = employeeData.channel_visibility;
      visMap[newEmp.slug] = employeeData.channel_visibility;
      setLocal(STORAGE_KEYS.VISIBILITY, visMap);
    }
    return newEmp;
  },

  async updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee> {
    if (updates.slug) {
      const slugCheck = await this.getEmployeeBySlug(updates.slug);
      if (slugCheck && slugCheck.id !== id) {
        throw new Error(`The card URL slug "${updates.slug}" is already in use by another card.`);
      }
    }

    if (isSupabaseConfigured && supabase) {
      const updatePayload = {
        ...updates,
        updated_at: new Date().toISOString()
      };

      let { data, error } = await supabase
        .from('employees')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      // Gracefully handle if channel_visibility column is not yet in Supabase schema cache
      if (error && error.message.includes('channel_visibility')) {
        console.warn('Supabase employees table missing channel_visibility column, updating with fallback storage...');
        const { channel_visibility, ...payloadWithoutCol } = updatePayload;
        const retryResult = await supabase
          .from('employees')
          .update(payloadWithoutCol)
          .eq('id', id)
          .select()
          .single();

        if (!retryResult.error && retryResult.data) {
          if (updates.channel_visibility) {
            const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
            visMap[id] = updates.channel_visibility;
            visMap[retryResult.data.slug] = updates.channel_visibility;
            setLocal(STORAGE_KEYS.VISIBILITY, visMap);
          }
          return {
            ...retryResult.data,
            channel_visibility: updates.channel_visibility
          };
        }
        error = retryResult.error;
      }

      if (!error && data) {
        if (updates.channel_visibility) {
          const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
          visMap[id] = updates.channel_visibility;
          visMap[data.slug] = updates.channel_visibility;
          setLocal(STORAGE_KEYS.VISIBILITY, visMap);
        }
        return data;
      }
      if (error) throw new Error(error.message);
    }

    const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, []);
    const index = list.findIndex(e => e.id === id);
    if (index === -1) throw new Error('Employee not found');
    const updated = {
      ...list[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    list[index] = updated;
    setLocal(STORAGE_KEYS.EMPLOYEES, list);
    if (updates.channel_visibility) {
      const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
      visMap[id] = updates.channel_visibility;
      visMap[updated.slug] = updates.channel_visibility;
      setLocal(STORAGE_KEYS.VISIBILITY, visMap);
    }
    return updated;
  },

  async deleteEmployee(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('employees').delete().eq('id', id);
    }
    const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, []);
    setLocal(STORAGE_KEYS.EMPLOYEES, list.filter(e => e.id !== id));
    const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
    delete visMap[id];
    setLocal(STORAGE_KEYS.VISIBILITY, visMap);
  },

  // --- Card Events & Analytics ---
  async logEvent(employeeId: string, eventType: CardEventType, metadata: Record<string, unknown> = {}): Promise<void> {
    // Avoid double counting views in rapid succession
    if (eventType === 'view') {
      const sessionKey = `viewed_${employeeId}`;
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, '1');
    }

    const eventRecord: CardEvent = {
      id: `ev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      employee_id: employeeId,
      event_type: eventType,
      created_at: new Date().toISOString(),
      metadata
    };

    if (isSupabaseConfigured && supabase) {
      supabase.from('card_events').insert([{
        employee_id: employeeId,
        event_type: eventType,
        metadata
      }]).then();
    }

    const events = getLocal<CardEvent[]>(STORAGE_KEYS.EVENTS, []);
    events.push(eventRecord);
    setLocal(STORAGE_KEYS.EVENTS, events);
  },

  // --- Lead Capture / Two-Way Contact Exchange ---
  async exchangeContact(employeeId: string, leadData: Omit<LeadContact, 'id' | 'created_at'>): Promise<void> {
    const eventRecord: CardEvent = {
      id: `lead-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      employee_id: employeeId,
      event_type: 'exchange_contact',
      created_at: new Date().toISOString(),
      metadata: {
        ...leadData,
      }
    };

    if (isSupabaseConfigured && supabase) {
      // Insert to leads table
      supabase.from('leads').insert([{
        employee_id: employeeId,
        full_name: leadData.name,
        email: leadData.email,
        phone: leadData.phone || '',
        company: leadData.company || '',
        note: leadData.note || ''
      }]).then();

      // Also log event
      supabase.from('card_events').insert([{
        employee_id: employeeId,
        event_type: 'exchange_contact',
        metadata: leadData
      }]).then();
    }

    const events = getLocal<CardEvent[]>(STORAGE_KEYS.EVENTS, []);
    events.unshift(eventRecord);
    setLocal(STORAGE_KEYS.EVENTS, events);
  },

  async getLeads(): Promise<LeadContact[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) {
        const { data: emps } = await supabase.from('employees').select('id, full_name');
        const empMap = new Map((emps || []).map((e: { id: string; full_name: string }) => [e.id, e.full_name]));
        return data.map((l: any) => ({
          id: l.id,
          employee_id: l.employee_id,
          employee_name: empMap.get(l.employee_id) || 'Employee',
          name: l.full_name || l.name || 'Anonymous Contact',
          email: l.email || '',
          phone: l.phone || '',
          company: l.company || '',
          note: l.note || '',
          created_at: l.created_at,
        }));
      }
    }

    const events = await this.getEvents();
    let empList: { id: string; full_name: string }[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('employees').select('id, full_name');
      if (data) empList = data;
    } else {
      empList = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, []);
    }
    const empMap = new Map(empList.map(e => [e.id, e.full_name]));

    const leadEvents = events.filter(e => e.event_type === 'exchange_contact' && e.metadata);

    return leadEvents.map(e => {
      const meta = (e.metadata || {}) as Record<string, string>;
      return {
        id: e.id,
        employee_id: e.employee_id,
        employee_name: empMap.get(e.employee_id) || 'Employee',
        name: meta.name || 'Anonymous Contact',
        email: meta.email || '',
        phone: meta.phone || '',
        company: meta.company || '',
        note: meta.note || '',
        created_at: e.created_at,
      };
    });
  },

  async getEvents(): Promise<CardEvent[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('card_events').select('*').order('created_at', { ascending: false });
      if (!error && data) return data;
    }
    return getLocal<CardEvent[]>(STORAGE_KEYS.EVENTS, []);
  },

  async getAnalytics(timeframe: '7d' | '30d' | '90d' | 'all' = '30d', employeeId?: string): Promise<AnalyticsSummary> {
    const allEvents = await this.getEvents();
    
    // Filter by employee if requested
    let filtered = employeeId ? allEvents.filter(e => e.employee_id === employeeId) : allEvents;

    // Filter by timeframe
    const now = Date.now();
    if (timeframe !== 'all') {
      const days = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;
      const cutoff = now - (days * 86400000);
      filtered = filtered.filter(e => new Date(e.created_at).getTime() >= cutoff);
    }

    const eventsByType: Record<CardEventType, number> = {
      view: 0,
      qr_scan: 0,
      save_contact: 0,
      exchange_contact: 0,
      share: 0,
      email_click: 0,
      phone_click: 0,
      linkedin_click: 0,
      website_click: 0,
      calendar_click: 0,
    };

    filtered.forEach(e => {
      if (eventsByType[e.event_type] !== undefined) {
        eventsByType[e.event_type]++;
      }
    });

    const totalViews = eventsByType.view;
    const totalQrScans = eventsByType.qr_scan;
    const totalContactSaves = eventsByType.save_contact;
    const totalShares = eventsByType.share;
    const totalLinkClicks = 
      eventsByType.email_click + 
      eventsByType.phone_click + 
      eventsByType.linkedin_click + 
      eventsByType.website_click +
      eventsByType.calendar_click;

    // Group by Date for timeline
    const dateMap = new Map<string, { views: number; interactions: number }>();
    const daysCount = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 14;
    
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dateMap.set(key, { views: 0, interactions: 0 });
    }

    filtered.forEach(e => {
      const key = new Date(e.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (dateMap.has(key)) {
        const item = dateMap.get(key)!;
        if (e.event_type === 'view') {
          item.views++;
        } else {
          item.interactions++;
        }
      }
    });

    const eventsByDate = Array.from(dateMap.entries()).map(([date, counts]) => ({
      date,
      views: counts.views,
      interactions: counts.interactions,
    }));

    return {
      totalViews,
      totalQrScans,
      totalContactSaves,
      totalShares,
      totalLinkClicks,
      eventsByDate,
      eventsByType,
    };
  }
};
