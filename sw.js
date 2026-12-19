// Service worker da Bimby Motorrad: serve só para os alertas push.
// Não guarda nada em cache e não intercepta pedidos (sem «fetch»): a app continua a carregar como sempre.
// O texto dos avisos vem da função «push» do Supabase e nunca leva nomes nem dados de clientes (ver README, «Alertas push»).
'use strict';

const ICONE = 'icon-192.png';
const DISTINTIVO = 'badge-96.png';   // silhueta branca sobre transparente, para a barra de estado do Android

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', ev => { ev.waitUntil(self.clients.claim()); });

function inteiro(x) { return Number.isInteger(x) && x > 0 ? x : 0; }

async function mostrar(ev) {
  let d = {};
  try { d = ev.data ? ev.data.json() : {}; } catch (e) { d = {}; }
  if (!d || typeof d !== 'object') d = {};
  const titulo = typeof d.t === 'string' && d.t ? d.t.slice(0, 80) : 'Bimby Motorrad';
  const tag = typeof d.tag === 'string' && /^[a-z0-9_-]{1,40}$/.test(d.tag) ? d.tag : 'bimby';
  let n = inteiro(d.n) || 1;
  // O sistema só mostra um aviso por etiqueta (o novo substitui o anterior). Se o anterior ainda não foi visto,
  // soma-se a contagem dele: «Tens 1 lead nova» seguido de outra passa a «Tens 2 leads novas».
  try {
    const antigos = await self.registration.getNotifications({ tag });
    for (const a of antigos) n += inteiro(a.data && a.data.n) || 1;
  } catch (e) { /* sem contagem: mostra-se só este */ }
  n = Math.min(n, 999);
  const plural = typeof d.bp === 'string' ? d.bp : '';
  const corpo = n > 1 && plural ? plural.split('{n}').join(String(n)) : (typeof d.b === 'string' && d.b ? d.b : 'Tens novidades na plataforma.');
  // Sempre se mostra um aviso (o Safari e o Chrome exigem-no a cada push).
  await self.registration.showNotification(titulo, {
    body: corpo, tag, renotify: true, icon: ICONE, badge: DISTINTIVO, data: { n, tag },
  });
}

self.addEventListener('push', ev => { ev.waitUntil(mostrar(ev)); });

// Tocar no aviso: volta à janela da app que já esteja aberta (e pede-lhe que atualize) ou abre uma nova.
self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const tag = (ev.notification.data && ev.notification.data.tag) || '';
  ev.waitUntil((async () => {
    const raiz = self.registration.scope;
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const minha = janelas.find(c => c.url.startsWith(raiz));
    if (minha) {
      try { await minha.focus(); } catch (e) { /* o sistema pode recusar o foco */ }
      minha.postMessage({ bm: 'push-aberto', tag });
      return;
    }
    await self.clients.openWindow(raiz);
  })());
});

// O dispositivo trocou de subscrição (o serviço de push renovou-a): quem tiver a app aberta volta a registá-la no servidor.
// Sem a app aberta isto fica para o arranque seguinte, em que a app compara a subscrição com a que o servidor tem.
self.addEventListener('pushsubscriptionchange', ev => {
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(js => js.forEach(c => c.postMessage({ bm: 'push-mudou' }))));
});
