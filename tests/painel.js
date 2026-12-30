// Painel ao lado do chefe: numa janela larga, tocar num cliente abre o negócio à direita e a lista continua à esquerda.
// Dados fictícios, relógio parado numa quarta (21/10/2026, 15:30).
// 1) Um toque abre, outro passa ao cliente seguinte; a linha fica marcada e à mesma altura. 2) O que falta, conforme a fase.
// 3) Tratar sem sair da lista: nova data, comentário, data de entrega (também escrita no teclado), pagamento, falhas de gravação.
// 4) Tocar no que falta abre o sítio certo; gravar, desistir ou apagar volta à lista onde se estava, à mesma altura.
// 5) Esc, X, dois cliques, menu, rascunhos por cliente. 6) Janela estreita, telemóvel e vendedor: a página inteira, como sempre.
// 7) Larguras de 1240 a 2560, acessibilidade (claro e escuro). 8) Carteira com a lista antes do gráfico.
const {chromium}=require('playwright');const {ligarAvisos}=require('./_avisos');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const PORTA=Number(process.env.PORTA)||8807;
const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const AGORA=new Date('2026-10-21T14:30:00Z');
const R=(id,v,o)=>Object.assign({id,vendedor_id:v,type:'MN',model:'R 1300 GS',version:'Trophy',contacto:'912 000 '+id,pvp:20000,created_at:'2026-08-01T10:00:00Z',updated_at:'2026-10-20T10:00:00Z',status_updated_at:'2026-10-20T10:00:00Z'},o);
// uma Carteira com tudo tratado (dados do cliente, Bizagi e chassis)
const COMPLETA={nif:'123456789',email:'cliente@exemplo.pt',morada:'Rua das Flores 10',local:'3800-100',biz:'B-9',chas:'WB10Z'};
const DOCS=['cartao_cidadao','carta_conducao','comprovativo_morada','comprovativo_profissao','pep','comprovativo_sinal','fatura_sinal','contrato_cv','contrato'];
const base=()=>({escritas:[],falha:null,espera:0,
  recs:[
    R(101,'v1',{status:'Quente',id_cliente:'Cliente Alfa',alert_date:'2026-10-18',fin:'Fint',origin:'Stand',obs:'Quer malas laterais',obs_gestor:'Falar com o financeiro'}),
    R(102,'v2',{status:'Quente',id_cliente:'Cliente Beta',alert_date:'2026-10-21',contacto:null,pvp:null}),
    R(103,'v1',{status:'Quente',id_cliente:'Cliente Gama',alert_date:null,retoma:'Sim',retoma_modelo:'R 1200 GS',retoma_valor:6500}),
    R(104,'v1',{status:'Adiado',id_cliente:'Cliente Adiado',recontactar_em:'2026-10-10'}),
    ...Array.from({length:22},(_,i)=>R(120+i,i%2?'v1':'v2',{status:'Morno',id_cliente:'Cliente M'+String(i+1).padStart(2,'0'),alert_date:'2026-10-30'})),
    R(201,'v1',{status:'Carteira',id_cliente:'Cliente Delta',mes1:'2026/10',retoma:'Sim',retoma_modelo:'F 800 GS'}),
    R(202,'v2',Object.assign({status:'Carteira',id_cliente:'Cliente Epsilon',mes1:'2026/09',enc:'910001'},COMPLETA)),
    R(203,'v1',{status:'Carteira',id_cliente:'Cliente Comercio',type:'MU',mes1:'2026/10',venda_direta:true,biz:'B-7'}),
    ...Array.from({length:14},(_,i)=>R(210+i,'v1',Object.assign({status:'Carteira',id_cliente:'Cliente C'+String(i+1).padStart(2,'0'),mes1:'2026/10'},COMPLETA))),
    R(301,'v1',{status:'Retail',id_cliente:'Cliente Zeta',mes1:'2026/10',neg:'2026-10-02',col_298:'2026-10-05'}),
    R(302,'v1',{status:'Perdido',id_cliente:'Cliente Perdido',motivo_perda:'Preço'})],
  entregas:[{negocio_id:202,data_entrega:'2026-10-20',pago:true}],
  docs:DOCS.map((tipo,i)=>({id:i+1,negocio_id:202,tipo,caminho:'202/'+tipo+'.pdf',nome:tipo+'.pdf',tamanho:90000,paginas:1,criado_em:'2026-10-10T10:00:00Z',criado_por:'v2',exportado_em:null,expira_em:null})).concat([{id:50,negocio_id:201,tipo:'cartao_cidadao',caminho:'201/a.pdf',nome:'a.pdf',tamanho:90000,paginas:1,criado_em:'2026-10-10T10:00:00Z',criado_por:'v1',exportado_em:null,expira_em:null}]),
  hist:[{id:1,negocio_id:101,tipo:'comentario',texto:'Primeiro comentário',autor_id:'v1',autor_nome:'Vera Vendas',criado_em:'2026-10-12T10:00:00Z'},{id:2,negocio_id:101,tipo:'alteracao',campo:'status',antes:'Morno',depois:'Quente',autor_id:'v1',autor_nome:'Vera Vendas',criado_em:'2026-10-14T10:00:00Z'},
    {id:3,negocio_id:101,tipo:'comentario',texto:'Espera pela aprovação do banco',autor_id:'v1',autor_nome:'Vera Vendas',criado_em:'2026-10-15T09:20:00Z'}]});
const P=[{id:'c1',nome:'Gonçalo Pinto',role:'admin',linha:'motorrad'},{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad'},{id:'v2',nome:'Victor Valente',role:'vendedor',linha:'motorrad'}];
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const auditar=async(pg,raiz)=>{if(await pg.evaluate(()=>typeof axe==='undefined'))await pg.evaluate(AXE);
  return pg.evaluate(async raiz=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});
    const x=await axe.run(document.querySelector(raiz),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
    return{v:x.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(', ')),n:x.passes.reduce((a,y)=>a+y.nodes.length,0)};},raiz);};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],dialogos=[];const T={};
 const contexto=async(vp,db,sub,mais)=>{sub=sub||'c1';const ctx=await b.newContext(Object.assign({viewport:vp,timezoneId:'Europe/Lisbon',locale:'pt-PT'},mais||{}));
  await ctx.clock.install({time:AGORA});
  await ctx.addInitScript(t=>{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));},jwt(sub));
  await ctx.route('**/*',async r=>{const rq=r.request(),url=rq.url(),u=decodeURIComponent(url),m=rq.method();if(u.startsWith('http://localhost'))return r.continue();
   const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
   if(u.includes('/auth/v1/token'))return json({access_token:jwt(sub),refresh_token:'x'});
   const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];if(!t)return json([]);
   const q=new URL(url).searchParams;const eq=k=>{const v=q.get(k);return v&&v.startsWith('eq.')?v.slice(3):null;};
   if(m!=='GET'){let c={};try{c=rq.postDataJSON()||{};}catch(e){}
     if(['baviera_control','negocio_historico','entregas'].includes(t)){db.escritas.push({m,t,id:eq('id')||eq('negocio_id'),c});
       if(db.espera)await new Promise(z=>setTimeout(z,db.espera));
       if(db.falha===t)return json({message:'erro de teste'},500);}
     if(t==='baviera_control'){
       if(m==='DELETE'){db.recs=db.recs.filter(x=>String(x.id)!==eq('id'));return json([]);}
       if(m==='PATCH'){const x=db.recs.find(y=>String(y.id)===eq('id'));if(x)Object.assign(x,c);return json(x?[x]:[]);}
       const n=Object.assign({id:900+db.recs.length},c);db.recs.push(n);return json([n]);}
     if(t==='negocio_historico'){db.hist.push(Object.assign({id:100+db.hist.length,autor_id:sub,autor_nome:P.find(x=>x.id===sub).nome,criado_em:AGORA.toISOString()},c));return json([]);}
     if(t==='entregas'){const id=eq('negocio_id')||String(c.negocio_id);let x=db.entregas.find(y=>String(y.negocio_id)===id);if(x)Object.assign(x,c);else{x=Object.assign({},c);db.entregas.push(x);}return json([x]);}
     return json([]);}
   if(t==='profiles')return json(eq('id')?P.filter(x=>x.id===eq('id')):P);
   if(t==='baviera_control')return json(sub==='c1'?db.recs:db.recs.filter(x=>x.vendedor_id===sub));
   if(t==='negocio_historico'){if(eq('negocio_id'))return json(db.hist.filter(h=>String(h.negocio_id)===eq('negocio_id')).sort((x,y)=>x.criado_em<y.criado_em?1:-1));return json([]);}
   if(t==='entregas')return json(db.entregas);
   if(t==='documentos_carregados')return json(eq('negocio_id')?db.docs.filter(x=>String(x.negocio_id)===eq('negocio_id')):[]);
   return json([]);});
  const p=await ctx.newPage();p.on('pageerror',e=>erros.push(e.message));await ligarAvisos(p,dialogos,{erros:false});
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&!S.loading&&(S.records||[]).length,null,{timeout:20000});await p.waitForTimeout(700);
  return {ctx,p};};
 const ir=async(pg,sec)=>{await pg.evaluate(s=>{S.screen='dashboard';S.selected=null;S.painel=null;S.gppSec=s;S.perTipo='mes';render();},sec);await pg.waitForTimeout(400);};
 // o rato a sério: o clique passa por mousedown, mouseup e click, como no computador dele. Um sítio que falta dá uma linha ✗, não um erro
 const tocar=async(pg,sel,op)=>{const ok=await pg.click(sel,Object.assign({timeout:4000},op||{})).then(()=>true).catch(()=>false);await pg.waitForTimeout(450);return ok;};
 // o negócio de uma linha que já está à vista: assim o clique não rola a lista
 const aVista=(pg,ac)=>pg.evaluate(a=>{const e=[...document.querySelectorAll('.content [data-action="'+a+'"]')].find(x=>{const r=x.getBoundingClientRect();return r.top>innerHeight*.35&&r.bottom<innerHeight*.75;});return e?+e.dataset.id:null;},ac||'open-record-from-dash');
 const linha=id=>`.content [data-action="open-record-from-dash"][data-id="${id}"]`;
 const ver=pg=>pg.evaluate(()=>{const tx=e=>{if(!e)return'';const c=e.cloneNode(true);c.querySelectorAll('.sr-only,[aria-hidden],svg').forEach(x=>x.remove());return c.textContent.replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim();};
   const pn=document.querySelector('.pn'),vis=!!(pn&&pn.getClientRects().length),bl=k=>{const h=pn&&pn.querySelector('#pn-t-'+k);return h?h.closest('.pn-b'):null;},f=document.activeElement;
   return{ecra:S.screen,sec:S.gppSec||'home',aberto:vis,tit:vis?tx(pn.querySelector('.pn-tit')):'',sub:vis?tx(pn.querySelector('.pn-sub')):'',
     falta:vis?[...pn.querySelectorAll('.pn-fb')].map(x=>tx(x)):[],ok:vis?tx(pn.querySelector('.pn-ok')):'',prox:vis?tx((bl('prox')||pn).querySelector('.pn-forte')):'',proxT:vis&&bl('prox')?tx(bl('prox').querySelector('.pn-bt')):'',
     ordem:vis?[...pn.querySelectorAll('.pn-bt')].map(x=>tx(x)):[],com:vis?tx(pn.querySelector('.pn-cit p')):'',mais:vis?tx(pn.querySelector('.pn-lk')):'',caixa:vis?pn.querySelector('#neg-com').value:null,
     neg:vis&&bl('neg')?[...bl('neg').querySelectorAll('dt')].map(x=>tx(x)+': '+tx(x.nextElementSibling)):[],
     marcadas:[...new Set([...document.querySelectorAll('.main-panel .pn-on')].map(x=>(x.dataset.id||(x.querySelector('[data-id]')||{dataset:{}}).dataset.id)))],
     atual:[...document.querySelectorAll('.main-panel [aria-current="true"]')].map(x=>x.dataset.id),
     foco:f&&f!==document.body?(f.className||f.id||f.tagName)+(f.dataset&&f.dataset.id?'#'+f.dataset.id:''):'',scroll:Math.round((document.querySelector('.main-panel .content')||{}).scrollTop||0),
     lado:document.documentElement.scrollWidth<=document.documentElement.clientWidth};});
 const alt=(pg,id)=>pg.evaluate(s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().top):null;},linha(id));

 // ---------- 1) abrir, passar ao seguinte
 const db=base();const {ctx,p}=await contexto({width:1536,height:864},db);
 await ir(p,'funil');
 T.antes={v:await ver(p),y:await alt(p,101),n:await p.locator('.content .fq-item').count()};
 await tocar(p,linha(101));T.alfa={v:await ver(p),n:await p.locator('.content .fq-item').count()};
 await tocar(p,linha(102));T.beta=await ver(p);
 await tocar(p,linha(103));T.gama=await ver(p);
 // a meio de uma lista comprida a linha em que se toca não foge
 await ir(p,'carteira');await p.evaluate(()=>{document.querySelector('.content').scrollTop=360;});
 {const y=await alt(p,216),s=(await ver(p)).scroll;await tocar(p,linha(216));T.salto={y0:y,y1:await alt(p,216),s0:s,v:await ver(p)};
  const y2=await alt(p,216);await p.keyboard.press('Escape');await p.waitForTimeout(400);T.esc={v:await ver(p),y0:y2,y1:await alt(p,216)};
  const s1=(await ver(p)).scroll;await p.evaluate(()=>{render();render();render();});T.redesenho=[s1,(await ver(p)).scroll];await tocar(p,'.gpp-nav-item[data-s="funil"]');T.topo=await ver(p);}

 // ---------- 2) o que falta, conforme a fase
 await ir(p,'carteira');
 await tocar(p,linha(201));T.delta=await ver(p);
 T.titDocs=await p.evaluate(()=>{const e=[...document.querySelectorAll('.pn-fb')].find(x=>/Documentos/.test(x.textContent));return e?e.title:'';});
 await tocar(p,linha(203));T.comercio=await ver(p);
 // a meta de setembro ainda por entregar: em atraso
 await p.evaluate(()=>{S.dashMes='2026/09';render();});await p.waitForTimeout(400);await tocar(p,linha(202));T.epsilon=await ver(p);await p.evaluate(()=>{S.dashMes='2026/10';render();});
 await ir(p,'retail');await tocar(p,linha(301));T.zeta=await ver(p);
 await ir(p,'perdidos');await tocar(p,linha(302));T.perdido=await ver(p);

 // ---------- 3) tratar sem sair da lista
 await ir(p,'funil');await tocar(p,linha(101));db.escritas.length=0;
 await tocar(p,'.pn [data-action="vh-acao"][data-t="adiar"]');T.form=await p.evaluate(()=>({n:document.querySelectorAll('.vh-painel').length,dentro:document.querySelectorAll('.pn .vh-painel').length}));
 await p.keyboard.press('Escape');await p.waitForTimeout(300);T.escForm={v:await ver(p),n:await p.locator('.vh-painel').count()};
 await tocar(p,'.pn [data-action="vh-acao"][data-t="adiar"]');await tocar(p,'.pn [data-action="vh-adiar"]');T.adiar={v:await ver(p),e:db.escritas.slice()};
 db.escritas.length=0;await p.fill('.pn #neg-com','Liga-lhe hoje, por favor');await tocar(p,'.pn [data-action="neg-comentar"]');T.coment={v:await ver(p),e:db.escritas.slice()};
 // uma gravação que falha diz porquê e não perde o texto
 db.falha='negocio_historico';await p.fill('.pn #neg-com','Texto que não pode desaparecer');await tocar(p,'.pn [data-action="neg-comentar"]');
 T.falhou={caixa:(await ver(p)).caixa,aviso:await p.evaluate(()=>{const t=document.getElementById('bm-toast');return t&&/\bshow\b/.test(t.className)?t.innerText:'';})};db.falha=null;
 // o comentário vai a caminho e entretanto passa-se a outro cliente: cada um fica com o seu texto
 db.espera=900;await p.click('.pn [data-action="neg-comentar"]');await p.waitForTimeout(100);await tocar(p,linha(103));await p.fill('.pn #neg-com','Rascunho do Gama');await p.waitForTimeout(1300);db.espera=0;
 T.corrida={gama:await ver(p)};await tocar(p,linha(101));T.corrida.alfa=await ver(p);await tocar(p,linha(103));T.corrida.volta=await ver(p);
 // passar o contacto a perdido no painel: a linha sai da lista e o painel mostra-o
 db.escritas.length=0;await tocar(p,linha(120));await tocar(p,'.pn [data-action="vh-acao"][data-t="perdido"]');await tocar(p,'.pn [data-action="vh-perdido"]');T.perder={v:await ver(p),e:db.escritas.slice(),na:await p.locator(linha(120)).count()};
 // entrega: data escrita no teclado (dia, mês, ano) e pagamento
 await ir(p,'carteira');await tocar(p,linha(201));db.escritas.length=0;
 await tocar(p,'.pn [data-action="pn-falta"][data-aqui="data_entrega"]');T.focoData=await p.evaluate(()=>document.activeElement.dataset.pnEnt||'');
 // a meio não conta; ao sair do campo conta. 10 de outubro: os mesmos algarismos em qualquer ordem (dia/mês ou mês/dia, conforme a língua do browser)
 await p.keyboard.type('101020',{delay:60});await p.waitForTimeout(300);await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(300);T.dataMeia=db.escritas.length;await p.evaluate(()=>render());await p.waitForTimeout(100);
 await p.focus('.pn [data-pn-ent="data_entrega"]');await p.keyboard.type('10102026',{delay:60});await p.waitForTimeout(300);T.dataAntes=db.escritas.length;await tocar(p,'.pn .pn-tit');T.data={v:await ver(p),e:db.escritas.slice(),valor:await p.inputValue('.pn [data-pn-ent="data_entrega"]').catch(()=>'')};
 // mudar só o primeiro número, com Enter; escolher no calendário (sem teclado) conta logo
 await p.focus('.pn [data-pn-ent="data_entrega"]');await p.keyboard.type('11',{delay:60});await p.keyboard.press('Enter');await p.waitForTimeout(400);T.dataEnter=db.escritas.map(x=>x.c.data_entrega);
 await p.fill('.pn [data-pn-ent="data_entrega"]','2026-10-19');await p.waitForTimeout(400);T.dataCal=db.escritas.map(x=>x.c.data_entrega);
 db.escritas.length=0;await tocar(p,'.pn [data-pn-ent="pago"]');T.pago={v:await ver(p),e:db.escritas.slice(),foco:await p.evaluate(()=>document.activeElement.dataset.k||'')};

 // ---------- 4) o que falta abre o sítio certo; gravar, desistir e apagar voltam à lista
 await ir(p,'carteira');await p.evaluate(()=>{document.querySelector('.content').scrollTop=120;});await tocar(p,linha(201));T.lista0=await ver(p);
 await tocar(p,'.pn [data-action="pn-falta"][data-c="biz"]');T.biz=await p.evaluate(()=>({ecra:S.screen,id:S.selected&&S.selected.id,foco:document.activeElement.id}));
 await tocar(p,'[data-action="back-from-edit"]');T.desistir=await ver(p);
 await tocar(p,'.pn [data-action="pn-editar"]');await p.fill('#ne-f-biz','B-55').catch(()=>{});db.escritas.length=0;
 await p.evaluate(()=>document.querySelector('[data-action="save-record"]').click());await p.waitForTimeout(1200);T.guardar={v:await ver(p),e:db.escritas.map(x=>[x.m,x.t,x.id,x.c.biz])};
 await tocar(p,'.pn [data-action="pn-falta"][data-t="docs"]');await p.waitForTimeout(500);T.docs=await p.evaluate(()=>{const s=document.querySelector('.content'),h=[...document.querySelectorAll('.ne-sec,section')].find(x=>/^Documentos/.test((x.querySelector('h2,h3')||{textContent:''}).textContent.trim()));return{ecra:S.screen,topo:h?Math.round(h.getBoundingClientRect().top-s.getBoundingClientRect().top):null,rolou:Math.round(s.scrollTop)};});
 await tocar(p,'[data-action="back-to-list"]');T.volta=await ver(p);
 // sem painel (janela estreita antes): página inteira, Editar e Guardar também voltam à secção e não ao «Hoje» do vendedor
 await p.evaluate(()=>{S.selected=S.records.find(x=>x.id===210);S.voltarGpp='carteira';S.painel=null;S.screen='detail';render();});await p.waitForTimeout(300);
 await tocar(p,'[data-action="open-edit"]');await tocar(p,'[data-action="back-from-edit"]');T.detalhe=await ver(p);
 await tocar(p,'[data-action="open-edit"]');await p.evaluate(()=>document.querySelector('[data-action="save-record"]').click());await p.waitForTimeout(1200);T.guardar2=await ver(p);
 await tocar(p,linha(211));await tocar(p,'.pn [data-action="pn-abrir"]');await p.evaluate(()=>deleteRecord());await p.waitForTimeout(900);T.apagar={v:await ver(p),na:await p.locator(linha(211)).count(),del:db.escritas.filter(x=>x.m==='DELETE').map(x=>x.id)};

 // ---------- 5) fechar, dois cliques, menu, rascunhos
 await ir(p,'funil');await tocar(p,linha(101));await p.fill('.pn #neg-com','A meio');await tocar(p,'.pn [data-action="pn-fechar"]');T.fechar=await ver(p);
 await tocar(p,linha(101));T.rascunho=await ver(p);
 // Esc a meio de um campo da lista não fecha o painel
 await p.evaluate(()=>{const i=document.createElement('input');i.id='x-foco';document.querySelector('.content').appendChild(i);i.focus();});await p.keyboard.press('Escape');await p.waitForTimeout(250);T.escCampo=(await ver(p)).aberto;
 await p.dblclick(linha(103));await p.waitForTimeout(500);T.dois=await p.evaluate(()=>({ecra:S.screen,id:S.selected&&S.selected.id}));
 await tocar(p,'[data-action="back-to-list"]');T.doisVolta=await ver(p);
 await tocar(p,'.gpp-nav-item[data-s="funil"]');T.menuMesma=await ver(p);
 await tocar(p,linha(101));await tocar(p,'.gpp-nav-item[data-s="home"]');T.menuOutra=await ver(p);
 // o 1.º clique estreita a lista e abre o painel debaixo do rato: o 2.º cai onde calhar («Editar», «Cliente pagou», outra coluna) e mesmo assim só abre a página
 {const n0=db.escritas.length;T.duplos=[];for(const [w,sec] of [[1536,'funil'],[1536,'carteira'],[1536,'fechados'],[1280,'fechados']]){await p.setViewportSize({width:w,height:730});
   for(let k=0;k<3;k++){await ir(p,sec);const q=await p.evaluate(k=>{document.querySelector('.content').scrollTop=0;const L=[...document.querySelectorAll('.content [data-action="open-record-from-dash"]')].map(e=>({e,b:e.getBoundingClientRect()})).filter(x=>x.b.width&&x.b.top>60&&x.b.bottom<innerHeight-4).sort((x,y)=>y.b.right-x.b.right||x.b.top-y.b.top);
      const x=L[k];return x?{id:+x.e.dataset.id,x:x.b.right-12,y:x.b.top+x.b.height/2}:null;},k);if(!q){T.duplos.push(sec+' '+w+': sem linha '+k);continue;}
     await p.mouse.dblclick(q.x,q.y,{delay:20});await p.waitForTimeout(350);const e=await p.evaluate(()=>S.screen+' '+(S.selected&&S.selected.id));if(e!=='detail '+q.id)T.duplos.push(`${sec} ${w} x=${Math.round(q.x)} ${q.id}: ${e}`);}}
  T.duplosEsc=db.escritas.length-n0;await p.setViewportSize({width:1536,height:864});}
 // teclado: Enter na linha abre com o foco no título; Esc devolve-o à linha
 await ir(p,'funil');await p.focus(linha(102));await p.keyboard.press('Enter');await p.waitForTimeout(400);T.enter=await ver(p);await p.keyboard.press('Escape');await p.waitForTimeout(300);T.enterEsc=await ver(p);

 // ---------- 7) larguras e acessibilidade
 T.larg=[];for(const [w,h] of [[1240,720],[1280,720],[1366,768],[1536,730],[1920,1080],[2560,1440]]){await p.setViewportSize({width:w,height:h});
  for(const [sec,id] of [['funil',101],['carteira',201],['fechados',301]]){await ir(p,sec);await tocar(p,linha(id));
   T.larg.push(await p.evaluate(([w,sec])=>{if(!document.querySelector('.pn'))return{w,sec,semPainel:true};const W=document.documentElement.clientWidth,pn=document.querySelector('.pn').getBoundingClientRect(),mp=document.querySelector('.main-panel').getBoundingClientRect();
     const vis=e=>e.getClientRects().length&&!e.closest('.sr-only')&&!e.classList.contains('sr-only'),rola=e=>{for(let x=e.parentElement;x&&!x.classList.contains('content');x=x.parentElement){const o=getComputedStyle(x).overflowX;if(o==='auto'||o==='scroll'||o==='hidden')return true;}return false;};
     const fora=[...document.querySelectorAll('.main-panel .content *')].filter(e=>vis(e)&&!rola(e)&&e.getBoundingClientRect().right>mp.right+1).map(e=>e.className||e.tagName).slice(0,4);
     const cort=[...document.querySelectorAll('.pn *')].filter(e=>vis(e)&&(e.getBoundingClientRect().right>pn.right+1||(e.children.length===0&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=='visible'&&e.tagName!=='TEXTAREA'))).map(e=>e.className||e.tagName).slice(0,4);
     return{w,sec,lado:document.documentElement.scrollWidth<=W,pn:Math.round(pn.width),encosta:Math.round(pn.right)===W&&Math.round(pn.left)===Math.round(mp.right),alto:Math.round(pn.height)===innerHeight,fora,cort};},[w,sec]));}}
 await p.setViewportSize({width:1536,height:864});T.a11y=[];
 for(const tema of ['claro','escuro']){await p.evaluate(t=>temaAplicar(t),tema);for(const [sec,id] of [['funil',101],['carteira',201]]){await ir(p,sec);await tocar(p,linha(id));if(sec==='funil')await tocar(p,'.pn [data-action="vh-acao"][data-t="perdido"]');T.a11y.push(Object.assign(await auditar(p,'.app-layout'),{tema,sec}));await p.evaluate(()=>{S.vhAcao=null;render();});}}
 await p.evaluate(()=>temaAplicar('claro'));

 // ---------- 6) janela estreita: a página inteira, e volta à mesma altura da lista
 await p.setViewportSize({width:1200,height:720});await ir(p,'carteira');await p.evaluate(()=>{document.querySelector('.content').scrollTop=420;});await p.waitForTimeout(100);
 const s0=(await ver(p)).scroll,qe=await aVista(p);await tocar(p,linha(qe));T.estreita=await p.evaluate(q=>({ecra:S.screen,id:S.selected&&S.selected.id===q}),qe);await tocar(p,'[data-action="back-to-list"]');T.estreitaVolta={v:await ver(p),s0};
 // ---------- 8) Carteira: a lista antes do gráfico, à vista sem rolar
 await p.setViewportSize({width:1536,height:730});await ir(p,'carteira');
 T.cart=await p.evaluate(()=>{const t=[...document.querySelectorAll('.eo-page .eo-top-t')].map(x=>x.textContent.trim()),l=document.querySelector('.content tbody td').getBoundingClientRect();return{t,fim:Math.round(l.bottom),janela:innerHeight};});
 await ctx.close();

 const m=await contexto({width:390,height:844},base(),'c1',{isMobile:true,hasTouch:true});await ir(m.p,'funil');await m.p.tap(linha(101)).catch(()=>{});await m.p.waitForTimeout(500);T.tel=await m.p.evaluate(()=>({ecra:S.screen,id:S.selected&&S.selected.id,pn:document.querySelectorAll('.pn').length}));await m.ctx.close();
 // o vendedor: sem painel; a lista dele também volta à altura em que estava
 const v=await contexto({width:1536,height:520},base(),'v1');await v.p.evaluate(()=>{S.screen='list';S.statusFilter='Carteira';render();});await v.p.waitForTimeout(500);
 await v.p.evaluate(()=>{const c=document.querySelector('.content');c.scrollTop=300;});await v.p.waitForTimeout(100);T.vs0=await v.p.evaluate(()=>Math.round(document.querySelector('.content').scrollTop));
 {const alvo=await aVista(v.p,'open-detail');
  await tocar(v.p,`.content [data-action="open-detail"][data-id="${alvo}"]`);T.vend=await v.p.evaluate(()=>({ecra:S.screen,pn:document.querySelectorAll('.pn').length}));await tocar(v.p,'[data-action="back-to-list"]');T.vendVolta=await v.p.evaluate(()=>({ecra:S.screen,s:Math.round(document.querySelector('.content').scrollTop)}));}
 await v.ctx.close();

 if(process.env.DEPURAR)console.log(JSON.stringify(T,null,1),erros,dialogos);
 const J=JSON.stringify,q=(L,t)=>L.filter(x=>x.t===t),lst=(v,sec)=>v.ecra==='dashboard'&&v.sec===sec;
 const ok={
  'um toque abre o negócio ao lado e a lista fica toda lá, com a linha marcada e à mesma altura':!T.antes.v.aberto&&lst(T.alfa.v,'funil')&&T.alfa.v.aberto&&T.alfa.v.tit==='Cliente Alfa'&&T.alfa.v.sub==='R 1300 GS Trophy'&&T.alfa.n===T.antes.n&&T.antes.n>=25&&J(T.alfa.v.marcadas)==='["101"]'&&J(T.alfa.v.atual)==='["101"]'&&T.alfa.v.lado,
  'outro toque passa ao cliente seguinte; só essa linha fica marcada':T.beta.tit==='Cliente Beta'&&J(T.beta.marcadas)==='["102"]'&&T.gama.tit==='Cliente Gama'&&J(T.gama.marcadas)==='["103"]'&&lst(T.gama,'funil'),
  'a meio de uma lista comprida a linha não foge do rato, ao abrir e ao fechar':T.salto.s0>=300&&T.salto.v.aberto&&Math.abs(T.salto.y1-T.salto.y0)<=2&&Math.abs(T.esc.y1-T.esc.y0)<=2&&!T.esc.v.aberto,
  'redesenhar não faz a lista descer; outra secção abre no topo e não a meio':T.redesenho[0]>=300&&T.redesenho[0]===T.redesenho[1]&&lst(T.topo,'funil')&&T.topo.scroll===0,
  'funil: primeiro o próximo contacto, depois o que falta, o último comentário e só os campos preenchidos':T.alfa.v.ordem[0]==='Próximo contacto'&&T.alfa.v.prox==='Vencido há 3 dias18/10/2026'&&!T.alfa.v.falta.length&&T.alfa.v.com==='Espera pela aprovação do banco'&&T.alfa.v.mais==='Ver os 2'&&
    J(T.alfa.v.neg)===J(['Valor: 20 000 €','Financiamento: Fint','Origem: Stand','Observações: Quer malas laterais','A tua nota: Falar com o financeiro'])&&T.beta.prox==='Hoje21/10/2026'&&J(T.beta.falta)===J(['Telefone','Preço'])&&T.gama.prox==='Sem data marcada'&&T.gama.neg.includes('Retoma: R 1200 GS · 6 500 €'),
  'Carteira: primeiro o que falta (Bizagi, chassis, data de entrega, documentos, dados do cliente)':T.delta.ordem[0]==='O que falta'&&T.delta.falta.slice(0,3).join()==='Bizagi,Chassis,Data de entrega'&&/^Documentosfaltam \d+ de \d+$/.test(T.delta.falta[3])&&/^Dados do cliente.*NIF.*valor da retoma/.test(T.delta.falta[4])&&T.delta.falta.length===5&&T.delta.prox==='outubro de 2026'&&/Carta Condução/.test(T.titDocs)&&!/Cidadão/i.test(T.titDocs),
  'Carteira tratada: diz que nada falta; venda a comerciante não pede documentos; mês passado é atraso':T.epsilon.ok==='✓ Nada em falta'&&T.epsilon.prox==='setembro de 2026em atraso'&&J(T.comercio.falta)===J(['Data de entrega']),
  'Retail e Perdido: o que interessa em cada um':T.zeta.proxT==='Entregue'&&T.zeta.prox==='05/10/2026'&&J(T.zeta.falta)===J(['Bizagi'])&&T.perdido.proxT==='Perdido'&&T.perdido.prox==='Preçovoltar a contactar a 20/04/2027',
  'nova data no painel: o formulário abre num só sítio, grava e a lista continua':T.form.n===1&&T.form.dentro===1&&T.adiar.e.length===1&&T.adiar.e[0].m==='PATCH'&&T.adiar.e[0].id==='101'&&/^2026-10-2\d$/.test(T.adiar.e[0].c.alert_date)&&/^Daqui a \d+ dia/.test(T.adiar.v.prox)&&lst(T.adiar.v,'funil')&&T.adiar.v.aberto,
  'comentar no painel: fica no negócio certo, aparece logo e a caixa fica vazia':T.coment.e.length===1&&T.coment.e[0].t==='negocio_historico'&&T.coment.e[0].c.negocio_id===101&&T.coment.e[0].c.texto==='Liga-lhe hoje, por favor'&&T.coment.v.com==='Liga-lhe hoje, por favor'&&T.coment.v.caixa===''&&T.coment.v.mais==='Ver os 3',
  'um comentário que não grava avisa e não perde o texto':T.falhou.caixa==='Texto que não pode desaparecer'&&/^Erro ao gravar o comentário/.test(T.falhou.aviso),
  'mudar de cliente com o comentário a caminho: cada um fica com o seu texto e o enviado não volta à caixa':T.corrida.gama.tit==='Cliente Gama'&&T.corrida.gama.caixa==='Rascunho do Gama'&&T.corrida.alfa.caixa===''&&T.corrida.alfa.com==='Texto que não pode desaparecer'&&T.corrida.volta.caixa==='Rascunho do Gama',
  'passar a perdido no painel: a linha sai da lista e o painel mostra como ficou':T.perder.e.length===1&&T.perder.e[0].c.status==='Perdido'&&T.perder.na===0&&T.perder.v.aberto&&T.perder.v.proxT==='Perdido',
  'data de entrega escrita no teclado: grava uma vez, a data certa, e nunca a meio; Enter e o calendário também servem':T.focoData==='data_entrega'&&T.dataMeia===0&&T.dataAntes===0&&T.data.valor==='2026-10-10'&&q(T.data.e,'entregas').length===1&&q(T.data.e,'entregas')[0].c.data_entrega==='2026-10-10'&&T.dataEnter.length===2&&/^2026-(11-10|10-11)$/.test(T.dataEnter[1])&&T.dataCal.length===3&&T.dataCal[2]==='2026-10-19'&&!T.data.v.falta.includes('Data de entrega')&&T.data.v.falta.includes('Pagamento do cliente'),
  '«Cliente pagou» grava, sai do que falta e o foco fica no botão':T.pago.e.length===1&&T.pago.e[0].c.pago===true&&!T.pago.v.falta.includes('Pagamento do cliente')&&T.pago.foco==='pago',
  'tocar no que falta abre logo esse campo ou os documentos':T.biz.ecra==='edit'&&T.biz.id===201&&T.biz.foco==='ne-f-biz'&&T.docs.ecra==='detail'&&T.docs.rolou>50&&T.docs.topo!=null&&T.docs.topo>=-5&&T.docs.topo<200,
  'desistir, gravar e voltar atrás deixam na mesma lista, à mesma altura e com o mesmo negócio ao lado':[T.desistir,T.guardar.v,T.volta].every(x=>lst(x,'carteira')&&x.aberto&&x.tit==='Cliente Delta'&&Math.abs(x.scroll-T.lista0.scroll)<=2)&&T.lista0.scroll>50&&J(T.guardar.e)===J([['PATCH','baviera_control','201','B-55']])&&!T.guardar.v.falta.includes('Bizagi')&&T.desistir.falta.includes('Bizagi'),
  'a partir da página inteira: Editar volta à página, Guardar volta à secção do chefe e não ao «Hoje» do vendedor':T.detalhe.ecra==='detail'&&lst(T.guardar2,'carteira'),
  'apagar volta à lista, sem painel':T.apagar.del.includes('211')&&lst(T.apagar.v,'carteira')&&!T.apagar.v.aberto&&T.apagar.na===0,
  'fechar devolve o foco à linha; o comentário por acabar está lá quando se volta':!T.fechar.aberto&&/#101$/.test(T.fechar.foco)&&T.rascunho.caixa==='A meio',
  'Esc fecha primeiro o formulário aberto; a meio de um campo da lista não fecha nada':T.escForm.v.aberto&&T.escForm.n===0&&T.escCampo===true,
  'dois cliques do lado direito da lista também só abrem a página: o segundo não carrega no painel que apareceu':T.duplos.length===0&&T.duplosEsc===0,
  'dois cliques abrem a página inteira; voltar traz a lista com o painel':T.dois.ecra==='detail'&&T.dois.id===103&&lst(T.doisVolta,'funil')&&T.doisVolta.tit==='Cliente Gama',
  'o menu fecha o painel, na mesma secção e noutra':!T.menuMesma.aberto&&lst(T.menuMesma,'funil')&&!T.menuOutra.aberto&&lst(T.menuOutra,'home'),
  'teclado: Enter abre com o foco no título e Esc devolve-o à linha':T.enter.tit==='Cliente Beta'&&/pn-tit/.test(T.enter.foco)&&!T.enterEsc.aberto&&/#102$/.test(T.enterEsc.foco),
  'de 1240 a 2560: o painel encosta à direita, a toda a altura; nada cortado nem scroll lateral':T.larg.length===18&&T.larg.every(x=>!x.semPainel&&x.lado&&x.encosta&&x.alto&&x.pn>=340&&x.pn<=420&&!x.fora.length&&!x.cort.length),
  'acessibilidade (claro e escuro): axe sem violações com o painel aberto':T.a11y.length===4&&T.a11y.every(x=>!x.v.length&&x.n>=100),
  'janela estreita e telemóvel: a página inteira, como sempre; a lista volta à mesma altura':T.estreita.ecra==='detail'&&T.estreita.id===true&&lst(T.estreitaVolta.v,'carteira')&&T.estreitaVolta.s0>300&&Math.abs(T.estreitaVolta.v.scroll-T.estreitaVolta.s0)<=2&&T.tel.ecra==='detail'&&T.tel.id===101&&T.tel.pn===0,
  'Carteira: a lista antes do gráfico, à vista sem rolar':J(T.cart.t)===J(['Novas (MN+MD)','Usadas (MU)','Previsão de entregas'])&&T.cart.fim<T.cart.janela,
  'o vendedor não tem painel e a lista dele volta à altura em que estava':T.vend.ecra==='detail'&&T.vend.pn===0&&T.vendVolta.ecra==='list'&&T.vs0>200&&Math.abs(T.vendVolta.s-T.vs0)<=2,
  'sem erros JS nem perguntas':!erros.length&&dialogos.length===0};
 let falhas=0;for(const [k,val] of Object.entries(ok)){console.log((val?'✓ ':'✗ ')+k);if(!val)falhas++;}
 if(falhas&&!process.env.DEPURAR)console.log(erros.slice(0,5),'(DEPURAR=1 mostra os dados lidos)');
 console.log(falhas?`FALHOU (${falhas})`:'Painel ao lado correto');await b.close();srv.close();process.exit(falhas?1:0);})();
