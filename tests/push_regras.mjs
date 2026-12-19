// Alertas push: quem recebe o quê. Na base de ensaio (esquema real + migrações), cada caso corre dentro de um ponto de salvaguarda
// que é sempre anulado; o pg_net de ensaio apenas regista o pedido que a base faria à função de envio (net._chamadas).
// Prova também: nada de nomes nem de dados de clientes no aviso, quem escreve não é avisado de si próprio, uma instrução com vários
// negócios dá um só aviso por pessoa, ninguém é chamado quando não há alertas ligados, e as regras desligam-se.
import {baseDeEnsaio} from './base.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const {db}=await baseDeEnsaio();
const U={chefe:'00000000-0000-0000-0000-0000000000a1',vend:'00000000-0000-0000-0000-0000000000b1',vend2:'00000000-0000-0000-0000-0000000000b2',
  vend3:'00000000-0000-0000-0000-0000000000b3',sec:'00000000-0000-0000-0000-0000000000c1',assSec:'00000000-0000-0000-0000-0000000000d2',
  ass:'00000000-0000-0000-0000-0000000000d1',fin:'00000000-0000-0000-0000-0000000000e1',fin2:'00000000-0000-0000-0000-0000000000e2',
  finSec:'00000000-0000-0000-0000-0000000000f1',pend:'00000000-0000-0000-0000-000000000901',evt:'00000000-0000-0000-0000-000000000902'};
const NOME=Object.fromEntries(Object.entries(U).map(([k,v])=>[v,k]));
const perfis=[['chefe','admin'],['vend','vendedor'],['vend2','vendedor'],['vend3','vendedor'],['sec','secretario'],['assSec','assessor'],['ass','assessor'],
  ['fin','financeiro'],['fin2','financeiro'],['finSec','secretario'],['pend','pendente'],['evt','eventos']];
for(const [k,role] of perfis){
  await db.query("insert into auth.users(id,email) values($1,$2)",[U[k],k+'@teste.pt']);
  await db.query("update public.profiles set role=$2, linha='motorrad', nome=$3 where id=$1",[U[k],role,k]);
}
await db.query("update public.profiles set areas=array['secretaria'] where id=$1",[U.assSec]);
await db.query("update public.profiles set financeiro=true where id=$1",[U.finSec]);   // secretaria e financeiro ao mesmo tempo (como o João Duarte)
// todos têm um dispositivo com alertas, menos o vend3 (para provar que ninguém é chamado sem alertas ligados)
for(const k of Object.keys(U)){
  if(k==='vend3')continue;
  await db.query("insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values($1,$2,$3,$4)",[U[k],`https://fcm.googleapis.com/fcm/send/${k}-dispositivo`,'B'.repeat(87),'a'.repeat(22)]);
}
const segredo=(await db.query("select decrypted_secret s from vault.decrypted_secrets where name='push_hook_secret'")).rows[0].s;
const q=(s,p)=>db.query(s,p);
await db.exec("select set_config('request.jwt.claims','{}',false)");   // sem utilizador: JSON vazio (como o PostgREST), nunca texto vazio

let _sp=0;
// corre fn como `quem` (um perfil; 'sql' = sem utilizador, como o SQL Editor) e devolve os pedidos que a base fez à função de envio
async function caso(quem,fn,{antes}={}){
  const sp='c'+(++_sp);await db.exec('savepoint '+sp);
  try{
    if(antes)await antes();
    await db.exec('delete from net._chamadas');
    if(quem==='sql'){await fn();}
    else{await db.exec(`select set_config('request.jwt.claims','{"sub":"${U[quem]}","role":"authenticated"}',true); set local role authenticated;`);await fn();await db.exec('reset role');}
    const c=(await db.query('select url, headers, body from net._chamadas order by id')).rows;
    return c.map(x=>({url:x.url,seg:x.headers['x-push-secret'],corpo:x.body,
      txt:`${[...x.body.user_ids].map(i=>NOME[i]).sort().join('+')}: ${x.body.b} [${x.body.tag} ×${x.body.n}]`}));
  }catch(e){return [{txt:'ERRO: '+e.message.slice(0,140)}];}
  finally{await db.exec('reset role').catch(()=>{});await db.exec('rollback to savepoint '+sp);await db.exec('release savepoint '+sp);}
}
const resumo=c=>c.map(x=>x.txt).sort().join(' | ')||'ninguém';
const neg=(v,status,extra)=>`insert into public.baviera_control(vendedor_id,status,id_cliente,origin${extra?','+Object.keys(extra).join(','):''}) values (${v?`'${U[v]}'`:'null'},'${status}','Maria Silva Cliente','Lead'${extra?','+Object.values(extra).join(','):''})`;
const negId=async(v,status,extra)=>(await q(`${neg(v,status,extra)} returning id`)).rows[0].id;
const desligar=r=>()=>db.exec(`update public.push_config set valor='nao' where chave='regra_${r}'`);
const como=(quem,sql,opt)=>caso(quem,()=>db.exec(sql),opt).then(resumo);

const T=[]; // [descrição, função async → string, esperado]
const t=(d,f,e)=>T.push([d,f,e]);
const LEAD1='vend: Tens 1 lead nova [lead ×1]';

// ---------- leads ----------
t('lead: o chefe põe uma lead no funil de um vendedor',()=>como('chefe',neg('vend','Morno')),LEAD1);
t('lead: o chefe põe 3 leads a um vendedor e 1 a outro numa só instrução → um aviso por vendedor',()=>como('chefe',
  `insert into public.baviera_control(vendedor_id,status,id_cliente,origin) values ('${U.vend}','Quente','A','Lead'),('${U.vend}','Frio','B','Lead'),('${U.vend}','Morno','C','Lead'),('${U.vend2}','Morno','D','Lead')`),
  'vend2: Tens 1 lead nova [lead ×1] | vend: Tens 3 leads novas [lead ×3]');
t('lead: o chefe cria um negócio (sem origem «Lead») para um vendedor → também conta, entra-lhe no funil',()=>como('chefe',
  `insert into public.baviera_control(vendedor_id,status,id_cliente) values ('${U.vend}','Quente','Cliente da ficha')`),LEAD1);
t('lead: o vendedor cria um negócio para si próprio → ninguém é avisado',()=>como('vend',neg('vend','Morno')),'ninguém');
t('lead: o vendedor cria um negócio sem dizer de quem é (fica dele) → ninguém',()=>como('vend',"insert into public.baviera_control(status,id_cliente) values ('Morno','X')"),'ninguém');
for(const s of ['Carteira','Retail','Perdido','Adiado'])
  t(`lead: negócio criado já em ${s} → ninguém (não é uma lead nova no funil)`,()=>como('chefe',neg('vend',s)),'ninguém');
t('lead: venda a comerciante e automatrícula não são leads',()=>como('chefe',neg('vend','Morno',{venda_direta:'true'})+';'+neg('vend','Morno',{automatricula:'true'})),'ninguém');
t('lead: negócio sem vendedor (por atribuir) → ninguém',()=>como('chefe',neg(null,'Morno')),'ninguém');
t('lead: lead para quem não é vendedor (chefe, financeiro) → ninguém',()=>como('chefe',neg('chefe','Morno')+';'+neg('fin','Morno')),'ninguém');
t('lead: vendedor sem alertas ligados → a função nem é chamada',()=>como('chefe',neg('vend3','Morno')),'ninguém');
t('lead: o mesmo caso, mas por SQL (sem utilizador) → avisa',()=>como('sql',neg('vend','Morno')),LEAD1);
t('lead: passar um negócio do funil a outro vendedor → o novo vendedor',async()=>{const id=await negId('vend','Quente');return como('chefe',`update public.baviera_control set vendedor_id='${U.vend2}' where id=${id}`);},'vend2: Tens 1 lead nova [lead ×1]');
t('lead: passar 2 negócios de uma vez → um só aviso com 2',async()=>{const a=await negId('vend','Quente'),b=await negId('vend','Morno');return como('chefe',`update public.baviera_control set vendedor_id='${U.vend2}' where id in (${a},${b})`);},'vend2: Tens 2 leads novas [lead ×2]');
t('lead: editar outro campo do negócio → ninguém',async()=>{const id=await negId('vend','Quente');return como('chefe',`update public.baviera_control set obs='nota' where id=${id}`);},'ninguém');
t('lead: «atribuir» ao mesmo vendedor que já tinha → ninguém',async()=>{const id=await negId('vend','Quente');return como('chefe',`update public.baviera_control set vendedor_id='${U.vend}' where id=${id}`);},'ninguém');
t('lead: o vendedor fica com um negócio por atribuir → ninguém (foi ele)',async()=>{const id=await negId(null,'Morno');
  return caso('sql',async()=>{await db.exec(`select set_config('request.jwt.claims','{"sub":"${U.vend}","role":"authenticated"}',true)`);await db.exec(`update public.baviera_control set vendedor_id='${U.vend}' where id=${id}`);}).then(resumo);},'ninguém');
t('lead: passar um negócio já em Carteira a outro vendedor → ninguém',async()=>{const id=await negId('vend','Carteira');return como('chefe',`update public.baviera_control set vendedor_id='${U.vend2}' where id=${id}`);},'ninguém');
t('lead: passar a um vendedor sem alertas → ninguém',async()=>{const id=await negId('vend','Quente');return como('chefe',`update public.baviera_control set vendedor_id='${U.vend3}' where id=${id}`);},'ninguém');
t('lead: regra desligada em push_config → ninguém',()=>como('chefe',neg('vend','Morno'),{antes:desligar('lead')}),'ninguém');
t('lead: regra desligada também não avisa quando se passa o negócio',async()=>{const id=await negId('vend','Quente');return como('chefe',`update public.baviera_control set vendedor_id='${U.vend2}' where id=${id}`,{antes:desligar('lead')});},'ninguém');
t('lead: o pedido leva o segredo do Vault, o endereço da configuração e o texto sem dados de clientes',async()=>{
  const c=await caso('chefe',()=>db.exec(neg('vend','Morno',{contacto:"'912345678'",model:"'R 1300 GS'",nif:"'123456789'"})));
  const s=JSON.stringify(c[0].corpo);
  return [c.length,c[0].seg===segredo,segredo.length,c[0].url==='https://fyieckrmdrorjoevmrhm.supabase.co/functions/v1/push',/Maria|Silva|912|1300|123456789|Cliente/i.test(s),Object.keys(c[0].corpo).sort().join(',')].join('/');},
  '1/true/64/true/false/b,bp,n,t,tag,user_ids');
t('lead: se o pg_net falhar, a gravação do negócio não se perde',async()=>{
  await db.exec('savepoint pg');
  try{await db.exec('alter table net._chamadas rename to _chamadas_x');
    await db.exec(`select set_config('request.jwt.claims','{"sub":"${U.chefe}","role":"authenticated"}',true); set local role authenticated`);
    await db.exec(neg('vend','Morno'));await db.exec('reset role');
    return Number((await db.query("select count(*) n from public.baviera_control where id_cliente='Maria Silva Cliente'")).rows[0].n);}
  catch(e){return 'ERRO: '+e.message.slice(0,100);}finally{await db.exec('reset role').catch(()=>{});await db.exec('rollback to savepoint pg');await db.exec('release savepoint pg');}},
  Number((await q("select count(*) n from public.baviera_control where id_cliente='Maria Silva Cliente'")).rows[0].n)+1);

// ---------- documentos da entrega ----------
const BASE=['CC / NIF','Comprovativo de morada','Carta de condução','Proposta / contrato assinado'];
const docs=l=>`'${JSON.stringify(Object.fromEntries(l.map(x=>[x,true])))}'::jsonb`;
const entInsert=(id,l)=>`insert into public.entregas(negocio_id,docs) values (${id},${docs(l)})`;
const entUpdate=(id,l)=>`update public.entregas set docs=${docs(l)} where negocio_id=${id}`;
const entV=(id,l)=>`select public.entrega_vendedor(${id}, jsonb_build_object('docs', ${docs(l)}))`;   // o vendedor marca a checklist por esta função
const DOCS1='assSec+finSec+sec: Há 1 negócio com os documentos completos [docs ×1]';
t('documentos: lista completa numa Carteira → a secretaria (perfil e área), não o chefe, os vendedores nem os financeiros puros',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});return como('vend',entV(id,BASE));},DOCS1);
t('documentos: falta um → ninguém; ao completar → a secretaria',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});await db.exec(entInsert(id,BASE.slice(0,3)));
  return [await como('vend',entV(id,BASE.slice(0,3))),await como('vend',entV(id,BASE))].join(' // ');},`ninguém // ${DOCS1}`);
t('documentos: já completa e volta a gravar → não repete',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});await db.exec(entInsert(id,BASE));return como('vend',entV(id,BASE));},'ninguém');
t('documentos: tirar uma marca e pô-la outra vez → volta a avisar',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});await db.exec(entInsert(id,BASE));await db.exec(entUpdate(id,BASE.slice(0,3)));
  return como('vend',entV(id,BASE));},DOCS1);
t('documentos: com financiamento é preciso o documento da financeira',async()=>{const id=await negId('vend','Carteira',{fin:"'Fint'"});await db.exec(entInsert(id,BASE));
  return [await como('vend',entV(id,BASE)),await como('vend',entV(id,[...BASE,'Documentos da financeira']))].join(' // ');},`ninguém // ${DOCS1}`);
t('documentos: com retoma é preciso o DUA da retoma',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'",retoma:"'Sim'"});await db.exec(entInsert(id,BASE));
  return [await como('vend',entV(id,BASE)),await como('vend',entV(id,[...BASE,'DUA da retoma']))].join(' // ');},`ninguém // ${DOCS1}`);
t('documentos: negócio que não está em Carteira (funil, Retail) → ninguém',async()=>{const a=await negId('vend','Quente'),b=await negId('vend','Retail');
  return [await como('vend',entV(a,BASE)),await como('vend',entV(b,BASE))].join(' // ');},'ninguém // ninguém');
t('documentos: venda a comerciante ou automatrícula → ninguém',async()=>{const id=await negId('vend','Carteira',{venda_direta:'true'});return como('vend',entV(id,BASE));},'ninguém');
t('documentos: regra desligada → ninguém',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});return como('vend',entV(id,BASE),{antes:desligar('docs')});},'ninguém');
t('documentos: quem grava é o chefe → a secretaria na mesma',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});return como('chefe',entInsert(id,BASE));},DOCS1);
t('documentos: quem grava tem a área «secretaria» → não se avisa a si próprio',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});
  return caso('sql',async()=>{await db.exec(`select set_config('request.jwt.claims','{"sub":"${U.assSec}","role":"authenticated"}',true)`);await db.exec(entInsert(id,BASE));}).then(resumo);},'finSec+sec: Há 1 negócio com os documentos completos [docs ×1]');
t('documentos: as listas de documentos da base de dados (comparadas com as da plataforma no teste «push»)',async()=>{
  const r=(await q(`select public.entrega_docs_necessarios('PP',null) a, public.entrega_docs_necessarios('Fint','Sim') b, public.entrega_docs_necessarios('Fext',null) c`)).rows[0];
  return JSON.stringify([r.a,r.b,r.c]);},JSON.stringify([BASE,[...BASE,'Documentos da financeira','DUA da retoma'],[...BASE,'Documentos da financeira']]));

// ---------- EOTs ----------
const eot=async(resp)=>{const c='E'+Math.random().toString(36).slice(2,8);await q("insert into public.eot_contratos(contrato,cliente,responsavel_id) values($1,'Cliente EOT',$2)",[c,resp?U[resp]:null]);return c;};
const com=(c,txt)=>`insert into public.eot_historico(contrato,tipo,texto) values ('${c}','comentario','${txt||'Indicação'}')`;
const EOT1=p=>`${p}: Tens 1 indicação nova numa EOT [eot ×1]`;
t('EOT: indicação do vendedor → todos os financeiros (também o secretário que é financeiro), não o chefe nem a secretaria pura',async()=>{const c=await eot('vend');return como('vend',com(c));},EOT1('fin+fin2+finSec'));
t('EOT: indicação do chefe → todos os financeiros',async()=>{const c=await eot('vend');return como('chefe',com(c));},EOT1('fin+fin2+finSec'));
t('EOT: indicação do financeiro → o responsável da EOT (e só ele, se mais ninguém escreveu)',async()=>{const c=await eot('vend');return como('fin',com(c));},EOT1('vend'));
t('EOT: indicação do financeiro → também quem do lado dos vendedores já escreveu na conversa (o chefe)',async()=>{const c=await eot('vend');
  await q("insert into public.eot_historico(contrato,tipo,texto,autor_id,autor_role) values ($1,'comentario','Vejam isto',$2,'admin')",[c,U.chefe]);
  return como('fin',com(c));},EOT1('chefe+vend'));
t('EOT: indicação do financeiro numa EOT sem responsável → o chefe',async()=>{const c=await eot(null);return como('fin',com(c));},EOT1('chefe'));
t('EOT: o secretário que também é financeiro escreve → conta como financeiro (avisa o responsável, não os outros financeiros)',async()=>{const c=await eot('vend');return como('finSec',com(c));},EOT1('vend'));
t('EOT: o responsável sem alertas ligados → ninguém',async()=>{const c=await eot('vend3');return como('fin',com(c));},'ninguém');
t('EOT: alterações e registos do sistema não são indicações → ninguém',async()=>{const c=await eot('vend');return como('sql',`insert into public.eot_historico(contrato,tipo,campo,valor_antes,valor_depois) values ('${c}','alteracao','fase','a','b'),('${c}','sistema','no_mapa','t','f')`);},'ninguém');
t('EOT: regra desligada → ninguém',async()=>{const c=await eot('vend');return como('fin',com(c),{antes:desligar('eot')});},'ninguém');
t('EOT: o aviso não leva o texto da indicação nem o cliente',async()=>{const c=await eot('vend');const x=await caso('fin',()=>db.exec(com(c,'Segredo da proposta do Cliente EOT')));return /Segredo|Cliente|proposta/.test(JSON.stringify(x[0].corpo));},false);

// ---------- quando o aviso falha, o trabalho de quem grava não pode falhar ----------
// (1) o pedido à função de envio rebenta (pg_net em baixo): o push_send avisa e devolve nada;
// (2) um erro dentro do próprio gatilho (aqui, a tabela de configuração desaparece): a gravação do negócio, dos documentos e da indicação passa na mesma.
const REDE_EM_BAIXO=()=>db.exec(`create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{}'::jsonb, timeout_milliseconds integer default 5000) returns bigint language plpgsql as $$ begin raise exception 'rede em baixo'; end $$`);
const SEM_CONFIG=()=>db.exec('alter table public.push_config rename to push_config_x');
t('falha do envio: com o pg_net em baixo, o push_send não rebenta e devolve nada',async()=>{await REDE_EM_BAIXO();
  return String((await q(`select public.push_send(array['${U.vend}']::uuid[],'Bimby','x','teste') r`)).rows[0].r);},'null');
t('falha do envio: um negócio novo grava-se na mesma (gatilho das leads)',()=>como('chefe',neg('vend','Morno'),{antes:SEM_CONFIG}),'ninguém');
t('falha do envio: a passagem de uma lead a outro vendedor grava-se na mesma',async()=>{const id=await negId('vend','Morno');
  return como('chefe',`update public.baviera_control set vendedor_id='${U.vend2}' where id=${id}`,{antes:SEM_CONFIG});},'ninguém');
t('falha do envio: os documentos completos gravam-se na mesma',async()=>{const id=await negId('vend','Carteira',{fin:"'PP'"});return como('vend',entV(id,BASE),{antes:SEM_CONFIG});},'ninguém');
t('falha do envio: a indicação da EOT grava-se na mesma',async()=>{const c=await eot('vend');return como('fin',com(c),{antes:SEM_CONFIG});},'ninguém');

// a lista de documentos do SQL tem de ser a da checklist de Entregas da plataforma: se mudar numa e não na outra, o aviso à secretaria sai errado
t('docs: a lista de documentos do SQL é a mesma da checklist da plataforma (ENT_DOCS_BASE e entDocsFor, no index.html), em todas as combinações',async()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const base=/const ENT_DOCS_BASE=(\[[^\]]*\]);/.exec(html),fn=/function entDocsFor\(r\)\{[^\n]*\}/.exec(html);
  if(!base||!fn)return 'não encontrei ENT_DOCS_BASE/entDocsFor no index.html';
  const js=vm.runInNewContext(`const ENT_DOCS_BASE=${base[1]};${fn[0]};entDocsFor`);
  const dif=[];
  for(const fin of [null,'','PP','Fint','Fext','Pronto pagamento'])for(const retoma of [null,'','Sim','Não']){
    const sql=(await q('select public.entrega_docs_necessarios($1,$2) d',[fin,retoma])).rows[0].d;
    const a=JSON.stringify(js({fin,retoma})),b=JSON.stringify(sql);if(a!==b)dif.push(`${fin}/${retoma}: página ${a} ≠ SQL ${b}`);}
  return dif.join(' | ')||'iguais';},'iguais');

await db.exec('begin');
let falhas=0;const linhas=[];
for(const [d,f,esp] of T){
  await db.exec('savepoint teste');
  let r;try{r=await f();}catch(e){r='ERRO: '+e.message.slice(0,140);}
  await db.exec('rollback to savepoint teste');await db.exec('release savepoint teste');
  const ok=String(r)===String(esp);if(!ok)falhas++;
  linhas.push(`${ok?'✓':'✗'} ${d}${ok?'':`\n    esperado: ${esp}\n    obtido:   ${r}`}`);
}
await db.exec('rollback');
console.log(linhas.join('\n'));
console.log(`\n${T.length-falhas}/${T.length} casos corretos`);
process.exit(falhas?1:0);
