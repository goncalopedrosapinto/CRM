// Reunião individual do chefe com cada vendedor, sem dia fixo. Dados fictícios, relógio parado numa quarta às 15:30.
// 1) Separador «Individual»: quantos vendedores estão há mais de 8 dias sem individual e quem abre por omissão.
// 2) Desde a última: o que o vendedor mexeu, comparado com o registo anterior.
// 3) Indicações por cumprir: fora de prazo, feitas desde a última, nova data.
// 4) Carteira do mês: o que a Bimby já sabe (etiquetas) e o que se escreve na reunião (data de entrega, pagamento, nota).
// 5) Funil: vencidos por ordem, nova data e Perdido ali mesmo. 6) Pior negócio e três perguntas.
// 7) Dar indicações (Enter, sugestão, sem texto). 8) Registar a individual (uma por dia) e o aviso no «A tratar».
// 9) A reunião da equipa não mostra indicações individuais. 10) Vendedor: vê só as suas, no Hoje, sem botões.
// 11) Antes do SQL. 12) Telemóvel sem scroll lateral e acessibilidade (claro e escuro). 13) Portáteis e monitores.
const {chromium}=require('playwright');const {ligarAvisos}=require('./_avisos');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const PORTA=8804;
const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const AGORA=new Date('2026-10-21T14:30:00Z');   // quarta-feira, 15:30 em Lisboa
const CLI={contacto:'912000000',nif:'123456789',email:'cliente@exemplo.pt',morada:'Rua das Flores 1',local:'3800-000 Aveiro',retoma:'Não'};
const R=(id,o)=>Object.assign({id,vendedor_id:'v1',created_at:'2026-08-01T10:00:00Z',updated_at:'2026-10-15T10:00:00Z',status_updated_at:'2026-10-15T10:00:00Z'},o);
const base=()=>({seq:900,patches:[],posts:[],deletes:[],gets:[],semSql:false,
  recs:[R(110,Object.assign({status:'Carteira',type:'MN',id_cliente:'Cliente Eta',model:'R 1300 RT',mes1:'2026/10',biz:'B-1001',chas:'WB10A',fin:'Fint',pvp:22000},CLI)),
    R(111,{status:'Carteira',type:'MN',id_cliente:'Cliente Teta',model:'S 1000 XR',mes1:'2026/09',pvp:19000}),
    R(112,Object.assign({status:'Carteira',type:'MU',id_cliente:'Cliente Iota',model:'R 1250 GS',mes1:'2026/11',biz:'B-1003',mat:'AA-11-BB'},CLI)),
    R(113,Object.assign({status:'Carteira',type:'MN',id_cliente:'Cliente Kapa',model:'F 900 R',mes1:'2027/01'},CLI)),
    R(114,{status:'Quente',type:'MN',id_cliente:'Cliente Lambda',model:'CE 04',alert_date:'2026-10-10',pvp:9000}),
    R(115,{status:'Morno',type:'MN',id_cliente:'Cliente Mu',model:'F 850 GS',alert_date:'2026-10-18',pvp:12000}),
    R(116,{status:'Frio',type:'MN',id_cliente:'Cliente Nu',model:'R 12',alert_date:'2026-11-10',pvp:8000}),
    R(117,{status:'Quente',type:'MN',id_cliente:'Cliente Xi',model:'K 1600 GT',updated_at:'2026-10-01T10:00:00Z',status_updated_at:'2026-10-01T10:00:00Z'}),
    R(118,{status:'Adiado',type:'MN',id_cliente:'Cliente Ómicron',model:'R 18',recontactar_em:'2026-10-19'}),
    R(119,{status:'Retail',type:'MN',id_cliente:'Cliente Alfa',model:'R 1300 GS',col_298:'2026-10-15'}),
    R(120,{status:'Carteira',type:'MU',id_cliente:'Comerciante',model:'G 310 R',mes1:'2026/10',venda_direta:true}),
    R(201,Object.assign({vendedor_id:'v2',status:'Carteira',type:'MN',id_cliente:'Cliente Beta',model:'F 900 XR',mes1:'2026/10'},CLI)),
    R(202,{vendedor_id:'v2',status:'Frio',type:'MN',id_cliente:'Cliente Gama',model:'G 310 GS',alert_date:'2026-12-01',pvp:6000})],
  comp:[{id:1,reuniao:'2026-10-13',vendedor_id:'v1',ponto:'individual',texto:'Fechar a data de entrega do Cliente Eta',prazo:'2026-10-17',feito:false,feito_em:null},
    {id:2,reuniao:'2026-10-20',vendedor_id:'v1',ponto:'individual',texto:'Ligar ao Cliente Lambda',prazo:'2026-10-21',feito:false,feito_em:null},
    {id:3,reuniao:'2026-10-13',vendedor_id:'v1',ponto:'individual',texto:'Enviar proposta ao Cliente Mu',prazo:'2026-10-16',feito:true,feito_em:'2026-10-16T10:00:00Z'},
    {id:4,reuniao:'2026-09-01',vendedor_id:'v1',ponto:'individual',texto:'Indicação antiga já feita',prazo:'2026-09-08',feito:true,feito_em:'2026-09-05T10:00:00Z'},
    {id:5,reuniao:'2026-10-13',vendedor_id:'v1',ponto:'eots',texto:'Compromisso da semana passada',prazo:'2026-10-27',feito:false,feito_em:null},
    {id:7,reuniao:'2026-10-20',vendedor_id:'v2',ponto:'stock',texto:'Compromisso desta reunião',prazo:'2026-10-27',feito:false,feito_em:null},
    {id:6,reuniao:'2026-10-01',vendedor_id:'v2',ponto:'individual',texto:'Indicação só do Rui',prazo:'2026-10-08',feito:false,feito_em:null}
  ].map(c=>Object.assign({adiamentos:0,adiado_em:null,criado_em:c.reuniao+'T10:00:00Z'},c)),
  ind:[{id:1,vendedor_id:'v1',dia:'2026-10-13',resumo:{vivos:4,vencidos:5,sem_preco:1,carteira:2,sem_data:2},criado_em:'2026-10-13T14:00:00Z'}],
  docs:[{negocio_id:110,tipo:'cartao_cidadao'},{negocio_id:110,tipo:'carta_conducao'},{negocio_id:112,tipo:'cartao_cidadao'}],
  meus:[{id:1},{id:2}],
  emit:[{negocio_id:110,tipo:'folha_negocio'}],
  fichas:[{negocio_id:110,aprovada_em:'2026-10-05T10:00:00Z',estado:'aprovada'},{negocio_id:112,aprovada_em:null,estado:'rascunho'}],
  histNeg:[{negocio_id:114,tipo:'alteracao',campo:'alert_date'},{negocio_id:114,tipo:'alteracao',campo:'alert_date'},{negocio_id:118,tipo:'alteracao',campo:'status'},
    {negocio_id:115,tipo:'comentario',campo:null},{negocio_id:116,tipo:'comentario',campo:null},{negocio_id:117,tipo:'criacao',campo:null}],
  entregas:[{negocio_id:110,data_entrega:'2026-10-28',pago:false,prep_pedida:false,pedido_matricula:false,fs_tratado:false,docs:{},obs:''}]});
const P=[{id:'c1',nome:'Gonçalo Pinto',role:'admin',linha:'motorrad'},{id:'v1',nome:'Felipe Gomes',role:'vendedor',linha:'motorrad'},{id:'v2',nome:'Rui Costa',role:'vendedor',linha:'motorrad'}];
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const auditar=async(pg,raiz,sels)=>{if(await pg.evaluate(()=>typeof axe==='undefined'))await pg.evaluate(AXE);
  const v=await pg.evaluate(async raiz=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});
    const x=await axe.run(document.querySelector(raiz)||document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
    return x.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(', '));},raiz);
  const c=await pg.evaluate(sels=>{const parse=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return{r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
    const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
    const mix=(t,b)=>({r:t.r*t.a+b.r*(1-t.a),g:t.g*t.a+b.g*(1-t.a),b:t.b*t.a+b.b*(1-t.a),a:1});
    const bgDe=el=>{const L=[];let e=el;while(e&&e.nodeType===1){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0)L.push(c);if(c&&c.a>=1)break;e=e.parentElement;}
      let base={r:255,g:255,b:255,a:1};const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>=1)base=root;for(let i=L.length-1;i>=0;i--)base=mix(L[i],base);return base;};
    const out=[];let n=0;sels.forEach(s=>document.querySelectorAll(s).forEach(el=>{if(!el.getClientRects().length)return;n++;const cs=getComputedStyle(el);let fg=parse(cs.color);const bg=bgDe(el);if(fg.a<1)fg=mix(fg,bg);
      const x=lum(fg),y=lum(bg);const r=(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);const px=parseFloat(cs.fontSize),w=parseInt(cs.fontWeight)||400;const min=(px>=24||(px>=18.66&&w>=700))?3:4.5;
      if(r<min-0.01)out.push(s+' '+r.toFixed(2)+' «'+el.textContent.trim().slice(0,24)+'»');}));return{n,out};},sels);
  return{axe:v,contraste:c.out,medidos:c.n};};
const SEL=['.reu-sub','.ind-sub','.ind-sub b','.ind-chip','.ind-t','.ind-v','.ind-v small','.ind-obs','.ind-dt','.ind-nome','.ind-mini','.ind-aba button','.ind-n','.reu-bmin','.reu-lt','.reu-frases li','.reu-c-t small','.ind-perg li','.atag','.ind-sug .qf-chip','.reu-row .reu-rn','.reu-row .reu-rs','.reu-row .reu-rv','.reu-ix','.card-status','.vh-act'];
const nb=s=>String(s||'').replace(/[  ]/g,' ').replace(/\s+/g,' ').trim();
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],dialogos=[];const T={};
 const contexto=async(vp,db,sub)=>{sub=sub||'c1';const ctx=await b.newContext({viewport:vp,timezoneId:'Europe/Lisbon',locale:'pt-PT'});
  await ctx.clock.install({time:AGORA});
  await ctx.addInitScript(t=>{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));},jwt(sub));
  await ctx.route('**/*',async r=>{const url=r.request().url();const u=decodeURIComponent(url);const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
   const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
   if(u.includes('/auth/v1/token'))return json({access_token:jwt(sub),refresh_token:'x'});
   const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];if(!t)return json([]);
   const q=new URL(url).searchParams;const eq=k=>{const v=q.get(k);return v&&v.startsWith('eq.')?v.slice(3):null;};
   const em=(k,v)=>{const x=(q.get(k)||'').match(/^in\.\((.*)\)$/);return !x||x[1].split(',').includes(String(v));};
   const body=()=>{try{return JSON.parse(r.request().postData()||'{}');}catch(e){return{};}};
   if(m==='GET')db.gets.push(u.slice(u.indexOf('rest/v1/')+8));
   const falta=n=>json({code:'PGRST205',message:`Could not find the table 'public.${n}' in the schema cache`},404);
   if(t==='profiles')return json(eq('id')?P.filter(x=>x.id===eq('id')):P);
   if(t==='baviera_control'){
     if(m==='GET')return json(sub==='c1'?db.recs:db.recs.filter(x=>x.vendedor_id===sub));
     if(m==='PATCH'){const x=body();db.patches.push([t,eq('id'),x]);const row=db.recs.find(y=>String(y.id)===eq('id'));if(row)Object.assign(row,x);return json(row?[row]:[]);}}
   if(t==='reuniao_compromissos'){
     if(m==='GET')return json(db.comp.filter(c=>(!eq('ponto')||c.ponto===eq('ponto'))&&(!eq('vendedor_id')||c.vendedor_id===eq('vendedor_id'))&&(q.get('feito')!=='is.false'||!c.feito))
       .sort((a,b)=>String(a.prazo).localeCompare(String(b.prazo))));
     if(m==='POST'){const x=body();const row=Object.assign({id:++db.seq,feito:false,feito_em:null,adiamentos:0,adiado_em:null,criado_em:new Date().toISOString()},x);db.comp.push(row);db.posts.push([t,x]);return json([row],201);}
     if(m==='PATCH'){const x=body();db.patches.push([t,eq('id'),x]);const c=db.comp.find(y=>String(y.id)===eq('id'));if(c)Object.assign(c,x);return json(c?[c]:[]);}}
   if(t==='reuniao_individual'){
     if(db.semSql)return falta(t);
     if(m==='GET')return json(db.ind.slice().sort((a,b)=>b.dia.localeCompare(a.dia)));
     if(m==='POST'){const x=body();if(db.ind.some(y=>y.vendedor_id===x.vendedor_id&&y.dia===x.dia))return json({code:'23505',message:'duplicate key value'},409);
       const row=Object.assign({id:++db.seq,criado_em:new Date().toISOString()},x);db.ind.push(row);db.posts.push([t,x]);return json([row],201);}
     if(m==='PATCH'){const x=body();db.patches.push([t,eq('id'),x]);const c=db.ind.find(y=>String(y.id)===eq('id'));if(c)Object.assign(c,x);return json(c?[c]:[]);}}
   if(t==='entregas'){
     if(m==='GET')return json(db.entregas);
     if(m==='PATCH'){const x=body();db.patches.push([t,eq('negocio_id'),x]);const c=db.entregas.find(y=>String(y.negocio_id)===eq('negocio_id'));if(c)Object.assign(c,x);return json(c?[c]:[]);}
     if(m==='POST'){const x=body();db.entregas.push(x);db.posts.push([t,x]);return json([x],201);}}
   if(t==='documentos_carregados'&&m==='GET')return json(q.get('criado_por')?(eq('criado_por')==='v1'?db.meus:[]):db.docs.filter(x=>em('negocio_id',x.negocio_id)));
   if(t==='documentos_emitidos'&&m==='GET')return json(db.emit.filter(x=>em('negocio_id',x.negocio_id)));
   if(t==='fichas_margem'&&m==='GET')return json(/^in\./.test(q.get('negocio_id')||'')?db.fichas.filter(x=>em('negocio_id',x.negocio_id)):[]);
   if(t==='negocio_historico'&&m==='GET')return json(eq('autor_id')==='v1'?db.histNeg:[]);
   return json([]);});
  const p=await ctx.newPage();p.on('pageerror',e=>erros.push(e.message));await ligarAvisos(p,dialogos,{erros:false});
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1800);
  return {ctx,p};};
 const entrar=async(pg)=>{await pg.evaluate(()=>{S.screen='dashboard';S.gppSec='home';render();});await pg.waitForTimeout(300);
   await pg.evaluate(()=>document.querySelector('.gpp-nav-item[data-s="reuniao"]').click());await pg.waitForTimeout(900);};   // no telemóvel o menu está recolhido
 const toastTxt=async pg=>{await pg.waitForTimeout(800);return nb(await pg.evaluate(()=>((document.getElementById('bm-toast')||{}).textContent||'')));};
 const ver=pg=>pg.evaluate(()=>{const tx=e=>e?e.innerText.replace(/\s+/g,' ').trim():'';const bl=k=>document.querySelector(`.reu-bloco[aria-labelledby="reu-h-${k}"]`);
   const L=(k,s)=>bl(k)?[...bl(k).querySelectorAll(s)].map(tx):[];const cru=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
   return{titulo:tx(document.querySelector('.reu-t')),sub:tx(document.querySelector('.reu-sub')),aba:[...document.querySelectorAll('.ind-aba button')].map(x=>[tx(x),x.getAttribute('aria-pressed')]),
     vends:[...document.querySelectorAll('.ind-v')].map(x=>[tx(x),x.getAttribute('aria-pressed'),x.querySelector('small').classList.contains('late')]),
     agenda:[...document.querySelectorAll('.reu-agenda .reu-ix')].map(tx),registar:tx(document.querySelector('[data-action="ind-terminar"]')),
     desdeT:cru(bl('ind-desde')&&bl('ind-desde').querySelector('h3')),desde:L('ind-desde','.reu-frases li'),
     comp:L('ind-comp','.reu-c-t').map((t,i)=>t+(bl('ind-comp').querySelectorAll('.reu-c')[i].classList.contains('feito')?' [feito]':'')+(bl('ind-comp').querySelectorAll('.reu-c')[i].classList.contains('atras')?' [atras]':'')),
     compAtras:tx(bl('ind-comp')&&bl('ind-comp').querySelector('.reu-bh .atag')),
     atraso:bl('ind-cart')?[...bl('ind-cart').querySelectorAll('.ind-deal')].filter(d=>d.querySelector('.ind-atr')).map(d=>tx(d.querySelector('.ind-nome'))):[],
     cartT:bl('ind-cart')?[...bl('ind-cart').querySelectorAll('.reu-lt')].map(cru):[],cartMin:cru(bl('ind-cart')&&bl('ind-cart').querySelector('.reu-bmin')),
     deals:bl('ind-cart')?[...bl('ind-cart').querySelectorAll('.ind-deal')].map(d=>({c:tx(d.querySelector('.ind-nome')),chips:[...d.querySelectorAll('.ind-chip')].map(c=>tx(c)+(c.classList.contains('ok')?'+':c.classList.contains('falta')?'-':c.classList.contains('av')?'~':'?')),
       tog:[...d.querySelectorAll('.ind-t')].map(x=>tx(x)+':'+x.getAttribute('aria-pressed')),data:d.querySelector('input[type=date]').value,nota:d.querySelector('.ind-nota').value,
       falta:(d.querySelector('.ind-chip[title]')||{title:''}).title})):[],
     funilFr:L('ind-funil','.reu-frases li'),funil:L('ind-funil','.ind-f-t'),adiados:L('ind-funil','.reu-row'),
     pior:tx(bl('ind-pior')&&bl('ind-pior').querySelector('.ind-pior')),perg:L('ind-pior','.ind-perg li'),
     sug:L('ind-nova','.ind-sug .qf-chip'),obs:tx(bl('ind-nova')&&bl('ind-nova').querySelector('.ind-obs')),
     avisos:[...document.querySelectorAll('.reu .mg-aviso')].map(tx)};}).then(x=>JSON.parse(JSON.stringify(x).replace(/[  ]/g,' ')));
 const escolher=async(pg,v)=>{await pg.click(`.ind-v[data-v="${v}"]`);await pg.waitForTimeout(900);};

 const db=base();const {ctx,p}=await contexto({width:1536,height:864},db);
 // ---------- 1) separador e vendedor por omissão
 await entrar(p);
 T.antes={aba:await p.evaluate(()=>[...document.querySelectorAll('.ind-aba button')].map(x=>x.innerText.replace(/\s+/g,' ').trim())),
   equipaComp:await p.evaluate(()=>[...document.querySelectorAll('.reu-bloco[aria-labelledby="reu-h-compromissos"] .reu-c-tx')].map(x=>x.textContent))};
 await p.click('[data-action="reu-aba"][data-a="ind"]');await p.waitForTimeout(1200);
 T.omissao=await ver(p);
 // ---------- 2) a 6) o vendedor Felipe
 await escolher(p,'v1');
 T.v1=await ver(p);
 T.pedidos=db.gets.filter(x=>/^(documentos_|fichas_margem\?negocio_id=in|negocio_historico)/.test(x));
 // ---------- 3) indicações: nova data e feito
 const inpData='.reu-bloco[aria-labelledby="reu-h-ind-comp"] input[data-reu-prazo="1"]';
 await p.fill(inpData,'2026-10-19');
 T.dataInvalida={toast:await toastTxt(p),patches:db.patches.filter(x=>x[0]==='reuniao_compromissos').length,valor:await p.inputValue(inpData)};
 await p.fill(inpData,'2026-10-28');await p.waitForTimeout(500);
 T.novaData={patch:db.patches.filter(x=>x[0]==='reuniao_compromissos').slice(-1)[0],atras:(await ver(p)).compAtras};
 await p.click('.reu-bloco[aria-labelledby="reu-h-ind-comp"] [data-action="reu-comp-feito"][data-id="2"]');await p.waitForTimeout(500);
 T.feito={patch:db.patches.filter(x=>x[0]==='reuniao_compromissos').slice(-1)[0],comp:(await ver(p)).comp};
 // ---------- 4) carteira: o que se escreve na reunião
 await p.fill('input[data-ent-id="111"][data-ent-f="data_entrega"]','2026-10-30');await p.waitForTimeout(500);
 await p.click('[data-action="ent-toggle"][data-id="111"][data-k="pago"]');await p.waitForTimeout(500);
 await p.fill('input[data-ent-id="110"][data-ent-f="obs"]','Cliente pede entrega à sexta');await p.press('input[data-ent-id="110"][data-ent-f="obs"]','Tab');await p.waitForTimeout(600);
 T.entrega={posts:db.posts.filter(x=>x[0]==='entregas').map(x=>x[1]),patches:db.patches.filter(x=>x[0]==='entregas').map(x=>[x[1],Object.keys(x[2]).filter(k=>k!=='updated_at').join()+'='+Object.entries(x[2]).filter(([k])=>k!=='updated_at').map(x=>x[1]).join()]),
   deals:(await ver(p)).deals};
 // ---------- 5) funil: nova data e Perdido sem sair da reunião
 await p.click('[data-action="vh-acao"][data-id="114"][data-t="adiar"]');await p.waitForTimeout(400);
 await p.click('[data-action="vh-adiar"][data-id="114"][data-dias="7"]');await p.waitForTimeout(900);
 await p.click('[data-action="vh-acao"][data-id="115"][data-t="perdido"]');await p.waitForTimeout(400);
 await p.click('[data-action="vh-perdido"][data-id="115"][data-m="Preço"]');await p.waitForTimeout(900);
 T.funil={patches:db.patches.filter(x=>x[0]==='baviera_control').map(x=>[x[1],x[2].alert_date||(x[2].status+'/'+x[2].motivo_perda)]),ver:await ver(p)};
 await p.evaluate(()=>{const n=document.querySelector('.bm-nota-x');if(n)n.click();});
 // ---------- 7) dar indicações
 await p.click('[data-action="ind-add"]');T.semTexto={toast:await toastTxt(p),posts:db.posts.filter(x=>x[0]==='reuniao_compromissos').length};
 await p.click('.ind-sug .qf-chip >> nth=0');await p.waitForTimeout(400);
 T.sugerida=await p.evaluate(()=>[document.getElementById('ind-texto').value,document.activeElement.id,document.getElementById('ind-prazo').value]);
 await p.fill('#ind-texto','Fechar a entrega do Cliente Teta');await p.press('#ind-texto','Enter');
 T.dada={toast:await toastTxt(p),post:(db.posts.filter(x=>x[0]==='reuniao_compromissos')[0]||[])[1],campo:await p.inputValue('#ind-texto'),comp:(await ver(p)).comp};
 // ---------- 8) registar a individual (uma por dia)
 await p.click('[data-action="ind-terminar"]');T.registo={toast:await toastTxt(p),post:(db.posts.filter(x=>x[0]==='reuniao_individual')[0]||[])[1],ver:await ver(p)};
 await p.click('[data-action="ind-terminar"]');await p.waitForTimeout(900);
 T.registo2={posts:db.posts.filter(x=>x[0]==='reuniao_individual').length,patch:db.patches.filter(x=>x[0]==='reuniao_individual').length};
 // ---------- 9) a reunião da equipa não mostra indicações individuais
 await p.click('[data-action="reu-aba"][data-a="equipa"]');await p.waitForTimeout(600);
 T.equipa=await p.evaluate(()=>({comp:[...document.querySelectorAll('.reu-bloco[aria-labelledby="reu-h-compromissos"] .reu-c-tx')].map(x=>x.textContent),fecho:[...document.querySelectorAll('.reu-bloco[aria-labelledby="reu-h-fecho"] .reu-c-tx')].map(x=>x.textContent),resumo:(document.getElementById('reu-resumo')||{}).value||''}));
 // no «A tratar», o Rui (há 20 dias sem individual) tem esse ponto, que abre a individual dele
 await p.evaluate(()=>{S.gppSec='pendentes';render();});await p.waitForTimeout(600);
 T.atratar=await p.evaluate(()=>[...document.querySelectorAll('.vs-row')].map(l=>({nome:l.querySelector('.vs-nome b').textContent,p:[...l.querySelectorAll('.vs-chip')].map(c=>c.textContent)})));
 await p.click('.vs-chip[data-v="v2"]:not([data-k])');await p.waitForTimeout(1500);
 T.abrir=await ver(p);
 // o chefe a ver o Hoje de um vendedor: as mesmas indicações, sem pedido à parte
 const nPed=db.gets.filter(x=>/ponto=eq\.individual/.test(x)).length;
 await p.evaluate(()=>{S.viewVendedor='v1';S.screen='list';S.statusFilter='_hoje';render();});await p.waitForTimeout(700);
 T.chefeVe={itens:await p.evaluate(()=>[...document.querySelectorAll('.vh-inds .vh-ind-t')].map(x=>x.textContent)),pedidos:db.gets.filter(x=>/ponto=eq\.individual/.test(x)).length-nPed};
 await ctx.close();

 // ---------- acessibilidade, claro e escuro (dados de partida)
 const a=await contexto({width:1440,height:1000},base());await entrar(a.p);await a.p.click('[data-action="reu-aba"][data-a="ind"]');await a.p.waitForTimeout(900);await escolher(a.p,'v1');
 await a.p.click('[data-action="vh-acao"][data-id="114"][data-t="perdido"]');await a.p.waitForTimeout(400);
 T.a11y=[await auditar(a.p,'.reu',SEL)];
 await a.p.evaluate(()=>{temaAplicar('escuro');render();});await a.p.waitForTimeout(400);T.a11y.push(await auditar(a.p,'.reu',SEL));
 await a.p.evaluate(()=>{temaAplicar('claro');render();});
 await a.ctx.close();

 // ---------- 10) o vendedor
 const dbV=base();const v=await contexto({width:1440,height:1000},dbV,'v1');await v.p.waitForTimeout(800);
 const cartao=pg=>pg.evaluate(()=>{const c=document.querySelector('.vh-inds');return c?{t:c.querySelector('.eo-top-t,h2,h3')?c.innerText.split('\n')[0]:'',itens:[...c.querySelectorAll('.vh-ind')].map(x=>x.innerText.replace(/\s+/g,' ').trim()+(x.classList.contains('atras')?' [atras]':'')),botoes:c.querySelectorAll('button,input,a').length,tudo:c.innerText}:null;});
 T.vend=await cartao(v.p);T.vendPedido=dbV.gets.filter(x=>x.startsWith('reuniao_compromissos'));
 T.a11yV=[await auditar(v.p,'.vh-inds',['.vh-ind-t','.vh-ind small','.vh-ind.atras small','.vh-inds h2','.vh-inds h3'])];
 await v.p.evaluate(()=>{temaAplicar('escuro');render();});await v.p.waitForTimeout(300);T.a11yV.push(await auditar(v.p,'.vh-inds',['.vh-ind-t','.vh-ind small','.vh-ind.atras small']));
 await v.ctx.close();
 // vendedor sem indicações: não há cartão
 const dbS=base();dbS.comp=[];const v0=await contexto({width:1440,height:1000},dbS,'v1');await v0.p.waitForTimeout(800);T.semCartao=await cartao(v0.p);await v0.ctx.close();

 // ---------- 11) antes do SQL
 const db2=base();db2.semSql=true;db2.ind=[];const s=await contexto({width:1440,height:1000},db2);await entrar(s.p);await s.p.click('[data-action="reu-aba"][data-a="ind"]');await s.p.waitForTimeout(1200);await escolher(s.p,'v1');
 T.semSql={ver:await ver(s.p)};await s.p.click('[data-action="ind-terminar"]');T.semSql.toast=await toastTxt(s.p);
 await s.ctx.close();

 // ---------- 12) telemóvel
 const m=await contexto({width:390,height:844},base());await entrar(m.p);await m.p.evaluate(()=>document.querySelector('[data-action="reu-aba"][data-a="ind"]').click());await m.p.waitForTimeout(900);
 await m.p.evaluate(()=>document.querySelector('.ind-v[data-v="v1"]').click());await m.p.waitForTimeout(900);
 const largura=pg=>pg.evaluate(()=>{const W=document.documentElement.clientWidth;const fora=[...document.querySelectorAll('.reu *, .vh-inds *')].filter(e=>e.getClientRects().length&&!e.closest('.reu-agenda')&&e.getBoundingClientRect().right>W+1).map(e=>e.className||e.tagName).slice(0,6);
   return{ok:document.documentElement.scrollWidth<=W,fora};});
 T.tel=await largura(m.p);await m.ctx.close();
 const mv=await contexto({width:390,height:844},base(),'v1');await mv.p.waitForTimeout(800);T.telV=await largura(mv.p);await mv.ctx.close();

 // ---------- 13) portáteis e monitores: a mesma largura da reunião de equipa, sem scroll lateral nem nada a sair do cartão
 const g=await contexto({width:1280,height:720},base());await entrar(g.p);
 T.larg=[];for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]]){await g.p.setViewportSize({width:w,height:h});
   await g.p.click('[data-action="reu-aba"][data-a="equipa"]');await g.p.waitForTimeout(700);
   const eq=await g.p.evaluate(()=>Math.round(document.querySelector('.reu').getBoundingClientRect().width));
   await g.p.click('[data-action="reu-aba"][data-a="ind"]');await g.p.waitForTimeout(700);await g.p.click('.ind-v[data-v="v1"]');await g.p.waitForTimeout(700);
   T.larg.push(Object.assign(await largura(g.p),{w,eq,ind:await g.p.evaluate(()=>Math.round(document.querySelector('.reu').getBoundingClientRect().width)),
     sai:await g.p.evaluate(()=>[...document.querySelectorAll('.reu-bloco')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.getAttribute('aria-labelledby')))}));}
 await g.ctx.close();

 if(process.env.DEPURAR)console.log(JSON.stringify(T,null,1),erros,dialogos);
 const J=JSON.stringify,o=T.omissao,v1=T.v1,deal=c=>v1.deals.find(d=>d.c===c)||{chips:[],tog:[]};
 const ok={
  'separador: «Individual» com o número de vendedores há mais de 8 dias sem individual':J(T.antes.aba)===J(['Equipa','Individual 1'])&&o.titulo==='Reunião individual',
  'abre no vendedor há mais tempo sem individual (marcado a vermelho)':o.vends.length===2&&J(o.vends[1])===J(['Rui Costa há 20 dias','true',true])&&J(o.vends[0])===J(['Felipe Gomes há 8 dias','false',false])&&/a última com Rui foi há 20 dias · aviso ao fim de 8 dias/.test(o.sub),
  'agenda com 6 pontos':J(v1.agenda)===J(['1. Desde a última','2. Indicações por cumprir','3. Carteira do mês','4. Funil a pôr em dia','5. Pior negócio','6. Indicações até à próxima']),
  'desde a última: o que o vendedor mexeu e os vencidos comparados com o registo anterior':v1.desdeT==='Desde a última individual (13/10)'&&v1.desde[0]==='Felipe mudou a data de contacto em 1 negócio e a fase em 1, escreveu 2 comentários e registou 1 negócio novo.'&&
    v1.desde[1]==='2 ficheiros carregados · 1 retail.'&&v1.desde[2]==='Contactos vencidos no funil: 3 (na individual de 13/10 eram 5).',
  'o pedido do histórico e dos ficheiros é do vendedor e desde a última individual':T.pedidos.some(x=>/^negocio_historico\?autor_id=eq\.v1&criado_em=gte\.2026-10-13T14:00:00/.test(x))&&T.pedidos.some(x=>/^documentos_carregados\?criado_por=eq\.v1&criado_em=gte\.2026-10-13/.test(x))&&T.pedidos.some(x=>/^documentos_carregados\?negocio_id=in\.\(111,110,112,113\)/.test(x)),
  'indicações: só as deste vendedor e da individual, fora de prazo marcadas, a de hoje ainda a tempo':J(v1.comp)===J(['Fechar a data de entrega do Cliente Eta por cumprir desde 17/10 [atras]','Ligar ao Cliente Lambda','Enviar proposta ao Cliente Mu feito a 16/10 [feito]'])&&v1.compAtras==='1 fora de prazo',
  'nova data: antes de hoje é recusada; depois grava e conta o adiamento':/A nova data tem de ser depois de hoje/.test(T.dataInvalida.toast)&&T.dataInvalida.patches===0&&T.dataInvalida.valor==='2026-10-17'&&
    J(T.novaData.patch)===J(['reuniao_compromissos','1',{prazo:'2026-10-28',adiamentos:1,adiado_em:'2026-10-21'}])&&T.novaData.atras==='',
  'marcar feita grava':T.feito.patch[1]==='2'&&T.feito.patch[2].feito===true&&T.feito.comp.some(x=>/Cliente Lambda feito a 21\/10 \[feito\]/.test(x)),
  'carteira: este mês e em atraso primeiro, próximo mês à parte, depois só contado; sem vendas a comerciante':J(v1.cartT)===J(['Este mês e em atraso (Out 26) · 2','Próximo mês (Nov 26) · 1'])&&v1.cartMin==='2 este mês · 1 no próximo · 1 depois'&&J(v1.deals.map(d=>d.c))===J(['Cliente Teta','Cliente Eta','Cliente Iota']),
  'o que a Bimby já sabe: Bizagi, ficha, folha/acordo, ficheiros, chassis, matrícula e dados do cliente':J(deal('Cliente Eta').chips)===J(['✓ Bizagi B-1001+','✓ Ficha aprovada+','✓ Folha emitida+','○ Ficheiros 2 de 14~','✓ Chassis+'])&&
    deal('Cliente Teta').chips.includes('✕ Sem Bizagi-')&&deal('Cliente Teta').chips.includes('✕ Ficheiros 0 de 9-')&&v1.atraso.join()==='Cliente Teta'&&deal('Cliente Teta').chips.includes('✕ Sem ficha de margem-')&&deal('Cliente Teta').chips.includes('✕ Sem folha-')&&deal('Cliente Teta').chips.includes('✕ Sem chassis-')&&deal('Cliente Teta').chips.some(x=>/^✕ Cliente sem telefone, NIF, email, morada, código postal-$/.test(x))&&
    deal('Cliente Iota').chips.includes('○ Ficha por aprovar~')&&deal('Cliente Iota').chips.includes('✕ Sem acordo-')&&!deal('Cliente Iota').chips.some(x=>/chassis/i.test(x))&&/^Falta: Comprovativo Morada/.test(deal('Cliente Eta').falta),
  'o que se escreve: data e interruptores conforme o negócio, BMW FS só com financiamento':J(deal('Cliente Eta').tog)===J(['○ Cliente pagou:false','○ BMW FS tratado:false','○ Preparação pedida:false','○ Matrícula pedida:false'])&&deal('Cliente Eta').data==='2026-10-28'&&
    !deal('Cliente Iota').tog.some(x=>/FS|Matrícula/.test(x)),
  'data de entrega, pagamento e nota gravam nas entregas':T.entrega.posts.length===1&&T.entrega.posts[0].negocio_id===111&&T.entrega.posts[0].data_entrega==='2026-10-30'&&
    J(T.entrega.patches)===J([['111','pago=true'],['110','obs=Cliente pede entrega à sexta']])&&/✓ Cliente pagou:true/.test(J(T.entrega.deals.find(d=>d.c==='Cliente Teta').tog))&&T.entrega.deals.find(d=>d.c==='Cliente Eta').nota==='Cliente pede entrega à sexta',
  'funil: números e vencidos (quentes primeiro, os mais atrasados à frente) e os adiados a voltar':J(v1.funilFr)===J(['4 negócios vivos: 2 quentes, 1 morno e 1 frio.','3 com o contacto vencido · 1 sem mexer há 14 dias ou mais · 1 sem preço.'])&&
    J(v1.funil)===J(['Cliente Xi K 1600 GT · sem próximo contacto · sem preço','Cliente Lambda CE 04 · contacto vencido há 11 dias','Cliente Mu F 850 GS · contacto vencido há 3 dias'])&&J(v1.adiados)===J(['Cliente Ómicron R 18 19/10']),
  'nova data e Perdido sem sair da reunião: a lista encolhe':J(T.funil.patches)===J([['114','2026-10-28'],['115','Perdido/Preço']])&&T.funil.ver.titulo==='Reunião individual'&&T.funil.ver.funil.length===1&&T.funil.ver.desde[2]==='Contactos vencidos no funil: 1 (na individual de 13/10 eram 5).',
  'pior negócio: o quente vencido mais antigo, com três perguntas':v1.pior==='Cliente Xi K 1600 GT · Quente no funil, sem próximo contacto marcado'&&v1.perg.length===3&&v1.perg[0]==='O que te disse Cliente Xi da última vez, e quando?',
  'sugestões tiradas do que falta':J(v1.sug)===J(['Pôr próxima data (ou Adiado/Perdido) nos 3 negócios vencidos do funil','Confirmar a data de entrega de Cliente Teta','Confirmar a encomenda e o chassis de Cliente Teta','Carregar os documentos de Cliente Teta']),
  'sem texto não grava; a sugestão enche o campo com o foco e o prazo a 7 dias':/Escreve a indicação antes de a dar/.test(T.semTexto.toast)&&T.semTexto.posts===0&&/negócio vencido do funil: Cliente Xi$/.test(T.sugerida[0])&&T.sugerida[1]==='ind-texto'&&T.sugerida[2]==='2026-10-28',
  'dar a indicação (Enter): grava com o vendedor, a data e o prazo, e entra na lista':/Indicação dada a Felipe/.test(T.dada.toast)&&J(T.dada.post)===J({reuniao:'2026-10-21',vendedor_id:'v1',ponto:'individual',texto:'Fechar a entrega do Cliente Teta',prazo:'2026-10-28'})&&T.dada.campo===''&&T.dada.comp.some(x=>/Fechar a entrega do Cliente Teta/.test(x)),
  'registar a individual: guarda o retrato do dia e muda o botão':/Individual com Felipe registada/.test(T.registo.toast)&&T.registo.post.vendedor_id==='v1'&&T.registo.post.dia==='2026-10-21'&&J(T.registo.post.resumo)===J({vivos:3,vencidos:1,sem_preco:1,carteira:2,sem_data:0})&&T.registo.ver.registar==='Atualizar o registo de hoje'&&J(T.registo.ver.vends[0])===J(['Felipe Gomes hoje','true',false]),
  'segundo registo no mesmo dia atualiza, não duplica':T.registo2.posts===1&&T.registo2.patch===1,
  'a reunião da equipa não mostra indicações individuais (nem nos compromissos, nem no fecho, nem no resumo)':J(T.antes.equipaComp)===J(['Compromisso da semana passada'])&&J(T.equipa.comp)===J(['Compromisso da semana passada'])&&J(T.equipa.fecho)===J(['Compromisso desta reunião'])&&/Compromisso desta reunião/.test(T.equipa.resumo)&&!/Indicação só do Rui|Ligar ao Cliente Lambda|Fechar a entrega/.test(T.equipa.resumo),
  '«A tratar»: quem está há mais de 8 dias sem individual tem esse ponto, que abre a individual dessa pessoa':T.atratar.some(l=>l.nome==='Rui Costa'&&l.p.some(t=>t==='Urgente: Individual há 20 dias, Rui Costa'))&&T.atratar.every(l=>l.nome==='Rui Costa'||!l.p.some(t=>/individual/i.test(t)))&&T.abrir.titulo==='Reunião individual'&&J(T.abrir.vends[1].slice(0,2))===J(['Rui Costa há 20 dias','true'])&&J(T.abrir.comp)===J(['Indicação só do Rui por cumprir desde 08/10 [atras]']),
  'vendedor: as suas indicações por cumprir no Hoje, a atrasada marcada, sem botões':T.vend&&J(T.vend.itens)===J(['Fechar a data de entrega do Cliente Eta passou o prazo de 17/10 [atras]','Ligar ao Cliente Lambda até 21/10'])&&T.vend.botoes===0&&/Indicações do chefe/i.test(T.vend.tudo)&&!/Rui|equipa/i.test(T.vend.tudo),
  'o pedido do vendedor leva o filtro (individual, por fazer, o próprio)':T.vendPedido.some(x=>/ponto=eq\.individual&feito=is\.false&vendedor_id=eq\.v1/.test(x))&&!T.vendPedido.some(x=>/select=\*/.test(x)),
  'o chefe, no Hoje de um vendedor, vê as mesmas indicações':J(T.chefeVe.itens)===J(['Fechar a data de entrega do Cliente Eta','Fechar a entrega do Cliente Teta'])&&T.chefeVe.pedidos===0,
  'vendedor sem indicações não tem o cartão':T.semCartao===null,
  'antes do SQL: aviso, sem número no separador, registar explica o que falta':T.semSql.ver.avisos.some(x=>/falta correr o SQL «2026-12-30_reuniao_individual»/.test(x))&&J(T.semSql.ver.aba.map(x=>x[0]))===J(['Equipa','Individual'])&&/Ainda não dá para registar: falta correr o SQL «2026-12-30_reuniao_individual»/.test(T.semSql.toast),
  'telemóvel: sem scroll lateral nem nada cortado (chefe e vendedor)':T.tel.ok&&!T.tel.fora.length&&T.telV.ok&&!T.telV.fora.length,
  '1280, 1920 e 2560: tão larga como a reunião de equipa, sem scroll lateral nem nada a sair dos cartões':T.larg.length===3&&T.larg.every(x=>x.ok&&!x.fora.length&&!x.sai.length&&x.ind===x.eq),
  'acessibilidade (claro e escuro): axe sem violações e contraste medido certo':T.a11y.every(x=>!x.axe.length&&!x.contraste.length&&x.medidos>20)&&T.a11yV.every(x=>!x.axe.length&&!x.contraste.length&&x.medidos>2),
  'sem erros JS nem perguntas':!erros.length&&dialogos.length===0};
 let f=0;for(const [k,val] of Object.entries(ok)){console.log((val?'✓ ':'✗ ')+k);if(!val)f++;}
 if(f&&!process.env.DEPURAR)console.log(erros.slice(0,5),'(DEPURAR=1 mostra os dados lidos)');
 console.log(f?`FALHOU (${f})`:'Reunião individual correta');await b.close();srv.close();process.exit(f?1:0);})();
