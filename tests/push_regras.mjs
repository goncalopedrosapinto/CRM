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

// ====================================================================================================
// Alertas para os vendedores (2026-12-21): o que o chefe põe na plataforma e o resumo da manhã
// ====================================================================================================
const cfg=(k,v)=>()=>db.exec(`update public.push_config set valor='${v}' where chave='${k}'`);

// ---------- comentários no negócio ----------
const comNeg=(id,txt)=>`insert into public.negocio_historico(negocio_id,tipo,texto) values (${id},'comentario','${txt||'Fala comigo sobre isto'}')`;
const COM1='vend: Tens 1 comentário novo num negócio teu [comentario ×1]';
t('comentário: o chefe comenta num negócio do vendedor → o vendedor',async()=>{const id=await negId('vend','Quente');return como('chefe',comNeg(id));},COM1);
t('comentário: em qualquer fase do negócio (também Carteira e Retail)',async()=>{const a=await negId('vend','Carteira'),b=await negId('vend','Retail');
  return [await como('chefe',comNeg(a)),await como('chefe',comNeg(b))].join(' // ');},`${COM1} // ${COM1}`);
t('comentário: dois seguidos → dois pedidos (o telemóvel soma-os num só aviso)',async()=>{const id=await negId('vend','Quente');return como('chefe',comNeg(id)+';'+comNeg(id));},`${COM1} | ${COM1}`);
t('comentário: o vendedor comenta no seu próprio negócio → ninguém',async()=>{const id=await negId('vend','Quente');return como('vend',comNeg(id));},'ninguém');
t('comentário: negócio sem vendedor, ou de quem não é vendedor → ninguém',async()=>{const a=await negId(null,'Quente'),b=await negId('chefe','Quente'),c=await negId('fin','Quente');
  return como('chefe',comNeg(a)+';'+comNeg(b)+';'+comNeg(c));},'ninguém');
t('comentário: vendedor sem alertas ligados → a função nem é chamada',async()=>{const id=await negId('vend3','Quente');return como('chefe',comNeg(id));},'ninguém');
t('comentário: por SQL (sem utilizador) também avisa',async()=>{const id=await negId('vend','Quente');return como('sql',comNeg(id));},COM1);
t('comentário: regra desligada → ninguém',async()=>{const id=await negId('vend','Quente');return como('chefe',comNeg(id),{antes:desligar('comentario')});},'ninguém');
t('comentário: o aviso não leva o texto do comentário nem o cliente',async()=>{const id=await negId('vend','Quente');
  const x=await caso('chefe',()=>db.exec(comNeg(id,'Segredo da proposta da Maria Silva')));return /Segredo|proposta|Maria|Silva/.test(JSON.stringify(x[0].corpo));},false);
t('comentário: se o aviso falhar, o comentário grava-se na mesma',async()=>{const id=await negId('vend','Quente');return como('chefe',comNeg(id),{antes:SEM_CONFIG});},'ninguém');

// ---------- ficha de margem aprovada ou não aprovada ----------
const fichaId=async(neg,estado)=>(await q("insert into public.fichas_margem(negocio_id,dados,estado) values ($1,$2::jsonb,$3) returning id",[neg,'{"modelo":"R 1300 GS"}',estado||'ativa'])).rows[0].id;
const aprovada=f=>db.exec(`update public.fichas_margem set aprovada_em=now(), aprovada_por='${U.chefe}' where id=${f}`);
const APROVA=(f,v=true)=>`select public.ficha_aprovar(${f}, ${v})`,RECUSA=(f,m)=>`select public.ficha_recusar(${f}, '${m||'Desconto acima do permitido'}')`;
const FICHA_OK='vend: A tua ficha de margem foi aprovada [ficha ×1]',FICHA_NAO='vend: A tua ficha de margem não foi aprovada: vê o motivo no negócio [ficha ×1]';
t('ficha: o chefe aprova → o vendedor do negócio',async()=>{const f=await fichaId(await negId('vend','Quente'));return como('chefe',APROVA(f));},FICHA_OK);
t('ficha: o chefe não aprova, com motivo → um só aviso (o da ficha, não também o de comentário)',async()=>{const f=await fichaId(await negId('vend','Quente'));return como('chefe',RECUSA(f));},FICHA_NAO);
t('ficha: não aprovar e depois aprovar → um aviso de cada',async()=>{const f=await fichaId(await negId('vend','Quente'));return como('chefe',RECUSA(f)+';'+APROVA(f));},`${FICHA_OK} | ${FICHA_NAO}`);
t('ficha: aprovar duas vezes → só avisa à primeira',async()=>{const f=await fichaId(await negId('vend','Quente'));return como('chefe',APROVA(f)+';'+APROVA(f));},FICHA_OK);
t('ficha: retirar a aprovação → ninguém',async()=>{const f=await fichaId(await negId('vend','Quente'));await aprovada(f);return como('chefe',APROVA(f,false));},'ninguém');
t('ficha: se os valores mudam a aprovação cai; aprovar de novo → avisa de novo',async()=>{const f=await fichaId(await negId('vend','Quente'));await aprovada(f);
  await db.exec(`update public.fichas_margem set dados='{"modelo":"R 1300 GS","desconto":900}'::jsonb where id=${f}`);return como('chefe',APROVA(f));},FICHA_OK);
t('ficha: ficha arquivada → ninguém',async()=>{const f=await fichaId(await negId('vend','Quente'),'arquivada');return como('chefe',APROVA(f));},'ninguém');
t('ficha: negócio sem vendedor, ou de quem não é vendedor (o chefe, o financeiro) → ninguém',async()=>{const a=await fichaId(await negId(null,'Quente')),b=await fichaId(await negId('chefe','Quente')),c=await fichaId(await negId('fin','Quente'));
  return como('chefe',[a,b,c].map(f=>APROVA(f)).join(';')+';'+[a,b,c].map(f=>RECUSA(f)).join(';'));},'ninguém');
t('ficha: se quem aprova for o próprio vendedor do negócio (não acontece: só o chefe aprova) → ninguém, não se avisa quem faz a ação',async()=>{const f=await fichaId(await negId('vend','Quente'));
  return caso('sql',async()=>{await db.exec(`select set_config('request.jwt.claims','{"sub":"${U.vend}","role":"authenticated"}',true)`);await db.exec(`update public.fichas_margem set aprovada_em=now() where id=${f}`);}).then(resumo);},'ninguém');
t('ficha: vendedor sem alertas ligados → ninguém',async()=>{const f=await fichaId(await negId('vend3','Quente'));return como('chefe',APROVA(f)+';'+RECUSA(f));},'ninguém');
t('ficha: o vendedor não consegue aprovar nem recusar → e ninguém é avisado',async()=>{const f=await fichaId(await negId('vend','Quente'));
  return [await como('vend',APROVA(f)),await como('vend',RECUSA(f))].join(' // ');},'ERRO: Sem permissão: só o chefe de vendas aprova fichas // ERRO: Sem permissão: só o chefe de vendas pode não aprovar fichas');
t('ficha: regra desligada → ninguém (nem a aprovação nem a recusa, nem como comentário)',async()=>{const f=await fichaId(await negId('vend','Quente'));return como('chefe',APROVA(f)+';'+RECUSA(f),{antes:desligar('ficha')});},'ninguém');
t('ficha: com a regra dos comentários desligada, a recusa avisa na mesma',async()=>{const f=await fichaId(await negId('vend','Quente'));return como('chefe',RECUSA(f),{antes:desligar('comentario')});},FICHA_NAO);
t('ficha: com a regra das fichas desligada, um comentário normal avisa na mesma',async()=>{const id=await negId('vend','Quente');return como('chefe',comNeg(id),{antes:desligar('ficha')});},COM1);
t('ficha: um comentário que só começa por «Ficha de margem» (sem «não aprovada: ») conta como comentário',async()=>{const id=await negId('vend','Quente');
  return como('chefe',comNeg(id,'Ficha de margem enviada, falta o desconto'));},COM1);
t('ficha: o motivo da recusa e o modelo não vão no aviso',async()=>{const f=await fichaId(await negId('vend','Quente'));const x=await caso('chefe',()=>db.exec(RECUSA(f,'Desconto acima do permitido para a Maria Silva')));
  return /Desconto|permitido|Maria|Silva|1300/.test(JSON.stringify(x[0].corpo));},false);
t('ficha: se o aviso falhar, a aprovação e a recusa gravam-se na mesma',async()=>{const f=await fichaId(await negId('vend','Quente'));
  const {r,c}=await DENTRO(async()=>{await db.exec(APROVA(f)+';'+RECUSA(f));const g=(await q('select recusada_em is not null r, aprovada_em is null a from public.fichas_margem where id=$1',[f])).rows[0];
    const h=(await q('select count(*) n from public.negocio_historico where texto like $1',['Ficha de margem%não aprovada%'])).rows[0].n;return `${g.r}/${g.a}/${h}`;},{antes:SEM_CONFIG,quem:'chefe'});
  return resumo(c)+' / '+r;},'ninguém / true/true/1');

// ---------- retoma avaliada ----------
const RET1='vend: Uma retoma tua já foi avaliada [retoma ×1]';
const regRetoma=v=>`insert into public.retomas_valores(modelo,valor_retoma,vendedor_id) values ('R 1250 GS',9000,${v?`'${U[v]}'`:'null'})`;
t('retoma: o chefe regista o valor de uma retoma pedida por um vendedor → o vendedor',()=>como('chefe',regRetoma('vend')),RET1);
t('retoma: registo sem vendedor, ou feito para o chefe ou para quem não é vendedor → ninguém',()=>como('chefe',regRetoma(null)+';'+regRetoma('chefe')+';'+regRetoma('fin')),'ninguém');
t('retoma: o vendedor sem alertas ligados → ninguém',()=>como('chefe',regRetoma('vend3')),'ninguém');
t('retoma: se quem regista for o próprio vendedor (não acontece: só o chefe vê o registo) → ninguém, não se avisa quem faz a ação',
  ()=>caso('sql',async()=>{await db.exec(`select set_config('request.jwt.claims','{"sub":"${U.vend}","role":"authenticated"}',true)`);await db.exec(regRetoma('vend'));}).then(resumo),'ninguém');
t('retoma: regra desligada → ninguém',()=>como('chefe',regRetoma('vend'),{antes:desligar('retoma')}),'ninguém');
t('retoma: o valor posto no negócio pelo chefe → «já tem valor»',async()=>{const id=await negId('vend','Carteira');return como('chefe',`update public.baviera_control set retoma_valor=5000 where id=${id}`);},'vend: Uma retoma tua já tem valor [retoma ×1]');
t('retoma: o valor muda → «mudou»',async()=>{const id=await negId('vend','Carteira',{retoma_valor:'5000'});return como('chefe',`update public.baviera_control set retoma_valor=5500 where id=${id}`);},'vend: O valor de uma retoma tua mudou [retoma ×1]');
t('retoma: gravar o mesmo valor → ninguém',async()=>{const id=await negId('vend','Carteira',{retoma_valor:'5000'});return como('chefe',`update public.baviera_control set retoma_valor=5000 where id=${id}`);},'ninguém');
t('retoma: tirar o valor (vazio ou zero) → ninguém',async()=>{const a=await negId('vend','Carteira',{retoma_valor:'5000'}),b=await negId('vend','Carteira',{retoma_valor:'5000'});
  return como('chefe',`update public.baviera_control set retoma_valor=null where id=${a};update public.baviera_control set retoma_valor=0 where id=${b}`);},'ninguém');
t('retoma: o vendedor põe o valor no seu próprio negócio → ninguém',async()=>{const id=await negId('vend','Carteira');return como('vend',`update public.baviera_control set retoma_valor=4000 where id=${id}`);},'ninguém');
t('retoma: negócio sem vendedor ou de quem não é vendedor (o chefe, o financeiro) → ninguém',async()=>{const a=await negId(null,'Carteira'),b=await negId('chefe','Carteira'),c=await negId('fin','Carteira');
  return como('chefe',`update public.baviera_control set retoma_valor=5000 where id in (${a},${b},${c})`);},'ninguém');
t('retoma: negócio criado já com o valor da retoma → só o aviso da lead nova',()=>como('chefe',neg('vend','Morno',{retoma_valor:'5000'})),LEAD1);
t('retoma: o vendedor sem alertas ligados → ninguém (valor no negócio)',async()=>{const id=await negId('vend3','Carteira');return como('chefe',`update public.baviera_control set retoma_valor=5000 where id=${id}`);},'ninguém');
t('retoma: regra desligada → ninguém (valor no negócio)',async()=>{const id=await negId('vend','Carteira');return como('chefe',`update public.baviera_control set retoma_valor=5000 where id=${id}`,{antes:desligar('retoma')});},'ninguém');
t('retoma: o aviso não leva o valor, a mota nem a matrícula',async()=>{const id=await negId('vend','Carteira');
  const a=await caso('chefe',()=>db.exec(`update public.baviera_control set retoma_valor=5123 where id=${id}`));
  const b=await caso('chefe',()=>db.exec(`insert into public.retomas_valores(modelo,matricula,valor_retoma,vendedor_id) values ('R 1250 GS','12-AB-34',9123,'${U.vend}')`));
  return [a.length,b.length,/5123|9123|1250|12-AB|Maria|Silva/.test(JSON.stringify([a.map(x=>x.corpo),b.map(x=>x.corpo)]))].join('/');},'1/1/false');
t('retoma: se o aviso falhar, o valor e o registo gravam-se na mesma',async()=>{const id=await negId('vend','Carteira');
  const {r,c}=await DENTRO(async()=>{await db.exec(`update public.baviera_control set retoma_valor=5000 where id=${id};${regRetoma('vend')}`);
    const v=(await q('select retoma_valor::int v from public.baviera_control where id=$1',[id])).rows[0].v;const n=(await q('select count(*) n from public.retomas_valores')).rows[0].n;return `${v}/${n}`;},{antes:SEM_CONFIG,quem:'chefe'});
  return resumo(c)+' / '+r;},'ninguém / 5000/1');

// ---------- «Observação do Chefe» ----------
const NOTA1='vend: Tens 1 nota nova do chefe num negócio teu [nota ×1]';
const nota=(id,txt)=>`update public.baviera_control set obs_gestor='${txt||'Pede os documentos ao cliente esta semana'}' where id=${id}`;
for(const s of ['Quente','Morno','Frio','Adiado','Carteira'])
  t(`nota do chefe: escreve num negócio em ${s} → o vendedor`,async()=>{const id=await negId('vend',s);return como('chefe',nota(id));},NOTA1);
for(const s of ['Retail','Perdido'])
  t(`nota do chefe: num negócio em ${s} → ninguém (já está fechado)`,async()=>{const id=await negId('vend',s);return como('chefe',nota(id));},'ninguém');
t('nota do chefe: alterar uma nota que já existia → avisa',async()=>{const id=await negId('vend','Carteira',{obs_gestor:"'Primeira nota'"});return como('chefe',nota(id));},NOTA1);
t('nota do chefe: gravar a mesma nota → ninguém',async()=>{const id=await negId('vend','Carteira',{obs_gestor:"'Primeira nota'"});return como('chefe',nota(id,'Primeira nota'));},'ninguém');
t('nota do chefe: apagar a nota (vazia) → ninguém',async()=>{const id=await negId('vend','Carteira',{obs_gestor:"'Primeira nota'"});
  return como('chefe',`update public.baviera_control set obs_gestor=null where id=${id};update public.baviera_control set obs_gestor='   ' where id=${id}`);},'ninguém');
t('nota do chefe: mudar outro campo do negócio → ninguém',async()=>{const id=await negId('vend','Carteira',{obs_gestor:"'Primeira nota'"});return como('chefe',`update public.baviera_control set obs='nota do vendedor' where id=${id}`);},'ninguém');
t('nota do chefe: venda a comerciante e automatrícula → ninguém',async()=>{const a=await negId('vend','Carteira',{venda_direta:'true'}),b=await negId('vend','Carteira',{automatricula:'true'});
  return como('chefe',nota(a)+';'+nota(b));},'ninguém');
t('nota do chefe: o vendedor não a consegue escrever (fica como estava) → ninguém',async()=>{const id=await negId('vend','Carteira',{obs_gestor:"'Primeira nota'"});
  const r=await como('vend',nota(id,'Nota do vendedor'));const o=(await q('select obs_gestor o from public.baviera_control where id=$1',[id])).rows[0].o;return r+' / '+o;},'ninguém / Primeira nota');
t('nota do chefe: negócio sem vendedor ou de quem não é vendedor (o chefe, o financeiro) → ninguém',async()=>{const a=await negId(null,'Carteira'),b=await negId('chefe','Carteira'),c=await negId('fin','Carteira');
  return como('chefe',nota(a)+';'+nota(b)+';'+nota(c));},'ninguém');
t('nota do chefe: vendedor sem alertas ligados → ninguém',async()=>{const id=await negId('vend3','Carteira');return como('chefe',nota(id));},'ninguém');
t('nota do chefe: regra dos comentários desligada → ninguém',async()=>{const id=await negId('vend','Carteira');return como('chefe',nota(id),{antes:desligar('comentario')});},'ninguém');
t('nota do chefe: o aviso não leva o texto da nota',async()=>{const id=await negId('vend','Carteira');const x=await caso('chefe',()=>db.exec(nota(id,'Segredo da margem da Maria Silva')));
  return /Segredo|margem|Maria|Silva/.test(JSON.stringify(x[0].corpo));},false);
t('nota do chefe: se o aviso falhar, a nota grava-se na mesma',async()=>{const id=await negId('vend','Carteira');
  const {r,c}=await DENTRO(async()=>{await db.exec(nota(id));return (await q('select obs_gestor o from public.baviera_control where id=$1',[id])).rows[0].o;},{antes:SEM_CONFIG,quem:'chefe'});
  return resumo(c)+' / '+r;},'ninguém / Pede os documentos ao cliente esta semana');

// ---------- resumo do dia ----------
// «Hoje» nos ensaios: terça-feira 22/12/2026 (no inverno a hora de Lisboa é a UTC). O resumo corre como o pg_cron o corre: sem utilizador.
const AG='2026-12-22T09:05:00Z';
const dia=n=>{const x=new Date('2026-12-22T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const fun=(v,status,alerta,extra)=>negId(v,status,{alert_date:alerta===null?'null':`'${dia(alerta)}'`,status_updated_at:"'2026-12-21T10:00:00Z'",...extra});
const so_=l=>l?`{${l.map(k=>U[k]).join(',')}}`:null;
const RES=(agora,{forcar=false,so=null,antes}={})=>caso('sql',()=>db.query('select public.push_resumo_diario($1::timestamptz,$2::boolean,$3::uuid[])',[agora,forcar,so_(so)]),{antes}).then(resumo);
// várias corridas seguidas na mesma base (para ver o «uma vez por dia»): devolve o que cada corrida devolveu e o que saiu no total
const SEQ=async(agoras,{antes,entre}={})=>{const ns=[];const c=await caso('sql',async()=>{for(const a of agoras){ns.push((await db.query('select public.push_resumo_diario($1::timestamptz) n',[a])).rows[0].n);if(entre)await entre(a);}},{antes});return ns.join('/')+' · '+resumo(c);};
// corre fn dentro do mesmo ponto de salvaguarda (as marcas e os dados que a função deixa só se veem aqui dentro) e devolve o que fn devolveu e os pedidos feitos
const DENTRO=async(fn,{antes,quem='sql'}={})=>{let r;const c=await caso(quem,async()=>{r=await fn();},{antes});return {r,c};};
const R1=txt=>`vend: Hoje: ${txt}. [resumo ×1]`;
const C1='1 cliente para contactar';
const entData=(id,l,n)=>`insert into public.entregas(negocio_id,docs,data_entrega) values (${id},${docs(l)},${n===null?'null':`'${dia(n)}'`})`;
const carteira=async(n,l,extra)=>{const id=await negId('vend','Carteira',{fin:"'PP'",...extra});await db.exec(entData(id,l||BASE.slice(0,2),n));return id;};

t('resumo: contacto marcado para hoje → «1 cliente para contactar»',async()=>{await fun('vend','Morno',0);return RES(AG);},R1(C1));
t('resumo: contacto marcado para amanhã → ninguém',async()=>{await fun('vend','Morno',1);return RES(AG);},'ninguém');
t('resumo: contacto atrasado também conta (é o que o ecrã «Hoje» do vendedor mostra)',async()=>{await fun('vend','Frio',-5);return RES(AG);},R1(C1));
t('resumo: sem data de contacto só conta aos 10 dias parado (como no ecrã Hoje): 10 sim, 9 não',async()=>{
  await fun('vend','Morno',null,{status_updated_at:"'2026-12-12T09:00:00Z'"});await fun('vend','Morno',null,{status_updated_at:"'2026-12-12T10:00:00Z'"});return RES(AG);},R1(C1));
t('resumo: Adiado com «voltar a contactar em» de hoje ou já passado conta; futuro ou sem data não',async()=>{
  await negId('vend','Adiado',{recontactar_em:`'${dia(0)}'`});await negId('vend','Adiado',{recontactar_em:`'${dia(-3)}'`});
  await negId('vend','Adiado',{recontactar_em:`'${dia(5)}'`});await negId('vend','Adiado');return RES(AG);},R1('2 clientes para contactar'));
t('resumo: Carteira, Retail, Perdido, venda a comerciante e automatrícula não são contactos',async()=>{
  for(const s of ['Carteira','Retail','Perdido'])await fun('vend',s,0);await fun('vend','Morno',0,{venda_direta:'true'});await fun('vend','Morno',0,{automatricula:'true'});return RES(AG);},'ninguém');
t('resumo: quente parado = contacto passado há mais de 7 dias (8 sim, 7 não)',async()=>{await fun('vend','Quente',-8);await fun('vend','Quente',-7);return RES(AG);},
  R1('2 clientes para contactar (1 quente parado há mais de 7 dias)'));
t('resumo: quente parado: o plural',async()=>{await fun('vend','Quente',-8);await fun('vend','Quente',-20);return RES(AG);},R1('2 clientes para contactar (2 quentes parados há mais de 7 dias)'));
t('resumo: um morno atrasado há muito tempo não é «quente parado»',async()=>{await fun('vend','Morno',-30);await fun('vend','Frio',-30);return RES(AG);},R1('2 clientes para contactar'));
t('resumo: quente sem data: parado aos 10 dias sem mexer, não aos 9',async()=>{
  await fun('vend','Quente',null,{status_updated_at:"'2026-12-12T09:00:00Z'"});await fun('vend','Quente',null,{status_updated_at:"'2026-12-13T09:00:00Z'"});return RES(AG);},
  R1('1 cliente para contactar (1 quente parado há mais de 7 dias)'));
t('resumo: o limite do quente parado muda na configuração (e a frase di-lo)',async()=>{await fun('vend','Quente',-4);
  return [await RES(AG),await RES(AG,{antes:cfg('resumo_dias_quente',3)}),await RES(AG,{antes:cfg('resumo_dias_quente',1)})].join(' // ');},
  `${R1(C1)} // ${R1('1 cliente para contactar (1 quente parado há mais de 3 dias)')} // ${R1('1 cliente para contactar (1 quente parado há mais de 1 dia)')}`);
t('resumo: Carteira com a entrega daqui a 3 dias e documentos por completar → «1 entrega com documentos em falta»',async()=>{await carteira(3);return RES(AG);},R1('1 entrega com documentos em falta'));
t('resumo: entrega com os documentos todos → ninguém',async()=>{await carteira(3,BASE);return RES(AG);},'ninguém');
t('resumo: entregas: hoje e daqui a 7 dias contam; daqui a 8 e ontem não',async()=>{for(const n of [0,7,8,-1])await carteira(n);return RES(AG);},R1('2 entregas com documentos em falta'));
t('resumo: Carteira sem data de entrega, ou sem linha em Entregas → ninguém (não há prazo para avisar)',async()=>{const a=await carteira(null);await negId('vend','Carteira');return RES(AG);},'ninguém');
t('resumo: entregas: a lista de documentos é a da checklist (com financiamento falta o da financeira)',async()=>{
  await carteira(2,BASE,{fin:"'Fint'"});await carteira(2,BASE,{fin:"'PP'"});return RES(AG);},R1('1 entrega com documentos em falta'));
t('resumo: entregas: só Carteira, e não a venda a comerciante nem a automatrícula',async()=>{
  const a=await negId('vend','Retail');await db.exec(entData(a,BASE.slice(0,2),2));await carteira(2,undefined,{venda_direta:'true'});await carteira(2,undefined,{automatricula:'true'});return RES(AG);},'ninguém');
t('resumo: resumo_dias_entrega na configuração (3 dias: a entrega daqui a 4 já não conta)',async()=>{await carteira(3);await carteira(4);
  return [await RES(AG,{antes:cfg('resumo_dias_entrega',3)}),await RES(AG)].join(' // ');},`${R1('1 entrega com documentos em falta')} // ${R1('2 entregas com documentos em falta')}`);
t('resumo: contactos e entregas na mesma mensagem, só uma',async()=>{await fun('vend','Quente',-9);await fun('vend','Morno',0);await carteira(5);return RES(AG);},
  R1('2 clientes para contactar (1 quente parado há mais de 7 dias) e 1 entrega com documentos em falta'));
t('resumo: cada vendedor só recebe os seus números',async()=>{await fun('vend','Morno',0);await fun('vend2','Morno',0);await fun('vend2','Frio',-2);return RES(AG);},
  'vend2: Hoje: 2 clientes para contactar. [resumo ×1] | vend: Hoje: 1 cliente para contactar. [resumo ×1]');
t('resumo: só vendedores (o chefe, o financeiro e a secretaria não recebem, mesmo com negócios no funil)',async()=>{
  await fun('chefe','Quente',-10);await fun('fin','Morno',0);await fun('sec','Morno',0);return RES(AG);},'ninguém');
t('resumo: vendedor sem alertas ligados → a função nem é chamada',async()=>{await fun('vend3','Morno',0);return RES(AG);},'ninguém');
t('resumo: nada pendente → ninguém (não há resumo vazio)',()=>RES(AG),'ninguém');

// quando sai: hora de Lisboa (inverno e verão), dias da semana, uma vez por dia
t('resumo: a hora é a de Lisboa: 8h59 não, 9h00 sim, 11h59 sim, 12h00 não',async()=>{await fun('vend','Morno',0);
  return [await RES('2026-12-22T08:59:00Z'),await RES('2026-12-22T09:00:00Z'),await RES('2026-12-22T11:59:30Z'),await RES('2026-12-22T12:00:00Z')].join(' // ');},
  `ninguém // ${R1(C1)} // ${R1(C1)} // ninguém`);
t('resumo: no verão (Lisboa = UTC+1) as 9h são as 8h UTC: 7h05 UTC não, 8h05 UTC sim, 10h59 UTC sim, 11h05 UTC não',async()=>{
  await negId('vend','Morno',{alert_date:"'2026-07-14'",status_updated_at:"'2026-07-10T10:00:00Z'"});
  return [await RES('2026-07-14T07:05:00Z'),await RES('2026-07-14T08:05:00Z'),await RES('2026-07-14T10:59:00Z'),await RES('2026-07-14T11:05:00Z')].join(' // ');},
  `ninguém // ${R1(C1)} // ${R1(C1)} // ninguém`);
t('resumo: mudar a hora na configuração (10h → sai das 10h às 12h59)',async()=>{await fun('vend','Morno',0);
  return [await RES(AG,{antes:cfg('resumo_hora',10)}),await RES('2026-12-22T10:05:00Z',{antes:cfg('resumo_hora',10)}),await RES('2026-12-22T12:59:00Z',{antes:cfg('resumo_hora',10)}),await RES('2026-12-22T13:00:00Z',{antes:cfg('resumo_hora',10)})].join(' // ');},
  `ninguém // ${R1(C1)} // ${R1(C1)} // ninguém`);
t('resumo: dias da semana: sábado sim (a equipa trabalha por escala), domingo não, segunda sim',async()=>{
  await negId('vend','Morno',{alert_date:"'2026-12-20'",status_updated_at:"'2026-12-19T10:00:00Z'"});
  return [await RES('2026-12-26T09:05:00Z'),await RES('2026-12-27T09:05:00Z'),await RES('2026-12-28T09:05:00Z')].join(' // ');},`${R1(C1)} // ninguém // ${R1(C1)}`);
t('resumo: dias da semana na configuração (só segunda a sexta; com espaços também lê)',async()=>{
  await negId('vend','Morno',{alert_date:"'2026-12-20'",status_updated_at:"'2026-12-19T10:00:00Z'"});
  return [await RES('2026-12-26T09:05:00Z',{antes:cfg('resumo_dias_semana','1,2,3,4,5')}),await RES('2026-12-22T09:05:00Z',{antes:cfg('resumo_dias_semana','1, 2 ,3,4,5')})].join(' // ');},`ninguém // ${R1(C1)}`);
t('resumo: uma vez por dia (09h05 sai, 10h05 não repete) e no dia seguinte volta a sair',async()=>{await fun('vend','Morno',-1);
  return SEQ(['2026-12-22T09:05:00Z','2026-12-22T10:05:00Z','2026-12-23T09:05:00Z']);},`1/0/1 · ${R1(C1)} | ${R1(C1)}`);
t('resumo: uma corrida sem nada para dizer também fecha o dia (quem aparecer depois fica para amanhã)',async()=>{
  return SEQ(['2026-12-22T09:05:00Z','2026-12-22T10:05:00Z','2026-12-23T09:05:00Z'],{entre:async a=>{if(a==='2026-12-22T09:05:00Z'){await negId('vend','Morno',{alert_date:"'2026-12-20'",status_updated_at:"'2026-12-19T10:00:00Z'"});await db.exec('delete from net._chamadas');}}});},
  `0/0/1 · ${R1(C1)}`);
t('resumo: o marcador do dia fica registado (um por dia, com quantos avisos saíram)',async()=>{await fun('vend','Morno',0);await fun('vend2','Morno',0);
  const {r}=await DENTRO(async()=>{for(const a of ['2026-12-22T09:05:00Z','2026-12-22T10:05:00Z'])await db.query('select public.push_resumo_diario($1::timestamptz)',[a]);
    return JSON.stringify((await q('select dia::text d, enviados e from public.push_resumos order by dia')).rows);});return r;},JSON.stringify([{d:'2026-12-22',e:2}]));
t('resumo: escala: Folga, Férias e Ausente nesse dia → não recebe; Stand, Apoio, Livre, Formação ou sem linha → recebe',async()=>{await fun('vend','Morno',0);
  const com=async(estado)=>RES(AG,{antes:()=>db.exec(`insert into public.escala(dia,vendedor_id,estado) values ('2026-12-22','${U.vend}','${estado}')`)});
  const r=[];for(const e of ['Folga','Férias','Ausente','Stand','Apoio','Livre','Formação'])r.push(e+':'+(await com(e)===R1(C1)?'recebe':'não'));return r.join(' ');},
  'Folga:não Férias:não Ausente:não Stand:recebe Apoio:recebe Livre:recebe Formação:recebe');
t('resumo: escala: a folga de outro dia não conta',async()=>{await fun('vend','Morno',0);return RES(AG,{antes:()=>db.exec(`insert into public.escala(dia,vendedor_id,estado) values ('2026-12-23','${U.vend}','Folga')`)});},R1(C1));
t('resumo: escala: a folga de um vendedor não tira o resumo ao outro',async()=>{await fun('vend','Morno',0);await fun('vend2','Morno',0);
  return RES(AG,{antes:()=>db.exec(`insert into public.escala(dia,vendedor_id,estado) values ('2026-12-22','${U.vend}','Folga')`)});},'vend2: Hoje: 1 cliente para contactar. [resumo ×1]');
t('resumo: regra desligada → ninguém',async()=>{await fun('vend','Morno',0);return RES(AG,{antes:desligar('resumo')});},'ninguém');

// à mão: forçado ignora hora, dia e «já saiu», sem marcar o dia; «só para» manda a quem se pedir, em qualquer perfil
const ANTIGO={alert_date:"'2020-01-01'",status_updated_at:"'2020-01-01T10:00:00Z'"};   // contacto muito atrasado: conta em qualquer dia (para as corridas com now())
t('resumo à mão (forçado): ignora a hora e o dia da semana (domingo às 3h) e não marca o dia',async()=>{await fun('vend','Morno',0);
  const {r,c}=await DENTRO(async()=>{for(let i=0;i<2;i++)await db.query('select public.push_resumo_diario($1::timestamptz,true)',['2026-12-27T03:00:00Z']);return (await q('select count(*) n from public.push_resumos')).rows[0].n;});
  return resumo(c)+' // '+r;},`${R1(C1)} | ${R1(C1)} // 0`);
t('resumo à mão (forçado) com now(): duas vezes seguidas dão dois avisos (não há «já saiu hoje»)',async()=>{await negId('vend','Morno',ANTIGO);
  return caso('sql',async()=>{await db.exec('select public.push_resumo_diario(now(),true)');await db.exec('select public.push_resumo_diario(now(),true)');}).then(c=>c.length);},2);
t('resumo à mão (forçado): respeita a escala e a regra',async()=>{await fun('vend','Morno',0);
  const a=await RES(AG,{forcar:true,antes:()=>db.exec(`insert into public.escala(dia,vendedor_id,estado) values ('2026-12-22','${U.vend}','Folga')`)});const b=await RES(AG,{forcar:true,antes:desligar('resumo')});return a+' // '+b;},'ninguém // ninguém');
t('resumo só para uma pessoa (o chefe, para ver como fica): só ele, com os negócios dele',async()=>{await fun('chefe','Quente',-10);await fun('vend','Morno',0);return RES(AG,{so:['chefe']});},
  'chefe: Hoje: 1 cliente para contactar (1 quente parado há mais de 7 dias). [resumo ×1]');
t('resumo só para uma pessoa: não ignora quem está sem alertas ligados',async()=>{await fun('vend3','Morno',0);return RES(AG,{so:['vend3']});},'ninguém');
t('resumo só para uma pessoa: ignora a hora e o dia e não marca o dia',async()=>{await fun('vend','Morno',0);
  const {r,c}=await DENTRO(async()=>{await db.query('select public.push_resumo_diario($1::timestamptz,false,$2::uuid[])',['2026-12-27T03:00:00Z',so_(['vend'])]);return (await q('select count(*) n from public.push_resumos')).rows[0].n;});
  return resumo(c)+' // '+r;},`${R1(C1)} // 0`);
t('resumo: o aviso não leva nomes, modelos nem contactos de clientes',async()=>{await fun('vend','Quente',-9,{contacto:"'912345678'",model:"'R 1300 GS'"});await carteira(2);
  const c=await caso('sql',()=>db.query('select public.push_resumo_diario($1::timestamptz)',[AG]));const s=JSON.stringify(c.map(x=>x.corpo));
  return [c.length,c[0].corpo.t,/Maria|Silva|Cliente|912|1300/.test(s),Object.keys(c[0].corpo).sort().join(','),c[0].corpo.tag].join('/');},'1/Bimby Motorrad · Resumo do dia/false/b,bp,n,t,tag,user_ids/resumo');
t('resumo: o número que a função devolve é o dos avisos enviados',async()=>{await fun('vend','Morno',0);await fun('vend2','Morno',0);await fun('vend3','Morno',0);
  return (await q("select public.push_resumo_diario($1::timestamptz) n",[AG])).rows[0].n;},2);
t('resumo: configuração escrita sem jeito → usa os valores de origem e não falha',async()=>{await fun('vend','Quente',-8);await carteira(3);
  await db.exec("update public.push_config set valor='abc' where chave in ('resumo_hora','resumo_dias_entrega','resumo_dias_quente')");await db.exec("update public.push_config set valor='' where chave='resumo_dias_semana'");
  return RES(AG);},R1('1 cliente para contactar (1 quente parado há mais de 7 dias) e 1 entrega com documentos em falta'));
t('resumo: configuração a faltar (apagada) → usa os valores de origem',async()=>{await fun('vend','Morno',0);
  return RES(AG,{antes:()=>db.exec("delete from public.push_config where chave in ('resumo_hora','resumo_dias_semana','resumo_dias_entrega','resumo_dias_quente')")});},R1(C1));
t('resumo: com o pg_net em baixo não rebenta, devolve 0 e o dia fica marcado (o aviso perdido não se repete)',async()=>{await fun('vend','Morno',0);
  const {r}=await DENTRO(async()=>{const n=(await q('select public.push_resumo_diario($1::timestamptz) n',[AG])).rows[0].n;const m=(await q('select count(*) n from public.push_resumos')).rows[0].n;return `${n}/${m}`;},{antes:REDE_EM_BAIXO});
  return r;},'0/1');
t('resumo: agendado de hora a hora no pg_cron, uma só vez (a migração corre duas vezes sem duplicar)',async()=>{
  const r=(await q("select count(*)::int n, min(schedule) s, min(command) c from cron.job where jobname='push_resumo_diario'")).rows[0];return `${r.n}/${r.s}/${r.c}`;},'1/0 * * * */select public.push_resumo_diario()');
t('resumo: a marcação do dia é só uma linha por dia (não se grava duas vezes)',async()=>{await q("insert into public.push_resumos(dia,enviados) values ('2026-12-22',3)");
  return q("insert into public.push_resumos(dia,enviados) values ('2026-12-22',9) on conflict (dia) do nothing returning dia").then(r=>r.rows.length);},0);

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
