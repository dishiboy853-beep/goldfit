// Ilovani işga tuşiriş va sahifalar orasida ötiş

const Ilova = {
  sahifalar: {
    zal: { nom: 'Zal', sahifa: Zal },
    mijozlar: { nom: 'Mijozlar', sahifa: Mijozlar },
    bar: { nom: 'Bar', sahifa: Bar },
    hisobot: { nom: 'Hisobot', sahifa: Hisobot },
    sozlama: { nom: 'Sozlamalar', sahifa: Sozlama },
  },
  joriy: 'zal',
  kun: sanaMatni(),

  ot(sahifa) {
    this.joriy = sahifa;
    this.chiz();
    window.scrollTo(0, 0);
  },

  chiz() {
    el('menyu').innerHTML = Object.entries(this.sahifalar).map(([k, s]) => `
      <button data-amal="ot" data-qiymat="${k}" class="${k === this.joriy ? 'faol' : ''}">
        ${belgi(k)}<span>${t(s.nom)}</span>
      </button>`).join('');
    el('yonPast').innerHTML = `<button data-amal="qulfla">${belgi('qulf')}<span>${t('Qulflaş')}</span></button>`;
    el('tepaTugmalar').innerHTML = `
      <button class="tugma kichik" data-amal="til">${Til.joriy === 'lotin' ? 'Кириллча' : 'Lotinça'}</button>
      <button class="tugma kichik" data-amal="mavzu" aria-label="${t('Körinişi')}">${belgi('mavzu')}</button>
      <button class="tugma kichik" data-amal="qulfla" aria-label="${t('Qulflaş')}">${belgi('qulf')}</button>`;
    el('sarlavha').textContent = t(this.sahifalar[this.joriy].nom);
    this.vaqtYangila();
    Sinxron.belgila();
    this.sahifalar[this.joriy].sahifa.chiz(el('sahifa'));
  },

  vaqtYangila() {
    el('vaqt').textContent = `${chiroyliSana(sanaMatni())} · ${soat(Date.now())}`;
  },

  // Til va körinişni butun ilovaga qöllaydi
  sozlamaQolla() {
    const s = Ombor.malumot.sozlama;
    Til.joriy = s.til;
    document.documentElement.dataset.mavzu = s.mavzu;
    el('qulfTugma').textContent = t('Kiriş');
    this.chiz();
  },

  qulfla() {
    // PIN hali qöyilmagan bölsa, avval uni qöyiş oynasi oçiladi
    if (!Ombor.malumot.sozlama.pin) {
      Sozlama.pinOynasi();
      return xabar(t('Qulflaş uçun avval PIN-kod qöying'));
    }
    Oyna.yop();
    el('qulf').classList.remove('yashirin');
    el('qulfPin').focus();
  },

  async boshla() {
    try {
      await Ombor.och();
    } catch {
      el('sahifa').textContent = 'Ombor oçilmadi. Brauzerning oddiy (inkognito emas) oynasida oçing.';
      return;
    }

    const amallar = {
      ot: (sahifa) => this.ot(sahifa),
      qulfla: () => this.qulfla(),
      til: () => Sozlama.ozgartir({ til: Til.joriy === 'lotin' ? 'kirill' : 'lotin' }),
      mavzu: () => Sozlama.ozgartir({
        mavzu: Ombor.malumot.sozlama.mavzu === 'yorug' ? 'qorongi' : 'yorug',
      }),
    };
    ulash(el('menyu'), amallar);
    ulash(el('yonPast'), amallar);
    ulash(el('tepaTugmalar'), amallar);

    el('oynaYopish').onclick = () => Oyna.yop();
    el('qulfShakl').onsubmit = (h) => {
      h.preventDefault();
      const togri = el('qulfPin').value === Ombor.malumot.sozlama.pin;
      el('qulfXato').textContent = togri ? '' : t('PIN-kod notöğri');
      el('qulfPin').value = '';
      if (togri) el('qulf').classList.add('yashirin');
    };

    // Soatni yangilaydi, yangi kun boşlansa ekranni qayta çizadi
    setInterval(() => {
      this.vaqtYangila();
      if (this.kun !== sanaMatni()) {
        this.kun = sanaMatni();
        this.chiz();
      }
    }, 30000);

    this.sozlamaQolla();
    Sinxron.boshla();
    if (Ombor.malumot.sozlama.pin) this.qulfla();
  },
};

Ilova.boshla();

// Internetda (GitHub Pages) oçilganda keyinçalik internetsiz ham işlaşi uçun
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}
