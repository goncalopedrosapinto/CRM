// Vendas e listas no desenho por tópicos (21/12/2026): Home, Funil, Retail, Carteira, Fechados, Perdidos, Comerciante,
// Trimestre e Saúde da equipa (chefe), Funil, Carteira e Vendidos e perdidos (vendedor), Secretaria e Previsão.
// Cada ecrã é uma página `.eo-page` com cabeçalho, filtros num cartão e blocos em cartões; as tabelas continuam as mesmas
// (cliques, campos e botões), as notas explicativas ficam recolhidas, no telemóvel as tabelas viram cartões dentro do cartão,
// e nenhuma página estica. Dados fictícios.
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],alertas=[];
 const hoje=new Date();const ym=hoje.getFullYear()+'/'+String(hoje.getMonth()+1).padStart(2,'0');const mes=ym.replace('/','-');
 const mAlvo=hoje.getMonth()<11?hoje.getMonth()+1:hoje.getMonth()-1;const ymProx=hoje.getFullYear()+'/'+String(mAlvo+1).padStart(2,'0');const antISO=ymProx.replace('/','-')+'-15';
 const d=n=>{const x=new Date(hoje);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
 const R=(id,v,status,extra)=>Object.assign({id,vendedor_id:v,status,id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',type:'MN',neg:mes+'-02',mes1:ym,pvp:24500,contacto:'912 000 00'+id,updated_at:new Date().toISOString(),status_updated_at:d(id)},extra||{});
 const recs=[R(1,'v1','Quente'),R(2,'v2','Quente'),R(3,'v1','Morno',{alert_date:d(2)}),R(4,'v2','Frio'),
   R(5,'v1','Carteira',{enc:'9100001'}),R(6,'v1','Carteira',{enc:'9100002'}),R(7,'v2','Carteira',{enc:'9100003'}),R(8,'v2','Carteira',{enc:'9100004'}),R(9,'v1','Carteira',{enc:'9100005',type:'MU',model:'R 1250 GS'}),R(10,'v1','Carteira',{enc:'9100006',mes1:ymProx}),
   R(11,'v1','Retail',{col_298:mes+'-03',mat:'AA-11-BB'}),R(12,'v2','Retail',{col_298:mes+'-03',mat:'CC-22-DD'}),R(13,'v1','Retail',{col_298:mes+'-03'}),R(14,'v2','Retail',{col_298:mes+'-03'}),R(15,'v1','Retail',{col_298:mes+'-03',type:'MU'}),R(16,'v1','Retail',{col_298:antISO,neg:antISO}),
   R(17,'v1','Retail',{venda_direta:true,origin:'Comerciante',type:'MU',id_cliente:'Comércio Beta',model:'MT 09 SP',mat:'CH71PQ',pvp:'6000.00',valor_entrada:'6500',col_298:mes+'-03'}),
   R(18,'v1','Perdido',{motivo_perda:'Preço',neg:d(5)}),R(19,'v2','Perdido',{motivo_perda:'Sem resposta',neg:d(8)})];
 const preparar=async(vw,vh,uid)=>{const ctx=await b.newContext({viewport:{width:vw,height:vh}});const p=await ctx.newPage();
   p.on('pageerror',e=>erros.push(e.message));p.on('dialog',x=>{alertas.push(x.message());x.dismiss();});
   await p.route('**/*',r=>{if(r.request().url().startsWith('file:'))return r.continue();return r.fulfill({status:200,contentType:'application/json',body:'[]'});});
   await p.goto('file://'+FILE);await p.waitForTimeout(500);
   await p.evaluate(([recs,uid])=>{S.token='t';const P={c1:{id:'c1',nome:'Chefe',role:'admin'},v1:{id:'v1',nome:'Vera Vendas',role:'vendedor'},s1:{id:'s1',nome:'Sofia',role:'secretario'}};
     S.me=Object.assign({linha:'motorrad',areas:[]},P[uid]);S.team=[P.c1,P.v1,{id:'v2',nome:'Victor Valente',role:'vendedor'}];
     S.records=recs;S.stockLoaded=true;S.stock=[];S.loading=false;},[recs,uid]);
   return {p,ctx};};
 const preencher=async(p,sel,v)=>{try{await p.fill(sel,v,{timeout:3000});}catch(e){erros.push('campo em falta: '+sel);}};
 const ir=async(p,js)=>{await p.evaluate(`(${js})()`);await p.waitForTimeout(350);};
 const sec=s=>`()=>{S.screen="dashboard";S.gppSec="${s}";S.perTipo="mes";S.dashMes="${ym}";S.eoNotas={};render();}`;
 // medidas de uma página: estica? tem barra lateral? onde estão os blocos?
 const medir=p=>p.evaluate(()=>{const d=document.documentElement;const q=s=>document.querySelector(s);
   const bx=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};};
   return {sh:d.scrollHeight,ih:innerHeight,sw:d.scrollWidth,iw:innerWidth,page:!!q('#app .eo-page'),cheia:(()=>{const g=q('#app .eo-page');if(!g)return false;const a=g.parentElement,c=getComputedStyle(a);return Math.abs(g.getBoundingClientRect().width-(a.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)))<=2;})(),
     cards:[...document.querySelectorAll('#app .eo-page > .eo-top')].map(e=>({t:(e.querySelector('.eo-top-t')||{}).textContent,...bx(e)})),
     bar:bx(q('#app .eo-page > .eo-bar')),head:(q('#app .eo-page .eo-h')||{}).textContent||'',texto:(q('#app .content')||{}).innerText||''};});
 const tx=(p,s)=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\s+/g,' ').trim()),s);
 const ok={};const T=(k,v)=>{ok[k]=!!v;};const dep=(k,o)=>{if(process.env.DEPURAR)console.log('  ·',k,JSON.stringify(o));};

 try{
 // ============ CHEFE, computador ============
 let {p,ctx}=await preparar(1440,900,'c1');
 // Home
 await ir(p,sec('home'));let M=await medir(p);
 const home=await p.evaluate(()=>{const q=s=>document.querySelector(s);const bx=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width};};
   return {tab:bx(q('.eo-home > .eo-resumo')),col:bx(q('.eo-home > .eo-col')),barMeses:!!q('.eo-bar .per-m'),strip:!!q('.eo-page > .home-tratar,.eo-page > details,.eo-page > .home-faixa,.eo-page > [data-action="home-tratar"]'),
     linhas:[...document.querySelectorAll('.eo-resumo tbody tr')].map(r=>[...r.querySelectorAll('td.gpp-num')].map(td=>parseInt(td.childNodes[0].textContent,10)))};});
 T('Home: página de tópicos à largura toda do ecrã, o mês escolhe-se no cartão de filtros e a tabela «Retail e carteira» fica ao lado do objetivo',M.page&&M.cheia&&home.barMeses&&home.tab&&home.col&&home.col.x>home.tab.x+home.tab.w-2&&Math.abs(home.col.y-home.tab.y)<4);
 dep('home',home);T('Home: a tabela do mês conta Retail 4 novas e 2 usadas, Carteira 4 novas e 1 usada, e o total',JSON.stringify(home.linhas)==='[[4,2,6],[4,1,5],[8,3,11]]');
 T('Home: não estica a página',M.sh<=M.ih+1&&M.sw<=M.iw);
 await ir(p,`()=>{document.querySelector('.eo-bar .per-m[data-m="${ymProx}"]')&&document.querySelector('.eo-bar .per-m[data-m="${ymProx}"]')?.click();}`);
 const homeProx=await p.evaluate(()=>[...document.querySelectorAll('.eo-resumo tbody tr')].map(r=>[...r.querySelectorAll('td.gpp-num')].map(td=>parseInt(td.childNodes[0].textContent,10))));dep('home-prox',[await p.evaluate(()=>S.dashMes),homeProx]);T('Home: o mês do cartão de filtros muda a tabela',await p.evaluate(m=>S.dashMes===m,ymProx)&&JSON.stringify(homeProx)==='[[1,0,1],[1,0,1],[2,0,2]]');
 // Funil
 await ir(p,sec('funil'));M=await medir(p);
 const fun=await p.evaluate(()=>({cols:[...document.querySelectorAll('.fq-col')].length,duo:[...document.querySelectorAll('.eo-duo > .eo-top')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,t:e.querySelector('.eo-top-t').textContent};}),chips:[...document.querySelectorAll('.eo-bar .fq-chip')].length,sub:(document.querySelector('.eo-sub')||{}).textContent}));
 T('Funil: cabeçalho e filtro de vendedor num cartão; o quadro de colunas fica como estava',M.page&&fun.cols>=4&&fun.chips===3&&/Funil/i.test(M.head));
 T('Funil: «Análise» em dois cartões lado a lado',fun.duo.length===2&&Math.abs(fun.duo[0].y-fun.duo[1].y)<4&&fun.duo[1].x>fun.duo[0].x+200&&/Análise/i.test(fun.sub||''));
 const antes=await p.evaluate(()=>document.querySelectorAll('.fq-col .fq-card, .fq-col [data-action="open-record-from-dash"]').length);
 await ir(p,`()=>{document.querySelector('.eo-bar .fq-chip[data-v="v1"]')?.click();}`);
 const depois=await p.evaluate(()=>document.querySelectorAll('.fq-col .fq-card, .fq-col [data-action="open-record-from-dash"]').length);
 T('Funil: escolher um vendedor filtra o quadro e marca o botão',await p.evaluate(()=>S.funVend==='v1'&&document.querySelector('.eo-bar .fq-chip.on')?.dataset.v==='v1')&&depois<antes&&depois>0);
 T('Funil: não estica a página',(await medir(p)).sh<=M.ih+1);
 // Retail (por mês e de sempre)
 await ir(p,sec('retail'));M=await medir(p);
 const ret=await p.evaluate(()=>({tabs:[...document.querySelectorAll('.eo-bar .retail-tab')].map(e=>e.textContent.trim()),bloco:[...document.querySelectorAll('.eo-page > .eo-tabela .eo-top-t')].map(e=>e.textContent.trim()),acoes:!!document.querySelector('.eo-head-a [data-action="am-add"]'),tr:document.querySelectorAll('.eo-tabela tbody tr').length}));
 T('Retail: separadores Por mês e De sempre no cartão de filtros; Novas e Usadas em cartões de tabela',ret.tabs.length===2&&/Novas/.test(ret.bloco[0])&&/Usadas/.test(ret.bloco[1])&&ret.tr===6);
 T('Retail: o botão de remarketing está no cabeçalho e abre o formulário por cima das tabelas',ret.acoes&&await (async()=>{await ir(p,`()=>{document.querySelector('.eo-head-a [data-action="am-add"]')?.click();}`);return p.evaluate(()=>!!document.querySelector('.eo-page > .vd-form')&&!document.querySelector('.eo-head-a [data-action="am-add"]')&&document.querySelector('.eo-page > .vd-form').getBoundingClientRect().y<(document.querySelector('.eo-tabela')?.getBoundingClientRect().y??1e9));})());
 await ir(p,`()=>{S.amAdding=false;document.querySelector('[data-action="retail-modo"][data-m="sempre"]')?.click();}`);
 const sempre=await p.evaluate(()=>({q:!!document.querySelector('.eo-bar #retail-mat-search'),sels:document.querySelectorAll('.eo-bar select.retail-fsel').length,n:document.querySelectorAll('.eo-tabela tbody tr').length,tools:!!document.querySelector('.eo-tabela .eo-top-b > .tbl-tools')}));
 dep('sempre',sempre);T('Retail de sempre: pesquisa e filtros no cartão de filtros, tabela única e a barra de pesquisa da tabela dentro do cartão',sempre.q&&sempre.sels===2&&sempre.n===7&&sempre.tools);
 await preencher(p,'#retail-mat-search','Cliente 11');await p.waitForTimeout(500);
 T('Retail de sempre: escrever na pesquisa filtra as linhas e o campo mantém o foco',await p.evaluate(()=>document.querySelectorAll('.eo-tabela tbody tr').length===1&&document.activeElement.id==='retail-mat-search'));
 await ir(p,`()=>{S.retailMat='';S.retailModo='mes';render();}`);
 // Carteira
 await ir(p,sec('carteira'));M=await medir(p);
 const car=await p.evaluate(()=>({graf:!!document.querySelector('.eo-page > .eo-top svg'),titulos:[...document.querySelectorAll('.eo-page > .eo-top .eo-top-t')].map(e=>e.textContent.trim()),ordem:[...document.querySelectorAll('.eo-page > *')].map(e=>e.className.split(' ')[0]),linhas:document.querySelectorAll('.eo-tabela tbody tr').length,nome:(document.querySelector('.eo-tabela tbody td')||{}).textContent}));
 T('Carteira: filtros, as tabelas Novas e Usadas e só depois o gráfico de entregas',car.graf&&/^Novas/.test(car.titulos[0])&&/^Usadas/.test(car.titulos[1])&&/^Previsão/.test(car.titulos[2])&&car.titulos.length===3&&car.ordem.indexOf('eo-bar')<car.ordem.indexOf('eo-top')&&car.linhas===5);
 await ir(p,`()=>{document.querySelector('.eo-tabela tbody td[data-action="open-record-from-dash"]')?.click();}`);
 T('Carteira: clicar numa linha abre o negócio ao lado e a lista continua lá',await p.evaluate(()=>{const t=document.querySelector('.pn .pn-tit'),l=document.querySelector('.eo-tabela tbody tr.pn-on td');return S.screen==='dashboard'&&!!t&&t.getClientRects().length>0&&!!l&&l.textContent.startsWith(t.textContent)&&document.querySelectorAll('.eo-tabela tbody tr').length===5;}));
 await ir(p,sec('carteira'));
 // Fechados
 await ir(p,sec('fechados'));M=await medir(p);
 const fec=await p.evaluate(()=>({tiles:[...document.querySelectorAll('.eo-page > .lc-cards .mg-card')].map(c=>c.textContent.replace(/\s+/g,' ').trim()),blocos:[...document.querySelectorAll('.eo-page > .eo-top .eo-top-t')].map(e=>e.textContent.trim()),nota:(()=>{const n=document.querySelector('details.eo-nota[data-nota="fechados"]');return n&&{aberta:n.open};})()}));
 dep('fec',fec);T('Fechados: mosaicos Fechados, Retail e Carteira com os números do mês',fec.tiles.length===3&&/Fechados\s*12/.test(fec.tiles[0])&&/Retail\s*6/.test(fec.tiles[1])&&/Carteira\s*6/.test(fec.tiles[2]));
 T('Fechados: tabela por vendedor, lista do mês e nota explicativa recolhida',fec.blocos.length===2&&fec.nota&&fec.nota.aberta===false);
 await ir(p,`()=>{document.querySelector('details.eo-nota[data-nota="fechados"] > summary')?.click();}`);
 await ir(p,`()=>{render();}`);
 T('Fechados: a nota abre ao clicar e continua aberta depois de o ecrã se redesenhar',await p.evaluate(()=>!!document.querySelector('details.eo-nota[data-nota="fechados"]')?.open));
 // Perdidos
 await ir(p,sec('perdidos'));
 const per=await p.evaluate(()=>({duo:[...document.querySelectorAll('.eo-duo > .eo-top')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,t:e.querySelector('.eo-top-t').textContent.trim()};}),linhas:document.querySelectorAll('.eo-tabela tbody tr').length,texto:(document.querySelector('.eo-duo')||{}).innerText||''}));
 T('Perdidos: motivos e vendedores lado a lado e a lista completa em cartão',per.duo.length===2&&Math.abs(per.duo[0].y-per.duo[1].y)<4&&/Preço/.test(per.texto)&&/Sem resposta/.test(per.texto)&&per.linhas===2);
 // Comerciante, Trimestre, Saúde
 await ir(p,sec('comercio'));
 const com=await p.evaluate(()=>({tiles:[...document.querySelectorAll('.eo-page > .lc-cards .mg-k')].map(e=>e.textContent.trim()),botao:!!document.querySelector('.eo-head-a [data-action="vd-add"]'),tabela:!!document.querySelector('.eo-tabela table.com-tbl')}));
 T('Comerciante: mosaicos de valor e margem, o botão no cabeçalho e a tabela de margem em cartão',com.tiles[0]==='Valor das vendas'&&com.tiles.includes('Margem')&&com.botao&&com.tabela);
 await ir(p,sec('trimestre'));
 const tri=await p.evaluate(()=>({acoes:[...document.querySelectorAll('.eo-head-a [data-action]')].map(e=>e.dataset.action),tab:!!document.querySelector('.eo-page .tri-card table'),nota:!!document.querySelector('details.eo-nota[data-nota="trimestre"]')}));
 T('Trimestre: os dois botões (email e PDF) ficam no cabeçalho, a tabela do trimestre e a nota recolhida',tri.acoes.length===2&&tri.acoes.every(a=>/^tri-/.test(a))&&tri.tab&&tri.nota);
 await ir(p,sec('saude'));
 const sau=await p.evaluate(()=>({tiles:document.querySelectorAll('.eo-page > .lc-cards .mg-card').length,linhas:document.querySelectorAll('.eo-tabela tbody tr').length,nota:!!document.querySelector('details.eo-nota[data-nota="saude"]')}));
 T('Saúde da equipa: três mosaicos, a tabela por vendedor e a nota recolhida',sau.tiles===3&&sau.linhas===2&&sau.nota);
 // nenhuma página do chefe estica
 const esticadas=[];
 for(const s of ['home','funil','retail','carteira','fechados','perdidos','comercio','trimestre','saude']){await ir(p,sec(s));const m=await medir(p);if(m.sh>m.ih+1||m.sw>m.iw||!m.page)esticadas.push(s);}
 T('Nenhum ecrã do chefe estica a página nem sai pelo lado, e todos são páginas de tópicos',!esticadas.length);
 await ctx.close();

 // ============ CHEFE, telemóvel ============
 ({p,ctx}=await preparar(390,844,'c1'));
 await ir(p,sec('carteira'));
 const mov=await p.evaluate(()=>({host:document.querySelectorAll('.eo-tabela.t-cards-wrap').length,tabelasEmCartoes:[...document.querySelectorAll('.eo-tabela table')].every(t=>getComputedStyle(t.querySelector('thead')).display==='none'||t.classList.contains('t-cards')||getComputedStyle(t.querySelector('tbody tr')).display==='block'),sw:document.documentElement.scrollWidth,iw:innerWidth,sh:document.documentElement.scrollHeight,ih:innerHeight}));
 T('Telemóvel: as tabelas da Carteira viram cartões dentro do cartão (sem moldura a mais) e não há deslize para o lado',mov.host===2&&mov.tabelasEmCartoes&&mov.sw<=mov.iw&&mov.sh<=mov.ih+1);
 const movHome=[];for(const s of ['home','funil','retail','fechados','perdidos','comercio','trimestre','saude']){await ir(p,sec(s));const m=await medir(p);if(m.sw>m.iw||m.sh>m.ih+1)movHome.push(s);}
 T('Telemóvel: nenhum ecrã do chefe sai pelo lado nem estica a página',!movHome.length);
 await ir(p,sec('home'));
 const hm=await p.evaluate(()=>{const t=document.querySelector('.eo-home > .eo-resumo')?.getBoundingClientRect(),c=document.querySelector('.eo-home > .eo-col')?.getBoundingClientRect();return !!t&&!!c&&c.y>=t.y+t.height-2&&Math.abs(c.x-t.x)<4;});
 T('Telemóvel: na Home o objetivo passa para baixo da tabela',hm);
 await ctx.close();

 // ============ VENDEDOR, computador ============
 ({p,ctx}=await preparar(1440,900,'v1'));
 const vl=js=>ir(p,js);
 await vl(`()=>{S.screen="list";S.statusFilter="Funil";S.search="";S.renderLimit=50;render();}`);
 const v1=await p.evaluate(()=>{const cs=[...document.querySelectorAll('.eo-cartoes .vcard')];const xs=new Set(cs.map(e=>Math.round(e.getBoundingClientRect().x)));return {page:!!document.querySelector('.eo-page > .eo-bar #f-search'),chips:[...document.querySelectorAll('.eo-bar .vchip')].map(e=>e.textContent.trim()),n:cs.length,colunas:xs.size,sh:document.documentElement.scrollHeight,ih:innerHeight};});
 dep('v1',v1);T('Vendedor › Funil: pesquisa e filtros no cartão de filtros, negócios em cartões lado a lado como antes (3 colunas)',v1.page&&v1.chips.length===5&&v1.n===4&&v1.colunas===3);
 await preencher(p,'#f-search','Cliente 3');await p.waitForTimeout(700);
 T('Vendedor › Funil: pesquisar filtra a lista e o campo mantém o foco',await p.evaluate(()=>document.querySelectorAll('.eo-cartoes .vcard').length===1&&document.activeElement.id==='f-search'));
 await vl(`()=>{S.search="";render();document.querySelector('.eo-bar .vchip[data-status="Quente"]')?.click();}`);
 dep('quente',await p.evaluate(()=>({sf:S.statusFilter,n:document.querySelectorAll('.eo-cartoes .vcard').length,chips:[...document.querySelectorAll('.eo-bar .vchip')].map(e=>e.dataset.status)})));T('Vendedor › Funil: o botão Quente mostra só os Quente',await p.evaluate(()=>S.statusFilter==='Quente'&&document.querySelectorAll('.eo-cartoes .vcard').length===2));
 await vl(`()=>{S.statusFilter="Funil";render();document.querySelector('.eo-cartoes .vcard')?.click();}`);
 T('Vendedor › Funil: clicar num cartão abre o negócio',await p.evaluate(()=>S.screen==='detail'));
 await vl(`()=>{S.screen="list";S.statusFilter="Carteira";S.vMesSel={};render();}`);
 const vc=await p.evaluate(()=>({meses:[...document.querySelectorAll('.eo-bar .vmes')].map(e=>e.textContent.trim()),grupos:document.querySelectorAll('.eo-cartoes .month-group').length,partilhar:!!document.querySelector('.eo-page > .lm-w [data-action="share-carteira"]')}));
 T('Vendedor › Carteira: meses no cartão de filtros e o botão de partilhar por baixo da lista',vc.meses.length>=3&&vc.partilhar);
 await vl(`()=>{document.querySelector('.eo-bar .vmes[data-m="all"]')?.click();}`);
 const vcAll=await p.evaluate(()=>({grupos:[...document.querySelectorAll('.eo-cartoes .month-group-label')].map(e=>e.textContent.trim()),sel:S.vMesSel.Carteira}));
 T('Vendedor › Carteira: «Todos» junta os negócios por mês',vcAll.sel==='all'&&vcAll.grupos.length===2);
 await vl(`()=>{S.statusFilter="Funil";S.renderLimit=1;render();}`);
 T('Vendedor › Funil: «Carregar mais» aparece por baixo dos cartões e mostra os restantes',await (async()=>{const antes=await p.evaluate(()=>document.querySelectorAll('.eo-cartoes .vcard').length);await vl(`()=>{document.querySelector('.eo-cartoes [data-action="load-more"]')?.click();}`);return antes===1&&await p.evaluate(()=>document.querySelectorAll('.eo-cartoes .vcard').length===4);})());
 await vl(`()=>{S.statusFilter="Adiado";S.renderLimit=50;render();}`);
 T('Vendedor › lista vazia: o aviso fica dentro de um cartão',await p.evaluate(()=>!!document.querySelector('.eo-page > .eo-top .bm-vazio')&&!document.querySelector('.eo-cartoes')));
 await vl(`()=>{S.statusFilter="Retail:novas";render();}`);
 await vl(`()=>{S.statusFilter="Perdido";render();}`);
 const vp=await p.evaluate(()=>({tabs:!!document.querySelector('.vtabs, .v-tabs, [data-action="sidebar-filter"][data-status="Retail"]'),cartoes:document.querySelectorAll('.eo-cartoes .vcard').length}));
 dep('vp',vp);T('Vendedor › Vendidos e perdidos: separadores Retail e Perdidos por cima e os perdidos em cartões',vp.tabs&&vp.cartoes===2);
 const vesticada=[];
 for(const s of ['Funil','Carteira','Retail','Perdido','Adiado']){await vl(`()=>{S.statusFilter="${s}";S.renderLimit=50;render();}`);const m=await medir(p);if(m.sh>m.ih+1||m.sw>m.iw)vesticada.push(s);}
 T('Vendedor: nenhuma lista estica a página nem sai pelo lado',!vesticada.length);
 await vl(`()=>{S.statusFilter="_hoje";S.alertFilter=null;S.search="";render();}`);
 T('Vendedor › Hoje: também no desenho por tópicos (a pesquisa na barra de cima; o resto está no teste «portas»)',await p.evaluate(()=>!!document.querySelector('.eo-page > .eo-bar #f-search')&&!!document.querySelector('.eo-page > .vh')));
 await ctx.close();

 // ============ VENDEDOR, telemóvel ============
 ({p,ctx}=await preparar(390,844,'v1'));
 await vl(`()=>{S.screen="list";S.statusFilter="Carteira";S.vMesSel={Carteira:"all"};render();}`);
 const vm=await p.evaluate(()=>{const cs=[...document.querySelectorAll('.eo-cartoes .vcard')].map(e=>e.getBoundingClientRect());return {n:cs.length,umaColuna:new Set(cs.map(r=>Math.round(r.x))).size===1,cabem:cs.every(r=>r.right<=innerWidth+1&&r.left>=-1),sw:document.documentElement.scrollWidth,iw:innerWidth};});
 T('Telemóvel › vendedor: os cartões numa só coluna, dentro do ecrã',vm.n>=3&&vm.umaColuna&&vm.cabem&&vm.sw<=vm.iw);
 await ctx.close();

 // ============ SECRETARIA E PREVISÃO ============
 ({p,ctx}=await preparar(1440,900,'s1'));
 await vl(`()=>{S.secTab="carteira";S.secQ="";S.eoNotas={};setState({screen:"secretaria"});}`);
 const s1=await p.evaluate(()=>({page:!!document.querySelector('.sec-wrap.eo-page'),kpis:document.querySelectorAll('.sec-kpi').length,barra:!!document.querySelector('.eo-bar .sec-tabs2 .sec-tab2')&&!!document.querySelector('.eo-bar .sec-q'),blocos:[...document.querySelectorAll('.eo-page > .eo-tabela .eo-top-t, .eo-page > .eo-top .eo-top-t')].map(e=>e.textContent.trim()),nota:!!document.querySelector('details.eo-nota[data-nota="secretaria"]')}));
 T('Secretaria: cabeçalho, três mosaicos, separadores e pesquisa num cartão de filtros, grupos em cartões e a nota recolhida',s1.page&&s1.kpis===3&&s1.barra&&s1.blocos.length>=2&&s1.nota);
 await vl(`()=>{document.querySelector('.sec-tab2[data-t="entregas"]')?.click();}`);
 T('Secretaria: os separadores trocam o conteúdo (Entregas mostra a lista de entregas)',await p.evaluate(()=>S.secTab==='entregas'&&!!document.querySelector('.eo-lista .sec-ve .ve-card, .sec-gvazio, .gpp-empty')));
 await preencher(p,'.sec-q','zzzz');await p.waitForTimeout(500);
 T('Secretaria: a pesquisa sem resultado diz «Nada encontrado» e a página não estica',await p.evaluate(()=>/Nada encontrado/.test((document.querySelector('.content')||{}).innerText||'')&&document.documentElement.scrollHeight<=innerHeight+1));
 await vl(`()=>{S.secQ="";setState({screen:"previsao"});}`);
 const pv=await p.evaluate(()=>{const q=s=>document.querySelector(s);const bx=e=>e?e.getBoundingClientRect():null;const t=bx(q('.eo-home > .eo-top')),c=bx(q('.eo-home > .eo-col'));return {page:!!q('.sec-wrap.eo-page'),barra:!!q('.eo-bar .per-m'),lado:!!t&&!!c&&c.x>t.x+t.width-2,sh:document.documentElement.scrollHeight,ih:innerHeight};});
 T('Previsão: meses no cartão de filtros, tabela e objetivo lado a lado, sem esticar a página',pv.page&&pv.barra&&pv.lado&&pv.sh<=pv.ih+1);
 await ctx.close();

 }catch(e){erros.push('o teste caiu: '+String(e.message).split('\n')[0]);}
 T('sem erros JS nem avisos do browser',!erros.length&&!alertas.length);
 if(erros.length)console.log('ERROS JS:',erros.slice(0,5));if(alertas.length)console.log('AVISOS:',alertas.slice(0,5));
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 console.log(f?`FALHOU (${f})`:'Vendas e listas por tópicos corretas');await b.close();process.exit(f?1:0);})();
