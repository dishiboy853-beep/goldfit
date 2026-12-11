// Qurilmalar orasida sinxronlaş.
// Dastur doim qurilmadagi ombor bilan işlaydi (internetsiz ham),
// internet bor paytda esa özgarişlar server bilan almaşiladi.

const ROYXATLAR = ['mijozlar', 'mahsulotlar', 'tashriflar', 'tolovlar', 'xarajatlar', 'harakatlar'];
const ORALIQ = 7000; // har neça millisekundda tekşiriladi

// Kalitlar tartibidan qat'i nazar bir xil matn (soliştiriş uçun)
const barqaror = (q) => JSON.stringify(q, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]]))
    : v);

const Sinxron = {
  holat: null, // { email, token, yangilash, tugaydi, kursor, asos }
  ishlayapti: false,
  xato: '',
  oxirgi: null,
  chizishKerak: false,

  sozlangan() { return Boolean(SERVER.url && SERVER.kalit); },
  ulangan() { return Boolean(this.holat); },

  // ---------- Serverga sörov ----------
  async sorov(yol, { token, ...qolgan } = {}) {
    const javob = await fetch(SERVER.url.replace(/\/+$/, '') + yol, {
      ...qolgan,
      cache: 'no-store',
      headers: {
        apikey: SERVER.kalit,
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...qolgan.headers,
      },
    });
    if (!javob.ok) {
      const e = new Error(`Server: ${javob.status}`);
      e.status = javob.status;
      throw e;
    }
    const matn = await javob.text();
    return matn ? JSON.parse(matn) : null;
  },

  async kirishSorovi(tur, tana) {
    const j = await this.sorov(`/auth/v1/token?grant_type=${tur}`, { method: 'POST', body: JSON.stringify(tana) });
    return { token: j.access_token, yangilash: j.refresh_token, tugaydi: Date.now() + (j.expires_in - 60) * 1000 };
  },

  async ulan(email, parol) {
    const kirish = await this.kirishSorovi('password', { email, password: parol });
    this.holat = { email, ...kirish, kursor: null, asos: {} };
    await Ombor.saqla();
    await this.ishga();
  },

  async uzil() {
    this.holat = null;
    this.xato = '';
    await Ombor.saqla();
  },

  // ---------- Yozuvlar ----------
  // Qurilmadagi barça yozuvlar: "tur/id" → obyekt
  mahalliy() {
    const m = Ombor.malumot;
    const xarita = new Map();
    ROYXATLAR.forEach((tur) => m[tur].forEach((y) => {
      // Mahsulot qoldiği yuborilmaydi: u harakatlardan hisoblanadi
      const { qoldiq, ...qolgani } = y;
      xarita.set(`${tur}/${y.id}`, tur === 'mahsulotlar' ? qolgani : y);
    }));
    // Til, köriniş va PIN har qurilmada alohida qoladi
    const { narx, shkafSoni } = m.sozlama;
    xarita.set('sozlama/umumiy', { narx, shkafSoni });
    return xarita;
  },

  // Serverdan kelgan bitta yozuvni qurilmaga qöllaydi
  qolla(qator) {
    const kalit = `${qator.tur}/${qator.id}`;
    const asos = this.holat.asos[kalit];
    const yangi = qator.ochirildi ? undefined : barqaror(qator.malumot);
    if (yangi === asos) return false;

    const bor = this.mahalliy().get(kalit);
    const ozgargan = asos !== undefined && (bor ? barqaror(bor) : undefined) !== asos;
    if (yangi === undefined) delete this.holat.asos[kalit];
    else this.holat.asos[kalit] = yangi;

    // Ikkala tomonda özgargan bölsa, bu qurilmadagisi qoladi
    if (ozgargan) return true;

    if (qator.tur === 'sozlama') {
      if (!qator.ochirildi) Object.assign(Ombor.malumot.sozlama, qator.malumot);
      return true;
    }
    const royxat = Ombor.malumot[qator.tur];
    if (!royxat) return false;
    const joy = royxat.findIndex((y) => y.id === qator.id);
    if (qator.ochirildi) {
      if (joy >= 0) royxat.splice(joy, 1);
    } else if (joy >= 0) {
      // Obyektni almaştirmasdan yangilaymiz: oçiq oynalar eskirib qolmaydi
      Object.keys(royxat[joy]).forEach((k) => delete royxat[joy][k]);
      Object.assign(royxat[joy], qator.malumot);
    } else {
      royxat.push({ ...qator.malumot });
    }
    return true;
  },

  tartibla() {
    const m = Ombor.malumot;
    const boyicha = (maydon) => (a, b) => String(a[maydon]).localeCompare(String(b[maydon]));
    m.tolovlar.sort(boyicha('vaqt'));
    m.tashriflar.sort(boyicha('kirdi'));
    m.xarajatlar.sort(boyicha('sana'));
  },

  // Ikki qurilma bir vaqtda bitta şkafni bergan bölsa, keyingisini köçiradi
  shkafToqnashuvi() {
    const band = new Set();
    let kochdi = false;
    Mantiq.ochiqTashriflar()
      .sort((a, b) => a.kirdi.localeCompare(b.kirdi))
      .forEach((v) => {
        if (band.has(v.shkaf)) {
          const barcha = new Set(Mantiq.ochiqTashriflar().map((x) => x.shkaf));
          let n = 1;
          while (barcha.has(n)) n++;
          alert(t('{0} ikki marta berilgan. {1} endi {2}-şkafda.', t('{0}-şkaf', v.shkaf), v.ism, n));
          v.shkaf = n;
          kochdi = true;
        }
        band.add(v.shkaf);
      });
    return kochdi;
  },

  async olish(token) {
    // Bir daqiqa orqadan oliş: bir vaqtda yozilganlar tuşib qolmasin
    const dan = this.holat.kursor
      ? new Date(Date.parse(this.holat.kursor) - 60000).toISOString() : '1970-01-01T00:00:00Z';
    let ozgardi = false;
    for (let boshi = 0; ; boshi += 1000) {
      const qatorlar = await this.sorov(
        `/rest/v1/yozuvlar?select=tur,id,malumot,ochirildi,vaqt&vaqt=gte.${encodeURIComponent(dan)}`
        + `&order=vaqt.asc,tur.asc,id.asc&limit=1000&offset=${boshi}`, { token });
      if (!this.holat) return false;
      qatorlar.forEach((q) => {
        if (this.qolla(q)) ozgardi = true;
        if (!this.holat.kursor || Date.parse(q.vaqt) > Date.parse(this.holat.kursor)) this.holat.kursor = q.vaqt;
      });
      if (qatorlar.length < 1000) break;
    }
    if (ozgardi) {
      this.tartibla();
      Mantiq.omborHisobla();
    }
    return ozgardi;
  },

  async yuborish(token) {
    const hozir = this.mahalliy();
    const qatorlar = [];
    const yangiAsos = new Map();
    hozir.forEach((y, kalit) => {
      const matn = barqaror(y);
      if (this.holat.asos[kalit] !== matn) {
        const [tur, id] = kalit.split('/');
        qatorlar.push({ tur, id, malumot: JSON.parse(matn), ochirildi: false });
        yangiAsos.set(kalit, matn);
      }
    });
    Object.keys(this.holat.asos).forEach((kalit) => {
      if (!hozir.has(kalit)) {
        const [tur, id] = kalit.split('/');
        qatorlar.push({ tur, id, malumot: null, ochirildi: true });
        yangiAsos.set(kalit, undefined);
      }
    });

    for (let i = 0; i < qatorlar.length; i += 500) {
      const bolak = qatorlar.slice(i, i + 500);
      await this.sorov('/rest/v1/yozuvlar?on_conflict=egasi,tur,id', {
        token, method: 'POST', body: JSON.stringify(bolak),
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      });
      if (!this.holat) return false;
      bolak.forEach(({ tur, id }) => {
        const kalit = `${tur}/${id}`;
        if (yangiAsos.get(kalit) === undefined) delete this.holat.asos[kalit];
        else this.holat.asos[kalit] = yangiAsos.get(kalit);
      });
    }
    return qatorlar.length > 0;
  },

  // ---------- Asosiy aylanma ----------
  async ishga() {
    if (!this.sozlangan() || !this.ulangan() || this.ishlayapti || !navigator.onLine) {
      this.belgila();
      return;
    }
    this.ishlayapti = true;
    try {
      if (Date.now() > this.holat.tugaydi) {
        const kirish = await this.kirishSorovi('refresh_token', { refresh_token: this.holat.yangilash });
        Object.assign(this.holat, kirish);
        await Ombor.saqla(false);
      }
      const { token } = this.holat;
      const keldi = await this.olish(token);
      const kochdi = this.holat && this.shkafToqnashuvi();
      const ketdi = this.holat && await this.yuborish(token);
      this.xato = '';
      this.oxirgi = Date.now();
      if (keldi || kochdi || ketdi) await Ombor.saqla(keldi || kochdi);
      if (keldi || kochdi) this.chizishKerak = true;
    } catch (e) {
      this.xato = e.status === 400 || e.status === 401 ? t('Qayta kiring') : t('Server bilan aloqa yöq');
      if (e.status === 401 && this.holat) this.holat.tugaydi = 0;
    } finally {
      this.ishlayapti = false;
      this.belgila();
      this.chiz();
    }
  },

  // Foydalanuvçi yozayotgan yoki oyna oçiq paytda ekran qayta çizilmaydi
  chiz() {
    const band = !el('oyna').classList.contains('yashirin') || document.activeElement?.tagName === 'INPUT';
    if (!this.chizishKerak || band) return;
    this.chizishKerak = false;
    Ilova.chiz();
  },

  matn() {
    if (!this.sozlangan() || !this.ulangan()) return t('Faqat şu qurilmada');
    if (!navigator.onLine) return t('Internet yöq');
    if (this.xato) return this.xato;
    return this.oxirgi ? `${t('Sinxron')} ${soat(this.oxirgi)}` : t('Ulanmoqda...');
  },

  belgila() {
    const joy = el('aloqa');
    if (!joy) return;
    const yaxshi = this.ulangan() && navigator.onLine && !this.xato;
    joy.className = `belgi ${!this.ulangan() ? 'oddiy' : yaxshi ? 'yashil' : 'sariq'}`;
    joy.textContent = this.matn();
  },

  boshla() {
    let navbat;
    this.rejala = () => {
      clearTimeout(navbat);
      navbat = setTimeout(() => this.ishga(), 800);
    };
    setInterval(() => this.ishga(), ORALIQ);
    window.addEventListener('online', () => this.ishga());
    window.addEventListener('offline', () => this.belgila());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.ishga(); });
    this.ishga();
  },
};
