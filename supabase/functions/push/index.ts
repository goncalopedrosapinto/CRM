// Função «push» (Supabase Edge Function): recebe da base de dados o pedido de um aviso e envia-o, cifrado, a todos os dispositivos
// das pessoas indicadas. Só aceita pedidos que tragam o segredo partilhado (cabeçalho x-push-secret), por isso fica com
// «Verify JWT» desligado (a base chama-a com pg_net, sem sessão de utilizador).
//
// O segredo partilhado e a chave privada VAPID vivem no Vault da base de dados; a função lê-os com a chave de serviço que o
// Supabase já lhe dá (SUPABASE_SERVICE_ROLE_KEY) e gera ela própria o par de chaves VAPID na primeira vez (acao «iniciar»).
// Ninguém vê a chave privada: nem no chat, nem no repositório, nem no painel.
//
// Pedido:  POST  { user_ids: [uuid], t: título, b: texto, bp: texto no plural com {n}, tag, n }   ou   { acao: 'iniciar' }
// Resposta: { ok, destinos, enviados, removidos, falhas, ignorados }
import { enviar, gerarChavesVapid } from './webpush.ts';
import type { ChavesVapid, Subscricao } from './webpush.ts';

const enc = new TextEncoder();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// só se envia a serviços de push conhecidos (impede que uma subscrição falsa faça a função chamar endereços à escolha)
const SERVICOS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];

interface Segredos { hook: string | null; vapid_privada: string | null; vapid_publica: string | null; assunto: string | null }

const json = (o: unknown, estado = 200) =>
  new Response(JSON.stringify(o), { status: estado, headers: { 'Content-Type': 'application/json' } });

function rest(caminho: string, init: RequestInit = {}): Promise<Response> {
  const k = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const h: Record<string, string> = { apikey: k, 'Content-Type': 'application/json', ...((init.headers as Record<string, string>) ?? {}) };
  if (k.startsWith('eyJ')) h['Authorization'] = 'Bearer ' + k;   // as chaves novas (sb_secret_…) só vão em apikey
  return fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/${caminho}`, { ...init, headers: h, signal: AbortSignal.timeout(10000) });
}

let _cache: { em: number; v: Segredos } | null = null;
let _forcou = 0;   // quando foi a última vez que um segredo errado fez ir à base
async function segredos(forcar = false): Promise<Segredos> {
  if (!forcar && _cache && Date.now() - _cache.em < 60000) return _cache.v;
  const r = await rest('rpc/push_segredos', { method: 'POST', body: '{}' });
  if (!r.ok) throw new Error('push_segredos ' + r.status);
  const v = await r.json() as Segredos;
  _cache = { em: Date.now(), v };
  return v;
}

async function iguais(a: string, b: string): Promise<boolean> {
  const ha = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(a)));
  const hb = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(b)));
  let d = 0;
  for (let i = 0; i < ha.length; i++) d |= ha[i] ^ hb[i];
  return d === 0;
}

// as chaves VAPID criam-se uma vez, na primeira chamada; se duas chamadas chegarem ao mesmo tempo, fica a que a base guardou primeiro
async function chaves(): Promise<ChavesVapid> {
  let s = await segredos();
  if (!s.vapid_privada || !s.vapid_publica) {
    const par = await gerarChavesVapid();
    const r = await rest('rpc/push_guardar_vapid', { method: 'POST', body: JSON.stringify({ p_publica: par.publica, p_privada: par.privada }) });
    if (!r.ok) throw new Error('push_guardar_vapid ' + r.status);
    s = await segredos(true);
  }
  if (!s.vapid_privada || !s.vapid_publica) throw new Error('chaves VAPID em falta');
  return { publica: s.vapid_publica, privada: s.vapid_privada, assunto: s.assunto || 'https://example.com/' };
}

function texto(v: unknown, max: number): string | null {
  return typeof v === 'string' && v.length <= max ? v : null;
}

async function tratar(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ ok: false }, 405);
  const dado = req.headers.get('x-push-secret') ?? '';
  if (dado.length < 32 || dado.length > 200) return json({ ok: false }, 401);
  let s = await segredos();
  if (!s.hook) throw new Error('falta o segredo partilhado no Vault');
  if (!(await iguais(dado, s.hook))) {
    // o segredo pode ter sido trocado há menos de um minuto, por isso volta-se a ler; mas quem erra o segredo
    // não pode fazer a função ir à base a cada pedido: no máximo uma vez de 3 em 3 segundos
    if (Date.now() - _forcou < 3000) return json({ ok: false }, 401);
    _forcou = Date.now();
    s = await segredos(true);
    if (!s.hook || !(await iguais(dado, s.hook))) return json({ ok: false }, 401);
  }
  if (Number(req.headers.get('content-length') ?? 0) > 20000) return json({ ok: false }, 413);
  let c: Record<string, unknown>;
  try { c = await req.json(); } catch (_) { return json({ ok: false, erro: 'JSON inválido' }, 400); }

  if (c.acao === 'iniciar') {
    const k = await chaves();
    return json({ ok: true, publica: k.publica });
  }

  const ids = Array.isArray(c.user_ids) ? c.user_ids : [];
  const titulo = texto(c.t, 80), corpo = texto(c.b, 200), plural = c.bp == null ? null : texto(c.bp, 200), tag = texto(c.tag, 40);
  const n = Number(c.n ?? 1);
  if (!ids.length || ids.length > 200 || !ids.every((x) => typeof x === 'string' && UUID.test(x)) || !titulo || !corpo
    || (c.bp != null && plural == null) || !tag || !/^[a-z0-9_-]+$/i.test(tag) || !Number.isInteger(n) || n < 1 || n > 999) {
    return json({ ok: false, erro: 'pedido inválido' }, 400);
  }

  const vapid = await chaves();
  const r = await rest(`push_subscriptions?select=id,user_id,endpoint,p256dh,auth&user_id=in.(${ids.join(',')})`);
  if (!r.ok) throw new Error('subscrições ' + r.status);
  const todas = await r.json() as (Subscricao & { id: number })[];
  const subs = todas.filter((x) => { try { const h = new URL(x.endpoint); return h.protocol === 'https:' && SERVICOS.some((e) => e.test(h.hostname)); } catch (_) { return false; } });
  const aviso = { t: titulo, b: corpo, bp: plural, tag, n };

  const mortas: number[] = [];
  const estados: Record<string, number> = {};
  let enviados = 0, falhas = 0;
  const fila = subs.slice();
  await Promise.all(Array.from({ length: Math.min(8, fila.length) }, async () => {
    for (let x = fila.shift(); x; x = fila.shift()) {
      try {
        const res = await enviar(x, aviso, vapid);
        estados[res.estado] = (estados[res.estado] ?? 0) + 1;
        if (res.ok) enviados++; else if (res.apagar) mortas.push(x.id); else falhas++;
      } catch (e) {
        falhas++;
        estados[(e as Error).name ?? 'erro'] = (estados[(e as Error).name ?? 'erro'] ?? 0) + 1;
      }
    }
  }));
  if (mortas.length) await rest(`push_subscriptions?id=in.(${mortas.join(',')})`, { method: 'DELETE' }).catch(() => {});
  const resumo = { ok: true, destinos: subs.length, enviados, removidos: mortas.length, falhas, ignorados: todas.length - subs.length };
  console.log(JSON.stringify({ tag, n, ...resumo, estados }));   // só contagens: nada de pessoas nem de endereços
  return json(resumo);
}

Deno.serve(async (req: Request): Promise<Response> => {
  try { return await tratar(req); } catch (e) {
    console.error('push:', (e as Error).message);
    return json({ ok: false }, 500);
  }
});
