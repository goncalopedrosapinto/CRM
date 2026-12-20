// Pesquisa nas EOTs (vendedor e financeiro). Dados fictícios.
// - barra visível no separador Contratos e em Indicações dos financeiros (vendedor) e na lista e nos Avisos (financeiro);
// - filtra por nome do cliente, matrícula, modelo e n.º de contrato, sem acentos nem maiúsculas; várias palavras, por qualquer ordem;
// - não perde o teclado: o campo é o mesmo elemento, com foco e cursor, mesmo a escrever devagar (telemóvel);
// - o que a pesquisa encontra fora da vista (outra lista, separador, prazo, carteira, saiu do mapa) é avisado, com «Ver em Todos» / «Ver tudo»;
// - o texto é o mesmo nos separadores, «Limpar» apaga-o e sai ao deixar as EOTs; o que se escreve nunca entra como código.
const {chromium}=require('playwright');const {ligarAvisos}=require('./_avisos');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const PORTA=8798;
const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const ha=h=>new Date(Date.now()-h*3600e3).toISOString();const dia=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
const PERFIS={v1:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad'},v2:{id:'v2',nome:'Victor Valente',role:'vendedor',linha:'motorrad'},f1:{id:'f1',nome:'Filipa Financeira',role:'financeiro',linha:'motorrad'}};
const E=(c,cli,mod,mat,fim,fase,resp,extra)=>Object.assign({contrato:c,cliente:cli,modelo:mod,matricula:mat,data_fim:dia(fim),fase,responsavel_id:resp,no_mapa:true,residual:5000,criado_em:ha(24*20),ultima_import:ha(2),fin_visto_em:null,fin_visto_por:null,fin_visto_nome:null},extra||{});
const EOTS=[
  E('4400123','JOÃO ÁVILA CONCEIÇÃO','R 1300 GS','CI-86-CJ',20,'Por contactar','v1'),
  E('4400456','Maria Sousa Pacheco','F 900 R','AB-12-CD',60,'Contactado','v1',{fin_visto_em:ha(1),fin_visto_por:'f1',fin_visto_nome:'Filipa Financeira'}),
  E('4400789','Carmindo Jorge da Silva Pacheco','R 18','99-XY-88',100,'Proposta','v1'),
  E('5500111','Rui Costa, Lda','S 1000 RR','ZZ-00-ZZ',400,'Por contactar','v1'),                  // vendedor: «Fim depois de 12 meses»
  E('5500222','Ana Renovada','C 400 GT','AA-74-GS',30,'Renovado','v1'),                            // fechada: só em «Todos»
  E('6600333','Outro Vendedor Cliente','R 1250 RT','BB-33-CC',15,'Por contactar','v2'),
  E('7700444','Cliente Carteira Longe','R 1300 RT','CC-44-DD',500,'Por contactar',null),            // financeiro: em carteira (fim a mais de 12 meses, sem responsável)
  E('8800555','Cliente Saiu do Mapa','F 750 GS','DD-55-EE',-30,'Por contactar','v1',{no_mapa:false})];
const H=(id,c,h,t,quem)=>quem==='f'?{id,contrato:c,tipo:'comentario',autor_id:'f1',autor_nome:'Filipa Financeira',autor_role:'financeiro',criado_em:ha(h),texto:t}
  :{id,contrato:c,tipo:'comentario',autor_id:quem==='v2'?'v2':'v1',autor_nome:quem==='v2'?'Victor Valente':'Vera Vendas',autor_role:'vendedor',criado_em:ha(h),texto:t};
// indicações dos financeiros para a Vera (vendedor) e dos vendedores para a Filipa (financeiro)
const HIST_V=[H(1,'4400123',5,'Propor adenda de 12 meses','f'),H(2,'4400456',4,'Confirmar o seguro com o cliente','f'),H(3,'4400789',3,'Residual alto: propor retoma','f'),H(4,'6600333',2,'Outro cliente, outro vendedor','f')];
const HIST_F=[H(1,'4400123',5,'Cliente aceita a adenda','v1'),H(2,'4400456',4,'Pede nova simulação','v1'),H(3,'4400789',3,'Quer saber o residual','v1'),H(4,'6600333',2,'Sem resposta do cliente','v2')];
const rota=(quem,hist)=>async r=>{const u=decodeURIComponent(r.request().url());if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'x'});
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];const q=k=>(u.match(new RegExp('[?&]'+k+'=eq\\.([^&]+)'))||[])[1];
  if(t==='profiles'){const id=q('id');const P=[PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem));return json(id?P.filter(p=>p.id===id):P);}
  if(t==='eot_contratos')return json(EOTS.map(x=>Object.assign({},x)));
  if(t==='eot_historico'){let L=hist.slice();const c=q('contrato');if(c)L=L.filter(h=>h.contrato===c);L.sort((a,b2)=>b2.id-a.id);if(/select=id(&|$)/.test(u))L=L.slice(0,1).map(h=>({id:h.id}));return json(L);}
  return json([]);};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[];const alertas=[];
 const abrir=async(quem,hist,vp,movel)=>{const ctx=await b.newContext(movel?{viewport:vp,isMobile:true,hasTouch:true}:{viewport:vp});
  await ctx.addInitScript(t=>{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.removeItem('bm_fin_tab');},jwt(quem));
  await ctx.route('**/*',rota(quem,hist));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));await ligarAvisos(p,alertas);
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1800);return {ctx,p};};
 const R={};

 // ===== Vendedor (computador) =====
 const V=await abrir('v1',HIST_V,{width:1440,height:900});const p=V.p;
 await p.evaluate(()=>setState({screen:'veot'}));await p.waitForTimeout(500);
 const escrever=async(t)=>{await p.fill('#eot-q',t);await p.waitForTimeout(250);};
 const verC=()=>p.evaluate(()=>{const i=document.getElementById('eot-q');const r=i&&i.getBoundingClientRect();return {
   barra:!!i,visivel:!!(i&&r.width>200&&r.height>20&&getComputedStyle(i).visibility!=='hidden'),valor:i&&i.value,nome:i&&i.getAttribute('aria-label'),
   cards:[...document.querySelectorAll('.ve-list .ve-card')].map(c=>c.querySelector('.ve-cli b').textContent.trim()),
   resumo:((document.querySelector('.ve-resumo')||{}).innerText||'').replace(/\s+/g,' ').trim(),
   chips:[...document.querySelectorAll('.ve-meses .ve-mes')].map(x=>x.textContent.replace(/\s+/g,' ').trim()+(x.classList.contains('on')?' *':'')),
   noutros:((document.querySelector('.seq-noutros')||{}).innerText||'').replace(/\s+/g,' ').trim(),vazio:((document.querySelector('.gpp-empty')||{}).textContent||'').trim(),
   limpar:!!document.querySelector('[data-action="eot-q-limpar"]'),tabs:[...document.querySelectorAll('.top-tabs .top-tab')].map(x=>x.innerText.replace(/\s+/g,' ').trim())}});
 R.v0=await verC();
 await p.screenshot({path:'/tmp/eot_pesq_vendedor.png'});
 await escrever('joao avila');R.vNome=await verC();                       // sem acentos nem maiúsculas
 await escrever('CONCEIÇÃO');R.vNomeAcento=await verC();                  // com acentos e maiúsculas
 await escrever('ci86cj');R.vMat=await verC();                           // matrícula sem traços
 await escrever('r1300');R.vModelo=await verC();                         // modelo sem espaços
 await escrever('f 900');R.vModelo2=await verC();
 await escrever('4400456');R.vContrato=await verC();
 await escrever('0456');R.vContratoParte=await verC();
 await escrever('pacheco');R.vPacheco=await verC();
 await escrever('pacheco carmindo');R.vOrdem=await verC();               // várias palavras, por qualquer ordem
 await escrever('zzzz');R.vNada=await verC();
 await escrever('rui costa');R.vFora=await verC();                       // só existe em «Fim depois de 12 meses»
 await p.screenshot({path:'/tmp/eot_pesq_vendedor_fora.png'});
 await p.click('.seq-noutros [data-action="v-eot-f"]');await p.waitForTimeout(300);R.vVerTodos=await verC();
 await escrever('renovada');R.vFechada=await verC();                     // só em «Todos»
 await p.click('.ve-meses [data-f="abertos"]');await p.waitForTimeout(300);R.vFechadaAbertos=await verC();
 await p.click('[data-action="eot-q-limpar"]');await p.waitForTimeout(300);R.vLimpar=await verC();
 // «Limpar» com o campo ainda com foco (o Safari não dá foco ao botão): o texto também sai do campo, que continua a ser o mesmo elemento
 await escrever('pacheco');await p.focus('#eot-q');await p.evaluate(()=>{document.getElementById('eot-q')._marca='original';});
 await p.evaluate(()=>document.querySelector('[data-action="eot-q-limpar"]').click());await p.waitForTimeout(300);
 R.vLimparFoco=await p.evaluate(()=>{const e=document.getElementById('eot-q');return {valor:e.value,mesmo:e._marca==='original',foco:document.activeElement===e,rato:matchMedia('(pointer:fine)').matches,
   limpar:!!document.querySelector('[data-action="eot-q-limpar"]'),cards:document.querySelectorAll('.ve-list .ve-card').length,resumo:document.querySelector('.ve-resumo').innerText.replace(/\s+/g,' ').trim()};});
 // o texto passa para as Indicações dos financeiros (mesmo texto) e volta
 await escrever('pacheco');
 await p.click('.top-tabs [data-action="go-vnotif"]');await p.waitForTimeout(700);
 const verN=()=>p.evaluate(()=>{const i=document.getElementById('eot-q');const r=i&&i.getBoundingClientRect();return {barra:!!i,visivel:!!(i&&r.width>200&&r.height>20),valor:i&&i.value,
   linhas:[...document.querySelectorAll('.nt-list .nt-row')].map(x=>(x.querySelector('.nt-eot')||{}).innerText.replace(/\s+/g,' ').trim()),
   res:((document.querySelector('.nt-wrap .seq-res')||{}).innerText||'').replace(/\s+/g,' ').trim(),vazio:((document.querySelector('.bm-vazio')||{}).innerText||'').replace(/\s+/g,' ').trim(),
   todas:!!document.querySelector('[data-action="nt-todas"]'),limpar:!!document.querySelector('[data-action="eot-q-limpar"]'),
   tabs:[...document.querySelectorAll('.top-tabs .top-tab')].map(x=>x.innerText.replace(/\s+/g,' ').trim())}});
 R.nPacheco=await verN();
 await p.screenshot({path:'/tmp/eot_pesq_notif.png'});
 await escrever('adenda');R.nTexto=await verN();                         // o texto da indicação não conta (só cliente, matrícula, modelo e contrato)
 await escrever('conceicao');R.nNome=await verN();
 await escrever('ab12cd');R.nMat=await verN();
 await escrever('r18');R.nModelo=await verN();
 await escrever('4400123');R.nContrato=await verN();
 await escrever('outro vendedor');R.nOutro=await verN();                  // a EOT de outro vendedor não entra
 await escrever('');R.nSemTexto=await verN();
 await escrever('pacheco');
 await p.click('.top-tabs [data-action="go-veot"]');await p.waitForTimeout(500);R.voltaContratos=await verC();
 // sai das EOTs: a pesquisa não passa para outros ecrãs
 await p.evaluate(()=>setState({screen:'list',statusFilter:'all'}));await p.waitForTimeout(300);
 R.saiu=await p.evaluate(()=>S.eotQ);
 await p.evaluate(()=>setState({screen:'veot'}));await p.waitForTimeout(400);R.voltou=await verC();
 // o que se escreve nunca entra como código
 await p.evaluate(()=>{window.__xss=0;});
 await escrever('"><img src=x onerror="window.__xss=1"><b id="xss-b">');
 R.xss=await p.evaluate(()=>({img:!!document.querySelector('#app img[src="x"]'),b:!!document.getElementById('xss-b'),flag:window.__xss,valor:document.getElementById('eot-q').value,
   vazio:(document.querySelector('.gpp-empty')||{}).textContent}));
 await escrever('');
 await V.ctx.close();

 // ===== Vendedor (telemóvel): escrever devagar sem perder o teclado =====
 const M=await abrir('v1',HIST_V,{width:390,height:844},true);const m=M.p;
 await m.evaluate(()=>setState({screen:'veot'}));await m.waitForTimeout(500);
 await m.tap('.eot-busca-ic');await m.waitForTimeout(350);   // no telemóvel a pesquisa é um ícone que cresce até ao campo
 await m.evaluate(()=>{const e=document.getElementById('eot-q');e._marca='original';e.focus();});
 await m.keyboard.type('ci',{delay:60});await m.waitForTimeout(400);
 await m.keyboard.type('86',{delay:400});                                 // devagar: há redesenho entre os dois algarismos
 await m.waitForTimeout(400);await m.keyboard.type('cj',{delay:60});await m.waitForTimeout(500);
 R.movel=await m.evaluate(()=>{const e=document.getElementById('eot-q');return {mesmo:e&&e._marca==='original',foco:document.activeElement===e,valor:e&&e.value,cursor:e&&e.selectionStart,
   cards:[...document.querySelectorAll('.ve-list .ve-card')].length,limpar:!!document.querySelector('[data-action="eot-q-limpar"]'),
   fonte:parseFloat(getComputedStyle(e).fontSize),alto:e.getBoundingClientRect().height,largura:e.getBoundingClientRect().width,
   semScrollLateral:document.documentElement.scrollWidth<=window.innerWidth+1}});
 await m.keyboard.press('Home');await m.keyboard.type('x',{delay:50});await m.waitForTimeout(300);   // cursor a meio do texto: continua onde estava
 R.movelMeio=await m.evaluate(()=>{const e=document.getElementById('eot-q');return {valor:e.value,cursor:e.selectionStart,foco:document.activeElement===e};});
 await m.screenshot({path:'/tmp/eot_pesq_movel.png'});
 await M.ctx.close();

 // ===== Financeiro (computador) =====
 const F=await abrir('f1',HIST_F,{width:1440,height:900});const f=F.p;
 await f.evaluate(()=>{setState({screen:'financeiro'});});await f.waitForTimeout(500);
 const escreverF=async(t)=>{await f.fill('#eot-q',t);await f.waitForTimeout(250);};
 const verF=()=>f.evaluate(()=>{const i=document.getElementById('eot-q');const r=i&&i.getBoundingClientRect();return {barra:!!i,visivel:!!(i&&r.width>200&&r.height>20),valor:i&&i.value,
   tabs:[...document.querySelectorAll('.fin-tabs .vchip')].map(x=>x.textContent.replace(/\s+/g,' ').trim()+(x.classList.contains('on')?' *':'')),
   linhas:[...document.querySelectorAll('.fin-tbl tbody tr')].map(tr=>tr.querySelector('td b').textContent.trim()),
   noutros:((document.querySelector('.seq-noutros')||{}).innerText||'').replace(/\s+/g,' ').trim(),vazio:((document.querySelector('.bm-vazio')||{}).innerText||'').replace(/\s+/g,' ').trim(),
   limpar:!!document.querySelector('[data-action="eot-q-limpar"]'),prazo:(document.querySelector('[data-fin-f="prazo"]')||{}).value,
   prazoTxt:(()=>{const s=document.querySelector('[data-fin-f="prazo"]');return s&&s.selectedOptions[0]?s.selectedOptions[0].textContent:'';})(),
   areas:[...document.querySelectorAll('.top-tabs .top-tab')].map(x=>x.innerText.replace(/\s+/g,' ').trim()),
   buscas:document.querySelectorAll('#app input.sec-q,#app input.tbl-q').length,csv:!!document.querySelector('.tbl-tools [data-action="tbl-csv"]'),ordenar:document.querySelectorAll('.fin-tbl th.tbl-th').length}});
 R.f0=await verF();
 await f.screenshot({path:'/tmp/eot_pesq_financeiro.png'});
 await escreverF('pacheco');R.fPacheco=await verF();
 await escreverF('conceicao');R.fNome=await verF();
 await escreverF('ci 86 cj');R.fMat=await verF();
 await escreverF('r1250rt');R.fModelo=await verF();
 await escreverF('6600333');R.fContrato=await verF();
 await escreverF('zzzz');R.fNada=await verF();
 await escreverF('carteira longe');R.fCarteira=await verF();               // fim a mais de 12 meses: fora da vista
 await f.screenshot({path:'/tmp/eot_pesq_financeiro_fora.png'});
 await f.click('[data-action="eot-q-tudo"]');await f.waitForTimeout(300);R.fCarteiraVer=await verF();
 await f.click('[data-action="eot-q-limpar"]');await f.waitForTimeout(300);R.fCarteiraLimpar=await verF();         // «Limpar» devolve a vista que havia antes do «Ver tudo»
 const reposVista=async()=>{await f.evaluate(()=>setState({finTab:'precisa',finF:{prazo:'',fase:'',resp:'',mapa:'1'}}));await f.waitForTimeout(300);};
 await reposVista();await escreverF('saiu do mapa');R.fSaiuAntes=await verF();     // saiu do mapa: fora da vista
 await f.click('[data-action="eot-q-tudo"]');await f.waitForTimeout(300);R.fSaiuVer=await verF();
 await escreverF('');R.fSaiuApagar=await verF();                                                                   // apagar o texto à mão também
 await reposVista();await escreverF('maria');R.fTratado=await verF();               // tem visto: está em «Já tratados», não em «Precisa de vocês»
 await f.click('[data-action="eot-q-tudo"]');await f.waitForTimeout(300);R.fTratadoVer=await verF();
 await f.click('.fin-tabs [data-t="tratados"]');await f.waitForTimeout(300);R.fTratadoSep=await verF();           // depois do «Ver tudo», muda de separador
 await escreverF('');R.fTratadoSepFim=await verF();                                                               // ao acabar a pesquisa fica o separador que escolheu, com os filtros de antes
 await reposVista();
 // Avisos (mesmo texto) e volta
 await escreverF('pacheco');
 await f.click('.top-tabs [data-s="notificacoes"]');await f.waitForTimeout(700);
 const verA=()=>f.evaluate(()=>{const i=document.getElementById('eot-q');const r=i&&i.getBoundingClientRect();return {barra:!!i,visivel:!!(i&&r.width>200&&r.height>20),valor:i&&i.value,
   linhas:[...document.querySelectorAll('.nt-list .nt-row')].map(x=>(x.querySelector('.nt-eot')||{}).innerText.replace(/\s+/g,' ').trim()),res:((document.querySelector('.nt-wrap .seq-res')||{}).innerText||'').replace(/\s+/g,' ').trim(),
   todas:!!document.querySelector('[data-action="nt-todas"]')}});
 R.aPacheco=await verA();
 await f.screenshot({path:'/tmp/eot_pesq_avisos.png'});
 await escreverF('ci86');R.aMat=await verA();
 await f.click('.top-tabs [data-s="financeiro"]');await f.waitForTimeout(500);R.aVolta=await verF();      // o texto acompanha-os
 await f.click('.top-tabs [data-s="notificacoes"]');await f.waitForTimeout(500);
 await escreverF('');R.aSemTexto=await verA();
 await F.ctx.close();

 // ===== Financeiro (telemóvel): sem scroll lateral nem campo cortado =====
 const FM=await abrir('f1',HIST_F,{width:390,height:844},true);const fm=FM.p;
 await fm.evaluate(()=>setState({screen:'financeiro'}));await fm.waitForTimeout(500);
 await fm.tap('.eot-busca-ic');await fm.waitForTimeout(350);
 await fm.fill('#eot-q','pacheco');await fm.waitForTimeout(300);
 R.fMovel=await fm.evaluate(()=>{const e=document.getElementById('eot-q');const r=e.getBoundingClientRect();return {largura:Math.round(r.width),esq:Math.round(r.left),dir:Math.round(r.right),fonte:parseFloat(getComputedStyle(e).fontSize),alto:Math.round(r.height),
   semScrollLateral:document.documentElement.scrollWidth<=window.innerWidth+1,linhas:document.querySelectorAll('.fin-tbl tbody tr').length,limpar:!!document.querySelector('[data-action="eot-q-limpar"]')};});
 await fm.screenshot({path:'/tmp/eot_pesq_financeiro_movel.png'});
 await FM.ctx.close();

 R.erros=erros;R.alertas=alertas;console.log(JSON.stringify(R,null,1));
 const nomes=a=>JSON.stringify(a);
 const ok={
  'vendedor, Contratos: barra visível, com nome acessível, ao lado dos separadores':R.v0.barra&&R.v0.visivel&&/Procurar/.test(R.v0.nome||'')&&/contrato/i.test(R.v0.nome||'')&&R.v0.tabs.length===2&&/Contratos/.test(R.v0.tabs[0])&&/Indicações dos financeiros/.test(R.v0.tabs[1]),
  'vendedor: sem texto, a lista é a de sempre (Em aberto) e sem botão Limpar':nomes(R.v0.cards)===nomes(['JOÃO ÁVILA CONCEIÇÃO','Maria Sousa Pacheco','Carmindo Jorge da Silva Pacheco'])&&!R.v0.limpar&&R.v0.resumo==='6 contratos atribuídos a ti · 1 precisam de ação'&&nomes(R.v0.chips)===nomes(['Em aberto *','⚠️ Precisam de ação (1)','Fim depois de 12 meses (1)','Todos']),
  'nome do cliente sem acentos nem maiúsculas («joao avila» e «CONCEIÇÃO»)':nomes(R.vNome.cards)===nomes(['JOÃO ÁVILA CONCEIÇÃO'])&&nomes(R.vNomeAcento.cards)===nomes(['JOÃO ÁVILA CONCEIÇÃO'])&&/^1 resultado para «joao avila»$/.test(R.vNome.resumo)&&R.vNome.limpar,
  'matrícula escrita sem traços («ci86cj») e modelo sem espaços («r1300»)':nomes(R.vMat.cards)===nomes(['JOÃO ÁVILA CONCEIÇÃO'])&&nomes(R.vModelo.cards)===nomes(['JOÃO ÁVILA CONCEIÇÃO'])&&nomes(R.vModelo2.cards)===nomes(['Maria Sousa Pacheco']),
  'n.º de contrato, inteiro ou só uma parte':nomes(R.vContrato.cards)===nomes(['Maria Sousa Pacheco'])&&nomes(R.vContratoParte.cards)===nomes(['Maria Sousa Pacheco']),
  'várias palavras, por qualquer ordem («pacheco carmindo»)':nomes(R.vPacheco.cards)===nomes(['Maria Sousa Pacheco','Carmindo Jorge da Silva Pacheco'])&&nomes(R.vOrdem.cards)===nomes(['Carmindo Jorge da Silva Pacheco'])&&/^2 resultados para «pacheco»$/.test(R.vPacheco.resumo),
  'sem resultados: diz o que procurou':R.vNada.cards.length===0&&/Nada encontrado para «zzzz»/.test(R.vNada.vazio)&&!R.vNada.noutros&&/^0 resultados para «zzzz»$/.test(R.vNada.resumo),
  'contrato noutra lista (Fim depois de 12 meses): avisa e «Ver em Todos» mostra-o':R.vFora.cards.length===0&&/também encontra 1 contrato fora desta lista/.test(R.vFora.noutros)&&nomes(R.vVerTodos.cards)===nomes(['Rui Costa, Lda'])&&!R.vVerTodos.noutros&&/Todos \*$/.test(R.vVerTodos.chips[R.vVerTodos.chips.length-1]),
  'contrato fechado só aparece em Todos (e em Em aberto avisa que existe)':nomes(R.vFechada.cards)===nomes(['Ana Renovada'])&&R.vFechadaAbertos.cards.length===0&&/também encontra 1 contrato/.test(R.vFechadaAbertos.noutros)&&/Em aberto \*/.test(R.vFechadaAbertos.chips[0]),
  'as contagens dos chips não mudam com a pesquisa':/Precisam de ação \(\d+\)/.test(R.vNome.chips[1])&&R.vNome.chips[1].replace(' *','')===R.v0.chips[1].replace(' *',''),
  '«Limpar» apaga o texto e repõe a lista':R.vLimpar.valor===''&&!R.vLimpar.limpar&&R.vLimpar.cards.length===3,
  '«Limpar» com o campo ainda focado (Safari): apaga o texto do campo, mantém o elemento e devolve o foco quando há rato':R.vLimparFoco.valor===''&&R.vLimparFoco.mesmo&&!R.vLimparFoco.limpar&&R.vLimparFoco.cards===3&&/^6 contratos/.test(R.vLimparFoco.resumo)&&(!R.vLimparFoco.rato||R.vLimparFoco.foco),
  'Indicações dos financeiros: barra visível e o mesmo texto do separador anterior':R.nPacheco.barra&&R.nPacheco.visivel&&R.nPacheco.valor==='pacheco'&&R.nPacheco.tabs.length===2,
  'Indicações: filtra pelo cliente (só as duas Pacheco), diz quantas e não oferece «Marcar todas» enquanto filtra':nomes(R.nPacheco.linhas.map(x=>x.replace(/^EOT \d+ · /,'')))===nomes(['Carmindo Jorge da Silva Pacheco · R 18','Maria Sousa Pacheco · F 900 R'])&&/^2 de 3 indicações para «pacheco»$/.test(R.nPacheco.res)&&!R.nPacheco.todas,
  'Indicações: o texto da indicação não conta; nome sem acentos, matrícula, modelo e contrato contam':R.nTexto.linhas.length===0&&/Nada encontrado/.test(R.nTexto.vazio)&&R.nNome.linhas.length===1&&/JOÃO ÁVILA/.test(R.nNome.linhas[0])&&
    R.nMat.linhas.length===1&&/Maria Sousa/.test(R.nMat.linhas[0])&&R.nModelo.linhas.length===1&&/Carmindo/.test(R.nModelo.linhas[0])&&R.nContrato.linhas.length===1&&/JOÃO ÁVILA/.test(R.nContrato.linhas[0]),
  'Indicações: a EOT de outro vendedor não aparece; sem texto voltam as 3 e o «Marcar todas»':R.nOutro.linhas.length===0&&R.nSemTexto.linhas.length===3&&R.nSemTexto.todas&&!R.nSemTexto.limpar&&R.nSemTexto.res==='',
  'voltar a Contratos mantém o texto e o filtro':R.voltaContratos.valor==='pacheco'&&nomes(R.voltaContratos.cards)===nomes(['Maria Sousa Pacheco','Carmindo Jorge da Silva Pacheco']),
  'sair das EOTs apaga a pesquisa':R.saiu===''&&R.voltou.valor===''&&R.voltou.cards.length===3,
  'o que se escreve nunca entra como código':!R.xss.img&&!R.xss.b&&!R.xss.flag&&/img src=x/.test(R.xss.valor)&&/Nada encontrado para «"><img src=x/.test(R.xss.vazio||''),
  'telemóvel: o campo é o mesmo elemento, com foco e cursor no fim, mesmo a escrever devagar':R.movel.mesmo&&R.movel.foco&&R.movel.valor==='ci86cj'&&R.movel.cursor===6&&R.movel.cards===1&&R.movel.limpar,
  'telemóvel: cursor a meio do texto continua onde estava':R.movelMeio.valor==='xci86cj'&&R.movelMeio.cursor===1&&R.movelMeio.foco,
  'telemóvel: letra de 16 px, campo com 44 px ou mais e sem scroll lateral':R.movel.fonte>=16&&R.movel.alto>=44&&R.movel.semScrollLateral&&R.movel.largura>200,
  'financeiro: barra visível por cima dos separadores, sem texto a lista é a de sempre':R.f0.barra&&R.f0.visivel&&R.f0.valor===''&&!R.f0.limpar&&R.f0.areas.length===2&&nomes(R.f0.tabs)===nomes(['Precisa de vocês 4 *','Já tratados 1','Todos 6']),
  'financeiro: uma só barra de pesquisa (a caixa «Pesquisar nesta tabela» saiu da lista; o CSV e a ordenação ficaram)':R.f0.buscas===1&&R.f0.csv&&R.f0.ordenar>=5,
  'financeiro: cliente, matrícula, modelo e contrato (sem acentos, várias palavras); as contagens dos separadores seguem a pesquisa':nomes(R.fPacheco.linhas)===nomes(['Carmindo Jorge da Silva Pacheco'])&&nomes(R.fPacheco.tabs)===nomes(['Precisa de vocês 1 *','Já tratados 1','Todos 2'])&&/também encontra 1 contrato fora desta vista/.test(R.fPacheco.noutros)&&
    nomes(R.fNome.linhas)===nomes(['JOÃO ÁVILA CONCEIÇÃO'])&&nomes(R.fMat.linhas)===nomes(['JOÃO ÁVILA CONCEIÇÃO'])&&nomes(R.fModelo.linhas)===nomes(['Outro Vendedor Cliente'])&&nomes(R.fContrato.linhas)===nomes(['Outro Vendedor Cliente']),
  'financeiro: sem resultados diz o que procurou':R.fNada.linhas.length===0&&/Nada encontrado/.test(R.fNada.vazio)&&/«zzzz»/.test(R.fNada.vazio)&&!R.fNada.noutros,
  'financeiro: contrato em carteira avisa e «Ver tudo» mostra-o (separador Todos, «Todos, com a carteira»)':R.fCarteira.linhas.length===0&&/também encontra 1 contrato fora desta vista/.test(R.fCarteira.noutros)&&
    nomes(R.fCarteiraVer.linhas)===nomes(['Cliente Carteira Longe'])&&/Todos 1 \*/.test(R.fCarteiraVer.tabs[2])&&R.fCarteiraVer.prazo==='tudo'&&R.fCarteiraVer.prazoTxt==='Todos, com a carteira'&&!R.fCarteiraVer.noutros,
  'financeiro: «Limpar» (ou apagar o texto) depois do «Ver tudo» volta à vista de antes, sem a lista toda':R.fCarteiraLimpar.valor===''&&nomes(R.fCarteiraLimpar.tabs)===nomes(['Precisa de vocês 4 *','Já tratados 1','Todos 6'])&&R.fCarteiraLimpar.prazo===''&&R.fCarteiraLimpar.linhas.length===4&&
    R.fSaiuApagar.valor===''&&nomes(R.fSaiuApagar.tabs)===nomes(['Precisa de vocês 4 *','Já tratados 1','Todos 6'])&&R.fSaiuApagar.prazo==='',
  'financeiro: se mudar de separador depois do «Ver tudo», ao acabar a pesquisa fica nesse separador (e sem o «Ver tudo»)':R.fTratadoSep.prazo==='tudo'&&/Já tratados 1 \*/.test(R.fTratadoSep.tabs[1])&&
    R.fTratadoSepFim.valor===''&&R.fTratadoSepFim.prazo===''&&nomes(R.fTratadoSepFim.tabs)===nomes(['Precisa de vocês 4','Já tratados 1 *','Todos 6']),
  'financeiro: contrato que saiu do mapa avisa e «Ver tudo» mostra-o':R.fSaiuAntes.linhas.length===0&&/também encontra 1 contrato/.test(R.fSaiuAntes.noutros)&&nomes(R.fSaiuVer.linhas)===nomes(['Cliente Saiu do Mapa'])&&!R.fSaiuVer.noutros,
  'financeiro: contrato com visto, em «Precisa de vocês», avisa e «Ver tudo» mostra-o':R.fTratado.linhas.length===0&&/também encontra 1 contrato/.test(R.fTratado.noutros)&&nomes(R.fTratado.tabs)===nomes(['Precisa de vocês 0 *','Já tratados 1','Todos 1'])&&nomes(R.fTratadoVer.linhas)===nomes(['Maria Sousa Pacheco']),
  'financeiro, Avisos: barra visível com o mesmo texto; filtra as indicações dos vendedores':R.aPacheco.barra&&R.aPacheco.visivel&&R.aPacheco.valor==='pacheco'&&R.aPacheco.linhas.length===2&&/^2 de 4 indicações para «pacheco»$/.test(R.aPacheco.res)&&!R.aPacheco.todas&&R.aMat.linhas.length===1&&
    R.aVolta.valor==='ci86'&&nomes(R.aVolta.linhas)===nomes(['JOÃO ÁVILA CONCEIÇÃO'])&&R.aSemTexto.linhas.length===4&&R.aSemTexto.todas,
  'financeiro, telemóvel: campo inteiro no ecrã, letra de 16 px e sem scroll lateral':R.fMovel.esq>=0&&R.fMovel.dir<=390&&R.fMovel.largura>200&&R.fMovel.fonte>=16&&R.fMovel.alto>=44&&R.fMovel.semScrollLateral&&R.fMovel.limpar&&R.fMovel.linhas===1,
  'sem erros JS nem alertas':!erros.length&&!alertas.length};
 let n=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)n++;}
 console.log(n?`FALHOU (${n})`:'Pesquisa nas EOTs correta');await b.close();srv.close();process.exit(n?1:0);})().catch(e=>{console.error(e);process.exit(1);});
