// Portas de entrada no desenho por tópicos (22/12/2026): Novo negócio (chefe e vendedor), A tratar hoje e Entregas (chefe) e Hoje (vendedor).
// Cada ecrã usa o desenho das EOTs: cabeçalho, cartões com ícone, título e etiqueta com a contagem, notas que ficam recolhidas.
// Só mudou a apresentação: os botões, os campos e as ações são os de sempre (o teste confirma os que mais pesam) e nenhuma página
// estica nem sai pelo lado, no computador e no telemóvel. Dia fixo (22/12/2026): os lembretes do chefe só existem a partir do dia 14
// e o «Hoje» escreve a data. Dados fictícios.
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],alertas=[];
 const HOJE=new Date('2026-12-22T12:00:00');const ym='2026/12',mes='2026-12',ymProx='2027/01';
 const d=n=>{const x=new Date(HOJE);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
 // colunas opcionais que os negócios reais têm (sem elas o formulário esconde sinal, retoma_ano, etc.)
 const COLS={sinal:null,sinal_forma:null,retoma_ano:null,retoma_kms:null,retoma_cor:null,retoma_data_matricula:null,retoma_valor:null,retoma_valor_comercio:null,data_nascimento:null,decl_circ:null};
 const R=(id,v,status,extra)=>Object.assign({id,vendedor_id:v,status,id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',type:'MN',neg:mes+'-02',mes1:ym,pvp:24500,contacto:'912 000 00'+id,updated_at:HOJE.toISOString(),status_updated_at:d(id)},COLS,extra||{});
 // chefe: um negócio para cada tipo de pendente
 const recsC=[R(1,'v1','Quente',{alert_date:d(2)}),R(2,'v2','Morno',{alert_date:d(3)}),
   R(3,'v1','Carteira',{enc:'9100001',mes1_pedido:ymProx}),R(4,'v2','Carteira',{enc:'9100002',mes1_validado:false}),
   R(5,'v1','Carteira',{enc:'9100003',type:'MU',model:'R 1250 GS',mes1:ymProx}),R(6,'v1','Carteira',{enc:'9100004',mes1:'2026/11'}),
   R(7,'v2','Carteira',{enc:'9100005',pvp:0}),R(8,'v1','Carteira',{enc:null}),
   R(9,'v1','Retail',{col_298:null}),R(10,'v2','Retail',{col_298:mes+'-03'}),R(11,'v1','Perdido',{motivo_perda:'Preço'})];
 // vendedor (Vera): dois a contactar, uma carteira para entregar este mês, outra por completar, um retail
 const recsV=[R(1,'v1','Quente',{alert_date:d(2)}),R(2,'v1','Morno',{alert_date:d(3)}),R(3,'v1','Frio'),
   R(4,'v1','Carteira',{enc:'9100001'}),R(5,'v1','Carteira',{enc:'9100002',mes1:ymProx,type:'MU',model:'R 1250 GS'}),R(6,'v1','Retail',{col_298:mes+'-03'})];
 const fd={natureza:'MN',iva:23,modo:'civa',fv:2,modelo:'R 1300 GS',pvb:'24500',preco_venda:'21000',mg_fixa_pct:'6',mg_var_pct:'3.5'};
 const fi=(id,neg,extra)=>Object.assign({id,negocio_id:neg,estado:'ativa',criado_em:d(3)+'T10:00:00Z',updated_at:d(1)+'T10:00:00Z',dados:fd,aprovada_em:null,aprovada_por:null,recusada_em:null,recusada_por:null,recusa_motivo:null},extra||{});
 const RICO={
  fichas:[fi(31,3),fi(32,1),fi(33,2,{recusada_em:d(1)+'T16:20:00Z',recusada_por:'c1',recusa_motivo:'Rever o valor da retoma'})],
  escala:{'motorrad|2027-01':{linha:'motorrad',mes:'2027-01',estado:'submetido',submetido_por:'v1',submetido_em:HOJE.toISOString()}},
  stock:[{id:53,modelo:'F 900 R',matricula:'CC-22-CC',ano:2020,kms:21000,data_rececao:d(250),valor_anunciado:9500,valor_min:9000,categoria:'usada',estado:'Disponível'},
    {id:51,modelo:'R 1250 GS',matricula:'AA-00-AA',ano:2021,kms:30000,data_rececao:d(120),valor_anunciado:15900,categoria:'usada',estado:'Disponível'},
    {id:991,categoria:'usada',estado:'Vendida',modelo:'R 1200 GS Vendida',matricula:'ZZ-11-ZZ',maxterauto:true}],
  enc:[{origem:'aveiro',production_number:'8000001',model_code:'0M21',model_desc:'Mota 8000001',color_code:'N52',processing_type:'ST',order_status:'193',ts_order_status:d(120),importado_em:HOJE.toISOString()}],
  coms:[{id:901,negocio_id:1,autor_nome:'Vera Vendas',autor_role:'vendedor',texto:'O cliente ligou outra vez',criado_em:HOJE.toISOString()},{id:902,negocio_id:2,autor_nome:'Victor Valente',autor_role:'vendedor',texto:'Quer ver a mota no sábado',criado_em:HOJE.toISOString()}]};
 const preparar=async(vw,vh,uid,recs)=>{const ctx=await b.newContext({viewport:{width:vw,height:vh}});await ctx.clock.setFixedTime(HOJE);const p=await ctx.newPage();
   p.on('pageerror',e=>erros.push(uid+': '+e.message));p.on('dialog',x=>{alertas.push(x.message());x.dismiss();});
   await p.route('**/*',r=>{if(r.request().url().startsWith('file:'))return r.continue();return r.fulfill({status:200,contentType:'application/json',body:'[]'});});
   await p.goto('file://'+FILE);await p.waitForTimeout(500);
   await p.evaluate(([recs,uid,RICO])=>{S.token='t';const P={c1:{id:'c1',nome:'Chefe',role:'admin'},v1:{id:'v1',nome:'Vera Vendas',role:'vendedor'}};
     S.me=Object.assign({linha:'motorrad',areas:[]},P[uid]);S.team=[P.c1,P.v1,{id:'v2',nome:'Victor Valente',role:'vendedor'}];
     S.records=recs;S.stockLoaded=true;S.stock=[];S.loading=false;S.perTipo='mes';S.dashMes='2026/12';
     if(uid==='c1'){S.fichasAprov=RICO.fichas;S.escalaMeses=RICO.escala;S.stock=RICO.stock;S.enc=RICO.enc;S.comsRec=RICO.coms;S.encOrigem='aveiro';}},[recs,uid,RICO]);
   return {p,ctx};};
 const ir=async(p,js)=>{await p.evaluate(`(${js})()`);await p.waitForTimeout(350);};
 const sec=s=>`()=>{S.screen="dashboard";S.gppSec="${s}";S.perTipo="mes";S.dashMes="${ym}";S.eoNotas={};S.dashAlertOpen=null;S.faRecusar=null;S.faRecsAberto=false;S.homeTratar=false;S.entregasErr="";render();}`;
 const hoje=`()=>{S.screen="list";S.statusFilter="_hoje";S.alertFilter=null;S.search="";S.vhNovoAberto=false;S.vhNovo=null;S.vhNovoErr="";S.vhAcao=null;render();}`;
 const novo=o=>`()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:Object.assign(emptyForm(),${JSON.stringify(o||{})}),screen:"edit",error:"",openGroups:{}});}`;
 const ok={};const T=(k,v)=>{ok[k]=!!v;};const dep=(k,o)=>{if(process.env.DEPURAR)console.log('  ·',k,JSON.stringify(o));};
 // medidas comuns: a página estica? sai pelo lado?
 const pag=p=>p.evaluate(()=>{const d=document.documentElement;return {sh:d.scrollHeight,ih:innerHeight,sw:d.scrollWidth,iw:innerWidth};});
 const bx=`const bx=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),b:Math.round(r.bottom),r:Math.round(r.right)};};const tx=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';`;
 // A tratar hoje: cartões da página, na ordem, com título, etiqueta, nº de linhas, explicação e caixa
 const medirTr=(p,raiz)=>p.evaluate(`(()=>{${bx}
   const pg=document.querySelector(${JSON.stringify(raiz||'#app .eo-page.tr-pg')});if(!pg)return {pg:false};const kids=[...pg.children].flatMap(e=>e.matches('.coms-chefe')?[...e.children]:[e]);
   const cards=kids.filter(e=>e.matches('section.eo-top')).map(e=>{const t=e.querySelector('.eo-top-t'),tag=e.querySelector('.eo-top-d .eo-tag'),desc=e.querySelector('.tr-desc');
     const n=e.matches('.lemb-box')?e.querySelectorAll('.lemb-row').length:(e.querySelector('.inc-vends')?[...e.querySelectorAll('.inc-v b')].reduce((a,x)=>a+parseInt(x.textContent,10),0)
       :(e.matches('.eo-tabela')?e.querySelectorAll('tbody tr').length:(e.matches('.vh-coms')?e.querySelectorAll('.vh-row').length:(e.matches('.vs-box')?e.querySelectorAll(':scope > .vs-row').length:e.querySelectorAll(':scope > .mr-row').length))));
     return {t:tx(t),tag:tag?parseInt(tx(tag),10):null,n,ico:!!e.querySelector('.eo-top-h svg'),desc:desc?Object.assign({txt:tx(desc)},bx(desc)):null,tit:bx(t),box:bx(e),cls:e.className,tabela:e.matches('.eo-tabela'),
       sombra:getComputedStyle(e).boxShadow,transbordo:[...e.querySelectorAll('.mr-row,.lemb-row,.vs-row')].filter(r=>r.scrollWidth>r.clientWidth+1).length};});
   const sub=pg.querySelector(':scope > .tr-sub');
   const par=pg.parentElement,cs=getComputedStyle(par);
   return {pg:true,box:bx(pg),disp:Math.round(par.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)),cards,sub:tx(sub),subIdx:sub?kids.indexOf(sub):-1,nKids:kids.length,sw:pg.scrollWidth,cw:pg.clientWidth};})()`);
 const ORDEM_RICA=['Lembretes','Vendedores a ver','Escala por validar','Fichas à espera da tua aprovação','Mudar de ST para US','Mês de referência a validar','Usadas paradas há mais de 90 dias','Carteiras com dados em falta','Tirar do Maxterauto','A tratar hoje','Comentários da equipa'];

 try{
 // ============ CHEFE, computador: A tratar hoje ============
 let {p,ctx}=await preparar(1440,900,'c1',recsC);
 await ir(p,sec('pendentes'));
 let M=await medirTr(p);const P=await pag(p);dep('tr',{titulos:M.cards&&M.cards.map(c=>[c.t,c.tag,c.n]),sub:M.sub,box:M.box});
 T('A tratar hoje: é uma página de tópicos (cartões, como as EOTs) e não estica',M.pg&&P.sh<=P.ih+1&&P.sw<=P.iw);
 T('A tratar hoje: os onze cartões de cima, pela ordem de sempre (lembretes, vendedores a ver, escala, fichas, ST→US, mês de referência, usadas paradas, dados em falta, Maxterauto, ações de hoje, comentários)',M.pg&&JSON.stringify(M.cards.slice(0,11).map(c=>c.t))===JSON.stringify(ORDEM_RICA));
 const emCima=M.pg?M.cards.slice(0,11):[];const comTag=emCima.filter(c=>c.tag!=null);
 T('A tratar hoje: cada cartão tem o ícone, o título e (os que contam) a etiqueta com o nº de linhas certo',emCima.length===11&&emCima.every(c=>c.ico&&c.t)&&comTag.length===9&&comTag.every(c=>c.tag===c.n&&c.n>0));
 dep('tags',comTag.map(c=>[c.t,c.tag,c.n]));
 T('A tratar hoje: contagens certas (2 lembretes, 1 escala, 2 fichas por aprovar, 1 ST→US, 2 meses, 2 usadas paradas, 2 comentários)',M.pg&&[['Lembretes',2],['Escala por validar',1],['Fichas à espera da tua aprovação',2],['Mudar de ST para US',1],['Mês de referência a validar',2],['Usadas paradas há mais de 90 dias',2],['Comentários da equipa',2]].every(([t,n])=>{const c=M.cards.find(x=>x.t===t);return c&&c.tag===n;}));
 const comDesc=emCima.filter(c=>/Vendedores a ver|Fichas|ST para US|Mês de referência|Usadas paradas|dados em falta|Escala por/.test(c.t));
 T('A tratar hoje: a explicação de cada bloco está sempre à vista, por baixo do título (não recolhida)',comDesc.length===7&&comDesc.every(c=>c.desc&&c.desc.txt.length>30&&c.desc.h>8&&c.desc.y>=c.tit.b-3));
 T('A tratar hoje: a página ocupa a largura toda do ecrã (como as listas e a faixa «A tratar» da Home), sem margens vazias dos lados, e os cartões têm todos a mesma largura, dentro dela',M.pg&&Math.abs(M.box.w-M.disp)<=2&&M.cards.every(c=>Math.abs(c.box.w-M.cards[0].box.w)<=1&&Math.abs(c.box.x-M.cards[0].box.x)<=1&&c.box.x>=M.box.x&&c.box.r<=M.box.r)&&M.cards[0].box.w>=M.box.w-60);
 T('A tratar hoje: nenhuma linha dos blocos transborda',M.cards.every(c=>c.transbordo===0)&&M.sw<=M.cw+1);
 // os pendentes por baixo
 const pend=M.cards.slice(11);const somaPend=pend.reduce((a,c)=>a+(c.tag||0),0);
 T('Pendentes: o título soma as etiquetas dos cartões de baixo e o primeiro é «Retail sem data 298» com 1',M.subIdx>0&&/^Pendentes · \d+ a precisar de atenção$/.test(M.sub)&&parseInt(M.sub.match(/\d+/)[0],10)===somaPend&&pend[0]&&pend[0].t==='Retail sem data 298'&&pend[0].tag===1);
 T('Pendentes: cada cartão é uma tabela com a etiqueta igual ao nº de linhas e a explicação do primeiro está à vista',pend.length>=4&&pend.every(c=>c.tabela&&c.tag===c.n&&c.ico)&&pend[0].desc&&/matrícula \(298\)/.test(pend[0].desc.txt)&&pend[0].desc.h>8);
 dep('pendentes',pend.map(c=>[c.t,c.tag,c.n]));
 const pt=await p.evaluate(()=>({scroll:document.querySelectorAll('.tr-card.eo-tabela .eo-scroll').length,tabelas:document.querySelectorAll('.tr-card.eo-tabela table.gpp-ltable').length,linhaClicavel:document.querySelectorAll('.tr-card.eo-tabela tbody tr[data-action="open-record-from-dash"]').length}));
 T('Pendentes: as tabelas ficam dentro de cartões com deslize e as linhas continuam clicáveis',pt.tabelas>=4&&pt.scroll===pt.tabelas&&pt.linhaClicavel>=4);
 // a largura serve de referência para as Entregas (o outro separador do mesmo grupo)
 const larA=M.box;
 // fichas: botões de sempre, não aprovadas no mesmo cartão, painel «Não aprovar» dentro do cartão
 const fa=await p.evaluate(`(()=>{${bx}const c=document.querySelector('.fa-box');if(!c)return null;const rows=[...c.querySelectorAll(':scope > .mr-row')];
   return {rows:rows.length,fechada:rows.filter(r=>r.classList.contains('fa-fechado')).length,primeiraFechada:rows[0]&&rows[0].classList.contains('fa-fechado'),
     botoes:rows.map(r=>[...r.querySelectorAll('.mr-acts button')].map(x=>tx(x))),rec:tx(c.querySelector('.fa-recs>summary')),recAberto:!!(c.querySelector('.fa-recs')||{}).open,box:bx(c)};})()`);
 dep('fichas',fa);
 T('Fichas: duas por aprovar (a de um negócio já fechado primeiro), cada uma com «Abrir ficha», «Não aprovar» e «Aprovar»',fa&&fa.rows===2&&fa.fechada===1&&fa.primeiraFechada&&fa.botoes.every(L=>L.includes('Abrir ficha')&&L.includes('Não aprovar')&&L.includes('Aprovar')));
 T('Fichas: as «Não aprovadas, à espera do vendedor» ficam no mesmo cartão, recolhidas, com o nº',fa&&/^Não aprovadas, à espera do vendedor · 1$/.test(fa.rec)&&!fa.recAberto);
 await ir(p,`()=>{document.querySelector('.fa-box [data-action="fa-recusar"]')?.click();}`);
 const far=await p.evaluate(`(()=>{${bx}const c=document.querySelector('.fa-box'),pn=c&&c.querySelector('.fa-rec');return {painel:!!pn,dentro:!!(pn&&bx(pn).y>=bx(c).y&&bx(pn).b<=bx(c).b+1&&bx(pn).r<=bx(c).r+1),linha:!!(c&&c.querySelector('.fa-row-rec')),foco:document.activeElement&&document.activeElement.className||''};})()`);
 T('Fichas: «Não aprovar» abre o painel dos motivos dentro do próprio cartão',far.painel&&far.dentro&&far.linha);
 await ir(p,`()=>{S.faRecusar=null;S.faRecsAberto=true;render();}`);
 T('Fichas: a lista das não aprovadas abre dentro do cartão',await p.evaluate(`(()=>{${bx}const c=document.querySelector('.fa-box'),r=c&&c.querySelector('.fa-recs');return !!r&&r.open&&c.querySelectorAll('.fa-recs .mr-row').length===1&&bx(r).b<=bx(c).b+1;})()`));
 await ir(p,`()=>{S.faRecsAberto=false;render();}`);
 // ST→US, mês de referência, escala, usadas: botões e campos de sempre
 const bl=await p.evaluate(`(()=>{const q=s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\\s+/g,' ').trim());const campos=[...document.querySelectorAll('.mr-inp')].map(e=>e.type+':'+e.getAttribute('aria-label'));
   return {us:q('.us-box [data-action]'),mr:q('[data-action="mr-ok"],[data-action="mr-nao"]'),mrCampos:campos,esc:q('[data-action="escala-abrir"],[data-action="escala-validar"]'),up:q('.up-acts button'),lemb:q('.lemb-box [data-action]')};})()`);
 T('ST→US: «Ver no stock» e «Já pedi a mudança»',JSON.stringify(bl.us)===JSON.stringify(['Ver no stock','Já pedi a mudança']));
 T('Mês de referência: o negócio com pedido tem «Aprovar» e «Recusar», o novo tem «Confirmar», e cada um o seu campo de mês',JSON.stringify(bl.mr)===JSON.stringify(['Aprovar','Recusar','Confirmar'])&&bl.mrCampos.length===2&&bl.mrCampos.every(x=>/^month:Mês de referência de Cliente/.test(x)));
 T('Escala por validar: «Abrir escala» e «Validar»',JSON.stringify(bl.esc)===JSON.stringify(['Abrir escala','Validar']));
 T('Usadas paradas: «Abrir o stock de usadas» e «Visto esta semana» no fim do cartão',JSON.stringify(bl.up)===JSON.stringify(['Abrir o stock de usadas','Visto esta semana']));
 T('Lembretes: cada lembrete tem «Abrir» e «Feito»',bl.lemb.length===4&&bl.lemb.filter(x=>x==='Abrir').length===2&&bl.lemb.filter(x=>x==='Feito').length===2);
 await ir(p,`()=>{document.querySelector('.up-acts [data-action="usadas-visto"]')?.click();}`);
 T('Usadas paradas: «Visto esta semana» tira o cartão da página',await p.evaluate(()=>!document.querySelector('.up-box')));
 await ir(p,`()=>{document.querySelector('.lemb-row [data-action="lemb-feito"]')?.click();}`);
 T('Lembretes: «Feito» tira esse lembrete e a etiqueta passa de 2 para 1',await p.evaluate(()=>{const c=document.querySelector('.lemb-box');return !!c&&c.querySelectorAll('.lemb-row').length===1&&c.querySelector('.eo-tag').textContent==='1';}));
 // ações de hoje: o acordeão abre dentro do cartão
 const ac0=await p.evaluate(()=>({linhas:document.querySelectorAll('.tr-card:not(.tr-mx):not(.eo-tabela) .home-act-h').length,aberto:document.querySelectorAll('.gpp-alerta-lista').length}));
 await ir(p,`()=>{document.querySelector('.home-act-h[data-action="dash-alert-toggle"]')?.click();}`);
 const ac1=await p.evaluate(`(()=>{${bx}const c=document.querySelector('.tr-card:not(.tr-mx):not(.eo-tabela)'),l=c&&c.querySelector('.gpp-alerta-lista');return {aberto:!!l,itens:l?l.querySelectorAll('.gpp-alerta-item[data-action="open-record-from-dash"]').length:0,dentro:!!(l&&bx(l).b<=bx(c).b+1&&bx(l).r<=bx(c).r+1)};})()`);
 dep('acordeao',{ac0,ac1});T('A tratar hoje (ações): são até 3 linhas e clicar numa abre a lista dos negócios dentro do cartão, com as linhas clicáveis',ac0.linhas>=1&&ac0.linhas<=3&&ac0.aberto===0&&ac1.aberto&&ac1.itens>=1&&ac1.dentro);
 await ir(p,`()=>{document.querySelector('.home-act-h[data-action="dash-alert-toggle"]')?.click();}`);
 T('A tratar hoje (ações): clicar outra vez fecha a lista',await p.evaluate(()=>!document.querySelector('.gpp-alerta-lista')));
 T('Maxterauto: o cartão «Tirar do Maxterauto» aponta para o stock e nomeia a mota',await p.evaluate(()=>{const c=document.querySelector('.tr-mx');return !!c&&/ainda no Maxterauto/.test(c.textContent)&&/ZZ-11-ZZ/.test(c.textContent)&&!!c.querySelector('[data-action="gpp-sec"][data-s="stock"]');}));
 T('Comentários: «Marcar como vistos» está no cabeçalho do cartão e tira-o da página',await (async()=>{const antes=await p.evaluate(()=>!!document.querySelector('.vh-coms .eo-top-d [data-action="coms-vistos"]'));await ir(p,`()=>{document.querySelector('.vh-coms [data-action="coms-vistos"]')?.click();}`);return antes&&await p.evaluate(()=>!document.querySelector('.vh-coms'));})());
 // numa janela larga, clicar num cliente abre o negócio ao lado (painel) e a página continua lá
 const aoLado=()=>p.evaluate(()=>{const t=document.querySelector('.pn .pn-tit'),l=document.querySelector('.main-panel .pn-on');return S.screen==='dashboard'&&!!t&&t.getClientRects().length>0&&!!l&&l.textContent.includes(t.textContent);});
 await ir(p,`()=>{document.querySelector('.tr-card.eo-tabela tbody tr[data-action="open-record-from-dash"]')?.click();}`);
 T('Pendentes: clicar numa linha abre o negócio ao lado',await aoLado());

 // ============ CHEFE, computador: Home com a faixa «A tratar» aberta ============
 await ir(p,sec('home'));await ir(p,`()=>{S.homeTratar=true;render();}`);
 const hf=await p.evaluate(`(()=>{${bx}const f=document.querySelector('.ht.on .ht-b');if(!f)return null;const cs=[...f.children].filter(e=>e.matches('section.eo-top'));
   return {n:cs.length,titulos:cs.map(c=>tx(c.querySelector('.eo-top-t'))),sombra:cs.every(c=>getComputedStyle(c).boxShadow==='none'),dentro:cs.every(c=>bx(c).r<=bx(f).r+1&&bx(c).x>=bx(f).x-1),ir:!!f.querySelector('.ht-ir')};})()`);
 dep('faixa',hf);
 T('Home: a faixa «A tratar» aberta mostra os mesmos cartões (lembretes, escala, fichas, ST→US, mês de referência, usadas, dados em falta), sem sombra e dentro da faixa',hf&&hf.n>=6&&['Lembretes','Escala por validar','Fichas à espera da tua aprovação','Mudar de ST para US','Mês de referência a validar','Carteiras com dados em falta'].every(t=>hf.titulos.includes(t))&&hf.sombra&&hf.dentro);
 T('Home: continua o botão «Abrir «A tratar» com tudo»',hf&&hf.ir);
 T('Home: a página não estica com a faixa aberta',await (async()=>{const m=await pag(p);return m.sh<=m.ih+1&&m.sw<=m.iw;})());
 await ir(p,`()=>{S.homeTratar=false;render();}`);

 // ============ CHEFE, computador: Entregas ============
 await ir(p,sec('entregas'));
 const en=await p.evaluate(`(()=>{${bx}const q=s=>document.querySelector(s);const pg=q('#app .eo-page.en-pg');if(!pg)return null;
   const tiles=[...pg.querySelectorAll(':scope > .lc-cards .mg-card')].map(c=>[tx(c.querySelector('.mg-k')),parseInt(tx(c.querySelector('.mg-v')),10)]);
   const grupos=[...pg.querySelectorAll(':scope > section.eo-top')].map(c=>({t:tx(c.querySelector('.eo-top-t')),tag:tx(c.querySelector('.eo-top-d .eo-tag')),sub:tx(c.querySelector('.en-grp-s')),cards:c.querySelectorAll('.en-card').length,ok:c.querySelectorAll('.en-card.en-ok').length,cls:c.className,box:bx(c)}));
   const nota=pg.querySelector(':scope > details.eo-nota[data-nota="entregas"]');
   const par=pg.parentElement,cs=getComputedStyle(par);
   return {pg:true,box:bx(pg),disp:Math.round(par.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)),cabeca:tx(pg.querySelector('.eo-h')),sub:tx(pg.querySelector('.eo-h-s')),barra:!!pg.querySelector(':scope > .eo-bar .per-m, :scope > .eo-bar .per-bar'),meses:pg.querySelectorAll(':scope > .eo-bar .per-m').length,tiles,grupos,
     nota:nota?{aberta:nota.open,sum:tx(nota.querySelector('summary')),txt:tx(nota.querySelector('.eo-nota-b'))}:null,
     ordem:[...pg.children].map(e=>e.className.toString().split(' ')[0]||e.tagName.toLowerCase()),inputs:pg.querySelectorAll('input[data-ent-f]').length,chips:pg.querySelectorAll('.en-chip[data-action="ent-toggle"]').length,aviso:!!pg.querySelector('.mg-aviso')};})()`);
 const PE=await pag(p);dep('entregas',en);
 T('Entregas: página de tópicos com o título «Entregas», o mês na linha de apoio e o filtro de período num cartão',en&&en.cabeca==='Entregas'&&en.sub==='Dez 26'&&en.barra&&en.meses===12);
 T('Entregas: três mosaicos (em carteira 4, prontas 0, com pendentes 4) e o grupo das novas (MN e MD)',en&&JSON.stringify(en.tiles)===JSON.stringify([['Em carteira',4],['Prontas',0],['Com pendentes',4]])&&en.grupos.length===1&&/^Novas · MN \+ MD$/.test(en.grupos[0].t));
 T('Entregas: o cartão do grupo tem a etiqueta com o nº de negócios e «N prontas» no cabeçalho',en&&en.grupos[0].tag==='4'&&en.grupos[0].sub==='0 prontas'&&en.grupos[0].cards===4);
 T('Entregas: cada negócio mantém as caixas, os documentos e os campos de sempre',en&&en.chips>=8&&en.inputs>=6);
 T('Entregas: a explicação «Como funciona» fica recolhida e traz o texto de sempre',en&&en.nota&&en.nota.aberta===false&&en.nota.sum==='Como funciona'&&/Os vendedores marcam estes itens nos seus negócios/.test(en.nota.txt)&&/O Bizagi lê-se do próprio negócio/.test(en.nota.txt));
 T('Entregas: a página não estica nem sai pelo lado',PE.sh<=PE.ih+1&&PE.sw<=PE.iw);
 T('Entregas: ocupa a largura toda do ecrã, sem margens vazias dos lados, e tem a mesma largura e posição do separador vizinho «A tratar hoje»',en&&Math.abs(en.box.w-en.disp)<=2&&Math.abs(en.box.w-larA.w)<=2&&Math.abs(en.box.x-larA.x)<=2&&en.grupos.every(g=>Math.abs(g.box.w-en.box.w+40)<=2));
 const prog0=await p.evaluate(()=>{const c=document.querySelector('.en-card');return {pago:c.querySelector('[data-k="pago"]').getAttribute('aria-pressed'),prog:c.querySelector('.en-prog span').textContent};});
 await ir(p,`()=>{document.querySelector('.en-card [data-action="ent-toggle"][data-k="pago"]')?.click();}`);
 const prog1=await p.evaluate(()=>{const c=document.querySelector('.en-card');return {pago:c.querySelector('[data-k="pago"]').getAttribute('aria-pressed'),prog:c.querySelector('.en-prog span').textContent};});
 T('Entregas: marcar «Cliente pagou» acende a caixa e a barra do negócio passa de 0/5 para 1/5',prog0.pago==='false'&&prog0.prog==='0/5'&&prog1.pago==='true'&&prog1.prog==='1/5');
 await ir(p,`()=>{document.querySelector('details.eo-nota[data-nota="entregas"] > summary')?.click();}`);await ir(p,`()=>{render();}`);
 T('Entregas: a nota abre ao clicar e continua aberta depois de o ecrã se redesenhar',await p.evaluate(()=>!!document.querySelector('details.eo-nota[data-nota="entregas"]')?.open));
 const mesesEn=()=>p.evaluate(()=>({grupos:[...document.querySelectorAll('.en-pg > section.eo-top .eo-top-t')].map(e=>e.textContent.trim()),tiles:[...document.querySelectorAll('.en-pg .lc-cards .mg-card')].map(c=>c.querySelector('.mg-v').textContent.trim()),mes:S.dashMes,on:(document.querySelector('.en-pg .eo-bar .per-m.on')||{}).dataset&&document.querySelector('.en-pg .eo-bar .per-m.on').dataset.m}));
 await ir(p,`()=>{document.querySelector('.eo-bar .per-m[data-m="2026/11"]')?.click();}`);
 const enNov=await mesesEn();dep('entregas-nov',enNov);
 T('Entregas: o botão do mês de novembro mostra só o negócio desse mês (1 em carteira, grupo das novas)',enNov.mes==='2026/11'&&enNov.tiles[0]==='1'&&JSON.stringify(enNov.grupos)===JSON.stringify(['Novas · MN + MD'])&&enNov.on==='2026/11');
 await ir(p,`()=>{S.dashMes="${ymProx}";render();}`);
 const enJan=await mesesEn();dep('entregas-jan',enJan);
 T('Entregas: em janeiro de 2027 só há uma usada (grupo «Usadas · MU», 1 em carteira)',enJan.mes==='2027/01'&&JSON.stringify(enJan.grupos)===JSON.stringify(['Usadas · MU'])&&enJan.tiles[0]==='1');
 await ir(p,`()=>{S.dashMes="2030/01";render();}`);
 const en3=await p.evaluate(()=>({txt:(document.querySelector('.en-pg')||{}).innerText||'',tiles:[...document.querySelectorAll('.en-pg .lc-cards .mg-card')].length,grupos:document.querySelectorAll('.en-pg > section.eo-top').length,nota:!!document.querySelector('.en-pg details.eo-nota')}));
 T('Entregas: um mês sem negócios mostra só «Em carteira 0» e o cartão «Sem negócios em carteira neste mês.»',en3.tiles===1&&en3.grupos===1&&/Sem negócios em carteira neste mês\./.test(en3.txt)&&en3.nota);
 await ir(p,`()=>{S.dashMes="${ym}";S.entregasErr="relation does not exist";render();}`);
 T('Entregas: o aviso de erro continua a aparecer por cima dos grupos, com o texto de sempre',await p.evaluate(()=>{const a=document.querySelector('.en-pg > .mg-aviso');return !!a&&/Não consegui ler a tabela de entregas \(relation does not exist\)/.test(a.textContent)&&/SQL da tabela entregas/.test(a.textContent);}));
 await ir(p,`()=>{S.entregasErr="";S.screen="dashboard";S.gppSec="entregas";render();}`);
 await ir(p,`()=>{document.querySelector('.en-card .en-tit[data-action="open-record-from-dash"]')?.click();}`);
 T('Entregas: clicar no nome do cliente abre o negócio ao lado',await aoLado());

 // ============ CHEFE, computador: Novo negócio ============
 await ir(p,novo({}));
 const nq=()=>p.evaluate(`(()=>{${bx}const q=s=>document.querySelector(s);const qf=q('#app .qf.qf-eo');if(!qf)return null;
   const tops=[...qf.querySelectorAll('section.eo-top.qf-top')].map(e=>({id:e.id,t:tx(e.querySelector('.eo-top-t')),box:bx(e),ico:!!e.querySelector('.eo-top-h svg')}));
   const cols=[...qf.querySelectorAll('.qf-duo > .qf-col')].map(bx);const f=k=>!!qf.querySelector('[data-field="'+k+'"]');
   return {qf:bx(qf),disp:Math.round(qf.parentElement.clientWidth-parseFloat(getComputedStyle(qf.parentElement).paddingLeft)-parseFloat(getComputedStyle(qf.parentElement).paddingRight)),tops,cols,ne:!!q('#app .ne,#app .ne-page'),acoes:[...qf.querySelectorAll('[data-action]')].map(e=>e.dataset.action),
     chipsFase:[...qf.querySelectorAll('#qf-t-fase .qf-chip')].map(e=>[tx(e),e.classList.contains('on')]),hint:tx(q('.qf-hint')),
     faseCampos:[...qf.querySelectorAll('#qf-t-fase [data-field]')].map(e=>e.dataset.field),labelsFase:[...qf.querySelectorAll('#qf-t-fase .qf-g-st .qf-f > span')].map(tx),
     nota:!!([...qf.querySelectorAll('.mr-nota')].find(e=>/O chefe valida o mês de entrega/.test(e.textContent))),
     stockPick:!!qf.querySelector('#qf-t-mota .qf-f.qf-w2'),retoma:['retoma_modelo','retoma_mat','retoma_ano','retoma_kms','retoma_cor','retoma_data_matricula','retoma_valor','retoma_valor_comercio'].filter(f).length,retomaSel:f('retoma'),
     erro:tx(q('.qf-erro')),guardar:tx(q('.qf [data-action="save-record"]')),mais:tx(q('.qf [data-action="qf-completo"]')),sh:document.documentElement.scrollHeight,ih:innerHeight,sw:document.documentElement.scrollWidth,iw:innerWidth,
     campos:[...qf.querySelectorAll('[data-field]')].map(e=>e.dataset.field)};})()`);
 let N=await nq();dep('novo',N&&{tops:N.tops.map(t=>[t.t,t.box.w]),cols:N.cols,campos:N.campos,qf:N.qf});
 const TIT=['Em que fase está? *','Cliente','Mota','Negócio','Retoma','Observações'];
 T('Novo negócio: um cartão por assunto, como no editar (Fase, Cliente, Mota, Negócio, Retoma, Observações), com ícone',N&&JSON.stringify(N.tops.map(t=>t.t))===JSON.stringify(TIT)&&N.tops.every(t=>t.ico)&&JSON.stringify(N.tops.map(t=>t.id))===JSON.stringify(['qf-t-fase','qf-t-cliente','qf-t-mota','qf-t-negocio','qf-t-retoma','qf-t-obs']));
 const fase=N&&N.tops[0],cli=N&&N.tops[1],mot=N&&N.tops[2],neg=N&&N.tops[3],ret=N&&N.tops[4],obs=N&&N.tops[5];
 T('Novo negócio: «Fase» ocupa a largura das duas colunas e por baixo há duas colunas lado a lado (Cliente e Mota à esquerda, Negócio, Retoma e Observações à direita)',N&&Math.abs(fase.box.w-(N.cols[1].r-N.cols[0].x))<=2&&N.cols.length===2&&N.cols[1].x>N.cols[0].x+300&&Math.abs(N.cols[0].y-N.cols[1].y)<=2&&cli.box.x<neg.box.x&&mot.box.y>cli.box.y&&obs.box.y>ret.box.y&&ret.box.y>neg.box.y&&cli.box.y>fase.box.b-1);
 T('Novo negócio: a página ocupa a largura toda do ecrã (sem coluna fixa de 1000 px nem margens vazias) e não estica',N&&Math.abs(N.qf.w-N.disp)<=2&&N.sh<=N.ih+1&&N.sw<=N.iw);
 T('Novo negócio: já não é o desenho antigo (sem as classes do editar) e os botões são os de sempre: «Guardar negócio» e «Mais detalhes»',N&&!N.ne&&N.guardar==='Guardar negócio'&&/^Mais detalhes/.test(N.mais)&&N.acoes.includes('save-record')&&N.acoes.includes('qf-completo'));
 T('Novo negócio: as fases são seis botões (Quente, Morno, Frio, Adiado, Carteira, Retail) e nenhum está marcado; a dica explica as três famílias',N&&JSON.stringify(N.chipsFase.map(x=>x[0]))===JSON.stringify(['Quente','Morno','Frio','Adiado','Carteira','Retail'])&&N.chipsFase.every(x=>!x[1])&&/Quente \/ Morno \/ Frio = funil/.test(N.hint));
 T('Novo negócio: os campos de sempre estão todos lá (cliente, contacto, NIF, e-mail, modelo, versão, origem, PVP, financiamento, sinal, retoma, observações)',N&&['id_cliente','contacto','nif','email','model','version','origin','pvp','fin','sinal','sinal_forma','retoma','obs'].every(k=>N.campos.includes(k)));
 T('Novo negócio: os botões de fase e de tipo usam a ação «qf-set» e nenhum campo de fase aparece antes de escolher',N&&N.acoes.filter(a=>a==='qf-set').length===9&&!N.acoes.includes('ne-set')&&N.faseCampos.length===0&&N.retoma===0&&N.retomaSel);
 const clicar=sel=>ir(p,`()=>{document.querySelector('${sel}')?.click();}`);
 await clicar('.qf-chip[data-k="status"][data-v="Quente"]');N=await nq();
 T('Novo negócio: «Quente» marca o botão, explica a fase e pede «Contactar no dia» dentro do cartão Fase',N&&N.chipsFase.find(x=>x[0]==='Quente')[1]&&/^Quente:/.test(N.hint)&&N.faseCampos.includes('alert_date')&&N.labelsFase.includes('Contactar no dia')&&!N.faseCampos.includes('mes1'));
 await clicar('.qf-chip[data-k="status"][data-v="Adiado"]');N=await nq();
 T('Novo negócio: «Adiado» pede «Voltar a contactar em *» no cartão Fase',N&&N.faseCampos.includes('recontactar_em')&&N.labelsFase.some(x=>/^Voltar a contactar em/.test(x))&&/^Adiado:/.test(N.hint));
 await clicar('.qf-chip[data-k="status"][data-v="Carteira"]');N=await nq();
 T('Novo negócio: «Carteira» pede «Mês de entrega» e, como chefe, não mostra a nota do mês a validar',N&&N.faseCampos.includes('mes1')&&N.labelsFase.includes('Mês de entrega')&&!N.nota&&!N.faseCampos.includes('alert_date')&&/^Vendida, ainda por entregar/.test(N.hint));
 await clicar('.qf-chip[data-k="status"][data-v="Retail"]');N=await nq();
 T('Novo negócio: «Retail» pede também «Data do 298»',N&&N.faseCampos.includes('mes1')&&N.faseCampos.includes('col_298')&&N.labelsFase.includes('Data do 298')&&/^Já entregue/.test(N.hint));
 await clicar('.qf-chip[data-k="type"][data-v="MD"]');N=await nq();
 T('Novo negócio: o tipo «Demo» abre «Mota do stock» no cartão Mota',N&&N.stockPick&&N.tops[2].box.h>0);
 await clicar('.qf-chip[data-k="type"][data-v="MN"]');N=await nq();
 T('Novo negócio: o tipo «Nova» volta a esconder «Mota do stock»',N&&!N.stockPick);
 await p.selectOption('.qf [data-field="retoma"]','Sim');await p.waitForTimeout(350);N=await nq();
 T('Novo negócio: «Retoma: Sim» mostra os oito campos da retoma no cartão Retoma',N&&N.retoma===8&&N.tops[4].box.h>200);
 dep('retoma-sim',N&&{retoma:N.retoma,campos:N.campos,h:N.tops[4].box.h});T('Novo negócio: a escolha das fases e da retoma não estica a página',N&&N.sh<=N.ih+1&&N.sw<=N.iw);
 await clicar('.qf [data-action="save-record"]');N=await nq();
 T('Novo negócio: guardar sem o nome do cliente mostra o erro no topo, com o texto de sempre, e fica no mesmo ecrã',N&&N.erro==='Escreve o nome do cliente.'&&N.tops.length===6);
 await clicar('.qf [data-action="qf-completo"]');
 const comp=await p.evaluate(()=>({completo:S.formCompleto,qf:!!document.querySelector('#app .qf-eo'),ne:!!document.querySelector('#app .ne')}));
 T('Novo negócio: «Mais detalhes» passa para o editar completo, que continua com o seu desenho',comp.completo&&!comp.qf&&comp.ne);
 await ctx.close();

 // ============ CHEFE, telemóvel ============
 ({p,ctx}=await preparar(390,844,'c1',recsC));
 await ir(p,sec('pendentes'));M=await medirTr(p);let PM=await pag(p);
 T('Telemóvel · A tratar hoje: não sai pelo lado, não estica e todos os cartões cabem no ecrã',M.pg&&PM.sw<=PM.iw&&PM.sh<=PM.ih+1&&M.cards.every(c=>c.box.x>=0&&c.box.r<=PM.iw)&&M.cards.every(c=>c.transbordo===0));
 T('Telemóvel · A tratar hoje: os mesmos cartões, pela mesma ordem, com as etiquetas',JSON.stringify(M.cards.slice(0,11).map(c=>c.t))===JSON.stringify(ORDEM_RICA)&&M.cards.slice(0,11).filter(c=>c.tag!=null).every(c=>c.tag===c.n));
 const tm=await p.evaluate(()=>{const r=document.querySelector('.fa-box > .mr-row');const bt=[...r.querySelectorAll('.mr-acts button')].map(b=>{const x=b.getBoundingClientRect();return {w:Math.round(x.width),h:Math.round(x.height),r:Math.round(x.right)};});
   const desc=document.querySelector('.fa-box .tr-desc').getBoundingClientRect();return {bt,descW:Math.round(desc.width),iw:innerWidth};});
 T('Telemóvel · A tratar hoje: os botões das linhas cabem no ecrã e a explicação ocupa a largura do cartão',tm.bt.length===3&&tm.bt.every(x=>x.r<=tm.iw&&x.h>=28)&&tm.descW>250);
 await ir(p,`()=>{S.faRecusar=null;S.faRecsAberto=false;S.homeTratar=false;S.screen="dashboard";S.gppSec="pendentes";render();}`);
 await ir(p,`()=>{document.querySelector('.fa-box [data-action="fa-recusar"]')?.click();}`);
 T('Telemóvel · Fichas: o painel «Não aprovar» cabe no cartão',await p.evaluate(`(()=>{${bx}const c=document.querySelector('.fa-box'),pn=c&&c.querySelector('.fa-rec');return !!pn&&bx(pn).r<=bx(c).r+1&&bx(pn).x>=bx(c).x-1&&document.documentElement.scrollWidth<=innerWidth;})()`));
 await ir(p,sec('entregas'));PM=await pag(p);
 const e2=await p.evaluate(`(()=>{${bx}const pg=document.querySelector('#app .eo-page.en-pg');return pg?{box:bx(pg),tiles:[...pg.querySelectorAll('.lc-cards .mg-card')].map(bx),cards:[...pg.querySelectorAll('.en-card')].map(bx),grupo:bx(pg.querySelector('section.eo-top')),nota:!!pg.querySelector('details.eo-nota')}:null;})()`);
 dep('e2',{e2,PM});T('Telemóvel · Entregas: os três mosaicos, o grupo e os negócios cabem no ecrã, um por baixo do outro, sem estirar a página',e2&&PM.sw<=PM.iw&&PM.sh<=PM.ih+1&&e2.tiles.length===3&&e2.tiles.every(t=>t.r<=PM.iw)&&e2.cards.length===4&&e2.cards.every((c,i)=>c.r<=PM.iw&&c.x>=0&&(i===0||c.y>=e2.cards[i-1].b-1))&&e2.nota);
 await ir(p,novo({status:'Carteira',type:'MD',origin:'Lead',retoma:'Sim'}));
 N=await nq();dep('novo-mov',N&&{tops:N.tops.map(t=>[t.t,t.box.x,t.box.y,t.box.w]),cols:N.cols,qf:N.qf,retoma:N.retoma,campos:N.campos,fase:N.faseCampos,stock:N.stockPick});
 T('Telemóvel · Novo negócio: os cartões ficam uns por baixo dos outros, na ordem, todos com a largura do ecrã e sem esticar',N&&N.tops.length===6&&N.tops.every((t,i)=>t.box.x>=0&&t.box.r<=N.iw&&(i===0||t.box.y>=N.tops[i-1].box.b-1))&&N.sw<=N.iw&&N.cols.every(c=>c.w>=N.tops[0].box.w-2));
 T('Telemóvel · Novo negócio: Carteira + Demo + Lead + Retoma mostram mês de entrega, mota do stock, nº de lead e os oito campos da retoma',N&&N.faseCampos.includes('mes1')&&N.stockPick&&N.campos.includes('lead_webapp')&&N.retoma===8);
 await ctx.close();

 // ============ VENDEDOR, computador: Hoje ============
 ({p,ctx}=await preparar(1440,900,'v1',recsV));
 await ir(p,hoje);
 const ho=()=>p.evaluate(`(()=>{${bx}const q=s=>document.querySelector(s);const pg=q('#app .eo-page.vh-pg');if(!pg)return null;const vh=pg.querySelector(':scope > .vh');
   const kids=vh?[...vh.children]:[];const cards=kids.filter(e=>e.matches('section.eo-top')).map(e=>({t:tx(e.querySelector('.eo-top-t')),tag:e.querySelector('.eo-top-d .eo-tag')?parseInt(tx(e.querySelector('.eo-top-d .eo-tag')),10):null,
     n:e.querySelectorAll('.vh-row').length,crow:e.querySelectorAll('.vh-crow').length,en:e.querySelectorAll('.en-card').length,ico:!!e.querySelector('.eo-top-h svg'),box:bx(e),cls:e.className,urg:!!e.querySelector('.eo-tag-urg')}));
   const kp=[...(vh?vh.querySelectorAll(':scope > .vh-kpis .vh-kpi'):[])].map(e=>({a:e.dataset.action,s:e.dataset.status||'',k:tx(e.querySelector('.vh-k')),v:tx(e.querySelector('.vh-v')),box:bx(e)}));
   return {pg:bx(pg),disp:Math.round(pg.parentElement.clientWidth-parseFloat(getComputedStyle(pg.parentElement).paddingLeft)-parseFloat(getComputedStyle(pg.parentElement).paddingRight)),bar:!!pg.querySelector(':scope > .eo-bar.eo-linha #f-search'),hello:tx(q('.vh h2.vh-hello')),data:tx(q('.vh .vh-data')),resumo:tx(q('.vh .vh-resumo')),kp,cards,
     ordem:kids.map(e=>e.className.toString().split(' ')[0]),sh:document.documentElement.scrollHeight,ih:innerHeight,sw:document.documentElement.scrollWidth,iw:innerWidth,
     contactos:[...pg.querySelectorAll('.vh-crow')].map(r=>({tel:!!r.querySelector('a.vh-tel[href^="tel:"]'),wa:!!r.querySelector('.wa-vh,a[href*="wa.me"]'),acoes:[...r.querySelectorAll('.vh-acts button')].map(b=>tx(b))})),
     tituloH:tx(q('#app .hdr-title'))};})()`);
 let H=await ho();dep('hoje',H&&{cards:H.cards.map(c=>[c.t,c.tag,c.n,c.crow,c.en]),kp:H.kp.map(k=>[k.k,k.v]),hello:H.hello,resumo:H.resumo});
 T('Hoje: a barra de pesquisa fica num cartão no topo da página e por baixo vem a página «Hoje»',H&&H.bar&&H.ordem.length>5);
 T('Hoje: o cabeçalho diz «Olá, Vera», a data de hoje e o resumo (2 clientes para contactar)',H&&H.hello==='Olá, Vera'&&/terça-feira, 22 de dezembro/.test(H.data)&&/^Hoje: 2 clientes para contactar/.test(H.resumo));
 T('Hoje: quatro mosaicos clicáveis (Retail este mês, Carteira, Funil, Comissão do mês), com os números de sempre',H&&JSON.stringify(H.kp.map(k=>[k.k,k.a]))===JSON.stringify([['Retail este mês','sidebar-filter'],['Carteira','sidebar-filter'],['Funil','sidebar-filter'],['Comissão do mês','go-vcom']])&&H.kp[0].v==='1'&&H.kp[1].v==='2'&&H.kp[2].v==='3');
 T('Hoje: Registar contacto, A tratar, Dados em falta, Entregas e Para contactar hoje, em cartões e por esta ordem',H&&JSON.stringify(H.cards.map(c=>c.t))===JSON.stringify(['Registar contacto','A tratar','Dados em falta','Entregas','Para contactar hoje']));
 const cH=n=>H.cards.find(c=>c.t===n);
 T('Hoje: cada cartão tem ícone e a etiqueta com a contagem certa (A tratar = linhas, Dados em falta = linhas, Entregas = negócios, Para contactar hoje = clientes)',H&&H.cards.every(c=>c.ico)&&cH('A tratar').tag===cH('A tratar').n&&cH('A tratar').n>0&&cH('Dados em falta').tag===cH('Dados em falta').n&&cH('Entregas').tag===cH('Entregas').en&&cH('Entregas').en>0&&cH('Para contactar hoje').tag===2&&cH('Para contactar hoje').crow===2&&cH('Para contactar hoje').urg);
 T('Hoje: a página ocupa a largura toda do ecrã (sem coluna fixa de 1000 px) e não estica, e os cartões têm todos a mesma largura, dentro dela',H&&Math.abs(H.pg.w-H.disp)<=2&&H.cards.every(c=>Math.abs(c.box.w-H.cards[0].box.w)<=1&&c.box.x>=H.pg.x&&c.box.r<=H.pg.r)&&H.cards[0].box.w>=H.pg.w-60&&H.sh<=H.ih+1&&H.sw<=H.iw);
 dep('contactos',H&&H.contactos);T('Hoje: cada cliente a contactar tem telefone, WhatsApp e as três ações de sempre (Contactei, Adiar, Perdido)',H&&H.contactos.length===2&&H.contactos.every(c=>c.tel&&c.wa&&JSON.stringify(c.acoes)===JSON.stringify(['Contactei','Adiar','Perdido'])));
 await ir(p,`()=>{document.querySelector('.vh-crow [data-action="vh-acao"][data-t="adiar"]')?.click();}`);
 T('Hoje: «Adiar» abre o painel por baixo da linha, dentro do cartão',await p.evaluate(`(()=>{${bx}const c=[...document.querySelectorAll('.vh > section.eo-top')].find(e=>/Para contactar hoje/.test(e.textContent)),pn=c&&c.querySelector('.vh-painel');return !!pn&&bx(pn).b<=bx(c).b+1&&bx(pn).r<=bx(c).r+1&&pn.getBoundingClientRect().y>=c.querySelector('.vh-crow').getBoundingClientRect().y;})()`));
 await ir(p,hoje);
 await ir(p,`()=>{document.querySelector('.vh-kpi[data-status="Funil"]')?.click();}`);
 T('Hoje: clicar no mosaico do Funil abre o funil',await p.evaluate(()=>S.statusFilter==='Funil'));
 await ir(p,hoje);
 // registar contacto
 T('Hoje: o cartão «Registar contacto» traz os três campos, as três fases (Morno marcada) e «Registar»',await p.evaluate(()=>{const c=document.querySelector('.vh-novo-c');return !!c&&['nome','tel','modelo'].every(k=>c.querySelector('[data-vhnovo="'+k+'"]'))&&[...c.querySelectorAll('.vh-n-chip')].map(e=>e.textContent.trim()).join()==='Quente,Morno,Frio'&&c.querySelector('.vh-n-chip.on').textContent.trim()==='Morno'&&!!c.querySelector('[data-action="vh-novo-registar"]');}));
 await ir(p,`()=>{document.querySelector('[data-action="vh-novo-registar"]')?.click();}`);
 T('Hoje: registar sem nome mostra o erro de sempre dentro do cartão e põe o cursor no nome',await p.evaluate(()=>{const c=document.querySelector('.vh-novo-c'),e=c&&c.querySelector('.vh-n-err');return !!e&&e.textContent==='Escreve o nome do cliente para registar.'&&document.activeElement&&document.activeElement.id==='vh-novo-nome';}));
 await ir(p,hoje);
 // pesquisa
 await p.click('#f-search');await p.keyboard.type('Cliente 4',{delay:380});await p.waitForTimeout(600);
 const bu=await p.evaluate(()=>({cartoes:document.querySelectorAll('#app .eo-page.vh-pg > .eo-cartoes > *').length,vh:!!document.querySelector('#app .eo-page.vh-pg > .vh'),foco:document.activeElement&&document.activeElement.id,valor:(document.getElementById('f-search')||{}).value,sub:(document.querySelector('.hdr-sub')||{}).textContent}));
 T('Hoje: escrever na pesquisa, tecla a tecla, troca a página pelos negócios encontrados, em cartões, e o campo mantém o foco e o texto todo',bu.cartoes===1&&!bu.vh&&bu.foco==='f-search'&&bu.valor==='Cliente 4'&&/1 encontrados/.test(bu.sub||''));
 await p.fill('#f-search','zzzzz');await p.waitForTimeout(600);
 const bn=await p.evaluate(()=>({lista:!!document.querySelector('#app .eo-page.vh-pg > section.eo-top.eo-lista'),cart:!!document.querySelector('#app .eo-page.vh-pg > .eo-cartoes'),foco:document.activeElement&&document.activeElement.id,txt:(document.querySelector('#app .eo-page.vh-pg > section.eo-top.eo-lista')||{}).innerText||''}));
 T('Hoje: pesquisa sem resultados mostra o cartão da lista vazia e o campo continua com o foco',bn.lista&&!bn.cart&&bn.foco==='f-search'&&/Nada|nenhum|encontr/i.test(bn.txt));
 await p.fill('#f-search','');await p.waitForTimeout(600);
 T('Hoje: apagar a pesquisa volta à página «Hoje»',await p.evaluate(()=>!!document.querySelector('#app .eo-page.vh-pg > .vh')&&!document.querySelector('#app .eo-page.vh-pg > .eo-cartoes')));
 // comentários do chefe: cartão no sítio certo
 await ir(p,`()=>{S.comsRec=[{id:901,negocio_id:1,autor_nome:'Chefe Teste',autor_role:'admin',texto:'Liga ao cliente hoje',criado_em:new Date().toISOString()}];S.screen="list";S.statusFilter="_hoje";render();}`);
 H=await ho();
 T('Hoje: os comentários novos do chefe aparecem num cartão entre o registo e «A tratar», com a etiqueta e «Marcar como vistos»',H&&JSON.stringify(H.cards.map(c=>c.t))===JSON.stringify(['Registar contacto','Comentários novos nos teus negócios','A tratar','Dados em falta','Entregas','Para contactar hoje'])&&H.cards[1].tag===1&&H.cards[1].n===1&&await p.evaluate(()=>!!document.querySelector('.vh-coms .eo-top-d [data-action="coms-vistos"]')));
 await ctx.close();

 // ============ VENDEDOR, computador: Novo negócio ============
 ({p,ctx}=await preparar(1440,900,'v1',recsV));
 await ir(p,novo({status:'Carteira'}));N=await nq();
 T('Vendedor · Novo negócio: o mesmo desenho (cartões, duas colunas) e a nota «O chefe valida o mês de entrega antes de entrar na previsão» por baixo do mês de entrega',N&&JSON.stringify(N.tops.map(t=>t.t))===JSON.stringify(TIT)&&N.cols.length===2&&N.cols[1].x>N.cols[0].x+300&&N.nota&&N.faseCampos.includes('mes1'));
 await clicar('.qf-chip[data-k="status"][data-v="Quente"]');N=await nq();
 T('Vendedor · Novo negócio: «Quente» pede «Contactar no dia» e a nota do mês de entrega desaparece',N&&N.faseCampos.includes('alert_date')&&!N.nota);
 await ctx.close();

 // ============ VENDEDOR, telemóvel: Hoje e Novo negócio ============
 ({p,ctx}=await preparar(390,844,'v1',recsV));
 await ir(p,hoje);H=await ho();const PH=await pag(p);
 dep('hoje-mov',H&&{cards:H.cards.map(c=>c.t),kp:H.kp.map(k=>[k.box.x,k.box.y,k.box.w])});
 T('Telemóvel · Hoje: o registo começa fechado num botão tracejado «Registar contacto» e os cartões seguem na ordem',H&&JSON.stringify(H.cards.map(c=>c.t))===JSON.stringify(['A tratar','Dados em falta','Entregas','Para contactar hoje'])&&await p.evaluate(()=>!!document.querySelector('.vh > .vh-novo-abrir')&&!document.querySelector('.vh-novo-c')));
 T('Telemóvel · Hoje: os quatro mosaicos ficam dois a dois, os cartões cabem no ecrã e a página não estica',H&&H.kp.length===4&&Math.abs(H.kp[0].box.y-H.kp[1].box.y)<=2&&H.kp[2].box.y>H.kp[0].box.y+30&&H.cards.every(c=>c.box.x>=0&&c.box.r<=PH.iw)&&PH.sw<=PH.iw&&PH.sh<=PH.ih+1);
 await ir(p,`()=>{document.querySelector('.vh-novo-abrir')?.click();}`);
 T('Telemóvel · Hoje: o botão abre o cartão «Registar contacto» no mesmo sítio',await p.evaluate(()=>!!document.querySelector('.vh-novo-c')&&!document.querySelector('.vh-novo-abrir')));
 await ir(p,hoje);
 const lin=await p.evaluate(`(()=>{${bx}const r=document.querySelector('.vh-crow');const b=[...r.children].map(e=>e.className.toString().split(' ')[0]+':'+Math.round(e.getBoundingClientRect().right));return {r:bx(r),sw:r.scrollWidth,cw:r.clientWidth,b,iw:innerWidth};})()`);
 T('Telemóvel · Hoje: a linha de um cliente a contactar não transborda do cartão',lin.sw<=lin.cw+1&&lin.r.r<=lin.iw);
 await ir(p,novo({status:'Adiado',origin:'Lead',retoma:'Sim'}));N=await nq();
 T('Telemóvel · Novo negócio (vendedor): os cartões ficam uns por baixo dos outros e «Adiado» pede a data',N&&N.tops.length===6&&N.tops.every((t,i)=>t.box.r<=N.iw&&(i===0||t.box.y>=N.tops[i-1].box.b-1))&&N.faseCampos.includes('recontactar_em')&&N.sw<=N.iw&&N.retoma===8);
 await ctx.close();

 // ============ SEM NADA PARA TRATAR (chefe) ============
 ({p,ctx}=await preparar(1440,900,'c1',[R(1,'v1','Retail',{col_298:mes+'-03',biz:'B1',pvp:20000})]));
 await ir(p,sec('pendentes'));M=await medirTr(p);
 const vazio=await p.evaluate(()=>({txt:(document.querySelector('#app .tr-pg')||{}).innerText||'',cards:[...document.querySelectorAll('#app .tr-pg > section.eo-top .eo-top-t')].map(e=>e.textContent.trim())}));
 dep('vazio',{cards:vazio.cards,nada:/Nada pendente\. ✓/.test(vazio.txt),aqui:/Nada aqui\. ✓/.test(vazio.txt),zero:/Pendentes · 0 a precisar de atenção/i.test(vazio.txt),tudo:/Tudo em dia — nenhum pendente\. ✓/.test(vazio.txt),fim:vazio.txt.slice(-420)});
 T('A tratar hoje sem pendentes: «Nada pendente. ✓», o cartão «Retail sem data 298» vazio («Nada aqui. ✓») e o título «Pendentes · 0»',M.pg&&/Nada pendente\. ✓/.test(vazio.txt)&&/Nada aqui\. ✓/.test(vazio.txt)&&/Pendentes · 0 a precisar de atenção/i.test(vazio.txt)&&/Tudo em dia — nenhum pendente\. ✓/.test(vazio.txt)&&vazio.cards.includes('A tratar hoje')&&vazio.cards.includes('Retail sem data 298'));
 await ir(p,sec('entregas'));
 T('Entregas sem negócios em carteira: um só mosaico e o cartão «Sem negócios em carteira neste mês.»',await p.evaluate(()=>{const t=document.querySelectorAll('.en-pg .lc-cards .mg-card');return t.length===1&&/Sem negócios em carteira neste mês\./.test(document.querySelector('.en-pg').innerText);}));
 await ctx.close();
 }catch(e){erros.push('exceção: '+e.message+' '+(e.stack||'').split('\n')[1]);}

 const f=Object.entries(ok).filter(([,v])=>!v).map(([k])=>k);
 if(process.env.DEPURAR||f.length)Object.entries(ok).forEach(([k,v])=>console.log((v?' ✓ ':' ✗ ')+k));
 if(erros.length)console.log('ERROS:',erros.slice(0,6).join(' | '));
 if(alertas.length)console.log('JANELAS DO BROWSER:',alertas.join(' | '));
 console.log(f.length||erros.length||alertas.length?`FALHOU (${f.length} de ${Object.keys(ok).length}${erros.length?', '+erros.length+' erros JS':''}${alertas.length?', '+alertas.length+' janelas':''})`:`Portas de entrada por tópicos corretas (${Object.keys(ok).length})`);
 await b.close();process.exit(f.length||erros.length||alertas.length?1:0);})();
