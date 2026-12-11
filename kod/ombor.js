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
      harakatlar: [],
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
    Sinxron.holat = await new Promise((tayyor) => {
      const sorov = this.baza.transaction('asosiy').objectStore('asosiy').get('sinxron');
      sorov.onsuccess = () => tayyor(sorov.result || null);
      sorov.onerror = () => tayyor(null);
    });
    navigator.storage?.persist?.();
    // Boşqa oynada özgariş bölsa, eski ma'lumot ustiga yozib yubormaslik uçun
    if (this.kanal) this.kanal.onmessage = () => location.reload();
  },

  // Oldingi versiyada saqlangan ma'lumotga yangi sozlamalarni qöşadi
  toldir(malumot) {
    malumot.xarajatlar = malumot.xarajatlar || [];
    malumot.harakatlar = malumot.harakatlar || [];
    // Eski versiyadagi qoldiqni yangi hisobga ötkaziş
    malumot.mahsulotlar.forEach((p) => {
      if (p.boshi === undefined) p.boshi = Number.isFinite(p.qoldiq) ? p.qoldiq : null;
    });
    malumot.sozlama = { ...this.boshlangich().sozlama, ...malumot.sozlama };
    return malumot;
  },

  // xabarBer: boşqa oynalar va server uçun özgariş borligini bildiriş
  saqla(xabarBer = true) {
    return new Promise((tayyor) => {
      const amal = this.baza.transaction('asosiy', 'readwrite');
      amal.objectStore('asosiy').put(this.malumot, 'malumot');
      amal.objectStore('asosiy').put(Sinxron.holat, 'sinxron');
      amal.oncomplete = () => {
        if (xabarBer) {
          this.kanal?.postMessage('yangilandi');
          Sinxron.rejala?.();
        }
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
    // Ombordagi hozirgi son saqlanib qoladi
    this.malumot.mahsulotlar.forEach((p) => { p.boshi = p.qoldiq ?? null; });
    this.malumot.harakatlar = [];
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
