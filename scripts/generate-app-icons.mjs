// Draws the icons shown when someone adds adibdex.com to the phone's home screen (public/icons/),
// with the same Poké Ball as the favicon. Run by hand only when the drawing changes:
//   node scripts/generate-app-icons.mjs
// In a sandbox without Playwright's own browser, point CHROMIUM_PATH at a Chromium binary.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const OUT = 'public/icons';
const BACKGROUND = '#dcecf7';

// iOS and Android crop the picture to their own shape, so the background fills the square and the
// ball stays inside the central 80% that a maskable icon guarantees to show.
const ICONS = [
  { file: 'apple-touch-icon.png', size: 180, ball: 0.8 },
  { file: 'icon-192.png', size: 192, ball: 0.8 },
  { file: 'icon-512.png', size: 512, ball: 0.8 },
  { file: 'icon-maskable-512.png', size: 512, ball: 0.66 },
];

const iconHtml = ({ size, ball }) => `<body style="margin:0">
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-50 -50 100 100" style="display:block">
  <rect x="-50" y="-50" width="100" height="100" fill="${BACKGROUND}" />
  <g transform="scale(${ball})">
    <clipPath id="ball"><circle r="46" /></clipPath>
    <g clip-path="url(#ball)">
      <rect x="-50" y="-50" width="100" height="50" fill="#ff1c1c" />
      <rect x="-50" width="100" height="50" fill="#fff" />
      <path d="M14 -50C40 -25 40 25 14 50H50V-50Z" fill="#000" opacity="0.13" />
      <rect x="-50" y="-3.5" width="100" height="7" />
    </g>
    <circle r="46" fill="none" stroke="#000" stroke-width="8" />
    <circle r="13" fill="#fff" stroke="#000" stroke-width="7" />
  </g>
</svg>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  await mkdir(OUT, { recursive: true });
  for (const icon of ICONS) {
    const page = await browser.newPage({ viewport: { width: icon.size, height: icon.size } });
    await page.setContent(iconHtml(icon));
    await page.screenshot({ path: `${OUT}/${icon.file}` });
    await page.close();
  }
} finally {
  await browser.close();
}
