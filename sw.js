// Internetsiz işlaş: internet bölsa yangi faylni oladi, bölmasa saqlanganini beradi
const KESH = 'goldfit-v5';
const FAYLLAR = [
  './', 'index.html', 'manifest.webmanifest', 'belgi-192.png', 'belgi-512.png', 'uslub/asosiy.css',
  'kod/yordamchi.js', 'kod/til.js', 'kod/belgilar.js', 'kod/server.js', 'kod/ombor.js', 'kod/sinxron.js', 'kod/mantiq.js', 'kod/oyna.js',
  'kod/sahifalar/zal.js', 'kod/sahifalar/mijozlar.js', 'kod/sahifalar/bar.js',
  'kod/sahifalar/hisobot.js', 'kod/sahifalar/sozlama.js', 'kod/ilova.js',
];

self.addEventListener('install', (h) => {
  h.waitUntil(caches.open(KESH).then((k) => k.addAll(FAYLLAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (h) => h.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (h) => {
  // Server (boşqa manzil) javoblari keşlanmaydi
  if (h.request.method !== 'GET' || new URL(h.request.url).origin !== self.location.origin) return;
  h.respondWith(
    fetch(h.request, { cache: 'no-cache' })
      .then((javob) => {
        if (javob.ok) {
          const nusxa = javob.clone();
          caches.open(KESH).then((k) => k.put(h.request, nusxa));
        }
        return javob;
      })
      .catch(() => caches.match(h.request, { ignoreSearch: true })),
  );
});
