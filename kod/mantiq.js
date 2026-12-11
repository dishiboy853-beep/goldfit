// Zal qoidalari: tariflar, abonement, taşrif va tölov

const TARIF = {
  kunlik: { nom: 'Kunlik' },
  oylik: { nom: 'Oylik', kun: 30, kirish: 15 },
  vip: { nom: 'VIP', kun: 30, kirish: null }, // null = çeklanmagan
};

const OGOH_KUN = 7;
const OGOH_KIRISH = 3;

const Mantiq = {
  get m() { return Ombor.malumot; },

  mijoz(id) { return this.m.mijozlar.find((x) => x.id === id); },
  tashrif(id) { return this.m.tashriflar.find((x) => x.id === id); },
  ochiqTashriflar() { return this.m.tashriflar.filter((t) => !t.chiqdi); },

  // Abonement holati: qolgan kun, qolgan kiriş va rang
  holat(mijoz) {
    const a = mijoz?.abonement;
    if (!a) return null;
    const bugun = sanaMatni();
    const kun = Math.max(0, kunFarqi(bugun, a.tugaydi) + 1);
    const kirish = a.kirishJami === null ? null : Math.max(0, a.kirishJami - a.kirishlar.length);
    // Bugun allaqaçon hisoblangan bölsa, qayta kirişga ruxsat
    const faol = kun > 0 && (kirish === null || kirish > 0 || a.kirishlar.includes(bugun));

    let rang = 'yashil';
    if (kun === 0 || kirish === 0) rang = 'qizil';
    else if (kun <= OGOH_KUN || (kirish !== null && kirish <= OGOH_KIRISH)) rang = 'sariq';

    let matn = t('{0} kun qoldi', kun);
    if (kirish !== null) matn = t('{0} kun · {1} kiriş qoldi', kun, kirish);
    if (rang === 'qizil') matn = t('Tugagan');

    return { tur: a.tur, kun, kirish, faol, rang, matn };
  },

  // Bekor qilinmagan barça yozuvlar (qarz ham) va faqat qölga tekkan pul
  yozuvlar() { return this.m.tolovlar.filter((x) => !x.bekor); },
  tolovlar() { return this.yozuvlar().filter((x) => x.usul !== 'qarz'); },

  // Bitta qarz yozuvidan qancha tölanmagan
  qarzQoldigi(qarz) {
    return qarz.summa - this.tushum(this.yozuvlar().filter((x) => x.qarzId === qarz.id));
  },
  mijozQarzi(mijozId) {
    return this.yozuvlar()
      .filter((x) => x.usul === 'qarz' && x.mijozId === mijozId)
      .reduce((s, x) => s + this.qarzQoldigi(x), 0);
  },

  // Qarzni töliq yoki qisman tölaş (eng eskisidan boşlab)
  qarzTola(mijoz, summa, usul) {
    let qoldi = Math.min(summa, this.mijozQarzi(mijoz.id));
    const qarzlar = this.yozuvlar().filter((x) => x.usul === 'qarz' && x.mijozId === mijoz.id);
    for (const qarz of qarzlar) {
      const bolak = Math.min(qoldi, this.qarzQoldigi(qarz));
      if (bolak <= 0) continue;
      // Avval tarif qismi, keyin bar qismi yopiladi
      const tolangan = qarz.summa - this.qarzQoldigi(qarz);
      const tarif = Math.max(0, Math.min(bolak, qarz.tarif - tolangan));
      this.tolovQosh({ summa: bolak, usul, mijoz, tarif, bar: bolak - tarif, izoh: 'Qarz tölandi', qarzId: qarz.id });
      qoldi -= bolak;
    }
  },

  // Bar ombori: qoldiq = null bölsa, hisoblanmaydi
  mahsulot(id) { return this.m.mahsulotlar.find((p) => p.id === id); },
  // Har bir kirim-çiqim alohida yozuv: ikki qurilmada sotilsa ham hisob buzilmaydi.
  // qoldiq = boşi + barça harakatlar (boşi = null bölsa, hisoblanmaydi)
  harakatYigindisi(pid) {
    return this.m.harakatlar.filter((h) => h.pid === pid).reduce((s, h) => s + h.son, 0);
  },
  omborHisobla() {
    this.m.mahsulotlar.forEach((p) => {
      p.qoldiq = Number.isFinite(p.boshi) ? Math.max(0, p.boshi + this.harakatYigindisi(p.id)) : null;
    });
  },
  omborOzgartir(pid, son) {
    const p = this.mahsulot(pid);
    if (!p || !Number.isFinite(p.boshi)) return;
    this.m.harakatlar.push({ id: yangiId(), pid, son });
    this.omborHisobla();
  },
  // Foydalanuvçi qoldiqni qölda kiritganda
  qoldiqQoy(p, qoldiq) {
    if (qoldiq === null) p.boshi = null;
    else if (!Number.isFinite(p.boshi)) p.boshi = qoldiq - this.harakatYigindisi(p.id);
    else if (qoldiq !== p.qoldiq) this.omborOzgartir(p.id, qoldiq - (p.boshi + this.harakatYigindisi(p.id)));
    this.omborHisobla();
  },

  // Abonementni qölda özgartiriş (tur = 'kunlik' bölsa, abonement olib taşlanadi)
  tarifOzgartir(mijoz, { tur, tugaydi, qolganKirish }) {
    if (tur === 'kunlik') {
      mijoz.abonement = null;
      return;
    }
    const eski = mijoz.abonement;
    const kirishlar = eski?.kirishlar ?? [];
    mijoz.abonement = {
      tur, tugaydi, kirishlar,
      boshlandi: eski?.boshlandi ?? sanaMatni(),
      kirishJami: tur === 'vip' ? null : kirishlar.length + qolganKirish,
    };
  },

  tushum(royxat, maydon = 'summa') { return royxat.reduce((s, x) => s + x[maydon], 0); },

  // Muddati tugagan yoki tugayotgan abonementli mijozlar
  tugayotganlar() {
    return this.m.mijozlar.filter((x) => x.abonement && this.holat(x).rang !== 'yashil');
  },

  tolovQosh({ summa, usul, mijoz, tarif = 0, bar = 0, izoh, ...qoshimcha }) {
    this.m.tolovlar.push({
      id: yangiId(), vaqt: new Date().toISOString(), sana: sanaMatni(),
      mijozId: mijoz?.id ?? null, ism: mijoz?.ism ?? '', summa, usul, tarif, bar, izoh, ...qoshimcha,
    });
  },

  // Oylik yoki VIP sotiş. Amaldagi bir xil abonement bölsa, ustiga qöşiladi.
  abonementSot(mijoz, tur, usul, narx = this.m.sozlama.narx[tur]) {
    const tarif = TARIF[tur];
    const eski = this.holat(mijoz);
    const bugun = sanaMatni();
    // Tölov bekor qilinsa, qaytariş uçun oldingi holat
    const oldingi = mijoz.abonement ? JSON.parse(JSON.stringify(mijoz.abonement)) : null;

    if (eski && eski.tur === tur && eski.kun > 0 && eski.kirish !== 0) {
      const a = mijoz.abonement;
      a.tugaydi = kunQosh(a.tugaydi, tarif.kun);
      if (a.kirishJami !== null) a.kirishJami += tarif.kirish;
    } else {
      mijoz.abonement = {
        tur, boshlandi: bugun, tugaydi: kunQosh(bugun, tarif.kun - 1),
        kirishJami: tarif.kirish, kirishlar: [],
      };
    }
    this.tolovQosh({ summa: narx, usul, mijoz, tarif: narx, izoh: `${tarif.nom} abonement`, oldingi });

    // Mijoz hozir kunlik bilan zalda bölsa, taşrif abonementga ötadi
    const ochiq = this.ochiqTashriflar().find((v) => v.mijozId === mijoz.id && v.tur === 'kunlik');
    if (ochiq) {
      this.m.tolovlar.at(-1).almashgan = { tashrifId: ochiq.id, tarifNarx: ochiq.tarifNarx };
      Object.assign(ochiq, { tur, tarifNarx: 0, hisoblandi: null });
      if (!mijoz.abonement.kirishlar.includes(sanaMatni())) {
        ochiq.hisoblandi = sanaMatni();
        mijoz.abonement.kirishlar.push(ochiq.hisoblandi);
      }
    }
  },

  // Mijozni zalga kiritiş va şkaf biriktiriş
  kirit(mijoz, shkaf) {
    const ochiq = this.ochiqTashriflar();
    if (ochiq.some((t) => t.shkaf === shkaf)) return t('Bu şkaf band');
    if (ochiq.some((t) => t.mijozId === mijoz.id)) return t('Bu mijoz allaqaçon zalda');

    const holat = this.holat(mijoz);
    const abonementli = Boolean(holat?.faol);
    const narx = abonementli ? 0 : this.m.sozlama.narx.kunlik;
    if (!abonementli && !narx) return t('Avval Sozlamalarda kunlik narxni kiriting');

    let hisoblandi = null;
    if (abonementli && !mijoz.abonement.kirishlar.includes(sanaMatni())) {
      hisoblandi = sanaMatni();
      mijoz.abonement.kirishlar.push(hisoblandi);
    }

    this.m.tashriflar.push({
      id: yangiId(), mijozId: mijoz.id, ism: mijoz.ism, shkaf,
      tur: abonementli ? holat.tur : 'kunlik', tarifNarx: narx, hisoblandi,
      sana: sanaMatni(), kirdi: new Date().toISOString(), chiqdi: null, xaridlar: [],
    });
    return null;
  },

  xaridQosh(tashrif, p) {
    const bor = tashrif.xaridlar.find((x) => x.pid === p.id && x.narx === p.narx);
    if (bor) bor.soni += 1;
    else tashrif.xaridlar.push({ pid: p.id, nom: p.nom, narx: p.narx, soni: 1 });
  },

  barSummasi(t) { return t.xaridlar.reduce((s, x) => s + x.narx * x.soni, 0); },
  hisob(t) { return t.tarifNarx + this.barSummasi(t); },

  yakunla(tashrif, usul) {
    const summa = this.hisob(tashrif);
    if (summa > 0) {
      this.tolovQosh({
        summa, usul, mijoz: { id: tashrif.mijozId, ism: tashrif.ism },
        tarif: tashrif.tarifNarx, bar: this.barSummasi(tashrif), izoh: 'Taşrif', tashrifId: tashrif.id,
      });
    }
    tashrif.chiqdi = new Date().toISOString();
  },

  // Bardan alohida savdo (şkafsiz)
  barSavdo(savat, usul) {
    const summa = this.barSummasi({ xaridlar: savat });
    savat.forEach((x) => this.omborOzgartir(x.pid, -x.soni));
    this.tolovQosh({ summa, usul, mijoz: null, bar: summa, izoh: 'Bar savdosi', xaridlar: savat });
  },

  // Xato tölovni bekor qiliş. Natija: foydalanuvçiga körsatiladigan xabar.
  tolovBekor(id) {
    const tolov = this.m.tolovlar.find((x) => x.id === id);
    if (!tolov || tolov.bekor) return { xato: t('Tölov topilmadi') };

    if (tolov.usul === 'qarz' && this.yozuvlar().some((x) => x.qarzId === tolov.id)) {
      return { xato: t('Avval şu qarz böyiça qilingan tölovni bekor qiling') };
    }
    // Taşrif hisobi qayta oçiladi, buning uçun şkaf böş böliş kerak
    const tashrif = tolov.tashrifId && this.tashrif(tolov.tashrifId);
    if (tashrif && this.ochiqTashriflar().some((x) =>
      x.shkaf === tashrif.shkaf || x.mijozId === tashrif.mijozId)) {
      return { xato: t('{0}-şkaf band yoki mijoz zalda. Avval uni yakunlang.', tashrif.shkaf) };
    }

    if (tolov.oldingi !== undefined) {
      const keyingi = this.yozuvlar().some((x) =>
        x.mijozId === tolov.mijozId && x.oldingi !== undefined && x.vaqt > tolov.vaqt);
      if (keyingi) return { xato: t('Avval şu mijozning keyingi abonement tölovini bekor qiling') };
      const mijoz = this.mijoz(tolov.mijozId);
      if (mijoz) mijoz.abonement = tolov.oldingi;
      const almashgan = tolov.almashgan && this.tashrif(tolov.almashgan.tashrifId);
      if (almashgan && !almashgan.chiqdi) {
        Object.assign(almashgan, { tur: 'kunlik', tarifNarx: tolov.almashgan.tarifNarx, hisoblandi: null });
      }
    }
    if (tolov.izoh === 'Bar savdosi') {
      (tolov.xaridlar || []).forEach((x) => this.omborOzgartir(x.pid, x.soni));
    }
    tolov.bekor = true;

    if (tashrif) {
      tashrif.chiqdi = null;
      return { matn: t('Bekor qilindi. {0}-şkaf hisobi qayta oçildi.', tashrif.shkaf) };
    }
    return { matn: t('Tölov bekor qilindi') };
  },

  // Xato kiritilgan taşrifni böliq qolmaydigan qilib öçiriş
  bekorQil(tashrif) {
    const a = this.mijoz(tashrif.mijozId)?.abonement;
    if (a && tashrif.hisoblandi) a.kirishlar = a.kirishlar.filter((s) => s !== tashrif.hisoblandi);
    tashrif.xaridlar.forEach((x) => this.omborOzgartir(x.pid, x.soni));
    this.m.tashriflar = this.m.tashriflar.filter((t) => t.id !== tashrif.id);
  },
};
