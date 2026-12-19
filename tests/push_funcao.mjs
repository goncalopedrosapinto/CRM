// Função «push» (Supabase Edge Function): criptografia do Web Push e o resto da função, sem rede e sem Supabase.
//  A) webpush.ts: o exemplo da RFC 8291 (apêndice A) sai byte a byte; o que se cifra decifra-se com uma implementação feita à parte
//     (crypto do Node, em vez do WebCrypto); a assinatura VAPID verifica-se com a chave pública; o que se faz com cada resposta do serviço.
//  B) index.ts: com um Deno, um PostgREST e serviços de push de mentira: segredo partilhado, chaves criadas uma só vez (também com dois
//     pedidos em simultâneo), entrega a todos os dispositivos pedidos (e só a esses), subscrições mortas apagadas, serviços
//     desconhecidos ignorados, pedidos inválidos recusados, e os registos da função sem nomes nem endereços.
import {createECDH,randomBytes,hkdfSync,createDecipheriv,verify,createPublicKey} from 'node:crypto';
import {cifrar,enviar,cabecalhoVapid,gerarChavesVapid,b64u,deb64u} from '../supabase/functions/push/webpush.ts';

const R=[];const t=(d,ok,extra)=>R.push([d,!!ok,ok?'':String(extra??'')]);
const te=new TextEncoder();

// ---------- decifrar à parte (RFC 8291 / 8188 com o crypto do Node) ----------
function decifrar(buf,dispositivo,auth){
  buf=Buffer.from(buf);
  const sal=buf.subarray(0,16),rs=buf.readUInt32BE(16),idlen=buf[20],asPub=buf.subarray(21,21+idlen),c=buf.subarray(21+idlen);
  if(rs!==4096||idlen!==65)throw new Error('cabeçalho: rs='+rs+' idlen='+idlen);
  const segredo=dispositivo.computeSecret(asPub);
  const ikm=Buffer.from(hkdfSync('sha256',segredo,auth,Buffer.concat([Buffer.from('WebPush: info\0'),dispositivo.getPublicKey(),asPub]),32));
  const cek=Buffer.from(hkdfSync('sha256',ikm,sal,Buffer.from('Content-Encoding: aes128gcm\0'),16));
  const nonce=Buffer.from(hkdfSync('sha256',ikm,sal,Buffer.from('Content-Encoding: nonce\0'),12));
  const d=createDecipheriv('aes-128-gcm',cek,nonce);d.setAuthTag(c.subarray(c.length-16));
  const claro=Buffer.concat([d.update(c.subarray(0,c.length-16)),d.final()]);
  let i=claro.length-1;while(i>=0&&claro[i]===0)i--;
  if(claro[i]!==2)throw new Error('falta o delimitador do último registo');
  return claro.subarray(0,i).toString('utf8');
}
function novoDispositivo(){const e=createECDH('prime256v1');e.generateKeys();const auth=randomBytes(16);return{e,auth,sub:{p256dh:b64u(e.getPublicKey()),auth:b64u(auth)}};}
function verificarVapid(cab,endpoint,assunto,pubEsperada){
  const m=/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(cab);if(!m)return'formato: '+cab.slice(0,40);
  const [,h,c,s,k]=m;const claims=JSON.parse(Buffer.from(c,'base64url'));
  const x=Buffer.from(k,'base64url');if(x.length!==65||x[0]!==4)return'chave pública';
  const pub=createPublicKey({key:{kty:'EC',crv:'P-256',x:b64u(x.subarray(1,33)),y:b64u(x.subarray(33))},format:'jwk'});
  const ok=verify('sha256',Buffer.from(h+'.'+c),{key:pub,dsaEncoding:'ieee-p1363'},Buffer.from(s,'base64url'));
  if(!ok)return'assinatura inválida';
  const cabJ=JSON.parse(Buffer.from(h,'base64url'));
  if(cabJ.alg!=='ES256'||cabJ.typ!=='JWT')return'cabeçalho do JWT';
  if(claims.aud!==new URL(endpoint).origin)return'aud='+claims.aud;
  if(claims.sub!==assunto)return'sub='+claims.sub;
  const agora=Date.now()/1000;if(!(claims.exp>agora&&claims.exp<=agora+86400))return'exp='+claims.exp;
  if(pubEsperada&&k!==pubEsperada)return'k não é a chave pública';
  return'ok';
}

// ---------- A) criptografia ----------
{
  const pub=deb64u('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
  const priv=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',d:'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',x:b64u(pub.slice(1,33)),y:b64u(pub.slice(33,65))},{name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const pubK=await crypto.subtle.importKey('raw',pub,{name:'ECDH',namedCurve:'P-256'},true,[]);
  const out=await cifrar({p256dh:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',auth:'BTBZMqHH6r4Tts7J_aSIgg'},
    te.encode('When I grow up, I want to be a watermelon'),{sal:deb64u('DGv6ra1nlYgDCS1FRnbzlw'),efemera:{privateKey:priv,publicKey:pubK}});
  t('cifra: o exemplo da RFC 8291 (apêndice A) sai byte a byte',b64u(out)==='DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',b64u(out));
}
{
  const d=novoDispositivo();let falhou='';
  for(const txt of['a','{"t":"Bimby Motorrad","b":"Tens 1 lead nova","tag":"lead","n":1}','ç ã é — 🔔 '.repeat(20),'x'.repeat(1000),'y'.repeat(3900)]){
    try{const c=await cifrar(d.sub,te.encode(txt));if(decifrar(c,d.e,d.auth)!==txt)falhou='diferente com '+txt.length;}catch(e){falhou=e.message;}
  }
  t('cifra: textos de 1 a 3900 bytes (com acentos e emoji) decifram-se com a implementação à parte',!falhou,falhou);
  const a=await cifrar(d.sub,te.encode('igual')),b=await cifrar(d.sub,te.encode('igual'));
  t('cifra: sal e chave efémera novos em cada aviso (nunca o mesmo texto cifrado duas vezes)',Buffer.compare(Buffer.from(a),Buffer.from(b))!==0);
  let erro='';try{await cifrar(d.sub,te.encode('z'.repeat(3901)));}catch(e){erro=e.message;}
  t('cifra: recusa um aviso maior do que cabe num registo',/grande/.test(erro),erro);
  let e2='';try{await cifrar({p256dh:'curta',auth:d.sub.auth},te.encode('x'));}catch(e){e2=e.message;}
  t('cifra: recusa chaves de dispositivo inválidas',/inválida/.test(e2),e2);
  const outro=novoDispositivo();let errado=false;try{decifrar(await cifrar(d.sub,te.encode('segredo')),outro.e,outro.auth);}catch(e){errado=true;}
  t('cifra: outro dispositivo não consegue decifrar',errado);
}
{
  const k=await gerarChavesVapid();
  t('vapid: chaves geradas têm 87 e 43 caracteres (ponto não comprimido e «d»)',k.publica.length===87&&k.privada.length===43&&deb64u(k.publica)[0]===4,k.publica.length+'/'+k.privada.length);
  const k2=await gerarChavesVapid();t('vapid: duas gerações dão chaves diferentes',k.publica!==k2.publica&&k.privada!==k2.privada);
  const ep='https://fcm.googleapis.com/fcm/send/abc:def';
  const h=await cabecalhoVapid(ep,{...k,assunto:'https://exemplo.pt/CRM/'});
  t('vapid: o cabeçalho verifica-se com a chave pública (aud, exp ≤ 24 h, sub, k)',verificarVapid(h,ep,'https://exemplo.pt/CRM/',k.publica)==='ok',verificarVapid(h,ep,'https://exemplo.pt/CRM/',k.publica));
  const h2=await cabecalhoVapid('https://web.push.apple.com/QL1abc',{...k,assunto:'mailto:a@b.pt'});
  t('vapid: o aud é a origem do serviço de cada dispositivo (Apple)',verificarVapid(h2,'https://web.push.apple.com/QL1abc','mailto:a@b.pt',k.publica)==='ok',verificarVapid(h2,'https://web.push.apple.com/QL1abc','mailto:a@b.pt'));
  t('vapid: outra chave não verifica',verificarVapid(h,ep,'https://exemplo.pt/CRM/',k2.publica)!=='ok');
}
{
  const d=novoDispositivo(),k=await gerarChavesVapid(),ep='https://updates.push.services.mozilla.com/wpush/v2/xyz';let pedido=null;
  const falso=estado=>async(u,i)=>{pedido={u,i};return new Response(null,{status:estado});};
  const aviso={t:'Bimby Motorrad',b:'Tens 1 lead nova',bp:'Tens {n} leads novas',tag:'lead',n:1};
  const r=await enviar({endpoint:ep,...d.sub},aviso,{...k,assunto:'https://exemplo.pt/'},{fetch:falso(201)});
  const H=pedido.i.headers;
  t('enviar: POST ao endereço do dispositivo com os cabeçalhos do Web Push',pedido.u===ep&&pedido.i.method==='POST'&&H['Content-Encoding']==='aes128gcm'&&H['Content-Type']==='application/octet-stream'&&H['TTL']==='86400'&&H['Urgency']==='high'&&!('Topic' in H),JSON.stringify(H).slice(0,200));
  t('enviar: o corpo decifra-se para o aviso e a autorização VAPID é válida',(()=>{try{return decifrar(pedido.i.body,d.e,d.auth)===JSON.stringify(aviso);}catch(e){return false;}})()&&verificarVapid(H.Authorization,ep,'https://exemplo.pt/',k.publica)==='ok','o corpo não se decifrou com a chave do dispositivo');
  t('enviar: 201 = entregue',r.ok&&!r.apagar&&r.estado===201);
  for(const [estado,ok,apagar] of[[200,true,false],[202,true,false],[404,false,true],[410,false,true],[400,false,false],[401,false,false],[403,false,false],[413,false,false],[429,false,false],[500,false,false],[503,false,false]]){
    const x=await enviar({endpoint:ep,...d.sub},aviso,{...k,assunto:'https://exemplo.pt/'},{fetch:falso(estado)});
    t(`enviar: resposta ${estado} → ${ok?'entregue':apagar?'apagar a subscrição':'falhou, mantém a subscrição'}`,x.ok===ok&&x.apagar===apagar,JSON.stringify(x));
  }
}

// ---------- B) a função (index.ts) com Deno, PostgREST e serviços de push de mentira ----------
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',C='33333333-3333-4333-8333-333333333333';
const mundo={hook:'h'.repeat(64),vapid_privada:null,vapid_publica:null,assunto:'https://exemplo.pt/CRM/',subs:[],chamadas:{segredos:0,guardar:0,subs:0,apagar:0},push:[],rpcErro:false,
  estadoPush:{},falhaRede:new Set(),logs:[]};
const disp={};
const sub=(id,user,host,nome)=>{const d=novoDispositivo();disp[id]=d;mundo.subs.push({id,user_id:user,endpoint:`https://${host}/${nome||'push'}/${id}`,p256dh:d.sub.p256dh,auth:d.sub.auth});};
sub(1,A,'fcm.googleapis.com','fcm/send');sub(2,A,'web.push.apple.com','wpush/v2');sub(3,A,'updates.push.services.mozilla.com','wpush/v2');
sub(4,B,'fcm.googleapis.com','fcm/send');sub(5,C,'fcm.googleapis.com','fcm/send');
const URLB='https://projeto.supabase.co';
globalThis.Deno={env:{get:k=>({SUPABASE_URL:URLB,SUPABASE_SERVICE_ROLE_KEY:'eyJ'+'s'.repeat(40)}[k])},serve:h=>{globalThis.__handler=h;}};
const logOrig=console.log;console.log=(...a)=>{mundo.logs.push(a.join(' '));};console.error=(...a)=>{mundo.logs.push(a.join(' '));};
globalThis.fetch=async(u,i={})=>{
  u=String(u);const m=(i.method||'GET').toUpperCase();
  if(u.startsWith(URLB+'/rest/v1/')){
    const c=u.slice((URLB+'/rest/v1/').length);const h=i.headers||{};
    if(!h.apikey||!/^Bearer eyJ/.test(h.Authorization||''))return new Response('{"message":"sem chave"}',{status:401});
    if(mundo.rpcErro)return new Response('{"message":"erro"}',{status:500});
    if(c==='rpc/push_segredos'){mundo.chamadas.segredos++;return new Response(JSON.stringify({hook:mundo.hook,vapid_privada:mundo.vapid_privada,vapid_publica:mundo.vapid_publica,assunto:mundo.assunto}),{status:200});}
    if(c==='rpc/push_guardar_vapid'){mundo.chamadas.guardar++;const b=JSON.parse(i.body);if(!mundo.vapid_privada){mundo.vapid_privada=b.p_privada;mundo.vapid_publica=b.p_publica;}return new Response(JSON.stringify(mundo.vapid_publica),{status:200});}
    if(c.startsWith('push_subscriptions?select=')&&m==='GET'){mundo.chamadas.subs++;const ids=/user_id=in\.\(([^)]*)\)/.exec(c)[1].split(',');return new Response(JSON.stringify(mundo.subs.filter(s=>ids.includes(s.user_id))),{status:200});}
    if(c.startsWith('push_subscriptions?id=in.(')&&m==='DELETE'){mundo.chamadas.apagar++;const ids=/in\.\(([^)]*)\)/.exec(c)[1].split(',').map(Number);mundo.subs=mundo.subs.filter(s=>!ids.includes(s.id));return new Response(null,{status:204});}
    return new Response('{"message":"rota desconhecida '+c+'"}',{status:404});
  }
  const s=mundo.subs.find(x=>x.endpoint===u);const id=s?s.id:Number(u.split('/').pop());
  mundo.push.push({u,i,id});
  if(mundo.falhaRede.has(id))throw Object.assign(new Error('rede'),{name:'TypeError'});
  return new Response(null,{status:mundo.estadoPush[id]??201});
};
await import('../supabase/functions/push/index.ts');
const H=globalThis.__handler;
const pedir=(corpo,{seg=mundo.hook,metodo='POST',cab}={})=>H(new Request('https://x/functions/v1/push',{method:metodo,headers:{'content-type':'application/json',...(seg==null?{}:{'x-push-secret':seg}),...(cab||{})},body:metodo==='GET'?undefined:(typeof corpo==='string'?corpo:JSON.stringify(corpo))}));
const corpoOk=(extra)=>({user_ids:[A],t:'Bimby Motorrad',b:'Tens 1 lead nova',bp:'Tens {n} leads novas',tag:'lead',n:1,...extra});
const lerJ=async r=>{try{return await r.json();}catch(e){return null;}};

{ // segredo
  const semSeg=await pedir(corpoOk(),{seg:null}),curto=await pedir(corpoOk(),{seg:'curto'}),errado=await pedir(corpoOk(),{seg:'x'.repeat(64)}),get=await pedir(null,{metodo:'GET'});
  t('segredo: sem cabeçalho, curto ou errado → 401; GET → 405',semSeg.status===401&&curto.status===401&&errado.status===401&&get.status===405,[semSeg.status,curto.status,errado.status,get.status]);
  t('segredo: com o segredo errado não se envia nada nem se criam chaves',mundo.push.length===0&&mundo.chamadas.guardar===0,mundo.push.length+'/'+mundo.chamadas.guardar);
}
{ // chaves
  mundo.chamadas.segredos=0;
  const [a,b]=await Promise.all([pedir({acao:'iniciar'}),pedir({acao:'iniciar'})]);const ja=await lerJ(a),jb=await lerJ(b);
  t('iniciar: dois pedidos em simultâneo acabam com a mesma chave pública (a da base)',a.status===200&&b.status===200&&ja.publica===jb.publica&&ja.publica===mundo.vapid_publica&&ja.publica.length===87,JSON.stringify([ja,jb,mundo.vapid_publica]));
  const c=await lerJ(await pedir({acao:'iniciar'}));
  t('iniciar: depois de criadas, volta a dar a mesma chave sem criar outras',c.publica===mundo.vapid_publica&&mundo.vapid_privada.length===43);
  t('iniciar: a resposta nunca inclui a chave privada',!JSON.stringify([ja,jb,c]).includes(mundo.vapid_privada));
}
let vapidPub=mundo.vapid_publica;
{ // envio
  const r=await pedir(corpoOk({user_ids:[A,B]}));const j=await lerJ(r);
  t('envio: a dois utilizadores → os 4 dispositivos deles (e só esses)',r.status===200&&j.ok&&j.destinos===4&&j.enviados===4&&j.removidos===0&&j.falhas===0&&j.ignorados===0&&mundo.push.map(x=>x.id).sort().join()==='1,2,3,4',JSON.stringify([j,mundo.push.map(x=>x.id)]));
  const todos=mundo.push.every(x=>{try{const claro=decifrar(x.i.body,disp[x.id].e,disp[x.id].auth);const o=JSON.parse(claro);return o.t==='Bimby Motorrad'&&o.b==='Tens 1 lead nova'&&o.bp==='Tens {n} leads novas'&&o.tag==='lead'&&o.n===1&&Object.keys(o).sort().join()==='b,bp,n,t,tag';}catch(e){return false;}});
  t('envio: cada dispositivo decifra o seu aviso (e o aviso só tem título, texto, texto no plural, etiqueta e número)',todos);
  t('envio: autorização VAPID válida para o serviço de cada dispositivo, com a chave guardada e o contacto da base',mundo.push.every(x=>verificarVapid(x.i.headers.Authorization,x.u,mundo.assunto,vapidPub)==='ok'),mundo.push.map(x=>verificarVapid(x.i.headers.Authorization,x.u,mundo.assunto,vapidPub)).join());
  t('envio: só leu os dispositivos pedidos e não apagou nenhum',mundo.chamadas.apagar===0&&mundo.subs.length===5);
}
{ // mortos, falhas, redes
  mundo.push.length=0;mundo.estadoPush={2:410,3:500};mundo.falhaRede=new Set([4]);
  const r=await pedir(corpoOk({user_ids:[A,B]}));const j=await lerJ(r);
  t('envio: 410 → apaga essa subscrição; 500 e falha de rede → contam como falhas e mantêm-se',j.enviados===1&&j.removidos===1&&j.falhas===2&&mundo.subs.map(s=>s.id).sort().join()==='1,3,4,5',JSON.stringify([j,mundo.subs.map(s=>s.id)]));
  mundo.estadoPush={};mundo.falhaRede=new Set();
}
{ // serviços desconhecidos
  mundo.subs.push({id:6,user_id:C,endpoint:'https://evil.example/push/6',p256dh:disp[5].sub.p256dh,auth:disp[5].sub.auth},{id:7,user_id:C,endpoint:'http://fcm.googleapis.com/fcm/send/7',p256dh:disp[5].sub.p256dh,auth:disp[5].sub.auth},
    {id:8,user_id:C,endpoint:'https://fcm.googleapis.com.evil.example/fcm/send/8',p256dh:disp[5].sub.p256dh,auth:disp[5].sub.auth},{id:9,user_id:C,endpoint:'lixo',p256dh:disp[5].sub.p256dh,auth:disp[5].sub.auth});
  mundo.push.length=0;const j=await lerJ(await pedir(corpoOk({user_ids:[C]})));
  t('envio: endereços que não são de um serviço de push conhecido (http, outro domínio, lixo) são ignorados e nunca chamados',j.destinos===1&&j.ignorados===4&&mundo.push.map(x=>x.id).join()==='5',JSON.stringify([j,mundo.push.map(x=>x.id)]));
}
{ // sem dispositivos / pedidos inválidos
  mundo.push.length=0;const j=await lerJ(await pedir(corpoOk({user_ids:['44444444-4444-4444-8444-444444444444']})));
  t('envio: ninguém com dispositivos → nada enviado, resposta normal',j.ok&&j.destinos===0&&mundo.push.length===0);
  const mau=async(d,c)=>{const r=await pedir(c);return[d,r.status===400];};
  const maus=[await mau('sem título',corpoOk({t:undefined})),await mau('título gigante',corpoOk({t:'x'.repeat(81)})),await mau('sem texto',corpoOk({b:''})),await mau('texto que não é texto',corpoOk({b:5})),
    await mau('plural que não é texto',corpoOk({bp:5})),await mau('sem etiqueta',corpoOk({tag:undefined})),await mau('etiqueta com caracteres estranhos',corpoOk({tag:'a b/../c'})),await mau('n = 0',corpoOk({n:0})),
    await mau('n fracionário',corpoOk({n:1.5})),await mau('n enorme',corpoOk({n:1000})),await mau('sem utilizadores',corpoOk({user_ids:[]})),await mau('utilizador que não é uuid',corpoOk({user_ids:['x']})),
    await mau('utilizadores a mais',corpoOk({user_ids:Array.from({length:201},()=>A)})),await mau('user_ids que não é lista',corpoOk({user_ids:A})),await mau('injeção no filtro',corpoOk({user_ids:[A+',id.gt.0']})),await mau('JSON inválido','{nao é json')];
  t('pedido inválido → 400 em todos os casos: '+maus.map(x=>x[0]).join(', '),maus.every(x=>x[1]),maus.filter(x=>!x[1]).map(x=>x[0]).join());
  const sem=await pedir(corpoOk({bp:undefined}));t('o texto no plural é opcional',sem.status===200);
}
{ // pedidos grandes
  const grande=await pedir(corpoOk(),{cab:{'content-length':'20001'}});
  t('pedido com mais de 20 000 bytes → 413 (depois de provar o segredo)',grande.status===413,grande.status);
  const grandeSemSegredo=await pedir(corpoOk(),{seg:null,cab:{'content-length':'20001'}});
  t('pedido grande sem segredo → 401 (o segredo vem primeiro)',grandeSemSegredo.status===401,grandeSemSegredo.status);
}
{ // rotação do segredo e falhas do servidor (com um relógio que anda à vontade: a função só usa Date.now)
  const real=Date.now;let desvio=0;Date.now=()=>real()+desvio;const passar=ms=>{desvio+=ms;};
  passar(4000);mundo.chamadas.segredos=0;
  const rajada=await Promise.all(Array.from({length:30},(_,i)=>pedir(corpoOk(),{seg:('z'+i).repeat(20)})));
  t('segredo errado em rajada: 401 em todos e, no máximo, uma ida à base (não uma por pedido)',rajada.every(r=>r.status===401)&&mundo.chamadas.segredos<=1,rajada.map(r=>r.status).join()+' / '+mundo.chamadas.segredos);
  passar(4000);mundo.chamadas.segredos=0;
  mundo.hook='nova'.repeat(16);const r=await pedir(corpoOk(),{seg:mundo.hook});t('segredo trocado: a função lê o novo (não fica presa à cache)',r.status===200,r.status);
  passar(4000);const r2=await pedir(corpoOk(),{seg:'h'.repeat(64)});t('segredo trocado: o antigo deixa de valer',r2.status===401,r2.status);
  const r3=await pedir(corpoOk(),{seg:mundo.hook});t('segredo trocado: o novo continua a valer (sem voltar à base)',r3.status===200&&mundo.chamadas.segredos===2,r3.status+' / '+mundo.chamadas.segredos);
  mundo.hook='h'.repeat(64);
  passar(4000);mundo.rpcErro=true;const antes=mundo.logs.length;const r4=await pedir(corpoOk(),{seg:'h'.repeat(64)}),j4=await lerJ(r4);
  t('falha da base de dados → 500 sem detalhes',r4.status===500&&JSON.stringify(j4)==='{"ok":false}',r4.status+JSON.stringify(j4));
  mundo.rpcErro=false;Date.now=real;
}
{
  const todo=mundo.logs.join('\n');
  t('registos da função: sem endereços dos dispositivos, sem ids de pessoas, sem chaves, sem o texto do aviso',!/fcm\.googleapis|apple\.com|mozilla|11111111|22222222|33333333|Tens 1 lead/.test(todo)&&!todo.includes(mundo.vapid_privada)&&!todo.includes(mundo.hook),todo.slice(0,300));
}
console.log=logOrig;

let falhas=0;
for(const [d,ok,extra] of R){if(!ok)falhas++;console.log(`${ok?'✓':'✗'} ${d}${ok?'':'\n    '+extra}`);}
console.log(`\n${R.length-falhas}/${R.length} verificações corretas`);
process.exit(falhas?1:0);
