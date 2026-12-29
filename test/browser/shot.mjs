// Local screenshots: node test/browser/shot.mjs <url|sheet> [width] [out] [height]
// Needs puppeteer: npm i puppeteer, or PUPPETEER=<path of its puppeteer.js>
const { default: puppeteer } = await import(process.env.PUPPETEER || 'puppeteer');
export async function open(w = 1280, h = 900, dpr = 1, touch = false) { const b = await puppeteer.launch({ headless: true }); const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch }); return { b, p }; }
