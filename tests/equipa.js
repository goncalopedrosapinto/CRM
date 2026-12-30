// «A tratar» do chefe: o bloco «Vendedores a ver» junta, por vendedor, só o que pede atenção; um toque abre a individual nesse ponto.
// Dados fictícios, relógio parado numa quarta (21/10/2026, 15:30).
// 1) Sem página à parte; o bloco no «A tratar» e, sempre à vista, na Home; a ordem (o que pede mais primeiro) e o contador.
// 2) Os pontos: contactos vencidos, parados, motas do mês, compromissos, dias de trabalho sem registar, individual em atraso.
// 3) Os pedidos: o último registo por tabela e os ficheiros só das motas do mês. 4) Relê sozinho e no botão «Atualizar».
// 5) Tocar num ponto abre a individual no sítio certo. 6) Falhas de leitura, antes do SQL e sem apagar o que se escreve.
// 7) Telemóvel, portáteis e monitores, acessibilidade (claro e escuro). 8) O vendedor não vê nada disto.
const {chromium}=require('playwright');const {ligarAvisos}=require('./_avisos');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const PORTA=Number(process.env.PORTA)||8805;
const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const AGORA=new Date('2026-10-21T14:30:00Z');
const R=(id,v,o)=>Object.assign({id,vendedor_id:v,created_at:'2026-08-01T10:00:00Z',updated_at:'2026-10-20T10:00:00Z',status_updated_at:'2026-10-20T10:00:00Z'},o);
const ha=d=>{const t=`2026-10-${String(d).padStart(2,'0')}T10:00:00Z`;return{updated_at:t,status_updated_at:t};};
// os documentos pedidos a um negócio sem retoma nem financiamento
const TODOS=['cartao_cidadao','carta_conducao','comprovativo_morada','comprovativo_profissao','pep','comprovativo_sinal','fatura_sinal','contrato_cv','contrato'];
const base=()=>({gets:[],falha:null,semSql:false,trava:null,
  recs:[
    // v1: tudo a pedir atenção
    R(101,'v1',Object.assign({status:'Quente',type:'MN',id_cliente:'Cliente Lambda',model:'CE 04',alert_date:'2026-10-10'},ha(5))),   // vencido e parado: conta só no primeiro
    R(102,'v1',{status:'Morno',type:'MN',id_cliente:'Cliente Mu',model:'F 850 GS',alert_date:'2026-10-21'}),
    R(103,'v1',Object.assign({status:'Quente',type:'MN',id_cliente:'Cliente Pi',model:'R 1300 GS',alert_date:'2026-10-25'},ha(12))),
    R(104,'v1',Object.assign({status:'Morno',type:'MN',id_cliente:'Cliente Ro',model:'F 900 R'},ha(13))),
    R(105,'v1',Object.assign({status:'Frio',type:'MN',id_cliente:'Cliente Sigma',model:'R 12',alert_date:'2026-12-01'},ha(1))),
    R(107,'v1',Object.assign({status:'Frio',type:'MN',id_cliente:'Cliente Ipsilon',model:'G 310 R'},ha(1))),
    R(106,'v1',Object.assign({status:'Quente',type:'MN',id_cliente:'Cliente Tau',model:'K 1600 GT',alert_date:'2026-10-27'},ha(19))),
    R(110,'v1',{status:'Carteira',type:'MN',id_cliente:'Cliente Eta',model:'R 1300 RT',mes1:'2026/10',biz:'B-1',chas:'WB10A'}),
    R(111,'v1',{status:'Carteira',type:'MN',id_cliente:'Cliente Teta',model:'S 1000 XR',mes1:'2026/09'}),
    R(112,'v1',{status:'Carteira',type:'MN',id_cliente:'Cliente Iota',model:'R 1300 R',mes1:'2026/11'}),
    R(120,'v1',{status:'Carteira',type:'MU',id_cliente:'Comerciante',model:'G 310 R',mes1:'2026/10',venda_direta:true}),
    R(121,'v1',{status:'Carteira',type:'MN',id_cliente:'Cliente Feito',model:'F 900 XR',mes1:'2026/10',biz:'B-2',chas:'WB10B'}),
    R(122,'v1',{status:'Carteira',type:'MN',id_cliente:'Cliente Deve',model:'M 1000 R',mes1:'2026/10',biz:'B-3',chas:'WB10C'}),
    // v2: só a documentação de uma mota deste mês
    R(201,'v2',{status:'Carteira',type:'MN',id_cliente:'Cliente Beta',model:'F 900 XR',mes1:'2026/10',biz:'B-4',chas:'WB10D'}),
    R(202,'v2',{status:'Frio',type:'MN',id_cliente:'Cliente Gama',model:'G 310 GS',alert_date:'2026-12-01'}),
    R(203,'v2',{status:'Morno',type:'MN',id_cliente:'Cliente Delta',model:'R 18',alert_date:'2026-10-21'})],
  comp:[
    {id:1,reuniao:'2026-10-13',vendedor_id:'v1',ponto:'individual',texto:'Fechar a data de entrega do Cliente Eta',prazo:'2026-10-17',feito:false},
    {id:2,reuniao:'2026-10-20',vendedor_id:'v1',ponto:'individual',texto:'Ligar ao Cliente Lambda',prazo:'2026-10-27',feito:false},
    {id:3,reuniao:'2026-10-20',vendedor_id:'v1',ponto:'stock',texto:'Ver as usadas paradas',prazo:'2026-10-27',feito:false},
    {id:4,reuniao:'2026-10-13',vendedor_id:'v1',ponto:'individual',texto:'Já feita',prazo:'2026-10-16',feito:true,feito_em:'2026-10-16T10:00:00Z'},
    {id:5,reuniao:'2026-10-20',vendedor_id:'v2',ponto:'eots',texto:'Fechar a EOT do Cliente Beta',prazo:'2026-10-27',feito:false},
    {id:6,reuniao:'2026-10-20',vendedor_id:null,ponto:'stock',texto:'Compromisso da equipa toda',prazo:'2026-10-14',feito:false}
  ].map(c=>Object.assign({adiamentos:0,adiado_em:null,feito_em:null,criado_em:c.reuniao+'T10:00:00Z'},c)),
  ind:[{id:1,vendedor_id:'v1',dia:'2026-10-18',resumo:null,criado_em:'2026-10-18T14:00:00Z'},{id:2,vendedor_id:'v2',dia:'2026-10-07',resumo:null,criado_em:'2026-10-07T14:00:00Z'}],
  entregas:[{negocio_id:110,data_entrega:'2026-10-28',pago:false},{negocio_id:121,data_entrega:'2026-10-20',pago:true},{negocio_id:122,data_entrega:'2026-10-21',pago:false},{negocio_id:201,data_entrega:'2026-10-30',pago:false}],
  docs:[].concat(TODOS.map(t=>({negocio_id:121,tipo:t})),TODOS.map(t=>({negocio_id:122,tipo:t})),[{negocio_id:110,tipo:'cartao_cidadao'}]),
  // o último registo de cada um, tabela a tabela
  reg:{negocio_historico:{v1:'2026-10-13T10:00:00+00:00',v2:'2026-10-20T09:00:00+00:00',v3:'2026-10-14T10:00:00+00:00'},
    eot_historico:{v1:'2026-10-09T10:00:00+00:00'},documentos_carregados:{v1:'2026-10-16T09:00:00+00:00'},documentos_emitidos:{v1:'2026-10-02T09:00:00+00:00'},fichas_margem:{v2:'2026-10-19T09:00:00+00:00'}},
  // v1 tem escala (16 foi o último registo: 17, 19 e 20 são dias de trabalho; 18 é folga; o de hoje não conta)
  escala:[['v1','2026-10-14','Stand'],['v1','2026-10-15','Stand'],['v1','2026-10-16','Stand'],['v1','2026-10-17','Stand'],['v1','2026-10-18','Folga'],['v1','2026-10-19','Apoio'],['v1','2026-10-20','Stand'],['v1','2026-10-21','Stand'],
    ['v2','2026-10-19','Stand'],['v2','2026-10-20','Stand']].map(([vendedor_id,dia,estado],id)=>({id,vendedor_id,dia,estado}))});
const P=[{id:'c1',nome:'Gonçalo Pinto',role:'admin',linha:'motorrad'},{id:'v1',nome:'Felipe Gomes',role:'vendedor',linha:'motorrad'},{id:'v2',nome:'Rui Costa',role:'vendedor',linha:'motorrad'},
  {id:'v3',nome:'Ana Reis',role:'vendedor',linha:'motorrad'},{id:'v4',nome:'Zé Novo',role:'vendedor',linha:'motorrad'}];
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
const SEL=['.vs-box .eo-top-t','.vs-box .eo-tag','.vs-box .tr-desc','.vs-nome b','.vs-chip.al','.vs-chip.am'];
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],dialogos=[];const T={};
 const contexto=async(vp,db,sub)=>{sub=sub||'c1';const ctx=await b.newContext({viewport:vp,timezoneId:'Europe/Lisbon',locale:'pt-PT'});
  await ctx.clock.install({time:AGORA});
  await ctx.addInitScript(t=>{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));},jwt(sub));
  await ctx.route('**/*',async r=>{const url=r.request().url();const u=decodeURIComponent(url);if(u.startsWith('http://localhost'))return r.continue();
   const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
   if(u.includes('/auth/v1/token'))return json({access_token:jwt(sub),refresh_token:'x'});
   const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];if(!t)return json([]);
   const q=new URL(url).searchParams;const eq=k=>{const v=q.get(k);return v&&v.startsWith('eq.')?v.slice(3):null;};
   const em=(k,v)=>{const x=(q.get(k)||'').match(/^in\.\((.*)\)$/);return !x||x[1].split(',').includes(String(v));};
   db.gets.push(u.slice(u.indexOf('rest/v1/')+8));
   if(db.falha===t)return json({message:'erro de teste'},500);
   if(t==='escala'&&db.trava)await db.trava;
   if(t==='profiles')return json(eq('id')?P.filter(x=>x.id===eq('id')):P);
   if(t==='baviera_control')return json(sub==='c1'?db.recs:db.recs.filter(x=>x.vendedor_id===sub));
   if(t==='reuniao_compromissos')return json(db.comp.filter(c=>(!eq('ponto')||c.ponto===eq('ponto'))&&(!eq('vendedor_id')||c.vendedor_id===eq('vendedor_id'))&&(q.get('feito')!=='is.false'||!c.feito)));
   if(t==='reuniao_individual')return db.semSql?json({code:'PGRST205',message:`Could not find the table 'public.${t}' in the schema cache`},404):json(db.ind);
   if(t==='entregas')return json(db.entregas);
   // o último registo de um vendedor, por tabela: «coluna=eq.id» e um só resultado
   const quem=eq('autor_id')||eq('criado_por')||eq('updated_by');
   if(db.reg[t]&&quem&&q.get('limit')==='1'){const v=db.reg[t][quem];const col=q.get('select');return json(v?[{[col]:v}]:[]);}
   if(t==='documentos_carregados')return json(q.get('negocio_id')?db.docs.filter(x=>em('negocio_id',x.negocio_id)):[]);
   if(t==='escala'){const min=q.getAll('dia').find(x=>x.startsWith('gte.')),max=q.getAll('dia').find(x=>x.startsWith('lt.'));
     return json(db.escala.filter(x=>(!min||x.dia>=min.slice(4))&&(!max||x.dia<max.slice(3))));}
   return json([]);});
  const p=await ctx.newPage();p.on('pageerror',e=>erros.push(e.message));await ligarAvisos(p,dialogos,{erros:false});
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1800);
  return {ctx,p};};
 // um toque num sítio que falta dá uma linha ✗, não um erro que corta o teste
 const tocar=(pg,sel)=>pg.click(sel,{timeout:5000}).then(()=>true).catch(()=>false);
 const irHome=async pg=>{await pg.evaluate(()=>{S.screen='dashboard';S.gppSec='home';S.homeTratar=false;render();});await pg.waitForTimeout(900);};
 const irTratar=async pg=>{await irHome(pg);await pg.evaluate(()=>document.querySelector('.gpp-nav-item[data-s="atratar"]').click());await pg.waitForTimeout(900);};
 const ver=pg=>pg.evaluate(()=>{const tx=e=>{if(!e)return'';const c=e.cloneNode(true);c.querySelectorAll('.sr-only,[aria-hidden]').forEach(x=>x.remove());return c.textContent.replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim();};
   const box=document.querySelector('.vs-box');
   return{sec:S.gppSec,n:box?tx(box.querySelector('.eo-top-d')):'',titulo:box?tx(box.querySelector('.eo-top-t')):'',
     linhas:[...document.querySelectorAll('.vs-row')].map(l=>({nome:tx(l.querySelector('.vs-nome b')),p:[...l.querySelectorAll('.vs-chip')].map(c=>[c.classList.contains('al')?'al':'am',tx(c),c.dataset.k||''])}))};});

 const db=base();const {ctx,p}=await contexto({width:1536,height:864},db);
 await irTratar(p);
 T.pedidos=db.gets.slice();
 await p.waitForTimeout(1500);T.parado=db.gets.length-T.pedidos.length;
 T.v=await ver(p);
 T.menu=await p.evaluate(()=>({itens:[...document.querySelectorAll('.gpp-nav .gpp-nav-item')].slice(0,3).map(x=>x.dataset.s),pagina:document.querySelectorAll('[data-s="equipa"]').length,fn:typeof equipaView}));
 // a Home mostra o bloco sem se tocar em nada; a faixa diz quantos são e o contador conta-os
 await irHome(p);
 T.faixa=await p.evaluate(()=>{const n=()=>Number((document.querySelector('.ht-n')||{}).textContent||0);const a=n(),res=(document.querySelector('.ht-res')||{}).textContent||'';
   const o=window.vendAVer;window.vendAVer=()=>[];render();const b=n();window.vendAVer=o;render();return{a,b,res};});
 T.home=await p.evaluate(()=>{const b=document.querySelector('.vs-box').getBoundingClientRect(),n=document.querySelector('.eo-home').getBoundingClientRect();return{n:document.querySelectorAll('.vs-row').length,porBaixo:b.top>=n.bottom,inat:/sem atividade/i.test(document.querySelector('.eo-page').textContent)};});
 await tocar(p,'[data-action="home-tratar"]');await p.waitForTimeout(400);
 T.aberta=await p.evaluate(()=>({faixa:document.querySelectorAll('.ht-b .vs-row').length,todos:document.querySelectorAll('.vs-row').length}));
 // ---------- 4) relê sozinho e no botão «Atualizar»
 await irTratar(p);
 db.gets.length=0;db.reg.negocio_historico.v1='2026-10-21T09:00:00+00:00';
 await p.evaluate(()=>atualizarDadosSilencioso());await p.waitForTimeout(900);
 T.silencio={v:await ver(p),pediu:db.gets.filter(x=>/^negocio_historico\?autor_id=eq\.v1&/.test(x)).length};
 db.reg.negocio_historico.v1='2026-10-13T10:00:00+00:00';db.gets.length=0;
 await tocar(p,'#app [data-action="refresh"]');await p.waitForTimeout(1500);
 T.botao={v:await ver(p),pediu:db.gets.filter(x=>/^negocio_historico\?autor_id=eq\.v1&/.test(x)).length};
 // a leitura chega a meio de um campo: não redesenha; redesenha quando se sai dele
 let soltar;db.trava=new Promise(r=>{soltar=r;});
 await p.evaluate(()=>{S.eqDados=null;render();const i=document.createElement('input');i.id='x-foco';i.value='a escrever';document.querySelector('#app .content').appendChild(i);i.focus();});
 await p.waitForTimeout(300);db.trava=null;soltar();await p.waitForTimeout(900);
 T.foco=await p.evaluate(()=>({fica:!!document.getElementById('x-foco'),pendente:!!S._renderPend,lido:!!S.eqDados}));
 await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(600);
 T.foco2={fica:await p.evaluate(()=>!!document.getElementById('x-foco')),v:await ver(p)};
 // ---------- 5) tocar num ponto abre a individual no sítio certo
 const abrir=async sel=>{await irTratar(p);await tocar(p,sel);await p.waitForTimeout(1800);
   return p.evaluate(()=>{const c=document.querySelector('#app .content'),f=document.activeElement;
     return{sec:S.gppSec,aba:S.reuAba,vend:S.indVend,foco:f&&f.id||f&&f.tagName,rolou:c?Math.round(c.scrollTop):0,pendente:S.indIr||null,
       topo:f&&f.closest('.reu-bloco')?Math.round(f.closest('.reu-bloco').getBoundingClientRect().top-c.getBoundingClientRect().top):null};});};
 T.irCart=await abrir('.vs-chip[data-v="v1"][data-k="ind-cart"]');
 T.irComp=await abrir('.vs-chip[data-v="v1"][data-k="ind-comp"]');
 T.irRui=await abrir('.vs-nome[data-v="v2"]');
 await ctx.close();

 // ---------- 6) uma leitura falha; antes do SQL das individuais
 const dbF=base();dbF.falha='documentos_emitidos';dbF.semSql=true;const f=await contexto({width:1536,height:864},dbF);await irTratar(f.p);T.falha=await ver(f.p);
 const nq=dbF.gets.length;await f.p.waitForTimeout(1500);T.semCiclo=dbF.gets.length-nq;
 await f.ctx.close();

 // ---------- 7) telemóvel, larguras, acessibilidade
 const largura=pg=>pg.evaluate(()=>{const W=document.documentElement.clientWidth,box=document.querySelector('.vs-box'),pg=box&&box.closest('.eo-page'),cs=pg&&getComputedStyle(pg);
   const fora=[...document.querySelectorAll('.vs-box *')].filter(e=>e.getClientRects().length&&!e.classList.contains('sr-only')&&e.getBoundingClientRect().right>W+1).map(e=>e.className||e.tagName).slice(0,6);
   return{ok:document.documentElement.scrollWidth<=W,fora,n:document.querySelectorAll('.vs-row').length,baixo:Math.min(...[...document.querySelectorAll('.vs-chip')].map(c=>c.getBoundingClientRect().height)),
     sobra:box?Math.round(pg.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-box.getBoundingClientRect().width):999};});
 const m=await contexto({width:390,height:844},base());await irHome(m.p);
 T.telHome=await largura(m.p);await tocar(m.p,'[data-action="home-tratar"]');await m.p.waitForTimeout(400);
 await tocar(m.p,'.ht-ir');await m.p.waitForTimeout(900);T.tel=await largura(m.p);await m.ctx.close();
 const g=await contexto({width:1280,height:720},base());await irTratar(g.p);
 T.larg=[];for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]]){await g.p.setViewportSize({width:w,height:h});await g.p.waitForTimeout(500);T.larg.push(Object.assign(await largura(g.p),{w}));}
 await g.ctx.close();
 const a=await contexto({width:1440,height:1000},base());await irTratar(a.p);
 T.a11y=[await auditar(a.p,'.vs-box',SEL)];
 await a.p.evaluate(()=>{temaAplicar('escuro');render();});await a.p.waitForTimeout(400);T.a11y.push(await auditar(a.p,'.vs-box',SEL));
 await a.p.evaluate(()=>temaAplicar('claro'));await a.ctx.close();

 // ---------- 8) o vendedor não vê nada disto
 const dbV=base();const v=await contexto({width:1440,height:1000},dbV,'v1');await v.p.waitForTimeout(600);
 T.vend=await v.p.evaluate(()=>({bloco:document.querySelectorAll('.vs-box,.vs-row').length,html:vendAVerHTML(),n:vendAVer().length}));
 T.vend.pedidos=dbV.gets.filter(x=>/autor_id=eq|criado_por=eq|updated_by=eq/.test(x)).length;
 await v.ctx.close();

 if(process.env.DEPURAR)console.log(JSON.stringify(T,null,1),erros,dialogos);
 const J=JSON.stringify,de=(V,n)=>J(((V.linhas||[]).find(l=>l.nome===n)||{p:[]}).p);
 const FELIPE=[['al','3 contactos vencidos','ind-funil'],['am','2 Quentes ou Mornos parados há 7 dias ou mais','ind-funil'],['al','3 de 4 motas do mês com algo em falta','ind-cart'],['al','1 compromisso fora de prazo','ind-comp'],['am','3 dias de trabalho sem registar','ind-desde']];
 const semDesde=J(FELIPE.filter(x=>x[2]!=='ind-desde'));
 const ok={
  'sem página à parte: o menu não tem «Equipa» e o bloco está no «A tratar»':J(T.menu.itens)===J(['home','atratar','reuniao'])&&T.menu.pagina===0&&T.menu.fn==='undefined'&&T.v.sec==='pendentes'&&T.v.titulo==='Vendedores a ver',
  'um vendedor por linha, o que pede mais atenção primeiro':J(T.v.linhas.map(l=>l.nome))===J(['Felipe Gomes','Ana Reis','Zé Novo','Rui Costa'])&&T.v.n==='4',
  'contactos vencidos, parados (sem repetir os vencidos), motas do mês, compromisso fora de prazo e dias sem registar, com a cor certa':de(T.v,'Felipe Gomes')===J(FELIPE),
  'só o que pede atenção: o que está em dia não aparece; a individual em atraso é um ponto':de(T.v,'Rui Costa')===J([['am','1 contacto vencido','ind-funil'],['am','1 de 1 mota do mês com algo em falta','ind-cart'],['al','Individual há 14 dias','']]),
  'sem escala conta de segunda a sábado; quem nunca registou e nunca teve individual fica a vermelho':de(T.v,'Ana Reis')===J([['al','5 dias de trabalho sem registar','ind-desde'],['al','Ainda sem individual','']])&&de(T.v,'Zé Novo')===J([['al','Nunca registou nada','ind-desde'],['al','Ainda sem individual','']]),
  'pede um só registo por tabela e vendedor, os ficheiros só das motas do mês, uma vez e sem ciclo':['negocio_historico\\?autor_id','eot_historico\\?autor_id','documentos_carregados\\?criado_por','documentos_emitidos\\?criado_por','fichas_margem\\?updated_by'].every(x=>T.pedidos.filter(u=>new RegExp('^'+x+'=eq\\.v\\d&select=\\w+&order=\\w+\\.desc&limit=1$').test(u)).length===4)&&
    J(T.pedidos.filter(u=>/^documentos_carregados\?negocio_id=in/.test(u)))===J(['documentos_carregados?negocio_id=in.(111,122,110,121,201)&select=negocio_id,tipo'])&&T.pedidos.filter(u=>/^escala\?dia=gte\.2026-09-20&dia=lt\.2026-10-21/.test(u)).length===1&&T.parado===0,
  'a Home mostra os vendedores a ver sem se tocar em nada, por baixo dos números; a faixa e o contador contam-nos e, aberta, não os repete':T.home.n===4&&T.home.porBaixo&&!T.home.inat&&/4 vendedores a ver/.test(T.faixa.res)&&T.faixa.a-T.faixa.b===4&&T.aberta.faixa===0&&T.aberta.todos===4,
  'a atualização silenciosa volta a ler':T.silencio.pediu===1&&de(T.silencio.v,'Felipe Gomes')===semDesde,
  'o botão «Atualizar» volta a ler':T.botao.pediu===1&&de(T.botao.v,'Felipe Gomes')===J(FELIPE),
  'a leitura que chega a meio de um campo não o apaga; o bloco atualiza ao sair dele':T.foco.fica&&T.foco.pendente&&T.foco.lido&&!T.foco2.fica&&de(T.foco2.v,'Felipe Gomes')===J(FELIPE),
  'tocar num ponto abre a individual dessa pessoa nesse sítio':T.irCart.sec==='reuniao'&&T.irCart.aba==='ind'&&T.irCart.vend==='v1'&&T.irCart.foco==='reu-h-ind-cart'&&T.irCart.rolou>100&&Math.abs(T.irCart.topo)<40&&!T.irCart.pendente&&
    T.irComp.foco==='reu-h-ind-comp'&&T.irComp.vend==='v1'&&!T.irComp.pendente,
  'tocar no nome abre a individual no topo':T.irRui.sec==='reuniao'&&T.irRui.aba==='ind'&&T.irRui.vend==='v2'&&T.irRui.rolou<5,
  'uma leitura que falha não inventa alarmes nem pede em ciclo; antes do SQL das individuais não há esse ponto':J(T.falha.linhas.map(l=>l.nome))===J(['Felipe Gomes','Rui Costa'])&&de(T.falha,'Felipe Gomes')===semDesde&&
    de(T.falha,'Rui Costa')===J([['am','1 contacto vencido','ind-funil'],['am','1 de 1 mota do mês com algo em falta','ind-cart']])&&T.semCiclo===0,
  'telemóvel: na Home e no «A tratar», sem scroll lateral, nada cortado, pontos com altura de dedo':[T.telHome,T.tel].every(x=>x.ok&&!x.fora.length&&x.n===4&&x.baixo>=44),
  '1280, 1920 e 2560: o bloco ocupa a largura':T.larg.length===3&&T.larg.every(x=>x.ok&&!x.fora.length&&x.n===4&&Math.abs(x.sobra)<=2),
  'acessibilidade (claro e escuro): axe sem violações e contraste medido certo':T.a11y.every(x=>!x.axe.length&&!x.contraste.length&&x.medidos>=14),
  'o vendedor não vê o bloco nem pede esses dados':T.vend.bloco===0&&T.vend.html===''&&T.vend.n===0&&T.vend.pedidos===0,
  'sem erros JS nem perguntas':!erros.length&&dialogos.length===0};
 let falhas=0;for(const [k,val] of Object.entries(ok)){console.log((val?'✓ ':'✗ ')+k);if(!val)falhas++;}
 if(falhas&&!process.env.DEPURAR)console.log(erros.slice(0,5),'(DEPURAR=1 mostra os dados lidos)');
 console.log(falhas?`FALHOU (${falhas})`:'Vendedores a ver corretos');await b.close();srv.close();process.exit(falhas?1:0);})();
