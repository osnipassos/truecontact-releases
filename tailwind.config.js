/** Gera assets/site.css a partir das classes usadas nas páginas (substitui o CDN do Tailwind). */
module.exports = {
  content: ['./*.html', './help/*.html', './privacy/*.html', './security/*.html', './terms/*.html', './en/**/*.html', './assets/lang.js'],
  theme: { extend: {} },
  plugins: [],
};
