// EOTs por tópicos (18/12/2026). Pedido do chefe: «reformular o design das EOTs, para todos os envolvidos, com o desenho mais clean do editar negócio por tópicos».
// Ficha da EOT: Resumo · Acompanhamento · Indicações e histórico · Dados do contrato, com os dados do contrato à vista (sem botão que abra e feche);
// fase e temperatura em botões que mudam no sítio (sem redesenhar a janela, com a contagem em «Guardar» e só o que mudou no PATCH); o que se escreve sobrevive a
// redesenhar; índice que salta e marca o tópico; o que cada perfil pode editar; telemóvel (folha por baixo, índice em barra presa, sem scroll de lado, 16 px);
// claro e escuro legíveis; páginas dos três perfis e Notificações com o mesmo desenho (cabeçalho, barra de filtros, cartões, nota que fica fechada e lembra-se). Dados fictícios.
const {chromium}=require('playwright');const {ligarAvisos}=require('./_avisos');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const PORTA=8802;
const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const ha=h=>new Date(Date.now()-h*3600e3).toISOString();const dia=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad'},v2:{id:'v2',nome:'Victor Valente',role:'vendedor',linha:'motorrad'},f1:{id:'f1',nome:'Filipa Financeira',role:'financeiro',linha:'motorrad'}};
const NOME_LONGO='Cliente Com Um Nome Extremamente Comprido Para Partir Qualquer Cabeçalho Teste Silva';
const E=(c,cli,mod,mat,fim,fase,resp,extra)=>Object.assign({contrato:c,tipo:'Leasing',cliente:cli,modelo:mod,matricula:mat,data_fim:dia(fim),fase,responsavel_id:resp,no_mapa:true,residual:5000,criado_em:ha(24*20),ultima_import:ha(2),origem:'mapa',fin_visto_em:null,fin_visto_por:null,fin_visto_nome:null},extra||{});
const base=()=>[
  E('4400123','JOÃO ÁVILA CONCEIÇÃO','R 1300 GS','CI-86-CJ',20,'Por contactar','v1',{nif:'123456789',vin:'WB10A1234ABC56789',produto:'BMW Select',contacto_nome:'Ana Contacto',telemovel:'912 345 678',telefone:'234 567 890',kms:'40000',prazo:48,prestacao:150.5,residual:5000,despesas:120,total:7200.75,
    seguro:'S',manutencao:'Sim',concessionario:'Caetano Baviera Aveiro',conc_resp:'Caetano Baviera Aveiro',vendedor_origem:'Vendedor X',temperatura:'Morno',proxima_acao:'Ligar na segunda',proxima_data:dia(3),notas:'Prefere de manhã'}),
  E('4400456','Maria Sousa Pacheco','F 900 R','AB-12-CD',60,'Contactado','v1',{fin_visto_em:ha(1),fin_visto_por:'f1',fin_visto_nome:'Filipa Financeira',telemovel:'+351 961 000 111'}),
  E('5500222','Ana Renovada','C 400 GT','AA-74-GS',30,'Renovado','v1'),
  E('6600333','Outro Vendedor Cliente','R 1250 RT','BB-33-CC',15,'Por contactar','v2'),
  E('7700444','Cliente Carteira Longe','R 1300 RT','CC-44-DD',500,'Por contactar',null),
  E('8800777',NOME_LONGO,'R 1250 GS Adventure Triple Black Edition Muito Longo','EE-55-FF',40,'Por contactar','v1',{telemovel:'913 222 111'})];
const HIST=()=>[
  {id:5,contrato:'4400123',tipo:'comentario',autor_id:'f1',autor_nome:'Filipa Financeira',autor_role:'financeiro',criado_em:ha(5),texto:'Propor adenda de 12 meses'},
  {id:4,contrato:'4400456',tipo:'comentario',autor_id:'v1',autor_nome:'Vera Vendas',autor_role:'vendedor',criado_em:ha(4),texto:'Pede nova simulação'},
  {id:3,contrato:'4400123',tipo:'alteracao',autor_id:'c1',autor_nome:'Chefe GPP',autor_role:'admin',criado_em:ha(30),campo:'fase',valor_antes:'Por contactar',valor_depois:'Contactado'},
  {id:1,contrato:'4400123',tipo:'sistema',autor_id:null,autor_nome:null,autor_role:null,criado_em:ha(24*20),campo:'prestacao',valor_antes:'140',valor_depois:'150.5'}];
const est={eot:base(),hist:HIST(),patches:[]};
const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];const q=k=>(u.match(new RegExp('[?&]'+k+'=eq\\.([^&]+)'))||[])[1];
  if(t==='profiles'){const id=q('id');const P=[PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem));return json(id?P.filter(p=>p.id===id):P);}
  if(t==='eot_contratos'&&m==='PATCH'){const body=JSON.parse(r.request().postData());est.patches.push({u:u.slice(u.indexOf('/rest/')),body});const row=est.eot.find(x=>x.contrato===q('contrato'));if(!row)return json([]);Object.assign(row,body);return json([row]);}
  if(t==='eot_contratos')return json(est.eot.map(x=>Object.assign({},x)));
  if(t==='eot_historico'&&m==='GET'){let L=est.hist.slice();const c=q('contrato');if(c)L=L.filter(h=>h.contrato===c);L.sort((a,b2)=>b2.id-a.id);if(/select=id(&|$)/.test(u))L=L.slice(0,1).map(h=>({id:h.id}));return json(L);}
  return json([]);};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[],alertas=[];const T={};
 const abrir=async(quem,o)=>{o=o||{};est.eot=base();est.hist=HIST();est.patches.length=0;
  const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1440,height:900},colorScheme:o.tema==='escuro'?'dark':'light',reducedMotion:'reduce'},o.movel?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await ctx.addInitScript(([t,tm])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);localStorage.removeItem('bm_fin_tab');}catch(e){}},[jwt(quem),o.tema||'claro']);
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));await ligarAvisos(p,alertas);
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1600);return {ctx,p};};
 const ecra=async(p,qual)=>{await p.evaluate(q=>{S.eotAberto=null;S.eotEd={};S.eoNotas={};
   if(q==='chefe'){S.screen='dashboard';S.gppSec='eots';}else if(q==='avisos-chefe'){S.screen='dashboard';S.gppSec='notificacoes';}else S.screen=q;render();},qual);await p.waitForTimeout(500);};
 const abrirFicha=async(p,c)=>{await p.evaluate(c=>eotAbrir(c),c);await p.waitForTimeout(700);};
 const chip=(k,v)=>`.eotm .eo-chip[data-k="${k}"][data-v="${v}"]`;
 const marcados=(p,k)=>p.evaluate(k=>[...document.querySelectorAll('.eotm .eo-chip[data-k="'+k+'"]')].filter(e=>e.getAttribute('aria-pressed')==='true').map(e=>e.dataset.v),k);
 const guardarTxt=p=>p.evaluate(()=>document.getElementById('eotm-guardar').textContent.replace(/\s+/g,' ').trim());
 const rolar=async(p,y)=>{await p.evaluate(y=>{document.querySelector('.eotm-body').scrollTop=y;},y);await p.waitForTimeout(250);};
 const ixEstado=p=>p.evaluate(()=>({on:[...document.querySelectorAll('.eotm .eo-ix.on')].map(x=>x.dataset.t),cur:[...document.querySelectorAll('.eotm .eo-ix[aria-current]')].map(x=>x.dataset.t),foco:document.activeElement&&document.activeElement.id}));
 const topoDe=(p,t)=>p.evaluate(t=>{const sc=document.querySelector('.eotm-body'),s=document.getElementById('eo-t-'+t);return Math.round(s.getBoundingClientRect().top-sc.getBoundingClientRect().top);},t);
 const estrutura=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s\u00a0]+/g,' ').trim():'';const sec=[...document.querySelectorAll('.eotm .eo-top')];const ix=[...document.querySelectorAll('.eotm .eo-ix')];
   return {topicos:sec.map(s=>s.dataset.t),nav:ix.map(x=>x.dataset.t),h2:sec.map(s=>t(s.querySelector('h2'))),navTxt:ix.map(t),h2ok:sec.every(s=>{const x=document.getElementById(s.getAttribute('aria-labelledby'));return !!x&&s.contains(x);}),
     ordem:!!(document.querySelector('.eotm .eo-main').compareDocumentPosition(document.querySelector('.eotm .eo-idx'))&Node.DOCUMENT_POSITION_FOLLOWING),
     antigo:document.querySelectorAll('.eotm-det,.eotm-sec,.eotm-kpis,.eotm-g,.eotm select[data-eotm="fase"],.eotm select[data-eotm="temperatura"]').length,
     titulo:t(document.querySelector('.eotm-tit')),sub:t(document.querySelector('.eotm-sub')),dlg:(document.querySelector('.eotm')||{getAttribute(){return null}}).getAttribute('aria-label'),modal:(document.querySelector('.eotm')||{getAttribute(){return null}}).getAttribute('aria-modal')};});
 const resumo=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s\u00a0]+/g,' ').trim():'';const m=[...document.querySelectorAll('#eo-t-resumo .eo-meta-i')];
   return {stats:[...document.querySelectorAll('#eo-t-resumo .eo-st')].map(t),fase:t(m[0]&&m[0].querySelector('.eo-meta-v')),resp:t(m[1]&&m[1].querySelector('.eo-meta-v')),contacto:t(m[2]&&m[2].querySelector('.eo-meta-v')),
     tel:[...document.querySelectorAll('#eo-t-resumo .eot-tel')].map(a=>a.getAttribute('href')),wa:[...document.querySelectorAll('#eo-t-resumo .wa-btn')].map(a=>a.getAttribute('href')),nota:t(document.querySelector('#eo-t-resumo .eotm-man'))};});
 const acomp=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s\u00a0]+/g,' ').trim():'';const sel=document.querySelector('#eo-t-acomp [data-eotm="responsavel_id"]');
   return {fase:[...document.querySelectorAll('#eo-t-acomp .eo-chip[data-k="fase"]')].map(b=>b.dataset.v+':'+b.getAttribute('aria-pressed')),temp:[...document.querySelectorAll('#eo-t-acomp .eo-chip[data-k="temperatura"]')].map(b=>b.dataset.v+':'+b.getAttribute('aria-pressed')),
     grupos:[...document.querySelectorAll('#eo-t-acomp [role="group"]')].map(g=>t(document.getElementById(g.getAttribute('aria-labelledby')))),resp:sel?{valor:sel.value,opcoes:[...sel.options].map(o=>t(o))}:null,
     respLer:t([...document.querySelectorAll('#eo-t-acomp .eo-f')].find(f=>/Responsável/.test(t(f.querySelector('.field-label'))))),campos:[...document.querySelectorAll('#eo-t-acomp [data-eotm]')].map(e=>e.dataset.eotm),
     negocio:t(document.querySelector('#eo-t-acomp .eo-acao .btn'))};});
 const dados=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s\u00a0]+/g,' ').trim():'';const g=document.querySelector('#eo-t-dados .eo-g');
   return {sub:[...document.querySelectorAll('#eo-t-dados .eo-sub')].map(t),campos:[...document.querySelectorAll('#eo-t-dados [data-eotm]')].map(e=>e.dataset.eotm),
     ligados:[...document.querySelectorAll('#eo-t-dados label.eo-f')].every(l=>!!l.querySelector('.field-label')&&!!l.querySelector('input,select,textarea')),nLer:document.querySelectorAll('#eo-t-dados .eo-ro').length,
     tag:t(document.querySelector('#eo-t-dados .eo-tag')),visivel:!!g&&g.getBoundingClientRect().height>20&&getComputedStyle(g).display!=='none',tel:[...document.querySelectorAll('#eo-t-dados .eot-tel')].map(a=>a.getAttribute('href'))};});
 const historico=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s\u00a0]+/g,' ').trim():'';
   return {itens:[...document.querySelectorAll('#eo-t-hist .eoth .eoh-it')].map(e=>e.className.replace('eoh-it ','')+'|'+t(e)),caixa:t(document.querySelector('#eo-t-hist .eoth').className?{textContent:document.querySelector('#eo-t-hist .eoth').className}:null),
     compor:!!document.getElementById('eotm-com'),nome:(document.getElementById('eotm-com')||{getAttribute(){return null}}).getAttribute('aria-label'),submeter:t(document.querySelector('#eo-t-hist [data-action="eotm-comentar"]')),anexo:!!document.getElementById('eot-img-file'),
     avisos:[...document.querySelectorAll('#eo-t-hist .eo-avisos > *')].map(t)};});
 const contraste=(p,sel)=>p.evaluate(sel=>{
   const parse=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
   const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
   const mix=(t,bt)=>({r:t.r*t.a+bt.r*(1-t.a),g:t.g*t.a+bt.g*(1-t.a),b:t.b*t.a+bt.b*(1-t.a),a:1});
   const bgDe=el=>{const L=[];let e=el;while(e&&e.nodeType===1){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0)L.push(c);if(c&&c.a>=1)break;e=e.parentElement;}let base={r:255,g:255,b:255,a:1};const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>=1)base=root;for(let i=L.length-1;i>=0;i--)base=mix(L[i],base);return base;};
   const ratio=(a,bb)=>{const x=lum(a),y=lum(bb);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
   return [...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length&&(e.textContent||'').trim()).map(e=>{const cs=getComputedStyle(e);const bg=bgDe(e);let fg=parse(cs.color);if(fg.a<1)fg=mix(fg,bg);
     return {t:((e.dataset&&(e.dataset.v||e.dataset.t))||e.className||e.tagName)+(e.classList.contains('on')?'*':''),r:Math.round(ratio(fg,bg)*100)/100};});},sel);
 const SEL_CTR='.eotm .eo-chip,.eotm .eo-ix,.eotm .eo-top-t,.eotm .eo-tag,.eotm .field-label,.eotm .eo-st span,.eotm .eo-st b,.eotm .eoh-d,.eotm .eoh-r,.eotm .eotm-sub,.eotm .eotm-tit,.eotm .eo-meta-v,.eotm .eo-sub';

 // ---------- chefe, computador, claro ----------
 const C=await abrir('c1');const p=C.p;
 await ecra(p,'chefe');
 await p.click('.eot-tbl tr[data-action="eot-abrir"][data-c="4400123"]');await p.waitForTimeout(700);
 T.estr=await estrutura(p);T.resumo=await resumo(p);T.acomp=await acomp(p);T.dados=await dados(p);T.hist=await historico(p);
 await p.screenshot({path:path.join(__dirname,'eot_topicos_chefe.png')});
 // índice: marca o primeiro no início, salta (foco no título), chega ao último, marca o do fim da página
 await rolar(p,0);T.ix0=await ixEstado(p);
 T.sticky=await (async()=>{await rolar(p,400);return p.evaluate(()=>{const sc=document.querySelector('.eotm-body').getBoundingClientRect(),i=document.querySelector('.eotm .eo-idx');const r=i.getBoundingClientRect();return {pos:getComputedStyle(i).position,topo:Math.round(r.top-sc.top),visivel:r.bottom<=sc.bottom&&r.top>=sc.top};});})();
 await rolar(p,0);await p.click('.eotm .eo-ix[data-t="hist"]');await p.waitForTimeout(450);T.ixHist=Object.assign(await ixEstado(p),{topo:await topoDe(p,'hist')});
 await p.click('.eotm .eo-ix[data-t="acomp"]');await p.waitForTimeout(450);T.ixAcomp=Object.assign(await ixEstado(p),{topo:await topoDe(p,'acomp')});
 // o salto do índice só rola o corpo da janela: a página de trás não se mexe, mesmo quando tem excesso (o scrollIntoView rodava-a e deixava um vazio por baixo do cabeçalho)
 await p.evaluate(()=>{const d=document.createElement('div');d.id='_excesso';d.style.cssText='position:absolute;top:0;left:0;width:2px;height:5000px;pointer-events:none';document.body.appendChild(d);});
 await p.evaluate(()=>{window.__siv=0;const o=Element.prototype.scrollIntoView;window.__sivO=o;Element.prototype.scrollIntoView=function(){window.__siv++;return o.apply(this,arguments);};});
 await rolar(p,0);await p.click('.eotm .eo-ix[data-t="dados"]');await p.waitForTimeout(450);
 T.paginaTras=await p.evaluate(()=>{const c=document.querySelector('#app .content');const r={janela:window.scrollY,raiz:document.scrollingElement.scrollTop,corpo:document.body.scrollTop,conteudo:c?c.scrollTop:0,excesso:document.documentElement.scrollHeight>innerHeight+1,siv:window.__siv};Element.prototype.scrollIntoView=window.__sivO;const d=document.getElementById('_excesso');if(d)d.remove();return r;});
 await rolar(p,0);
 await rolar(p,1e5);T.ixFim=await ixEstado(p);await rolar(p,0);T.ixInicio=await ixEstado(p);
 // fase e temperatura: botões que mudam no sítio
 await p.evaluate(()=>{document.getElementById('eo-t-acomp').scrollIntoView({block:'center'});});await p.waitForTimeout(250);
 await p.evaluate(()=>{const sc=document.querySelector('.eotm-body');sc._m='corpo';sc._y=sc.scrollTop;document.querySelector('.eotm .eo-chip[data-k="fase"][data-v="Contactado"]')._m='botao';});
 await p.click(chip('fase','Proposta'));await p.waitForTimeout(200);
 T.chipFase=await p.evaluate(()=>{const a=document.activeElement,sc=document.querySelector('.eotm-body');return {on:[...document.querySelectorAll('.eotm .eo-chip[data-k="fase"].on')].map(e=>e.dataset.v),mesmo:sc._m==='corpo'&&document.querySelector('.eotm .eo-chip[data-k="fase"][data-v="Contactado"]')._m==='botao',
   foco:a&&a.dataset?a.dataset.k+'='+a.dataset.v:'',salto:Math.abs(sc.scrollTop-sc._y)};});
 T.chipFase.marc=await marcados(p,'fase');T.chipFase.guardar=await guardarTxt(p);
 await p.click(chip('temperatura','Frio'));T.t1={marc:await marcados(p,'temperatura'),guardar:await guardarTxt(p)};           // Morno → Frio
 await p.click(chip('temperatura','Frio'));T.t2={marc:await marcados(p,'temperatura'),guardar:await guardarTxt(p)};           // tocar outra vez tira a temperatura
 await p.click(chip('temperatura','Morno'));T.t3={marc:await marcados(p,'temperatura'),guardar:await guardarTxt(p)};          // voltar ao que estava: já não conta
 await p.fill('.eotm [data-eotm="proxima_acao"]','Ligar ao cliente');await p.fill('.eotm [data-eotm="proxima_data"]','2027-01-05');await p.fill('.eotm [data-eotm="prestacao"]','160,25');
 await p.click(chip('temperatura','Quente'));
 await p.evaluate(()=>render());await p.waitForTimeout(300);      // a página redesenha-se (por exemplo, chega uma atualização): nada do que se escreveu se perde
 T.depois=await p.evaluate(()=>({fase:[...document.querySelectorAll('.eotm .eo-chip[data-k="fase"].on')].map(e=>e.dataset.v),temp:[...document.querySelectorAll('.eotm .eo-chip[data-k="temperatura"].on')].map(e=>e.dataset.v),acao:document.querySelector('.eotm [data-eotm="proxima_acao"]').value,
   data:document.querySelector('.eotm [data-eotm="proxima_data"]').value,prest:document.querySelector('.eotm [data-eotm="prestacao"]').value,guardar:document.getElementById('eotm-guardar').textContent.replace(/\s+/g,' ').trim()}));
 est.patches.length=0;await p.click('#eotm-guardar');await p.waitForTimeout(900);
 T.gravou={patches:est.patches.slice(),guardar:await guardarTxt(p),resumo:await resumo(p),linha:est.eot.find(x=>x.contrato==='4400123')};
 // o chefe escolhe o responsável (só ele)
 est.patches.length=0;await p.selectOption('.eotm [data-eotm="responsavel_id"]','v2');T.respContagem=await guardarTxt(p);await p.click('#eotm-guardar');await p.waitForTimeout(900);
 T.respGravou={patches:est.patches.slice(),resumo:await resumo(p)};
 await p.evaluate(()=>eotFechar(true));await p.waitForTimeout(300);T.fechou=await p.evaluate(()=>({aberta:S.eotAberto,janela:!!document.querySelector('.eotm')}));
 await C.ctx.close();

 // ---------- vendedor e financeiro: o que cada um pode editar ----------
 const V=await abrir('v1');const vp=V.p;await ecra(vp,'veot');
 await vp.click('.ve-card[data-c="4400123"]');await vp.waitForTimeout(700);
 T.v={estr:await estrutura(vp),resumo:await resumo(vp),acomp:await acomp(vp),dados:await dados(vp),hist:await historico(vp)};
 T.v.apagar=await vp.evaluate(()=>document.querySelectorAll('.eotm-foot .eotm-apagar').length);
 await vp.click(chip('fase','Contactado'));await vp.fill('.eotm [data-eotm="notas"]','Cliente pediu simulação');T.v.contagem=await guardarTxt(vp);
 est.patches.length=0;await vp.click('#eotm-guardar');await vp.waitForTimeout(900);T.v.patches=est.patches.slice();
 await V.ctx.close();
 const F=await abrir('f1');const fp=F.p;await ecra(fp,'financeiro');
 await fp.click('.fin-tbl tr[data-action="eot-abrir"][data-c="4400123"]');await fp.waitForTimeout(700);
 T.f={estr:await estrutura(fp),acomp:await acomp(fp),dados:await dados(fp),hist:await historico(fp)};
 T.f.apagar=await fp.evaluate(()=>document.querySelectorAll('.eotm-foot .eotm-apagar').length);
 await fp.fill('.eotm [data-eotm="cliente"]','João Ávila Conceição Lda');await fp.fill('.eotm [data-eotm="residual"]','4 500,50');T.f.contagem=await guardarTxt(fp);
 est.patches.length=0;await fp.click('#eotm-guardar');await fp.waitForTimeout(900);T.f.patches=est.patches.slice();
 await F.ctx.close();

 // ---------- claro e escuro: tudo legível com cada fase e temperatura marcadas ----------
 T.contraste={};
 for(const tema of ['claro','escuro']){const D=await abrir('c1',{tema});const dp=D.p;await abrirFicha(dp,'4400123');
  T.contraste[tema+' tema']=await dp.evaluate(()=>document.documentElement.getAttribute('data-theme')||'');
  for(const f of ['Por contactar','Contactado','Proposta','Renovado','Retomado','Adenda','Liquidado','Perdido']){await dp.click(chip('fase',f));await dp.waitForTimeout(120);T.contraste[tema+' '+f]=await contraste(dp,SEL_CTR);}
  for(const tp of ['Quente','Morno','Frio']){await dp.click(chip('temperatura',tp));await dp.waitForTimeout(120);T.contraste[tema+' '+tp]=await contraste(dp,SEL_CTR);}
  if(tema==='escuro')await dp.screenshot({path:path.join(__dirname,'eot_topicos_escuro.png')});
  await D.ctx.close();}

 // ---------- telemóvel (390 px) ----------
 const medMovel=p=>p.evaluate(()=>{const m=document.querySelector('.eotm'),sc=document.querySelector('.eotm-body'),ix=document.querySelector('.eotm .eo-idx'),r=m.getBoundingClientRect();
   const campos=[...document.querySelectorAll('.eotm input:not([type=hidden]):not([type=file]),.eotm select,.eotm textarea')];const tit=document.querySelector('.eotm-tit'),sub=document.querySelector('.eotm-sub'),h=document.querySelector('.eotm-h');
   const ixr=ix.getBoundingClientRect(),scr=sc.getBoundingClientRect();
   return {folha:{esq:Math.round(r.left),larg:Math.round(r.width),fundo:Math.round(r.bottom),alto:Math.round(r.height),vh:innerHeight,vw:innerWidth},semScroll:document.documentElement.scrollWidth<=innerWidth+1&&sc.scrollWidth<=sc.clientWidth+1&&m.scrollWidth<=m.clientWidth+1,
     pos:getComputedStyle(ix).position,dir:getComputedStyle(ix).flexDirection,ox:getComputedStyle(ix).overflowX,barraTopo:Math.round(ixr.top-scr.top),campo16:Math.min.apply(null,campos.map(e=>parseFloat(getComputedStyle(e).fontSize))),
     chipAlt:Math.min.apply(null,[...document.querySelectorAll('.eotm .eo-chip')].map(e=>Math.round(e.getBoundingClientRect().height))),ixAlt:Math.min.apply(null,[...ix.querySelectorAll('.eo-ix')].map(e=>Math.round(e.getBoundingClientRect().height))),
     titulo:{corta:tit.scrollWidth>tit.clientWidth,n:Math.round(tit.getBoundingClientRect().width),h:Math.round(h.getBoundingClientRect().width),sub:Math.round(sub.getBoundingClientRect().width)},
     botoes:[...document.querySelectorAll('.eotm-foot .btn')].map(e=>Math.round(e.getBoundingClientRect().height)),rodape:document.querySelector('.eotm-foot').getBoundingClientRect().bottom<=innerHeight+1,coarse:matchMedia('(pointer:coarse)').matches,
     umaColuna:[...document.querySelectorAll('#eo-t-acomp .eo-f')].filter(e=>e.getBoundingClientRect().width<(document.querySelector('#eo-t-acomp .eo-top-b').clientWidth-28)*0.9).length};});
 T.movel={};
 for(const [quem,tema] of [['c1','claro'],['c1','escuro'],['v1','claro']]){
  const M=await abrir(quem,{vp:{width:390,height:844},movel:true,tema});const mp=M.p;await abrirFicha(mp,'8800777');
  const r={med:await medMovel(mp),estr:await estrutura(mp)};
  await rolar(mp,600);r.preso=await mp.evaluate(()=>{const sc=document.querySelector('.eotm-body').getBoundingClientRect(),i=document.querySelector('.eotm .eo-idx').getBoundingClientRect();return Math.round(i.top-sc.top);});
  await rolar(mp,1e5);r.fim=await mp.evaluate(()=>{const ix=document.querySelector('.eotm .eo-idx');const on=ix.querySelector('.eo-ix.on');const a=ix.getBoundingClientRect(),o=on.getBoundingClientRect();return {on:on.dataset.t,visivel:o.left>=a.left-1&&o.right<=a.right+1,scrollLeft:Math.round(ix.scrollLeft)};});
  await rolar(mp,0);r.inicio=await mp.evaluate(()=>{const ix=document.querySelector('.eotm .eo-idx');return {on:[...ix.querySelectorAll('.eo-ix.on')].map(x=>x.dataset.t).join(),scrollLeft:Math.round(ix.scrollLeft)};});
  await mp.click('.eotm .eo-ix[data-t="hist"]');await mp.waitForTimeout(450);
  r.salto=await mp.evaluate(()=>{const i=document.querySelector('.eotm .eo-idx').getBoundingClientRect(),s=document.getElementById('eo-t-hist').getBoundingClientRect(),on=document.querySelector('.eotm .eo-ix.on'),o=on.getBoundingClientRect();return {abaixoDaBarra:Math.round(s.top-i.bottom),on:on.dataset.t,visivel:o.left>=i.left-1&&o.right<=i.right+1,foco:document.activeElement&&document.activeElement.id};});
  r.larguraFim=await medMovel(mp);
  if(quem==='c1'&&tema==='claro'){await rolar(mp,0);await mp.screenshot({path:path.join(__dirname,'eot_topicos_movel.png')});}
  T.movel[quem+'-'+tema]=r;await M.ctx.close();}

 // ---------- páginas: vendedor, financeiro, chefe e Notificações ----------
 const pagina=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s\u00a0]+/g,' ').trim():'';const pg=document.querySelector('#app .eo-page');
   const nota=document.querySelector('#app details.eo-nota');const par=pg&&pg.parentElement,cs=par&&getComputedStyle(par);
   return {pagina:!!pg,cheia:!!pg&&Math.abs(pg.getBoundingClientRect().width-(par.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)))<=2,h2:[...document.querySelectorAll('#app .eo-page h2')].map(t),sub:t(document.querySelector('#app .eo-h-s')),botoes:[...document.querySelectorAll('#app .eo-head .btn')].map(t),
     barra:!!document.querySelector('#app .eo-bar'),busca:!!document.querySelector('#app .eo-bar #eot-q'),chips:[...document.querySelectorAll('#app .eo-bar .ve-mes,#app .eo-bar .vchip')].map(t),selects:document.querySelectorAll('#app .eo-bar select').length,
     cartoes:[...document.querySelectorAll('#app .eo-top .eo-top-t')].map(t),kpis:[...document.querySelectorAll('#app .kpi-strip .kpi-c,#app .lc-cards .mg-card')].length,
     lista:document.querySelectorAll('#app .eo-lista .ve-card').length,linhas:document.querySelectorAll('#app .fin-tbl tbody tr,#app .eot-tbl tbody tr').length,notif:document.querySelectorAll('#app .nt-row').length,equipa:document.querySelectorAll('#app .nt-eqr').length,
     nota:nota?{id:nota.dataset.nota,aberta:nota.open,titulo:t(nota.querySelector('summary'))}:null,notas:document.querySelectorAll('#app details.eo-nota').length,
     semScroll:document.documentElement.scrollWidth<=innerWidth+1&&(document.querySelector('#app .content')||document.documentElement).scrollWidth<=(document.querySelector('#app .content')||document.documentElement).clientWidth+1,
     margens:pg?Math.round(pg.getBoundingClientRect().left):null,larg:pg?Math.round(pg.getBoundingClientRect().width):null,antigo:document.querySelectorAll('#app .nt-pad,#app .eot-busca.ve,#app .eot-busca.fin').length};});
 T.pag={};
 const PV=await abrir('v1');const pv=PV.p;
 await ecra(pv,'veot');T.pag.vendedor=await pagina(pv);
 await pv.click('#app details.eo-nota summary');await pv.waitForTimeout(150);T.pag.vNotaAberta={aberta:await pv.evaluate(()=>document.querySelector('#app details.eo-nota').open),guardada:await pv.evaluate(()=>!!(S.eoNotas&&S.eoNotas.veot))};
 await pv.evaluate(()=>render());await pv.waitForTimeout(200);T.pag.vNotaRender=await pv.evaluate(()=>document.querySelector('#app details.eo-nota').open);
 await pv.click('#app details.eo-nota summary');await pv.waitForTimeout(150);T.pag.vNotaFechada=await pv.evaluate(()=>!document.querySelector('#app details.eo-nota').open&&!(S.eoNotas&&S.eoNotas.veot));
 await ecra(pv,'vnotif');T.pag.vAvisos=await pagina(pv);
 await pv.screenshot({path:path.join(__dirname,'eot_topicos_vendedor.png')});await PV.ctx.close();
 const PF=await abrir('f1');const pf=PF.p;
 await ecra(pf,'financeiro');T.pag.financeiro=await pagina(pf);await pf.screenshot({path:path.join(__dirname,'eot_topicos_financeiro.png')});
 await ecra(pf,'notificacoes');T.pag.fAvisos=await pagina(pf);await PF.ctx.close();
 const PC=await abrir('c1');const pc=PC.p;
 await ecra(pc,'chefe');T.pag.chefe=await pagina(pc);T.pag.chefeDist=await pc.evaluate(()=>({n:document.querySelectorAll('#app .eo-dist').length,tit:(document.querySelector('#app .eo-dist .eo-top-t')||{textContent:''}).textContent.trim(),res:(document.querySelector('#app .eo-dist .eotd-res')||{textContent:''}).textContent.replace(/\s+/g,' ').trim()}));
 await pc.screenshot({path:path.join(__dirname,'eot_topicos_chefe_pagina.png')});
 await ecra(pc,'avisos-chefe');T.pag.cAvisos=await pagina(pc);await PC.ctx.close();
 // as mesmas páginas no telemóvel: sem scroll de lado
 T.pagMovel={};
 for(const [quem,qual] of [['v1','veot'],['v1','vnotif'],['f1','financeiro'],['f1','notificacoes'],['c1','chefe'],['c1','avisos-chefe']]){const M=await abrir(quem,{vp:{width:390,height:844},movel:true});await ecra(M.p,qual);
  T.pagMovel[quem+'/'+qual]=await pagina(M.p);if(quem==='c1'&&qual==='chefe')await M.p.screenshot({path:path.join(__dirname,'eot_topicos_chefe_movel.png')});await M.ctx.close();}

 console.log(JSON.stringify(Object.assign(T,{erros,alertas}),null,1));
 const ctr=(L,min)=>L.length>20&&L.every(x=>x.r>=min);
 const FASES='Por contactar,Contactado,Proposta,Renovado,Retomado,Adenda,Liquidado,Perdido';
 const COLUNAS_ADMIN='cliente,nif,contacto_nome,telemovel,telefone,tipo,produto,modelo,matricula,vin,kms,data_fim,prazo,prestacao,residual,despesas,total,seguro,manutencao,no_mapa,concessionario,conc_resp,vendedor_origem';
 const chaves=x=>Object.keys(x.body).sort().join();
 const movel=(f)=>Object.values(T.movel).every(f);
 const ok={
  'ficha: quatro tópicos pela ordem de trabalho, índice com os mesmos nomes e cada cartão ligado ao seu título; janela com nome':T.estr.topicos.join()==='resumo,acomp,hist,dados'&&T.estr.nav.join()==='resumo,acomp,hist,dados'&&T.estr.h2.join()==='Resumo,Acompanhamento,Indicações e histórico,Dados do contrato'&&T.estr.navTxt.join()===T.estr.h2.join()&&T.estr.h2ok&&T.estr.dlg==='EOT 4400123'&&T.estr.modal==='true',
  'ficha: o título é o cliente e a linha de baixo diz o contrato, a mota, a matrícula e o fim; sem o desenho antigo (secção «Dados do contrato» que abre e fecha, listas de fase e temperatura)':T.estr.titulo==='JOÃO ÁVILA CONCEIÇÃO'&&/^EOT 4400123 · R 1300 GS · CI-86-CJ · fim \d{2}\/\d{2}\/\d{4}/.test(T.estr.sub)&&T.estr.antigo===0,
  'ficha: no teclado os campos vêm antes do índice':T.estr.ordem,
  'Resumo: prestação, residual e total à vista; fase, responsável e contacto (nome, telefones, WhatsApp só no telemóvel)':T.resumo.stats.length===3&&/^Prestação\s*150,5/.test(T.resumo.stats[0])&&/^Valor residual\s*5\D?000,00/.test(T.resumo.stats[1])&&/^Total a pagar\s*7\D?200,75/.test(T.resumo.stats[2])&&T.resumo.fase==='Por contactar'&&T.resumo.resp==='Vera Vendas'&&/Ana Contacto/.test(T.resumo.contacto)&&T.resumo.tel.join()==='tel:912345678,tel:234567890'&&T.resumo.wa.length===1&&/wa\.me\/351912345678/.test(T.resumo.wa[0]),
  'Acompanhamento (chefe): oito fases e três temperaturas em botões com estado, em grupos com nome; responsável com os vendedores; próxima ação, data e notas':T.acomp.fase.map(x=>x.split(':')[0]).join()===FASES&&T.acomp.fase.filter(x=>/:true$/.test(x)).join()==='Por contactar:true'&&T.acomp.temp.join()==='Quente:false,Morno:true,Frio:false'&&T.acomp.grupos.join()==='Fase,Temperatura'&&!!T.acomp.resp&&T.acomp.resp.valor==='v1'&&T.acomp.resp.opcoes.join()==='— por atribuir —,Vera Vendas,Victor Valente'&&T.acomp.campos.join()==='responsavel_id,proxima_acao,proxima_data,notas'&&/Criar negócio no funil/.test(T.acomp.negocio),
  'Dados do contrato: à vista, em quatro blocos, todos os campos do chefe com etiqueta ligada ao campo (nif, vin e produto quando existem)':T.dados.visivel&&T.dados.sub.join()==='Cliente e contacto,Mota e produto,Valores e prazos,Seguro e concessionário'&&T.dados.campos.join()===COLUNAS_ADMIN&&T.dados.ligados&&T.dados.tag==='',
  'Indicações e histórico: avisos, caixa de indicação com nome e Submeter, anexar imagem e a linha do tempo (indicação, alteração e importação)':T.hist.compor&&T.hist.nome==='Nova indicação'&&T.hist.submeter==='Submeter'&&T.hist.anexo&&T.hist.itens.length===3&&/^comentario\|.*Filipa Financeira.*Financeiro.*Propor adenda de 12 meses/.test(T.hist.itens[0])&&/^alteracao\|.*Chefe GPP.*alterou Fase: Por contactar → Contactado/.test(T.hist.itens[1])&&/^sistema\|.*Importação do mapa.*alterou Prestação/.test(T.hist.itens[2]),
  'índice: marca o primeiro tópico no início, fica preso a rolar, leva ao tópico pedido (com o foco no título) e marca o último no fim da página':T.ix0.on.join()==='resumo'&&T.ix0.cur.join()==='resumo'&&T.sticky.pos==='sticky'&&T.sticky.visivel&&T.sticky.topo>=0&&T.sticky.topo<=24&&T.ixHist.on.join()==='hist'&&T.ixHist.cur.join()==='hist'&&T.ixHist.foco==='eo-h-hist'&&T.ixHist.topo>=0&&T.ixHist.topo<=40&&T.ixAcomp.on.join()==='acomp'&&T.ixAcomp.foco==='eo-h-acomp'&&T.ixFim.on.join()==='dados'&&T.ixInicio.on.join()==='resumo',
  'índice: o salto rola só o corpo da janela, sem scrollIntoView (que roda também a página de trás, onde a plataforma tem excesso), e a página de trás não se mexe':T.paginaTras.excesso&&T.paginaTras.siv===0&&T.paginaTras.janela===0&&T.paginaTras.raiz===0&&T.paginaTras.corpo===0&&T.paginaTras.conteudo===0,
  'fase: escolher um botão marca-o, mantém a janela (mesmos elementos, o foco no botão, a página não salta) e «Guardar» conta':T.chipFase.marc.join()==='Proposta'&&T.chipFase.on.join()==='Proposta'&&T.chipFase.mesmo&&T.chipFase.foco==='fase=Proposta'&&T.chipFase.salto<=2&&T.chipFase.guardar==='Guardar (1)',
  'temperatura: muda no sítio, voltar a tocar tira-a, e repor o valor de antes tira-a da contagem':T.t1.marc.join()==='Frio'&&T.t1.guardar==='Guardar (2)'&&T.t2.marc.length===0&&T.t2.guardar==='Guardar (2)'&&T.t3.marc.join()==='Morno'&&T.t3.guardar==='Guardar (1)',
  'o que se escreve sobrevive a um redesenho da página (botões, texto, números)':T.depois.fase.join()==='Proposta'&&T.depois.temp.join()==='Quente'&&T.depois.acao==='Ligar ao cliente'&&T.depois.data==='2027-01-05'&&T.depois.prest==='160,25'&&T.depois.guardar==='Guardar (5)',
  'Guardar: um só PATCH ao contrato certo, só com o que mudou (números à portuguesa), sem contagem depois e com o Resumo já atualizado':T.gravou.patches.length===1&&/eot_contratos\?contrato=eq\.4400123$/.test(T.gravou.patches[0].u)&&chaves(T.gravou.patches[0])==='fase,prestacao,proxima_acao,proxima_data,temperatura,updated_at'&&T.gravou.patches[0].body.fase==='Proposta'&&T.gravou.patches[0].body.temperatura==='Quente'&&T.gravou.patches[0].body.prestacao===160.25&&T.gravou.patches[0].body.proxima_acao==='Ligar ao cliente'&&T.gravou.patches[0].body.proxima_data==='2027-01-05'&&T.gravou.guardar==='Guardar'&&T.gravou.resumo.fase==='Proposta'&&/^Prestação\s*160,25/.test(T.gravou.resumo.stats[0]),
  'o chefe escolhe o responsável: conta, grava só isso e o Resumo mostra o novo':T.respContagem==='Guardar (1)'&&T.respGravou.patches.length===1&&chaves(T.respGravou.patches[0])==='responsavel_id,updated_at'&&T.respGravou.patches[0].body.responsavel_id==='v2'&&T.respGravou.resumo.resp==='Victor Valente',
  'fechar: a janela sai':T.fechou.aberta===null&&!T.fechou.janela,
  'vendedor: mesmos tópicos; fase, temperatura, próxima ação, data e notas editáveis; responsável e dados do contrato só de leitura («Só leitura») e sem Apagar':T.v.estr.topicos.join()==='resumo,acomp,hist,dados'&&!T.v.acomp.resp&&/Vera Vendas/.test(T.v.acomp.respLer)&&T.v.acomp.campos.join()==='proxima_acao,proxima_data,notas'&&T.v.acomp.fase.length===8&&T.v.dados.campos.length===0&&T.v.dados.nLer>=20&&T.v.dados.tag==='Só leitura'&&T.v.dados.visivel&&T.v.dados.tel.join()==='tel:912345678,tel:234567890'&&T.v.apagar===0&&/Criar negócio no funil/.test(T.v.acomp.negocio),
  'vendedor: vê o aviso da indicação dos financeiros no tópico das Indicações e grava só o que pode (fase e notas)':T.v.hist.avisos.length>=1&&T.v.contagem==='Guardar (2)'&&T.v.patches.length===1&&chaves(T.v.patches[0])==='fase,notas,updated_at'&&T.v.patches[0].body.fase==='Contactado'&&T.v.patches[0].body.notas==='Cliente pediu simulação',
  'financeiro: edita os dados do contrato (não o responsável), não tem «Criar negócio» nem Apagar, e grava só o que mudou':T.f.dados.campos.join()===COLUNAS_ADMIN&&T.f.dados.tag===''&&!T.f.acomp.resp&&/Vera Vendas/.test(T.f.acomp.respLer)&&T.f.acomp.negocio===''&&T.f.apagar===0&&T.f.contagem==='Guardar (2)'&&T.f.patches.length===1&&chaves(T.f.patches[0])==='cliente,residual,updated_at'&&T.f.patches[0].body.cliente==='João Ávila Conceição Lda'&&T.f.patches[0].body.residual===4500.5,
  'financeiro: o aviso «Dar como tratado» e a indicação dos vendedores estão no tópico das Indicações':T.f.hist.avisos.length>=1,
  'claro: com cada fase e temperatura marcadas, tudo legível (4,5:1)':T.contraste['claro tema']!=='dark'&&Object.entries(T.contraste).filter(([k])=>/^claro /.test(k)&&!/tema$/.test(k)).every(([k,L])=>ctr(L,4.5)),
  'escuro: com cada fase e temperatura marcadas, tudo legível (4,5:1)':T.contraste['escuro tema']==='dark'&&Object.entries(T.contraste).filter(([k])=>/^escuro /.test(k)&&!/tema$/.test(k)).every(([k,L])=>ctr(L,4.5)),
  'telemóvel: a ficha é uma folha por baixo (largura toda, encostada ao fundo), sem scroll de lado, índice em barra presa por cima, campos a 16 px e botões de 44 px':movel(r=>r.med.folha.esq===0&&r.med.folha.larg===r.med.folha.vw&&Math.abs(r.med.folha.fundo-r.med.folha.vh)<=1&&r.med.folha.alto<=r.med.folha.vh&&r.med.semScroll&&r.med.pos==='sticky'&&r.med.dir==='row'&&r.med.ox==='auto'&&r.med.barraTopo>=0&&r.med.barraTopo<=2&&r.preso>=0&&r.preso<=2&&r.med.coarse&&r.med.campo16>=16&&r.med.chipAlt>=44&&r.med.ixAlt>=38&&r.med.botoes.every(h=>h>=40)&&r.larguraFim.semScroll),
  'telemóvel: nome e mota compridos quebram em linhas sem partir o cabeçalho nem empurrar o rodapé para fora; o salto do índice não fica por baixo da barra e o botão marcado está à vista; no fim o último tópico está à vista na barra':movel(r=>r.med.titulo.n<=r.med.titulo.h&&r.med.titulo.sub<=r.med.titulo.h&&r.med.rodape&&r.salto.abaixoDaBarra>=-2&&r.salto.on==='hist'&&r.salto.visivel&&r.salto.foco==='eo-h-hist'&&r.fim.on==='dados'&&r.fim.visivel&&r.fim.scrollLeft>0&&r.inicio.on==='resumo'&&r.inicio.scrollLeft===0),
  'vendedor (computador): página à largura toda do ecrã (sem coluna fixa de 1000 px), com barra de pesquisa e filtros, cartão Contratos com a lista, e a nota explicativa fechada':T.pag.vendedor.pagina&&T.pag.vendedor.cheia&&T.pag.vendedor.busca&&T.pag.vendedor.chips.length>=3&&T.pag.vendedor.cartoes.join()==='Contratos'&&T.pag.vendedor.lista===3&&T.pag.vendedor.notas===1&&T.pag.vendedor.nota.id==='veot'&&!T.pag.vendedor.nota.aberta&&T.pag.vendedor.antigo===0,
  'a nota explicativa abre, lembra-se de estar aberta quando a página se redesenha e fecha':T.pag.vNotaAberta.aberta&&T.pag.vNotaAberta.guardada&&T.pag.vNotaRender&&T.pag.vNotaFechada,
  'financeiro (computador): página à largura toda do ecrã, cabeçalho, quatro números, barra com pesquisa, separadores e filtros, tabela em cartão e nota fechada':T.pag.financeiro.pagina&&T.pag.financeiro.cheia&&/BMW Motorrad · Aveiro/.test(T.pag.financeiro.h2.join())&&T.pag.financeiro.kpis===4&&T.pag.financeiro.busca&&T.pag.financeiro.chips.length===3&&T.pag.financeiro.selects===4&&T.pag.financeiro.linhas>=1&&T.pag.financeiro.notas===1&&!T.pag.financeiro.nota.aberta,
  'chefe (computador): página à largura toda do ecrã, cabeçalho com o carregar mapa, seis números, distribuição por vendedor em cartão, filtros, tabela e nota fechada':T.pag.chefe.pagina&&T.pag.chefe.cheia&&T.pag.chefe.h2[0]==='EOTs · contratos a terminar'&&/BMW Motorrad · Aveiro/.test(T.pag.chefe.sub)&&T.pag.chefe.botoes.some(x=>/Carregar mapa/.test(x))&&T.pag.chefe.botoes.some(x=>/Contrato à mão/.test(x))&&T.pag.chefe.kpis===6&&T.pag.chefeDist.n===1&&T.pag.chefeDist.tit==='Distribuição por vendedor'&&T.pag.chefe.selects>=5&&T.pag.chefe.linhas>=1&&T.pag.chefe.notas===1&&!T.pag.chefe.nota.aberta,
  'Notificações (vendedor, financeiro e chefe): mesma página, à largura toda do ecrã, e cartões; o chefe vê também a equipa à espera de resposta; a pesquisa só nos dois primeiros':T.pag.vAvisos.pagina&&T.pag.vAvisos.cartoes.join()==='Por responder'&&T.pag.vAvisos.notif===1&&T.pag.vAvisos.busca&&T.pag.fAvisos.pagina&&T.pag.fAvisos.cartoes.join()==='Por responder'&&T.pag.fAvisos.notif===1&&T.pag.fAvisos.busca&&T.pag.cAvisos.pagina&&T.pag.cAvisos.cartoes.join()==='Por responder,Equipa · à espera de resposta'&&T.pag.cAvisos.equipa>=1&&!T.pag.cAvisos.busca&&[T.pag.vAvisos,T.pag.fAvisos,T.pag.cAvisos].every(x=>x.antigo===0&&x.cheia),
  'telemóvel: as páginas das EOTs (três perfis e Notificações) cabem no ecrã, sem scroll de lado':Object.values(T.pagMovel).length===6&&Object.values(T.pagMovel).every(x=>x.pagina&&x.semScroll&&x.larg<=390&&x.margens>=0),
  'sem erros JS nem avisos de erro':erros.length===0&&alertas.length===0};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 console.log(f?`FALHOU (${f})`:'EOTs por tópicos corretas');await b.close();srv.close();process.exit(f?1:0);})();
