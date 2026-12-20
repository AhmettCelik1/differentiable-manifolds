/* ============================================================
   lang.js
   Language of the page: 'en' or 'tr'.
   index.html is English, index_tr.html is Turkish.
   Both use the same figures. The Turkish texts are in js/tr/.
   ============================================================ */
const LANG = document.documentElement.lang;
document.documentElement.lang = LANG;
const PAGES = { en: 'index.html', tr: 'index_tr.html' };

// fixed words of the page
const UI = {
  en: {
    course: 'Differentiable Manifolds', pdf: { en: 'Download English notebook', tr: 'Download Turkish notebook' }, chapters: 'Contents', chapter: 'Chapter', figure: 'Figure',
    progress: 'Progress', credit: 'Compiled by Ahmet Çelik from the lecture notes of Prof. Dr. Fatma KARACA, with permission.',
    def: 'Definition', thm: 'Theorem', lemma: 'Lemma', ex: 'Example', warn: 'Common mistake', note: 'Remark', proof: 'Proof', exercises: 'Exercises',
    notebook: 'Digital notebook', page: 'p.', try: 'Try this', play: 'Play', pause: 'Pause',
    back: 'Back', next: 'Next', done: 'Finished ✓', mark: 'Mark as finished', right: 'Correct.', wrong: 'Not quite.', again: 'Look again, then try another answer.'
  },
  tr: {
    course: 'Diferansiyellenebilir Manifoldlar', pdf: { en: 'İngilizce defteri indir', tr: 'Türkçe defteri indir' }, chapters: 'İçindekiler', chapter: 'Bölüm', figure: 'Şekil',
    progress: 'İlerleme', credit: 'Derleyen: Ahmet Çelik. Prof. Dr. Fatma KARACA’nın ders notlarından, izniyle derlenmiştir.',
    def: 'Tanım', thm: 'Teorem', lemma: 'Lemma', ex: 'Örnek', warn: 'Sık yapılan hata', note: 'Açıklama', proof: 'İspat', exercises: 'Alıştırmalar',
    notebook: 'Dijital defter', page: 's.', try: 'Dene', play: 'Oynat', pause: 'Durdur',
    back: 'Geri', next: 'İleri', done: 'Bitti ✓', mark: 'Bitti olarak işaretle', right: 'Doğru.', wrong: 'Tam değil.', again: 'Tekrar bak, sonra başka bir cevap dene.'
  }
}[LANG];

// Texts of the figures: English text -> Turkish text (filled by js/tr/figures.js).
// In the keys of changing texts every number is written as #.
let FIGURE_TEXT = {};
const missing = new Set();                             // texts without a translation, for checking
function T(s) {
  if (LANG === 'en' || typeof s !== 'string') return s;
  if (s in FIGURE_TEXT) return FIGURE_TEXT[s];
  const numbers = [], key = s.replace(/[−-]?\d+(\.\d+)?/g, n => { numbers.push(n); return '#'; });
  if (key in FIGURE_TEXT) return FIGURE_TEXT[key].replace(/#/g, () => numbers.shift());
  if (/[A-Za-z]{3,}/.test(s.replace(/\$[^$]*\$|<[^>]*>/g, ''))) missing.add(s);
  return s;
}
