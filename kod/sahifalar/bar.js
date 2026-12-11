// Bar sahifasi: alohida savdo va mahsulotlar röyxati

const Bar = {
  savat: [],

  tugmalar(amal) {
    const royxat = Ombor.malumot.mahsulotlar;
    if (!royxat.length) return boshliq(t('Mahsulotlar "Bar" bölimida qöşiladi'));
    return `<div class="tovarlar">${royxat.map((p) => `
      <button class="tugma" data-amal="${amal}" data-qiymat="${p.id}">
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
            <button class="satr" data-amal="och" data-qiymat="${p.id}">
              <div class="chap">${toza(p.nom)}</div>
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
    Oyna.och(t(p ? 'Mahsulotni özgartiriş' : 'Yangi mahsulot'), `
      <label><span>${t('Nomi')}</span><input id="pNom" value="${toza(p?.nom ?? '')}"></label>
      <label><span>${t('Narxi (söm)')}</span><input id="pNarx" type="number" min="1" inputmode="numeric" value="${p?.narx ?? ''}"></label>
      <label><span>${t('Omborda nechta bor (hisoblamaslik uçun böş qoldiring)')}</span><input id="pQoldiq" type="number" min="0" inputmode="numeric" value="${p?.qoldiq ?? ''}"></label>
      <div class="qator">
        <button class="tugma asosiy" data-amal="saqla">${t('Saqlaş')}</button>
        ${p ? `<button class="tugma xavfli" data-amal="ochir">${t('Öçiriş')}</button>` : ''}
      </div>
    `, {
      saqla: () => {
        const nom = el('pNom').value.trim();
        const narx = Math.round(Number(el('pNarx').value));
        if (!nom || !(narx > 0)) return xabar(t('Nom va narxni töğri kiriting'));
        const matn = el('pQoldiq').value.trim();
        const qoldiq = matn === '' ? null : Math.max(0, Math.round(Number(matn)));
        if (p) Object.assign(p, { nom, narx, qoldiq });
        else Ombor.malumot.mahsulotlar.push({ id: yangiId(), nom, narx, qoldiq });
        return tugat();
      },
      ochir: () => {
        if (!confirm(t('Mahsulot öçirilsinmi?'))) return;
        Ombor.malumot.mahsulotlar = Ombor.malumot.mahsulotlar.filter((x) => x.id !== p.id);
        return tugat();
      },
    });
  },
};
