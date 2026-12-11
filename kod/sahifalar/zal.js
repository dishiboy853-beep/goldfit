// Zal sahifasi: körsatkiçlar, şkaflar, hisob va yakunlaş

const Zal = {
  qidiruv: '',

  chiz(joy) {
    const ochiq = Mantiq.ochiqTashriflar();
    const bugun = sanaMatni();
    const soni = Ombor.malumot.sozlama.shkafSoni;
    const tushum = Mantiq.tushum(Mantiq.tolovlar().filter((x) => x.sana === bugun));
    const karta = (rasm, nom, qiymat, amal = '') => `
      <${amal ? `button data-amal="${amal}"` : 'div'} class="karta">
        <span class="nom">${belgi(rasm)}${nom}</span><b>${qiymat}</b>
      </${amal ? 'button' : 'div'}>`;

    let kataklar = '';
    for (let n = 1; n <= soni; n++) {
      const v = ochiq.find((x) => x.shkaf === n);
      kataklar += v
        ? `<button class="shkaf band ${v.sana !== bugun ? 'eski' : ''}" data-amal="hisob" data-qiymat="${v.id}"
              data-izlash="${n} ${toza(v.ism.toLowerCase())}">
             <strong>${n}</strong><small>${toza(v.ism)}</small><small>${pul(Mantiq.hisob(v))}</small>
           </button>`
        : `<button class="shkaf" data-amal="bosh" data-qiymat="${n}" data-izlash="${n}">
             <strong>${n}</strong><small class="xira">${t('böş')}</small>
           </button>`;
    }

    const eski = ochiq.filter((v) => v.sana !== bugun).length;
    joy.innerHTML = `
      <div class="kartalar">
        ${karta('mijozlar', t('Zalda'), ochiq.length)}
        ${karta('kalit', t('Böş şkaflar'), soni - ochiq.length)}
        ${karta('pul', t('Bugungi tuşum'), pul(tushum))}
        ${karta('soat', t('Muddati tugayotgan'), Mantiq.tugayotganlar().length, 'tugayotgan')}
      </div>
      ${Ombor.malumot.tolovlar.length && Ombor.malumot.sozlama.zaxiraSana !== bugun
        ? `<p class="xira eslatma">${t('Bugun zaxira nusxa olinmagan (Sozlamalar bölimida).')}</p>` : ''}
      ${eski ? `<p class="xato">${t('Oldingi kundan yopilmagan taşriflar: {0} ta (qizil hoşiyali)', eski)}</p>` : ''}
      <div class="qator"><input id="zalQidiruv" placeholder="${t('Şkaf raqami yoki mijoz ismi')}" value="${toza(this.qidiruv)}"></div>
      <div class="shkaflar">${kataklar}</div>`;

    el('zalQidiruv').oninput = (h) => {
      this.qidiruv = h.target.value;
      this.sara();
    };
    this.sara();

    ulash(joy, {
      bosh: (n) => this.mijozTanla(Number(n)),
      hisob: (id) => this.hisobOynasi(id),
      tugayotgan: () => {
        Mijozlar.filtr = 'tugayotgan';
        Ilova.ot('mijozlar');
      },
    });
  },

  // Qidiruvga mos kelmagan şkaflarni xiralaştiradi
  sara() {
    const s = this.qidiruv.trim().toLowerCase();
    document.querySelectorAll('.shkaf').forEach((k) => {
      const matn = k.dataset.izlash;
      const mos = !s || (/^\d+$/.test(s) ? matn.split(' ')[0] === s : matn.includes(s));
      k.classList.toggle('xiralashgan', !mos);
    });
  },

  mijozTanla(shkaf) {
    Oyna.och(t('{0}-şkaf: mijozni tanlang', shkaf), `
      <div class="qator">
        <input id="qidiruv" placeholder="${t('Ism yoki telefon')}">
        <button class="tugma asosiy" data-amal="yangi">+ ${t('Yangi mijoz')}</button>
      </div>
      <div class="royxat" id="tanlov"></div>
    `, {
      yangi: () => Mijozlar.tahrir(null, (m) => this.tarifOynasi(m, shkaf), el('qidiruv').value),
      tanla: (id) => this.tarifOynasi(Mantiq.mijoz(id), shkaf),
    });

    const yangila = () => {
      const zalda = new Set(Mantiq.ochiqTashriflar().map((v) => v.mijozId));
      const topildi = Mijozlar.qidir(el('qidiruv').value).filter((m) => !zalda.has(m.id));
      el('tanlov').innerHTML = topildi.map((m) => mijozSatri(m, 'tanla')).join('')
        || boshliq(t('Mijoz topilmadi'));
    };
    el('qidiruv').oninput = yangila;
    yangila();
  },

  tarifOynasi(mijoz, shkaf) {
    const narx = Ombor.malumot.sozlama.narx;
    const faol = Mantiq.holat(mijoz)?.faol;

    Oyna.och(`${mijoz.ism} — ${t('{0}-şkaf', shkaf)}`, `
      <p>${holatBelgisi(mijoz)}</p>
      <div class="qator" style="margin-top:16px">
        <button class="tugma asosiy" data-amal="kirit">
          ${faol ? t('Abonement bilan kiritiş') : `${t('Kunlik')}: ${pul(narx.kunlik)}`}
        </button>
      </div>
      <h3>${t('Abonement sotiş')}</h3>
      <div class="qator">
        <button class="tugma" data-amal="sot" data-qiymat="oylik">${t('Oylik (15 kiriş)')}: ${pul(narx.oylik)}</button>
        <button class="tugma" data-amal="sot" data-qiymat="vip">${t('VIP (har kuni)')}: ${pul(narx.vip)}</button>
      </div>
    `, {
      kirit: async () => {
        const xato = Mantiq.kirit(mijoz, shkaf);
        if (xato) return xabar(xato);
        await Ombor.saqla();
        Oyna.yop();
        Ilova.chiz();
      },
      sot: (tur) => Mijozlar.sotishOynasi(mijoz, tur, () => this.tarifOynasi(mijoz, shkaf)),
    });
  },

  hisobOynasi(id) {
    const v = Mantiq.tashrif(id);
    const jami = Mantiq.hisob(v);
    const xaridlar = v.xaridlar.map((x, i) => `
      <div class="satr">
        <div class="chap">${toza(x.nom)} × ${x.soni}</div>
        <div class="ong">${pul(x.narx * x.soni)}
          <button class="tugma kichik" data-amal="kamaytir" data-qiymat="${i}">−</button></div>
      </div>`).join('');

    const yangila = async () => {
      await Ombor.saqla();
      Ilova.chiz();
      this.hisobOynasi(id);
    };

    Oyna.och(`${t('{0}-şkaf', v.shkaf)}: ${v.ism}`, `
      <p class="xira">${t(TARIF[v.tur].nom)} · ${chiroyliSana(v.sana)} · ${t('kirgan vaqti')} ${soat(v.kirdi)}</p>
      ${v.tur === 'kunlik' ? `<div class="qator">
        <button class="tugma kichik" data-amal="otkaz" data-qiymat="oylik">${t('Oylikka ötkaziş')}</button>
        <button class="tugma kichik" data-amal="otkaz" data-qiymat="vip">${t('VIP ga ötkaziş')}</button>
      </div>` : ''}
      <h3>${t('Bardan qöşiş')}</h3>
      ${Bar.tugmalar('qosh')}
      <h3>${t('Hisob')}</h3>
      <div class="royxat">
        <div class="satr"><div class="chap">${t('Tarif')}</div><div class="ong">${pul(v.tarifNarx)}</div></div>
        ${xaridlar}
      </div>
      <div class="jami"><span>${t('Jami')}</span><span>${pul(jami)}</span></div>
      ${jami > 0 ? tolovTugmalari('tugat', true)
        : `<div class="qator"><button class="tugma asosiy" data-amal="tugat">${t('Yakunlaş')}</button></div>`}
      <button class="tugma xavfli kichik" data-amal="bekor">${t('Xato kiritilgan, bekor qiliş')}</button>
    `, {
      otkaz: (tur) => Mijozlar.sotishOynasi(Mantiq.mijoz(v.mijozId), tur, () => this.hisobOynasi(id)),
      qosh: (pid) => {
        const p = Mantiq.mahsulot(pid);
        if (p.qoldiq === 0) return xabar(t('Omborda qolmagan'));
        Mantiq.xaridQosh(v, p);
        Mantiq.omborOzgartir(pid, -1);
        return yangila();
      },
      kamaytir: (i) => {
        Mantiq.omborOzgartir(v.xaridlar[i].pid, 1);
        if (--v.xaridlar[i].soni <= 0) v.xaridlar.splice(i, 1);
        return yangila();
      },
      tugat: async (usul) => {
        Mantiq.yakunla(v, usul);
        await Ombor.saqla();
        Oyna.yop();
        Ilova.chiz();
        xabar(t('{0}-şkaf böşadi. Brasletni qaytarib oling.', v.shkaf));
      },
      bekor: async () => {
        if (!confirm(t('Bu taşrif bekor qilinsinmi? Hisobi ham öçadi.'))) return;
        Mantiq.bekorQil(v);
        await Ombor.saqla();
        Oyna.yop();
        Ilova.chiz();
      },
    });
  },
};
