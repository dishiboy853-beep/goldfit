// Hisobot sahifasi: kunlik, haftalik, oylik, grafik va Excel fayl

const Hisobot = {
  davr: 'kun',
  siljish: 0, // 0 = joriy davr, -1 = oldingi

  oraliq() {
    const b = new Date();
    const bugun = sanaMatni(b);
    if (this.davr === 'kun') {
      const k = kunQosh(bugun, this.siljish);
      return [k, k];
    }
    if (this.davr === 'hafta') {
      const dushanba = kunQosh(bugun, -((b.getDay() + 6) % 7) + this.siljish * 7);
      return [dushanba, kunQosh(dushanba, 6)];
    }
    return [
      sanaMatni(new Date(b.getFullYear(), b.getMonth() + this.siljish, 1)),
      sanaMatni(new Date(b.getFullYear(), b.getMonth() + this.siljish + 1, 0)),
    ];
  },

  grafik(tolovlar, dan, gacha) {
    const kunlar = [];
    for (let k = dan; k <= gacha; k = kunQosh(k, 1)) {
      kunlar.push({ k, summa: Mantiq.tushum(tolovlar.filter((x) => x.sana === k)) });
    }
    const eng = Math.max(1, ...kunlar.map((x) => x.summa));
    return `
      <h3>${t('Kunlar böyiça tuşum')}</h3>
      <p class="xira eng-yuqori">${t('Eng yuqori kun')}: ${pul(Math.max(...kunlar.map((x) => x.summa)))}</p>
      <div class="grafik">${kunlar.map((x) => `
        <div class="ustun" title="${chiroyliSana(x.k)}: ${pul(x.summa)}">
          <i style="height:${(x.summa / eng) * 85}%"></i><small>${Number(x.k.slice(8))}</small>
        </div>`).join('')}
      </div>`;
  },

  excel(tolovlar, dan, gacha) {
    // Formula sifatida oçilib ketmasligi uçun himoya
    const katak = (q) => {
      const s = String(q);
      return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
    };
    const satrlar = [[t('Sana'), t('Vaqt'), t('Mijoz'), t('Izoh'), t('Tölov turi'), t('Summa')]];
    tolovlar.forEach((x) => satrlar.push([
      chiroyliSana(x.sana), soat(x.vaqt), x.ism || t('Xaridor'), t(x.izoh),
      t(USUL[x.usul]), x.summa,
    ]));
    const matn = '﻿' + satrlar.map((s) => s.map(katak).join(';')).join('\r\n');
    const havola = document.createElement('a');
    havola.href = URL.createObjectURL(new Blob([matn], { type: 'text/csv;charset=utf-8' }));
    havola.download = `goldfit-${dan}_${gacha}.csv`;
    havola.click();
    URL.revokeObjectURL(havola.href);
  },

  xarajatOynasi() {
    Oyna.och(t('Xarajat yoziş'), `
      <label><span>${t('Nimaga (ijara, oylik, tovar)')}</span><input id="xNom"></label>
      <label><span>${t('Summa')}</span><input id="xSumma" type="number" min="1" inputmode="numeric"></label>
      <button class="tugma asosiy" data-amal="saqla">${t('Saqlaş')}</button>
    `, {
      saqla: async () => {
        const nom = el('xNom').value.trim();
        const summa = Math.round(Number(el('xSumma').value));
        if (!nom || !(summa > 0)) return xabar(t('Nom va summani töğri kiriting'));
        Ombor.malumot.xarajatlar.push({ id: yangiId(), sana: sanaMatni(), nom, summa });
        await Ombor.saqla();
        Oyna.yop();
        Ilova.chiz();
      },
    });
  },

  chiz(joy) {
    const [dan, gacha] = this.oraliq();
    const ichida = (x) => x.sana >= dan && x.sana <= gacha;
    const tolovlar = Mantiq.tolovlar().filter(ichida);
    const hammasi = Ombor.malumot.tolovlar.filter(ichida).reverse();
    const usul = (u) => Mantiq.tushum(tolovlar.filter((x) => x.usul === u));
    const xarajatlar = Ombor.malumot.xarajatlar.filter(ichida).reverse();
    const xarajat = Mantiq.tushum(xarajatlar);
    const qarz = Mantiq.yozuvlar().filter((x) => x.usul === 'qarz').reduce((s, x) => s + Mantiq.qarzQoldigi(x), 0);
    const karta = (nom, qiymat) => `<div class="karta"><span class="nom">${nom}</span><b>${qiymat}</b></div>`;

    joy.innerHTML = `
      <div class="qator">${tanlagich({ kun: t('Kunlik'), hafta: t('Haftalik'), oy: t('Oylik') }, this.davr, 'davr')}</div>
      <div class="qator">
        <button class="tugma" data-amal="sur" data-qiymat="-1">←</button>
        <b>${chiroyliSana(dan)}${dan === gacha ? '' : ' — ' + chiroyliSana(gacha)}</b>
        <button class="tugma" data-amal="sur" data-qiymat="1" ${this.siljish === 0 ? 'disabled' : ''}>→</button>
        <button class="tugma" data-amal="excel">${t('Excel uçun yuklab oliş')}</button>
      </div>
      <div class="kartalar">
        ${karta(t('Jami tuşum'), pul(Mantiq.tushum(tolovlar)))}
        ${karta(t('Naqd'), pul(usul('naqd')))}
        ${karta(t('Karta'), pul(usul('karta')))}
        ${karta(t('Tariflardan'), pul(Mantiq.tushum(tolovlar, 'tarif')))}
        ${karta(t('Bardan'), pul(Mantiq.tushum(tolovlar, 'bar')))}
        ${karta(t('Taşriflar'), Ombor.malumot.tashriflar.filter(ichida).length)}
        ${karta(t('Xarajat'), pul(xarajat))}
        ${karta(t('Sof foyda'), pul(Mantiq.tushum(tolovlar) - xarajat))}
        ${karta(t('Jami qarzlar'), pul(qarz))}
      </div>
      ${this.davr === 'kun' ? '' : this.grafik(tolovlar, dan, gacha)}
      <h3>${t('Xarajatlar')}</h3>
      <div class="qator"><button class="tugma" data-amal="xarajat">+ ${t('Xarajat yoziş')}</button></div>
      <div class="royxat">${xarajatlar.map((x) => `
        <div class="satr">
          <div class="chap"><div>${toza(x.nom)}<div class="xira">${chiroyliSana(x.sana)}</div></div></div>
          <div class="ong"><b>${pul(x.summa)}</b>
            <button class="tugma kichik xavfli" data-amal="xarajatOchir" data-qiymat="${x.id}">${t('Öçiriş')}</button></div>
        </div>`).join('') || boshliq(t('Bu davrda xarajat yöq'))}</div>
      <h3>${t('Tölovlar')}</h3>
      <div class="royxat">${hammasi.map((x) => tolovSatri(x, true)).join('') || boshliq(t('Bu davrda tölov yöq'))}</div>`;

    ulash(joy, {
      davr: (d) => { this.davr = d; this.siljish = 0; Ilova.chiz(); },
      sur: (n) => { this.siljish = Math.min(0, this.siljish + Number(n)); Ilova.chiz(); },
      excel: () => this.excel(tolovlar, dan, gacha),
      bekorTolov: (id) => tolovniBekorQil(id),
      xarajat: () => this.xarajatOynasi(),
      xarajatOchir: async (id) => {
        if (!confirm(t('Xarajat öçirilsinmi?'))) return;
        Ombor.malumot.xarajatlar = Ombor.malumot.xarajatlar.filter((x) => x.id !== id);
        await Ombor.saqla();
        Ilova.chiz();
      },
    });
  },
};
