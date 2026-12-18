let lang = 'id';
try {
  lang = localStorage.getItem('ss-lang') === 'en' ? 'en' : 'id';
} catch {
  /* storage diblokir */
}

export function getLang() {
  return lang;
}

export function setLang(l) {
  lang = l === 'en' ? 'en' : 'id';
  try {
    localStorage.setItem('ss-lang', lang);
  } catch {
    /* storage diblokir */
  }
}

// tr(teksIndonesia, teksInggris): pilih sesuai bahasa aktif.
export function tr(id, en) {
  return lang === 'en' && en ? en : id;
}
