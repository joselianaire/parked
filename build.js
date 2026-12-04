// Joins the source files into one self-contained page: dist/index.html
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, 'src');
const css = fs.readFileSync(path.join(src, 'style.css'), 'utf8').trim();
const js = fs.readdirSync(path.join(src, 'js')).filter(f => f.endsWith('.js')).sort()
  .map(f => fs.readFileSync(path.join(src, 'js', f), 'utf8').trim()).join('\n\n');
const TEST = process.argv.includes('--test');
const hook = TEST ? '\nwindow.__T = { G, V, UI, CARS, GARAGE, LEVELS, drawCar, defaultCfg, startLevel, showScreen, fit, mergeSaves, sanitize, cfgOf, getS: () => S, Cloud, openCoach, showHelp, setHelp, helpOf, roundsOf, canCross, crossOne, revealAnswer, starsNow, persist, Voice };' : '';
const wrapped = "(function () {\n'use strict';\n" + js + hook + '\n})();';
if (/<\/script/i.test(wrapped)) throw new Error('script would close early');
// Brand artwork: outlines kept in src/brand.json, placed where the shell has <!--PARKED--> and <!--POWERED-->
const brand = JSON.parse(fs.readFileSync(path.join(src, 'brand.json'), 'utf8'));
const svgParked = `<svg viewBox="0 0 ${brand.sign.w} ${brand.sign.h}" role="img" aria-label="ParkEd"><path class="sg-plate" d="${brand.sign.plate}"/><path class="sg-line" d="${brand.sign.line}"/><path class="sg-ed" d="${brand.sign.ed}"/></svg>`;
const svgPowered = `<svg viewBox="0 0 ${brand.powered.w} ${brand.powered.h}" role="img" aria-label="Powered by Adlergic Labs"><path class="cr-ring" d="${brand.powered.ring}"/><path class="cr-by" d="${brand.powered.by}"/><path class="cr-ink" d="${brand.powered.ink}"/></svg>`;
const shell = fs.readFileSync(path.join(src, 'shell.html'), 'utf8');
for (const token of ['<!--PARKED-->', '<!--POWERED-->']) if (!shell.includes(token)) throw new Error('shell.html is missing ' + token);
const html = shell.replace('<!--PARKED-->', () => svgParked).replace('<!--POWERED-->', () => svgPowered)
  .replace('/*CSS*/', () => css).replace('/*JS*/', () => wrapped);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', TEST ? 'test.html' : 'index.html'), html);
if (!TEST) fs.writeFileSync(path.join(__dirname, 'dist', 'app.js'), wrapped);
// docs/ is the folder GitHub Pages serves: the finished game lives there
if (!TEST) { fs.mkdirSync(path.join(__dirname, 'docs'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'docs', 'index.html'), html); }
console.log('built dist/' + (TEST ? 'test.html' : 'index.html'), (html.length / 1024).toFixed(1) + ' KB');
