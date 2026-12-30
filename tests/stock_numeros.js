// Stock e números no desenho por tópicos (22/12/2026), parte do grupo Usadas: Stock, Depreciação, Margem, Retomas, Desempenho e Melhorias (chefe).
// Cada ecrã usa o desenho das listas e das EOTs: cabeçalho com título, mosaicos, cartões com ícone e título, tabelas em cartão que deslizam
// para o lado e a explicação numa nota que fica fechada. Só mudou a apresentação: os campos, os botões e as ações são os de sempre (o teste
// confirma os que mais pesam), os valores do Stock já não aparecem cortados e o relatório do Desempenho para imprimir continua com o desenho de sempre.
// Dia fixo (22/12/2026). Dados fictícios.
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],alertas=[];
 const HOJE=new Date('2026-12-22T12:00:00');const ym='2026/12',mes='2026-12';
 const d=n=>{const x=new Date(HOJE);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
 const R=(id,v,status,extra)=>Object.assign({id,vendedor_id:v,status,id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',type:'MN',neg:mes+'-02',mes1:ym,pvp:24500,contacto:'912 000 00'+id,updated_at:HOJE.toISOString(),status_updated_at:d(id)},extra||{});
 // duas vendas de usadas este mês: uma ligada ao stock por matrícula e uma venda a comerciante
 const recs=[R(1,'v1','Quente'),R(10,'v2','Retail',{type:'MU',model:'F 900 R',version:'',mat:'CC-22-CC',pvp:9500,neg:mes+'-02',col_298:mes+'-02'}),
   R(11,'v2','Retail',{type:'MU',venda_direta:true,id_cliente:'Comércio Teste',pvp:5000,valor_entrada:5200,neg:mes+'-03',col_298:mes+'-03'})];
 const stock=[{id:51,modelo:'R 1250 GS',matricula:'AA-00-AA',ano:2021,kms:30000,data_rececao:d(120),valor_entrada:13800,valor_min:14500,valor_anunciado:15900,valor_campanha:15500,categoria:'usada',estado:'Disponível',maxterauto:true},
   {id:53,modelo:'F 900 R',matricula:'CC-22-CC',ano:2020,kms:21000,data_rececao:d(250),valor_entrada:8000,valor_min:9000,valor_anunciado:9500,dep_manual:400,prep_garantia:200,categoria:'usada',estado:'A negociar',negociado_por:'v1',maxterauto:true},
   {id:54,modelo:'F 900 GS',matricula:'DD-33-DD',ano:2024,kms:9000,data_rececao:d(20),valor_entrada:13800,valor_min:14500,valor_anunciado:15000,categoria:'usada',estado:'Disponível',maxterauto:false},
   {id:56,modelo:'S 1000 XR',matricula:'FF-55-FF',ano:2019,kms:44000,data_rececao:d(190),valor_entrada:11200,valor_min:12600,valor_anunciado:13500,categoria:'usada',estado:'Vendida',maxterauto:true,tem_seguro:true,seguro_anulado:false,venda_ficticia:12700},
   {id:57,modelo:'R nineT',matricula:'GG-66-GG',ano:2017,kms:38000,data_rececao:d(400),valor_entrada:10400,valor_min:11000,valor_anunciado:12000,categoria:'usada',estado:'Vendida',maxterauto:false},
   {id:58,modelo:'R 1200 R',matricula:'HH-77-HH',ano:2018,kms:52000,data_rececao:d(300),valor_entrada:9800,valor_min:10500,valor_anunciado:11500,categoria:'usada',estado:'Vendida',maxterauto:false},
   {id:60,modelo:'F 750 GS',matricula:'KK-99-KK',ano:2019,kms:47000,data_rececao:d(330),valor_entrada:7900,valor_min:8800,valor_anunciado:9400,categoria:'usada',estado:'Vendida',maxterauto:false}];
 const retomas=[{id:1,criado_em:d(40)+'T10:00:00Z',vendedor_id:'v1',matricula:'11-AA-22',modelo:'R 1250 GS',ano:2020,kms:40000,extras:'Malas',valor_retoma:9000,preparacao:300,valor_venda:12500,venda_minima:11800,estado:'proposta',notas:null},
   {id:2,criado_em:d(20)+'T10:00:00Z',cliente:'Outro Cliente',modelo:'R 1250 GS',ano:2020,kms:52000,valor_retoma:8500,preparacao:null,valor_venda:12000,venda_minima:null,estado:'recusada',notas:'Achou pouco'},
   {id:3,criado_em:d(5)+'T10:00:00Z',vendedor_id:'v2',matricula:'33-BB-44',modelo:'F 900 XR',ano:2022,kms:12000,valor_retoma:7800,preparacao:200,valor_venda:9900,venda_minima:9400,estado:'aceite',notas:'Fica com a retoma'}];
 const preparar=async(vw,vh)=>{const ctx=await b.newContext({viewport:{width:vw,height:vh}});await ctx.clock.setFixedTime(HOJE);const p=await ctx.newPage();
   p.on('pageerror',e=>erros.push(e.message));p.on('dialog',x=>{alertas.push(x.message());x.dismiss();});
   await p.route('**/*',r=>{if(r.request().url().startsWith('file:'))return r.continue();return r.fulfill({status:200,contentType:'application/json',body:'[]'});});
   await p.goto('file://'+FILE);await p.waitForTimeout(500);
   await p.evaluate(([recs,stock,retomas])=>{S.token='t';S.me={id:'c1',nome:'Chefe',role:'admin',linha:'motorrad',areas:[]};
     S.team=[S.me,{id:'v1',nome:'Vera Vendas',role:'vendedor'},{id:'v2',nome:'Victor Valente',role:'vendedor'}];
     S.records=recs;S.stockLoaded=true;S.stock=stock;S.retomas=retomas;S.margens={'10':{negocio_id:10,margem:-250}};S._dzMargOk=true;S._dzMarg=false;S._dzStock=false;
     S.loading=false;S.perTipo='mes';S.dashMes='2026/12';S.depTaxa=1.5;},[recs,stock,retomas]);
   return {p,ctx};};
 const ir=async(p,js)=>{await p.evaluate(`(${js})()`);await p.waitForTimeout(350);};
 const sec=(s,extra)=>`()=>{S.screen="dashboard";S.gppSec="${s}";S.perTipo="mes";S.dashMes="${ym}";S.eoNotas={};S.stockAdding=false;S.stockVendOpen=false;S.depVendOpen=false;S.dmsPrev=null;S.dmsErr="";S.dmsMsg="";S.retForm=null;S.retF="";S.retErr="";${extra||''}render();}`;
 const ok={};const T=(k,v)=>{ok[k]=!!v;};const dep=(k,o)=>{if(process.env.DEPURAR)console.log('  ·',k,JSON.stringify(o));};
 const pag=p=>p.evaluate(()=>{const d=document.documentElement,c=document.querySelector('#app .content'),g=c&&c.querySelector('.eo-page');return {sw:Math.max(d.scrollWidth,c?c.scrollWidth:0),iw:innerWidth,gr:g?Math.round(g.getBoundingClientRect().right):0};});
 const bx=`const bx=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),b:Math.round(r.bottom),r:Math.round(r.right)};};const tx=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';`;
 // a página do ecrã: título, largura, cartões (título, etiqueta, se é tabela) e restos do desenho antigo
 const medir=p=>p.evaluate(`(()=>{${bx}
   const ct=document.querySelector('#app .content');const pgs=ct?[...ct.querySelectorAll('.eo-page')]:[];const pg=pgs[0];if(!pg)return {pg:false,n:0};
   const par=pg.parentElement,cs=getComputedStyle(par);
   return {pg:true,n:pgs.length,box:bx(pg),disp:Math.round(par.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)),
     titulo:tx(pg.querySelector('.eo-h')),sub:tx(pg.querySelector('.eo-h-s')),
     cards:[...pg.querySelectorAll('section.eo-top')].map(e=>({t:tx(e.querySelector('.eo-top-t')),tag:tx(e.querySelector('.eo-top-d .eo-tag')),tabela:e.matches('.eo-tabela'),ico:!!e.querySelector('.eo-top-h svg'),box:bx(e)})),
     velho:[...pg.querySelectorAll('.gpp-tot-head,.stock-head,.gpp-pend-desc,.mg-cards,.dz-cab')].length,
     notas:[...pg.querySelectorAll('details.eo-nota')].map(e=>({t:tx(e.querySelector('summary')),aberta:e.open})),
     stats:[...pg.querySelectorAll('.lc-cards .mg-card')].map(e=>({k:tx(e.querySelector('.mg-k')),v:tx(e.querySelector('.mg-v')),box:bx(e)}))};})()`);
 const larguraCerta=M=>M.pg&&Math.abs(M.box.w-M.disp)<=2;
 const tem=(M,tit)=>M.pg&&M.cards.some(c=>c.t.toLowerCase()===tit.toLowerCase());

 try{
 // ============ computador (1536×864, o ThinkPad a 125 %) ============
 let {p,ctx}=await preparar(1536,864);

 // ---------- Stock ----------
 await ir(p,sec('stock'));
 let M=await medir(p);dep('stock',{t:M.titulo,sub:M.sub,cards:M.cards.map(c=>[c.t,c.tag]),stats:M.stats.map(s=>[s.k,s.v]),box:M.box,disp:M.disp,notas:M.notas});
 T('Stock: página do desenho por tópicos, só uma, à largura toda do ecrã (sem limite fixo), com o título «Stock de usadas»',larguraCerta(M)&&M.n===1&&/^Stock de usadas$/i.test(M.titulo));
 T('Stock: nenhum resto do desenho antigo (cabeçalho solto, nota solta, mosaicos antigos)',M.pg&&M.velho===0);
 T('Stock: três mosaicos com os números certos (2 disponíveis, 1 a negociar, 4 vendidas), lado a lado',M.stats.length===3&&M.stats.map(s=>s.k+':'+s.v).join('|').toLowerCase()==='disponíveis:2|a negociar:1|vendidas:4'&&new Set(M.stats.map(s=>s.box.y)).size===1);
 const st1=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const a=pg.querySelector('.eo-head-a');
   const tb=pg.querySelector('section.eo-tabela table.stock-tbl');const lin=tb?[...tb.tBodies[0].rows]:[];
   return {acoes:a?[...a.querySelectorAll('[data-action]')].map(x=>x.dataset.action):[],dms:!!(a&&a.querySelector('input#dms-file')),
     cab:tb?[...tb.tHead.rows[0].cells].map(tx).filter(Boolean):[],campos:tb?tb.querySelectorAll('input,select').length:-1,linhas:lin.length,
     lista:lin.map(r=>[tx(r.querySelector('.st-nome')).replace(/ [A-Z]{2}-\\d\\d-[A-Z]{2}$/,''),tx(r.querySelector('.st-dias')),tx(r.querySelector('.st-preco b')),tx(r.cells[4]),tx(r.querySelector('.st-av')),(r.querySelector('.st-av .atag')||{className:''}).className.replace('atag ','')].join('|')),
     avisos:[...pg.children].filter(e=>e.matches('.stock-warn')).map(tx),
     nota:pg.querySelector('details.eo-nota')?tx(pg.querySelector('details.eo-nota summary')):'',
     rec:(()=>{const r=pg.querySelector('.eo-rec');const h=r&&r.querySelector('.eo-rec-h');return r?{aberto:r.classList.contains('open'),exp:h.getAttribute('aria-expanded'),role:h.getAttribute('role'),t:tx(h.querySelector('.eo-top-t')),n:tx(h.querySelector('.eo-tag')),tabela:!!r.querySelector('table'),acao:h.dataset.action}:null;})()};})()`);
 dep('stock2',st1);
 T('Stock: no cabeçalho ficam os botões de sempre (importar do DMS, Excel, PDF, Adicionar usada)',st1.dms&&['stock-export-csv','stock-export-pdf','stock-add'].every(a=>st1.acoes.includes(a)));
 T('Stock: a lista das motas por vender está num cartão com a etiqueta «3», só com modelo, matrícula, dias, preço, estado e aviso (sem campos à vista)',M.cards.some(c=>/por vender/i.test(c.t)&&c.tabela&&c.tag==='3')&&st1.linhas===3&&st1.campos===0&&st1.cab.join('|')==='Modelo|Matrícula|Dias|Preço|Estado|Aviso');
 T('Stock: a mais antiga primeiro; preço de campanha quando há; um aviso por mota (rever o preço aos 90 dias a âmbar e aos 180 a vermelho, falta no Maxterauto)',
   st1.lista.join(' ; ').replace(/\u202f|\u00a0/g,' ')==='F 900 R|250|9 500 €|A negociarVera|Rever o preço|atag-al ; R 1250 GS|120|15 500 €|Disponível|Rever o preço|atag-av ; F 900 GS|20|15 000 €|Disponível|Falta no Maxterauto|atag-av');
 T('Stock: antes da lista só os avisos que não podem ficar escondidos (vendida no Maxterauto e seguro por anular)',st1.avisos.length===2&&/vendida ainda no Maxterauto/.test(st1.avisos[0])&&/seguro por anular/.test(st1.avisos[1]));
 T('Stock: «Vendidas» é um cartão fechado com a etiqueta «4» (botão com aria-expanded=false); a explicação dos vendedores fica numa nota fechada',st1.rec&&!st1.rec.aberto&&st1.rec.exp==='false'&&st1.rec.role==='button'&&st1.rec.t==='Vendidas'&&st1.rec.n==='4'&&!st1.rec.tabela&&st1.rec.acao==='stock-vend-toggle'&&/Quem vê o quê/.test(st1.nota));
 // um toque na mota abre a ficha por baixo da linha, com os campos de sempre
 const abrirMota=async id=>{await p.click(`.stock-tbl .st-nome[data-id="${id}"]`);await p.waitForTimeout(200);};
 await abrirMota(51);
 const ficha=await p.evaluate(()=>{const d=document.querySelector('.stock-tbl .st-det'),n=document.querySelector('.st-nome[data-id="51"]');if(!d)return null;return {campos:new Set([...d.querySelectorAll('[data-stock-f]')].map(x=>x.dataset.stockF)).size,
   exp:n.getAttribute('aria-expanded'),foco:document.activeElement===n,depois:d.previousElementSibling===n.closest('tr'),botoes:[...d.querySelectorAll('[data-action]')].map(x=>x.dataset.action),
   dentro:d.getBoundingClientRect().right<=d.closest('table').getBoundingClientRect().right+1,linhas:d.closest('tbody').rows.length};});
 dep('ficha',ficha);
 T('Stock: um toque na mota abre a ficha logo por baixo da linha (16 campos, Maxterauto, seguro, consignada e apagar), com o foco na mota e aria-expanded=true',ficha&&ficha.campos===16&&ficha.exp==='true'&&ficha.foco&&ficha.depois&&ficha.linhas===4&&ficha.dentro&&['stock-toggle-max','stock-toggle-seguro','stock-toggle-consig','stock-del'].every(a=>ficha.botoes.includes(a)));
 // os valores já não aparecem cortados
 const cortes=await p.evaluate(()=>{const r=document.querySelector('section.eo-tabela table.stock-tbl .st-det');const q=f=>r.querySelector('[data-stock-f="'+f+'"]');
   const med=e=>e?{w:Math.round(e.getBoundingClientRect().width),corta:e.scrollWidth>e.clientWidth+1}:null;
   return {ano:med(q('ano')),kms:med(q('kms')),mat:med(q('matricula')),ent:med(q('valor_entrada')),min:med(q('valor_min')),anun:med(q('valor_anunciado')),est:med(q('estado')),neg:med(q('negociado_por')),val:[q('ano').value,q('kms').value,q('matricula').value,q('valor_entrada').value]};});
 dep('cortes',cortes);
 T('Stock: o ano, os km, a matrícula e os valores em euros cabem inteiros nos campos (antes «2021» aparecia como «20»)',cortes.ano.w>=64&&!cortes.ano.corta&&cortes.kms.w>=72&&!cortes.kms.corta&&cortes.mat.w>=100&&!cortes.mat.corta&&!cortes.ent.corta&&!cortes.min.corta&&!cortes.anun.corta&&cortes.ent.w>=88&&cortes.min.w>=88&&cortes.anun.w>=88&&cortes.val.join('|')==='2021|30000|AA-00-AA|13800');
 T('Stock: o estado e o «negociado por» têm largura para o texto todo («Disponível», «A negociar»)',cortes.est.w>=118&&cortes.neg.w>=100);
 await abrirMota(51);
 T('Stock: outro toque fecha a ficha',await p.evaluate(()=>!document.querySelector('.stock-tbl .st-det')&&document.querySelector('.st-nome[data-id="51"]').getAttribute('aria-expanded')==='false'));
 // o teclado também abre (a mota é um botão)
 await p.focus('.stock-tbl .st-nome[data-id="54"]');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 T('Stock: Enter na mota abre a ficha dela e só a dela',await p.evaluate(()=>{const d=document.querySelectorAll('.stock-tbl .st-det');return d.length===1&&d[0].previousElementSibling.dataset.id==='54';}));
 // ordenar e pesquisar levam a ficha junto da sua mota
 await p.click('section.eo-tabela table.stock-tbl thead th:nth-child(4)');await p.waitForTimeout(150);
 const ord=await p.evaluate(()=>[...document.querySelector('section.eo-tabela table.stock-tbl').tBodies[0].rows].map(r=>r.classList.contains('tr-det')?'ficha':r.dataset.id).join(','));
 dep('ordem',ord);
 T('Stock: ordenar por preço leva a ficha aberta junto da sua mota (53 9 500, 54 15 000 e a ficha, 51 15 500)',ord==='53,54,ficha,51');
 const vis=await p.evaluate(()=>{const tb=document.querySelector('section.eo-tabela table.stock-tbl');tblFiltrar(tb,'F 900 R');const v=[...tb.tBodies[0].rows].filter(r=>r.style.display!=='none').map(r=>r.classList.contains('tr-det')?'ficha':r.dataset.id).join(',');tblFiltrar(tb,'');return v;});
 T('Stock: a pesquisa esconde a mota e a ficha dela ao mesmo tempo',vis==='53');
 // marcar como vendida na ficha: a mota vai para «Vendidas», que se abrem, sem a ficha desaparecer
 await p.selectOption('.st-det select[data-stock-f="estado"]','Vendida');await p.waitForTimeout(350);
 T('Stock: passar a Vendida na ficha abre «Vendidas» com a mesma ficha à vista',await p.evaluate(()=>{const r=document.querySelector('.eo-rec');const d=r&&r.querySelector('.st-det');return !!d&&d.previousElementSibling.dataset.id==='54'&&document.querySelectorAll('.st-det').length===1;}));
 await p.selectOption('.st-det select[data-stock-f="estado"]','Disponível');await p.waitForTimeout(350);
 await p.evaluate(()=>{S.stockVendOpen=false;S.stockAberto=null;S.tblSort={};render();});await p.waitForTimeout(150);
 // abrir e fechar as vendidas (rato e teclado)
 await p.click('.eo-rec-h');await p.waitForTimeout(250);
 const vend=await p.evaluate(()=>{const tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';const r=document.querySelector('.eo-rec');const h=r.querySelector('.eo-rec-h');return {aberto:r.classList.contains('open'),exp:h.getAttribute('aria-expanded'),linhas:r.querySelectorAll('tbody tr.st-row').length,avisos:[...r.querySelectorAll('tbody tr.st-row .st-av')].map(tx).filter(Boolean),scroll:!!r.querySelector('.eo-scroll table')};});
 T('Stock: carregar em «Vendidas» abre o cartão com as 4 vendidas (aria-expanded=true); a que ainda está anunciada tem o aviso na linha',vend.aberto&&vend.exp==='true'&&vend.linhas===4&&vend.avisos.join('|')==='Tirar do Maxterauto'&&vend.scroll);
 await p.focus('.eo-rec-h');await p.keyboard.press('Enter');await p.waitForTimeout(250);
 T('Stock: Enter no cabeçalho de «Vendidas» fecha-o outra vez (teclado)',await p.evaluate(()=>{const r=document.querySelector('.eo-rec');return !r.classList.contains('open')&&!r.querySelector('table');}));
 // adicionar: o formulário abre dentro da página e o botão sai do cabeçalho
 await p.click('[data-action="stock-add"]');await p.waitForTimeout(250);
 const add=await p.evaluate(()=>{const pg=document.querySelector('#app .content .eo-page');return {form:!!pg.querySelector(':scope > .stock-form'),campos:pg.querySelectorAll('.stock-form [id^="sf-"]').length,btn:!!pg.querySelector('.eo-head-a [data-action="stock-add"]'),cancelar:!!pg.querySelector('[data-action="stock-cancel"]'),guardar:!!pg.querySelector('[data-action="stock-save-new"]'),mx:getComputedStyle(pg.querySelector('.stock-form')).marginLeft};});
 T('Stock: «Adicionar usada» abre o formulário dentro da página (sem margem de lado), com os campos, «Cancelar» e «Adicionar usada», e o botão sai do cabeçalho',add.form&&add.campos>=8&&!add.btn&&add.cancelar&&add.guardar&&add.mx==='0px');
 await p.click('[data-action="stock-cancel"]');await p.waitForTimeout(250);
 // importar do DMS: o painel de confirmação e os avisos ficam na página
 await ir(p,sec('stock','const base=[{fila:2,matricula:"AA-00-AA",vin:"WB10000000000001",modelo:"R 1250 GS",modelo_dms:"R 1250 GS",cor:"Branco",potencia:100,data_rececao:"2026-08-01",data_matricula:"2021-05-10",ano:2021,valor_entrada:12300,valor_compra_dms:10000,iva:true,tipo_compra:"Retoma",dias_dms:143,marca:"BMW",carroceria:"Motociclo",naoMota:false},{fila:3,matricula:"ZZ-99-ZZ",vin:"WB10000000000002",modelo:"F 900 XR",modelo_dms:"F 900 XR",cor:"Cinzento",potencia:77,data_rececao:"2026-11-20",data_matricula:"2022-03-01",ano:2022,valor_entrada:8900,valor_compra_dms:8900,iva:false,tipo_compra:"Compra",dias_dms:30,marca:"BMW",carroceria:"Motociclo",naoMota:false}];S.dmsPrev=Object.assign({nome:"VU - Stock VU.xlsx",faltam:[]},dmsComparar(base,S.stock));S.dmsErr="Não encontrei o cabeçalho.";'));
 const dms=await p.evaluate(()=>{const pg=document.querySelector('#app .content .eo-page');const e=pg.querySelector(':scope > .error');return {prev:!!pg.querySelector('.dms-prev'),linhas:pg.querySelectorAll('.dms-prev tbody tr').length,confirmar:!!pg.querySelector('[data-action="dms-confirmar"]'),cancelar:!!pg.querySelector('[data-action="dms-cancelar"]'),erro:e?e.textContent:'',mx:e?getComputedStyle(e).marginLeft:''};});
 dep('dms',dms);
 T('Stock · importar do DMS: o painel de confirmação (2 linhas, Importar e Cancelar) e o aviso de erro ficam dentro da página, sem margens de lado',dms.prev&&dms.linhas===2&&dms.confirmar&&dms.cancelar&&/cabeçalho/.test(dms.erro)&&dms.mx==='0px');
 const P1=await pag(p);T('Stock: a página não sai pelo lado',P1.sw<=P1.iw);

 // ---------- Depreciação ----------
 await ir(p,sec('depreciacao'));
 M=await medir(p);dep('dep',{t:M.titulo,sub:M.sub,cards:M.cards.map(c=>[c.t,c.tag]),notas:M.notas});
 T('Depreciação: página do desenho por tópicos à largura disponível, com o título «Calculadora de depreciação» e a linha «3 por vender · 4 vendidas»',larguraCerta(M)&&M.n===1&&/^Calculadora de depreciação$/i.test(M.titulo)&&/3.*por vender.*4.*vendidas/i.test(M.sub)&&M.velho===0);
 const dp=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const t=pg.querySelector('.eo-tabela table.dep-tbl');const rec=pg.querySelector('.eo-rec');
   return {barra:!!pg.querySelector(':scope > .eo-bar.dep-taxa #dep-taxa-inp'),taxa:(pg.querySelector('#dep-taxa-inp')||{}).value,linhas:t?t.tBodies[0].rows.length:0,rodape:t?tx(t.tFoot):'',
     dep:t?[...t.querySelectorAll('[data-dep-id]')].length:0,prep:t?[...t.querySelectorAll('[data-prep-f]')].length:0,venda:t?[...t.querySelectorAll('[data-dep-venda]')].length:0,
     rec:rec?{aberto:rec.classList.contains('open'),exp:rec.querySelector('.eo-rec-h').getAttribute('aria-expanded'),acao:rec.querySelector('.eo-rec-h').dataset.action,t:tx(rec.querySelector('.eo-top-t')),n:tx(rec.querySelector('.eo-tag')),nota:tx(rec.querySelector('.eo-ds'))}:null,
     nota:pg.querySelector('details.eo-nota')?tx(pg.querySelector('details.eo-nota summary')):''};})()`);
 dep('dep2',dp);
 T('Depreciação: a taxa («1,5 %») fica numa barra por cima; a tabela está num cartão «Por vender» com 3 linhas, o total e os campos de sempre (depreciação, garantia/legalização/oficina, venda fictícia)',dp.barra&&Number(dp.taxa)===1.5&&dp.linhas===3&&/Total por vender \(3 com entrada\)/.test(dp.rodape)&&dp.dep===3&&dp.prep===9&&dp.venda===3&&M.cards.some(c=>/por vender/i.test(c.t)&&c.tabela&&c.tag==='3'));
 T('Depreciação: «Vendidas» é um cartão fechado (4, «histórico — continuas a trabalhar os valores») e a explicação fica numa nota fechada',dp.rec&&!dp.rec.aberto&&dp.rec.exp==='false'&&dp.rec.acao==='dep-vend-toggle'&&dp.rec.t==='Vendidas'&&dp.rec.n==='4'&&/histórico/.test(dp.rec.nota)&&/Como se calcula/i.test(dp.nota)&&M.notas.every(n=>!n.aberta));
 await p.click('.eo-rec-h');await p.waitForTimeout(250);
 T('Depreciação: carregar em «Vendidas» abre-o com as 4 linhas e o total das vendidas',await p.evaluate(()=>{const r=document.querySelector('.eo-rec');return r.classList.contains('open')&&r.querySelectorAll('tbody tr').length===4&&/Total vendidas/.test(r.querySelector('tfoot').textContent);}));
 // a taxa continua a mexer nos valores
 const antes=await p.evaluate(()=>document.querySelector('.dep-tbl [data-dep-id="51"]').value);
 await p.fill('#dep-taxa-inp','3');await p.dispatchEvent('#dep-taxa-inp','change');await p.waitForTimeout(400);
 const depois=await p.evaluate(()=>({v:document.querySelector('.dep-tbl [data-dep-id="51"]').value,taxa:S.depTaxa}));
 dep('taxa',{antes,depois});
 T('Depreciação: mudar a taxa para 3 % recalcula a depreciação das motas (a calculadora continua a funcionar)',depois.taxa===3&&Number(depois.v)===2*Number(antes)&&Number(antes)>0);
 const P2=await pag(p);T('Depreciação: a página não sai pelo lado',P2.sw<=P2.iw);

 // ---------- Margem ----------
 await ir(p,sec('margem'));
 M=await medir(p);dep('margem',{t:M.titulo,sub:M.sub,cards:M.cards.map(c=>[c.t,c.tag]),stats:M.stats.map(s=>[s.k,s.v]),notas:M.notas});
 const mg=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const bar=pg.querySelector(':scope > .eo-bar');const t=pg.querySelector('.eo-tabela table.mg-tbl');
   return {barra:!!(bar&&bar.querySelector('.per-bar')),ordem:[...pg.children].map(e=>e.className.split(' ')[0]).slice(0,4),linhas:t?t.tBodies[0].rows.length:0,campos:t?[...t.querySelectorAll('[data-mg-rec],[data-mg-stock]')].length:0};})()`);
 dep('margem2',mg);
 T('Margem: página do desenho por tópicos com o título «Margem realizada · usadas» e a linha «Dez 26 · 2 vendas»; a barra dos meses fica entre o cabeçalho e os mosaicos',larguraCerta(M)&&M.n===1&&/^Margem realizada · usadas$/i.test(M.titulo)&&/2 vendas/.test(M.sub)&&mg.barra&&mg.ordem[0]==='eo-head'&&mg.ordem[1]==='eo-bar'&&M.velho===0);
 T('Margem: cinco mosaicos (vendas, custo, comissões na prep., margem líquida, margem %) e a tabela das 2 vendas num cartão com os campos de entrada, depreciação e venda',M.stats.length===5&&/^vendas \(\d\)$/i.test(M.stats[0].k)&&M.stats[3].k.toLowerCase()==='margem líquida'&&M.cards.some(c=>c.tabela&&c.tag==='2'&&c.t==='Vendas do mês')&&mg.linhas===2&&mg.campos>=4);
 T('Margem: no computador as vendas são linhas de tabela',await p.evaluate(()=>getComputedStyle(document.querySelector('.eo-tabela table.mg-tbl tbody tr')).display==='table-row'));
 T('Margem: a explicação do cálculo fica numa nota fechada',M.notas.length===1&&/Como se calcula/i.test(M.notas[0].t)&&!M.notas[0].aberta);
 await ir(p,sec('margem','S.dashMes="2030/01";'));
 M=await medir(p);
 T('Margem sem vendas: mensagem «Sem vendas de usadas neste mês.», sem mosaicos nem tabela, e a barra dos meses mantém-se',M.pg&&M.stats.length===0&&!M.cards.some(c=>c.tabela)&&await p.evaluate(()=>/Sem vendas de usadas neste mês/.test(document.querySelector('#app .content .eo-page .gpp-empty').textContent)&&!!document.querySelector('#app .content .eo-page > .eo-bar .per-bar')));

 // ---------- Retomas ----------
 await ir(p,sec('retomas'));
 M=await medir(p);
 const rt=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const f=pg.querySelector(':scope > .ret-form');const bar=pg.querySelector(':scope > .eo-bar');const t=pg.querySelector('.eo-tabela table.ret-tbl');
   return {form:!!f,formMx:f?getComputedStyle(f).marginLeft:'',campos:f?f.querySelectorAll('[data-ret]').length:0,reg:!!pg.querySelector('[data-action="ret-registar"]'),filtro:bar?!!bar.querySelector('select[data-ret-filtro]'):false,
     linhas:t?t.tBodies[0].rows.length:0,estados:t?t.querySelectorAll('select[data-ret-estado]').length:0,notasCampo:t?t.querySelectorAll('input[data-ret-notas]').length:0,acts:t?[...new Set([...t.querySelectorAll('[data-action]')].map(x=>x.dataset.action))].sort():[]};})()`);
 dep('retomas',{t:M.titulo,cards:M.cards.map(c=>[c.t,c.tag]),rt,notas:M.notas});
 T('Retomas: página do desenho por tópicos com o título «Valores de retoma dados»; o formulário (12 campos, «Registar valor») é o primeiro cartão, sem margem de lado',larguraCerta(M)&&M.n===1&&/^Valores de retoma dados$/i.test(M.titulo)&&rt.form&&rt.formMx==='0px'&&rt.campos>=11&&rt.reg&&M.velho===0);
 T('Retomas: o filtro por estado fica numa barra e a tabela dos 3 valores dados está num cartão com a etiqueta «3» (estado, notas, «Novo valor» e «Apagar» como sempre)',rt.filtro&&M.cards.some(c=>c.tabela&&c.tag==='3'&&c.t==='Valores dados')&&rt.linhas===3&&rt.estados===3&&rt.notasCampo===3&&rt.acts.includes('ret-novo')&&rt.acts.includes('ret-apagar'));
 T('Retomas: a nota «Margem = venda − retoma − preparação…» fica numa nota fechada',M.notas.length===1&&!M.notas[0].aberta);
 await p.selectOption('select[data-ret-filtro]','proposta');await p.waitForTimeout(350);
 T('Retomas: filtrar por «Proposta dada» deixa 1 linha e a etiqueta do cartão passa a «1»',await p.evaluate(()=>{const c=document.querySelector('.eo-tabela table.ret-tbl');const tag=document.querySelector('.eo-tabela .eo-tag');return c.tBodies[0].rows.length===1&&tag.textContent.trim()==='1';}));
 const P3=await pag(p);T('Retomas: a página não sai pelo lado',P3.sw<=P3.iw);

 // ---------- Desempenho ----------
 await ir(p,sec('desempenho'));
 M=await medir(p);
 const ds=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const dz=pg.matches('.dz')?pg:null;const h=pg.querySelector('.eo-head');
   return {dz:!!dz,h1:tx(pg.querySelector('.eo-h .dz-h1')),sub:tx(pg.querySelector('.eo-h-s')),ctrl:h?[...h.querySelectorAll('.eo-head-a .dz-ctrl [data-dz],.eo-head-a [data-action="dz-pdf"]')].map(x=>x.dataset.dz||x.dataset.action):[],
     tiles:pg.querySelectorAll('.dz-tile').length,titulos:[...pg.querySelectorAll('section.eo-top .eo-top-t')].map(tx),graficos:pg.querySelectorAll('.dz-grid2 .gpp-card svg').length,tabelas:pg.querySelectorAll('.dz-card table').length,
     velho:pg.querySelectorAll('.dz-cab,.dz-h3').length};})()`);
 dep('desempenho',{t:M.titulo,ds,box:M.box,disp:M.disp});
 T('Desempenho: página do desenho por tópicos à largura disponível; o título («Usadas · desde …») e o que mudou desde que ficaste responsável vão no cabeçalho, com «Desde», «Contar vendas pela» e «Relatório (PDF)»',larguraCerta(M)&&M.n===1&&ds.dz&&/^Usadas · desde /.test(ds.h1)&&/O que mudou desde que ficaste responsável/.test(ds.sub)&&ds.ctrl.join(',')==='inicio,modo,dz-pdf'&&ds.velho===0);
 T('Desempenho: seis mosaicos, os quatro gráficos e as tabelas de sempre; os cartões com tabelas levam título e ícone (Em resumo, Herdadas vs compras novas, Antiguidade do stock, Vendas por tempo em stock, Mês a mês, Vendas a clientes)',ds.tiles===6&&ds.graficos>=4&&ds.tabelas>=5&&['Em resumo','Herdadas vs compras novas','Antiguidade do stock: início vs hoje','Vendas por tempo em stock','Mês a mês'].every(t=>ds.titulos.includes(t))&&ds.titulos.some(t=>/^Vendas a clientes desde/.test(t)));
 // o relatório para imprimir não mudou: sem cartões nem cabeçalho do desenho novo
 const imp=await p.evaluate(()=>{const h=dzDesempenhoHTML(dzDados(),true);return {eo:/class="[^"]*\beo-/.test(h),cab:/class="dz-cab"/.test(h),h3:(h.match(/class="dz-h3"/g)||[]).length,card:(h.match(/class="gpp-card dz-card/g)||[]).length,pdf:/data-action="dz-pdf"/.test(h),ctrl:/data-dz=/.test(h),h1:/<div class="dz-h1">Usadas · desde /.test(h),sub:/Caetano BMW Motorrad Aveiro/.test(h)};});
 dep('imprimir',imp);
 T('Desempenho: o relatório para imprimir/PDF continua com o desenho de sempre (cabeçalho «dz-cab», cartões «dz-card» com título, sem botões e sem nada do desenho novo)',!imp.eo&&imp.cab&&imp.h3>=4&&imp.card>=8&&!imp.pdf&&!imp.ctrl&&imp.h1&&imp.sub);
 const P4=await pag(p);T('Desempenho: a página não sai pelo lado',P4.sw<=P4.iw);

 // ---------- Melhorias ----------
 await ir(p,sec('melhorias','S.stock=S.stock.concat([{id:59,modelo:"R 1100 S",matricula:"JJ-88-JJ",categoria:"usada",estado:"Disponível",data_rececao:"2026-11-20"}]);'));
 M=await medir(p);
 const ml=await p.evaluate(`(()=>{const pg=document.querySelector('#app .content .eo-page');return {dz:pg.matches('.dz'),h1:(pg.querySelector('.eo-h .dz-h1')||{}).textContent,sub:(pg.querySelector('.eo-h-s')||{}).textContent,cards:[...pg.querySelectorAll('section.eo-top.dz-card')].map(e=>e.querySelector('.eo-top-t').textContent),ico:[...pg.querySelectorAll('section.eo-top.dz-card')].every(e=>!!e.querySelector('.eo-top-h svg')),motas:pg.querySelectorAll('.dz-mota').length,velho:pg.querySelectorAll('.dz-cab,.dz-h3').length};})()`);
 dep('melhorias',{t:M.titulo,ml,box:M.box});
 T('Melhorias: página do desenho por tópicos à largura disponível, com o título «Melhorias · só tu vês» e a explicação no cabeçalho',larguraCerta(M)&&M.n===1&&ml.dz&&/^Melhorias · só tu vês$/.test(ml.h1)&&/Sugestões calculadas a partir do stock/.test(ml.sub)&&ml.velho===0);
 T('Melhorias: os cartões de sempre, com ícone e título (Motas paradas, Margem e tempo em stock, Compras, Margem libertada por lançar, Rotação por família, Dados a corrigir) e os cartões das motas paradas dentro do primeiro',ml.cards.length===6&&ml.ico&&/^Motas paradas/.test(ml.cards[0])&&/Rotação por família/.test(ml.cards[4])&&/Dados a corrigir/.test(ml.cards[5])&&ml.motas>=2);
 const P5=await pag(p);T('Melhorias: a página não sai pelo lado',P5.sw<=P5.iw);

 // ---------- o menu: Usadas é um só ecrã; Margem, Desempenho e Melhorias ficam juntos em «Resultados» ----------
 T('O grupo «Resultados» junta Margem, Desempenho e Melhorias por cima de cada ecrã',await p.evaluate(()=>[...document.querySelectorAll('#app .content > .sec-tabs [data-action="gpp-sec"]')].map(x=>x.dataset.s).join(',')==='margem,desempenho,melhorias'));
 const menu=await p.evaluate(()=>{const out={};let g='';for(const e of document.querySelector('#app .gpp-nav').querySelectorAll('.gpp-nav-grupo,.gpp-nav-item')){if(e.classList.contains('gpp-nav-grupo'))g=e.textContent.trim().replace(/[^A-Za-zÀ-ÿ ]/g,'').trim();else(out[g]=out[g]||[]).push(e.dataset.s+':'+e.querySelector('.gpp-nav-lb').textContent);}return out;});
 dep('menu',menu);
 T('Menu: em Recursos há «Usadas» e «Resultados»; a Depreciação e os Valores de retoma passam para Ferramentas',(menu.Recursos||[]).join(',')===['encomendas:Stock BMW Novas','stock:Usadas','resultados:Resultados','stockeq:Stock Equipamento','demos:Demos','evento:Evento'].join(',')&&(menu.Ferramentas||[]).join(',')===['ficha:Ficha de Margem','depreciacao:Depreciação','retomas:Valores de retoma','pac:PAC do trimestre','comissoesg:Comissões'].join(','));
 await ir(p,sec('depreciacao'));
 T('Depreciação, Stock e Retomas já não têm separadores por cima',await p.evaluate(()=>!document.querySelector('#app .content > .sec-tabs')));
 await ctx.close();

 // ============ telemóvel (390×844): nada sai pelo lado e os três mosaicos do Stock ficam numa linha ============
 ({p,ctx}=await preparar(390,844));
 const lista=[['stock',''],['depreciacao',''],['margem',''],['retomas',''],['desempenho',''],['melhorias','']];
 const mv={};
 for(const [s] of lista){await ir(p,sec(s));const P=await pag(p);const m=await medir(p);mv[s]={sw:P.sw,iw:P.iw,gr:P.gr,pg:m.pg,n:m.n};
   if(s==='stock')mv.stats=m.stats.map(x=>x.box.y).join(',')+'|'+m.stats.map(x=>x.box.w).join(',');}
 dep('movel',mv);
 T('Telemóvel: os seis ecrãs usam a página do desenho por tópicos e nenhum sai pelo lado',lista.every(([s])=>mv[s].pg&&mv[s].n===1&&mv[s].sw<=mv[s].iw&&mv[s].gr<=mv[s].iw+1));
 const ys=(mv.stats||'|').split('|')[0].split(',');const ws=(mv.stats||'|').split('|')[1].split(',').map(Number);
 T('Telemóvel: os três mosaicos do Stock (disponíveis, a negociar, vendidas) ficam numa só linha',ys.length===3&&new Set(ys).size===1&&ws.every(w=>w>90));
 // no telemóvel as linhas das tabelas passam a cartões (como nas outras listas)
 await ir(p,sec('margem'));
 T('Telemóvel: a tabela da Margem passa a cartões (cada venda é um bloco, não uma linha de tabela) e o cartão da página lembra-o (t-cards-wrap)',await p.evaluate(()=>{const tr=document.querySelector('.eo-tabela table.mg-tbl tbody tr');return !!tr&&getComputedStyle(tr).display!=='table-row'&&!!document.querySelector('.eo-tabela.t-cards-wrap');}));
 await ctx.close();
 }catch(e){erros.push('exceção: '+e.message+' '+(e.stack||'').split('\n')[1]);}

 const f=Object.entries(ok).filter(([,v])=>!v).map(([k])=>k);
 if(process.env.DEPURAR||f.length)Object.entries(ok).forEach(([k,v])=>console.log((v?' ✓ ':' ✗ ')+k));
 if(erros.length)console.log('ERROS:',erros.slice(0,6).join(' | '));
 if(alertas.length)console.log('JANELAS DO BROWSER:',alertas.join(' | '));
 console.log(f.length||erros.length||alertas.length?`FALHOU (${f.length} de ${Object.keys(ok).length}${erros.length?', '+erros.length+' erros JS':''}${alertas.length?', '+alertas.length+' janelas':''})`:`OK — ${Object.keys(ok).length} verificações`);
 await b.close();process.exit(f.length||erros.length||alertas.length?1:0);})();
