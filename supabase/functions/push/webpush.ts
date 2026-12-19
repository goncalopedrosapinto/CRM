// Web Push só com WebCrypto (RFC 8030, cifra aes128gcm da RFC 8291 e VAPID da RFC 8292).
// Corre no Deno (Supabase Edge Functions) e no Node 20+, por isso o teste (tests/push_funcao.mjs) usa este mesmo ficheiro.
// Sem dependências: nada de npm: nem esm.sh que possa mudar debaixo dos pés.

const enc = new TextEncoder();

export function b64u(u: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function deb64u(s: string): Uint8Array {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '='.repeat((4 - (t.length % 4)) % 4));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
function junta(...p: Uint8Array[]): Uint8Array {
  const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of p) { o.set(x, i); i += x.length; }
  return o;
}

export interface Subscricao { endpoint: string; p256dh: string; auth: string }
export interface ChavesVapid { publica: string; privada: string; assunto: string }

// par de chaves VAPID: pública = ponto P-256 não comprimido (65 bytes), privada = o «d» (32 bytes), ambas em base64url
export async function gerarChavesVapid(): Promise<{ publica: string; privada: string }> {
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', par.privateKey);
  const pub = junta(new Uint8Array([4]), deb64u(jwk.x as string), deb64u(jwk.y as string));
  return { publica: b64u(pub), privada: jwk.d as string };
}

// cabeçalho Authorization: vapid t=<JWT ES256>, k=<chave pública>; o JWT vale 12 h e é só para este serviço de push (aud)
export async function cabecalhoVapid(endpoint: string, c: ChavesVapid, agora = Date.now()): Promise<string> {
  const aud = new URL(endpoint).origin;
  const cab = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const corpo = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(agora / 1000) + 12 * 3600, sub: c.assunto })));
  const pub = deb64u(c.publica);
  const chave = await crypto.subtle.importKey(
    'jwk', { kty: 'EC', crv: 'P-256', d: c.privada, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)) },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  // o WebCrypto devolve a assinatura em r||s (64 bytes), que é o formato do JWS ES256
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, enc.encode(cab + '.' + corpo)));
  return `vapid t=${cab}.${corpo}.${b64u(sig)}, k=${c.publica}`;
}

async function hkdf(sal: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, bytes * 8));
}

// RFC 8291 + RFC 8188: um só registo (os avisos são pequenos). `opc` só serve ao teste, para reproduzir o exemplo da RFC.
export async function cifrar(
  sub: { p256dh: string; auth: string }, texto: Uint8Array,
  opc?: { sal?: Uint8Array; efemera?: CryptoKeyPair },
): Promise<Uint8Array> {
  if (texto.length > 3900) throw new Error('aviso demasiado grande');
  let uaPub: Uint8Array, segredoAuth: Uint8Array;
  try { uaPub = deb64u(sub.p256dh); segredoAuth = deb64u(sub.auth); } catch { throw new Error('subscrição inválida'); }
  if (uaPub.length !== 65 || uaPub[0] !== 4 || segredoAuth.length !== 16) throw new Error('subscrição inválida');
  const par = opc?.efemera ?? await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const uaChave = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaChave }, par.privateKey, 256));
  const sal = opc?.sal ?? crypto.getRandomValues(new Uint8Array(16));
  const ikm = await hkdf(segredoAuth, ecdh, junta(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const cek = await hkdf(sal, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sal, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, junta(texto, new Uint8Array([2]))));
  const cab = new Uint8Array(21 + asPub.length);
  cab.set(sal, 0);
  new DataView(cab.buffer).setUint32(16, 4096);   // tamanho do registo
  cab[20] = asPub.length;
  cab.set(asPub, 21);
  return junta(cab, cifrado);
}

export interface Resultado { estado: number; ok: boolean; apagar: boolean }

// Envia um aviso. 404 e 410 = o dispositivo já não existe (apagar a subscrição).
export async function enviar(
  sub: Subscricao, aviso: unknown, chaves: ChavesVapid,
  opc?: { ttl?: number; urgencia?: string; agora?: number; fetch?: typeof fetch },
): Promise<Resultado> {
  const corpo = await cifrar(sub, enc.encode(JSON.stringify(aviso)));
  const r = await (opc?.fetch ?? fetch)(sub.endpoint, {
    method: 'POST',
    headers: {
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      'TTL': String(opc?.ttl ?? 86400),
      'Urgency': opc?.urgencia ?? 'high',
      'Authorization': await cabecalhoVapid(sub.endpoint, chaves, opc?.agora),
    },
    body: corpo,
    signal: AbortSignal.timeout(10000),
  });
  try { await r.body?.cancel(); } catch (_) { /* resposta já lida */ }
  return { estado: r.status, ok: r.status >= 200 && r.status < 300, apagar: r.status === 404 || r.status === 410 };
}
