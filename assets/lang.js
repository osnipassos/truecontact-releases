// Idioma = URL: / (português) e /en/ (inglês). Este script só ajusta o botão PT/EN, os preços e
// avisa, uma vez por sessão, quem chegou na versão no idioma errado para o navegador.
(function () {
  var emEn = document.documentElement.lang === 'en';
  var lang = emEn ? 'en' : 'pt';
  try { localStorage.setItem('tc_lang', lang); } catch (e) {}
  var flag = document.getElementById('lang-flag');
  var label = document.getElementById('lang-label');
  if (flag) flag.textContent = emEn ? '🇺🇸' : '🇧🇷';
  if (label) label.textContent = emEn ? 'EN' : 'PT';
  if (window.aplicarPrecos) window.aplicarPrecos(lang);

  function outraUrl() {
    var p = location.pathname;
    var novo = emEn ? (p.replace(/^\/en(?=\/|$)/, '') || '/') : ('/en' + (p === '/' ? '/' : p));
    return novo + location.search + location.hash;
  }
  window.toggleLang = function () {
    try { localStorage.setItem('tc_lang_escolhido', '1'); } catch (e) {}
    location.href = outraUrl();
  };

  var navegadorPt = (navigator.language || '').toLowerCase().indexOf('pt') === 0;
  var escolheu = false, avisado = false;
  try { escolheu = !!localStorage.getItem('tc_lang_escolhido'); avisado = !!sessionStorage.getItem('tc_aviso_idioma'); } catch (e) {}
  if (escolheu || avisado || navegadorPt !== emEn || location.protocol === 'file:') return;
  var aviso = document.createElement('div');
  aviso.className = 'fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92vw] sm:w-auto bg-slate-900 border border-white/10 rounded-2xl px-4 py-3 text-sm text-slate-200 shadow-xl shadow-black/40 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1';
  var texto = emEn ? 'Esta página também existe em português.' : 'This page is also available in English.';
  var acao = emEn ? 'Ver em português' : 'View in English';
  aviso.innerHTML = '<span class="basis-full sm:basis-auto">' + texto + '</span>' +
    '<a href="' + outraUrl() + '" class="text-indigo-400 hover:text-indigo-300 font-semibold whitespace-nowrap">' + acao + ' →</a>' +
    '<button type="button" aria-label="Fechar" class="ml-auto sm:ml-0 text-slate-500 hover:text-white text-lg leading-none px-1">×</button>';
  aviso.querySelector('a').addEventListener('click', function () { try { localStorage.setItem('tc_lang_escolhido', '1'); } catch (e) {} });
  aviso.querySelector('button').addEventListener('click', function () { aviso.remove(); });
  try { sessionStorage.setItem('tc_aviso_idioma', '1'); } catch (e) {}
  document.body.appendChild(aviso);
})();
