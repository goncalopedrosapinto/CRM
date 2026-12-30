// Demos, Comissões, Os meus prémios e As minhas comissões (vendedor) no desenho por tópicos (22/12/2026), parte 2 do grupo «stock e números» (Onda 3b).
// Cada ecrã usa o desenho das listas e das EOTs: cabeçalho com título e botões, a barra do mês, os números em mosaicos, cada tabela ou lista num cartão
// com ícone e etiqueta, e a explicação numa nota «Como se lê» que fica fechada. Só mudou a apresentação: as contas, os campos de escrever, os botões, o PDF e o CSV
// são os de sempre (os testes comissao_fixa, premios_esquema e premios_empresa seguram-nos; este confirma o desenho e o que mais pesa).
// Dia fixo (22/12/2026). Dados fictícios.
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],alertas=[];
 const HOJE=new Date('2026-12-22T12:00:00');
 const d=n=>{const x=new Date(HOJE);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
 // ---- negócios: retail de dezembro (v1: 3 motas; v2: 2 motas, uma por lançar e uma com margem negativa), 3 fora de comissão e 1 de novembro
 const R=(id,v,extra)=>Object.assign({id,vendedor_id:v,status:'Retail',id_cliente:'Cliente '+id,model:'R 1300 GS',version:'',type:'MN',mes1:'2026/12',pvp:24500,neg:d(id*3),col_298:d(3),mat:'AA-'+String(id).padStart(2,'0')+'-ZZ'},extra||{});
 const recs=[R(5,'v1',{col_298:d(5),model:'R 1300 GS'}),R(13,'v1',{type:'MD',col_298:d(4),model:'F 900 XR',mat:'MD-13-MD'}),R(14,'v1',{type:'MU',col_298:d(6),model:'R 1200 GS',mat:'DD-44-DD',pvp:11000}),
  R(8,'v2',{col_298:d(9),mat:'BB-08-BB'}),R(10,'v2',{type:'MU',col_298:d(2),model:'F 900 R',mat:'CC-22-CC',pvp:9500}),
  R(11,'v2',{type:'MU',venda_direta:true,id_cliente:'Comércio Teste',col_298:d(3),mat:'VD-11-VD'}),R(17,'v2',{automatricula:true,col_298:d(2),mat:'GG-77-GG'}),R(18,null,{type:'MU',col_298:d(3),mat:'HH-88-HH'}),
  R(16,'v1',{col_298:d(40),mat:'FF-66-FF'})];
 const margens={'5':{negocio_id:5,margem:900},'10':{negocio_id:10,margem:-250},'14':{negocio_id:14,margem:1200,comissao_fixa:150},'16':{negocio_id:16,margem:700}};
 const equip=[{id:1,data:d(3),wip:'W1001',fatura:'F-4001',artigo:'7622001',descricao:'Capacete System 7 Carbon',qtd:1,custo:400,venda:699,campanha:'',vendedor_id:'v1',estado_stock:null},
  {id:2,data:d(5),wip:'W1002',fatura:'F-4002',artigo:'7622002',descricao:'Casaco Rallye Pro',qtd:1,custo:300,venda:520,campanha:'dress',vendedor_id:'v1',estado_stock:'morto'},
  {id:3,data:d(8),wip:'W1003',fatura:'F-4003',artigo:'7622003',descricao:'Luvas Urban GTX',qtd:2,custo:60,venda:95,campanha:'artmes',vendedor_id:'v2',estado_stock:'moribundo'},
  {id:4,data:d(2),wip:'W1004',fatura:'F-4004',artigo:'7622004',descricao:'T-shirt Motorrad Logo',qtd:3,custo:20,venda:45,campanha:'',vendedor_id:'a1',estado_stock:null},
  {id:5,data:d(40),wip:'W0901',fatura:'F-3901',artigo:'7622005',descricao:'Botas Tourer',qtd:1,custo:150,venda:260,campanha:'',vendedor_id:'v1',estado_stock:null}];
 // ---- demos (norma): 14 linhas; 6 matriculadas (3 já passaram dos 4 meses, 1 perto), 2 encomendadas e 6 em falta
 const MOD=['R 1300 GS','R 1250 GS','F 900 GS','F 900 XR','S 1000 XR','R 18','R 12 nineT','C 400 GT','K 1600 GT','R 1300 RT','F 800 GS','CE 04','R 1250 RT','G 310 GS'];
 const nm=(i,o)=>Object.assign({id:i,ordem:i,modelo:MOD[i-1],estado:'Em falta',matricula:'',chassi:'',encomenda:'',data_matricula:null,kms:null,pvp:null,preco:null,vendida:false,maxterauto:false,tem_seguro:false,obs:''},o);
 const norma=[nm(1,{estado:'Matriculada',matricula:'AA-10-BB',chassi:'WB10A0000N000001',data_matricula:d(150),kms:3200,pvp:24500,preco:21900,maxterauto:true,tem_seguro:true,obs:'Em parque, cor Racing Blue'}),
  nm(2,{estado:'Matriculada',matricula:'BB-20-CC',data_matricula:d(230),kms:1800,pvp:21000,preco:18900,maxterauto:true}),
  nm(3,{estado:'Matriculada',matricula:'CC-30-DD',data_matricula:d(100),kms:5200,pvp:17500,preco:15900,tem_seguro:true,obs:'Atribuída ao Victor'}),
  nm(4,{estado:'Matriculada',matricula:'DD-40-EE',data_matricula:d(60),kms:7100,pvp:13500,preco:11900,vendida:true,maxterauto:true,encomenda:'Proposta Nº 4405'}),
  nm(5,{estado:'Encomendada',encomenda:'Proposta Nº 4410 / VIN WB10…'}),nm(6,{estado:'Encomendada',encomenda:'Proposta Nº 4411'}),nm(7,{}),
  nm(8,{estado:'Matriculada',matricula:'EE-80-FF',data_matricula:d(20),kms:900,pvp:9900,preco:8800,maxterauto:true}),nm(9,{}),
  nm(10,{estado:'Matriculada',matricula:'FF-10-GG',data_matricula:d(130),kms:2900,pvp:23900,preco:20900}),nm(11,{}),nm(12,{}),nm(13,{}),nm(14,{})];
 // ---- prémios: o esquema da marca (condições fictícias) e três meses preenchidos
 const esquema={ref:400,base:1000,subFerias:true,subNatal:false,valido:'Condições fictícias de teste.',qtd:{lim:[0.9,1,1.1],vn:[0.05,0.08,0.11],vo:[0.03,0.05,0.07]},marg:{passo:0.01,vn:[0.04,0.06,0.08],vo:[0.02,0.03,0.04]},fin:{lim:[0.9,1,1.1],vn:[0.04,0.06,0.08],vo:[0.02,0.03,0.04]},
  bm:{lim:[0.9,1,1.1],obj:[0.1,0.2,0.3],demo:[0,0.1],enc:[0,0.05,0.15]},media:{lim:[5,6,7],val:[0.04,0.08,0.12]},
  pen:{ccgo:{abaixo:1,apartir:2,neg:-0.1,pos:0.1},stock:{neg:-0.05,pos:0.05},consent:{abaixo:0.2,acima:0.5,neg:-0.1,pos:0.1},voc:{neg:-0.1,pos:0.1},leads:{abaixo:0.1,apartir:0.12,neg:-0.1,pos:0.1},ret:{lim:0.28,neg:-0.1,pos:0.1}},ficheiro:'esq.xlsx',importado_em:'2026-12-01T09:00:00Z'};
 const premios={esquema,'2026/10':{fvn_o:10,fvn_r:11,fvo_o:3,fvo_r:3,mvn_o:5,mvn_r:5.8,mvn_to:5,mvn_tr:5.4,mvo_o:4,mvo_r:4,rvn_o:1500,rvn_r:1700,bm_norma:'Sim',bm_obj:105,bm_demo:'Sim',bm_enc:'Sim',media:6.2,ccgo:1.5,stk365:0,stk180:1,consent:55,voc:10.5,voc_nac:10,leads:13,ret:30},
  '2026/11':{fvn_o:10,fvn_r:9,fvo_o:3,fvo_r:4,mvn_o:5,mvn_r:4.2,bm_norma:'Sim',bm_obj:88,bm_demo:'Não',bm_enc:'Sim',media:5.1,ccgo:0.6,consent:18,leads:9},
  '2026/12':{fvn_o:12,fvn_r:8,fvo_o:3,fvo_r:2,mvn_o:5,mvn_r:5,bm_norma:'Sim',media:5.5,ccgo:2.2,consent:51,fe_ccgo:1.6,fe_consent:30}};

 const preparar=async(vw,vh,papel)=>{const ctx=await b.newContext({viewport:{width:vw,height:vh}});await ctx.clock.setFixedTime(HOJE);const p=await ctx.newPage();
   p.on('pageerror',e=>erros.push(e.message));p.on('dialog',x=>{alertas.push(x.message());x.dismiss();});
   await p.route('**/*',r=>{if(r.request().url().startsWith('file:'))return r.continue();return r.fulfill({status:200,contentType:'application/json',body:'[]'});});
   await p.goto('file://'+FILE);await p.waitForTimeout(500);
   await p.evaluate(([recs,margens,equip,norma,premios,papel])=>{S.token='t';
     const chefe=papel==='chefe';
     S.me=chefe?{id:'c1',nome:'Chefe',role:'admin',linha:'motorrad',areas:[]}:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad'};
     S.team=[{id:'c1',nome:'Chefe',role:'admin'},{id:'v1',nome:'Vera Vendas',role:'vendedor'},{id:'v2',nome:'Victor Valente',role:'vendedor'}];
     S.records=chefe?recs:recs.filter(r=>r.vendedor_id==='v1');S.loading=false;S.dashMes='2026/12';S.perTipo='mes';
     S.margens=margens;S.margensErr='';S.equip=chefe?equip:equip.filter(l=>l.vendedor_id==='v1');S.equipErr='';S.assessores=chefe?[{id:'a1',nome:'Artur Assessor',role:'assessor'}]:[];S.comFecho={};S.comFechoErr='';
     S.norma=norma;S.premiosMes=premios;S.premiosMesErr='';},[recs,margens,equip,norma,premios,papel]);
   return {p,ctx};};
 const ir=async(p,js)=>{await p.evaluate(`(${js})()`);await p.waitForTimeout(350);};
 const R0='S.eoNotas={};S.pdfMenu=false;S.eqColarAberto=null;S.pedAutOpen=false;S.pedAutSel={};S.normaAberta=null;S.comFecho={};S.perTipo="mes";S.dashMes="2026/12";';
 const sec=(s,extra)=>`()=>{${R0}S.screen="dashboard";S.gppSec="${s}";${extra||''}render();}`;
 const ok={};const T=(k,v)=>{ok[k]=!!v;};const dep=(k,o)=>{if(process.env.DEPURAR)console.log('  ·',k,JSON.stringify(o));};
 const pag=p=>p.evaluate(()=>{const dd=document.documentElement,c=document.querySelector('#app .content'),g=c&&c.querySelector('.eo-page');return {sw:Math.max(dd.scrollWidth,c?c.scrollWidth:0),iw:innerWidth,gr:g?Math.round(g.getBoundingClientRect().right):0};});
 const bx=`const bx=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),b:Math.round(r.bottom),r:Math.round(r.right)};};const tx=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';`;
 const medir=p=>p.evaluate(`(()=>{${bx}
   const ct=document.querySelector('#app .content');const pgs=ct?[...ct.querySelectorAll('.eo-page')]:[];const pg=pgs[0];if(!pg)return {pg:false,n:0};
   const par=pg.parentElement,cs=getComputedStyle(par);
   return {pg:true,n:pgs.length,cls:pg.className,box:bx(pg),disp:Math.round(par.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)),
     titulo:tx(pg.querySelector('.eo-h')),sub:tx(pg.querySelector('.eo-h-s')),acoes:[...pg.querySelectorAll('.eo-head-a [data-action]')].map(x=>x.dataset.action),
     notas:[...pg.querySelectorAll('details.eo-nota')].map(e=>({id:e.dataset.nota,t:tx(e.querySelector('summary')),aberta:e.open}))};})()`);
 const larguraCerta=M=>M.pg&&Math.abs(M.box.w-M.disp)<=2;
 // um cartão do desenho: título, etiqueta, ícone, direita e corpo sem enchimento
 const cartao=`const cart=c=>c?{t:tx(c.querySelector('.eo-top-t')),tag:tx(c.querySelector('.eo-top-d .eo-tag')),dir:tx(c.querySelector('.eo-top-d')),ico:!!c.querySelector('.eo-top-h svg')||!!c.querySelector('.eo-top-h .vtag'),b0:!!c.querySelector('.eo-top-b.eo-b0'),box:bx(c)}:null;`;

 try{
 // ============ computador (1536×864, o ThinkPad a 125 %), o chefe ============
 let {p,ctx}=await preparar(1536,864,'chefe');

 // ---------- Demos ----------
 await ir(p,sec('demos'));
 let M=await medir(p);
 const e1=await p.evaluate(`(()=>{${bx}${cartao}
   const pg=document.querySelector('#app .content .eo-page');const prog=pg.querySelector('section.nd-prog'),lis=pg.querySelector('section.nd-lista');
   const leg=lis&&lis.querySelector('.ndemo-legend'),r1=lis&&lis.querySelector('.ndemo');
   const kids=[...pg.children].map(e=>e.className.split(' ')[0]+(e.matches('section')?'/'+(e.className.match(/nd-\\w+/)||[''])[0]:''));
   return {prog:cart(prog),score:tx(prog.querySelector('.eo-top-d .norma-score')),scoreCls:prog.querySelector('.norma-score').className,
     s:tx(prog.querySelector('.norma-s')),barra:prog.querySelectorAll('.norma-bar > div').length,leg:[...prog.querySelectorAll('.norma-leg > span')].map(tx),
     msgs:[...prog.querySelectorAll('.norma-nok,.norma-ok,.norma-warn2')].map(x=>x.className.replace(/\\s+/g,'.')+': '+tx(x)),insl:prog.querySelectorAll('.eo-top-b [style*="margin"]').length,
     lista:cart(lis),listaTab:lis?lis.classList.contains('eo-tabela'):false,listaClip:lis?getComputedStyle(lis).overflow:'',linhas:lis?lis.querySelectorAll('.ndemo').length:0,cabs:lis?lis.querySelectorAll('.ndemo-head[data-action="norma-abrir"]').length:0,abertas:lis?lis.querySelectorAll('.ndemo.open').length:0,
     legenda:leg?[...leg.children].map(tx):[],legY:leg?bx(leg).y:0,hdrB:lis?bx(lis.querySelector('.eo-top-h')).b:0,
     alinha:leg&&r1?[1,2,3,4].map(i=>Math.abs(bx(leg.children[i]).x-bx([r1.querySelector('.ndemo-modelo'),r1.querySelector('.ndemo-atual'),r1.querySelector('.ndemo-futura'),r1.querySelector('.ndemo-obs')][i-1]).x)):[],
     botoes:[...pg.querySelectorAll('.eo-head-a [data-action]')].map(x=>x.dataset.action),dots:lis?lis.querySelectorAll('.ndemo-dot').length:0,vendida:lis?lis.querySelectorAll('.ndemo-vend.on').length:0,
     ordem:kids.join(',')};})()`);
 dep('demos',{t:M.titulo,sub:M.sub,cls:M.cls,box:M.box,disp:M.disp,e1});
 T('Demos: página do desenho por tópicos (nd-pg), só uma, à largura toda do ecrã (sem limite fixo), com o título «Demos» e os dois botões de sempre (pedido de autorização e PDF)',larguraCerta(M)&&M.n===1&&/\bnd-pg\b/.test(M.cls)&&M.titulo==='Demos'&&e1.botoes.join()==='ped-aut-abrir,norma-pdf');
 T('Demos: o programa é um cartão «Programa de Demos · coluna M» com ícone e a pontuação «6/14» (a vermelho, ainda não cumpre) à direita do título',!!e1.prog&&e1.prog.t==='Programa de Demos · coluna M'&&e1.prog.ico&&e1.score==='6/14'&&/\bbad\b/.test(e1.scoreCls));
 T('Demos: o cartão do programa tem a frase da obrigação (14 demos), a barra de 3 faixas e a legenda «Matriculadas 6 · Encomendadas 2 · Em falta 6»',/Obrigatório: 14 demos matriculadas/.test(e1.s)&&e1.barra===3&&e1.leg.join('|')==='Matriculadas 6|Encomendadas 2|Em falta 6');
 T('Demos: as mensagens do programa (faltam 6 para o mínimo, 3 demos para lá dos 4 meses, 1 a menos de 30 dias dos 4 meses, 1 a menos de 30 dias dos 8 meses) continuam todas e sem margens escritas à mão',e1.msgs.length===4&&/norma-nok: .*Faltam 6 para o mínimo/.test(e1.msgs.join('\n'))&&/norma-nok: .*3 demos já passou dos 4 meses/.test(e1.msgs.join('\n'))&&/norma-warn2.*1 demo a menos de 30 dias dos 4 meses/.test(e1.msgs.join('\n'))&&/8 meses/.test(e1.msgs.join('\n'))&&e1.insl===0);
 T('Demos: a lista é um cartão «Demonstradores» com a etiqueta «14», sem enchimento (as linhas encostam às bordas e o cartão corta-lhes os cantos), por baixo do programa',!!e1.lista&&e1.lista.t==='Demonstradores'&&e1.lista.tag==='14'&&e1.lista.ico&&e1.lista.b0&&e1.listaTab&&e1.listaClip==='hidden'&&e1.prog.box.y<e1.lista.box.y&&/nd-prog,.*nd-lista/.test(e1.ordem));
 T('Demos: a lista tem as 14 linhas, cada uma com o seu ponto de estado, e a legenda das colunas (Modelo, Atual, Futura, Obs, Preço demo, Maxt., Seguro) por baixo do título do cartão',e1.linhas===14&&e1.cabs===14&&e1.dots===14&&e1.legenda.join('|')==='|Modelo|Atual|Futura (associar)|Obs|Preço demo|Maxt.|Seguro|'&&e1.legY>=e1.hdrB-1);
 T('Demos: as colunas da legenda ficam por cima das da linha (Modelo, Atual, Futura e Obs alinham ao pixel)',e1.alinha.length===4&&e1.alinha.every(v=>v<=2));
 T('Demos: nenhuma linha vem aberta e só uma demo vem marcada como vendida',e1.abertas===0&&e1.vendida===1);
 // teclado: a linha tem botões lá dentro, por isso o botão de abrir é o nome do modelo (não a linha toda)
 const kb=await p.evaluate(`(()=>{${bx}const l=document.querySelector('section.nd-lista');const cab=[...l.querySelectorAll('.ndemo-head')];const nm=[...l.querySelectorAll('.ndemo-mnome')];const v=[...l.querySelectorAll('.ndemo-vend')];
   return {kbd:cab.every(h=>h.dataset.kbd==='filho'),cabBtn:cab.filter(h=>h.getAttribute('role')==='button').length,nm:nm.length,nmBtn:nm.filter(x=>x.getAttribute('role')==='button'&&x.tabIndex===0).length,lb:nm[0].getAttribute('aria-label'),ex:nm[0].getAttribute('aria-expanded'),
     aninhado:cab.some(h=>h.querySelector('[role="button"] button,button [role="button"]')),vend:v.map(x=>bx(x)).every(b=>b.w>=24&&b.h>=24),pilula:bx(l.querySelector('.ndemo-vend.on')).h>=24,
     caixa:getComputedStyle(v[0],'::before').width};})()`);
 dep('teclado',kb);
 T('Demos: a linha de cada demo já não é um botão com botões lá dentro: o botão de abrir é o nome do modelo («Abrir a ficha de R 1300 GS», fechado), os botões «vendida», Maxt. e Seguro são irmãos dele',kb.kbd&&kb.cabBtn===0&&kb.nm===14&&kb.nmBtn===14&&kb.lb==='Abrir a ficha de R 1300 GS'&&kb.ex==='false'&&!kb.aninhado);
 T('Demos: o botão «vendida» tem 24 px (alvo mínimo do WCAG 2.2) e a caixa continua com 15 px; marcada, a etiqueta «✓ vendida» também tem pelo menos 24 px de altura',kb.vend&&kb.pilula&&kb.caixa==='15px');
 await p.focus('.ndemo-head[data-id="1"] .ndemo-mnome');await p.keyboard.press('Enter');await p.waitForTimeout(350);
 T('Demos: com o teclado, Enter no nome do modelo abre a ficha («Fechar a ficha de R 1300 GS») e outro Enter fecha-a',await p.evaluate(()=>{const n=document.querySelector('.ndemo-head[data-id="1"] .ndemo-mnome');return document.querySelectorAll('.ndemo.open').length===1&&n.getAttribute('aria-expanded')==='true'&&n.getAttribute('aria-label')==='Fechar a ficha de R 1300 GS';})&&await (async()=>{await p.focus('.ndemo-head[data-id="1"] .ndemo-mnome');await p.keyboard.press('Enter');await p.waitForTimeout(350);return p.evaluate(()=>document.querySelectorAll('.ndemo.open').length===0);})());
 // abrir a ficha de uma demo
 await p.click('.ndemo-head[data-id="1"] .ndemo-modelo');await p.waitForTimeout(350);
 const f1=await p.evaluate(`(()=>{${bx}const o=[...document.querySelectorAll('.ndemo.open')];const fi=o[0]&&o[0].querySelector('.ndemo-ficha');
   return {n:o.length,campos:fi?[...fi.querySelectorAll('[data-norma-f]')].map(x=>x.dataset.normaF):[],estado:fi?fi.querySelector('select[data-norma-f="estado"]').value:'',mat:fi?fi.querySelector('[data-norma-f="matricula"]').value:'',
     q4:fi?[...fi.querySelectorAll('.norma-4m')].map(tx):[],seg:fi?!!fi.querySelector('.norma-sub-seg'):false,dentro:fi?bx(fi).r<=bx(fi.closest('section')).r:false,chev:o[0]?tx(o[0].querySelector('.ndemo-chev')):''};})()`);
 dep('ficha',f1);
 T('Demos: clicar numa demo abre a ficha por baixo dela (estado, matrícula, chassis, futura, data de matrícula, km, PVP, preço, observações) com os avisos dos 4 e dos 8 meses e o do seguro, tudo dentro do cartão',f1.n===1&&f1.campos.join()==='estado,matricula,chassi,encomenda,data_matricula,kms,pvp,preco,obs'&&f1.estado==='Matriculada'&&f1.mat==='AA-10-BB'&&f1.q4.length===2&&/4 meses: passou há/.test(f1.q4[0])&&/8 meses/.test(f1.q4[1])&&f1.seg&&f1.dentro&&f1.chev==='▾');
 await p.click('.ndemo-head[data-id="1"] .ndemo-modelo');await p.waitForTimeout(300);
 T('Demos: clicar outra vez fecha a ficha',await p.evaluate(()=>document.querySelectorAll('.ndemo.open').length===0));
 // pedido de autorização
 await p.click('[data-action="ped-aut-abrir"]');await p.waitForTimeout(350);
 const pa=await p.evaluate(`(()=>{${bx}${cartao}const pg=document.querySelector('#app .content .eo-page');const c=pg.querySelector('section.nd-pedido');
   const kids=[...pg.children].map(e=>(e.className.match(/nd-\\w+/)||[''])[0]).filter(Boolean);
   return {c:cart(c),linhas:c?c.querySelectorAll('.pa-row').length:0,primeira:c?tx(c.querySelector('.pa-row .pa-mod')):'',fechar:c?!!c.querySelector('.eo-top-d [data-action="ped-aut-fechar"]'):false,vazio:c?tx(c.querySelector('.pa-vazio')):'',sub:c?tx(c.querySelector('.pa-sub')):'',ordem:kids.join(','),velho:pg.querySelectorAll('.pa-card').length};})()`);
 dep('pedido',pa);
 T('Demos: «Pedido autorização demonstrador» abre um cartão «Que demonstradores queres pedir para matricular?» entre o programa e a lista, com «Fechar ✕» no canto, as 14 demos (as vendidas primeiro) e a dica de escolher pelo menos uma',!!pa.c&&/^Que demonstradores queres pedir/.test(pa.c.t)&&pa.fechar&&pa.linhas===14&&/F 900 XR/.test(pa.primeira)&&/vendida/.test(pa.primeira)&&/Escolhe pelo menos um demonstrador/.test(pa.vazio)&&pa.ordem==='nd-prog,nd-pedido,nd-lista'&&pa.velho===0);
 const chk=await p.evaluate(()=>[...document.querySelectorAll('section.nd-pedido .pa-chk')].map(b=>(b.getAttribute('aria-label')||'')+'|'+b.getAttribute('aria-pressed')));
 T('Demos: no pedido, cada caixa de escolher tem nome («Escolher F 900 XR») e diz se está carregada (aria-pressed)',chk.length===14&&chk.every(x=>/^Escolher .+\|false$/.test(x))&&chk[0]==='Escolher F 900 XR|false');
 await p.click('.pa-row .pa-info');await p.waitForTimeout(350);
 const pa2=await p.evaluate(`(()=>{const c=document.querySelector('section.nd-pedido');const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';
   return {on:c.querySelectorAll('.pa-row.on').length,prev:t(c.querySelector('.pa-prev')),acts:[...c.querySelectorAll('.pa-acts [data-action]')].map(x=>x.dataset.action+':'+t(x)),mot:!!c.querySelector('select[data-ped-motivo]'),vazio:!!c.querySelector('.pa-vazio')};})()`);
 dep('pedido2',pa2);
 T('Demos: depois de escolher, a caixa fica carregada (aria-pressed «true»)',await p.evaluate(()=>{const b=document.querySelector('section.nd-pedido .pa-row.on .pa-chk');return !!b&&b.getAttribute('aria-pressed')==='true'&&/^Escolher /.test(b.getAttribute('aria-label'));}));
 T('Demos: escolher uma demo (a vendida) acende a linha, mostra o motivo, o texto do pedido e «Copiar texto (1)» e «Limpar seleção»; a dica some',pa2.on===1&&pa2.mot&&pa2.prev.length>20&&pa2.acts.join('|')==='ped-aut-copiar:📋 Copiar texto (1)|ped-aut-limpar:Limpar seleção'&&!pa2.vazio);
 await p.click('[data-action="ped-aut-fechar"]');await p.waitForTimeout(300);
 T('Demos: «Fechar ✕» fecha o cartão do pedido',await p.evaluate(()=>!document.querySelector('section.nd-pedido')));
 const P1=await pag(p);T('Demos: a página não sai pelo lado',P1.sw<=P1.iw);

 // ---------- Demos à venda (stock com categoria «demo»), no mesmo ecrã ----------
 const demos=[{id:71,categoria:'demo',modelo:'R 1300 GS',matricula:'AA-11-DD',estado:'Disponível',data_matricula:d(150),maxterauto:true,valor_entrada:15000,kms:0},
   {id:72,categoria:'demo',modelo:'F 900 XR',matricula:'BB-22-DD',estado:'A negociar',negociado_por:'v1',maxterauto:false},
   {id:73,categoria:'demo',modelo:'CE 04',matricula:'CC-33-DD',estado:'Disponível',data_matricula:d(240),maxterauto:true},
   {id:74,categoria:'demo',modelo:'R 12',matricula:'DD-44-DD',estado:'Vendida',maxterauto:true},
   {id:75,categoria:'usada',modelo:'Só usada',matricula:'UU-00-UU',estado:'Disponível'}];
 const posts=[];p.on('request',r=>{if(r.method()==='POST'&&/\/stock_usadas(\?|$)/.test(r.url()))posts.push(JSON.parse(r.postData()||'{}'));});
 await ir(p,sec('demos',`S.stock=${JSON.stringify(demos)};S.stockLoaded=true;S.stockAdding=false;S.stockAberto=null;S.stockVendOpen=false;`));
 const lerVenda=()=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';const c=document.querySelector('#app section.st-demos');if(!c)return null;
   const tb=c.querySelector('table.stock-tbl');const kids=[...document.querySelector('#app .content .eo-page').children].map(e=>e.matches('section')?(e.className.match(/(nd-prog|nd-lista|st-demos|eo-rec)/)||[''])[0]:'').filter(Boolean);
   return {tit:t(c.querySelector('.eo-top-t')),tag:t(c.querySelector('.eo-top-d .eo-tag')),botao:!!c.querySelector('.eo-top-d [data-action="stock-add"]'),ordem:kids.join(','),
     cab:tb?[...tb.tHead.rows[0].cells].map(t).filter(Boolean):[],
     linhas:tb?[...tb.querySelectorAll('tr.st-row')].map(r=>[r.querySelector('.st-mat').textContent,t(r.querySelector('.st-av')),(r.querySelector('.st-av .atag')||{className:''}).className.replace('atag ','')].join('|')):[],
     avisos:[...document.querySelectorAll('#app .content .eo-page > .stock-warn')].map(t),vazio:t(c.querySelector('.gpp-empty'))};});
 const dv=await lerVenda();dep('demos-venda',dv);
 T('Demos à venda: um cartão com a etiqueta «3» e «+ Adicionar demo», depois do programa e antes dos demonstradores, só com as motas demo por vender',dv&&dv.tit==='Demos à venda'&&dv.tag==='3'&&dv.botao&&dv.ordem==='nd-prog,st-demos,eo-rec,nd-lista'&&dv.linhas.map(l=>l.split('|')[0]).join(',')==='AA-11-DD,BB-22-DD,CC-33-DD');
 T('Demos à venda: modelo, matrícula, dias, data da matrícula, estado e um aviso (passou os 4 meses; falta a data; 8 meses em poucos dias, a vermelho)',dv&&dv.cab.join('|')==='Modelo|Matrícula|Dias|Matriculada|Estado|Aviso'&&dv.linhas.join(' ; ')==='AA-11-DD|Passou os 4 meses|atag-av ; BB-22-DD|Falta a data da matrícula|atag-av ; CC-33-DD|8 meses em 4 dias|atag-al');
 T('Demos à venda: a vendida que continua anunciada avisa por cima do cartão',dv&&dv.avisos.length===1&&/vendida ainda no Maxterauto/.test(dv.avisos[0])&&/DD-44-DD/.test(dv.avisos[0]));
 await p.click('section.st-demos .st-nome[data-id="71"]');await p.waitForTimeout(250);
 const fd=await p.evaluate(()=>{const d=document.querySelector('section.st-demos .st-det');return d?{f:[...d.querySelectorAll('[data-stock-f]')].map(x=>x.dataset.stockF),km:d.querySelector('[data-stock-f="kms"]').value}:null;});
 T('Demos à venda: um toque abre a ficha da mota, sem os preços das usadas, e 0 km aparece como «0» (não vazio)',fd&&fd.f.length===12&&fd.f.includes('data_matricula')&&!fd.f.some(f=>/valor_/.test(f))&&fd.km==='0');
 await p.click('section.st-demos [data-action="stock-add"]');await p.waitForTimeout(250);
 const fa=await p.evaluate(()=>{const f=document.querySelector('#app .stock-form');return f?{h:f.querySelector('.stock-form-h').textContent,dmat:!!f.querySelector('#sf-dmat'),precos:!!f.querySelector('#sf-anun,#sf-min,#sf-camp'),btn:!!document.querySelector('section.st-demos [data-action="stock-add"]')}:null;});
 T('Demos à venda: «+ Adicionar demo» abre o formulário («Nova mota demo») com a data da matrícula e sem preços',fa&&fa.h==='Nova mota demo'&&fa.dmat&&!fa.precos&&!fa.btn);
 await p.fill('#sf-modelo','R 1300 GSA');await p.fill('#sf-mat','EE-55-DD');await p.fill('#sf-dmat','2026-09-01');await p.click('[data-action="stock-save-new"]');await p.waitForTimeout(600);
 dep('posts',posts);
 T('Demos à venda: gravar manda a mota como demo, com a data da matrícula',posts.length===1&&posts[0].categoria==='demo'&&posts[0].data_matricula==='2026-09-01'&&posts[0].modelo==='R 1300 GSA');
 const dv2=await lerVenda();
 T('Demos à venda: sem motas demo diz o que entra ali',dv2&&dv2.tag==='0'&&/Sem demos à venda/.test(dv2.vazio)&&!dv2.linhas.length);

 // ---------- Comissões ----------
 await ir(p,sec('comissoes'));
 M=await medir(p);
 const c1=await p.evaluate(`(()=>{${bx}${cartao}
   const pg=document.querySelector('#app .content .eo-page');const bar=pg.querySelector(':scope > .eo-bar');const st=[...pg.querySelectorAll(':scope > .lc-cards')];
   const vs=[...pg.querySelectorAll('section.cm-vend:not(.cm-ass)')],as=[...pg.querySelectorAll('section.cm-ass')];
   const v1=vs[0],v2=vs[1];
   const lin=c=>c?[...c.querySelectorAll('table.cm-tbl2 tbody tr')].map(tr=>[...tr.children].map(tx)):[];
   const fora=[...pg.querySelectorAll('section.eo-top')].find(c=>/Fora de comissão/.test(tx(c.querySelector('.eo-top-t'))));
   return {sub:tx(pg.querySelector('.eo-h-s')),bar:bar?{per:!!bar.querySelector('.per-bar'),y:bx(bar).y,w:bx(bar).w}:null,
     m1:st[0]?[...st[0].querySelectorAll('.mg-card')].map(x=>tx(x.querySelector('.mg-k'))+'='+tx(x.querySelector('.mg-v'))+'|'+tx(x.querySelector('.eot-k-sub'))):[],
     m2:st[1]?[...st[1].querySelectorAll('.mg-card')].map(x=>tx(x.querySelector('.mg-k'))+'='+tx(x.querySelector('.mg-v'))+'|'+tx(x.querySelector('.eot-k-sub'))):[],
     nSt:st.length,cols2:st[1]?getComputedStyle(st[1]).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0,cols:st[0]?getComputedStyle(st[0]).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0,regras:tx(pg.querySelector(':scope > .cm-regras')),insl:pg.querySelectorAll(':scope > .cm-regras[style],:scope > .mg-aviso[style],:scope > .cf-banner[style]').length,
     avisos:[...pg.querySelectorAll(':scope > .mg-aviso')].map(tx),
     v:vs.map(c=>({c:cart(c),chip:!!c.querySelector('.eo-top-h .vtag'),linhas:lin(c).length,scroll:!!c.querySelector('.eo-scroll table.cm-tbl2'),eq:!!c.querySelector('.eq-box'),eqH:tx(c.querySelector('.eq-h')),mrg:c.querySelectorAll('[data-mrg-id]').length,fixa:c.querySelectorAll('[data-comfixa-id]').length})),
     l1:lin(v1),l2:lin(v2),ass:as.map(c=>({c:cart(c),eq:!!c.querySelector('.eq-box'),regra:tx(c.querySelector('.eq-regra'))})),assH:tx(pg.querySelector('h3.eo-sub')),
     fora:fora?{c:cart(fora),spans:[...fora.querySelectorAll('.cm-fora > span')].map(tx)}:null,
     btns:[...pg.querySelectorAll('.eo-head-a [data-action]')].map(x=>x.dataset.action),pdfwrap:!!pg.querySelector('.eo-head-a .cf-pdfwrap'),
     nota:pg.querySelector('details.eo-nota[data-nota="com-nota"]')?{aberta:pg.querySelector('details.eo-nota[data-nota="com-nota"]').open,ultimo:pg.lastElementChild.matches('details.eo-nota')}:null,
     ordem:[...pg.children].map(e=>e.matches('section')?'S':(e.className.split(' ')[0]||e.tagName)).join(',')};})()`);
 dep('comissoes',{t:M.titulo,cls:M.cls,box:M.box,c1});
 T('Comissões: página do desenho por tópicos (cm-pg), só uma, à largura toda do ecrã (sem limite fixo), com o título «Comissões»',larguraCerta(M)&&M.n===1&&/\bcm-pg\b/.test(M.cls)&&M.titulo==='Comissões');
 T('Comissões: o subtítulo diz o mês, as motas, o equipamento e o total a verde; os botões de sempre estão no cabeçalho («Marcar como lançadas», «PDF», e o CSV)',/^Dez 26 · motas .* \+ equipamento .* = /.test(M.sub)&&c1.btns.includes('com-fecho')&&c1.pdfwrap&&c1.btns.includes('pdf-menu')&&c1.btns.length>=3);
 T('Comissões: a barra do mês está num cartão por baixo do cabeçalho (eo-bar com o seletor de mês)',!!c1.bar&&c1.bar.per&&c1.bar.y>0);
 T('Comissões: quatro mosaicos «Total a pagar, Motas, Equipamento, Por lançar» e quatro de panorama «Margem libertada, Comissões, Peso na margem, Sobra depois das comissões», cada grupo numa só linha',c1.nSt===2&&/^Total a pagar=/.test(c1.m1[0])&&/^Motas=/.test(c1.m1[1])&&/^Equipamento=/.test(c1.m1[2])&&/^Por lançar=/.test(c1.m1[3])&&c1.m2.length===4&&c1.cols2===4&&/^Margem libertada=/.test(c1.m2[0])&&/^Comissões=/.test(c1.m2[1])&&/^Peso na margem=/.test(c1.m2[2])&&/^Sobra depois das comissões=/.test(c1.m2[3])&&c1.cols===4);
 T('Comissões: a linha das regras (Novas 15% · Usadas 25% · Demos 75,00 € · Mínimo 35,00 €) e os avisos já não levam margens escritas à mão',/Novas 15% · Usadas 25% da margem libertada · Demos\/cortesias 75,00 € · Mínimo garantido 35,00 €/.test(c1.regras)&&c1.insl===0&&c1.avisos.some(a=>/sem margem libertada lançada/.test(a)));
 T('Comissões: um cartão por vendedor (Vera e Victor), com o avatar no cabeçalho e à direita «motas … · equipamento … · total …», com a tabela a deslizar por dentro e o equipamento por baixo',c1.v.length===2&&c1.v.every(x=>x.c&&x.chip&&x.c.b0&&x.scroll&&x.eq&&/^motas .* · equipamento .* · total /.test(x.c.dir))&&/Vera Vendas/.test(c1.v[0].c.t)&&/Victor Valente/.test(c1.v[1].c.t));
 T('Comissões: a tabela da Vera tem as 3 motas do mês (R 1300 GS 135,00 €, demo 75,00 € e a usada com comissão fixa 150,00 €), com os campos da margem e da comissão fixa a escrever',c1.v[0].linhas===3&&c1.v[0].mrg===2&&c1.v[0].fixa===3&&/135,00 €$/.test(c1.l1[0][7])&&/^MD-13-MD/.test(c1.l1[1][0])&&/n\/a \(demo\)/.test(c1.l1[1][4])&&/75,00 €$/.test(c1.l1[1][7])&&/150,00 €$/.test(c1.l1[2][7]));
 T('Comissões: a tabela do Victor tem a mota «por lançar» (sem margem) e a da margem negativa; o cabeçalho do cartão diz «1 por lançar»',c1.v[1].linhas===2&&c1.l2.some(l=>/por lançar/.test(l[7]))&&/1 por lançar/.test(c1.v[1].c.dir));
 T('Comissões: o equipamento de cada vendedor mostra as linhas e a soma («Equipamento · 2 linhas · 163,80 €» na Vera)',/Equipamento · 2 linhas · 163,80 €/.test(c1.v[0].eqH));
 T('Comissões: os assessores de serviço têm o seu título e um cartão por assessor (Artur), com o equipamento e a regra «Assessor de Serviço»',c1.assH==='Assessores de serviço'&&c1.ass.length===1&&/Artur Assessor/.test(c1.ass[0].c.t)&&c1.ass[0].eq&&/Assessor de Serviço/.test(c1.ass[0].regra)&&c1.ass[0].c.b0);
 T('Comissões: «Fora de comissão» é um cartão com a etiqueta «3» e as três matrículas com o motivo (comerciante, remarketing / C4, sem vendedor)',!!c1.fora&&c1.fora.c.tag==='3'&&c1.fora.spans.length===3&&/comerciante/.test(c1.fora.spans.join('|'))&&/remarketing \/ C4/.test(c1.fora.spans.join('|'))&&/sem vendedor/.test(c1.fora.spans.join('|')));
 T('Comissões: a explicação está numa nota «Como se lê» fechada, no fim da página',!!c1.nota&&!c1.nota.aberta&&c1.nota.ultimo&&M.notas.some(n=>n.id==='com-nota'&&n.t==='Como se lê'));
 await p.click('details[data-nota="com-nota"] summary');await p.waitForTimeout(250);
 await p.click('[data-action="eq-colar-toggle"][data-vid="v1"]');await p.waitForTimeout(350);
 const cc=await p.evaluate(`(()=>{${bx}const t=document.querySelector('#eq-paste-v1');const c=t&&t.closest('section.cm-vend');const n=document.querySelector('details[data-nota="com-nota"]');
   return {textarea:!!t,dentro:!!c&&bx(t).r<=bx(c).r&&bx(t).w>200,imp:!!document.querySelector('[data-action="eq-colar"][data-vid="v1"]'),nota:!!n&&n.open};})()`);
 T('Comissões: «Colar do Excel» abre a caixa de colar dentro do cartão da Vera, e a nota «Como se lê», aberta, continua aberta depois de a página se redesenhar',cc.textarea&&cc.dentro&&cc.imp&&cc.nota);
 // menu do PDF (não pode ficar cortado pelo cartão do cabeçalho)
 await ir(p,sec('comissoes'));
 await p.click('[data-action="pdf-menu"]');await p.waitForTimeout(300);
 const pm=await p.evaluate(`(()=>{${bx}const m=document.querySelector('.cf-pdfmenu');if(!m)return null;const it=[...m.querySelectorAll('[role="menuitem"]')];const r=bx(it[0]);const el=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);
   return {n:it.length,acoes:it.map(x=>x.dataset.quem+':'+(x.disabled?'off':'on')),topo:!!el&&!!el.closest('.cf-pdfmenu'),dentro:bx(m).r<=innerWidth&&bx(m).b<=innerHeight+400};})()`);
 dep('pdf',pm);
 T('Comissões: o menu do PDF abre por cima do resto (não fica cortado), com «Vendedores» e «Assessores de serviço» (este ativo, há equipamento de assessor)',!!pm&&pm.n===2&&pm.acoes.join()==='vend:on,ass:on'&&pm.topo&&pm.dentro);
 // mês lançado
 await ir(p,sec('comissoes','S.comFecho={"2026/12":{mes:"2026/12",fechado_em:"2026-12-22T10:00:00Z",fechado_por:"c1"}};'));
 const lk=await p.evaluate(`(()=>{const pg=document.querySelector('#app .content .eo-page');const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';const ct=pg.querySelector('section.cm-vend');
   return {banner:t(pg.querySelector(':scope > .cf-banner')),tag:t(pg.querySelector('.eo-h-s .cf-tag')),fecho:[...pg.querySelectorAll('.eo-head-a [data-action="com-fecho"]')].length,desb:[...pg.querySelectorAll('.cf-banner [data-action="com-fecho"]')].length,
     inputs:pg.querySelectorAll('[data-mrg-id],[data-comfixa-id]').length,vals:ct?ct.querySelectorAll('.cf-val').length:0,mini:t(ct.querySelector('.cf-mini')),colar:pg.querySelectorAll('[data-action="eq-colar-toggle"]').length};})()`);
 dep('lancadas',lk);
 T('Comissões: com o mês lançado aparecem o aviso «Comissões de dezembro de 2026 lançadas» com «Desbloquear» e a etiqueta «✓ Lançadas»; os campos passam a valores e já não há «Marcar como lançadas» nem «Colar do Excel»',/Comissões de .* lançadas/.test(lk.banner)&&lk.desb===1&&/Lançadas/.test(lk.tag)&&lk.fecho===0&&lk.inputs===0&&lk.vals===5&&/lançado/.test(lk.mini)&&lk.colar===0);
 // trimestre
 await ir(p,sec('comissoes','S.perTipo="trimestre";'));
 const tr=await p.evaluate(`(()=>{const pg=document.querySelector('#app .content .eo-page');const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';return {sub:t(pg.querySelector('.eo-h-s')),mini:t(pg.querySelector('.eo-head-a .cf-mini')),cards:pg.querySelectorAll('section.cm-vend:not(.cm-ass)').length};})()`);
 dep('trimestre',tr);
 T('Comissões: na vista de trimestre o cabeçalho diz «n/m meses lançados» e os cartões dos vendedores continuam',/meses lançados/.test(tr.mini)&&tr.cards===2);
 const P2=await pag(p);T('Comissões: a página não sai pelo lado',P2.sw<=P2.iw);

 // ---------- Os meus prémios ----------
 await ir(p,sec('premios'));
 M=await medir(p);
 const m1=await p.evaluate(`(()=>{${bx}${cartao}
   const pg=document.querySelector('#app .content .eo-page');const bar=pg.querySelector(':scope > .eo-bar');const st=pg.querySelector(':scope > .lc-cards.pe-fecho');
   const tc=[...pg.querySelectorAll('section.pm-tabs')];const kids=[...pg.children].map(e=>e.matches('section,details')?(e.className.match(/(pm-tabs|pm-fecho-ano|pe-ano|pe-regras|pe-emp|pe-crm-c|pe-crm-vn|eo-nota)/)||['?'])[0]:e.className.split(' ')[0]);
   const reg=pg.querySelector('details.pe-regras'),emp=pg.querySelector('section.pe-emp'),ano=pg.querySelector('section.pe-ano'),fe=pg.querySelector('section.pm-fecho-ano');
   return {ref:tx(pg.querySelector('.eo-head-a .pe-ref')),csv:!!pg.querySelector('.eo-head-a [data-action="pm-csv"]'),total:tx(pg.querySelector('.eo-head-a .pm-total')),
     bar:bar?{per:!!bar.querySelector('.per-bar'),y:bx(bar).y}:null,subH:tx(pg.querySelector(':scope > h3.eo-sub')),
     m:st?[...st.querySelectorAll('.mg-card')].map(x=>tx(x.querySelector('.mg-k'))+'='+tx(x.querySelector('.mg-v'))):[],cols:st?getComputedStyle(st).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0,
     tabs:tc.map(c=>({c:cart(c),scroll:!!c.querySelector('.eo-scroll table.pe-tbl')})),inp:pg.querySelectorAll('[data-pm-k]').length,on:pg.querySelectorAll('.pe-tbl .pm-t.on').length,
     pen:tc[1]?tx(tc[1].querySelector('table')).slice(0,60):'',
     fe:fe?{c:cart(fe),tab:!!fe.querySelector('table.pe-fe'),inp:fe.querySelectorAll('[data-pm-k^="fe_"]').length,tfoot:tx(fe.querySelector('tfoot'))}:null,
     ano:ano?{c:cart(ano),meses:ano.querySelectorAll('button.pe-mes[data-action="per-mes"]').length,res:ano.querySelectorAll('.pe-res > div').length,sel:tx(ano.querySelector('tr.on .pe-mes'))}:null,
     reg:reg?{aberta:reg.open,t:tx(reg.querySelector('summary .eo-top-t')),ds:tx(reg.querySelector('summary .eo-ds')),ico:!!reg.querySelector('summary svg'),cfg:reg.querySelectorAll('[data-pe-cfg]').length}:null,
     emp:emp?{c:cart(emp),nota:!!emp.querySelector('.pe-nota')}:null,lado:!!pg.querySelector('.pe-lado'),
     nota:pg.querySelector('details.eo-nota[data-nota="pm-nota"]')?{t:tx(pg.querySelector('details.eo-nota[data-nota="pm-nota"] summary')),aberta:pg.querySelector('details.eo-nota[data-nota="pm-nota"]').open,ultimo:pg.lastElementChild.matches('details.eo-nota')}:null,
     ordem:kids.join(','),velho:pg.querySelectorAll('.pe-card,.pm-card,.pe-fecho-card,.pm-resumo').length};})()`);
 dep('premios',{t:M.titulo,sub:M.sub,cls:M.cls,box:M.box,m1});
 T('Os meus prémios: página do desenho por tópicos (pm-pg), só uma, à largura toda do ecrã (sem limite fixo), com o título «Os meus prémios» e o mês «Dez 26»',larguraCerta(M)&&M.n===1&&/\bpm-pg\b/.test(M.cls)&&M.titulo==='Os meus prémios'&&M.sub==='Dez 26');
 T('Os meus prémios: o cabeçalho tem a referência («Referência 400,00 €/mês»), o botão do CSV e o total do mês',/Referência 400,00 €\/mês/.test(m1.ref)&&m1.csv&&/€/.test(m1.total)&&m1.total!=='');
 T('Os meus prémios: a barra do mês (ano e meses) está num cartão por baixo do cabeçalho',!!m1.bar&&m1.bar.per&&m1.bar.y>0);
 T('Os meus prémios: o resumo do mês são 5 mosaicos (Prémios 40,00 €, Ajustes 80,00 €, Comissão do mês 120,00 €, Vencimento base 1 000,00 €, Total do mês 1 120,00 €) e já não uma caixa estreita com espaço vazio ao lado',m1.m.length===5&&m1.cols===5&&/^Prémios=40,00 €$/.test(m1.m[0])&&/^Ajustes=80,00 €$/.test(m1.m[1])&&/^Comissão do mês=120,00 €$/.test(m1.m[2])&&/^Vencimento base=1 000,00 €$/.test(m1.m[3].replace(/\s/g,' '))&&/^Total do mês=/.test(m1.m[4])&&m1.subH==='Dez 26'&&m1.velho===0);
 T('Os meus prémios: as tabelas estão em dois cartões, «Prémios do mês» (com ícone e a tabela a deslizar por dentro) e «Ajustes do mês»; os campos de escrever e o escalão aceso continuam',m1.tabs.length===2&&m1.tabs[0].c.t==='Prémios do mês'&&m1.tabs[1].c.t==='Ajustes do mês'&&m1.tabs.every(x=>x.c.ico&&x.c.b0&&x.scroll)&&m1.inp>=30&&m1.on>=5);
 T('Os meus prémios: em dezembro há o cartão «Fecho do ano 2026 · recuperação de penalizações» com a tabela, os campos do ano e o total a receber',!!m1.fe&&/^Fecho do ano 2026/.test(m1.fe.c.t)&&m1.fe.tab&&m1.fe.inp>=4&&/A receber a mais no fecho do ano/.test(m1.fe.tfoot));
 T('Os meus prémios: o ano é um cartão «Ano 2026» com os 12 meses (botões que mudam de mês), o mês de dezembro marcado e o resumo anual (comissão acumulada, média, projeção…)',!!m1.ano&&m1.ano.c.t==='Ano 2026'&&m1.ano.meses===12&&m1.ano.sel==='Dez'&&m1.ano.res>=6);
 T('Os meus prémios: as regras do esquema são um cartão recolhido «1 · O meu esquema (regras)» com a data de validade («· Condições fictícias de teste.»); a conferência da empresa é o cartão «2 · Conferir o cálculo da empresa»',!!m1.reg&&!m1.reg.aberta&&/^1 · O meu esquema \(regras\)$/.test(m1.reg.t)&&/Condições fictícias/.test(m1.reg.ds)&&m1.reg.ico&&!!m1.emp&&/^2 · Conferir o cálculo da empresa$/.test(m1.emp.c.t)&&m1.emp.nota);
 T('Os meus prémios: a ordem é cabeçalho, barra, mosaicos, prémios, ajustes, fecho do ano, ano, regras, conferência e a nota «Como se lê» fechada no fim',/^eo-head,eo-bar,(mg-aviso,)?eo-sub,lc-cards,(pe-lado,|pe-crm-c,)?pm-tabs,pm-tabs,pm-fecho-ano,pe-ano,pe-regras,pe-emp,eo-nota$/.test(m1.ordem)&&!!m1.nota&&m1.nota.t==='Como se lê'&&!m1.nota.aberta&&m1.nota.ultimo);
 // escrever um valor muda o escalão e o total (as contas são as de sempre)
 const antes=await p.evaluate(()=>({tot:document.querySelector('.eo-head-a .pm-total').textContent.trim(),on:document.querySelectorAll('.pe-tbl .pm-t.on').length}));
 await p.fill('[data-pm-k="fvn_r"]','14');await p.press('[data-pm-k="fvn_r"]','Tab');await p.waitForTimeout(450);
 const depois=await p.evaluate(()=>({tot:document.querySelector('.eo-head-a .pm-total').textContent.trim(),on:document.querySelectorAll('.pe-tbl .pm-t.on').length,val:document.querySelector('[data-pm-k="fvn_r"]').value,mosaico:[...document.querySelectorAll('.pe-fecho .mg-card')].map(x=>x.textContent.replace(/\s+/g,' ').trim())}));
 dep('escrever',{antes,depois});
 T('Os meus prémios: escrever as faturas VN reais (14 em 12) muda o escalão, o total do cabeçalho e os mosaicos do mês',depois.val==='14'&&depois.tot!==antes.tot&&depois.mosaico.length===5);
 // fecho do ano só em dezembro
 await ir(p,sec('premios','S.dashMes="2026/11";'));
 const nov=await p.evaluate(`(()=>{const pg=document.querySelector('#app .content .eo-page');const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';return {fe:!!pg.querySelector('.pm-fecho-ano,.pe-fe'),sub:t(pg.querySelector('.eo-h-s')),tri:!!pg.querySelector('.pe-tbl .pe-tri'),ano:t(pg.querySelector('section.pe-ano .eo-top-t')),aviso:t(pg.querySelector(':scope > .mg-aviso'))};})()`);
 dep('novembro',nov);
 T('Os meus prémios: em novembro já não há o cartão do fecho do ano, o subtítulo passa a «Nov 26» e o cartão do ano continua',!nov.fe&&nov.sub==='Nov 26'&&nov.ano==='Ano 2026');
 // as regras abrem e mostram os campos do esquema e o botão de importar
 await ir(p,sec('premios'));
 await p.click('details.pe-regras > summary');await p.waitForTimeout(300);
 const rg=await p.evaluate(`(()=>{${bx}const r=document.querySelector('details.pe-regras');const s=r.querySelector('summary');return {aberta:r.open,cfg:r.querySelectorAll('[data-pe-cfg]').length,imp:!!r.querySelector('input#pe-xls'),dentro:bx(r.querySelector('.eo-top-b')).w>400,sH:bx(s).h};})()`);
 dep('regras',rg);
 T('Os meus prémios: clicar no cabeçalho das regras abre-as (vencimento base, subsídios, ficheiro do esquema para importar), sem perder a conta',rg.aberta&&rg.cfg>=3&&rg.imp&&rg.dentro);
 // sem esquema (a marca ainda não deu as regras)
 await ir(p,sec('premios','S.premiosMes={};'));
 const sq=await p.evaluate(`(()=>{const pg=document.querySelector('#app .content .eo-page');const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';const c=pg.querySelector('section.pe-vazio-c');
   return {titulo:t(pg.querySelector('.eo-h')),sub:t(pg.querySelector('.eo-h-s')),bar:!!pg.querySelector(':scope > .eo-bar .per-bar'),c:c?t(c.querySelector('.eo-top-t')):'',imp:!!pg.querySelector('input#pe-xls'),ordem:[...pg.children].map(e=>e.className.split(' ')[0]).join(',')};})()`);
 dep('semesq',sq);
 T('Os meus prémios: sem esquema aparece o cabeçalho, a barra do mês e o cartão «Ainda não há regras do esquema» com a escolha do ficheiro (nada de tabelas vazias)',sq.titulo==='Os meus prémios'&&sq.bar&&sq.c==='Ainda não há regras do esquema'&&sq.imp);
 const P3=await pag(p);T('Os meus prémios: a página não sai pelo lado',P3.sw<=P3.iw);
 await ctx.close();

 // ============ computador, a vendedora: As minhas comissões ============
 ({p,ctx}=await preparar(1536,864,'vendedor'));
 await p.evaluate(()=>{S.eoNotas={};S.comFecho={};setState({screen:'vcom'});});await p.waitForTimeout(400);
 M=await medir(p);
 const v1=await p.evaluate(`(()=>{${bx}${cartao}
   const pg=document.querySelector('#app .content .eo-page');const bar=pg.querySelector(':scope > .eo-bar');const st=pg.querySelector(':scope > .lc-cards');
   const cs=[...pg.querySelectorAll('section.vc-lista')];
   return {hdr:tx(document.querySelector('.hdr-title')),bar:bar?{sel:!!bar.querySelector('select'),opts:[...bar.querySelectorAll('option')].map(tx)}:null,
     m:st?[...st.querySelectorAll('.mg-card')].map(x=>tx(x.querySelector('.mg-k'))+'='+tx(x.querySelector('.mg-v'))):[],cols:st?getComputedStyle(st).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0,lc3:!!st&&st.classList.contains('lc-3'),
     regras:tx(pg.querySelector(':scope > .cm-regras')),insl:pg.querySelectorAll(':scope > .cm-regras[style]').length,
     cards:cs.map(c=>({c:cart(c),itens:c.querySelectorAll('.v-item').length,grelha:getComputedStyle(c.querySelector('.v-list')).display,cols:getComputedStyle(c.querySelector('.v-list')).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length})),
     it:[...(cs[0]?cs[0].querySelectorAll('.v-item'):[])].map(x=>tx(x.querySelector('.v-item-m'))+' / '+tx(x.querySelector('.v-item-o'))),
     abre:cs[0]?[...cs[0].querySelectorAll('.v-item')].every(x=>x.dataset.action==='open-detail'):false,
     nota:pg.querySelector('details.eo-nota[data-nota="vc-nota"]')?{t:tx(pg.querySelector('details.eo-nota[data-nota="vc-nota"] summary')),aberta:pg.querySelector('details.eo-nota[data-nota="vc-nota"]').open,ultimo:pg.lastElementChild.matches('details.eo-nota')}:null,
     velho:pg.querySelectorAll('.v-sec,.v-sub').length,tag:!!pg.querySelector('.cf-vtag')};})()`);
 dep('vcom',{t:M.titulo,cls:M.cls,box:M.box,v1});
 T('As minhas comissões: o ecrã da vendedora é uma página do desenho por tópicos (vc-pg) à largura toda do ecrã, com o título «As minhas comissões» no topo',M.pg&&M.n===1&&/\bvc-pg\b/.test(M.cls)&&larguraCerta(M)&&v1.hdr==='As minhas comissões');
 T('As minhas comissões: a barra do mês (seletor com dezembro e novembro) fica num cartão por cima dos números',!!v1.bar&&v1.bar.sel&&v1.bar.opts.length>=2);
 T('As minhas comissões: três mosaicos numa só linha (Total de Dez 26 523,80 €, Motas 360,00 €, Equipamento 163,80 €), a regra das comissões por baixo sem margens à mão',v1.lc3&&v1.cols===3&&v1.m.join('|')==='Total de Dez 26=523,80 €|Motas=360,00 €|Equipamento=163,80 €'&&/Novas 15% · Usadas 25% da margem libertada · Demos 75,00 € · Mínimo 35,00 €/.test(v1.regras)&&v1.insl===0);
 T('As minhas comissões: «Motas» (3) e «Equipamento» (2) são dois cartões com ícone e etiqueta, e cada mota continua a abrir o negócio; a demo diz «Demo — valor fixo» e a de comissão fixa mostra só a margem',v1.cards.length===2&&v1.cards[0].c.t==='Motas'&&v1.cards[0].c.tag==='3'&&v1.cards[0].itens===3&&v1.cards[1].c.t==='Equipamento'&&v1.cards[1].c.tag==='2'&&v1.cards[1].itens===2&&v1.cards.every(x=>x.c.ico)&&v1.abre&&v1.it.some(x=>/Demo — valor fixo/.test(x))&&v1.it.some(x=>/135,00 €/.test(x)&&/15% da margem/.test(x))&&v1.velho===0);
 T('As minhas comissões: os itens de cada cartão estão em grelha (2 ou mais colunas no computador) e a vendedora só lê (sem campos de escrever)',v1.cards.every(x=>x.grelha==='grid'&&x.cols>=2)&&await p.evaluate(()=>!document.querySelector('#app .content input,#app .content textarea')));
 T('As minhas comissões: a explicação está numa nota «Como se lê» fechada, no fim da página',!!v1.nota&&v1.nota.t==='Como se lê'&&!v1.nota.aberta&&v1.nota.ultimo);
 // mês lançado
 await p.evaluate(()=>{S.comFecho={'2026/12':{mes:'2026/12',fechado_em:'2026-12-22T10:00:00Z',fechado_por:'c1'}};render();});await p.waitForTimeout(350);
 T('As minhas comissões: com o mês lançado pelo chefe aparece «✓ Lançadas pelo chefe em 22/12/2026» por baixo dos mosaicos',await p.evaluate(()=>{const t=document.querySelector('#app .content .eo-page .cf-vtag');return !!t&&/Lançadas pelo chefe em 22\/12\/2026/.test(t.textContent);}));
 // mês anterior (novembro): só uma mota (Retail de há 40 dias) e uma linha de equipamento
 await p.selectOption('#app .content .eo-bar select','2026/11');await p.waitForTimeout(400);
 const nv=await p.evaluate(`(()=>{const pg=document.querySelector('#app .content .eo-page');const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';return {m:[...pg.querySelectorAll(':scope > .lc-cards .mg-card')].map(x=>t(x.querySelector('.mg-k'))+'='+t(x.querySelector('.mg-v'))),motas:pg.querySelectorAll('section.vc-lista .v-item').length};})()`);
 dep('vcom-nov',nv);
 T('As minhas comissões: escolher novembro no seletor muda os números (Total de Nov 26) e a lista',/^Total de Nov 26=/.test(nv.m[0])&&nv.motas>=1);
 await ctx.close();

 // ============ telemóvel (390×844) ============
 ({p,ctx}=await preparar(390,844,'chefe'));
 await ir(p,sec('demos'));
 const t1=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const lis=pg.querySelector('section.nd-lista');const r=lis.querySelector('.ndemo');const cb=bx(lis);
   const h=r.querySelector('.ndemo-head');const pr=r.querySelector('.ndemo-preco'),mx=r.querySelector('.ndemo-max'),sg=r.querySelector('.ndemo-seguro');
   const dentro=[pr,mx,sg,...r.querySelectorAll('.ndemo-modelo,.ndemo-atual,.ndemo-chev')].every(e=>bx(e).r<=cb.r&&bx(e).x>=cb.x);
   return {sw:Math.max(document.documentElement.scrollWidth,document.querySelector('#app .content').scrollWidth),iw:innerWidth,leg:getComputedStyle(lis.querySelector('.ndemo-legend')).display,dentro,
     linhaBaixo:bx(pr).y>=bx(r.querySelector('.ndemo-obs')).b-2&&Math.abs((bx(mx).y+bx(mx).h/2)-(bx(pr).y+bx(pr).h/2))<=14&&Math.abs((bx(sg).y+bx(sg).h/2)-(bx(pr).y+bx(pr).h/2))<=14,xs:[bx(pr),bx(mx),bx(sg),bx(r.querySelector('.ndemo-obs'))],ordem:bx(pr).x<bx(mx).x&&bx(mx).x<bx(sg).x,
     rot:getComputedStyle(mx,'::before').content+'|'+getComputedStyle(sg,'::before').content,
     prog:bx(pg.querySelector('section.nd-prog')).w,box:bx(pg)};})()`);
 dep('demos-movel',t1);
 T('Demos no telemóvel: a página não sai pelo lado e a legenda das colunas esconde-se',t1.sw<=t1.iw&&t1.leg==='none');
 T('Demos no telemóvel: o preço e os botões «Maxt.» e «Seguro» ficam todos dentro do cartão, numa linha por baixo das observações, por esta ordem, cada botão com a sua palavra (antes o do Seguro saía pelo lado)',t1.dentro&&t1.linhaBaixo&&t1.ordem&&/Maxt\./.test(t1.rot)&&/Seguro/.test(t1.rot));
 await ir(p,sec('comissoes'));
 const t2=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const v=pg.querySelector('section.cm-vend');const h=v.querySelector('.eo-top-h'),d=v.querySelector('.eo-top-d');const st=pg.querySelector(':scope > .lc-cards');
   return {sw:Math.max(document.documentElement.scrollWidth,document.querySelector('#app .content').scrollWidth),iw:innerWidth,dirAbaixo:bx(d).y>bx(v.querySelector('.eo-top-t')).y,dirEsq:Math.abs(bx(d).x-bx(h).x)<=2,dirDentro:bx(d).r<=bx(v).r,
     cartas:v.querySelectorAll('table.cm-tbl2').length,cols:st?getComputedStyle(st).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0,pg:bx(pg)};})()`);
 dep('comissoes-movel',t2);
 T('Comissões no telemóvel: a página não sai pelo lado, o resumo à direita do cartão de cada vendedor desce para uma segunda linha, alinhado à esquerda com o nome (sem o espremer), e os mosaicos ficam em 2 colunas',t2.sw<=t2.iw&&t2.dirAbaixo&&t2.dirEsq&&t2.dirDentro&&t2.cols===2);
 await ir(p,sec('premios'));
 const t3=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const st=pg.querySelector(':scope > .lc-cards.pe-fecho');const tb=pg.querySelector('section.pm-tabs .eo-scroll');
   return {sw:Math.max(document.documentElement.scrollWidth,document.querySelector('#app .content').scrollWidth),iw:innerWidth,cols:st?getComputedStyle(st).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0,scroll:tb?tb.scrollWidth>tb.clientWidth:false,ov:tb?getComputedStyle(tb).overflowX:'',tdentro:tb?bx(tb).r<=innerWidth:false};})()`);
 dep('premios-movel',t3);
 T('Os meus prémios no telemóvel: a página não sai pelo lado (a tabela larga desliza por dentro do cartão, que a deixa deslizar e não a corta) e os mosaicos do mês ficam em 2 colunas',t3.sw<=t3.iw&&t3.scroll&&/^(auto|scroll)$/.test(t3.ov)&&t3.tdentro&&t3.cols===2);
 await ctx.close();
 ({p,ctx}=await preparar(390,844,'vendedor'));
 await p.evaluate(()=>{S.eoNotas={};S.comFecho={};setState({screen:'vcom'});});await p.waitForTimeout(400);
 const t4=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const st=pg.querySelector(':scope > .lc-cards');const cs=st?[...st.querySelectorAll('.mg-card')]:[];const l=pg.querySelector('section.vc-lista .v-list');
   return {sw:Math.max(document.documentElement.scrollWidth,document.querySelector('#app .content').scrollWidth),iw:innerWidth,cols:st?getComputedStyle(st).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0,mesmaLinha:cs.length===3&&new Set(cs.map(c=>bx(c).y)).size===1,valores:cs.map(c=>c.querySelector('.mg-v').scrollWidth<=c.querySelector('.mg-v').clientWidth+1),
     lista:l?getComputedStyle(l).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0};})()`);
 dep('vcom-movel',t4);
 T('As minhas comissões no telemóvel: a página não sai pelo lado, os três mosaicos ficam na mesma linha com os valores inteiros (sem cortes) e as motas em coluna única',t4.sw<=t4.iw&&t4.cols===3&&t4.mesmaLinha&&t4.valores.every(Boolean)&&t4.lista===1);
 await ctx.close();
 }catch(e){erros.push('ERRO DO TESTE: '+(e&&e.stack||e));}
 await b.close();
 let n=0,falhas=0;
 for(const [k,v] of Object.entries(ok)){n++;if(!v){falhas++;console.log('✗',k);}else if(process.env.DEPURAR)console.log('✓',k);}
 if(erros.length){falhas++;console.log('✗ erros na página:',[...new Set(erros)].slice(0,6).join(' | '));}
 if(alertas.length){falhas++;console.log('✗ alertas inesperados:',[...new Set(alertas)].slice(0,3).join(' | '));}
 console.log(falhas?`FALHOU — ${falhas} falha(s) em ${n} verificações`:`OK — ${n} verificações`);
 process.exit(falhas?1:0);
})();
