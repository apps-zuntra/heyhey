import { CardTemplateId, CardTheme } from '../types';
export interface CardTemplateDefinition {id:CardTemplateId;name:string;category:'professional'|'sales'|'creative'|'events'|'local';tagline:string;defaultTheme:CardTheme;features:string[];icon:string}
export const NEW_CARD_TEMPLATES: CardTemplateDefinition[] = [
 {id:'portrait',name:'Portrait',category:'professional',tagline:'A generous portrait, centered introduction and balanced contact buttons.',defaultTheme:'ivory',features:['Large portrait','Centered identity','Two-column contact links'],icon:'◉'},
 {id:'linen',name:'Linen',category:'professional',tagline:'A warm, understated calling card with serif type and a fine frame.',defaultTheme:'ivory',features:['Paper palette','Serif heading','Fine border details'],icon:'▤'},
 {id:'folio',name:'Folio',category:'creative',tagline:'An oversized name and an asymmetric portrait for a personal editorial feel.',defaultTheme:'frost',features:['Asymmetric portrait','Large typography','Numbered sections'],icon:'↗'},
 {id:'signal',name:'Signal',category:'creative',tagline:'Confident typography, a graphic cover and crisp rectangular actions.',defaultTheme:'indigo',features:['Graphic cover','Bold name','Square geometry'],icon:'✳'},
 {id:'botanical',name:'Botanical',category:'local',tagline:'Soft arches and an organic composition with your brand accent.',defaultTheme:'emerald',features:['Arched portrait','Organic cover','Rounded contact rows'],icon:'❧'},
 {id:'compact',name:'Compact',category:'professional',tagline:'A concise introduction with a small portrait and streamlined contact links.',defaultTheme:'ivory',features:['Short header','Compact identity','Space-efficient layout'],icon:'≡'},
];
