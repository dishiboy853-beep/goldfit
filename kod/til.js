// Til: yangi lotin alifbosi va kirillça.
// Barça yozuvlar lotinda bir marta yoziladi, kirillçaga avtomatik ögiriladi.
// Mijoz va mahsulot nomlari ögirilmaydi (ular qanday yozilsa, şunday qoladi).

const Til = {
  joriy: 'lotin',

  harflar: {
    a: 'а', b: 'б', d: 'д', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м',
    n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й',
    z: 'з', 'ö': 'ў', 'ğ': 'ғ', 'ş': 'ш', 'ç': 'ч', "'": 'ъ',
  },

  kirillga(matn) {
    // Bu sözlar özgarmaydi
    return matn.split(/(GOLDFIT|VIP|PIN|Excel|Chrome|Telegram|\{\d\})/).map((bolak, i) => {
      if (i % 2) return bolak;
      return bolak.replace(/y[oua e]|./gi, (b, joy, butun) => {
        const k = b.toLowerCase();
        let natija = { yo: 'ё', yu: 'ю', ya: 'я', ye: 'е' }[k];
        if (!natija && b.length === 2) natija = 'й' + b[1];
        if (!natija && k === 'e') {
          natija = joy === 0 || /[^a-zöğşç']/i.test(butun[joy - 1]) ? 'э' : 'е';
        }
        natija = natija || this.harflar[k] || b;
        return b[0] !== k[0] ? natija.toUpperCase() : natija;
      });
    }).join('');
  },
};

// t('{0}-şkaf böşadi', 5) → tanlangan alifbodagi matn
function t(matn, ...qiymatlar) {
  const tayyor = Til.joriy === 'kirill' ? Til.kirillga(matn) : matn;
  return tayyor.replace(/\{(\d)\}/g, (_, n) => qiymatlar[n]);
}
