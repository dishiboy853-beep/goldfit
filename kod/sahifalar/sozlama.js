// Sozlamalar: til, köriniş, narxlar, şkaflar, PIN va zaxira nusxa

const Sozlama = {
  chiz(joy) {
    const s = Ombor.malumot.sozlama;
    const son = (id, nom, qiymat) =>
      `<label><span>${nom}</span><input id="${id}" type="number" min="0" inputmode="numeric" value="${qiymat}"></label>`;

    joy.innerHTML = `
      <div class="bolimlar">
        <div class="karta">
          <h3>${t('Tarif narxlari (söm)')}</h3>
          ${son('sKunlik', t('Kunlik'), s.narx.kunlik)}
          ${son('sOylik', t('Oylik (30 kun içida 15 kiriş)'), s.narx.oylik)}
          ${son('sVip', t('VIP (30 kun, har kuni)'), s.narx.vip)}
          ${son('sShkaf', t('Şkaflar soni'), s.shkafSoni)}
          <button class="tugma asosiy" data-amal="saqla">${t('Saqlaş')}</button>
        </div>
        <div class="karta">
          <h3>${t('Qurilmalarni ulaş')}</h3>
          ${this.ulanishQismi()}
          <h3>${t('PIN-kod')}</h3>
          <div class="qator">
            <button class="tugma asosiy" data-amal="pin">${t(s.pin ? 'PIN-kodni almaştiriş' : 'PIN-kod qöyiş')}</button>
            ${s.pin ? `<button class="tugma" data-amal="pinOchir">${t('PIN-kodni öçiriş')}</button>` : ''}
          </div>
          <h3>${t('Til')}</h3>
          ${tanlagich({ lotin: 'Lotinça', kirill: 'Кириллча' }, s.til, 'til')}
          <h3>${t('Körinişi')}</h3>
          ${tanlagich({ qorongi: t('Qoronği'), yorug: t('Yoruğ') }, s.mavzu, 'mavzu')}
          <h3>${t('Zaxira nusxa')}</h3>
          <p class="xira">${t('Har kuni iş oxirida nusxa oling va uni boşqa joyda saqlang.')}</p>
          <p class="xira">${t('Oxirgi nusxa')}: ${s.zaxiraSana ? chiroyliSana(s.zaxiraSana) : t('hali olinmagan')}</p>
          <div class="qator" style="margin-top:10px">
            <button class="tugma asosiy" data-amal="zaxira">${t('Zaxira nusxa oliş')}</button>
            <button class="tugma" data-amal="tanla">${t('Nusxadan tiklaş')}</button>
            <input type="file" id="sFayl" accept=".json" class="yashirin">
          </div>
          <h3>${t('Restart')}</h3>
          <p class="xira">${t('Mijozlar, taşriflar, tuşum va xarajatlar öçadi. Narxlar, mahsulotlar va PIN qoladi.')}</p>
          <div class="qator" style="margin-top:10px">
            <button class="tugma xavfli" data-amal="restart">${t('Hammasini yangidan boşlaş')}</button>
          </div>
        </div>
      </div>`;

    el('sFayl').onchange = async () => {
      const fayl = el('sFayl').files[0];
      if (!fayl || !confirm(t("Hozirgi ma'lumotlar nusxadagisi bilan almaştiriladi. Davom etasizmi?"))) return;
      try {
        await Ombor.tikla(await fayl.text());
        Ilova.sozlamaQolla();
        xabar(t("Ma'lumotlar tiklandi"));
      } catch {
        xabar(t('Bu GOLDFIT zaxira fayli emas'));
      }
    };

    ulash(joy, {
      saqla: () => this.saqla(),
      restart: () => this.restartOynasi(),
      pin: () => this.pinOynasi(),
      ulan: () => this.ulanishOynasi(),
      sinxron: async () => { await Sinxron.ishga(); Ilova.chiz(); },
      uzil: async () => {
        if (!confirm(t("Serverdan çiqilsinmi? Ma'lumot şu qurilmada qoladi."))) return;
        await Sinxron.uzil();
        Ilova.chiz();
      },
      pinOchir: () => this.pinOchirOynasi(),
      til: (til) => this.ozgartir({ til }),
      mavzu: (mavzu) => this.ozgartir({ mavzu }),
      zaxira: async () => { await Ombor.zaxiraOl(); Ilova.chiz(); },
      tanla: () => el('sFayl').click(),
    });
  },

  ulanishQismi() {
    if (!Sinxron.sozlangan()) return `<p class="xira">${t('Server hali sozlanmagan.')}</p>`;
    if (!Sinxron.ulangan()) {
      return `<div class="qator"><button class="tugma asosiy" data-amal="ulan">${t('Serverga kiriş')}</button></div>`;
    }
    return `
      <p class="xira">${toza(Sinxron.holat.email)} · ${Sinxron.matn()}</p>
      <div class="qator" style="margin-top:10px">
        <button class="tugma" data-amal="sinxron">${t('Hozir sinxronlaş')}</button>
        <button class="tugma" data-amal="uzil">${t('Çiqiş')}</button>
      </div>`;
  },

  ulanishOynasi() {
    Oyna.och(t('Serverga kiriş'), `
      <label><span>Email</span><input id="uEmail" type="email" autocomplete="username"></label>
      <label><span>${t('Parol')}</span><input id="uParol" class="maxfiy" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <button class="tugma asosiy" data-amal="kir">${t('Kiriş')}</button>
    `, {
      kir: async () => {
        try {
          await Sinxron.ulan(el('uEmail').value.trim(), el('uParol').value);
        } catch (e) {
          return xabar(e.status === 400 ? t('Email yoki parol notöğri') : t('Server bilan aloqa yöq'));
        }
        Oyna.yop();
        Ilova.chiz();
      },
    });
  },

  pinMaydoni(id, nom) {
    return `<label><span>${nom}</span><input id="${id}" class="maxfiy" inputmode="numeric" autocomplete="off"></label>`;
  },

  // PIN qöyiş yoki almaştiriş. Almaştirişda eski PIN söraladi.
  pinOynasi() {
    const eski = Ombor.malumot.sozlama.pin;
    Oyna.och(t(eski ? 'PIN-kodni almaştiriş' : 'PIN-kod qöyiş'), `
      ${eski ? this.pinMaydoni('pEski', t('Eski PIN-kod')) : ''}
      ${this.pinMaydoni('pYangi', t('Yangi PIN-kod (kamida 4 ta raqam)'))}
      ${this.pinMaydoni('pTakror', t('Yangi PIN-kodni takrorlang'))}
      <p class="xira">${t('PIN-kodni yozib qöying: unutilsa, tiklab bölmaydi.')}</p>
      <button class="tugma asosiy" data-amal="saqla">${t('Saqlaş')}</button>
    `, {
      saqla: async () => {
        const yangi = el('pYangi').value.trim();
        if (eski && el('pEski').value !== eski) return xabar(t('Eski PIN-kod notöğri'));
        if (!/^\d{4,}$/.test(yangi)) return xabar(t('PIN-kod kamida 4 ta raqamdan iborat bölsin'));
        if (yangi !== el('pTakror').value.trim()) return xabar(t('Ikkala PIN-kod bir xil emas'));
        await this.ozgartir({ pin: yangi });
        Oyna.yop();
        xabar(t('PIN-kod saqlandi'));
      },
    });
  },

  pinOchirOynasi() {
    Oyna.och(t('PIN-kodni öçiriş'), `
      ${this.pinMaydoni('pEski', t('Hozirgi PIN-kod'))}
      <button class="tugma xavfli" data-amal="ochir">${t('Öçiriş')}</button>
    `, {
      ochir: async () => {
        if (el('pEski').value !== Ombor.malumot.sozlama.pin) return xabar(t('PIN-kod notöğri'));
        await this.ozgartir({ pin: '' });
        Oyna.yop();
        xabar(t('PIN-kod öçirildi'));
      },
    });
  },

  restartOynasi() {
    const pin = Ombor.malumot.sozlama.pin;
    Oyna.och(t('Hammasini yangidan boşlaş'), `
      <p class="xato">${t("Diqqat: mijozlar va tuşum öçadi. Avval zaxira nusxa avtomatik yuklab olinadi.")}</p>
      ${Sinxron.ulangan() ? `<p class="xato">${t('Barça ulangan qurilmalarda ham öçadi.')}</p>` : ''}
      <label><span>${t('Tasdiqlaş uçun HA deb yozing')}</span><input id="rSoz" autocomplete="off"></label>
      ${pin ? `<label><span>PIN</span><input id="rPin" class="maxfiy" inputmode="numeric" autocomplete="off"></label>` : ''}
      <button class="tugma xavfli" data-amal="tasdiq">${t('Öçiriş va yangidan boşlaş')}</button>
    `, {
      tasdiq: async () => {
        if (!['HA', 'ҲА'].includes(el('rSoz').value.trim().toUpperCase())) return xabar(t('HA deb yozing'));
        if (pin && el('rPin').value !== pin) return xabar(t('PIN-kod notöğri'));
        await Ombor.zaxiraOl();
        await Ombor.qaytaBoshla();
        Bar.savat = [];
        Oyna.yop();
        Ilova.chiz();
        xabar(t('Yangidan boşlandi'));
      },
    });
  },

  async ozgartir(yangi) {
    Object.assign(Ombor.malumot.sozlama, yangi);
    await Ombor.saqla();
    Ilova.sozlamaQolla();
  },

  async saqla() {
    const oqi = (id) => Math.round(Number(el(id).value));
    const narx = { kunlik: oqi('sKunlik'), oylik: oqi('sOylik'), vip: oqi('sVip') };
    const shkafSoni = oqi('sShkaf');
    const engKatta = Math.max(0, ...Mantiq.ochiqTashriflar().map((v) => v.shkaf));

    if (Object.values(narx).some((n) => !(n >= 0))) return xabar(t('Narx manfiy bölmaydi'));
    if (!(shkafSoni >= 1 && shkafSoni <= 1000)) return xabar(t('Şkaflar soni 1 dan 1000 gaça'));
    if (shkafSoni < engKatta) return xabar(t('{0}-şkaf band, undan kamaytirib bölmaydi', engKatta));

    Object.assign(Ombor.malumot.sozlama, { narx, shkafSoni });
    await Ombor.saqla();
    Ilova.chiz();
    xabar(t('Saqlandi'));
  },
};
