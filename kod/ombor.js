// Ma'lumotlar ombori: hammasi qurilmaning öziga (IndexedDB) saqlanadi,
// şuning uçun internetsiz ham işlaydi.

const Ombor = {
  baza: null,
  malumot: null,
  kanal: 'BroadcastChannel' in window ? new BroadcastChannel('goldfit') : null,

  boshlangich() {
    return {
      sozlama: {
        shkafSoni: 100, pin: '', narx: { kunlik: 0, oylik: 0, vip: 0 },
        til: 'lotin', mavzu: 'qorongi', zaxiraSana: '',
      },
      mijozlar: [],
      mahsulotlar: [],
      tashriflar: [],
      tolovlar: [],
      xarajatlar: [],
    };
  },

  async och() {
    this.baza = await new Promise((tayyor, xato) => {
      const sorov = indexedDB.open('goldfit', 1);
      sorov.onupgradeneeded = () => sorov.result.createObjectStore('asosiy');
      sorov.onsuccess = () => tayyor(sorov.result);
      sorov.onerror = () => xato(sorov.error);
    });
    const saqlangan = await new Promise((tayyor, xato) => {
      const sorov = this.baza.transaction('asosiy').objectStore('asosiy').get('malumot');
      sorov.onsuccess = () => tayyor(sorov.result);
      sorov.onerror = () => xato(sorov.error);
    });
    this.malumot = this.toldir(saqlangan || this.boshlangich());
    navigator.storage?.persist?.();
    // Boşqa oynada özgariş bölsa, eski ma'lumot ustiga yozib yubormaslik uçun
    if (this.kanal) this.kanal.onmessage = () => location.reload();
  },

  // Oldingi versiyada saqlangan ma'lumotga yangi sozlamalarni qöşadi
  toldir(malumot) {
    malumot.xarajatlar = malumot.xarajatlar || [];
    malumot.sozlama = { ...this.boshlangich().sozlama, ...malumot.sozlama };
    return malumot;
  },

  saqla() {
    return new Promise((tayyor) => {
      const amal = this.baza.transaction('asosiy', 'readwrite');
      amal.objectStore('asosiy').put(this.malumot, 'malumot');
      amal.oncomplete = () => {
        this.kanal?.postMessage('yangilandi');
        tayyor(true);
      };
      amal.onabort = () => {
        alert(t("DIQQAT: ma'lumot saqlanmadi! Qurilma xotirasini tekşiring."));
        tayyor(false);
      };
    });
  },

  zaxiraOl() {
    this.malumot.sozlama.zaxiraSana = sanaMatni();
    const fayl = new Blob([JSON.stringify(this.malumot)], { type: 'application/json' });
    const havola = document.createElement('a');
    havola.href = URL.createObjectURL(fayl);
    havola.download = `goldfit-zaxira-${sanaMatni()}.json`;
    havola.click();
    URL.revokeObjectURL(havola.href);
    return this.saqla();
  },

  // Mijozlar, taşriflar, tölovlar va xarajatlarni öçiradi.
  // Narxlar, mahsulotlar va sozlamalar qoladi.
  async qaytaBoshla() {
    Object.assign(this.malumot, { mijozlar: [], tashriflar: [], tolovlar: [], xarajatlar: [] });
    return this.saqla();
  },

  async tikla(matn) {
    const yangi = JSON.parse(matn);
    const royxatlar = ['mijozlar', 'mahsulotlar', 'tashriflar', 'tolovlar'];
    if (!yangi.sozlama?.narx || !royxatlar.every((n) => Array.isArray(yangi[n]))) {
      throw new Error('Notöğri fayl');
    }
    this.malumot = this.toldir(yangi);
    await this.saqla();
  },
};
