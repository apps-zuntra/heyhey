import QRCode from 'qrcode';

export interface QROptions {
  width?: number;
  margin?: number;
  color?: {
    dark: string;
    light: string;
  };
}

/**
 * Generates high-res Data URL (PNG) from text/URL
 */
export async function generateQrDataUrl(
  text: string, 
  options: QROptions = {}
): Promise<string> {
  const merged: QRCode.QRCodeToDataURLOptions = {
    width: options.width || 512,
    margin: options.margin || 2,
    color: {
      dark: options.color?.dark || '#141413',
      light: options.color?.light || '#FAF9F5',
    },
    errorCorrectionLevel: 'M',
  };

  return QRCode.toDataURL(text, merged);
}

/**
 * Downloads high-res QR code as PNG file
 */
export async function downloadQrCode(
  cardUrlOrDataUrl: string, 
  filename: string = 'business-card-qr.png'
): Promise<void> {
  try {
    const dataUrl = cardUrlOrDataUrl.startsWith('data:image/')
      ? cardUrlOrDataUrl
      : await generateQrDataUrl(cardUrlOrDataUrl, {
          width: 1024, // High-res for crisp printing
          margin: 3,
          color: {
            dark: '#141413',
            light: '#FFFFFF',
          },
        });

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('Failed to generate/download QR code:', error);
    throw error;
  }
}
