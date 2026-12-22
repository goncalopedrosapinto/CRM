// Stock BMW Novas, Stock Equipamento e Usadas e demos do vendedor no desenho por tópicos (22/12/2026), parte 1 do grupo «stock e números» (Onda 3b).
// Cada ecrã usa o desenho das listas e das EOTs: cabeçalho com título, a barra de pesquisa e filtros num cartão, a tabela das motas num cartão
// («Motas», com a etiqueta e o resumo) e a explicação numa nota que fica fechada. Só mudou a apresentação: os separadores de origem, a pesquisa,
// os filtros, a lista de equipamento e o formulário de venda são os de sempre (o teste confirma os que mais pesam) e o vendedor continua só a ler.
// Dia fixo (22/12/2026). Dados fictícios.
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],alertas=[];
 const HOJE=new Date('2026-12-22T12:00:00');
 const d=n=>{const x=new Date(HOJE);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
 const IMP='2026-12-22T10:00:00Z';
 // Aveiro (4: ST, US, DE e CS; duas no estado 198 e duas no 150), Rede (3, de outros concessionários) e BMW (2)
 const enc=[1,2,3,4].map(i=>({origem:'aveiro',production_number:String(9100000+i),chassis:'6N1000'+i,model_code:'0M21',model_desc:'R 1300 GS',color_code:'N52',options:'20B 389 7A8 413 5AG',order_status:i<3?'198':'150',ts_order_status:d(i*40),processing_type:['ST','US','DE','CS'][i-1],conf_f3_from:d(-10),conf_f3_to:d(-17),customer_last:i===4?'Apelido':'',importado_em:IMP}))
  .concat([1,2,3].map(i=>({origem:'rede',production_number:String(9200000+i),chassis:'6N2000'+i,model_code:'0M31',model_desc:['F 900 GS','R 1250 RT','S 1000 XR'][i-1],color_code:'N52',options:'20B 389',order_status:'198',ts_order_status:d(i*20),processing_type:['ST','US','DE'][i-1],conf_f3_from:d(-12),conf_f3_to:d(-19),dealer_nome:['Caetano Porto','Caetano Braga','Caetano Lisboa'][i-1],importado_em:IMP})))
  .concat([1,2].map(i=>({origem:'bmw',production_number:String(9300000+i),chassis:'6N3000'+i,model_code:'0M41',model_desc:['R 18','K 1600 GT'][i-1],color_code:'N40',options:'20B',order_status:'150',ts_order_status:d(i*10),processing_type:['ST','CS'][i-1],conf_f3_from:d(-30),conf_f3_to:d(-37),importado_em:IMP})));
 // Equipamento: 3 botas (Aveiro), 1 capacete, 1 casaco, 1 t-shirt (lifestyle) e 1 par de luvas no Porto
 const L=(id,loja,ref,desc,cat,qual,ant,ult,qtd,custo,dmax,extra)=>Object.assign({id,lote:'L1',ponto_venda:loja,ref,descricao:desc,categoria:cat,qualidade:qual,antig_saida:ant,ult_saida:ult,qtd,custo_unit:custo,desc_max:dmax,importado_em:IMP},extra||{});
 const seq=[1,2,3].map(i=>L(i,'Caetano Aveiro','7622852610'+i,'Botas Teste '+i,'botas',['Vivo','Moribundo','Morto'][i-1],['Últ. Saída até 3 meses','Últ. Saída de 1 a 2 anos','Sem Movimento de Saída'][i-1],i<3?d(i*200):null,i,80,i/10))
  .concat([L(4,'Caetano Aveiro','76228526201','Capacete System 7 Carbon','capacetes','Vivo','Últ. Saída até 3 meses',d(20),2,400,0.15),
   L(5,'Caetano Aveiro','76228526202','Casaco Rallye Pro','casacos','Moribundo','Últ. Saída de 1 a 2 anos',d(400),1,300,0.2),
   L(6,'Caetano Aveiro','76228526203','T-shirt Motorrad Logo','lifestyle','Vivo','Últ. Saída até 3 meses',d(10),6,20,0.1,{subfamilia:'T-shirts'}),
   L(7,'Caetano Porto','76228526204','Luvas Urban GTX','luvas','Morto','Sem Movimento de Saída',null,3,60,0.3)]);
 // vendedor: usadas e demos
 const usadas=[{id:51,modelo:'R 1250 GS',matricula:'AA-00-AA',ano:2021,kms:30000,categoria:'usada',estado:'Disponível',maxterauto:false,valor_anunciado:15900,valor_campanha:15500},
   {id:53,modelo:'F 900 R',matricula:'CC-22-CC',ano:2020,kms:21000,categoria:'usada',estado:'Disponível',maxterauto:true,valor_anunciado:9500,valor_min:9000},
   {id:54,modelo:'F 900 GS',matricula:'DD-33-DD',ano:2024,kms:9000,categoria:'usada',estado:'A negociar',maxterauto:true,valor_anunciado:15000,valor_min:14500}];
 const demos=[{id:71,modelo:'R 1300 GS Demo',matricula:'EE-44-EE',kms:3000,estado:'Disponível',data_matricula:'2026-03-01',tem_seguro:true},{id:72,modelo:'F 900 XR Demo',matricula:'FF-55-FF',kms:1500,estado:'Disponível',data_matricula:'2026-05-10'}];

 const preparar=async(vw,vh,papel)=>{const ctx=await b.newContext({viewport:{width:vw,height:vh}});await ctx.clock.setFixedTime(HOJE);const p=await ctx.newPage();
   p.on('pageerror',e=>erros.push(e.message));p.on('dialog',x=>{alertas.push(x.message());x.dismiss();});
   await p.route('**/*',r=>{if(r.request().url().startsWith('file:'))return r.continue();return r.fulfill({status:200,contentType:'application/json',body:'[]'});});
   await p.goto('file://'+FILE);await p.waitForTimeout(500);
   await p.evaluate(([enc,seq,usadas,demos,papel])=>{S.token='t';
     S.me=papel==='chefe'?{id:'c1',nome:'Chefe',role:'admin',linha:'motorrad',areas:[]}:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad'};
     S.team=[{id:'c1',nome:'Chefe',role:'admin'},{id:'v1',nome:'Vera Vendas',role:'vendedor'},{id:'v2',nome:'Victor Valente',role:'vendedor'}];
     S.records=[];S.loading=false;S.dashMes='2026/12';S.perTipo='mes';
     S.enc=encOrdenar(enc);S.encLoaded=true;S.encCheg=null;S.encRes=[];S.encErr='';S.stockEq=seq;S.stockEqLoaded=true;S.stockEqErr='';S.assessores=[];
     S.stock=usadas;S.stockLoaded=true;S.stockErr='';S.normaPub=demos;},[enc,seq,usadas,demos,papel]);
   return {p,ctx};};
 const ir=async(p,js)=>{await p.evaluate(`(${js})()`);await p.waitForTimeout(350);};
 const R0='S.encPainel=false;S.encF={q:"",ex:{}};S.encPrev=null;S.encErr="";S.encErrImp="";S.encMsg="";S.encEscolher=null;S.encBusy=false;S.seqF={};S.seqPrev=null;S.seqVender=null;S.seqFora=false;S.seqMsg="";S.seqErrImp="";S.seqLim=60;S.seqBusy=false;S.eoNotas={};S.stockCat="usada";';
 const encIr=(o,extra)=>`()=>{${R0}S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="${o||'aveiro'}";${extra||''}render();}`;
 const eqIr=extra=>`()=>{${R0}S.screen="dashboard";S.gppSec="stockeq";${extra||''}render();}`;
 const vIr=(ecra,extra)=>`()=>{${R0}${extra||''}setState({screen:"${ecra}",encOrigem:"aveiro"});}`;
 const ok={};const T=(k,v)=>{ok[k]=!!v;};const dep=(k,o)=>{if(process.env.DEPURAR)console.log('  ·',k,JSON.stringify(o));};
 const pag=p=>p.evaluate(()=>{const dd=document.documentElement,c=document.querySelector('#app .content'),g=c&&c.querySelector('.eo-page');return {sw:Math.max(dd.scrollWidth,c?c.scrollWidth:0),iw:innerWidth,gr:g?Math.round(g.getBoundingClientRect().right):0};});
 const bx=`const bx=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),b:Math.round(r.bottom),r:Math.round(r.right)};};const tx=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';`;
 // a página do ecrã: título, largura e restos do desenho antigo
 const medir=p=>p.evaluate(`(()=>{${bx}
   const ct=document.querySelector('#app .content');const pgs=ct?[...ct.querySelectorAll('.eo-page')]:[];const pg=pgs[0];if(!pg)return {pg:false,n:0};
   const par=pg.parentElement,cs=getComputedStyle(par);
   return {pg:true,n:pgs.length,cls:pg.className,box:bx(pg),disp:Math.round(par.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)),wide:pg.classList.contains('eo-wide'),
     titulo:tx(pg.querySelector('.eo-h')),sub:tx(pg.querySelector('.eo-h-s')),
     velho:[...pg.querySelectorAll('.seq-head,.seq-tit,.seq-sub,.seq-wrap,.enc-wrap')].length,
     notas:[...pg.querySelectorAll('details.eo-nota')].map(e=>({id:e.dataset.nota,t:tx(e.querySelector('summary')),aberta:e.open}))};})()`);
 const larguraCerta=M=>M.pg&&M.wide&&Math.abs(M.box.w-Math.min(1480,M.disp))<=2;

 try{
 // ============ computador (1536×864, o ThinkPad a 125 %), o chefe ============
 let {p,ctx}=await preparar(1536,864,'chefe');

 // ---------- Stock BMW Novas ----------
 await ir(p,encIr('aveiro'));
 let M=await medir(p);
 const e1=await p.evaluate(`(()=>{${bx}
   const pg=document.querySelector('#app .content .eo-page');const c=pg.querySelector('section.eo-top.enc-cartao');const tw=c&&c.querySelector('.enc-tw');const t=tw&&tw.querySelector('table.enc-t');
   const cs=tw?getComputedStyle(tw):null;const th=t?t.querySelector('thead th'):null;const bar=pg.querySelector(':scope > .eo-bar');
   return {orig:[...pg.querySelectorAll('.enc-origens [role="tab"]')].map(x=>tx(x.querySelector('.enc-or-t'))+':'+tx(x.querySelector('.enc-or-n'))+':'+x.getAttribute('aria-selected')),
     upload:!!pg.querySelector('.eo-head-a input#enc-file'),
     bar:bar?{q:!!bar.querySelector('#enc-q'),acoes:[...bar.querySelectorAll('[data-action]')].map(x=>x.dataset.action),y:bx(bar).y,w:bx(bar).w,paiBar:bar.parentElement===pg}:null,
     stock:tx(pg.querySelector('.enc-stock')),
     card:c?{t:tx(c.querySelector('.eo-top-t')),tag:tx(c.querySelector('.eo-top-d .eo-tag')),res:tx(c.querySelector('.eo-top-d .seq-res')),lido:c.querySelector('.eo-top-d').innerText.replace(/\\s+/g,' ').trim(),tabela:c.matches('.eo-tabela'),b0:c.querySelector('.eo-top-b').classList.contains('eo-b0'),pad:getComputedStyle(c.querySelector('.eo-top-b')).paddingLeft,ico:!!c.querySelector('.eo-top-h svg'),
        linhas:t?t.querySelectorAll('tbody td.enc-pn').length:0,grupos:t?t.querySelectorAll('tbody tr:not(:has(td.enc-pn))').length:0,y:bx(c).y,box:bx(c)}:null,
     tw:tw?{ov:cs.overflowY,mh:cs.maxHeight,borda:cs.borderTopWidth,fundo:cs.backgroundColor,sticky:th?getComputedStyle(th).position:'',w:tw.scrollWidth,cw:tw.clientWidth}:null,
     moldura:c?c.querySelectorAll('.enc-tw .enc-tw').length+(c.querySelector('.eo-top-b > .enc-tw')?0:1):9,
     nota:pg.querySelector('details.eo-nota[data-nota="enc-nota"]')?{aberta:pg.querySelector('details.eo-nota[data-nota="enc-nota"]').open,t:tx(pg.querySelector('details.eo-nota[data-nota="enc-nota"] summary')),ultimo:pg.lastElementChild.matches('details.eo-nota')}:null,
     orNota:tx(pg.querySelector('.enc-or-nota')),insl:[...pg.querySelectorAll('.eo-bar [style],.enc-or-nota[style]')].length};})()`);
 dep('enc',{t:M.titulo,sub:M.sub,e1,box:M.box,disp:M.disp,notas:M.notas});
 T('Stock BMW Novas: página do desenho por tópicos (eo-wide enc-pg), só uma, à largura disponível (até 1480 px), com o título «Stock BMW Novas»',larguraCerta(M)&&M.n===1&&/\benc-pg\b/.test(M.cls)&&M.titulo==='Stock BMW Novas');
 T('Stock BMW Novas: o subtítulo diz a origem, as 4 motas e quando foi carregado; nenhum resto do desenho antigo (cabeçalho solto, caixa à volta da tabela)',/^Stock Aveiro · 4 motas · carregado a /.test(M.sub)&&M.velho===0);
 T('Stock BMW Novas: o chefe tem no cabeçalho o botão de carregar os ficheiros (Aveiro, Rede, BMW)',e1.upload);
 T('Stock BMW Novas: os quatro separadores de origem (Aveiro 4, Rede 3, BMW 2, Tudo 9), com o de Aveiro escolhido',e1.orig.join('|')==='Stock Aveiro:4:true|Stock Rede:3:false|Stock BMW:2:false|Tudo:9:false');
 T('Stock BMW Novas: a pesquisa, os filtros e a ordenação por tempo em stock estão juntos num cartão (barra), por cima da tabela',!!e1.bar&&e1.bar.q&&e1.bar.paiBar&&e1.bar.acoes.includes('enc-painel')&&e1.bar.acoes.includes('enc-ordem')&&e1.card&&e1.bar.y<e1.card.y&&e1.bar.y>0);
 T('Stock BMW Novas: o quadro dos dias em stock (no stand, livres, média, a mais antiga) continua por cima da tabela',/2 no stand \(193\/198\)/.test(e1.stock)&&/2 livres/.test(e1.stock)&&/média 60 dias/.test(e1.stock)&&/Mais antiga livre: R 1300 GS · cor N52 · 80 dias · prod\. 9100002/.test(e1.stock));
 T('Stock BMW Novas: a tabela está num cartão «Motas» com ícone, a etiqueta «4» e o resumo «de 4 motas no Stock Aveiro · ST 1 · US 1 · DE 1 · CS 1»',!!e1.card&&e1.card.t==='Motas'&&e1.card.tabela&&e1.card.ico&&e1.card.tag==='4'&&e1.card.res==='de 4 motas no Stock Aveiro · ST 1 · US 1 · DE 1 · CS 1'&&e1.card.lido==='4 de 4 motas no Stock Aveiro · ST 1 · US 1 · DE 1 · CS 1');
 T('Stock BMW Novas: a tabela tem as 4 motas, em dois grupos de estado (198 e 150), e o cartão tem a mesma largura da barra de pesquisa (as duas ocupam a largura da página)',!!e1.card&&e1.card.linhas===4&&e1.card.grupos===2&&!!e1.bar&&Math.abs(e1.card.box.w-e1.bar.w)<=2&&e1.card.box.w>=M.box.w-44);
 T('Stock BMW Novas: a tabela continua a deslizar por dentro com o cabeçalho preso, sem uma segunda moldura dentro do cartão',!!e1.tw&&e1.tw.ov==='auto'&&e1.tw.mh!=='none'&&parseFloat(e1.tw.mh)>150&&e1.tw.sticky==='sticky'&&e1.tw.borda==='0px'&&e1.moldura===0&&!!e1.card&&e1.card.b0&&e1.card.pad==='0px');
 T('Stock BMW Novas: a explicação está numa nota «Como se lê» fechada, no fim da página; a frase da origem fica por baixo dos separadores',!!e1.nota&&!e1.nota.aberta&&e1.nota.t==='Como se lê'&&e1.nota.ultimo&&/Motas do Caetano Aveiro/.test(e1.orNota));
 T('Stock BMW Novas: a barra e a frase da origem já não levam margens escritas à mão (style)',e1.insl===0);
 // a nota abre e lembra-se depois de a página se redesenhar
 await p.click('details[data-nota="enc-nota"] summary');await p.waitForTimeout(250);
 await p.click('[data-action="enc-origem"][data-o="rede"]');await p.waitForTimeout(350);
 T('Stock BMW Novas: a nota «Como se lê» abre ao clicar e continua aberta depois de mudar de origem',await p.evaluate(()=>{const n=document.querySelector('details[data-nota="enc-nota"]');return !!n&&n.open;}));
 // origem Rede: 3 motas de outros concessionários
 const rede=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const c=pg.querySelector('section.enc-cartao');
   return {sub:tx(pg.querySelector('.eo-h-s')),sel:[...pg.querySelectorAll('.enc-origens [aria-selected="true"]')].map(x=>tx(x.querySelector('.enc-or-t'))),tag:tx(c.querySelector('.eo-top-d .eo-tag')),res:tx(c.querySelector('.eo-top-d .seq-res')),
     linhas:c.querySelectorAll('td.enc-pn').length,cli:[...c.querySelectorAll('td.enc-cli')].map(tx),ph:(pg.querySelector('#enc-q')||{}).placeholder,stock:!!pg.querySelector('.enc-stock'),ordem:!!pg.querySelector('[data-action="enc-ordem"]')};})()`);
 dep('rede',rede);
 T('Stock BMW Novas: a origem «Rede» mostra as 3 motas de outros concessionários (com o nome do concessionário), sem o quadro dos dias nem a ordenação por tempo em stock',rede.sel.join()==='Stock Rede'&&/^Stock Rede · 3 motas/.test(rede.sub)&&rede.tag==='3'&&rede.res==='de 3 motas no Stock Rede · ST 1 · US 1 · DE 1'&&rede.linhas===3&&rede.cli.join('|')==='Caetano Porto|Caetano Braga|Caetano Lisboa'&&/concession/.test(rede.ph)&&!rede.stock&&!rede.ordem);
 await p.click('[data-action="enc-origem"][data-o="tudo"]');await p.waitForTimeout(350);
 const tudo=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const c=pg.querySelector('section.enc-cartao');
   return {sub:tx(pg.querySelector('.eo-h-s')),tag:tx(c.querySelector('.eo-top-d .eo-tag')),res:tx(c.querySelector('.eo-top-d .seq-res')),linhas:c.querySelectorAll('td.enc-pn').length,orig:[...c.querySelectorAll('td.enc-pn small')].map(tx)};})()`);
 dep('tudo',tudo);
 T('Stock BMW Novas: «Tudo» mostra as 9 motas, cada uma com a sua origem por baixo do número de produção, e o resumo diz «em todas as origens»',tudo.sub==='Tudo · 9 motas'&&tudo.tag==='9'&&/^de 9 motas em todas as origens/.test(tudo.res)&&tudo.linhas===9&&tudo.orig.length===9&&tudo.orig.includes('Aveiro')&&tudo.orig.includes('Rede')&&tudo.orig.includes('BMW'));
 // pesquisa e filtros (Aveiro)
 await ir(p,encIr('aveiro'));
 await p.fill('#enc-q','Apelido');await p.waitForTimeout(500);
 const pes=await p.evaluate(`(()=>{${bx}const c=document.querySelector('section.enc-cartao');return {tag:tx(c.querySelector('.eo-top-d .eo-tag')),res:tx(c.querySelector('.eo-top-d .seq-res')),linhas:c.querySelectorAll('td.enc-pn').length,pn:[...c.querySelectorAll('td.enc-pn')].map(x=>x.firstChild.textContent.trim()),q:document.querySelector('#enc-q').value};})()`);
 dep('pesquisa',pes);
 T('Stock BMW Novas: a pesquisa («Apelido») filtra para 1 mota; a etiqueta do cartão passa a «1» e o resumo continua a falar do total («de 4 motas…»)',pes.linhas===1&&pes.tag==='1'&&/^de 4 motas no Stock Aveiro/.test(pes.res)&&pes.pn.join()==='9100004'&&pes.q==='Apelido');
 await p.fill('#enc-q','zzzz');await p.waitForTimeout(500);
 const vaz=await p.evaluate(`(()=>{${bx}const c=document.querySelector('section.enc-cartao');return {tag:tx(c.querySelector('.eo-top-d .eo-tag')),vazio:tx(c.querySelector('.gpp-empty')),tabela:!!c.querySelector('table'),b0:c.querySelector('.eo-top-b').classList.contains('eo-b0')};})()`);
 T('Stock BMW Novas: uma pesquisa sem resultados mostra «Nada com esta pesquisa ou filtros.» dentro do cartão, com a etiqueta «0» e sem tabela',vaz.tag==='0'&&/Nada com esta pesquisa ou filtros/.test(vaz.vazio)&&!vaz.tabela&&!vaz.b0);
 await ir(p,encIr('aveiro'));
 await p.click('[data-action="enc-painel"]');await p.waitForTimeout(350);
 const pn=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const bar=pg.querySelector(':scope > .eo-bar'),pa=pg.querySelector('.enc-painel'),c=pg.querySelector('section.enc-cartao');
   return {exp:pg.querySelector('[data-action="enc-painel"]').getAttribute('aria-expanded'),painel:!!pa,grupos:pa?pa.querySelectorAll('.enc-fg').length:0,caixas:pa?pa.querySelectorAll('input[type="checkbox"]').length:0,ordem:!!(bar&&pa&&bar.getBoundingClientRect().bottom<=pa.getBoundingClientRect().top+1&&pa.getBoundingClientRect().bottom<=c.getBoundingClientRect().top+1)};})()`);
 dep('painel',pn);
 T('Stock BMW Novas: «Filtros» abre o painel dos filtros (negociação, modelo, tipo, estado, cor, vendedor, cliente e as colunas visíveis) entre a barra e o cartão das motas',pn.exp==='true'&&pn.painel&&pn.grupos>=6&&pn.caixas>=15&&pn.ordem);
 // desmarcar «Livre» no filtro de negociação tira as motas livres
 await p.evaluate(()=>{const cx=[...document.querySelectorAll('.enc-painel .enc-fg')].find(g=>/Negocia/.test(g.textContent));const l=[...cx.querySelectorAll('input[type="checkbox"]')];const i=l.findIndex(x=>/Livre/.test(x.closest('label').textContent));l[i].click();});await p.waitForTimeout(500);
 const fil=await p.evaluate(`(()=>{${bx}const c=document.querySelector('section.enc-cartao');return {tag:tx(c.querySelector('.eo-top-d .eo-tag')),btn:tx(document.querySelector('[data-action="enc-painel"]')),chips:[...document.querySelectorAll('.vchips .vchip.on')].map(tx)};})()`);
 dep('filtro',fil);
 T('Stock BMW Novas: tirar «Livre» do filtro tira as 3 motas livres do cartão (fica 1, etiqueta «1»), o botão passa a «Filtros (1)» e aparece o chip a lembrar o filtro',fil.tag==='1'&&/Filtros \(1\)/.test(fil.btn)&&fil.chips.length===1&&/sem 1/.test(fil.chips[0]));
 // ordenar por tempo em stock
 await ir(p,encIr('aveiro'));
 await p.click('[data-action="enc-ordem"]');await p.waitForTimeout(350);
 T('Stock BMW Novas: «Ordenar por tempo em stock» continua a funcionar (o botão fica carregado e a tabela muda de ordem)',await p.evaluate(()=>{const bt=document.querySelector('[data-action="enc-ordem"]');const l=[...document.querySelectorAll('section.enc-cartao td.enc-pn')].map(x=>x.firstChild.textContent.trim());return bt.getAttribute('aria-pressed')==='true'&&l.length===4&&l[0]==='9100002'&&l[1]==='9100001';}));
 // ficheiro por confirmar e mensagens
 await ir(p,encIr('aveiro','S.encPrev={ficheiros:[{nome:"Stock_Aveiro.csv",origem:"aveiro",porque:"o nome do ficheiro diz Aveiro",linhas:[{model_code:"0M21",processing_type:"ST"},{model_code:"0M21",processing_type:"US"},{model_code:"0M22",processing_type:"DE"}],aviso:"",corrigidos:[],suspeitos:[],duplicados:0,temAnterior:true,entram:1,saem:2,mudamEstado:0}]};S.encErrImp="Não consegui ler o ficheiro: faltam colunas.";S.encMsg="Substituí o Stock Aveiro: 4 motas.";'));
 const pv=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const kids=[...pg.children].map(e=>e.className.split(' ')[0]);const pv=pg.querySelector(':scope > .gpp-card.eot-prev');
   return {prev:pv?tx(pv.querySelector('.vd-form-t')):'',botoes:pv?[...pv.querySelectorAll('[data-action]')].map(x=>x.dataset.action):[],erro:tx(pg.querySelector(':scope > .error')),ok:tx(pg.querySelector(':scope > .lead-ok')),insl:[...pg.querySelectorAll(':scope > .error[style],:scope > .lead-ok[style],:scope > .gpp-card.eot-prev[style]')].length,
     ordem:kids.indexOf('error')<kids.indexOf('gpp-card')&&kids.indexOf('enc-origens')<kids.indexOf('error')};})()`);
 dep('prev',pv);
 T('Stock BMW Novas: o ficheiro por confirmar (com «Confirmar e substituir» e «Cancelar»), o erro e a mensagem de sucesso aparecem por baixo dos separadores e sem margens escritas à mão',/Confirmar 1 ficheiro/.test(pv.prev)&&pv.botoes.includes('enc-confirmar')&&pv.botoes.includes('enc-cancelar')&&/faltam colunas/.test(pv.erro)&&/Substituí o Stock Aveiro/.test(pv.ok)&&pv.insl===0&&pv.ordem);
 const P1=await pag(p);T('Stock BMW Novas: a página não sai pelo lado',P1.sw<=P1.iw);

 // ---------- Stock Equipamento ----------
 await ir(p,eqIr());
 M=await medir(p);
 const q1=await p.evaluate(`(()=>{${bx}
   const pg=document.querySelector('#app .content .eo-page');const bar=pg.querySelector(':scope > .eo-bar');const lista=pg.querySelector(':scope > .seq-list');
   return {upload:!!pg.querySelector('.eo-head-a input#seq-file'),acoes:[...pg.querySelectorAll('.eo-head-a [data-action]')].map(x=>x.dataset.action),
     bar:bar?{abas:[...bar.querySelectorAll('.sec-tab2')].map(x=>tx(x)),sel:bar.querySelectorAll('select.seq-sel').length,q:!!bar.querySelector('#seq-q'),chips:[...bar.querySelectorAll('.vchip')].map(tx),paiBar:bar.parentElement===pg,y:bx(bar).y,w:bx(bar).w}:null,
     res:tx(pg.querySelector(':scope > .seq-res')),itens:lista?lista.querySelectorAll('.seq-item').length:0,vender:lista?lista.querySelectorAll('.seq-vbtn').length:0,
     nota:pg.querySelector('details.eo-nota[data-nota="seq-nota"]')?{aberta:pg.querySelector('details.eo-nota[data-nota="seq-nota"]').open,t:tx(pg.querySelector('details.eo-nota[data-nota="seq-nota"] summary')),ultimo:pg.lastElementChild.matches('details.eo-nota')}:null,
     insl:[...pg.querySelectorAll(':scope > .error[style],:scope > .lead-ok[style],:scope > .gpp-card.eot-prev[style]')].length,listaY:lista?bx(lista).y:0};})()`);
 dep('eq',{t:M.titulo,sub:M.sub,q1,box:M.box,disp:M.disp});
 T('Stock Equipamento: página do desenho por tópicos (eo-wide seq-pg), só uma, à largura disponível (até 1480 px), com o título «Stock Equipamento & Lifestyle»',larguraCerta(M)&&M.n===1&&/\bseq-pg\b/.test(M.cls)&&M.titulo==='Stock Equipamento & Lifestyle'&&M.velho===0);
 T('Stock Equipamento: o subtítulo diz a data do mapa e as 7 referências em 2 lojas',/^Mapa de \d{2}\/\d{2}\/\d{4} · 7 referências em 2 lojas/.test(M.sub));
 T('Stock Equipamento: o chefe tem no cabeçalho «Venda fora do stock», «Atualizar preços do site» e «Carregar mapa de stock (Excel)»',q1.upload&&['seqf-abrir','seq-site'].every(a=>q1.acoes.includes(a)));
 T('Stock Equipamento: os separadores (Equipamento 5, Stock Lifestyle 1), as listas de loja, ordem, site, antiguidade e desconto, a pesquisa e as categorias estão num só cartão (barra)',!!q1.bar&&q1.bar.paiBar&&q1.bar.abas.join('|').replace(/\s+/g,' ')==='🧥 Equipamento 5|👕 Stock Lifestyle 1'&&q1.bar.sel===5&&q1.bar.q&&q1.bar.chips.length===4&&q1.bar.y<q1.listaY);
 T('Stock Equipamento: «5 artigos · 5 referências · 9 peças» e a lista dos 5 artigos com o botão «Vender» em cada um',q1.res==='5 artigos · 5 referências · 9 peças'&&q1.itens===5&&q1.vender===5);
 T('Stock Equipamento: a explicação está numa nota «Como se lê» fechada, no fim da página',!!q1.nota&&!q1.nota.aberta&&q1.nota.t==='Como se lê'&&q1.nota.ultimo);
 await p.click('[data-action="seq-f"][data-k="tab"][data-v="lifestyle"]');await p.waitForTimeout(350);
 const ls=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');return {itens:[...pg.querySelectorAll('.seq-list .seq-desc')].map(tx),chips:pg.querySelectorAll(':scope > .eo-bar .vchip').length,res:tx(pg.querySelector(':scope > .seq-res')),on:tx(pg.querySelector('.sec-tab2.on'))};})()`);
 T('Stock Equipamento: o separador «Stock Lifestyle» mostra só a T-shirt e esconde as categorias',ls.itens.join()==='T-shirt Motorrad Logo'&&ls.chips===0&&/^1 artigo/.test(ls.res)&&/Lifestyle/.test(ls.on));
 await ir(p,eqIr());
 await p.fill('#seq-q','capacete');await p.waitForTimeout(450);
 T('Stock Equipamento: a pesquisa («capacete») deixa só o capacete e mostra «Limpar filtros»',await p.evaluate(()=>[...document.querySelectorAll('.seq-list .seq-desc')].map(x=>x.textContent.trim()).join()==='Capacete System 7 Carbon'&&!!document.querySelector('[data-action="seq-limpar"]')));
 await ir(p,eqIr());
 await p.click('.seq-list .seq-vbtn');await p.waitForTimeout(350);
 const vd=await p.evaluate(`(()=>{const it=document.querySelector('.seq-list .seq-item.on');return {on:!!it,btn:it?it.querySelector('.seq-vbtn').textContent.trim():'',form:it?!!it.querySelector('.seq-form,.seq-vf,[data-action="seq-vender-ok"],[data-action="seq-confirmar-venda"]')||it.querySelectorAll('input,select').length>0:false,nota:it?!!it.querySelector('.seq-nota'):false,dentro:!!it&&!!it.closest('.eo-page')};})()`);
 dep('vender',vd);
 T('Stock Equipamento: «Vender» abre o formulário de venda dentro do artigo (o botão passa a «Fechar» e aparece a nota da comissão)',vd.on&&vd.btn==='Fechar'&&vd.form&&vd.nota&&vd.dentro);
 await ir(p,eqIr());
 await p.click('[data-action="seqf-abrir"]');await p.waitForTimeout(350);
 const fo=await p.evaluate(`(()=>{const pg=document.querySelector('#app .content .eo-page');const t=[...pg.querySelectorAll('.seqf-t')].map(x=>x.textContent.trim());return {t,abrir:pg.querySelectorAll('.eo-head-a [data-action="seqf-abrir"]').length,campos:pg.querySelectorAll('[data-seqf]').length,dentro:pg.contains(document.querySelector('.seqf-t'))};})()`);
 dep('fora',fo);
 T('Stock Equipamento: «Venda fora do stock» abre o formulário dentro da página e o botão sai do cabeçalho',fo.t.join()==='Venda fora do stock'&&fo.abrir===0&&fo.campos>=4&&fo.dentro);
 await ir(p,eqIr('S.seqPrev={nome:"Stock de Peças - Detalhe.xlsx",linhas:[{ponto_venda:"Caetano Aveiro",qtd:2},{ponto_venda:"Caetano Aveiro",qtd:1},{ponto_venda:"Caetano Porto",qtd:3}],temPrecoAv:true,temVendaSite:false};S.seqErrImp="Ficheiro sem a folha certa.";S.seqMsg="Mapa gravado.";'));
 const sp=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const pv=pg.querySelector(':scope > .gpp-card.eot-prev');
   return {prev:pv?tx(pv.querySelector('.vd-form-t')):'',botoes:pv?[...pv.querySelectorAll('[data-action]')].map(x=>x.dataset.action):[],erro:tx(pg.querySelector(':scope > .error')),ok:tx(pg.querySelector(':scope > .lead-ok')),insl:[...pg.querySelectorAll(':scope > .error[style],:scope > .lead-ok[style],:scope > .gpp-card.eot-prev[style]')].length};})()`);
 T('Stock Equipamento: o mapa por confirmar (com «Confirmar e substituir» e «Cancelar»), o erro e a mensagem aparecem na página sem margens escritas à mão',/confirmar/.test(sp.prev)&&sp.botoes.includes('seq-confirmar')&&sp.botoes.includes('seq-cancelar')&&/folha certa/.test(sp.erro)&&/Mapa gravado/.test(sp.ok)&&sp.insl===0);
 const P2=await pag(p);T('Stock Equipamento: a página não sai pelo lado',P2.sw<=P2.iw);
 await ctx.close();

 // ============ computador, o vendedor (só lê) ============
 ({p,ctx}=await preparar(1536,864,'vend'));
 await ir(p,vIr('vencomendas'));
 M=await medir(p);
 const v1=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const c=pg.querySelector('section.enc-cartao');
   return {upload:!!pg.querySelector('input#enc-file'),orig:pg.querySelectorAll('.enc-origens [role="tab"]').length,bar:!!pg.querySelector(':scope > .eo-bar #enc-q'),card:c?{t:tx(c.querySelector('.eo-top-t')),tag:tx(c.querySelector('.eo-top-d .eo-tag')),linhas:c.querySelectorAll('td.enc-pn').length,neg:[...c.querySelectorAll('td [data-action="enc-escolher"],td [data-action="enc-negociar"]')].length}:null,
     abas:[...document.querySelectorAll('#app .content > .stock-tabs [data-action], #app .content .vstock-tabs [data-action]')].length};})()`);
 dep('vencomendas',{t:M.titulo,sub:M.sub,v1,box:M.box,disp:M.disp});
 T('Vendedor · Stock BMW Novas: a mesma página do desenho por tópicos (eo-wide enc-pg) com o título e o subtítulo «só leitura», sem o botão de carregar ficheiros',larguraCerta(M)&&M.n===1&&/\benc-pg\b/.test(M.cls)&&M.titulo==='Stock BMW Novas'&&/só leitura$/.test(M.sub)&&!v1.upload);
 T('Vendedor · Stock BMW Novas: os 4 separadores de origem, a barra de pesquisa e o cartão «Motas» com as 4 motas e a etiqueta «4»',v1.orig===4&&v1.bar&&!!v1.card&&v1.card.t==='Motas'&&v1.card.tag==='4'&&v1.card.linhas===4);
 await ir(p,vIr('vstockeq'));
 M=await medir(p);
 const v2=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');return {upload:!!pg.querySelector('input#seq-file'),site:!!pg.querySelector('[data-action="seq-site"]'),fora:!!pg.querySelector('.eo-head-a [data-action="seqf-abrir"]'),itens:pg.querySelectorAll('.seq-list .seq-item').length,bar:!!pg.querySelector(':scope > .eo-bar #seq-q'),vender:pg.querySelectorAll('.seq-vbtn').length};})()`);
 dep('vstockeq',{t:M.titulo,v2,box:M.box});
 T('Vendedor · Stock Equipamento: a mesma página (eo-wide seq-pg) com «Venda fora do stock», a lista dos 5 artigos e a barra de filtros, sem os botões do chefe (carregar mapa e atualizar preços)',larguraCerta(M)&&M.n===1&&/\bseq-pg\b/.test(M.cls)&&M.titulo==='Stock Equipamento & Lifestyle'&&v2.fora&&v2.itens===5&&v2.bar&&!v2.upload&&!v2.site);
 await ir(p,vIr('stockvend'));
 M=await medir(p);
 const v3=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .content .eo-page');const g=pg.querySelector('.stock-grid');const tb=pg.querySelector('.stock-tabs');const cs=g?getComputedStyle(g):null;
   return {abas:[...pg.querySelectorAll('.stock-tab')].map(x=>x.textContent.trim()+':'+x.classList.contains('active')),cartoes:pg.querySelectorAll('.stock-card').length,km:pg.querySelectorAll('.stock-kms-inp').length,pend:tx(pg.querySelector('.gpp-pend-desc')),
     padG:cs?cs.paddingLeft+'|'+cs.paddingTop:'',padT:tb?getComputedStyle(tb).paddingLeft:'',insl:[...pg.querySelectorAll('.stock-grid[style],.gpp-pend-desc[style],.gpp-empty[style]')].length,colunas:g?cs.gridTemplateColumns.split(' ').length:0,gw:g?Math.round(g.getBoundingClientRect().width):0};})()`);
 dep('stockvend',{t:M.titulo,v3,box:M.box,disp:M.disp});
 T('Vendedor · Usadas e demos: as 3 usadas em cartões lado a lado, com os km editáveis e a frase «Só podes atualizar os quilómetros», dentro da página à largura disponível',larguraCerta(M)&&M.n===1&&v3.abas.join('|')==='🏍️ Usadas:true|⭐ Demos:false'&&v3.cartoes===3&&v3.km===3&&/Só podes atualizar os quilómetros/.test(v3.pend)&&v3.colunas>=3);
 T('Vendedor · Usadas e demos: a grelha, os separadores e a frase já não levam o enchimento nem as margens escritas à mão (ficam alinhados com a página)',v3.padG==='0px|0px'&&v3.padT==='0px'&&v3.insl===0);
 await p.click('[data-action="stock-cat"][data-c="demo"]');await p.waitForTimeout(350);
 T('Vendedor · Usadas e demos: o separador «Demos» mostra as 2 demos (em cartões, com km)',await p.evaluate(()=>{const pg=document.querySelector('#app .content .eo-page');return [...pg.querySelectorAll('.stock-tab')].map(x=>x.classList.contains('active')).join()==='false,true'&&pg.querySelectorAll('.stock-card').length===2&&pg.querySelectorAll('.stock-kms-inp[data-kms-tipo="demo"]').length===2;}));
 await ctx.close();

 // ============ telemóvel (390×844): nada sai pelo lado ============
 ({p,ctx}=await preparar(390,844,'chefe'));
 const mv={};
 for(const [k,js] of [['enc',encIr('aveiro')],['encTudo',encIr('tudo')],['encFiltros',encIr('aveiro','S.encPainel=true;')],['eq',eqIr()],['eqVender',eqIr('S.seqVender=4;')],['eqFora',eqIr('S.seqFora=true;')]]){
   await ir(p,js);const P=await pag(p);const m=await medir(p);mv[k]={sw:P.sw,iw:P.iw,gr:P.gr,pg:m.pg,n:m.n,wide:m.wide};}
 await ir(p,encIr('aveiro'));
 mv.cab=await p.evaluate(`(()=>{${bx}const c=document.querySelector('section.enc-cartao');const h=c.querySelector('.eo-top-h'),t=c.querySelector('.eo-top-t'),dd=c.querySelector('.eo-top-d');const tg=dd.querySelector('.eo-tag'),rs=dd.querySelector('.seq-res');
   return {h:bx(h),t:bx(t),d:bx(dd),tag:bx(tg),res:bx(rs),lido:dd.innerText.replace(/\\s+/g,' ').trim(),disp:getComputedStyle(dd).display,wrap:getComputedStyle(h).flexWrap,tw:bx(c.querySelector('.enc-tw'))};})()`);
 dep('movel',mv);
 T('Telemóvel: Stock BMW Novas (Aveiro, Tudo, com filtros) e Stock Equipamento (lista, venda aberta, venda fora do stock) usam a página do desenho por tópicos e nenhum sai pelo lado',['enc','encTudo','encFiltros','eq','eqVender','eqFora'].every(k=>mv[k].pg&&mv[k].n===1&&mv[k].wide&&mv[k].sw<=mv[k].iw&&mv[k].gr<=mv[k].iw+1));
 T('Telemóvel: no cartão «Motas» a etiqueta e o resumo descem para uma linha por baixo do título, à largura do cartão, em vez de ficarem espremidos ao lado',mv.cab.wrap==='wrap'&&mv.cab.disp==='block'&&mv.cab.d.y>=mv.cab.t.b-2&&mv.cab.d.w>=mv.cab.h.w-60&&mv.cab.tag.y<=mv.cab.res.y+2&&mv.cab.tw.y>=mv.cab.d.b-1&&mv.cab.lido==='4 de 4 motas no Stock Aveiro · ST 1 · US 1 · DE 1 · CS 1');
 await ctx.close();
 ({p,ctx}=await preparar(390,844,'vend'));
 const mw={};
 for(const [k,js] of [['venc',vIr('vencomendas')],['vstock',vIr('vstockeq')],['vusadas',vIr('stockvend')],['vdemos',vIr('stockvend','S.stockCat="demo";')]]){
   await ir(p,js);const P=await pag(p);const m=await medir(p);mw[k]={sw:P.sw,iw:P.iw,gr:P.gr,pg:m.pg,n:m.n,wide:m.wide};}
 dep('movelV',mw);
 T('Telemóvel (vendedor): Stock BMW Novas, Stock Equipamento, Usadas e Demos usam a página do desenho por tópicos e nenhum sai pelo lado',['venc','vstock','vusadas','vdemos'].every(k=>mw[k].pg&&mw[k].n===1&&mw[k].wide&&mw[k].sw<=mw[k].iw&&mw[k].gr<=mw[k].iw+1));
 await ctx.close();
 }catch(e){erros.push('exceção: '+e.message+' '+(e.stack||'').split('\n')[1]);}

 const f=Object.entries(ok).filter(([,v])=>!v).map(([k])=>k);
 if(process.env.DEPURAR||f.length)Object.entries(ok).forEach(([k,v])=>console.log((v?' ✓ ':' ✗ ')+k));
 if(erros.length)console.log('ERROS:',erros.slice(0,6).join(' | '));
 if(alertas.length)console.log('JANELAS DO BROWSER:',alertas.join(' | '));
 console.log(f.length||erros.length||alertas.length?`FALHOU (${f.length} de ${Object.keys(ok).length}${erros.length?', '+erros.length+' erros JS':''}${alertas.length?', '+alertas.length+' janelas':''})`:`OK — ${Object.keys(ok).length} verificações`);
 await b.close();process.exit(f.length||erros.length||alertas.length?1:0);})();
