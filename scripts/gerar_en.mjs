// Gera as páginas em inglês (/en/…) a partir das páginas em português, que são a fonte.
// Antes disso, sincroniza cada página em português: o texto estático de todo elemento com data-pt passa a ser
// o próprio data-pt (os atributos data-pt/data-en são a verdade; o corpo é só o que o Google e quem está sem
// JavaScript veem).
// Uso: NODE_PATH=<node_modules com playwright> node scripts/gerar_en.mjs
import { createRequire } from 'module';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join, resolve } from 'path';
const nodePath = process.env.NODE_PATH;
if (!nodePath) { console.error('Defina NODE_PATH apontando para um node_modules que tenha o playwright.'); process.exit(1); }
const { chromium } = createRequire(join(resolve(nodePath), 'x.js'))('playwright');

const BASE = 'https://truecontacts.app';
const PAGINAS = [
  ['index.html', 'en/index.html', '/', '/en/'],
  ['help/index.html', 'en/help/index.html', '/help/', '/en/help/'],
  ['parceiros.html', 'en/parceiros.html', '/parceiros.html', '/en/parceiros.html'],
  ['privacy/index.html', 'en/privacy/index.html', '/privacy/', '/en/privacy/'],
  ['security/index.html', 'en/security/index.html', '/security/', '/en/security/'],
  ['terms/index.html', 'en/terms/index.html', '/terms/', '/en/terms/'],
];

const navegador = await chromium.launch();
const contexto = await navegador.newContext({ javaScriptEnabled: false });
for (const [origem, destino, caminhoPt, caminhoEn] of PAGINAS) {
  const pagina = await contexto.newPage();
  await pagina.route('**/*', r => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await pagina.goto('file://' + resolve(origem));
  // 1) página em português sincronizada com os atributos data-pt
  const htmlPt = await pagina.evaluate(() => {
    document.querySelectorAll('meta[data-pt]').forEach(m => { m.content = m.dataset.pt; });
    document.querySelectorAll('[data-pt]:not(meta)').forEach(el => { if (el.innerHTML !== el.dataset.pt) el.innerHTML = el.dataset.pt; });
    document.querySelectorAll('[data-pt-placeholder]').forEach(el => { el.placeholder = el.dataset.ptPlaceholder; });
    while (document.body.lastChild && document.body.lastChild.nodeType === 3 && !document.body.lastChild.textContent.trim()) document.body.lastChild.remove();
    document.body.appendChild(document.createTextNode('\n'));
    return '<!DOCTYPE html>\n' + document.documentElement.outerHTML + '\n';
  });
  const antes = readFileSync(origem, 'utf8');
  if (htmlPt !== antes) { writeFileSync(origem, htmlPt); console.log('🔄', origem, 'sincronizado com data-pt'); }
  // 2) página em inglês
  const html = await pagina.evaluate(({ BASE, caminhoEn }) => {
    const urlEn = BASE + caminhoEn;
    document.documentElement.lang = 'en';
    document.querySelectorAll('meta[data-pt]').forEach(m => { m.content = m.dataset.en; m.removeAttribute('data-pt'); m.removeAttribute('data-en'); });
    document.querySelectorAll('[data-pt]').forEach(el => { el.innerHTML = el.dataset.en; el.removeAttribute('data-pt'); el.removeAttribute('data-en'); });
    document.querySelectorAll('[data-pt-placeholder]').forEach(el => { el.placeholder = el.dataset.enPlaceholder; el.removeAttribute('data-pt-placeholder'); el.removeAttribute('data-en-placeholder'); });
    document.querySelectorAll('.lpt').forEach(el => el.remove());
    document.querySelectorAll('.len').forEach(el => { el.style.display = ''; if (!el.getAttribute('style')) el.removeAttribute('style'); });
    const set = (sel, valor) => { const el = document.querySelector(sel); if (el) el.setAttribute('content', valor); };
    const canonico = document.querySelector('link[rel="canonical"]'); if (canonico) canonico.href = urlEn;
    const descricao = document.querySelector('meta[name="description"]')?.content || '';
    set('meta[property="og:url"]', urlEn);
    set('meta[property="og:locale"]', 'en_US');
    set('meta[property="og:locale:alternate"]', 'pt_BR');
    set('meta[property="og:title"]', document.title); set('meta[name="twitter:title"]', document.title);
    set('meta[property="og:description"]', descricao); set('meta[name="twitter:description"]', descricao);
    set('meta[property="og:image:alt"]', 'TrueContact: the personal CRM that works while you rest');
    const flag = document.getElementById('lang-flag'); if (flag) flag.textContent = '🇺🇸';
    const label = document.getElementById('lang-label'); if (label) label.textContent = 'EN';
    const reescrever = h => {
      if (!h || /^(#|mailto:|truecontact:)/.test(h)) return h;
      let u = h.replace(/^https:\/\/truecontacts\.app/, '');
      if (u === h && /^https?:\/\//.test(h)) return h;
      if (u === '.' || u.startsWith('/en/')) return h;
      if (!u.startsWith('/')) u = '/' + u;
      let m = u.match(/^\/(help|privacy|security|terms)\/?(#.*)?$/); if (m) return `/en/${m[1]}/${m[2] || ''}`;
      if (/^\/parceiros\.html/.test(u)) return '/en' + u;
      m = u.match(/^\/(#.*)?$/); if (m) return '/en/' + (m[1] || '');
      return h;
    };
    document.querySelectorAll('a[href]').forEach(a => { const novo = reescrever(a.getAttribute('href')); if (novo !== a.getAttribute('href')) a.setAttribute('href', novo); });
    const ld = document.querySelector('script[type="application/ld+json"]');
    if (ld) { const dados = JSON.parse(ld.textContent); for (const n of dados['@graph'] || []) { if (n['@type'] === 'SoftwareApplication') { n.description = descricao; n.url = urlEn; } } ld.textContent = '\n' + JSON.stringify(dados, null, 2) + '\n  '; }
    document.querySelectorAll('style').forEach(st => { st.textContent = st.textContent.replace('.len { display: none; }', '.len { }'); });
    while (document.body.lastChild && document.body.lastChild.nodeType === 3 && !document.body.lastChild.textContent.trim()) document.body.lastChild.remove();
    document.body.appendChild(document.createTextNode('\n'));
    return '<!DOCTYPE html>\n' + document.documentElement.outerHTML + '\n';
  }, { BASE, caminhoEn });
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, html);
  console.log('✅', destino, (html.length / 1024).toFixed(0) + ' KB');
  await pagina.close();
}
await navegador.close();
