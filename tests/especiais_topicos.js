// Ecrãs especiais no desenho por tópicos (23/12/2026), Onda 4: o Evento do chefe e do vendedor, os Eventos da pessoa de fora, o PAC do trimestre, as Leads,
// o Exportar e as vendas do Assessor. Cada um usa o desenho das listas e das EOTs: cabeçalho com título e botões, os números em mosaicos, cada bloco num cartão
// com ícone e etiqueta e a explicação numa nota «Como funciona» que fica fechada. O Evento fica em duas colunas (as inscrições à esquerda; ranking, gestão, motas e
// acesso externo à direita) e passa a uma só em ecrãs estreitos; o Exportar tem os dois primeiros cartões lado a lado e o da cópia de segurança por baixo.
// Só mudou a apresentação: os botões, os campos, os textos e as contas são os de sempre (os testes eventosext, pac, movimento e equip seguram o resto).
// Servidor HTTP em porta livre e rede simulada (como o teste largura); dia fixo (22/12/2026); dados fictícios. `DEPURAR=1` imprime as medidas e todas as verificações.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const HOJE=new Date('2026-12-22T12:00:00');
const d=n=>{const x=new Date(HOJE);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
// ---- dados fictícios -------------------------------------------------------------------------------------------------------------------------
const P={c1:{id:'c1',nome:'Chefe Teste',role:'admin',linha:'motorrad',areas:[]},v1:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad',areas:[]},v2:{id:'v2',nome:'Victor Valente',role:'vendedor',linha:'motorrad',areas:[]},
  a1:{id:'a1',nome:'Artur Assessor',role:'assessor',linha:'motorrad',areas:[]},e1:{id:'e1',nome:'Clube Externo',role:'eventos',linha:'auto',areas:[]},p1:{id:'p1',nome:'Conta Nova',role:'pendente',linha:'motorrad',areas:[]}};
const R=(id,v,status,extra)=>Object.assign({id,vendedor_id:v,status,id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',type:'MN',neg:d(id*3),mes1:'2026/12',pvp:24500,contacto:'912 000 00'+(id%10),updated_at:new Date(2026,11,20).toISOString()},extra||{});
const recs=[R(1,'v1','Quente'),R(2,'v1','Morno',{alert_date:d(2)}),R(3,'v1','Retail',{col_298:d(5)}),R(6,'v2','Quente'),
  // leads da campanha P6 08/26: 6 recebidas (2 em curso, 2 convertidas, 1 perdida e 1 sem estado nem vendedor) e da P5 05/26: 2
  R(20,'v1','Quente',{campanha:'P6 08/26',model:'R 1150 R (2001)',alert_date:d(-3),obs:'Passou na oficina'}),R(21,'v2','Morno',{campanha:'P6 08/26',alert_date:d(4),model:'F 800 GS'}),
  R(22,null,'',{campanha:'P6 08/26',model:'K 1200 S',status:''}),R(23,'v1','Retail',{campanha:'P6 08/26',col_298:d(3)}),R(24,'v2','Perdido',{campanha:'P6 08/26',motivo_perda:'Preço'}),
  R(25,'v1','Carteira',{campanha:'P6 08/26'}),R(26,'v2','Frio',{campanha:'P5 05/26',model:'R 1200 R'}),R(27,'v1','Quente',{campanha:'P5 05/26'})];
const MOTAS=['R 1300 GS · CH33PA','F 900 XR · AA11BB','R 1250 RT · CC22DD'];
const evts=[{id:1,nome:'Passeio Serra da Estrela',data:'2027-01-02',local:'Aveiro',ativo:true,motas:MOTAS,lotacao:null,created_at:new Date(2026,11,1).toISOString()},
  {id:2,nome:'Experience Day',data:'2027-03-14',local:'Porto',ativo:false,motas:[],lotacao:40,created_at:new Date(2026,10,1).toISOString()}];
const nomes=['Ana Santos','Bruno Reis','Carla Dias','Diogo Lopes','Elisa Matos','Fábio Cruz','Graça Nunes','Hugo Sá','Inês Melo','João Faria','Luís Pires','Marta Vaz'];
// 12 inscrições no evento 1 (3 por pessoa que registou: v1, v2, c1, e1; as de e1 são as de Diogo, Hugo e Marta; 3 com pendura) e 1 no evento 2
const inscs=nomes.map((n,i)=>({id:i+1,evento_id:1,cliente:n,telefone:i%4?('91'+String(1000000+i*7)):null,vendedor_id:['v1','v2','c1','e1'][i%4],estado:['Confirmado','Confirmado','Lista de espera','Não veio'][i%4],funil:['Quente','Morno','Frio',null][i%4],obs:i%3?null:'Leva malas',
  acompanhantes:i%3===0?1:0,mota:i%2?MOTAS[i%3]:null,pendura:i%5===0,pendura_nome:i%5===0?'Pendura '+i:null,docs:[],docs_consentimento:false,created_at:new Date(2026,11,2+i).toISOString()}));
inscs.push({id:50,evento_id:2,cliente:'Outro Evento',telefone:'913 111 111',vendedor_id:'v1',estado:'Confirmado',funil:null,obs:null,acompanhantes:0,mota:null,pendura:false,docs:[],docs_consentimento:false,created_at:new Date(2026,11,3).toISOString()});
const rank=[{vendedor_id:'v1',nome:'Vera Vendas',total:3,acompanhantes:1},{vendedor_id:'v2',nome:'Victor Valente',total:3,acompanhantes:1},{vendedor_id:'c1',nome:'Chefe Teste',total:3,acompanhantes:1},{vendedor_id:'e1',nome:'Clube Externo',total:3,acompanhantes:0}];
const pac=[{valor:{nome:'PAC Q4 2026',inicio:'2026-10-01',fim:'2026-12-31',flex:['C','F','M'],flex_desde:'2026-11-01',sem:['F 450 GS'],notas:'Só com acordo assinado.\nEntrega até 31/12.',modelos:[{m:'R 1300 GS',v:1260,nota:''},{m:'F 900 GS',v:1080,nota:'por confirmar (visto em 2 fichas)'},{m:'C 400 GT',v:650,nota:'BMSI 3/30'}]},atualizado_em:new Date(2026,11,10).toISOString()}];
const equip=[{id:1,data:'2026-12-03',wip:'W1001',fatura:'F-4001',artigo:'7622001',descricao:'Capacete System 7 Carbon',qtd:1,custo:400,venda:699,campanha:'',vendedor_id:'a1',estado_stock:null},
  {id:2,data:'2026-12-10',wip:'W1002',fatura:'F-4002',artigo:'7622002',descricao:'Casaco Rallye',qtd:2,custo:180,venda:329,campanha:'artmes',vendedor_id:'a1',estado_stock:null},
  {id:3,data:'2026-12-15',wip:'',fatura:'F-4003',artigo:'7622003',descricao:'Luvas Pro',qtd:1,custo:90,venda:89,campanha:'dress',vendedor_id:'a1',estado_stock:null},
  {id:4,data:'2026-12-18',wip:'W1005',fatura:'F-4004',artigo:'7622004',descricao:'Botas Tourer',qtd:1,custo:210,venda:349,campanha:'aparte',vendedor_id:'a1',estado_stock:null}];
// ---- harness -----------------------------------------------------------------------------------------------------------------------------------
// funções que correm dentro da página (texto, caixas, colunas de uma grelha, ...)
const H=`const bx=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(r.right),b:Math.round(r.bottom)};};
const tx=e=>e?e.textContent.replace(/[\\s\\u00a0\\u202f]+/g,' ').trim():'';const at=(e,a)=>e?e.getAttribute(a):null;const ib=e=>{const r=bx(e),c=getComputedStyle(e),l=parseFloat(c.paddingLeft)||0,d=parseFloat(c.paddingRight)||0;return {x:r.x+l,r:r.r-d,w:r.w-l-d};};
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const cols=e=>e?getComputedStyle(e).gridTemplateColumns.split(' ').filter(v=>parseFloat(v)>0).length:0;
const ov=()=>{const c=$('#app .content')||document.documentElement;return Math.max(document.documentElement.scrollWidth-innerWidth,c.scrollWidth-c.clientWidth);};
const cartao=(t,r)=>$$('section.eo-top',r||document).find(s=>tx($('.eo-top-t',s))===t);
const tiles=r=>$$(':scope > .lc-cards .mg-card',r).map(c=>[tx($('.mg-k',c)),tx($('.mg-v',c))]);
const linhas=e=>{if(!e)return 0;const g=document.createRange();g.selectNodeContents(e);return new Set([...g.getClientRects()].map(x=>Math.round(x.top))).size;};
const acoes=r=>$$('[data-action]',r).map(e=>e.dataset.action);
const n=a=>$$('[data-action="'+a+'"]').length;`;
const posts=[];const erros=[],alertas=[];
(async()=>{
 const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const PORTA=srv.address().port;
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const contexto=async(uid,vp)=>{
  const ctx=await b.newContext({viewport:vp,bypassCSP:true});await ctx.clock.setFixedTime(HOJE);
  await ctx.addInitScript(([t,uid])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));}catch(e){}},[jwt(uid),uid]);
  await ctx.route('**/*',async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
   const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
   if(u.includes('/auth/v1/token'))return json({access_token:jwt(uid),refresh_token:'x'});
   const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];const id=(u.match(/[?&]id=eq\.([^&]+)/)||[])[1];
   if(t==='inscricoes_ranking')return json(rank);
   if(m!=='GET'){posts.push(m+' '+t);return json([]);}
   if(t==='profiles')return json(id?[P[id]].filter(Boolean):Object.values(P));
   if(t==='baviera_control'||t==='negocios_secretaria')return json(uid==='v1'?recs.filter(x=>x.vendedor_id==='v1'):recs);
   if(t==='eventos')return json(uid==='e1'?evts.filter(e=>e.id===1):evts);
   if(t==='inscricoes')return json(uid==='c1'?inscs:(uid==='e1'?inscs.filter(x=>x.evento_id===1):inscs.filter(x=>x.vendedor_id===uid)));
   if(t==='inscricoes_publico')return json(inscs);
   if(t==='evento_acessos')return json([{evento_id:1,user_id:'e1',criado_em:new Date().toISOString()}]);
   if(t==='configuracoes')return json(u.includes('pac_trimestre')?pac:[]);
   if(t==='equipamento')return json(uid==='a1'||uid==='c1'?equip:[]);
   return json([]);});
  const p=await ctx.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>erros.push(e.message));p.on('dialog',x=>{alertas.push(x.message());x.dismiss();});
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1800);
  await p.evaluate(()=>{window.__R0=()=>{S.eventoAdding=false;S.inscAdding=false;S.inscFicha=null;S.inscBusca='';S.leadAdding=false;S.eqColarAberto=null;S.asTab='vendas';S.exportMsg='';S.prog=null;S.leadErr='';S.leadOk='';S.campSel=null;S.eoNotas={};S.eventoErr='';S.inscVendFiltro='';};});
  return {ctx,p};};
 const med=(p,js)=>p.evaluate(`(()=>{${H}${js}})()`);
 // vai a um ecrã: repõe o estado, corre a função (texto) e espera pelos carregamentos
 const ir=async(p,fn,ms)=>{await p.evaluate(()=>window.__R0());await p.evaluate(`(${fn})()`);await p.waitForTimeout(ms||800);await p.evaluate(()=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});});};
 const ok={};const T=(k,v)=>{ok[k]=!!v;};const dep=(k,o)=>{if(process.env.DEPURAR)console.log('  ·',k,JSON.stringify(o));};
 const EV_C='async()=>{S.eventoSel=1;S.screen="dashboard";S.gppSec="evento";S.eventoErr="";render();await loadRanking(1);await loadEvtAcessos();render();}';
 const EV_V='async()=>{S.eventoSel=1;S.inscAdding=false;S.inscFicha=null;await Promise.all([loadInscricoesAll(),loadRanking(1)]);setState({screen:"evento"});}';
 const EV_X='()=>{S.inscFicha=null;setState({screen:"eventosext"});}';
 const PAC_C='()=>{fmSairDoNegocio();S.pacEd=null;S._pacCarr=false;S.screen="dashboard";S.gppSec="pac";render();}';
 const LEADS_C='()=>{S.leadAdding=false;S.screen="dashboard";S.gppSec="leads";render();}';
 const EXP_C='()=>{S.screen="dashboard";S.gppSec="exportar";render();}';
 const ASS_A='()=>{S.eqColarAberto=null;setState({screen:"assessor"});}';
 try{
 // =============================================================== chefe, 1536 × 864 ===============================================================
 let {ctx,p}=await contexto('c1',{width:1536,height:864});
 await ir(p,EV_C,1200);
 const E=await med(p,`const pg=$('#app .content .eo-page.ev-pg'),hd=$('.eo-head',pg),duo=$('.ev-duo',pg),cs=$$(':scope > .eo-col',duo);
  const ins=cartao('Todas as inscrições',pg),rk=cartao('Ranking por vendedor',pg),ge=cartao('Gestão do evento',pg),mo=cartao('Motas / vagas',pg),ac=cartao('Acesso externo (perfil Eventos)',pg);
  const sel=$('.eo-head-a select[data-action="evento-sel"]',hd);
  return {pg:!!pg,h:tx($('h2.eo-h',hd)),sub:tx($('.eo-h-s',hd)),cab:acoes($('.eo-head-a',hd)),selAria:at(sel,'aria-label'),selOps:sel?[...sel.options].map(tx):[],
   tiles:tiles(pg),cor:$$(':scope > .lc-cards .mg-v',pg).map(e=>at(e,'style')||''),lot:tx($('.eo-bar.ev-lot .ev-lot-txt',pg)),lotFill:at($('.eo-bar.ev-lot .ev-lot-fill',pg),'class'),lotW:($('.eo-bar.ev-lot .ev-lot-fill',pg)||{style:{}}).style.width,
   duoCols:cols(duo),nCol:cs.length,esq:cs[0]?$$('.eo-top-t',cs[0]).map(tx):[],dir:cs[1]?$$('.eo-top-t',cs[1]).map(tx):[],cE:bx(cs[0]),cD:bx(cs[1]),duo:bx(duo),pgB:bx(pg),
   itens:$$('.ev-list .ev-item',ins).length,tagIns:tx($('.eo-top-d .eo-tag',ins)),quem:$$('.ev-item select.evx-quem[aria-label^="Registado por ("]',ins).length,pills:$$('.ev-item .ev-estado-pill',ins).length,fichas:$$('.ev-item button[data-action="insc-ficha"][aria-label^="Abrir a ficha de "]',ins).length,
   filtros:{busca:!!$('#insc-busca',ins),vend:at($('select[data-action="insc-vend-filtro"]',ins),'aria-label'),xlsx:!!$('button[data-action="insc-xlsx"]',ins)},
   rank:$$('.ev-rank-row',rk).length,eu:tx($('.ev-rank-row.me',rk)),gestao:acoes(ge),motas:$$('.ev-mota-chip',mo).length,tagMotas:tx($('.eo-top-d .eo-tag',mo)),motaAdd:acoes(mo),
   acesso:{chk:$$('input[data-evt-acesso]:checked',ac).length,perfil:$$('[data-action="evt-perfil"]',ac).map(e=>tx(e)),classe:ac?ac.classList.contains('evx-acc'):false},
   unicos:['evento-add-open','insc-ficha-nova','insc-xlsx','evento-toggle','evento-del','evento-mota-add','insc-vend-filtro'].map(a=>n(a)),lotacaoEd:n('evento-lotacao'),ov:ov()};`);
 dep('c1-evento',E);
 T('Evento do chefe: o título da página é o nome do evento, com a data e o local por baixo, e o seletor de evento (com nome próprio para os leitores de ecrã), «Novo evento» e «Inscrever cliente» estão no cabeçalho, sem repetições',
   E.pg&&E.h==='Passeio Serra da Estrela'&&E.sub==='02/01/2027 · Aveiro'&&E.cab.join()==='evento-sel,evento-add-open,insc-ficha-nova'&&E.selAria==='Evento'&&E.selOps.length===2&&/Passeio Serra da Estrela ✓ ativo/.test(E.selOps[0])&&E.unicos.slice(0,2).every(x=>x===1));
 T('Evento do chefe: os mosaicos mostram os inscritos (12, a cor de destaque) e as pessoas com acompanhantes (15), e a barra da lotação diz «12 inscrições · 3/3 motas em uso» e 100 % cheia',
   JSON.stringify(E.tiles)===JSON.stringify([['Inscritos','12'],['Pessoas','15']])&&/orange/.test(E.cor[0])&&!E.cor[1]&&E.lot==='12 inscrições · 3/3 motas em uso100%'&&/full/.test(E.lotFill||'')&&E.lotW==='100%');
 T('Evento do chefe: duas colunas lado a lado (inscrições à esquerda, mais larga; ranking, gestão, motas e acesso externo à direita) cada bloco num cartão com o seu título',
   E.duoCols===2&&E.nCol===2&&E.esq.join('|')==='Todas as inscrições'&&E.dir.join('|')==='Ranking por vendedor|Gestão do evento|Motas / vagas|Acesso externo (perfil Eventos)'&&E.cD.x>=E.cE.x+E.cE.w&&E.cE.w>E.cD.w&&E.cD.r<=E.pgB.r+1);
 T('Evento do chefe: as 12 inscrições têm cada uma «Registado por», o estado e o botão «Ficha» (com o nome do cliente); o cartão tem a pesquisa, o filtro por vendedor (com nome) e o Excel, e a etiqueta diz 12',
   E.itens===12&&E.tagIns==='12'&&E.quem===12&&E.pills===12&&E.fichas===12&&E.filtros.busca&&E.filtros.vend==='Filtrar por vendedor'&&E.filtros.xlsx);
 T('Evento do chefe: ranking com 4 linhas e o chefe assinalado «(tu)»; gestão com ativar/desativar e apagar (sem lotação, porque há motas); 3 motas com a etiqueta 3 e o campo para juntar; acesso externo com o cartão de sempre (um perfil marcado e uma conta à espera)',
   E.rank===4&&/Chefe \(tu\)/.test(E.eu)&&E.gestao.join()==='evento-toggle,evento-del'&&E.lotacaoEd===0&&E.motas===3&&E.tagMotas==='3'&&E.motaAdd.includes('evento-mota-add')&&E.acesso.classe&&E.acesso.chk===1&&E.acesso.perfil.join('|')==='Tirar o perfil|Dar o perfil Eventos');
 T('Evento do chefe: as ações são as de sempre e cada uma só aparece uma vez (Novo evento, Inscrever, Excel, ativar, apagar, juntar mota, filtro)',E.unicos.every(x=>x===1)&&E.ov<=0);
 // novo evento: abre um cartão com o formulário, valida sem enviar nada e fecha
 posts.length=0;
 await p.click('#app .eo-head-a [data-action="evento-add-open"]');await p.waitForTimeout(400);
 const N1=await med(p,`const f=$('#app .ev-form-card'),hd=$('#app .eo-head');return {tit:f?tx($('.eo-top-t',f)):'',campos:f?$$('input',f).map(e=>e.id):[],btns:f?acoes(f):[],abaixo:f&&hd?bx(f).y>=bx(hd).b:false,cab:n('evento-add-open'),larg:f?bx(f).w:0,pg:ib($('#app .eo-page')).w};`);
 await p.click('#app .ev-form-card [data-action="evento-save-new"]');await p.waitForTimeout(400);
 const N2=await med(p,`const f=$('#app .ev-form-card');return {aberto:!!f,erro:f?tx($('.error',f)):''};`);
 await p.click('#app .ev-form-card [data-action="evento-add-cancel"]');await p.waitForTimeout(350);
 const N3=await med(p,`return {aberto:!!$('#app .ev-form-card')};`);
 dep('novo-evento',{N1,N2,N3});
 T('Novo evento: abre um cartão «Novo evento» por baixo do cabeçalho, à largura da página, com nome, data, local e lotação e os botões Cancelar e Criar evento; sem nome mostra o erro nele e não envia nada; Cancelar fecha',
   N1.tit==='Novo evento'&&N1.campos.join()==='ev-nome,ev-data,ev-local,ev-lotacao'&&N1.btns.join()==='evento-add-cancel,evento-save-new'&&N1.abaixo&&Math.abs(N1.larg-N1.pg)<=2&&N2.aberto&&N2.erro==='Indica o nome do evento.'&&posts.length===0&&!N3.aberto);
 // filtro por vendedor e pesquisa
 await p.selectOption('#app [data-action="insc-vend-filtro"]','v1');await p.waitForTimeout(400);
 const F1=await med(p,`return {n:$$('.ev-insc .ev-list .ev-item').length,tag:tx($('.ev-insc .eo-tag')),v:$('[data-action="insc-vend-filtro"]').value};`);
 await p.selectOption('#app [data-action="insc-vend-filtro"]','');await p.waitForTimeout(300);
 await p.fill('#insc-busca','ana');await p.waitForTimeout(400);
 const F2=await med(p,`return {n:$$('.ev-insc .ev-list .ev-item').length,nome:tx($('.ev-insc .ev-item-nome')),tag:tx($('.ev-insc .eo-tag'))};`);
 await p.fill('#insc-busca','');await p.waitForTimeout(300);
 dep('filtros',{F1,F2});
 T('Evento do chefe: o filtro por vendedor deixa as 3 inscrições da Vera e a pesquisa «ana» deixa só a Ana Santos; a etiqueta do cartão continua a contar as 12 do evento',F1.n===3&&F1.v==='v1'&&F1.tag==='12'&&F2.n===1&&/^Ana Santos/.test(F2.nome)&&F2.tag==='12');
 // inscrever cliente: a ficha abre entre os mosaicos e as colunas, o botão do cabeçalho desaparece
 await p.click('#app .eo-head-a [data-action="insc-ficha-nova"]');await p.waitForTimeout(500);
 const I1=await med(p,`const f=$('#if-box'),pg=$('#app .eo-page'),lot=$('.eo-bar.ev-lot')||$$(':scope > .lc-cards',pg)[0],duo=$('.ev-duo');return {existe:!!f,cab:n('insc-ficha-nova'),entre:!!f&&bx(f).y>=bx(lot).b-1&&bx(f).b<=bx(duo).y+1,larg:f?bx(f).w:0,pg:ib(pg).w,duoCols:cols(duo)};`);
 dep('ficha',I1);
 T('Inscrever cliente: a ficha abre inteira entre os números e as colunas (à largura da página) e o botão do cabeçalho some enquanto está aberta',I1.existe&&I1.cab===0&&I1.entre&&Math.abs(I1.larg-I1.pg)<=2&&I1.duoCols===2);
 // sem eventos
 await p.evaluate(()=>{window.__EV=S.eventos;S.eventos=[];S.eventoSel=null;S.inscFicha=null;render();});await p.waitForTimeout(400);
 const V0=await med(p,`const pg=$('#app .eo-page.ev-pg');const sel=$('.eo-head-a select[data-action="evento-sel"]',pg);return {h:tx($('h2.eo-h',pg)),cab:acoes($('.eo-head-a',pg)),op:sel?[...sel.options].map(tx):[],cartao:tx(cartao('Evento',pg)),duo:!!$('.ev-duo',pg)};`);
 await p.evaluate(()=>{S.eventos=window.__EV;S.eventoSel=1;render();});await p.waitForTimeout(300);
 dep('sem-eventos',V0);
 T('Sem eventos: o título é «Evento», o cabeçalho mantém o seletor («— sem eventos —») e «Novo evento», e há um cartão a dizer «Ainda não há eventos. Cria o primeiro.»',V0.h==='Evento'&&V0.cab.join()==='evento-sel,evento-add-open'&&V0.op.join()==='— sem eventos —'&&/Ainda não há eventos\. Cria o primeiro\./.test(V0.cartao)&&!V0.duo);

 // ---- PAC do trimestre ----
 await ir(p,PAC_C,1300);
 const C1=await med(p,`const pg=$('#app .content .eo-page.pac'),top=$('.pac-top',pg),cs=$$(':scope > section.eo-top',pg),b=$(':scope > .pac-b',pg);
  const g=cs[0],t2=cs[1];return {pg:!!pg,top:!!top&&!!$('.eo-head',top),h:tx($('.eo-head h2.eo-h',top)),sub:tx($('.eo-head .eo-h-s',top)),neg:!!$('.eo-h-s b.neg',top),tit:cs.map(c=>tx($('.eo-top-t',c))),
   campos:$$('input,textarea',g).map(e=>e.id||('flex:'+e.dataset.pacFlex)),flex:$$('input[data-pac-flex]:checked',g).map(e=>e.dataset.pacFlex).join(''),nFlex:$$('input[data-pac-flex]',g).length,
   linhas:$$('tbody tr',t2).length,celulas:$$('[data-pac-row]',t2).length,tirar:$$('[data-action="pac-tirar"]',t2).length,cab2:acoes($('.eo-top-d',t2)),intro:tx($('.pac-intro',t2)),
   rodape:b?acoes(b):[],rodapeDepois:!!b&&bx(b).y>=bx(t2).b-1,larg:[bx(g).w,bx(t2).w,ib(pg).w],ov:ov(),cl:t2?t2.className:''};`);
 dep('pac',C1);
 T('PAC: o título «PAC do trimestre» e a linha «Gravado a …» ficam no cabeçalho (dentro do bloco .pac-top), sem o aviso de PAC acabado, e há dois cartões: «Trimestre e regras» e «Valor do PAC por modelo»',
   C1.pg&&C1.top&&C1.h==='PAC do trimestre'&&/^Gravado a .*As fichas sugerem o PAC pelo modelo\.$/.test(C1.sub)&&!C1.neg&&C1.tit.join('|')==='Trimestre e regras|Valor do PAC por modelo');
 T('PAC: o cartão do trimestre tem todos os campos (nome, datas, 7 gamas com C, F e M marcadas, modelos sem PAC e regras) e a tabela traz os 3 modelos, cada um com valor, nota e o botão de tirar; «Sugerir a partir das fichas» e «Juntar modelo» ficam no cabeçalho do cartão',
   C1.campos.join()==='pac-nome,pac-ini,pac-fim,flex:C,flex:F,flex:G,flex:K,flex:M,flex:R,flex:S,pac-fd,pac-sem,pac-notas'&&C1.flex==='CFM'&&C1.nFlex===7&&C1.linhas===3&&C1.celulas===9&&C1.tirar===3&&C1.cab2.join()==='pac-sugerir,pac-juntar'&&C1.intro==='em PVP, com IVA (o valor do BMSI 3/30)'&&/eo-tabela/.test(C1.cl));
 T('PAC: «Descartar alterações» e «Gravar PAC» ficam no fim da página, por baixo dos dois cartões, que ocupam a largura toda',C1.rodape.join()==='pac-descartar,pac-gravar'&&C1.rodapeDepois&&C1.larg[0]===C1.larg[2]&&C1.larg[1]===C1.larg[2]&&C1.ov<=0);
 await p.evaluate(()=>{S.pac.fim='2026-11-30';S.pacEd=null;render();});await p.waitForTimeout(350);
 const C2=await med(p,`const top=$('#app .pac-top');return {top:!!top,neg:top?tx($('.eo-h-s b.neg',top)):''};`);
 await p.evaluate(()=>{S.pac=null;S.pacEd=pacPadrao(new Date(2026,11,22));S._pacCarr=true;render();});await p.waitForTimeout(350);
 const C3=await med(p,`const top=$('#app .pac-top');return {top:!!top,sub:top?tx($('.eo-h-s',top)):'',descartar:n('pac-descartar'),gravar:n('pac-gravar'),cartoes:$$('#app .pac > section.eo-top').length};`);
 const C4=await p.evaluate(()=>{S.pacEd=null;S._pacCarr=false;render();const pg=document.querySelector('#app .eo-page.pac');return {h:pg&&pg.querySelector('h2.eo-h')?pg.querySelector('h2.eo-h').textContent:'',txt:pg?pg.textContent:''};});
 dep('pac-estados',{C2,C3,C4});
 T('PAC: com o trimestre acabado o aviso «Este PAC acabou a 30/11/2026: atualiza para o trimestre novo.» fica no cabeçalho; sem PAC gravado diz «Ainda não gravado…», perde o «Descartar alterações» e mantém «Gravar PAC»; a carregar mostra o título e «A carregar o PAC…»',
   C2.top&&C3.top&&C2.neg==='Este PAC acabou a 30/11/2026: atualiza para o trimestre novo.'&&/^Ainda não gravado: confirma e grava\. Até lá as fichas não sugerem nada\.$/.test(C3.sub)&&C3.descartar===0&&C3.gravar===1&&C3.cartoes===2&&C4.h==='PAC do trimestre'&&/A carregar o PAC…/.test(C4.txt));

 // ---- Leads ----
 posts.length=0;
 await ir(p,LEADS_C,900);
 const L1=await med(p,`const pg=$('#app .content .eo-page.ld-pg'),hd=$('.eo-head',pg),sel=$('select[data-action="camp-sel"]',hd),tb=cartao('Leads',pg),nota=$('details.eo-nota[data-nota="ld-nota"]',pg);
  const lin=$$('tbody tr',tb);return {pg:!!pg,h:tx($('h2.eo-h',hd)),cab:acoes($('.eo-head-a',hd)),selAria:at(sel,'aria-label'),camps:sel?[...sel.options].map(tx):[],tiles:tiles(pg),cor:$$(':scope > .lc-cards .mg-v',pg).map(e=>(at(e,'style')||'').replace(/^color:\\s*/,'').replace(/;$/,'')),
   aviso:tx($(':scope > .mg-aviso',pg)),tag:tx($('.eo-top-d .eo-tag',tb)),cab2:$$('thead th',tb).map(tx),linhas:lin.length,vend:$$('select[data-lead-field="vendedor_id"]',tb).length,datas:$$('input[data-lead-field="alert_date"]',tb).length,
   semVend:$$('select.lc-sel-vazio',tb).length,atras:$$('input.lc-atras',tb).length,nota:nota?{aberta:nota.open,txt:tx($('.eo-nota-b',nota)),n:nota.dataset.nota}:null,leadForm:!!$('.ld-form',pg),ov:ov(),clTab:tb?tb.className:''};`);
 dep('leads',L1);
 T('Leads: título «Leads por campanha»; no cabeçalho ficam a escolha da campanha (com nome «Campanha» e as duas campanhas), «Inserir leads e enviar ao funil» e «Copiar ponto de situação»; mosaicos 6 · 2 · 2 · 1 (em curso a âmbar, convertidas a verde, perdidas a vermelho) e o aviso das leads sem estado',
   L1.pg&&L1.h==='Leads por campanha'&&L1.cab.join()==='camp-sel,lead-add-open,camp-copiar'&&L1.selAria==='Campanha'&&L1.camps.join('|')==='P6 08/26|P5 05/26'&&JSON.stringify(L1.tiles)===JSON.stringify([['Recebidas','6'],['Em curso','2'],['Convertidas','2'],['Perdidas','1']])&&/amber/.test(L1.cor[1])&&/green/.test(L1.cor[2])&&/red/.test(L1.cor[3])&&/1 lead ainda sem estado de funil — ninguém lhes pegou\./.test(L1.aviso));
 T('Leads: a tabela fica num cartão «Leads» com a etiqueta 6, as 6 colunas de sempre, 6 linhas com vendedor e data para mudar (a sem vendedor assinalada e a data atrasada a vermelho) e a explicação numa nota «Como funciona» fechada',
   L1.tag==='6'&&L1.cab2.join('|')==='Cliente|Viatura|Vendedor|Estado|Contactar até|Notas'&&L1.linhas===6&&L1.vend===6&&L1.datas===6&&L1.semVend===1&&L1.atras===1&&!!L1.nota&&!L1.nota.aberta&&/direto para o funil do vendedor escolhido/.test(L1.nota.txt)&&/eo-tabela/.test(L1.clTab)&&!L1.leadForm&&L1.ov<=0);
 await p.selectOption('#app [data-action="camp-sel"]','P5 05/26');await p.waitForTimeout(450);
 const L2=await med(p,`const pg=$('#app .eo-page.ld-pg');return {t:tiles(pg),aviso:!!$(':scope > .mg-aviso',pg),linhas:$$('section.eo-top tbody tr',pg).length,sel:$('[data-action="camp-sel"]').value};`);
 await p.selectOption('#app [data-action="camp-sel"]','P6 08/26');await p.waitForTimeout(350);
 dep('leads-p5',L2);
 T('Leads: ao mudar para a campanha P5 05/26 os mosaicos passam a 2 · 2 · 0 · 0, a tabela a 2 linhas e o aviso desaparece',JSON.stringify(L2.t)===JSON.stringify([['Recebidas','2'],['Em curso','2'],['Convertidas','0'],['Perdidas','0']])&&L2.linhas===2&&!L2.aviso&&L2.sel==='P5 05/26');
 await p.click('#app .eo-head-a [data-action="lead-add-open"]');await p.waitForTimeout(400);
 const L3=await med(p,`const f=$('#app .ld-form'),hd=$('#app .eo-head'),t=$$('#app .eo-page > .lc-cards')[0];return {tit:f?tx($('.eo-top-t',f)):'',campos:f?$$('[data-lead-f]',f).map(e=>e.dataset.leadF):[],btns:f?acoes(f):[],cab:n('lead-add-open'),entre:!!f&&bx(f).y>=bx(hd).b&&bx(f).b<=bx(t).y+1,larg:f?bx(f).w:0,pg:ib($('#app .eo-page')).w};`);
 await p.evaluate(()=>{S.leadForm={};});
 await p.click('#app .ld-form [data-action="lead-save"]');await p.waitForTimeout(400);
 const L4=await med(p,`const f=$('#app .ld-form');return {aberto:!!f,erro:f?tx($('.error',f)):''};`);
 await p.click('#app .ld-form [data-action="lead-add-close"]');await p.waitForTimeout(350);
 const L5=await med(p,`return {form:!!$('#app .ld-form'),cab:n('lead-add-open')};`);
 dep('leads-form',{L3,L4,L5});
 T('Leads: «Inserir leads…» abre o cartão «Nova lead → funil do vendedor» entre o cabeçalho e os mosaicos, com os 8 campos e os botões «Adicionar e enviar ao funil» e «Fechar» (o botão do cabeçalho some); sem os campos obrigatórios mostra o erro e não envia nada; Fechar volta atrás',
   L3.tit==='Nova lead → funil do vendedor'&&L3.campos.join()==='campanha,vendedor_id,id_cliente,contacto,model,alert_date,status,obs'&&L3.btns.join()==='lead-save,lead-add-close'&&L3.cab===0&&L3.entre&&Math.abs(L3.larg-L3.pg)<=2&&L4.aberto&&L4.erro.length>3&&!posts.some(x=>/baviera_control/.test(x))&&!L5.form&&L5.cab===1);
 await p.evaluate(()=>{window.__REC=S.records;S.records=S.records.filter(r=>!r.campanha);render();});await p.waitForTimeout(350);
 const L6=await med(p,`const pg=$('#app .eo-page.ld-pg');return {h:tx($('h2.eo-h',pg)),cab:acoes($('.eo-head-a',pg)),cartao:tx(cartao('Leads',pg)),tiles:$$(':scope > .lc-cards',pg).length};`);
 await p.evaluate(()=>{S.records=window.__REC;render();});await p.waitForTimeout(300);
 dep('leads-vazio',L6);
 T('Leads sem nenhuma campanha: título, botão «Inserir leads…» no cabeçalho e um cartão «Leads» com «Ainda não há leads inseridas. Usa o botão acima.»',L6.h==='Leads por campanha'&&L6.cab.join()==='lead-add-open'&&/Ainda não há leads inseridas\. Usa o botão acima\./.test(L6.cartao)&&L6.tiles===0);

 // ---- Exportar ----
 await ir(p,EXP_C,700);
 const X1=await med(p,`const pg=$('#app .content .eo-page.ex-pg'),g=$('.ex-grid',pg),cs=$$('.ex-card',g);const bt=a=>tx($('[data-action="'+a+'"]',pg));
  return {pg:!!pg,h:tx($('h2.eo-h',pg)),tit:cs.map(c=>tx($('.eo-top-t',c))),cols:cols(g),c:cs.map(bx),g:bx(g),pgb:ib(pg),copia:cs[2]?cs[2].classList.contains('ex-copia'):false,
   acoes:['export-xlsx','export-csv','export-csv-safe','export-tudo'].map(a=>n(a)),xlsx:bt('export-xlsx'),csv:bt('export-csv'),safe:bt('export-csv-safe'),tudo:bt('export-tudo'),
   dentro:cs.map(c=>$$('button',c).every(x=>bx(x).r<=bx(c).r)),acima:/O CSV acima só leva os negócios/.test(tx(cs[2])),ov:ov()};`);
 dep('exportar',X1);
 T('Exportar: três cartões («Excel completo», «CSV dos negócios», «Cópia de segurança completa»); os dois primeiros lado a lado e o da cópia de segurança por baixo, a todo o comprimento, tudo à largura da página (já não é uma coluna estreita)',
   X1.pg&&X1.h==='Exportar todos os dados'&&X1.tit.join('|')==='Excel completo|CSV dos negócios|Cópia de segurança completa'&&X1.cols===2&&X1.c[0].y===X1.c[1].y&&X1.c[1].x>X1.c[0].x&&X1.c[2].y>=X1.c[0].b&&X1.c[2].w>=X1.g.w-2&&X1.copia&&X1.g.r>=X1.pgb.r-1&&X1.ov<=0&&X1.acima);
 T('Exportar: os quatro botões de sempre, cada um uma vez, com os textos de sempre (Excel completo, CSV completo com o número de registos, CSV sem dados pessoais e Descarregar tudo) e todos dentro do seu cartão',
   X1.acoes.every(x=>x===1)&&/Excel completo \(todas as folhas\)/.test(X1.xlsx)&&X1.csv==='⬇ CSV completo (12 registos)'&&X1.safe==='⬇ CSV sem dados pessoais'&&X1.tudo==='⬇ Descarregar tudo (9 ficheiros)'&&X1.dentro.every(Boolean));
 await p.evaluate(()=>{window.__R0();S.exportMsg='Falhou a folha Inscrições. Tenta outra vez.';S.prog={xlsx:{p:.4,msg:'A carregar Negócios (1/38)…'}};render();});await p.waitForTimeout(350);
 const X2=await med(p,`const pg=$('#app .eo-page.ex-pg');return {msg:tx($('.ex-msg',pg)),prog:tx($('.ex-card [data-action="export-xlsx"]',pg)||$('.ex-card .prog-btn',pg)||$('.ex-card',pg)),cartoes:$$('.ex-card',pg).length};`);
 dep('exportar-estados',X2);
 T('Exportar: a mensagem de erro e a barra de progresso do Excel aparecem dentro do cartão «Excel completo»',/Falhou a folha Inscrições\. Tenta outra vez\./.test(X2.msg)&&/A carregar Negócios \(1\/38\)…/.test(X2.prog)&&X2.cartoes===3);
 await ctx.close();

 // =============================================================== vendedor ===============================================================
 ({ctx,p}=await contexto('v1',{width:1536,height:864}));
 await ir(p,EV_V,1200);
 const V1=await med(p,`const pg=$('#app .content .eo-page.ev-pg'),hd=$('.eo-head',pg),duo=$('.ev-duo',pg),cs=$$(':scope > .eo-col',duo);
  const mi=cartao('As minhas inscrições',pg),eq=cartao('Todas as inscrições da equipa',pg),rk=cartao('Ranking da equipa',pg);
  return {h:tx($('h2.eo-h',hd)),sub:tx($('.eo-h-s',hd)),cab:acoes($('.eo-head-a',hd)),picker:!!$('.ev-vend-picker',hd),tiles:tiles(pg),lot:tx($('.eo-bar.ev-lot .ev-lot-txt',pg)),
   duoCols:cols(duo),esq:cs[0]?$$('.eo-top-t',cs[0]).map(tx):[],dir:cs[1]?$$('.eo-top-t',cs[1]).map(tx):[],cE:bx(cs[0]),cD:bx(cs[1]),
   minhas:$$('.ev-item',mi).length,tagM:tx($('.eo-top-d .eo-tag',mi)),estado:$$('.ev-item select[data-insc-f="estado"][aria-label^="Estado de "]',mi).length,ficha:$$('.ev-item [data-action="insc-ficha"]',mi).length,apagar:$$('.ev-item [data-action="insc-del"]',mi).length,
   equipa:$$('.ev-item',eq).length,meus:$$('.ev-item.ev-item-meu',eq).length,hint:tx($('.ev-lista-hint',eq)),rank:$$('.ev-rank-row',rk).length,eu:tx($('.ev-rank-row.me',rk)),ov:ov()};`);
 dep('v1-evento',V1);
 T('Evento do vendedor: título com o nome do evento e a data e local por baixo, só o botão «Inscrever cliente» no cabeçalho (há um só evento ativo, sem escolha), e os mosaicos 12 · 15 com a barra das motas',
   V1.h==='Passeio Serra da Estrela'&&V1.sub==='02/01/2027 · Aveiro'&&V1.cab.join()==='insc-ficha-nova'&&!V1.picker&&JSON.stringify(V1.tiles)===JSON.stringify([['Inscritos','12'],['Pessoas','15']])&&V1.lot==='12 inscrições · 3/3 motas em uso100%');
 T('Evento do vendedor: duas colunas (as minhas inscrições e as da equipa à esquerda; o ranking da equipa à direita); as 3 minhas com estado, Ficha e apagar, as 12 da equipa com as minhas realçadas e o aviso de privacidade, e o ranking com a Vera assinalada «(tu)»',
   V1.duoCols===2&&V1.esq.join('|')==='As minhas inscrições|Todas as inscrições da equipa'&&V1.dir.join('|')==='Ranking da equipa'&&V1.cD.x>=V1.cE.x+V1.cE.w&&V1.minhas===3&&V1.tagM==='3'&&V1.estado===3&&V1.ficha===3&&V1.apagar===3&&V1.equipa===12&&V1.meus===3&&/O telefone e as notas de cada um ficam privados\./.test(V1.hint)&&V1.rank===4&&/Vera \(tu\)/.test(V1.eu)&&V1.ov<=0);
 await p.evaluate(()=>{S.eventos.forEach(e=>{e.ativo=true;});render();});await p.waitForTimeout(350);
 const V2=await med(p,`const hd=$('#app .eo-head');const pk=$('.eo-head-a .ev-vend-picker',hd);return {picker:pk?$$('button[data-action="evento-sel-vend"]',pk).map(tx):[],on:pk?$$('.ev-pick.on',pk).map(tx):[]};`);
 await p.evaluate(()=>{S.eventos[1].ativo=false;render();});await p.waitForTimeout(300);
 dep('v1-picker',V2);
 T('Evento do vendedor: havendo mais de um evento ativo, a escolha fica no cabeçalho (um botão por evento, o atual marcado)',V2.picker.join('|')==='Passeio Serra da Estrela|Experience Day'&&V2.on.join()==='Passeio Serra da Estrela');
 await p.click('#app .eo-head-a [data-action="insc-ficha-nova"]');await p.waitForTimeout(500);
 const V3=await med(p,`const f=$('#if-box'),pg=$('#app .eo-page'),duo=$('.ev-duo');return {existe:!!f,cab:n('insc-ficha-nova'),entre:!!f&&bx(f).b<=bx(duo).y+1,larg:f?bx(f).w:0,pg:ib(pg).w};`);
 await p.evaluate(()=>{window.__R0();S.inscAdding=true;S.eventoErr='Falta o nome do cliente.';render();});await p.waitForTimeout(350);
 const V4=await med(p,`const f=$('#app .ev-form'),duo=$('.ev-duo'),hd=$('#app .eo-head');return {tit:f?tx($('.ev-form-h',f)):'',campos:f?$$('input,select',f).map(e=>e.id):[],btns:f?acoes(f):[],erro:f?tx($('.error',f)):'',entre:!!f&&bx(f).y>=bx(hd).b&&bx(f).b<=bx(duo).y+1,cab:n('insc-ficha-nova')};`);
 dep('v1-forms',{V3,V4});
 T('Evento do vendedor: «Inscrever cliente» abre a ficha à largura da página por cima das colunas e o botão do cabeçalho some; a inscrição rápida («Inscrever cliente» com cliente, telefone, acompanhantes, mota, estado, funil e observações) também fica entre o cabeçalho e as colunas, com o erro dentro',
   V3.existe&&V3.cab===0&&V3.entre&&Math.abs(V3.larg-V3.pg)<=2&&V4.tit==='Inscrever cliente'&&V4.campos.join()==='insc-cliente,insc-telefone,insc-acompanhantes,insc-mota,insc-estado,insc-funil,insc-obs'&&V4.btns.join()==='insc-add-cancel,insc-save-new'&&V4.erro==='Falta o nome do cliente.'&&V4.entre&&V4.cab===0);
 await ctx.close();

 // =============================================================== pessoa de fora ===============================================================
 ({ctx,p}=await contexto('e1',{width:1536,height:864}));
 await ir(p,EV_X,1200);
 const Z1=await med(p,`const pg=$('#app .content .eo-page.ev-pg'),hd=$('.eo-head',pg),ins=cartao('Inscrições',pg),it=$$('.ev-item',ins);
  return {titulo:tx($('#app .hdr .hdr-title')),h:tx($('h2.eo-h',hd)),sub:tx($('.eo-h-s',hd)),cab:acoes($('.eo-head-a',hd)),tiles:tiles(pg),tag:tx($('.eo-top-d .eo-tag',ins)),n:it.length,
   busca:at($('#insc-busca',ins),'aria-label'),botoes:it.map(i=>tx($('[data-action="insc-ficha"]',i))).sort().join(),sair:!!$('#app .hdr [data-action="logout"]'),ov:ov(),duo:!!$('.ev-duo',pg)};`);
 await p.fill('#insc-busca','ana');await p.waitForTimeout(400);
 const Z2=await med(p,`return {n:$$('.ev-insc .ev-item').length,nome:tx($('.ev-insc .ev-item-nome'))};`);
 dep('eventosext',{Z1,Z2});
 T('Eventos da pessoa de fora: título «🎟️ Eventos» na barra, o nome do evento como título da página, data e local por baixo, «Inscrever cliente» e «Excel» no cabeçalho, mosaicos 12 · 15 (as pessoas contam os pendura), cartão «Inscrições» com a etiqueta 12 e a pesquisa (com nome); «Ficha» nas 3 que registou e «Ver» nas 9 dos vendedores',
   /Eventos/.test(Z1.titulo)&&Z1.h==='Passeio Serra da Estrela'&&Z1.sub==='02/01/2027 · Aveiro'&&Z1.cab.join()==='insc-ficha-nova,insc-xlsx'&&JSON.stringify(Z1.tiles)===JSON.stringify([['Inscritos','12'],['Pessoas','15']])&&Z1.tag==='12'&&Z1.n===12&&Z1.busca==='Procurar inscrições'&&Z1.botoes===['Ficha','Ficha','Ficha','Ver','Ver','Ver','Ver','Ver','Ver','Ver','Ver','Ver'].sort().join()&&Z1.sair&&Z1.ov<=0&&!Z1.duo&&Z2.n===1&&/^Ana Santos/.test(Z2.nome));
 await ctx.close();

 // =============================================================== assessor ===============================================================
 ({ctx,p}=await contexto('a1',{width:1536,height:864}));
 await ir(p,ASS_A,1000);
 const A1=await med(p,`const pg=$('#app .content .eo-page.as-pg'),bar=$('.eo-bar.eo-linha',pg),sel=$('select[data-action="as-mes-sel"]',bar),c=cartao('Vendas de Dez 26',pg)||$$('section.eo-top',pg).find(s=>/^Vendas de /.test(tx($('.eo-top-t',s)))),nota=$('details.eo-nota[data-nota="as-nota"]',pg),add=$('.eq-add',c);
  const st=$(':scope > .lc-cards',pg);return {pg:!!pg,tabs:$$('#app .content > .top-tabs [data-action="as-tab"]').length,mes:bar?tx($('.v-meslbl',bar)):'',selAria:at(sel,'aria-label'),ops:sel?[...sel.options].map(tx):[],tiles:tiles(pg),cor:$$(':scope > .lc-cards .mg-v',pg).map(e=>at(e,'style')||''),cols:cols(st),
   tit:c?tx($('.eo-top-t',c)):'',cab:c?acoes($('.eo-top-d',c)):[],linhas:$$('table.eq-tbl tbody tr',c).length,add:add?$$('input,select',add).map(e=>e.id):[],addBtn:add?acoes(add):[],nota:nota?{aberta:nota.open,txt:tx($('.eo-nota-b',nota))}:null,ov:ov(),tbl:!!$('.eo-scroll table.eq-tbl',c),larg:[bx(c).w,ib(pg).w]};`);
 dep('assessor',A1);
 T('Assessor: abaixo dos separadores, a barra do mês («Mês» e a escolha, com nome), os mosaicos Linhas 4 · Total vendido 1696,30 € · Margem 636,30 € (a verde) em 3 colunas e o cartão «Vendas de …» à largura da página, com a tabela, a linha para juntar e a nota «Como funciona» fechada',
   A1.pg&&A1.tabs===2&&A1.mes==='Mês'&&A1.selAria==='Mês'&&A1.ops.length===1&&JSON.stringify(A1.tiles)===JSON.stringify([['Linhas','4'],['Total vendido','1696,30 €'],['Margem','636,30 €']])&&/green/.test(A1.cor[2])&&A1.cols===3&&/^Vendas de /.test(A1.tit)&&A1.cab.join()==='eq-colar-toggle'&&A1.linhas===4&&A1.tbl&&A1.larg[0]===A1.larg[1]&&A1.nota&&!A1.nota.aberta&&/fala com o chefe de vendas/.test(A1.nota.txt)&&A1.ov<=0);
 T('Assessor: a linha para juntar uma venda tem os 9 campos e o botão «＋ Linha» de sempre',A1.add.join()==='eqn-data-a1,eqn-wip-a1,eqn-fatura-a1,eqn-artigo-a1,eqn-descricao-a1,eqn-qtd-a1,eqn-custo-a1,eqn-venda-a1,eqn-campanha-a1'&&A1.addBtn.join()==='eq-add');
 await p.click('#app .as-vendas .eo-top-d [data-action="eq-colar-toggle"]');await p.waitForTimeout(400);
 const A2=await med(p,`const c=$('#app .as-vendas'),pa=$('.eq-paste',c);return {existe:!!pa,campo:!!$('textarea#eq-paste-a1',pa),btns:pa?acoes(pa):[],topo:pa&&bx(pa).y<bx($('.eo-scroll',c)).y,cab:n('eq-colar-toggle')};`);
 await p.click('#app .as-vendas .eq-paste [data-action="eq-colar-toggle"]');await p.waitForTimeout(350);
 const A3=await med(p,`return {existe:!!$('#app .as-vendas .eq-paste')};`);
 dep('assessor-colar',{A2,A3});
 T('Assessor: «Colar do Excel» abre a caixa de colar por cima da tabela (com Importar e Cancelar) e Cancelar fecha-a',A2.existe&&A2.campo&&A2.btns.join()==='eq-colar,eq-colar-toggle'&&A2.topo&&!A3.existe);
 await ctx.close();

 // =============================================================== telemóvel, 390 × 844 ===============================================================
 const MOV=[['c1',[['c1-evento',EV_C,1200],['c1-pac',PAC_C,1300],['c1-leads',LEADS_C,900],['c1-exportar',EXP_C,700]]],['v1',[['v1-evento',EV_V,1200]]],['a1',[['a1-assessor',ASS_A,1000]]],['e1',[['e1-eventosext',EV_X,1200]]]];
 const M={};
 for(const [uid,tel] of MOV){
  ({ctx,p}=await contexto(uid,{width:390,height:844}));
  for(const [nome,fn,ms] of tel){
   await ir(p,fn,ms);
   M[nome]=await med(p,`const pg=$('#app .content .eo-page'),duo=$('.ev-duo',pg),g=$('.ex-grid',pg),st=$(':scope > .lc-cards',pg),bt=$$('.eo-head-a .btn',pg);
    return {ov:ov(),duo:duo?cols(duo):0,grid:g?cols(g):0,cartoesDentro:$$('section.eo-top',pg).every(c=>bx(c).r<=bx(pg).r+1&&bx(c).x>=bx(pg).x-1),
     tiles:st?cols(st):0,mesmaLinha:st?new Set($$('.mg-card',st).map(c=>bx(c).y)).size===1:false,valoresInteiros:st?$$('.mg-v',st).every(e=>linhas(e)===1):false,
     botoes:bt.map(e=>bx(e).h),botoesLargos:$$('.eo-head-a button',pg).every(e=>bx(e).r<=bx(pg).r+1),cab:pg?bx(pg).w:0};`);
  }
  await ctx.close();
 }
 dep('movel',M);
 T('Telemóvel: nenhum dos 7 ecrãs sai pelo lado e todos os cartões cabem na página',Object.values(M).length===7&&Object.values(M).every(m=>m.ov<=0&&m.cartoesDentro));
 T('Telemóvel: o Evento (chefe, vendedor) passa a uma só coluna, o Exportar também, e os botões do cabeçalho do Evento ficam grandes (44 px) e dentro da página',M['c1-evento'].duo===1&&M['v1-evento'].duo===1&&M['c1-exportar'].grid===1&&M['c1-evento'].botoes.length>=2&&M['c1-evento'].botoes.every(h=>h>=44)&&M['c1-evento'].botoesLargos&&M['v1-evento'].botoes.every(h=>h>=44));
 T('Telemóvel: os 3 mosaicos do Assessor ficam na mesma linha com os valores inteiros (o «€» não cai para a linha de baixo) e os dois do Evento também',M['a1-assessor'].tiles===3&&M['a1-assessor'].mesmaLinha&&M['a1-assessor'].valoresInteiros&&M['c1-evento'].mesmaLinha&&M['c1-evento'].valoresInteiros&&M['v1-evento'].mesmaLinha);

 // =============================================================== larguras (só muda o CSS) ===============================================================
 ({ctx,p}=await contexto('c1',{width:2560,height:1440}));
 const larg={};
 for(const [nome,fn,ms] of [['evento',EV_C,1200],['exportar',EXP_C,700],['pac',PAC_C,1300],['leads',LEADS_C,900]]){
  await ir(p,fn,ms);
  for(const w of [2560,1920,1280,1000,800]){
   await p.setViewportSize({width:w,height:900});await p.waitForTimeout(250);
   larg[nome+'@'+w]=await med(p,`const pg=$('#app .content .eo-page'),c=$('#app .content'),duo=$('.ev-duo',pg),g=$('.ex-grid',pg);const cb=bx(c);
    return {ov:ov(),duo:duo?cols(duo):0,grid:g?cols(g):0,fill:pg?(bx(pg).r>=cb.r-30&&bx(pg).x<=cb.x+30):false,pg:bx(pg).w,c:cb.w};`);
  }
 }
 dep('larguras',larg);
 T('Em 2560, 1920 e 1280 px (27, 24 e 13 polegadas) o Evento e o Exportar têm as duas colunas e os quatro ecrãs do chefe ocupam a largura toda, sem margens vazias nem scroll de lado',
   [2560,1920,1280].every(w=>larg['evento@'+w].duo===2&&larg['exportar@'+w].grid===2&&['evento','exportar','pac','leads'].every(k=>larg[k+'@'+w].fill&&larg[k+'@'+w].ov<=0)));
 T('Em janelas estreitas (1000 e 800 px) nada sai pelo lado e, abaixo de 900 px, o Evento e o Exportar passam a uma só coluna',['evento','exportar','pac','leads'].every(k=>[1000,800].every(w=>larg[k+'@'+w].ov<=0))&&larg['evento@800'].duo===1&&larg['exportar@800'].grid===1);
 await ctx.close();
 }catch(e){erros.push('ERRO DO TESTE: '+(e&&e.stack||e));}
 await b.close();srv.close();
 let nn=0,falhas=0;
 T('Sem erros de JavaScript nem janelas do browser nos 7 ecrãs',erros.length===0&&alertas.length===0);
 for(const [k,v] of Object.entries(ok)){nn++;if(!v){falhas++;console.log('✗',k);}else if(process.env.DEPURAR)console.log('✓',k);}
 if(erros.length)console.log('erros na página:',[...new Set(erros)].slice(0,6).join(' | '));
 if(alertas.length)console.log('alertas inesperados:',[...new Set(alertas)].slice(0,3).join(' | '));
 console.log(falhas?`FALHOU — ${falhas} falha(s) em ${nn} verificações`:`OK — ${nn} verificações`);
 process.exit(falhas?1:0);
})();
