import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

for (const path of [
  'index.html', 'Admin.html', 'manifest.json', 'sw.js',
  'README.md', 'firestore.rules', 'firebase.json', 'docs/SECURITY.md'
]) {
  assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), `missing ${path}`);
}

for (const page of ['index.html', 'Admin.html']) {
  const html = read(page);
  assert.match(html, /<html lang="ar" dir="rtl">/, `${page} must be Arabic RTL`);
  assert.match(html, /name="description"/, `${page} needs a meta description`);
  assert.doesNotMatch(html, /password\.length<6/, `${page} password minimum is too short`);
  assert.doesNotMatch(html, /\.password\s*===\s*password/, `${page} must not compare plaintext passwords`);

  const scripts = [...html.matchAll(/<script(?![^>]+src=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]);
  assert.ok(scripts.length > 0, `${page} has no inline script`);
  for (const script of scripts) new vm.Script(script, { filename: page });
}

new vm.Script(read('sw.js'), { filename: 'sw.js' });
assert.match(read('sw.js'), /tendz-v[0-9]+/, 'service worker cache version must be bumped');

const manifest = JSON.parse(read('manifest.json'));
assert.equal(manifest.lang, 'ar');
assert.equal(manifest.dir, 'rtl');
assert.ok(manifest.icons.some(icon => icon.src === 'icon.svg' && icon.sizes === 'any'));

for (const page of ['index.html','Admin.html']) {
  assert.match(read(page), /firebase-auth-compat\.js/, page+' must load Firebase Auth');
  assert.match(read(page), /ensureAuthAccount/, page+' must migrate accounts to Firebase Auth');
}
const rules = read('firestore.rules');
assert.match(rules, /allow read, write: if false;/, 'Firestore rules must deny by default');
assert.match(rules, /request\.auth\.token\.get\('role'/, 'admin access must come from Auth claims');

JSON.parse(read('firebase.json'));
console.log('All tendz checks passed.');
