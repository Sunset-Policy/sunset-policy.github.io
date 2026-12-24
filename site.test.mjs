// node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { files, SITE } from './build.mjs';
import { songs } from './src/songs.mjs';

const ROOT = import.meta.dirname;
const read = p => readFileSync(join(ROOT, p), 'utf8');
const pages = Object.entries(files).filter(([file]) => file.endsWith('.html'));
const attrs = (html, name) => [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map(m => m[1]);
const exists = url => { const p = join(ROOT, url.endsWith('/') ? `${url}index.html` : url); return existsSync(p) && statSync(p).isFile(); };

test('the committed pages match src/ (run node build.mjs)', () => {
  for (const [file, text] of Object.entries(files)) assert.equal(read(file), text, file);
});

test('internal links, images and scripts exist', () => {
  for (const [file, html] of pages) {
    for (const url of [...attrs(html, 'href'), ...attrs(html, 'src')]) {
      if (/^(https:|#)/.test(url)) continue;
      assert.ok(url.startsWith('/') && exists(url), `${file} → ${url}`);
    }
  }
  for (const [, url] of read('style.css').matchAll(/url\("([^"]+)"\)/g)) assert.ok(exists(url), `style.css → ${url}`);
});

test('nothing loads from other sites until a click', () => {
  for (const [file, html] of pages) {
    for (const url of attrs(html, 'src')) assert.match(url, /^\//, `${file} → ${url}`);
    assert.doesNotMatch(html, /<iframe/, file);
  }
});

test('every page can be shared, says "Made with AI" and has the red dot', () => {
  for (const [file, html] of pages) {
    assert.ok(html.match(/og:image" content="([^"]+)"/)[1].startsWith(SITE) && exists(html.match(/og:image" content="([^"]+)"/)[1].slice(SITE.length)), file);
    assert.match(html, /<meta name="description" content="[^"]+">/, file);
    assert.match(html, /<span class="dot"><\/span>Made with AI/, file);
    assert.equal(html.match(/<h1/g).length, 1, file);
  }
});

test('every song has its own rose', () => {
  for (const { slug } of songs) assert.ok(read('rose.js').includes(`'${slug}'(g, R)`), slug);
});

test('nothing is counted until a site code is set, and the footer says when it is', () => {
  const run = code => {
    const added = [];
    const document = { createElement: () => ({ dataset: {} }), head: { append: el => added.push(el) } };
    vm.runInNewContext(read('analytics.js').replace(/const GOATCOUNTER_CODE = '[^']*'/, `const GOATCOUNTER_CODE = '${code}'`), { document });
    return added;
  };
  assert.equal(run('').length, 0);
  assert.equal(run('x')[0].dataset.goatcounter, 'https://x.goatcounter.com/count');
  assert.equal(files['index.html'].includes('goatcounter.com/help/privacy'), !/GOATCOUNTER_CODE = ''/.test(read('analytics.js')));
});

test('dark is the default, the button switches, the choice is kept, blocked storage is fine', () => {
  const load = (stored, blocked) => {
    const store = stored ? { theme: stored } : {}, button = { addEventListener: (_, f) => { button.click = f; } };
    const deny = () => { throw new Error('blocked'); };
    const documentElement = { dataset: {} };
    vm.runInNewContext(read('theme.js'), {
      document: { documentElement, addEventListener: (_, f) => f(), createElement: () => button, querySelector: () => ({ append() {} }) },
      localStorage: blocked ? { getItem: deny, setItem: deny } : { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    });
    return { button, store, theme: () => documentElement.dataset.theme };
  };
  const fresh = load();
  assert.equal(fresh.theme(), undefined);
  assert.equal(fresh.button.textContent, 'Light mode');
  fresh.button.click();
  assert.equal(fresh.theme(), 'light');
  assert.equal(fresh.store.theme, 'light');
  assert.equal(load('light').theme(), 'light');
  const blocked = load(undefined, true);
  blocked.button.click();
  assert.equal(blocked.theme(), 'light');
});
