// Ekran ustida oçiladigan oynalar va umumiy böleklar

const Oyna = {
  och(sarlavha, ichi, amallar = {}) {
    el('oynaSarlavha').textContent = sarlavha;
    el('oynaIchi').innerHTML = ichi;
    ulash(el('oynaIchi'), amallar);
    el('oyna').classList.remove('yashirin');
  },
  yop() {
    el('oyna').classList.add('yashirin');
    el('oynaIchi').innerHTML = '';
  },
};

// Tölov usuli tugmalari
const tolovTugmalari = (amal, qarz = false) => `
  <div class="qator">
    <button class="tugma asosiy" data-amal="${amal}" data-qiymat="naqd">${t('Naqd tölandi')}</button>
    <button class="tugma asosiy" data-amal="${amal}" data-qiymat="karta">${t('Kartadan tölandi')}</button>
    ${qarz ? `<button class="tugma" data-amal="${amal}" data-qiymat="qarz">${t('Qarzga yoziş')}</button>` : ''}
  </div>`;

const holatBelgisi = (mijoz) => {
  const h = Mantiq.holat(mijoz);
  if (!h) return `<span class="belgi oddiy">${t('Kunlik')}</span>`;
  return `<span class="belgi ${h.rang}">${t(TARIF[h.tur].nom)}: ${h.matn}</span>`;
};

const mijozSatri = (m, amal) => `
  <button class="satr" data-amal="${amal}" data-qiymat="${m.id}">
    <div class="chap">
      <span class="bosh-harf">${toza(m.ism.charAt(0).toUpperCase())}</span>
      <div>${toza(m.ism)}<div class="xira">${toza(m.tel)}</div></div>
    </div>
    <div class="ong">
      ${Mantiq.mijozQarzi(m.id) ? `<span class="belgi qizil">${t('Qarz')}: ${pul(Mantiq.mijozQarzi(m.id))}</span>` : ''}
      ${holatBelgisi(m)}
    </div>
  </button>`;

const USUL = { naqd: 'Naqd', karta: 'Karta', qarz: 'Qarz' };

// Tölov satri. tugma = true bölsa, bekor qiliş tugmasi körinadi
const tolovSatri = (x, tugma = false) => `
  <div class="satr ${x.bekor ? 'bekor' : ''}">
    <div class="chap"><div>${x.ism ? toza(x.ism) : t('Xaridor')}
      <div class="xira">${chiroyliSana(x.sana)} ${soat(x.vaqt)} · ${t(x.izoh)} · ${t(USUL[x.usul])}</div>
    </div></div>
    <div class="ong">
      <b>${pul(x.summa)}</b>
      ${tugma && !x.bekor ? `<button class="tugma kichik xavfli" data-amal="bekorTolov" data-qiymat="${x.id}">${t('Bekor qiliş')}</button>` : ''}
    </div>
  </div>`;

const boshliq = (matn) => `<div class="boshliq">${matn}</div>`;

const tanlagich = (variantlar, tanlangan, amal) => `
  <div class="tanlagich">
    ${Object.entries(variantlar).map(([k, nom]) => `
      <button class="${tanlangan === k ? 'faol' : ''}" data-amal="${amal}" data-qiymat="${k}">${nom}</button>`).join('')}
  </div>`;

async function tolovniBekorQil(id) {
  if (!confirm(t('Bu tölov bekor qilinsinmi?'))) return false;
  const natija = Mantiq.tolovBekor(id);
  if (natija.xato) {
    xabar(natija.xato);
    return false;
  }
  await Ombor.saqla();
  Ilova.chiz();
  xabar(natija.matn);
  return true;
}
