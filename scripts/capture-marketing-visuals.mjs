import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const chrome = process.env.ZUNTRA_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 5191;
const origin = `http://127.0.0.1:${port}`;
const outputDir = resolve('public/marketing/visuals');
const temporaryDir = mkdtempSync(join(tmpdir(), 'zuntra-marketing-visuals-'));

const visuals = [
  { id: 'digital-business-cards', file: 'digital-business-card.webp', width: 500, height: 770, path: '/card/demo-executive' },
  { id: 'qr-business-cards', file: 'qr-business-card.webp', width: 640, height: 440 },
  { id: 'nfc-business-cards', file: 'nfc-tap.webp', width: 840, height: 560 },
  { id: 'email-signatures', file: 'email-signature.webp', width: 860, height: 560 },
  { id: 'virtual-backgrounds', file: 'virtual-background.webp', width: 880, height: 520 },
  { id: 'digital-wallet', file: 'digital-wallet-badge.webp', width: 480, height: 740 },
  { id: 'contact-management', file: 'contact-directory.webp', width: 640, height: 440 },
  { id: 'lead-capture', file: 'lead-capture-flow.webp', width: 640, height: 440 },
  { id: 'analytics', file: 'analytics-dashboard.webp', width: 640, height: 440 },
  { id: 'individuals', file: 'individual-card-share.webp', width: 480, height: 740 },
  { id: 'freelancers', file: 'freelancer-portfolio-card.webp', width: 480, height: 740 },
  { id: 'small-business', file: 'small-business-workspace.webp', width: 640, height: 440 },
  { id: 'teams', file: 'teams-card-grid.webp', width: 640, height: 440 },
  { id: 'enterprise', file: 'enterprise-admin-console.webp', width: 640, height: 440 },
  { id: 'sales-teams', file: 'sales-pipeline-leads.webp', width: 640, height: 440 },
  { id: 'recruiters-and-networking', file: 'recruiter-candidate-view.webp', width: 640, height: 440 },
  { id: 'showcase-card', file: 'showcase-card.webp', width: 500, height: 770, path: '/card/demo-showcase' },
  { id: 'creator-card', file: 'creator-card.webp', width: 500, height: 770, path: '/card/demo-creator' },
];

const server = spawn(
  'npm',
  ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { cwd: process.cwd(), stdio: ['ignore', 'pipe', 'pipe'] },
);

server.stdout.on('data', (chunk) => process.stdout.write(chunk));
server.stderr.on('data', (chunk) => process.stderr.write(chunk));

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`${origin}/__visual-capture`);
      if (response.ok) return;
    } catch {
      // Vite is still starting.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 125));
  }
  throw new Error('Timed out waiting for the visual capture server.');
}

async function captureVisual({ id, file, width, height, path }) {
  const pngPath = join(temporaryDir, file.replace(/\.webp$/, '@2x.png'));
  const profileDir = join(temporaryDir, `chrome-${id}`);
  // Cards with a `path` are screenshots of the real app page, so marketing shows exactly what ships.
  const url = path ? `${origin}${path}` : `${origin}/__visual-capture?target=${encodeURIComponent(id)}&capture=1`;

  execFileSync(chrome, [
    '--headless=new',
    '--hide-scrollbars',
    '--no-first-run',
    '--disable-default-apps',
    '--disable-extensions',
    '--run-all-compositor-stages-before-draw',
    '--virtual-time-budget=45000',
    '--force-device-scale-factor=2',
    `--window-size=${width},${height}`,
    `--user-data-dir=${profileDir}`,
    `--screenshot=${pngPath}`,
    url,
  ], { stdio: 'ignore' });

  const expectedWidth = width * 2;
  const expectedHeight = height * 2;
  const source = sharp(pngPath);
  const metadata = await source.metadata();
  if ((metadata.width ?? 0) < expectedWidth || (metadata.height ?? 0) < expectedHeight) {
    throw new Error(`${file}: expected at least ${expectedWidth}×${expectedHeight}, got ${metadata.width}×${metadata.height}`);
  }

  await source
    .extract({ left: 0, top: 0, width: expectedWidth, height: expectedHeight })
    .webp({ quality: 92, effort: 6, smartSubsample: true })
    .toFile(join(outputDir, file));

  const result = await sharp(join(outputDir, file)).metadata();
  process.stdout.write(`✓ ${file} ${result.width}×${result.height}\n`);
}

try {
  await waitForServer();
  const only = process.env.ONLY?.split(',');
  for (const visual of visuals) if (!only || only.includes(visual.id)) await captureVisual(visual);
} finally {
  server.kill('SIGTERM');
  rmSync(temporaryDir, { recursive: true, force: true });
}
