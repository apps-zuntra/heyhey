import { escapeHtml as e, safeWebUrl } from './presentation';
import { Employee } from '../types';
export type WidgetStyle = 'floating_badge' | 'inline_card' | 'qr_chip' | 'full_frame';
export function widgetHtml(employee:Employee, options:{url:string;style:WidgetStyle;theme:string;position:string;brand:string;qr:string;preview?:boolean}){
 const url=e(safeWebUrl(options.url));
 if(options.style==='full_frame') return `<iframe src="${url}" title="${e(employee.full_name)} — digital card" width="100%" height="680" style="display:block;max-width:440px;border:1px solid #e0e2e8;border-radius:20px" loading="lazy"></iframe>`;
 const brand=/^#[0-9a-f]{6}$/i.test(options.brand)?options.brand:'#355c48';
 const bg=options.theme==='light'?'#ffffff':options.theme==='brand'?brand:'#20272b';
 // Brand colors can be arbitrary; use a white inset for reliable text contrast.
 const ink=options.theme==='dark'?'#ffffff':'#1c1c1e';
 const surface=options.theme==='brand'?'#ffffff':bg;
 const position=options.style==='floating_badge'?`position:${options.preview?'absolute':'fixed'};bottom:20px;${options.position==='bottom-left'?'left':'right'}:20px;z-index:100;`:'';
 const photo=safeWebUrl(employee.profile_photo_url);
 const avatar=photo?`<img src="${e(photo)}" alt="" width="44" height="44" style="border-radius:50%;object-fit:cover;flex-shrink:0">`:`<span style="display:grid;place-items:center;width:44px;height:44px;flex-shrink:0;background:#e8eddf;color:#34452f;border-radius:50%;font-weight:700">${e((employee.full_name??'?').charAt(0))}</span>`;
 return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="${position}display:inline-flex;align-items:center;gap:12px;box-sizing:border-box;max-width:calc(100% - 40px);padding:${options.style==='inline_card'?'22px':'12px 18px'};font-family:Arial,sans-serif;text-decoration:none;border:2px solid ${options.theme==='brand'?brand:'#e0e2e8'};border-radius:${options.style==='floating_badge'?'999px':'18px'};background:${surface};color:${ink};box-shadow:0 6px 20px #0000000d">${options.style==='qr_chip'&&options.qr?`<img src="${e(options.qr)}" alt="Scan to open card" width="72" height="72" style="flex-shrink:0">`:avatar}<span style="min-width:0;overflow-wrap:anywhere"><strong style="display:block;font-size:14px;line-height:1.4">${e(employee.full_name)}</strong><span style="display:block;font-size:12px;line-height:1.5;margin-top:3px;opacity:.8">${e(options.style==='inline_card'?employee.job_title:'View my digital card')} ↗</span></span></a>`;
}
