export type SignatureClientPreview = 'live' | 'gmail' | 'outlook' | 'dark';

const stripInlineProperties = (html: string, properties: string[]) => {
  let output = html;
  for (const property of properties) {
    const name = property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    output = output.replace(new RegExp(`(^|[;\"'\\s])${name}\\s*:[^;\"]*;?`, 'gi'), (_match, prefix: string) => prefix);
  }
  return output;
};

/**
 * Deterministic client approximations for visual QA. This is intentionally not
 * presented as a replacement for sending to real mail clients.
 */
export function approximateSignatureClient(html: string, client: SignatureClientPreview) {
  if (client === 'live') return html;
  if (client === 'gmail') {
    return stripInlineProperties(html, ['position', 'float', 'animation', 'filter']);
  }
  if (client === 'outlook') {
    return stripInlineProperties(html, ['border-radius', 'object-fit', 'letter-spacing', 'max-width', 'filter']);
  }
  return html
    .replace(/background(?:-color)?:\s*#(?:ffffff|fffdf9|fbf8f1|f8f4ed|f7f3eb|fff)/gi, (match) => `${match.split(':')[0]}:#202124`)
    .replace(/color:\s*#(?:211915|29231f|302620|332a24|3a3029)/gi, 'color:#f1f3f4')
    .replace(/color:\s*#(?:7a736d|8b837c|918980|9a9189)/gi, 'color:#bdc1c6')
    .replace(/#(?:e4dfd9|ddd6ca|e8e0d6)/gi, '#5f6368');
}
