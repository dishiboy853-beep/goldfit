// Mijozlar sahifasi: röyxat, tarix va abonement

const Mijozlar = {
  filtr: 'hammasi',

  qidir(matn = '') {
    const s = matn.trim().toLowerCase();
    return Ombor.malumot.mijozlar
      .filter((m) => m.ism.toLowerCase().includes(s) || m.tel.includes(s))
      .sort((a, b) => a.ism.localeCompare(b.ism));
  },

  saralangan(matn) {
    const bugungi = new Set(Ombor.malumot.tashriflar.filter((v) => v.sana === sanaMatni()).map((v) => v.mijozId));
    const tugayotgan = new Set(Mantiq.tugayotganlar().map((m) => m.id));
    const shart = {
      hammasi: () => true,
      bugun: (m) => bugungi.has(m.id),
      abonement: (m) => m.abonement,
      tugayotgan: (m) => tugayotgan.has(m.id),
      qarzdor: (m) => Mantiq.mijozQarzi(m.id) > 0,
    }[this.filtr];
    return this.qidir(matn).filter(shart);
  },

  chiz(joy) {
    const filtrlar = {
      hammasi: t('Hammasi'), bugun: t('Bugun kelganlar'),
      abonement: t('Oylik va VIP'), tugayotgan: t('Muddati tugayotgan'),
      qarzdor: t('Qarzdorlar'),
    };
    joy.innerHTML = `
      <div class="qator">${tanlagich(filtrlar, this.filtr, 'filtr')}</div>
      <div class="qator">
        <input id="mijozQidiruv" placeholder="${t('Ism yoki telefon')}">
        <button class="tugma asosiy" data-amal="yangi">+ ${t('Yangi mijoz')}</button>
      </div>
      <div class="royxat" id="mijozRoyxati"></div>`;

    const yangila = () => {
      el('mijozRoyxati').innerHTML =
        this.saralangan(el('mijozQidiruv').value).map((m) => mijozSatri(m, 'och')).join('')
        || boshliq(t('Röyxat böş'));
    };
    el('mijozQidiruv').oninput = yangila;
    yangila();

    ulash(joy, {
      filtr: (k) => { this.filtr = k; Ilova.chiz(); },
      yangi: () => this.tahrir(null, (m) => this.malumotOynasi(m)),
      och: (id) => this.malumotOynasi(Mantiq.mijoz(id)),
    });
  },

  // Yangi mijoz qöşiş yoki mavjudini özgartiriş
  tahrir(mijoz, keyin, ism = '') {
    Oyna.och(t(mijoz ? 'Mijozni özgartiriş' : 'Yangi mijoz'), `
      <label><span>${t('Ism, familiya')}</span><input id="mIsm" value="${toza(mijoz?.ism ?? ism)}"></label>
      <label><span>${t('Telefon')}</span><input id="mTel" type="tel" value="${toza(mijoz?.tel ?? '')}"></label>
      <button class="tugma asosiy" data-amal="saqla">${t('Saqlaş')}</button>
    `, {
      saqla: async () => {
        const yangiIsm = el('mIsm').value.trim();
        if (!yangiIsm) return xabar(t('Ismni yozing'));
        const m = mijoz || { id: yangiId(), abonement: null };
        m.ism = yangiIsm;
        m.tel = el('mTel').value.trim();
        if (!mijoz) Ombor.malumot.mijozlar.push(m);
        Mantiq.ochiqTashriflar().filter((v) => v.mijozId === m.id).forEach((v) => { v.ism = m.ism; });
        await Ombor.saqla();
        Oyna.yop();
        Ilova.chiz();
        keyin?.(m);
      },
    });
  },

  malumotOynasi(m) {
    const a = m.abonement;
    const tashriflar = Ombor.malumot.tashriflar.filter((v) => v.mijozId === m.id).reverse().slice(0, 10);
    const tolovlar = Ombor.malumot.tolovlar.filter((x) => x.mijozId === m.id).reverse().slice(0, 10);

    Oyna.och(m.ism, `
      <p class="xira">${toza(m.tel)}</p>
      <p>${holatBelgisi(m)}</p>
      ${a ? `<p class="xira">${t('Muddat')}: ${chiroyliSana(a.boshlandi)} — ${chiroyliSana(a.tugaydi)} · ${t('{0} marta kelgan', a.kirishlar.length)}</p>` : ''}
      ${Mantiq.mijozQarzi(m.id) ? `
        <div class="jami"><span>${t('Qarzi')}</span><span>${pul(Mantiq.mijozQarzi(m.id))}</span></div>
        <div class="qator"><button class="tugma asosiy" data-amal="qarz">${t('Qarzni qabul qiliş')}</button></div>` : ''}
      <h3>${t('Abonement sotiş')}</h3>
      <div class="qator">
        <button class="tugma asosiy" data-amal="sot" data-qiymat="oylik">${t('Oylik')}</button>
        <button class="tugma asosiy" data-amal="sot" data-qiymat="vip">VIP</button>
        <button class="tugma" data-amal="tarif">${t('Tarifni özgartiriş')}</button>
        <button class="tugma" data-amal="tahrir">${t('Ism, telefon')}</button>
      </div>
      <h3>${t('Oxirgi tölovlar')}</h3>
      <div class="royxat">${tolovlar.map((x) => tolovSatri(x, true)).join('') || boshliq(t('Hali tölov yöq'))}</div>
      <h3>${t('Oxirgi taşriflar')}</h3>
      <div class="royxat">${tashriflar.map((v) => `
        <div class="satr">
          <div class="chap">${chiroyliSana(v.sana)} · ${soat(v.kirdi)} — ${v.chiqdi ? soat(v.chiqdi) : t('zalda')}</div>
          <div class="ong xira">${t('{0}-şkaf', v.shkaf)}</div>
        </div>`).join('') || boshliq(t('Hali kelmagan'))}</div>
      <h3></h3>
      <button class="tugma xavfli kichik" data-amal="ochir">${t('Mijozni öçiriş')}</button>
    `, {
      sot: (tur) => this.sotishOynasi(m, tur, () => this.malumotOynasi(m)),
      tahrir: () => this.tahrir(m, () => this.malumotOynasi(m)),
      qarz: () => this.qarzOynasi(m),
      tarif: () => this.tarifTahrir(m),
      bekorTolov: async (id) => {
        if (await tolovniBekorQil(id)) this.malumotOynasi(m);
      },
      ochir: async () => {
        if (Mantiq.ochiqTashriflar().some((v) => v.mijozId === m.id)) {
          return xabar(t('Mijoz hozir zalda, avval hisobini yakunlang'));
        }
        if (Mantiq.mijozQarzi(m.id)) return xabar(t('Mijozning qarzi bor, avval uni yoping'));
        if (!confirm(t("Mijoz öçirilsinmi? Tölovlar hisobotda saqlanib qoladi."))) return;
        Ombor.malumot.mijozlar = Ombor.malumot.mijozlar.filter((x) => x.id !== m.id);
        await Ombor.saqla();
        Oyna.yop();
        Ilova.chiz();
      },
    });
  },

  qarzOynasi(m) {
    const qarz = Mantiq.mijozQarzi(m.id);
    Oyna.och(t('Qarzni qabul qiliş'), `
      <p>${toza(m.ism)} · ${t('Qarzi')}: ${pul(qarz)}</p>
      <label><span>${t('Qancha töladi (söm)')}</span><input id="qSumma" type="number" inputmode="numeric" value="${qarz}"></label>
      ${tolovTugmalari('tola')}
    `, {
      tola: async (usul) => {
        const summa = Math.round(Number(el('qSumma').value));
        if (!(summa > 0 && summa <= qarz)) return xabar(t('Summani töğri kiriting'));
        Mantiq.qarzTola(m, summa, usul);
        await Ombor.saqla();
        Ilova.chiz();
        this.malumotOynasi(m);
      },
    });
  },

  tarifTahrir(m) {
    const h = Mantiq.holat(m);
    let tur = h?.tur ?? 'kunlik';
    Oyna.och(t('Tarifni özgartiriş'), `
      <p>${toza(m.ism)}</p>
      <p class="xira">${t('Bu yerda pul olinmaydi, faqat tarif tuzatiladi.')}</p>
      <div class="qator" id="turTanlov"></div>
      <label><span>${t('Tugaş sanasi')}</span><input id="aTugaydi" type="date" value="${m.abonement?.tugaydi ?? kunQosh(sanaMatni(), 29)}"></label>
      <label><span>${t('Qolgan kirişlar (faqat oylik)')}</span><input id="aKirish" type="number" min="0" value="${h?.kirish ?? TARIF.oylik.kirish}"></label>
      <button class="tugma asosiy" data-amal="saqla">${t('Saqlaş')}</button>
    `, {
      tur: (k) => { tur = k; chizTur(); },
      saqla: async () => {
        const tugaydi = el('aTugaydi').value;
        const qolganKirish = Math.round(Number(el('aKirish').value));
        if (tur !== 'kunlik' && (!tugaydi || !(qolganKirish >= 0))) return xabar(t('Sana va sonni töğri kiriting'));
        Mantiq.tarifOzgartir(m, { tur, tugaydi, qolganKirish });
        await Ombor.saqla();
        Ilova.chiz();
        this.malumotOynasi(m);
      },
    });
    const chizTur = () => {
      el('turTanlov').innerHTML = tanlagich({ kunlik: t('Kunlik'), oylik: t('Oylik'), vip: 'VIP' }, tur, 'tur');
    };
    chizTur();
  },

  sotishOynasi(mijoz, tur, keyin) {
    const narx = Ombor.malumot.sozlama.narx[tur];
    const nom = t(TARIF[tur].nom);
    if (!narx) return xabar(t('Avval Sozlamalarda {0} narxini kiriting', nom));

    const eski = Mantiq.holat(mijoz);
    const kuyadi = eski && eski.tur !== tur && eski.faol;

    Oyna.och(`${nom} ${t('abonement')}`, `
      <p>${toza(mijoz.ism)}</p>
      ${kuyadi ? `<p class="xato">${t('Diqqat: amaldagi {0} ({1}) bekor böladi.', t(TARIF[eski.tur].nom), eski.matn)}</p>` : ''}
      <label><span>${t('Narxi (çegirma bölsa özgartiring)')}</span><input id="aNarx" type="number" min="1" inputmode="numeric" value="${narx}"></label>
      ${tolovTugmalari('tola', true)}
    `, {
      tola: async (usul) => {
        const summa = Math.round(Number(el('aNarx').value));
        if (!(summa > 0)) return xabar(t('Summani töğri kiriting'));
        Mantiq.abonementSot(mijoz, tur, usul, summa);
        await Ombor.saqla();
        Ilova.chiz();
        xabar(t('Abonement yoqildi'));
        keyin();
      },
    });
  },
};
