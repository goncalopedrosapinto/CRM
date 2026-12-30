// Página «Equipa» do chefe: um cartão por vendedor com cinco sinais; um toque abre a individual nesse ponto.
// Dados fictícios, relógio parado numa quarta (21/10/2026, 15:30).
// 1) Menu, ordem dos cartões (o que pede mais atenção primeiro) e a última individual de cada um.
// 2) Os cinco sinais: vencidos, parados, motas do mês, compromissos, dias de trabalho sem registar.
// 3) Os pedidos: o último registo por tabela e os ficheiros só das motas do mês.
// 4) Tocar num sinal abre a individual no ponto certo. 5) Falhas de leitura e antes do SQL.
// 6) Telemóvel, portáteis e monitores, acessibilidade (claro e escuro). 7) O vendedor não tem a página.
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
const base=()=>({gets:[],falha:null,semSql:false,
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
const SEL=['.eq-sub','.eq-sub b','.eq-n','.eq-n small','.eq-t b','.eq-d','.eq-card .eo-top-t','.eq-card .btn','.eo-h-s','.eo-nota summary','.eo-nota-b li'];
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
 const entrar=async(pg)=>{await pg.evaluate(()=>{S.screen='dashboard';S.gppSec='home';render();});await pg.waitForTimeout(300);
   await pg.evaluate(()=>document.querySelector('.gpp-nav-item[data-s="equipa"]').click());await pg.waitForTimeout(1200);};
 const ver=pg=>pg.evaluate(()=>{const tx=e=>e?e.textContent.replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim():'';
   return{titulo:tx(document.querySelector('.eq-pg .eo-h')),nota:!!document.querySelector('.eq-pg details.eo-nota'),
     cartoes:[...document.querySelectorAll('.eq-card')].map(c=>({nome:tx(c.querySelector('.eo-top-t')),sub:tx(c.querySelector('.eq-sub')),tarde:!!c.querySelector('.eq-sub b'),
       s:[...c.querySelectorAll('.eq-s')].map(s=>[s.className.replace('eq-s ',''),tx(s.querySelector('.eq-n')),tx(s.querySelector('.eq-t b')),tx(s.querySelector('.eq-d')),s.dataset.k])}))};});

 const db=base();const {ctx,p}=await contexto({width:1536,height:864},db);
 T.menu=await p.evaluate(()=>[...document.querySelectorAll('.gpp-nav .gpp-nav-item')].slice(0,5).map(x=>x.dataset.s));
 db.gets.length=0;await entrar(p);
 T.v=await ver(p);
 T.pedidos=db.gets.slice();
 // a lista de cima não muda quando se volta a ler (atualização silenciosa)
 db.gets.length=0;db.reg.negocio_historico.v1='2026-10-21T09:00:00+00:00';
 await p.evaluate(()=>atualizarDadosSilencioso());await p.waitForTimeout(900);
 T.depois={v:await ver(p),pediu:db.gets.filter(x=>/^negocio_historico\?autor_id=eq\.v1&/.test(x)).length};
 db.reg.negocio_historico.v1='2026-10-13T10:00:00+00:00';
 // ---------- 4) tocar num sinal abre a individual no ponto certo
 const abrir=async(sel)=>{await entrar(p);await p.click(sel);await p.waitForTimeout(1800);
   return p.evaluate(()=>{const c=document.querySelector('#app .content'),f=document.activeElement,h=S.indVend;const el=k=>document.getElementById('reu-h-'+k);
     return{sec:S.gppSec,aba:S.reuAba,vend:S.indVend,foco:f&&f.id||f&&f.tagName,rolou:c?Math.round(c.scrollTop):0,pendente:S.indIr||null,
       topo:f&&f.closest('.reu-bloco')?Math.round(f.closest('.reu-bloco').getBoundingClientRect().top-c.getBoundingClientRect().top):null};});};
 T.irCart=await abrir('.eq-card:nth-child(1) .eq-s[data-k="ind-cart"]');
 T.irComp=await abrir('.eq-card:nth-child(1) .eq-s[data-k="ind-comp"]');
 await entrar(p);await p.click('.eq-card .btn[aria-label="Abrir a individual de Rui Costa"]');await p.waitForTimeout(1800);
 T.irRui=await p.evaluate(()=>({sec:S.gppSec,vend:S.indVend,rolou:Math.round(document.querySelector('#app .content').scrollTop),t:(document.querySelector('.reu-t')||{}).textContent}));
 await ctx.close();

 // ---------- 5) uma leitura falha; antes do SQL das individuais
 const dbF=base();dbF.falha='documentos_emitidos';dbF.semSql=true;const f=await contexto({width:1536,height:864},dbF);await entrar(f.p);T.falha=await ver(f.p);
 const n=dbF.gets.length;await f.p.waitForTimeout(1500);T.semCiclo=dbF.gets.length-n;
 await f.ctx.close();
 // a página desenhada sem ter passado pelo menu (recarga com o ecrã aberto) lê os dados uma vez
 const dbR=base();const rr=await contexto({width:1536,height:864},dbR);await rr.p.evaluate(()=>{S.screen='dashboard';S.gppSec='equipa';S.eqDados=null;render();});await rr.p.waitForTimeout(1500);
 T.recarga=await ver(rr.p);T.recargaPedidos=dbR.gets.filter(x=>/^negocio_historico\?autor_id=eq\.v1&/.test(x)).length;await rr.ctx.close();

 // ---------- 6) telemóvel, larguras, acessibilidade
 const m=await contexto({width:390,height:844},base());await m.p.evaluate(()=>{S.screen='dashboard';S.gppSec='home';render();});await m.p.waitForTimeout(300);
 await m.p.click('[data-action="gpp-mais"]');await m.p.waitForTimeout(400);await m.p.click('.gpp-sheet-item[data-s="equipa"]');await m.p.waitForTimeout(1500);
 const largura=pg=>pg.evaluate(()=>{const W=document.documentElement.clientWidth;const fora=[...document.querySelectorAll('.eq-pg *')].filter(e=>e.getClientRects().length&&!e.closest('.sr-only')&&!e.classList.contains('sr-only')&&e.getBoundingClientRect().right>W+1).map(e=>e.className||e.tagName).slice(0,6);
   return{ok:document.documentElement.scrollWidth<=W,fora,n:document.querySelectorAll('.eq-card').length,alta:document.documentElement.scrollHeight>window.innerHeight};});
 T.tel=await largura(m.p);await m.ctx.close();
 const g=await contexto({width:1280,height:720},base());await entrar(g.p);
 T.larg=[];for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]]){await g.p.setViewportSize({width:w,height:h});await g.p.waitForTimeout(500);
   T.larg.push(Object.assign(await largura(g.p),await g.p.evaluate(()=>{const pg=document.querySelector('.eq-pg'),c=[...document.querySelectorAll('.eq-card')].map(x=>x.getBoundingClientRect());
     return{sobra:Math.round(pg.getBoundingClientRect().right-20-Math.max(...c.map(x=>x.right))),colunas:new Set(c.map(x=>Math.round(x.left))).size};}),{w}));}
 await g.ctx.close();
 const a=await contexto({width:1440,height:1000},base());await entrar(a.p);await a.p.click('.eq-pg details.eo-nota summary');await a.p.waitForTimeout(300);
 T.a11y=[await auditar(a.p,'.eq-pg',SEL)];
 await a.p.hover('.eq-s.al');T.a11y.push(await auditar(a.p,'.eq-pg',['.eq-s.al:hover .eq-d','.eq-s.al:hover .eq-n']));
 await a.p.evaluate(()=>{temaAplicar('escuro');render();});await a.p.waitForTimeout(400);T.a11y.push(await auditar(a.p,'.eq-pg',SEL));
 await a.p.evaluate(()=>temaAplicar('claro'));await a.ctx.close();

 // ---------- 7) o vendedor não tem a página
 const v=await contexto({width:1440,height:1000},base(),'v1');await v.p.waitForTimeout(600);
 T.vend=await v.p.evaluate(()=>({item:document.querySelectorAll('[data-s="equipa"]').length,html:typeof equipaView==='function'?equipaView():'?'}));
 await v.ctx.close();

 if(process.env.DEPURAR)console.log(JSON.stringify(T,null,1),erros,dialogos);
 const J=JSON.stringify,C=T.v.cartoes,de=n=>C.find(c=>c.nome===n)||{s:[[],[],[],[],[]]};
 const F=de('Felipe Gomes'),Ru=de('Rui Costa'),An=de('Ana Reis'),Ze=de('Zé Novo');
 const linha=(c,i)=>c.s[i]||[];
 const ok={
  'menu: «Equipa» no Diário, a seguir à Reunião semanal':J(T.menu.slice(0,4))===J(['home','atratar','reuniao','equipa']),
  'um cartão por vendedor, o que pede mais atenção primeiro':J(C.map(c=>c.nome))===J(['Felipe Gomes','Ana Reis','Zé Novo','Rui Costa'])&&T.v.titulo==='Equipa'&&T.v.nota,
  'cinco sinais por cartão, sempre pela mesma ordem':C.every(c=>J(c.s.map(s=>s[4]))===J(['ind-funil','ind-funil','ind-cart','ind-comp','ind-desde'])),
  'última individual e quantos sinais há a ver':F.sub==='Última individual há 3 dias · 5 de 5 sinais a ver'&&!F.tarde&&Ru.sub==='Última individual há 14 dias · 2 de 5 sinais a ver'&&Ru.tarde&&An.sub==='Ainda sem individual · 1 de 5 sinais a ver'&&An.tarde,
  'contactos vencidos: quentes primeiro, com o atraso de cada um; só os de hoje ficam a âmbar':linha(F,0)[0]==='al'&&linha(F,0)[1]==='3'&&linha(F,0)[3]==='Cliente Lambda (Quente, há 11 dias) · Cliente Mu (Morno, hoje) · Cliente Ipsilon (Frio, sem próximo contacto)'&&J(linha(Ru,0).slice(0,2))===J(['am','1'])&&linha(Ru,0)[3]==='Cliente Delta (Morno, hoje)'&&J(linha(An,0).slice(0,2))===J(['ok','0'])&&linha(An,0)[3]==='Nada por contactar.',
  'parados: só Quentes e Mornos há 7 dias ou mais, sem repetir os vencidos':J(linha(F,1).slice(0,2))===J(['am','2'])&&linha(F,1)[3]==='Cliente Pi (Quente, 9 dias) · Cliente Ro (Morno, 8 dias)'&&J(linha(Ru,1).slice(0,2))===J(['ok','0'])&&linha(Ru,1)[3]==='Nenhum.',
  'motas do mês: quantas de quantas, o que falta, e vermelho se o mês já passou':J(linha(F,2).slice(0,2))===J(['al','3de 4'])&&linha(F,2)[3]==='documentos em 2 · Bizagi em 1 · chassis em 1 · data de entrega em 1 · pagamento em 1'&&J(linha(Ru,2).slice(0,2))===J(['am','1de 1'])&&linha(Ru,2)[3]==='documentos em 1'&&
    J(linha(An,2).slice(0,2))===J(['ok','0'])&&linha(An,2)[3]==='Sem motas em Carteira para este mês.',
  'compromissos: os dele (individual e equipa), com o fora de prazo à frente':J(linha(F,3).slice(0,2))===J(['al','3'])&&linha(F,3)[3]==='1 fora de prazo · era até 17/10: Fechar a data de entrega do Cliente Eta'&&J(linha(Ru,3).slice(0,2))===J(['ok','1'])&&linha(Ru,3)[3]==='até 27/10: Fechar a EOT do Cliente Beta'&&linha(An,3)[3]==='Nenhum em aberto.',
  'dias sem registar: o registo mais recente de todas as tabelas e os dias da escala':J(linha(F,4).slice(0,2))===J(['am','3'])&&linha(F,4)[3]==='Último registo a 16/10 (há 5 dias).'&&J(linha(Ru,4).slice(0,2))===J(['ok','0'])&&linha(Ru,4)[3]==='Registou ontem.',
  'sem escala conta de segunda a sábado; quem nunca registou fica a vermelho':J(linha(An,4).slice(0,2))===J(['al','5'])&&linha(An,4)[3]==='Último registo a 14/10 (há 7 dias).'&&J(linha(Ze,4).slice(0,2))===J(['al','—'])&&linha(Ze,4)[3]==='Nunca registou nada.',
  'pede um só registo por tabela e vendedor, e os ficheiros só das motas do mês':['negocio_historico\\?autor_id','eot_historico\\?autor_id','documentos_carregados\\?criado_por','documentos_emitidos\\?criado_por','fichas_margem\\?updated_by'].every(x=>T.pedidos.filter(u=>new RegExp('^'+x+'=eq\\.v\\d&select=\\w+&order=\\w+\\.desc&limit=1$').test(u)).length===4)&&
    J(T.pedidos.filter(u=>/^documentos_carregados\?negocio_id=in/.test(u)))===J(['documentos_carregados?negocio_id=in.(111,122,110,121,201)&select=negocio_id,tipo'])&&T.pedidos.filter(u=>/^escala\?dia=gte\.2026-09-20&dia=lt\.2026-10-21/.test(u)).length===1,
  'a atualização silenciosa volta a ler':T.depois.pediu===1&&J((T.depois.v.cartoes.find(c=>c.nome==='Felipe Gomes')||{s:[[],[],[],[],[]]}).s[4].slice(0,2))===J(['ok','0']),
  'tocar num sinal abre a individual dessa pessoa no ponto certo':T.irCart.sec==='reuniao'&&T.irCart.aba==='ind'&&T.irCart.vend==='v1'&&T.irCart.foco==='reu-h-ind-cart'&&T.irCart.rolou>100&&Math.abs(T.irCart.topo)<40&&!T.irCart.pendente&&
    T.irComp.foco==='reu-h-ind-comp'&&T.irComp.vend==='v1'&&!T.irComp.pendente,
  '«Abrir individual» abre no topo':T.irRui.sec==='reuniao'&&T.irRui.vend==='v2'&&T.irRui.rolou<5&&T.irRui.t==='Reunião individual',
  'uma leitura que falha diz-se, sem ecrã partido nem pedidos em ciclo':T.falha.cartoes.length===4&&T.falha.cartoes.every(c=>c.s[4][0]==='na'&&c.s[4][1]==='?'&&c.s[4][3]==='Não consegui ler o último registo.')&&T.semCiclo===0,
  'antes do SQL das individuais a página funciona na mesma':T.falha.cartoes.every(c=>c.s.length===5)&&T.falha.cartoes.every(c=>/^Ainda sem individual|^Última individual/.test(c.sub)),
  'desenhada sem passar pelo menu, lê uma vez':T.recarga.cartoes.length===4&&T.recarga.cartoes[0].s[4][1]==='3'&&T.recargaPedidos===1,
  'telemóvel: entra pelo «Mais», sem scroll lateral, nada cortado e a página não estica para lá do ecrã':T.tel.ok&&!T.tel.fora.length&&!T.tel.alta&&T.tel.n===4,
  '1280, 1920 e 2560: os cartões ocupam a largura':T.larg.length===3&&T.larg.every(x=>x.ok&&!x.fora.length&&x.sobra<=2&&x.colunas>=2),
  'acessibilidade (claro, escuro e linha apontada): axe sem violações e contraste medido certo':T.a11y.every(x=>!x.axe.length&&!x.contraste.length)&&T.a11y[0].medidos>40&&T.a11y[1].medidos===2&&T.a11y[2].medidos>40,
  'o vendedor não tem a página':T.vend.item===0&&T.vend.html==='',
  'sem erros JS nem perguntas':!erros.length&&dialogos.length===0};
 let falhas=0;for(const [k,val] of Object.entries(ok)){console.log((val?'✓ ':'✗ ')+k);if(!val)falhas++;}
 if(falhas&&!process.env.DEPURAR)console.log(erros.slice(0,5),'(DEPURAR=1 mostra os dados lidos)');
 console.log(falhas?`FALHOU (${falhas})`:'Página Equipa correta');await b.close();srv.close();process.exit(falhas?1:0);})();
