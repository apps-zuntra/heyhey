export type CardThemeId = 
  | 'ivory' 
  | 'obsidian' 
  | 'emerald' 
  | 'indigo' 
  | 'sunset' 
  | 'frost';

export interface ThemeConfig {
  id: CardThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  previewColor: string;
  gradientPreview: string;
  bgBase: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  buttonBg: string;
  buttonText: string;
  iconBg: string;
  iconBorder: string;
  iconHover: string;
  qrBg: string;
  orbs: {
    color1: string;
    color2: string;
    color3: string;
    color4: string;
    curves: [string, string, string];
  };
}

export const THEMES: Record<CardThemeId, ThemeConfig> = {
  ivory: {
    id: 'ivory',
    name: 'Warm Ivory',
    subtitle: 'Claude Minimalist Editorial',
    isDark: false,
    previewColor: '#FAF9F5',
    gradientPreview: 'from-[#FAF9F5] via-[#F5EFE6] to-[#EFE7DC]',
    bgBase: 'bg-[#FAF9F5]',
    cardBg: 'bg-[#FFFFFF]/75 border-[#E6DFD8]',
    cardBorder: 'border-[#E6DFD8]',
    textPrimary: 'text-[#141413]',
    textSecondary: 'text-[#3D3D3A]',
    textMuted: 'text-[#8E8B82]',
    accent: '#CC785C',
    buttonBg: 'bg-[#141413] hover:bg-[#252320]',
    buttonText: 'text-[#FAF9F5]',
    iconBg: 'bg-[#FAF9F5]/90',
    iconBorder: 'border-[#EAE4DC] hover:border-[#CC785C]',
    iconHover: 'hover:bg-[#F5F0E8]',
    qrBg: 'bg-[#FFFFFF]',
    orbs: {
      color1: 'bg-[#E2856E]/25',
      color2: 'bg-[#9D88C7]/22',
      color3: 'bg-[#6BA4D6]/20',
      color4: 'bg-[#F7D8B5]/35',
      curves: ['#CC785C', '#8B74B8', '#6BA4D6'],
    },
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Dark',
    subtitle: 'Midnight Luxury Aura',
    isDark: true,
    previewColor: '#141413',
    gradientPreview: 'from-[#141413] via-[#1E1C1A] to-[#121211]',
    bgBase: 'bg-[#0E0D0C]',
    cardBg: 'bg-[#181715]/85 border-[#2E2C28]',
    cardBorder: 'border-[#2E2C28]',
    textPrimary: 'text-[#FAF9F5]',
    textSecondary: 'text-[#D5CEC5]',
    textMuted: 'text-[#8E8B82]',
    accent: '#D97706',
    buttonBg: 'bg-[#FAF9F5] hover:bg-[#EFE9DE]',
    buttonText: 'text-[#141413]',
    iconBg: 'bg-[#201F1C]/80',
    iconBorder: 'border-[#2E2C28] hover:border-[#D97706]',
    iconHover: 'hover:bg-[#2A2824]',
    qrBg: 'bg-[#FFFFFF]',
    orbs: {
      color1: 'bg-[#CC785C]/22',
      color2: 'bg-[#8B74B8]/20',
      color3: 'bg-[#3D72A4]/20',
      color4: 'bg-[#D97706]/16',
      curves: ['#D97706', '#8B74B8', '#3D72A4'],
    },
  },
  emerald: {
    id: 'emerald',
    name: 'Nordic Emerald',
    subtitle: 'British Racing Green & Sage',
    isDark: true,
    previewColor: '#0A2016',
    gradientPreview: 'from-[#0A2016] via-[#103022] to-[#081710]',
    bgBase: 'bg-[#081811]',
    cardBg: 'bg-[#0D261B]/85 border-[#1A4230]',
    cardBorder: 'border-[#1A4230]',
    textPrimary: 'text-[#ECFDF5]',
    textSecondary: 'text-[#A7F3D0]',
    textMuted: 'text-[#6EE7B7]/70',
    accent: '#10B981',
    buttonBg: 'bg-[#10B981] hover:bg-[#059669]',
    buttonText: 'text-[#062016]',
    iconBg: 'bg-[#123324]/80',
    iconBorder: 'border-[#1A4230] hover:border-[#34D399]',
    iconHover: 'hover:bg-[#184531]',
    qrBg: 'bg-[#FFFFFF]',
    orbs: {
      color1: 'bg-[#10B981]/25',
      color2: 'bg-[#059669]/22',
      color3: 'bg-[#34D399]/18',
      color4: 'bg-[#047857]/30',
      curves: ['#34D399', '#10B981', '#059669'],
    },
  },
  indigo: {
    id: 'indigo',
    name: 'Cosmic Indigo',
    subtitle: 'Stripe & Linear Midnight',
    isDark: true,
    previewColor: '#0B0F19',
    gradientPreview: 'from-[#0B0F19] via-[#131B2E] to-[#0A0D17]',
    bgBase: 'bg-[#090D16]',
    cardBg: 'bg-[#111827]/85 border-[#1F2937]',
    cardBorder: 'border-[#1F2937]',
    textPrimary: 'text-[#F8FAFC]',
    textSecondary: 'text-[#CBD5E1]',
    textMuted: 'text-[#94A3B8]',
    accent: '#6366F1',
    buttonBg: 'bg-[#6366F1] hover:bg-[#4F46E5]',
    buttonText: 'text-[#FFFFFF]',
    iconBg: 'bg-[#1E293B]/80',
    iconBorder: 'border-[#334155] hover:border-[#6366F1]',
    iconHover: 'hover:bg-[#334155]',
    qrBg: 'bg-[#FFFFFF]',
    orbs: {
      color1: 'bg-[#6366F1]/28',
      color2: 'bg-[#8B5CF6]/22',
      color3: 'bg-[#3B82F6]/24',
      color4: 'bg-[#4338CA]/30',
      curves: ['#818CF8', '#6366F1', '#3B82F6'],
    },
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Amber',
    subtitle: 'Tuscan Coral & Golden Glow',
    isDark: true,
    previewColor: '#1A1016',
    gradientPreview: 'from-[#1A1016] via-[#2A1622] to-[#140A10]',
    bgBase: 'bg-[#140A10]',
    cardBg: 'bg-[#22121C]/85 border-[#3E1E31]',
    cardBorder: 'border-[#3E1E31]',
    textPrimary: 'text-[#FFF7ED]',
    textSecondary: 'text-[#FED7AA]',
    textMuted: 'text-[#FB923C]/75',
    accent: '#F97316',
    buttonBg: 'bg-[#F97316] hover:bg-[#EA580C]',
    buttonText: 'text-[#FFFFFF]',
    iconBg: 'bg-[#2E1825]/80',
    iconBorder: 'border-[#3E1E31] hover:border-[#F97316]',
    iconHover: 'hover:bg-[#3B1F30]',
    qrBg: 'bg-[#FFFFFF]',
    orbs: {
      color1: 'bg-[#F97316]/28',
      color2: 'bg-[#EC4899]/22',
      color3: 'bg-[#E11D48]/22',
      color4: 'bg-[#F59E0B]/26',
      curves: ['#FB923C', '#F43F5E', '#F59E0B'],
    },
  },
  frost: {
    id: 'frost',
    name: 'Frost Minimal',
    subtitle: 'Silicon Silver & Icy Slate',
    isDark: false,
    previewColor: '#F1F5F9',
    gradientPreview: 'from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0]',
    bgBase: 'bg-[#F8FAFC]',
    cardBg: 'bg-[#FFFFFF]/85 border-[#CBD5E1]',
    cardBorder: 'border-[#CBD5E1]',
    textPrimary: 'text-[#0F172A]',
    textSecondary: 'text-[#334155]',
    textMuted: 'text-[#64748B]',
    accent: '#0284C7',
    buttonBg: 'bg-[#0F172A] hover:bg-[#1E293B]',
    buttonText: 'text-[#F8FAFC]',
    iconBg: 'bg-[#FFFFFF]/90',
    iconBorder: 'border-[#E2E8F0] hover:border-[#0284C7]',
    iconHover: 'hover:bg-[#F1F5F9]',
    qrBg: 'bg-[#FFFFFF]',
    orbs: {
      color1: 'bg-[#38BDF8]/22',
      color2: 'bg-[#818CF8]/18',
      color3: 'bg-[#94A3B8]/20',
      color4: 'bg-[#BAE6FD]/32',
      curves: ['#38BDF8', '#818CF8', '#64748B'],
    },
  },
};

export function resolveTheme(themeInput?: string): ThemeConfig {
  if (!themeInput) return THEMES.ivory;
  const normalized = themeInput.toLowerCase();
  if (normalized === 'light') return THEMES.ivory;
  if (normalized === 'dark') return THEMES.obsidian;
  if (THEMES[normalized as CardThemeId]) {
    return THEMES[normalized as CardThemeId];
  }
  return THEMES.ivory;
}
