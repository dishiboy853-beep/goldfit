// Umumiy yordamçi funksiyalar

const el = (id) => document.getElementById(id);

// Foydalanuvçi yozgan matnni xavfsiz körsatiş
const toza = (matn) =>
  String(matn).replace(/[&<>"']/g, (b) => `&#${b.charCodeAt(0)};`);

const pul = (son) => Number(son || 0).toLocaleString('ru-RU') + ' ' + t('söm');

const yangiId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Sana "2026-12-10" körinişida (qurilmaning mahalliy vaqti böyiça)
function sanaMatni(sana = new Date()) {
  const ikki = (n) => String(n).padStart(2, '0');
  return `${sana.getFullYear()}-${ikki(sana.getMonth() + 1)}-${ikki(sana.getDate())}`;
}

function kunQosh(matn, kun) {
  const [y, o, k] = matn.split('-').map(Number);
  return sanaMatni(new Date(y, o - 1, k + kun));
}

function kunFarqi(dan, gacha) {
  const son = (m) => {
    const [y, o, k] = m.split('-').map(Number);
    return Date.UTC(y, o - 1, k);
  };
  return Math.round((son(gacha) - son(dan)) / 86400000);
}

const chiroyliSana = (matn) => matn.split('-').reverse().join('.');

const soat = (vaqt) =>
  new Date(vaqt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

// data-amal atributli tugmalarni funksiyalarga ulaydi.
// Amal tugamaguncha qayta bosiş qabul qilinmaydi (ikki marta tölov yozilmasligi uçun).
let band = false;
function ulash(joy, amallar) {
  joy.onclick = async (hodisa) => {
    const tugma = hodisa.target.closest('[data-amal]');
    if (band || !tugma || !joy.contains(tugma)) return;
    band = true;
    try {
      await amallar[tugma.dataset.amal]?.(tugma.dataset.qiymat);
    } finally {
      band = false;
    }
  };
}

let xabarVaqti;
function xabar(matn) {
  el('xabar').textContent = matn;
  el('xabar').classList.remove('yashirin');
  clearTimeout(xabarVaqti);
  xabarVaqti = setTimeout(() => el('xabar').classList.add('yashirin'), 3500);
}
