// Menyu va tugmalar uçun oddiy çizma belgilar (internetsiz işlaydi)

const BELGI = {
  zal: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  mijozlar: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c2.5.6 4 2.6 4 6"/>',
  bar: '<path d="M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM7 9h10"/>',
  hisobot: '<path d="M4 20V10M12 20V4M20 20v-7"/>',
  sozlama: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.5"/><circle cx="10" cy="17" r="2.5"/>',
  qulf: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  mavzu: '<path d="M20 14.5A8 8 0 0 1 9.500 4a8 8 0 1 0 10.5 10.500z"/>',
  pul: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  soat: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  kalit: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',
};

const belgi = (nom) => `<svg viewBox="0 0 24 24" aria-hidden="true">${BELGI[nom]}</svg>`;
