// Bar sahifasi: alohida savdo va mahsulotlar röyxati

const Bar = {
  savat: [],

  // Bir-biridan aniq ajraladigan ranglar
  ranglar: ['#3b9eff', '#ff6b6b', '#2fbf71', '#ffa931', '#b583ff', '#ff6fb5', '#20c4c4', '#d8c22a', '#a8845c', '#8d99ae'],

  // Rang tanlanmagan bölsa, mahsulot nomiga qarab aniqlanadi
  rang(p) {
    if (this.ranglar[p.rang]) return this.ranglar[p.rang];
    const nom = p.nom.trim().toLowerCase();
    let son = 0;
    for (const harf of nom) son = (son * 31 + harf.codePointAt(0)) >>> 0;
    return this.ranglar[son % this.ranglar.length];
  },

  tugmalar(amal) {
    const royxat = Ombor.malumot.mahsulotlar;
    if (!royxat.length) return boshliq(t('Mahsulotlar "Bar" bölimida qöşiladi'));
    return `<div class="tovarlar">${royxat.map((p) => `
      <button class="tugma rangli" style="--rang:${this.rang(p)}" data-amal="${amal}" data-qiymat="${p.id}">
        ${toza(p.nom)}<span class="xira">${pul(p.narx)}</span>
        ${Number.isFinite(p.qoldiq) ? `<span class="xira">${t('{0} ta qoldi', p.qoldiq)}</span>` : ''}
      </button>`).join('')}</div>`;
  },

  qoldiqBelgisi(p) {
    if (!Number.isFinite(p.qoldiq)) return '';
    const rang = p.qoldiq === 0 ? 'qizil' : p.qoldiq <= 5 ? 'sariq' : 'oddiy';
    return `<span class="belgi ${rang}">${t('{0} ta qoldi', p.qoldiq)}</span>`;
  },

  chiz(joy) {
    const jami = Mantiq.barSummasi({ xaridlar: this.savat });
    const topish = (id) => Ombor.malumot.mahsulotlar.find((p) => p.id === id);

    joy.innerHTML = `
      <div class="bolimlar">
        <div class="karta">
          <h3>${t('Tez savdo (şkafsiz)')}</h3>
          ${this.tugmalar('savatga')}
          ${this.savat.length ? `
            <h3>${t('Savat')}</h3>
            <div class="royxat">${this.savat.map((x) => `
              <div class="satr"><div class="chap">${toza(x.nom)} × ${x.soni}</div><div class="ong">${pul(x.narx * x.soni)}</div></div>`).join('')}
            </div>
            <div class="jami"><span>${t('Jami')}</span><span>${pul(jami)}</span></div>
            ${tolovTugmalari('sot')}
            <button class="tugma kichik" data-amal="tozala">${t('Savatni tozalaş')}</button>` : ''}
        </div>
        <div class="karta">
          <h3>${t('Mahsulotlar')}</h3>
          <div class="qator"><button class="tugma asosiy" data-amal="yangi">+ ${t("Mahsulot qöşiş")}</button></div>
          <div class="royxat">${Ombor.malumot.mahsulotlar.map((p) => `
            <button class="satr rangli" style="--rang:${this.rang(p)}" data-amal="och" data-qiymat="${p.id}">
              <div class="chap"><span class="nuqta"></span>${toza(p.nom)}</div>
              <div class="ong">${this.qoldiqBelgisi(p)}${pul(p.narx)}</div>
            </button>`).join('') || boshliq(t('Hali mahsulot yöq'))}
          </div>
        </div>
      </div>`;

    ulash(joy, {
      savatga: (id) => {
        const p = topish(id);
        const savatda = this.savat.filter((x) => x.pid === id).reduce((s, x) => s + x.soni, 0);
        if (Number.isFinite(p.qoldiq) && savatda >= p.qoldiq) return xabar(t('Omborda qolmagan'));
        Mantiq.xaridQosh({ xaridlar: this.savat }, p);
        Ilova.chiz();
      },
      tozala: () => { this.savat = []; Ilova.chiz(); },
      sot: async (usul) => {
        Mantiq.barSavdo(this.savat, usul);
        this.savat = [];
        await Ombor.saqla();
        Ilova.chiz();
        xabar(t('Savdo yozildi'));
      },
      yangi: () => this.tahrir(null),
      och: (id) => this.tahrir(topish(id)),
    });
  },

  tahrir(p) {
    const tugat = async () => {
      await Ombor.saqla();
      Oyna.yop();
      Ilova.chiz();
    };
    let rang = p?.rang ?? null;
    const chizRang = () => {
      el('pRang').innerHTML = `
        <button class="tugma kichik ${rang === null ? 'asosiy' : ''}" data-amal="rang" data-qiymat="">${t('Avto')}</button>
        ${this.ranglar.map((r, i) => `
          <button class="rang-tanlov ${rang === i ? 'faol' : ''}" style="--rang:${r}" data-amal="rang" data-qiymat="${i}" aria-label="${i + 1}"></button>`).join('')}`;
    };
    Oyna.och(t(p ? 'Mahsulotni özgartiriş' : 'Yangi mahsulot'), `
      <label><span>${t('Nomi')}</span><input id="pNom" value="${toza(p?.nom ?? '')}"></label>
      <label><span>${t('Narxi (söm)')}</span><input id="pNarx" type="number" min="1" inputmode="numeric" value="${p?.narx ?? ''}"></label>
      <label><span>${t('Omborda nechta bor (hisoblamaslik uçun böş qoldiring)')}</span><input id="pQoldiq" type="number" min="0" inputmode="numeric" value="${p?.qoldiq ?? ''}"></label>
      <label><span>${t('Rangi')}</span></label>
      <div class="qator" id="pRang"></div>
      <div class="qator">
        <button class="tugma asosiy" data-amal="saqla">${t('Saqlaş')}</button>
        ${p ? `<button class="tugma xavfli" data-amal="ochir">${t('Öçiriş')}</button>` : ''}
      </div>
    `, {
      rang: (i) => { rang = i === '' ? null : Number(i); chizRang(); },
      saqla: () => {
        const nom = el('pNom').value.trim();
        const narx = Math.round(Number(el('pNarx').value));
        if (!nom || !(narx > 0)) return xabar(t('Nom va narxni töğri kiriting'));
        const matn = el('pQoldiq').value.trim();
        const qoldiq = matn === '' ? null : Math.max(0, Math.round(Number(matn)));
        if (p) {
          Object.assign(p, { nom, narx, rang });
          Mantiq.qoldiqQoy(p, qoldiq);
        } else {
          Ombor.malumot.mahsulotlar.push({ id: yangiId(), nom, narx, rang, boshi: qoldiq, qoldiq });
        }
        return tugat();
      },
      ochir: () => {
        if (!confirm(t('Mahsulot öçirilsinmi?'))) return;
        Ombor.malumot.mahsulotlar = Ombor.malumot.mahsulotlar.filter((x) => x.id !== p.id);
        return tugat();
      },
    });
    chizRang();
  },
};
