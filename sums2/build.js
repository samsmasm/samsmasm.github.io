// node sums2/build.js : makes the page out of /sums and the files in src/.
//
// The activities, the handwriting reader and the sheet itself are /sums, untouched. This
// script copies them out of ../sums/index.html (engine.js, engine.css, the page's own
// markup), so a new or fixed activity in /sums reaches this page by running it again.
// Every saved name starts "sums2-" here, so nothing from /sums is ever written to.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const at = (...p) => path.join(__dirname, ...p), read = (...p) => fs.readFileSync(at(...p), 'utf8');
const need = (ok, what) => { if (!ok) { console.error('build: ' + what + ' (has /sums changed?)'); process.exit(1); } };
const NOTE = 'Made by sums2/build.js from ../sums. Do not edit: change /sums or sums2/src, then run it again.';

const src = read('..', 'sums', 'index.html');
const cut = (from, to, what) => { const i = src.indexOf(from), j = src.indexOf(to, i + from.length); need(i >= 0 && j > i, 'cannot find ' + what); return src.slice(i + from.length, j); };

// the script: its own saved names, and it does not open its own front page
let js = cut('<script src="report.js"></script>\n<script>', '</script>', 'the script');
need(/\ngoNames\(\);\s*$/.test(js), 'the last line is not goNames();');
js = js.replace(/\ngoNames\(\);\s*$/, '\n');
const before = (js.match(/(['"`])sums-/g) || []).length;
need(before >= 8, 'expected at least 8 saved names');
js = js.replace(/(['"`])sums-/g, '$1sums2-').replace('where: `Sums: ', 'where: `Sums2: ');
need(!/(['"`])sums-/.test(js), 'a saved name still starts sums-');
const css = cut('<style>', '</style>', 'the styles');
const body = cut('<body>', '<script src="model.js">', 'the markup');

const out = {
  'engine.js': `// ${NOTE}\n${js.trimStart()}`,
  'engine.css': `/* ${NOTE} */\n${css.trimStart()}`,
  'model.js': read('..', 'sums', 'model.js'), 'digits.js': read('..', 'sums', 'digits.js'), 'report.js': read('..', 'sums', 'report.js'),
  'levels.js': read('src', 'levels.js'), 'shell.js': read('src', 'shell.js'), 'shell.css': read('src', 'shell.css'),
};
for (const f in out) fs.writeFileSync(at(f), out[f]);
// files are cached for hours on unisam.nz, so each is asked for by its contents
const v = f => `${f}?v=${crypto.createHash('sha1').update(out[f]).digest('hex').slice(0, 8)}`;
const page = read('src', 'page.html');
for (const m of ['<!--STYLES-->', '<!--ENGINE-->', '<!--SCRIPTS-->']) need(page.includes(m), 'src/page.html has no ' + m);
fs.writeFileSync(at('index.html'), page
  .replace('<!doctype html>', `<!doctype html>\n<!-- ${NOTE} -->`)
  .replace('<!--STYLES-->', () => ['engine.css', 'shell.css'].map(f => `<link rel="stylesheet" href="${v(f)}">`).join('\n'))
  .replace('<!--ENGINE-->', () => body.trim())
  .replace('<!--SCRIPTS-->', () => ['model.js', 'digits.js', 'report.js', 'engine.js', 'levels.js', 'shell.js'].map(f => `<script src="${v(f)}"></script>`).join('\n')));
console.log(`built: ${Object.keys(out).length + 1} files, ${before} saved names moved to sums2-`);
