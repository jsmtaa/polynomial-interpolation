// Loads the math scripts into Node exactly as the browser would, and returns PCF.
// The script list comes from index.html, so the tests always load what the page loads.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function scriptList() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const srcs = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  // vendor/ (Chart.js) and src/ui/ need a browser, so they are left out.
  return srcs.filter((s) => !s.startsWith('vendor/') && !s.startsWith('src/ui/'));
}

function load() {
  const context = vm.createContext({});
  for (const file of scriptList()) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(code, context, { filename: file });
  }
  return context.PCF;
}

module.exports = { load };
