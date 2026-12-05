// Tạo biểu tượng PWA (PNG) từ một SVG bằng Chromium của Playwright. Chạy: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(import.meta.dirname, '../public/icons');
mkdirSync(out, { recursive: true });
const NODES = [[20, 22], [75, 18], [125, 21], [170, 17], [215, 23], [265, 19], [315, 22]];
// Cùng hình với src/components/Logo.tsx (hệ toạ độ 64×64): nút trung tâm nối với các thành viên.
const art = () => NODES.map(([deg, d]) => {
  const r = (deg * Math.PI) / 180, ux = Math.cos(r), uy = -Math.sin(r);
  return `<line x1="${32 + ux * 7}" y1="${32 + uy * 7}" x2="${32 + ux * (d - 3.2)}" y2="${32 + uy * (d - 3.2)}"/><circle cx="${32 + ux * d}" cy="${32 + uy * d}" r="3.2"/>`;
}).join('');
const svg = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0FB5AE"/><stop offset="1" stop-color="#067A75"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#g)"/>
<g transform="translate(${pad + 32} ${pad + 32}) scale(${(448 - 2 * pad) / 64})" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round">${art()}<circle cx="32" cy="32" r="6.5" fill="#fff" stroke="none"/><path d="M32 28.2l1.3 2.5 2.5 1.3-2.5 1.3L32 35.8l-1.3-2.5-2.5-1.3 2.5-1.3z" fill="#067A75" stroke="none"/></g></svg>`;
const jobs = [['icon-192.png', 192, 0, false], ['icon-512.png', 512, 0, false], ['icon-maskable-512.png', 512, 60, false], ['apple-touch-icon.png', 180, 0, false]];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(pad)}`);
  await page.screenshot({ path: resolve(out, name), omitBackground: false });
  console.log('đã tạo', name);
}
await browser.close();
