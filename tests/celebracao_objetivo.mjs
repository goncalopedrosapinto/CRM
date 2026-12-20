// Festejo do objetivo da equipa: a conta do servidor (celebracao_objetivo_em / celebracao_objetivo / celebracao_visto).
// Na base de ensaio (esquema real + todas as migrações; as ainda pendentes a base corre duas vezes). Cada caso corre dentro de um ponto de salvaguarda anulado.
// Prova: só conta Retail de motas novas e demos (MN + MD) do mês pela data de matrícula; só chefe e vendedores recebem; cada pessoa vê cada mês
// uma só vez (o registo é por pessoa); nos 7 primeiros dias do mês também vem o mês anterior; nunca saem números; nenhum perfil toca na tabela.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {baseDeEnsaio} from './base.mjs';

const {db}=await baseDeEnsaio();
const U={chefe:'00000000-0000-0000-0000-0000000000a1',vend:'00000000-0000-0000-0000-0000000000b1',vend2:'00000000-0000-0000-0000-0000000000b2',
  sec:'00000000-0000-0000-0000-0000000000c1',ass:'00000000-0000-0000-0000-0000000000d1',fin:'00000000-0000-0000-0000-0000000000e1',
  evt:'00000000-0000-0000-0000-000000000902',pend:'00000000-0000-0000-0000-000000000901'};
const perfis=[['chefe','admin'],['vend','vendedor'],['vend2','vendedor'],['sec','secretario'],['ass','assessor'],['fin','financeiro'],['evt','eventos'],['pend','pendente']];
for(const [k,role] of perfis){
  await db.query("insert into auth.users(id,email) values($1,$2)",[U[k],k+'@teste.pt']);
  await db.query("update public.profiles set role=$2, linha='motorrad', nome=$3 where id=$1",[U[k],role,k]);
}
await db.exec("select set_config('request.jwt.claims','{}',false)");
await db.exec('begin');   // tudo o que se segue corre dentro de pontos de salvaguarda anulados
const q=(s,p)=>db.query(s,p);
let _sp=0;
// corre fn num ponto de salvaguarda anulado; `quem` = perfil (com sessão), 'anon' ou 'sql' (servidor)
async function caso(quem,fn){
  const sp='c'+(++_sp);await db.exec('savepoint '+sp);
  try{
    if(quem==='anon')await db.exec(`select set_config('request.jwt.claims','{"role":"anon"}',true); set local role anon;`);
    else if(quem!=='sql')await db.exec(`select set_config('request.jwt.claims','{"sub":"${U[quem]}","role":"authenticated"}',true); set local role authenticated;`);
    return await fn();
  }catch(e){return /permission denied|row-level security|42501/i.test(e.message)?'recusado':'ERRO: '+e.message.slice(0,110);}
  finally{await db.exec('reset role').catch(()=>{});await db.exec('rollback to savepoint '+sp);await db.exec('release savepoint '+sp);}
}
const obj=async(mes,n,tipo)=>q("insert into public.objetivos_equipa(mes,tipo,objetivo) values($1,$2,$3)",[mes,tipo||'novas',n]);
const retail=async(v,tipo,col,n,status)=>{for(let i=0;i<(n||1);i++)await q("insert into public.baviera_control(vendedor_id,status,type,id_cliente,col_298) values($1,$2,$3,'Cliente',$4)",[U[v],status||'Retail',tipo,col]);};
const meses=r=>JSON.stringify((r||[]).map(x=>x.mes));
// o que a pessoa recebe no dia `hoje` (a função de ensaio recebe o dia: não há que esperar pelo calendário)
const recebe=(quem,hoje)=>caso('sql',async()=>{const r=await q("select public.celebracao_objetivo_em($1,$2::date) r",[U[quem],hoje]);return meses(r.rows[0].r);});
const visto=(quem,chaves)=>q("select set_config('request.jwt.claims',$1,true)",[`{"sub":"${U[quem]}","role":"authenticated"}`]).then(async()=>{await db.exec('set local role authenticated');try{await q("select public.celebracao_visto($1)",[chaves]);}finally{await db.exec('reset role');}});

const T=[];const t=(d,f,e)=>T.push([d,f,e]);
const DEZ='2026-12-15',DEZ1='2026-12-01';

// a migração pode correr outra vez (sem o begin/commit, que fechariam o ponto de salvaguarda do caso), esteja ou não já registada em sql/APLICADAS.txt
t('a migração corre duas vezes seguidas sem erro (idempotente) e deixa a tabela com RLS e as três funções',()=>caso('sql',async()=>{
  const sql=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'..','sql/migracoes/2026-12-20_celebracao_objetivo.sql'),'utf8').replace(/^\s*(begin|commit);\s*$/gim,'');
  await db.exec(sql);await db.exec(sql);
  return (await db.query(`select (select count(*) from pg_class where relname='celebracoes_vistas' and relnamespace='public'::regnamespace)||'/'||(select count(*) from pg_proc where pronamespace='public'::regnamespace and proname in ('celebracao_objetivo','celebracao_objetivo_em','celebracao_visto'))||'/'||(select relrowsecurity from pg_class where relname='celebracoes_vistas' and relnamespace='public'::regnamespace) as r`)).rows[0].r;}),'1/3/true');

// ---------- a conta ----------
t('sem objetivo lançado para o mês: nada',()=>caso('sql',async()=>{await retail('vend','MN','2026-12-10',5);return recebe('chefe',DEZ);}),'[]');
t('objetivo 3 e só 2 feitas: nada',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',2);return recebe('chefe',DEZ);}),'[]');
t('objetivo 3 e 3 feitas (MN): o chefe recebe dezembro',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',3);return recebe('chefe',DEZ);}),'["2026-12"]');
t('…o vendedor que não registou nenhuma também recebe',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',3);return recebe('vend2',DEZ);}),'["2026-12"]');
t('MD conta como nova (MN + MD)',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',1);await retail('vend2','MD','2026-12-11',2);return recebe('vend',DEZ);}),'["2026-12"]');
t('usadas (MU) não contam',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',2);await retail('vend','MU','2026-12-10',4);return recebe('vend',DEZ);}),'[]');
t('Carteira não conta (só Retail)',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',2);await retail('vend','MN','2026-12-10',4,'Carteira');return recebe('vend',DEZ);}),'[]');
t('Retail de outro mês (pela data de matrícula) não conta',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',2);await retail('vend','MN','2026-11-30',3);await retail('vend','MN','2027-01-01',3);return recebe('vend',DEZ);}),'[]');
t('Retail sem data de matrícula não conta',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',2);await q("insert into public.baviera_control(vendedor_id,status,type,id_cliente) values($1,'Retail','MN','Sem data')",[U.vend]);return recebe('vend',DEZ);}),'[]');
t('o objetivo «bmw» não é o das novas',()=>caso('sql',async()=>{await obj('2026-12-01',1,'bmw');await retail('vend','MN','2026-12-10',3);return recebe('vend',DEZ);}),'[]');
t('objetivo a zero não festeja',()=>caso('sql',async()=>{await obj('2026-12-01',0);await retail('vend','MN','2026-12-10',2);return recebe('vend',DEZ);}),'[]');
t('vendas a comerciante e automatrículas contam (é a conta da empresa, como o «Ritmo do mês»)',()=>caso('sql',async()=>{await obj('2026-12-01',3);await retail('vend','MN','2026-12-10',2);
  await q("insert into public.baviera_control(vendedor_id,status,type,id_cliente,col_298,venda_direta) values($1,'Retail','MN','Comércio','2026-12-12',true)",[U.vend]);return recebe('vend',DEZ);}),'["2026-12"]');

// ---------- quem recebe ----------
const todos=()=>caso('sql',async()=>{await obj('2026-12-01',2);await retail('vend','MN','2026-12-10',2);const o={};for(const k of Object.keys(U))o[k]=await recebe(k,DEZ);return JSON.stringify(o);});
t('só o chefe e os vendedores recebem; secretaria, assessor, financeiro, eventos e conta por aprovar não',todos,
  JSON.stringify({chefe:'["2026-12"]',vend:'["2026-12"]',vend2:'["2026-12"]',sec:'[]',ass:'[]',fin:'[]',evt:'[]',pend:'[]'}));
t('sem pessoa (anónimo): nada',()=>caso('sql',async()=>{await obj('2026-12-01',2);await retail('vend','MN','2026-12-10',2);return JSON.stringify((await q("select public.celebracao_objetivo_em(null,$1::date) r",[DEZ])).rows[0].r);}),'[]');

// ---------- cada pessoa vê cada mês uma só vez ----------
t('depois de a vendedora ver, já não recebe; o chefe e a colega continuam a receber (o registo é por pessoa)',()=>caso('sql',async()=>{
  await obj('2026-12-01',2);await retail('vend','MN','2026-12-10',2);
  await visto('vend',['objetivo:2026-12']);
  return [await recebe('vend',DEZ),await recebe('vend2',DEZ),await recebe('chefe',DEZ)].join(' ');}),'[] ["2026-12"] ["2026-12"]');
t('marcar duas vezes é inofensivo',()=>caso('sql',async()=>{await visto('vend',['objetivo:2026-12']);await visto('vend',['objetivo:2026-12','objetivo:2026-12']);return String((await q("select count(*) n from public.celebracoes_vistas where user_id=$1",[U.vend])).rows[0].n);}),'1');
t('chaves inválidas são ignoradas e só as primeiras 4 válidas ficam',()=>caso('sql',async()=>{
  await visto('vend',['x','objetivo:2026-1','objetivo:abcd-12','; drop table x','objetivo:2026-01','objetivo:2026-02','objetivo:2026-03','objetivo:2026-04','objetivo:2026-05']);
  return (await q("select count(*) n from public.celebracoes_vistas where user_id=$1",[U.vend])).rows[0].n+' de 4';}),'4 de 4');
t('as chaves ficam em nome de quem as marca (não se marca por outra pessoa)',()=>caso('sql',async()=>{await visto('vend',['objetivo:2026-12']);
  return (await q("select string_agg(user_id::text,',') u from public.celebracoes_vistas")).rows[0].u===U.vend?'só a própria':'outra pessoa';}),'só a própria');

// ---------- o mês anterior, nos 7 primeiros dias ----------
const JAN=['2027-01-05','2027-01-07','2027-01-08'];
const dezFeito=async()=>{await obj('2026-12-01',2);await retail('vend','MN','2026-12-10',2);};
t('no dia 5 de janeiro quem ainda não viu dezembro recebe-o',()=>caso('sql',async()=>{await dezFeito();return recebe('vend',JAN[0]);}),'["2026-12"]');
t('no dia 7 ainda',()=>caso('sql',async()=>{await dezFeito();return recebe('vend',JAN[1]);}),'["2026-12"]');
t('no dia 8 já não',()=>caso('sql',async()=>{await dezFeito();return recebe('vend',JAN[2]);}),'[]');
t('quem já viu dezembro não o volta a ver em janeiro',()=>caso('sql',async()=>{await dezFeito();await visto('vend',['objetivo:2026-12']);return recebe('vend',JAN[0]);}),'[]');
t('janeiro e dezembro por ver: vêm os dois, o mais recente primeiro',()=>caso('sql',async()=>{await dezFeito();await obj('2027-01-01',1);await retail('vend2','MD','2027-01-04',1);return recebe('vend',JAN[0]);}),'["2027-01","2026-12"]');
t('a 31 de dezembro só conta dezembro',()=>caso('sql',async()=>{await dezFeito();await obj('2026-11-01',1);await retail('vend','MN','2026-11-10',1);return recebe('vend','2026-12-31');}),'["2026-12"]');
t('a 1 de dezembro vem novembro (o mês anterior, sem ter visto) e dezembro ainda não',()=>caso('sql',async()=>{await obj('2026-11-01',1);await retail('vend','MN','2026-11-10',1);await obj('2026-12-01',2);return recebe('vend',DEZ1);}),'["2026-11"]');

// ---------- o que o browser chama ----------
const hoje=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Lisbon'}));const ymHoje=`${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;
t('celebracao_objetivo() usa a sessão e o dia de Lisboa: a vendedora recebe o mês de hoje, só o mês, sem números',()=>caso('sql',async()=>{
  await obj(ymHoje+'-01',2);await retail('vend','MN',ymHoje+'-02',2);
  const r=await caso('vend2',async()=>(await q("select public.celebracao_objetivo() r")).rows[0].r);
  return JSON.stringify((r||[]).map(x=>({campos:Object.keys(x).sort().join(),chave:x.chave,mes:x.mes})));}),JSON.stringify([{campos:'chave,mes',chave:'objetivo:'+ymHoje,mes:ymHoje}]));
t('…e quem não tem sessão não pode chamá-la',()=>caso('anon',async()=>JSON.stringify((await q("select public.celebracao_objetivo() r")).rows[0].r)),'recusado');
t('a função com o dia à escolha não está ao alcance de ninguém com sessão (só do servidor)',()=>caso('vend',async()=>(await q("select public.celebracao_objetivo_em($1,'2026-12-15'::date) r",[U.vend])).rows[0].r),'recusado');
t('marcar como visto sem sessão não é possível',()=>caso('anon',async()=>{await q("select public.celebracao_visto(array['objetivo:2026-12'])");return 'passou';}),'recusado');
t('com sessão consegue marcar (a própria linha)',()=>caso('vend',async()=>{await q("select public.celebracao_visto(array['objetivo:2026-12'])");return 'ok';}),'ok');

// ---------- a tabela não se toca ----------
for(const quem of ['vend','chefe','sec','anon']){
  t(`a tabela celebracoes_vistas não se lê (${quem})`,()=>caso(quem,async()=>(await q("select count(*) n from public.celebracoes_vistas")).rows[0].n),'recusado');
  t(`…nem se escreve (${quem})`,()=>caso(quem,async()=>{await q("insert into public.celebracoes_vistas(user_id,chave) values ($1,'objetivo:2026-12')",[U.vend]);return 'passou';}),'recusado');
}
t('a tabela tem as linhas protegidas (RLS ligada)',()=>caso('sql',async()=>String((await q("select relrowsecurity r from pg_class where oid='public.celebracoes_vistas'::regclass")).rows[0].r)),'true');
t('apagar a pessoa leva os seus registos (sem lixo)',()=>caso('sql',async()=>{await visto('pend',['objetivo:2026-12']).catch(()=>{});
  await q("insert into public.celebracoes_vistas(user_id,chave) values ($1,'objetivo:2026-11') on conflict do nothing",[U.sec]);
  await q("delete from auth.users where id=$1",[U.sec]);return String((await q("select count(*) n from public.celebracoes_vistas where user_id=$1",[U.sec])).rows[0].n);}),'0');

let falhas=0;
for(const [d,f,e] of T){let r;try{r=await f();}catch(err){r='ERRO: '+String(err.message||err).slice(0,110);}
  const ok=String(r)===String(e);if(!ok)falhas++;console.log((ok?'✓ ':'✗ ')+d+(ok?'':`\n    esperado: ${e}\n    obtido:   ${r}`));}
console.log(falhas?`\n${falhas} de ${T.length} falharam`:`\nCelebração do objetivo correta: ${T.length} casos`);
process.exit(falhas?1:0);
