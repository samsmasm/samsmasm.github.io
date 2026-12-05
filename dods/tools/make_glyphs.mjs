import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import Pbf from 'pbf';
import fs from 'fs';
import http from 'http';
import path from 'path';
const root = process.cwd();
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream';
  r.writeHead(200, {'Content-Type': t}); r.end(fs.readFileSync(p));
}).listen(8765);
const stacks = [
  {name:'Source Serif 4 Regular', style:'normal', weight:400, cmap:'SourceSerif4-Roman'},
  {name:'Source Serif 4 Medium', style:'normal', weight:550, cmap:'SourceSerif4-Roman'},
  {name:'Source Serif 4 Italic', style:'italic', weight:400, cmap:'SourceSerif4-Italic'},
  {name:'Source Serif 4 Small Caps', style:'normal', weight:550, cmap:'SourceSerif4-Roman', caps:'all-small-caps'},
];
const ranges = [[0,255],[256,511],[8192,8447]];
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', m => console.log('PAGE', m.text())); page.on('response', r => { if (r.status()>=400) console.log('404', r.url()); }); page.on('pageerror', e => console.log('ERR', e.message));
await page.goto('http://localhost:8765/gen.html');
await page.waitForFunction(() => window.ready);
for (const s of stacks) {
  const cmap = new Set(JSON.parse(fs.readFileSync(s.cmap + '.cmap.json')));
  const dir = path.join('out', s.name); fs.mkdirSync(dir, {recursive:true});
  for (const [a,b] of ranges) {
    const codes = []; for (let i=a;i<=b;i++) if (cmap.has(i)) codes.push(i);
    const glyphs = await page.evaluate(([spec, codes]) => window.makeRange(spec, codes), [s, codes]);
    const pbf = new Pbf();
    pbf.writeMessage(1, (_, p) => {
      p.writeStringField(1, s.name);
      p.writeStringField(2, `${a}-${b}`);
      for (const g of glyphs) p.writeMessage(3, (g, p) => {
        p.writeVarintField(1, g.id);
        if (g.w > 0 && g.h > 0) p.writeBytesField(2, Uint8Array.from(g.data));
        p.writeVarintField(3, g.w); p.writeVarintField(4, g.h);
        p.writeSVarintField(5, g.left); p.writeSVarintField(6, g.top);
        p.writeVarintField(7, g.adv);
      }, g);
    }, null);
    fs.writeFileSync(path.join(dir, `${a}-${b}.pbf`), pbf.finish());
    console.log(s.name, a, b, glyphs.length);
  }
}
await browser.close(); srv.close();
