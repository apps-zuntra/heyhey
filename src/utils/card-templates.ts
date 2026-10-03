import { CardTemplateId, CardTheme } from '../types';
import { BookOpen, Contrast, FileText, Flower2, Landmark, Leaf, Moon, Palette, PanelTop, Rows3, Ruler, Signal, UserRound, Waves, type LucideIcon } from 'lucide-react';
export interface CardTemplateDefinition {id:CardTemplateId;name:string;category:'professional'|'sales'|'creative'|'events'|'local';tagline:string;defaultTheme:CardTheme;features:string[];icon:LucideIcon}
export const NEW_CARD_TEMPLATES: CardTemplateDefinition[] = [
 {id:'portrait',name:'Portrait',category:'professional',tagline:'A generous portrait, centered introduction and balanced contact buttons.',defaultTheme:'ivory',features:['Large portrait','Centered identity','Two-column contact links'],icon:UserRound},
 {id:'linen',name:'Linen',category:'professional',tagline:'A warm, understated calling card with serif type and a fine frame.',defaultTheme:'ivory',features:['Paper palette','Serif heading','Fine border details'],icon:FileText},
 {id:'folio',name:'Folio',category:'creative',tagline:'An oversized name and an asymmetric portrait for a personal editorial feel.',defaultTheme:'frost',features:['Asymmetric portrait','Large typography','Numbered sections'],icon:BookOpen},
 {id:'signal',name:'Signal',category:'creative',tagline:'Confident typography, a graphic cover and crisp rectangular actions.',defaultTheme:'indigo',features:['Graphic cover','Bold name','Square geometry'],icon:Signal},
 {id:'botanical',name:'Botanical',category:'local',tagline:'Soft arches and an organic composition with your brand accent.',defaultTheme:'emerald',features:['Arched portrait','Organic cover','Rounded contact rows'],icon:Flower2},
 {id:'compact',name:'Compact',category:'professional',tagline:'A concise introduction with a small portrait and streamlined contact links.',defaultTheme:'ivory',features:['Short header','Compact identity','Space-efficient layout'],icon:Rows3},
 {id:'monochrome',name:'Monochrome',category:'professional',tagline:'A precise black-and-white identity with sharp geometry and quiet contrast.',defaultTheme:'frost',features:['Graphic contrast','Square portrait','Crisp contact rows'],icon:Contrast},
 {id:'atelier',name:'Atelier',category:'creative',tagline:'A warm studio profile with expressive type and a confident portrait.',defaultTheme:'sunset',features:['Studio identity','Editorial serif','Soft portrait frame'],icon:Palette},
 {id:'ledger',name:'Ledger',category:'professional',tagline:'A composed, paper-led layout for finance, law and advisory practices.',defaultTheme:'emerald',features:['Framed masthead','Refined typography','Ruled contact list'],icon:Landmark},
 {id:'blueprint',name:'Blueprint',category:'professional',tagline:'A technical grid and structured hierarchy for architects and engineers.',defaultTheme:'frost',features:['Drafting grid','Measured spacing','Technical palette'],icon:Ruler},
 {id:'terracotta',name:'Terracotta',category:'creative',tagline:'Sculptural curves and earthy color for makers, spaces and hospitality.',defaultTheme:'sunset',features:['Arched portrait','Clay palette','Organic silhouette'],icon:Leaf},
 {id:'coastal',name:'Coastal',category:'local',tagline:'An open, calm composition for independent services and destination brands.',defaultTheme:'emerald',features:['Airy spacing','Soft horizon','Rounded details'],icon:Waves},
 {id:'noir',name:'Noir',category:'professional',tagline:'A dark, discreet profile with warm metal accents and high-contrast type.',defaultTheme:'obsidian',features:['Dark paper','Warm accent','Quiet luxury'],icon:Moon},
 {id:'glass',name:'Glass',category:'sales',tagline:'A contemporary translucent treatment with a crisp architectural frame.',defaultTheme:'frost',features:['Layered surfaces','Cool neutral palette','Frameless portrait'],icon:PanelTop},
];
