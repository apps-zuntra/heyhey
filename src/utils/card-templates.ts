import { CardTemplateId, CardTheme } from '../types';
import {
  BookOpen,
  Building2,
  CreditCard,
  Droplet,
  LayoutGrid,
  Type,
  CircleDot,
  Contrast,
  FileText,
  Flower2,
  Landmark,
  Leaf,
  Lightbulb,
  MapPin,
  Moon,
  Palette,
  PanelTop,
  QrCode,
  PenTool,
  RectangleHorizontal,
  Rows3,
  Ruler,
  Signal,
  Sparkles,
  Ticket,
  UserRound,
  Waves,
  Zap,
  type LucideIcon,
} from 'lucide-react';
export interface CardTemplateDefinition {id:CardTemplateId;name:string;category:'professional'|'sales'|'creative'|'events'|'local';tagline:string;defaultTheme:CardTheme;features:string[];icon:LucideIcon}
export const COVER_STORY_CARD_TEMPLATE: CardTemplateDefinition = {
  id: 'cover_story',
  name: 'Cover Story',
  category: 'professional',
  tagline: 'An image-led profile with an overlapping portrait, brand plate, open contact list and one clear share action.',
  defaultTheme: 'ivory',
  features: ['Large cover photo', 'Portrait + logo plate', 'Open contact rows', 'Full-width share action'],
  icon: PanelTop,
};
export const NEW_CARD_TEMPLATES: CardTemplateDefinition[] = [
 {id:'portrait',name:'Portrait',category:'professional',tagline:'A generous portrait, centered introduction and balanced contact buttons.',defaultTheme:'ivory',features:['Large portrait','Centered identity','Two-column contact links'],icon:UserRound},
 {id:'linen',name:'Linen',category:'professional',tagline:'A warm, understated calling card with serif type and a fine frame.',defaultTheme:'ivory',features:['Paper palette','Serif heading','Fine border details'],icon:FileText},
 {id:'folio',name:'Folio',category:'creative',tagline:'An oversized name and an asymmetric portrait for a personal editorial feel.',defaultTheme:'frost',features:['Asymmetric portrait','Large typography','Numbered sections'],icon:BookOpen},
 {id:'signal',name:'Signal',category:'creative',tagline:'Confident typography, a graphic cover and crisp rectangular actions.',defaultTheme:'indigo',features:['Graphic cover','Bold name','Square geometry'],icon:Signal},
 {id:'botanical',name:'Botanical',category:'local',tagline:'Soft arches and an organic composition with your brand accent.',defaultTheme:'emerald',features:['Arched portrait','Organic cover','Rounded contact rows'],icon:Flower2},
 {id:'compact',name:'Compact',category:'professional',tagline:'A concise introduction with a small portrait and streamlined contact links.',defaultTheme:'ivory',features:['Short header','Compact identity','Space-efficient layout'],icon:Rows3},
 {id:'monochrome',name:'Monochrome',category:'professional',tagline:'A precise black-and-white identity with sharp geometry and quiet contrast.',defaultTheme:'frost',features:['Graphic contrast','Square portrait','Crisp contact rows'],icon:Contrast},
 {id:'atelier',name:'Atelier',category:'creative',tagline:'A warm studio profile with expressive type and a confident portrait.',defaultTheme:'ivory',features:['Studio identity','Editorial serif','Soft portrait frame'],icon:Palette},
 {id:'ledger',name:'Ledger',category:'professional',tagline:'A composed, paper-led layout for finance, law and advisory practices.',defaultTheme:'ivory',features:['Framed masthead','Refined typography','Ruled contact list'],icon:Landmark},
 {id:'blueprint',name:'Blueprint',category:'professional',tagline:'A technical grid and structured hierarchy for architects and engineers.',defaultTheme:'frost',features:['Drafting grid','Measured spacing','Technical palette'],icon:Ruler},
 {id:'terracotta',name:'Terracotta',category:'creative',tagline:'Sculptural curves and earthy color for makers, spaces and hospitality.',defaultTheme:'ivory',features:['Arched portrait','Clay palette','Organic silhouette'],icon:Leaf},
 {id:'coastal',name:'Coastal',category:'local',tagline:'A full-bleed portrait with a rounded sheet rising over it for independent services.',defaultTheme:'frost',features:['Full-bleed portrait','Rounded sheet','Quick contact row'],icon:Waves},
 {id:'noir',name:'Noir',category:'professional',tagline:'A cinematic full-bleed portrait that fades into dark paper, with warm metal accents.',defaultTheme:'obsidian',features:['Full-bleed portrait','Name on photo','Warm accent'],icon:Moon},
 {id:'glass',name:'Glass',category:'sales',tagline:'A full-bleed portrait with a frosted glass panel holding your name.',defaultTheme:'frost',features:['Full-bleed portrait','Frosted panel','Quick contact row'],icon:PanelTop},
];

export const CONNECTION_CARD_TEMPLATES: CardTemplateDefinition[] = [
  { id: 'scan_share', name: 'Scan & Share', category: 'professional', tagline: 'A full-cover introduction with an overlapping portrait. Pull the card down to reveal your QR code.', defaultTheme: 'ivory', features: ['Pull down for QR', 'Rounded share button'], icon: QrCode },
  { id: 'connect', name: 'Connect', category: 'professional', tagline: 'A wide cover, overlapping portrait and company logo. Your details, clearly presented.', defaultTheme: 'ivory', features: ['Cover + portrait + logo', 'Simple contact rows'], icon: UserRound },
  { id: 'photo', name: 'Photo', category: 'creative', tagline: 'A full-width photograph, a clear introduction and easy ways to get in touch.', defaultTheme: 'ivory', features: ['Full-width photograph', 'Brand-colored icons'], icon: BookOpen },
  { id: 'profile', name: 'Profile', category: 'professional', tagline: 'A tall cover, round portrait and logo tile, captioned contact rows and a Share bar. Pull down for your QR.', defaultTheme: 'ivory', features: ['Tall cover', 'Logo tile', 'Captioned rows', 'Share bar'], icon: UserRound },
  { id: 'centered', name: 'Centered', category: 'professional', tagline: 'Cover photo, a centred portrait and your logo beside it, with everything on a tinted page.', defaultTheme: 'ivory', features: ['Centred portrait', 'Logo beside it', 'Tinted page'], icon: UserRound },
  { id: 'colorblock', name: 'Colour Block', category: 'professional', tagline: 'No cover photo needed: a solid header in your colour with your portrait and logo.', defaultTheme: 'ivory', features: ['Solid colour header', 'Portrait + logo', 'Tinted page'], icon: RectangleHorizontal },
  { id: 'company_card', name: 'Company', category: 'professional', tagline: 'Put your company first with a branded cover and a prominent logo.', defaultTheme: 'ivory', features: ['Prominent company logo', 'Clean white canvas'], icon: Building2 },
];

/** Five structurally different layouts: each has its own markup, not just its own palette. */
export const SHOWPIECE_CARD_TEMPLATES: CardTemplateDefinition[] = [
  { id: 'classic', name: 'Classic', category: 'professional', tagline: 'A colour banner, round headshot and logo, a Save Contact button and a clean stack of link cards. Light or dark.', defaultTheme: 'ivory', features: ['Colour banner', 'Headshot + logo', 'Link cards', 'Light / dark'], icon: RectangleHorizontal },
  { id: 'poster', name: 'Poster', category: 'creative', tagline: 'Your name in giant type on a block of your colour, with a tilted portrait sticker.', defaultTheme: 'indigo', features: ['Giant name', 'Portrait sticker', 'Pill links'], icon: Type },
  { id: 'bento', name: 'Bento', category: 'creative', tagline: 'A tile grid: big portrait, one-tap save, and each contact as its own tile.', defaultTheme: 'frost', features: ['Tile grid', 'Portrait hero tile', 'Scan tile'], icon: LayoutGrid },
  { id: 'aura', name: 'Aura', category: 'professional', tagline: 'A dark canvas that glows in your colour, with frosted glass buttons.', defaultTheme: 'obsidian', features: ['Glow in your colour', 'Glass buttons', 'Round portrait'], icon: Sparkles },
  { id: 'credit', name: 'Business Card', category: 'professional', tagline: 'A real business card with your QR on it, then your details underneath.', defaultTheme: 'ivory', features: ['Card on a table', 'QR on the card', 'Tinted detail rows'], icon: CreditCard },
  { id: 'vivid', name: 'Vivid', category: 'sales', tagline: 'The whole page is your colour, with big white buttons for every way to reach you.', defaultTheme: 'sunset', features: ['Full-colour page', 'Big pill buttons', 'Round portrait'], icon: Droplet },
];

export const TEMPLATES_CATALOG: CardTemplateDefinition[] = [
  COVER_STORY_CARD_TEMPLATE,
  ...SHOWPIECE_CARD_TEMPLATES,
  ...CONNECTION_CARD_TEMPLATES,
  ...NEW_CARD_TEMPLATES,
  {
    id: 'minimal',
    name: 'Aurora Classic',
    category: 'professional',
    tagline: 'Preserved Flagship — Centered portrait, glowing aurora, and quick action dock.',
    defaultTheme: 'ivory',
    features: ['Centered Avatar', 'Soft Ambient Glow', 'Side-by-side CTA Pills', 'Prominent QR Code'],
    icon: CircleDot,
  },
  {
    id: 'banner',
    name: 'Signature Banner',
    category: 'professional',
    tagline: 'Brand cover photograph with overlapping portrait and clean contact rows.',
    defaultTheme: 'frost',
    features: ['176px Cover Banner', 'Overlapping Avatar', 'Contact Detail Rows', 'Company Logo Slot'],
    icon: RectangleHorizontal,
  },
  {
    id: 'showcase',
    name: 'Offering Showcase',
    category: 'sales',
    tagline: 'Property, product, and sales portfolio with detail sheet & enquiry dock.',
    defaultTheme: 'emerald',
    features: ['4:3 Offering Cards', 'Price Highlights', 'Interactive Detail Sheet', 'Direct Enquiry CTA'],
    icon: Building2,
  },
  {
    id: 'executive',
    name: 'Executive & Partner',
    category: 'professional',
    tagline: 'Understated editorial typography, 3:2 portrait, and strategic appointment CTA.',
    defaultTheme: 'obsidian',
    features: ['Editorial Serif', '3:2 Rectangular Portrait', 'Practice Area List', 'Consultation Link'],
    icon: PenTool,
  },
  {
    id: 'creator',
    name: 'Creator Portfolio',
    category: 'creative',
    tagline: 'Bold opening statement, project preview tiles, and collaboration links.',
    defaultTheme: 'indigo',
    features: ['Statement Hook', 'Selected Project Tiles', 'GitHub & Portfolio', 'Collaborate CTA'],
    icon: Sparkles,
  },
  {
    id: 'consultant',
    name: 'Consultant & Coach',
    category: 'professional',
    tagline: 'Value proposition headline, service rows with rates, and client testimonial.',
    defaultTheme: 'emerald',
    features: ['Value Heading', 'Service Retainer Rows', 'Testimonial Quote', 'FAQ Accordion'],
    icon: Lightbulb,
  },
  {
    id: 'event_pass',
    name: 'Event Pass & Badge',
    category: 'events',
    tagline: 'Conference badge lanyard slot, speaker/attendee chip, and gate check-in QR.',
    defaultTheme: 'sunset',
    features: ['Lanyard Badge Header', 'Role Pill (Speaker/VIP)', 'Gate Scan QR', 'Venue & Schedule'],
    icon: Ticket,
  },
  {
    id: 'local_business',
    name: 'Local Business & Store',
    category: 'local',
    tagline: '16:9 storefront cover, address map directions, and weekly business hours.',
    defaultTheme: 'sunset',
    features: ['Storefront Cover', '1-Tap Directions & Call', 'Weekly Hours Schedule', 'Local Menu'],
    icon: MapPin,
  },
  {
    id: 'agency',
    name: 'Agency & Studio',
    category: 'sales',
    tagline: 'Studio wordmark, 2-column capabilities grid, and featured engagement case study.',
    defaultTheme: 'frost',
    features: ['Agency Statement', 'Team Representative', 'Capability Grid', 'Case Study Showcase'],
    icon: Zap,
  },
];

/** The only layouts offered for new business cards. */
export const OFFERED_CARD_TEMPLATE_IDS: CardTemplateId[] = ['cover_story', 'connect', 'scan_share', 'poster', 'classic'];

/** Layouts no longer offered for new cards. Existing cards that use them keep rendering unchanged. */
export const RETIRED_CARD_TEMPLATE_IDS: CardTemplateId[] = [
  'executive', 'consultant', 'agency', 'local_business', 'banner', 'minimal',
  'linen', 'ledger', 'blueprint', 'terracotta', 'monochrome', 'signal', 'botanical', 'compact',
  'portrait', 'folio', 'atelier', 'coastal', 'noir', 'glass',
  'photo', 'company_card', 'profile', 'centered', 'colorblock',
  'bento', 'aura', 'credit', 'vivid',
];

export const BUSINESS_CARD_TEMPLATE_IDS: CardTemplateId[] = [...OFFERED_CARD_TEMPLATE_IDS];
