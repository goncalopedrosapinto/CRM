// Editar negócio por tópicos (18/12/2026). Pedido do chefe: «refazer o visual de quando clicamos no editar de um negócio, muito confuso; manter por tópicos».
// Verifica: cada campo no seu tópico (nenhum perdido ou repetido, e um campo novo que ainda não tenha tópico aparece em «Outros campos»), fase e tipo em
// botões com as mesmas sugestões do seletor antigo, o que se escreve não se perde (nem ao mudar de fase, nem ao ir à ficha de margem e voltar), a gravação
// envia o escrito (o vendedor nunca envia a nota do chefe), índice que salta e marca o tópico, barra presa no telemóvel, sem scroll de lado a 390 px,
// letra mínima, campos com nome, botões legíveis no modo escuro, erro à vista e teclado. Dados fictícios.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PORTA=8800;
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':(f.endsWith('.json')?'application/json':'application/octet-stream')});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vendedor Um',role:'vendedor',linha:'motorrad'}};
const h=new Date();const iso=d=>d.toISOString().slice(0,10);const dias=n=>{const x=new Date(h);x.setDate(x.getDate()+n);return iso(x);};
const ym=`${h.getFullYear()}/${String(h.getMonth()+1).padStart(2,'0')}`;
const COLS={sinal:null,sinal_forma:null,retoma_ano:null,retoma_kms:null,retoma_cor:null,retoma_data_matricula:null,retoma_valor:null,retoma_valor_comercio:null,data_nascimento:null,decl_circ:null};
const R=(id,st,extra)=>Object.assign({id,vendedor_id:'v1',status:st,type:'MN',id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',neg:dias(-20),mes1:ym,pvp:21000,enc:'90000'+id,chas:'CH'+id,biz:'B'+id,obs:'',obs_gestor:'',updated_at:new Date().toISOString(),status_updated_at:dias(-1)+'T10:00:00Z',alert_date:dias(5)},COLS,extra||{});
const NOME_LONGO='Cliente Com Um Nome Extremamente Comprido Para Partir Qualquer Cabeçalho Teste Silva';
const base=()=>[
  R(1,'Quente',{id_cliente:'Joaquim Manuel Teste Silva',contacto:'912 345 678',email:'joaquim@exemplo.pt',nif:'123456789',morada:'Rua de Teste 10',local:'3800-100',cc:'12345678 9ZZ1',profile:'Particular',origin:'Lead',lead_webapp:'L-1001',campanha:'P6 08/26',fin:'PP',retoma:'Não',obs:'Quer ver a cor azul',obs_gestor:'Nota privada do chefe',flag_rgpd:true}),
  R(2,'Carteira',{id_cliente:'Maria Retoma Teste',retoma:'Sim',retoma_modelo:'Honda NC750X',retoma_mat:'11-AA-22',retoma_ano:'2019',retoma_kms:'31000',retoma_cor:'Cinza',retoma_valor:6000,retoma_valor_comercio:5200,sinal:500,sinal_forma:'MB',col_198:dias(-5)}),
  R(3,'Retail',{id_cliente:'Rui Usada Teste',type:'MU',stock_id:31,mat:'AA-11-BB',col_298:dias(-2)}),
  R(4,'Perdido',{id_cliente:'Paula Perdida Teste',motivo_perda:'Preço',recontactar_em:dias(150),alert_date:null}),
  R(5,'Adiado',{id_cliente:'Nuno Adiado Teste',recontactar_em:dias(60),alert_date:null}),
  R(6,'Frio',{id_cliente:NOME_LONGO,model:'R 1250 GS Adventure Triple Black Edition Muito Longo',version:'Especial'})];
const est={recs:base(),stock:[{id:31,modelo:'F 900 R',matricula:'AA-11-BB',categoria:'usada',estado:'Disponível',data_rececao:dias(-30),valor_entrada:7000,valor_anunciado:8500,created_at:new Date().toISOString(),updated_at:new Date().toISOString()},
  {id:32,modelo:'C 400 X',matricula:'EE-33-FF',categoria:'usada',estado:'Disponível',data_rececao:dias(-10),valor_entrada:4000,valor_anunciado:5500,created_at:new Date().toISOString(),updated_at:new Date().toISOString()},
  {id:33,modelo:'R 1300 GS',matricula:'DD-44-GG',categoria:'demo',estado:'Disponível',data_rececao:dias(-5),created_at:new Date().toISOString(),updated_at:new Date().toISOString()}],escritas:[]};
const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control'){if(m==='GET')return json(quem==='c1'?est.recs:est.recs.filter(x=>x.vendedor_id===quem));
    const b=JSON.parse(r.request().postData()||'{}');est.escritas.push([m,u,b]);if(m==='POST'){const n=Object.assign({id:900+est.escritas.length,vendedor_id:quem},COLS,b);est.recs.push(n);return json([n],201);}return json([b]);}
  if(t==='stock_usadas'||t==='stock_usadas_publico')return json(est.stock);
  return json([]);};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[],dialogos=[];const T={};
 const abrir=async(quem,o)=>{o=o||{};const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1440,height:900},colorScheme:o.tema==='escuro'?'dark':'light'},o.movel?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{},o.reduzir?{reducedMotion:'reduce'}:{}));
  await ctx.addInitScript(([t,tm])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);}catch(e){}},[jwt(quem),o.tema||'claro']);
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));p.on('dialog',d=>{dialogos.push(d.message());d.dismiss().catch(()=>{});});
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1500);return {ctx,p};};
 const editar=async(p,id)=>{await p.evaluate(id=>{const r=S.records.find(x=>x.id===id);S.fmNeg=null;S.formCompleto=false;setState({selected:r,form:recordToForm(r),screen:'edit',error:''});},id);await p.waitForTimeout(500);};
 const novo=async p=>{await p.evaluate(()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:emptyForm(),screen:'edit',error:''});});await p.waitForTimeout(300);};
 const chip=(k,v)=>`#app .ne-chip[data-k="${k}"][data-v="${v}"]`;
 const marcado=(p,k)=>p.evaluate(k=>[...document.querySelectorAll('#app .ne-chip[data-k="'+k+'"]')].filter(e=>e.getAttribute('aria-pressed')==='true').map(e=>e.dataset.v),k);
 const topo=p=>p.evaluate(()=>document.querySelector('#app .content').scrollTop);
 const rolar=async(p,y)=>{await p.evaluate(y=>{document.querySelector('#app .content').scrollTop=y;},y);await p.waitForTimeout(250);};
 const estrutura=p=>p.evaluate(()=>{
   const sec=[...document.querySelectorAll('#app .ne-top')];const campos=[...document.querySelectorAll('#app .ne [data-field]')];const ks=campos.map(e=>e.dataset.field);
   const onde={};campos.forEach(e=>{onde[e.dataset.field]=(e.closest('.ne-top')||{dataset:{}}).dataset.t;});
   const falta=ALL_FIELDS.filter(fd=>campoVisivel(fd)).filter(fd=>{
     if(fd.k==='status'||fd.k==='type'||fd.k==='status_mota')return !document.querySelector('#app .ne-chip[data-k="'+fd.k+'"]');
     if(fd.k==='obs_gestor'&&!isAdmin())return !document.querySelector('#app .obs-chefe-ro');
     return !document.querySelector('#app .ne [data-field="'+fd.k+'"]');}).map(fd=>fd.k);
   return {topicos:sec.map(s=>s.dataset.t),nav:[...document.querySelectorAll('#app .ne-ix')].map(x=>x.dataset.t),h2:sec.map(s=>s.querySelector('h2').textContent.trim()),
     h2ok:sec.every(s=>{const x=document.getElementById(s.getAttribute('aria-labelledby'));return !!x&&s.contains(x);}),onde,dup:ks.filter((k,i)=>ks.indexOf(k)!==i),falta,n:ks.length};});
 const semNome=p=>p.evaluate(()=>[...document.querySelectorAll('#app .ne [data-field]')].filter(e=>/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)).filter(e=>{const l=e.id&&document.querySelector('label[for="'+e.id+'"]');return !(l&&l.textContent.trim());}).map(e=>e.dataset.field));
 const letraMin=p=>p.evaluate(()=>{let min=99,onde='';const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(!n.textContent.trim())continue;const e=n.parentElement;if(!e||e.closest('svg'))continue;const r=e.getClientRects();if(!r.length)continue;
   const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')continue;const px=parseFloat(cs.fontSize);if(px<min){min=px;onde=(e.className||e.tagName)+': '+n.textContent.trim().slice(0,30);}}return {min,onde};});
 const contraste=p=>p.evaluate(()=>{
   const parse=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
   const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
   const mix=(t,bt)=>({r:t.r*t.a+bt.r*(1-t.a),g:t.g*t.a+bt.g*(1-t.a),b:t.b*t.a+bt.b*(1-t.a),a:1});
   const bgDe=el=>{const L=[];let e=el;while(e&&e.nodeType===1){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0)L.push(c);if(c&&c.a>=1)break;e=e.parentElement;}let base={r:255,g:255,b:255,a:1};const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>=1)base=root;for(let i=L.length-1;i>=0;i--)base=mix(L[i],base);return base;};
   const ratio=(a,bb)=>{const x=lum(a),y=lum(bb);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
   return [...document.querySelectorAll('#app .ne-chip,#app .ne-ix,#app .toggle-btn,#app .ne-top-t,#app .ne-hint,#app .ne-doc-t small')].map(e=>{const cs=getComputedStyle(e);const bg=bgDe(e);let fg=parse(cs.color);if(fg.a<1)fg=mix(fg,bg);
     return {t:(e.dataset.v||e.dataset.t||e.dataset.field||e.className)+(e.classList.contains('on')?'*':''),r:Math.round(ratio(fg,bg)*100)/100};});});
 const PC_ALVO={id_cliente:'cliente',contacto:'cliente',nif:'cliente',email:'cliente',morada:'cliente',profile:'cliente',model:'mota',version:'mota',enc:'mota',chas:'mota',mat:'mota',gar:'mota',pvp:'negocio',fin:'negocio',origin:'negocio',lead_webapp:'negocio',campanha:'negocio',biz:'negocio',neg:'negocio',retoma:'retoma',mes1:'entrega',col_298:'entrega',status_mota:'entrega',obs:'obs',obs_gestor:'obs',alert_date:'status',flag_rgpd:'extras'};
 // ---------- chefe, computador, claro, sem animações ----------
 const C=await abrir('c1',{reduzir:true});const p=C.p;
 await p.evaluate(()=>setState({screen:'detail',selected:S.records.find(r=>r.id===1),openGroups:{INFO:true}}));await p.waitForTimeout(350);
 await p.click('[data-action="open-edit"]');await p.waitForTimeout(500);
 T.entrada=await p.evaluate(()=>({ecra:S.screen,ne:!!document.querySelector('#app .ne'),antigo:document.querySelectorAll('#app .neg-ess,#app .section-title,#app [data-action="toggle-section"]').length}));
 T.e1=await estrutura(p);
 T.cab=await p.evaluate(()=>({nome:(document.querySelector('.ne-tit-n')||{}).textContent,sub:(document.querySelector('.ne-tit-s')||{}).textContent,voltar:(document.querySelector('.hdr-back')||{getAttribute(){return null}}).getAttribute('aria-label'),
   guardarTopo:document.querySelectorAll('#app .hdr [data-action="save-record"]').length,guardarFim:document.querySelectorAll('#app .ne-foot [data-action="save-record"]').length,faixaFicha:document.querySelectorAll('#app .content > [data-action="fm-negocio"],#app .ne-main > [data-action="fm-negocio"]').length}));
 T.semNome=await semNome(p);T.letra=await letraMin(p);
 T.estados=await p.evaluate(()=>({status:[...document.querySelectorAll('#app .ne-chip[data-k="status"]')].map(e=>e.dataset.v+':'+e.getAttribute('aria-pressed')),tipo:[...document.querySelectorAll('#app .ne-chip[data-k="type"]')].map(e=>e.dataset.v+':'+e.getAttribute('aria-pressed')),
   grupos:[...document.querySelectorAll('#app .ne-chips')].map(e=>e.getAttribute('role')+'|'+e.getAttribute('aria-label')),extras:[...document.querySelectorAll('#app .ne-tg .toggle-btn')].map(e=>e.dataset.field+':'+e.getAttribute('aria-pressed')),
   obsChefe:(document.querySelector('[data-field="obs_gestor"]')||{}).tagName,dica:(document.querySelector('#app .ne-hint')||{}).textContent}));
 await p.screenshot({path:path.join(__dirname,'negocio_topicos_topo.png')});
 // fase: Quente → Frio com a data de alerta apagada: sugere o dia; o foco fica no botão; a posição da página não salta
 await p.fill('[data-field="alert_date"]','');await p.click(chip('status','Frio'));await p.waitForTimeout(250);
 T.frio={marc:await marcado(p,'status'),alerta:await p.inputValue('[data-field="alert_date"]'),esperado:await p.evaluate(()=>sugereAlerta('Frio')),foco:await p.evaluate(()=>{const a=document.activeElement;return a&&a.dataset?(a.dataset.k+'='+a.dataset.v):'';})};
 await p.click(chip('status','Perdido'));await p.waitForTimeout(250);
 T.perdido={marc:await marcado(p,'status'),motivo:!!await p.$('[data-field="motivo_perda"]'),recont:!!await p.$('[data-field="recontactar_em"]'),alerta:!!await p.$('[data-field="alert_date"]'),dica:await p.textContent('#app .ne-hint'),
   motivoNoStatus:await p.evaluate(()=>!!document.querySelector('#ne-t-status [data-field="motivo_perda"]'))};
 await p.click(chip('status','Adiado'));await p.waitForTimeout(250);
 T.adiado={marc:await marcado(p,'status'),recont:await p.evaluate(()=>{const e=document.querySelector('[data-field="recontactar_em"]');return !!e&&!!e.closest('#ne-t-status');}),motivo:!!await p.$('[data-field="motivo_perda"]'),dica:await p.textContent('#app .ne-hint')};
 await p.click(chip('status','Retail'));await p.waitForTimeout(250);
 T.retail={marc:await marcado(p,'status'),col298:await p.inputValue('[data-field="col_298"]'),esperado:await p.evaluate(()=>{const x=new Date();return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;})};
 await p.click(chip('status','Carteira'));await p.waitForTimeout(250);T.carteira={marc:await marcado(p,'status'),col298Mantem:await p.inputValue('[data-field="col_298"]')};
 // a página não salta ao escolher um botão mais abaixo (tipo de mota)
 await p.evaluate(sel=>document.querySelector(sel).scrollIntoView({block:'center'}),chip('type','MD'));await p.waitForTimeout(250);const y0=await topo(p);
 await p.click(chip('type','MD'));await p.waitForTimeout(300);T.salto={antes:y0,depois:await topo(p),tipo:await marcado(p,'type'),stock:await p.evaluate(()=>{const s=document.querySelector('#app [data-field="stock_id"]');return s?[...s.options].map(o=>o.textContent):null;})};
 await p.click(chip('type','MU'));await p.waitForTimeout(500);
 T.mu={tipo:await marcado(p,'type'),stock:await p.evaluate(()=>{const s=document.querySelector('#app [data-field="stock_id"]');return s?{topico:(s.closest('.ne-top')||{dataset:{}}).dataset.t,opcoes:[...s.options].map(o=>o.textContent)}:null;})};
 await p.click(chip('type','MN'));await p.waitForTimeout(250);T.mn={tipo:await marcado(p,'type'),stock:!!await p.$('#app [data-field="stock_id"]')};
 // retoma Sim: os dados da retoma abrem no cartão da Retoma
 await p.selectOption('#app [data-field="retoma"]','Sim');await p.waitForTimeout(250);
 T.retomaSim=await p.evaluate(()=>[...document.querySelectorAll('#ne-t-retoma [data-field]')].map(e=>e.dataset.field));
 T.e2=await estrutura(p);
 // nada do que se escreve se perde ao mudar de fase, de tipo ou ao ligar um extra
 await p.fill('[data-field="id_cliente"]','Joaquim Escrito Teste');await p.fill('[data-field="retoma_modelo"]','Honda Transalp Teste');await p.fill('[data-field="obs"]','Linha um\nLinha dois');await p.fill('[data-field="sinal"]','500,50');
 await p.click(chip('status','Morno'));await p.waitForTimeout(200);await p.click(chip('type','MD'));await p.waitForTimeout(200);await p.click('#app .toggle-btn[data-field="flag_lifestyle"]');await p.waitForTimeout(250);
 T.escrito=await p.evaluate(()=>({nome:document.querySelector('[data-field="id_cliente"]').value,retoma:document.querySelector('[data-field="retoma_modelo"]').value,obs:document.querySelector('[data-field="obs"]').value,sinal:document.querySelector('[data-field="sinal"]').value,
   fase:[...document.querySelectorAll('#app .ne-chip[data-k="status"][aria-pressed="true"]')].map(e=>e.dataset.v).join(),extra:document.querySelector('.toggle-btn[data-field="flag_lifestyle"]').getAttribute('aria-pressed'),rgpd:document.querySelector('.toggle-btn[data-field="flag_rgpd"]').getAttribute('aria-pressed')}));
 // índice: marca o primeiro tópico, salta, fica preso, marca o último no fim da página; o formulário vem antes do índice no teclado
 await rolar(p,0);
 T.nav0=await p.evaluate(()=>({on:[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t),cur:[...document.querySelectorAll('#app .ne-ix[aria-current]')].map(x=>x.dataset.t),
   ordem:!!(document.querySelector('#app .ne-main').compareDocumentPosition(document.querySelector('#app .ne-idx'))&Node.DOCUMENT_POSITION_FOLLOWING)}));
 await p.click('#app .ne-ix[data-t="retoma"]');await p.waitForTimeout(350);
 T.navRetoma=await p.evaluate(()=>{const c=document.querySelector('#app .content'),s=document.getElementById('ne-t-retoma');return {topo:Math.round(s.getBoundingClientRect().top-c.getBoundingClientRect().top),on:[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t),cur:[...document.querySelectorAll('#app .ne-ix[aria-current]')].map(x=>x.dataset.t),foco:document.activeElement&&document.activeElement.id};});
 await rolar(p,900);T.sticky=await p.evaluate(()=>{const c=document.querySelector('#app .content').getBoundingClientRect(),i=document.querySelector('#app .ne-idx');const r=i.getBoundingClientRect();return {topo:Math.round(r.top-c.top),pos:getComputedStyle(i).position,visivel:r.bottom<=c.bottom&&r.top>=c.top};});
 await rolar(p,1e5);T.fim=await p.evaluate(()=>({on:[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t),n:document.querySelectorAll('#app .ne-ix').length}));
 await p.screenshot({path:path.join(__dirname,'negocio_topicos_fim.png')});
 // Documentos: a ficha de margem vive aqui; ir à ficha e voltar não perde o que se escreveu
 await p.fill('[data-field="id_cliente"]','Joaquim Escrito Antes da Ficha');
 T.docs=await p.evaluate(()=>({linha:!!document.querySelector('#ne-t-docs .ne-doc'),acao:(document.querySelector('#ne-t-docs [data-action="fm-negocio"]')||{dataset:{}}).dataset.id,texto:(document.querySelector('#ne-t-docs .ne-doc-t')||{textContent:''}).textContent.replace(/\s+/g,' ').trim(),botao:(document.querySelector('#ne-t-docs [data-action="fm-negocio"]')||{textContent:''}).textContent.trim()}));
 await p.click('#ne-t-docs [data-action="fm-negocio"]');await p.waitForTimeout(900);
 T.ficha={ecra:await p.evaluate(()=>S.screen),volta:await p.evaluate(()=>S.fmVolta),neg:await p.evaluate(()=>S.fmNeg)};
 await p.evaluate(()=>fmVoltar());await p.waitForTimeout(600);
 T.fichaVolta={ecra:await p.evaluate(()=>S.screen),ne:!!await p.$('#app .ne'),nome:await p.inputValue('[data-field="id_cliente"]'),fase:await marcado(p,'status')};
 // gravar: o PATCH leva o que está escrito (números à portuguesa incluídos) e a fase escolhida
 await editar(p,1);est.escritas.length=0;
 await p.fill('[data-field="id_cliente"]','Joaquim Alterado Teste');await p.fill('[data-field="pvp"]','22500');await p.fill('[data-field="sinal"]','500,50');await p.fill('[data-field="obs"]','Linha um\nLinha dois');await p.fill('[data-field="obs_gestor"]','Nota nova do chefe');
 await p.click(chip('status','Frio'));await p.waitForTimeout(200);await p.click('#app .toggle-btn[data-field="flag_seguro"]');await p.waitForTimeout(200);
 await rolar(p,1e5);await p.click('#app .ne-foot [data-action="save-record"]');await p.waitForTimeout(1000);
 T.gravou={escritas:est.escritas.slice(),ecra:await p.evaluate(()=>S.screen)};
 // erro: Perdido sem motivo, a partir do botão de baixo: o aviso sobe à vista
 await editar(p,1);await p.click(chip('status','Perdido'));await p.waitForTimeout(200);await rolar(p,1e5);est.escritas.length=0;
 await p.click('#app .ne-foot [data-action="save-record"]');await p.waitForTimeout(600);
 T.erro=await p.evaluate(()=>{const c=document.querySelector('#app .content').getBoundingClientRect(),e=document.querySelector('#app .ne-erro');if(!e)return null;const r=e.getBoundingClientRect();return {texto:e.textContent.slice(0,40),role:e.getAttribute('role'),dentro:r.top>=c.top-1&&r.bottom<=c.bottom+1};});T.erroSemEscrita=est.escritas.length;
 await p.click(chip('status','Quente'));await p.waitForTimeout(250);T.erroSai=await p.evaluate(()=>!document.querySelector('#app .ne-erro'));
 // negócio novo: o registo rápido fica como estava; «Mais detalhes» abre os tópicos
 await novo(p);T.novoRapido=await p.evaluate(()=>({qf:!!document.querySelector('#app .qf'),ne:!!document.querySelector('#app .ne'),titulo:(document.querySelector('#app .hdr-title')||{textContent:''}).textContent.trim()}));
 await p.click('[data-action="qf-completo"]');await p.waitForTimeout(400);
 T.novoCompleto=await p.evaluate(()=>({ne:!!document.querySelector('#app .ne'),titulo:(document.querySelector('#app .ne-tit-n')||{textContent:''}).textContent.trim(),sub:!!document.querySelector('#app .ne-tit-s'),topicos:[...document.querySelectorAll('#app .ne-top')].map(s=>s.dataset.t),
   docs:(document.querySelector('#ne-t-docs .ne-doc-t')||{textContent:''}).textContent.replace(/\s+/g,' ').trim(),botao:(document.querySelector('#ne-t-docs [data-action="fm-negocio"]')||{textContent:''}).textContent.trim(),id:(document.querySelector('#ne-t-docs [data-action="fm-negocio"]')||{dataset:{}}).dataset.id}));
 await rolar(p,1e5);await p.click('#app .ne-foot [data-action="save-record"]');await p.waitForTimeout(400);T.novoSemFase=await p.evaluate(()=>(document.querySelector('#app .ne-erro')||{textContent:''}).textContent);
 await p.click(chip('status','Carteira'));await p.waitForTimeout(250);T.novoCarteira={marc:await marcado(p,'status'),neg:await p.inputValue('[data-field="neg"]')};
 await rolar(p,1e5);await p.click('#app .ne-foot [data-action="save-record"]');await p.waitForTimeout(400);T.novoSemNome=await p.evaluate(()=>(document.querySelector('#app .ne-erro')||{textContent:''}).textContent);
 await p.fill('[data-field="id_cliente"]','Cliente Novo Teste');await p.fill('[data-field="model"]','R 1300 GS');est.escritas.length=0;
 await p.click(chip('status','Quente'));await p.waitForTimeout(200);await rolar(p,1e5);await p.click('#app .ne-foot [data-action="save-record"]');await p.waitForTimeout(1000);
 T.novoGravou={escritas:est.escritas.slice(),ecra:await p.evaluate(()=>S.screen)};
 // sem formulário (ex.: voltar da ficha depois de a página se atualizar): refaz-o a partir do negócio gravado, nunca campos vazios
 await editar(p,2);await p.evaluate(()=>{S.form={};render();});await p.waitForTimeout(300);
 T.cura=await p.evaluate(()=>({nome:(document.querySelector('[data-field="id_cliente"]')||{}).value,retoma:(document.querySelector('[data-field="retoma"]')||{}).value}));
 // um campo novo que ainda não tenha tópico aparece em «Outros campos» (antes dos Documentos) e no índice
 T.outros=await p.evaluate(()=>{const fd={k:'campo_teste_zz',l:'Campo de teste ZZ',t:'text'};FIELD_GROUPS[1].fields.push(fd);ALL_FIELDS.push(fd);S.form.campo_teste_zz='valor';render();
   const el=document.querySelector('#app [data-field="campo_teste_zz"]');const r={topicos:[...document.querySelectorAll('#app .ne-top')].map(s=>s.dataset.t),nav:[...document.querySelectorAll('#app .ne-ix')].map(x=>x.dataset.t),onde:el?(el.closest('.ne-top')||{dataset:{}}).dataset.t:null,valor:el?el.value:null};
   FIELD_GROUPS[1].fields.pop();ALL_FIELDS.pop();render();return r;});
 T.outrosDepois=await p.evaluate(()=>[...document.querySelectorAll('#app .ne-top')].map(s=>s.dataset.t));
 // teclado: Enter e Espaço nos botões, o foco volta ao botão; o índice leva o foco ao título do tópico
 await editar(p,1);await p.focus(chip('status','Morno'));await p.keyboard.press('Enter');await p.waitForTimeout(250);
 T.tecEnter={marc:await marcado(p,'status'),foco:await p.evaluate(()=>{const a=document.activeElement;return a&&a.dataset?(a.dataset.k+'='+a.dataset.v):'';})};
 await p.keyboard.press('Tab');await p.keyboard.press('Space');await p.waitForTimeout(250);
 T.tecEspaco={marc:await marcado(p,'status'),foco:await p.evaluate(()=>{const a=document.activeElement;return a&&a.dataset?(a.dataset.k+'='+a.dataset.v):'';})};
 await p.focus('#app .ne-ix[data-t="obs"]');await p.keyboard.press('Enter');await p.waitForTimeout(350);
 T.tecNav={foco:await p.evaluate(()=>document.activeElement&&document.activeElement.id),on:await p.evaluate(()=>[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t))};
 await p.click('#app .hdr-back');await p.waitForTimeout(300);T.voltar={ecra:await p.evaluate(()=>S.screen)};
 T.errosChefe=erros.slice();
 await C.ctx.close();
 // ---------- movimento normal: o salto do índice chega ao tópico ----------
 const N=await abrir('c1');await editar(N.p,1);
 const medir=(p,t)=>p.evaluate(t=>{const c=document.querySelector('#app .content'),s=document.getElementById('ne-t-'+t);return {topo:Math.round(s.getBoundingClientRect().top-c.getBoundingClientRect().top),y:c.scrollTop,on:[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t),cur:[...document.querySelectorAll('#app .ne-ix[aria-current]')].map(x=>x.dataset.t)};},t);
 await N.p.click('#app .ne-ix[data-t="retoma"]');await N.p.waitForTimeout(1300);T.suave=await medir(N.p,'retoma');
 // o último tópico (os Documentos) é alto e faz o penúltimo chegar ao topo: para provar o salto a um tópico que NÃO chega ao topo,
 // o ecrã fica com a altura do que vem depois das Observações mais 240 px (assim sobram sempre 240 px acima do tópico, venha o que vier)
 T.altoEcra=await N.p.evaluate(()=>{const c=document.querySelector('#app .content'),s=document.getElementById('ne-t-obs');const depois=c.scrollHeight-(s.getBoundingClientRect().top-c.getBoundingClientRect().top+c.scrollTop);return Math.ceil(depois+(window.innerHeight-c.clientHeight)+240);});
 await N.p.setViewportSize({width:1440,height:T.altoEcra});await N.p.waitForTimeout(400);
 await N.p.click('#app .ne-ix[data-t="obs"]');await N.p.waitForTimeout(1500);T.suaveUltimo=await medir(N.p,'obs');
 await N.p.evaluate(()=>{const c=document.querySelector('#app .content');c.scrollTop=c.scrollTop-400;});await N.p.waitForTimeout(400);T.suaveSobe=await medir(N.p,'obs');
 await N.ctx.close();
 // ---------- vendedor: a nota do chefe só se lê e nunca é enviada ----------
 const V=await abrir('v1',{reduzir:true});await editar(V.p,1);const vp=V.p;
 T.v1=await estrutura(vp);
 T.vObs=await vp.evaluate(()=>({ro:(document.querySelector('#ne-t-obs .obs-chefe-ro')||{textContent:''}).textContent.trim(),area:!!document.querySelector('[data-field="obs_gestor"]'),rotulo:(document.querySelector('#ne-t-obs .ne-f:last-child .field-label')||{textContent:''}).textContent.trim()}));
 est.escritas.length=0;await vp.fill('[data-field="obs"]','Nota do vendedor teste');await vp.click(chip('status','Morno'));await vp.waitForTimeout(200);await rolar(vp,1e5);await vp.click('#app .ne-foot [data-action="save-record"]');await vp.waitForTimeout(1000);
 T.vGravou={escritas:est.escritas.slice(),ecra:await vp.evaluate(()=>S.screen)};
 T.vFicha=await (async()=>{await editar(vp,1);return vp.evaluate(()=>({linha:!!document.querySelector('#ne-t-docs .ne-doc'),botao:(document.querySelector('#ne-t-docs [data-action="fm-negocio"]')||{textContent:''}).textContent.trim()}));})();
 T.vErros=erros.slice();await V.ctx.close();
 // ---------- escuro: todos os botões do tópico legíveis, com cada fase marcada ----------
 const D=await abrir('c1',{tema:'escuro',reduzir:true});const dp=D.p;await editar(dp,2);
 T.tema=await dp.evaluate(()=>document.documentElement.getAttribute('data-theme')||document.body.getAttribute('data-theme')||'');
 T.contrasteEscuro={};for(const st of ['Quente','Morno','Frio','Adiado','Carteira','Retail','Perdido']){await dp.click(chip('status',st));await dp.waitForTimeout(200);if(st==='Perdido')await dp.selectOption('[data-field="motivo_perda"]','Preço');T.contrasteEscuro[st]=await contraste(dp);}
 for(const tp of ['MN','MD','MU']){await dp.click(chip('type',tp));await dp.waitForTimeout(200);T.contrasteEscuro['tipo '+tp]=await contraste(dp);}
 await dp.click('#app .toggle-btn[data-field="flag_ccgo"]');await dp.waitForTimeout(200);T.contrasteEscuro.extras=await contraste(dp);
 await rolar(dp,1e5);T.contrasteEscuro.fim=await contraste(dp);
 await D.ctx.close();
 // ---------- claro: o mesmo ----------
 const L=await abrir('c1',{reduzir:true});const lp=L.p;await editar(lp,2);T.contrasteClaro={};
 for(const st of ['Quente','Morno','Frio','Adiado','Carteira','Retail','Perdido']){await lp.click(chip('status',st));await lp.waitForTimeout(200);T.contrasteClaro[st]=await contraste(lp);}
 await L.ctx.close();
 // ---------- telemóvel (390 px), chefe e vendedor, claro e escuro ----------
 const medMovel=p=>p.evaluate(()=>{const c=document.querySelector('#app .content'),ix=document.querySelector('#app .ne-idx');
   const campos=[...document.querySelectorAll('#app .ne input:not([type=hidden]),#app .ne select,#app .ne textarea')];const larg=document.querySelector('#app .ne-top-b').clientWidth-36;
   const f=[...document.querySelectorAll('#app .ne-f')];
   return {larg:document.documentElement.scrollWidth<=window.innerWidth+1,contLarg:c.scrollWidth<=c.clientWidth+1,pos:getComputedStyle(ix).position,barraTopo:Math.round(ix.getBoundingClientRect().top-c.getBoundingClientRect().top),
     campo16:Math.min.apply(null,campos.map(e=>parseFloat(getComputedStyle(e).fontSize))),coarse:matchMedia('(pointer:coarse)').matches,
     umaColuna:f.filter(e=>e.getBoundingClientRect().width<larg*0.9).length,ixAlt:Math.min.apply(null,[...ix.querySelectorAll('.ne-ix')].map(e=>Math.round(e.getBoundingClientRect().height))),
     ixHit:(()=>{const e=ix.querySelector('.ne-ix');const cs=getComputedStyle(e,'::after');return {w:cs.height,pos:cs.position};})(),
     chipAlt:Math.min.apply(null,[...document.querySelectorAll('#app .ne-chip')].map(e=>Math.round(e.getBoundingClientRect().height))),tgAlt:Math.min.apply(null,[...document.querySelectorAll('#app .toggle-btn')].map(e=>Math.round(e.getBoundingClientRect().height)))};});
 T.movel={};
 for(const [quem,tema] of [['c1','claro'],['c1','escuro'],['v1','claro']]){
  const M=await abrir(quem,{vp:{width:390,height:844},movel:true,tema,reduzir:true});const mp=M.p;await editar(mp,6);
  const r={med:await medMovel(mp),letra:await letraMin(mp),nomes:await semNome(mp),titulo:await mp.evaluate(()=>{const t=document.querySelector('.ne-tit-n'),s=document.querySelector('.ne-tit-s');const w=document.querySelector('.hdr').getBoundingClientRect().width;return {n:Math.round(t.getBoundingClientRect().width),s:Math.round(s.getBoundingClientRect().width),hdr:Math.round(w),corta:t.scrollWidth>t.clientWidth};})};
  await rolar(mp,800);r.preso=await mp.evaluate(()=>{const c=document.querySelector('#app .content').getBoundingClientRect(),i=document.querySelector('#app .ne-idx').getBoundingClientRect();return Math.round(i.top-c.top);});
  await rolar(mp,1e5);r.fim=await mp.evaluate(()=>{const ix=document.querySelector('#app .ne-idx');const on=ix.querySelector('.ne-ix.on');const a=ix.getBoundingClientRect(),o=on.getBoundingClientRect();return {on:on.dataset.t,visivel:o.left>=a.left-1&&o.right<=a.right+1,scrollLeft:Math.round(ix.scrollLeft)};});
  r.larguraFim=await medMovel(mp);
  await rolar(mp,0);r.inicio=await mp.evaluate(()=>{const ix=document.querySelector('#app .ne-idx');return {on:[...ix.querySelectorAll('.ne-ix.on')].map(x=>x.dataset.t).join(),scrollLeft:Math.round(ix.scrollLeft)};});
  await mp.click('#app .ne-ix[data-t="obs"]');await mp.waitForTimeout(350);
  r.salto=await mp.evaluate(()=>{const c=document.querySelector('#app .content').getBoundingClientRect(),i=document.querySelector('#app .ne-idx').getBoundingClientRect(),s=document.getElementById('ne-t-obs').getBoundingClientRect(),on=document.querySelector('#app .ne-ix.on');const o=on.getBoundingClientRect();return {abaixoDaBarra:Math.round(s.top-i.bottom),on:[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t),visivel:o.left>=i.left-1&&o.right<=i.right+1};});
  if(quem==='c1'&&tema==='claro'){await mp.setViewportSize({width:390,height:2600});await mp.waitForTimeout(300);await rolar(mp,0);await mp.screenshot({path:path.join(__dirname,'negocio_topicos_telemovel.png')});}
  T.movel[quem+'-'+tema]=r;await M.ctx.close();}
 // tablet (768 px): duas colunas e índice em barra
 const TB=await abrir('c1',{vp:{width:768,height:1024},movel:true,reduzir:true});await editar(TB.p,1);
 T.tablet=await TB.p.evaluate(()=>{const f=[...document.querySelectorAll('#ne-t-cliente .ne-f')].filter(e=>e.classList.contains('ne-w4')||!/ne-w/.test(e.className));const c=document.querySelector('#app .content');return {larg:document.documentElement.scrollWidth<=window.innerWidth+1,contLarg:c.scrollWidth<=c.clientWidth+1,pos:getComputedStyle(document.querySelector('#app .ne-idx')).position,flex:getComputedStyle(document.querySelector('#app .ne')).display};});
 await TB.ctx.close();
 // capturas para ver à mão (computador, claro e escuro, página inteira)
 for(const tema of ['claro','escuro']){const S2=await abrir('c1',{vp:{width:1440,height:2700},tema,reduzir:true});await editar(S2.p,2);await S2.p.screenshot({path:path.join(__dirname,tema==='claro'?'negocio_topicos.png':'negocio_topicos_escuro.png')});await S2.ctx.close();}
 console.log(JSON.stringify(Object.assign(T,{erros,dialogos}),null,1));
 const TOP9='status,cliente,mota,negocio,retoma,entrega,extras,obs,docs';
 const ctr=(L,min)=>L.every(x=>x.r>=min);
 const ok={
  'o botão Editar abre o formulário por tópicos (sem o bloco Essencial nem grupos fechados)':T.entrada.ecra==='edit'&&T.entrada.ne&&T.entrada.antigo===0,
  'tópicos pela ordem de trabalho e o índice com os mesmos nomes; cada cartão ligado ao seu título':T.e1.topicos.join()===TOP9&&T.e1.nav.join()===TOP9&&T.e1.h2.join()==='Status,Cliente,Mota,Negócio,Retoma,Entrega e datas,Extras,Observações,Documentos'&&T.e1.h2ok,
  'nenhum campo visível fica de fora, nenhum se repete, e não há «Outros campos»':T.e1.falta.length===0&&T.e1.dup.length===0&&!T.e1.topicos.includes('outros')&&T.e1.n>=25,
  'cada campo no seu assunto (cliente, mota, negócio, retoma, entrega, observações)':Object.entries(PC_ALVO).every(([k,t])=>T.e1.onde[k]===undefined||T.e1.onde[k]===t)&&T.e1.onde.id_cliente==='cliente'&&T.e1.onde.pvp==='negocio'&&T.e1.onde.model==='mota'&&T.e1.onde.col_298==='entrega',
  'cabeçalho: nome do cliente, «Editar negócio · modelo», Voltar com nome acessível, Guardar em cima e em baixo':T.cab.nome==='Joaquim Manuel Teste Silva'&&/^Editar negócio · R 1300 GS/.test(T.cab.sub)&&T.cab.voltar==='Voltar'&&T.cab.guardarTopo===1&&T.cab.guardarFim===1,
  'a ficha de margem já não está solta no topo: vive no tópico Documentos':T.cab.faixaFicha===0&&T.docs.linha&&T.docs.acao==='1'&&/Ficha de margem/.test(T.docs.texto)&&/Ainda não criada/.test(T.docs.texto)&&T.docs.botao==='Criar',
  'fase e tipo são botões com estado (aria-pressed), em grupos com nome; extras com estado; a nota do chefe é um campo para o chefe':T.estados.status.length===7&&T.estados.status.includes('Quente:true')&&T.estados.tipo.join()==='MN:true,MD:false,MU:false'&&T.estados.grupos.every(g=>/^group\|.+/.test(g))&&T.estados.extras.includes('flag_rgpd:true')&&T.estados.obsChefe==='TEXTAREA'&&/Quente/.test(T.estados.dica),
  'todos os campos têm nome (etiqueta ligada ao campo)':T.semNome.length===0,
  'letra mínima de 11 px no ecrã':T.letra.min>=11,
  'fase Frio: sugere o dia do alerta (campo apagado), o botão fica marcado e com o foco':T.frio.marc.join()==='Frio'&&!!T.frio.alerta&&T.frio.alerta===T.frio.esperado&&T.frio.foco==='status=Frio',
  'fase Perdido: pede o motivo, mostra «voltar a contactar» e esconde o alerta; Adiado: pede a data e não pede motivo':T.perdido.marc.join()==='Perdido'&&T.perdido.motivo&&T.perdido.motivoNoStatus&&T.perdido.recont&&!T.perdido.alerta&&/Perdido/.test(T.perdido.dica)&&T.adiado.marc.join()==='Adiado'&&T.adiado.recont&&!T.adiado.motivo&&/Adiado/.test(T.adiado.dica),
  'fase Retail: a data 298 vem com hoje; Carteira não a mexe':T.retail.marc.join()==='Retail'&&T.retail.col298===T.retail.esperado&&T.carteira.marc.join()==='Carteira'&&T.carteira.col298Mantem===T.retail.esperado,
  'escolher o tipo de mota não faz a página saltar (nem ela corre sozinha); demo e usada pedem a mota do stock certa':T.salto.antes>0&&Math.abs(T.salto.depois-T.salto.antes)<=2&&T.salto.tipo.join()==='MD'&&!!T.salto.stock&&T.salto.stock.some(o=>/R 1300 GS · DD-44-GG/.test(o))&&!T.salto.stock.some(o=>/F 900 R/.test(o))&&T.mu.tipo.join()==='MU'&&!!T.mu.stock&&T.mu.stock.topico==='mota'&&T.mu.stock.opcoes.some(o=>/F 900 R · AA-11-BB/.test(o))&&T.mn.tipo.join()==='MN'&&!T.mn.stock,
  'Retoma = Sim abre os dados da retoma no cartão da Retoma':['retoma','retoma_modelo','retoma_mat','retoma_ano','retoma_kms','retoma_cor','retoma_data_matricula','retoma_valor','retoma_valor_comercio'].every(k=>T.retomaSim.includes(k))&&T.e2.dup.length===0&&T.e2.falta.length===0,
  'o que se escreve não se perde ao mudar de fase, de tipo ou ao ligar um extra (e os extras já ligados ficam)':T.escrito.nome==='Joaquim Escrito Teste'&&T.escrito.retoma==='Honda Transalp Teste'&&T.escrito.obs==='Linha um\nLinha dois'&&/^500([.,]\d+)?$/.test(T.escrito.sinal)&&T.escrito.fase==='Morno'&&T.escrito.extra==='true'&&T.escrito.rgpd==='true',
  'índice: marca o primeiro tópico no início, leva ao tópico pedido (com o foco no título) e marca-o':T.nav0.on.join()==='status'&&T.nav0.cur.join()==='status'&&T.navRetoma.on.join()==='retoma'&&T.navRetoma.cur.join()==='retoma'&&T.navRetoma.foco==='ne-h-retoma'&&T.navRetoma.topo>=0&&T.navRetoma.topo<=40,
  'índice: fica preso a rolar a página e marca o último tópico no fim; no teclado, o formulário vem antes do índice':T.sticky.pos==='sticky'&&T.sticky.visivel&&T.sticky.topo>=0&&T.sticky.topo<=40&&T.fim.on.join()==='docs'&&T.fim.n===9&&T.nav0.ordem,
  'índice com movimento normal: o salto chega ao tópico e marca-o; um dos últimos, que não chega ao topo, fica marcado (e não o último); ao rolar para cima passa ao tópico que se vê':T.suave.topo>=0&&T.suave.topo<=40&&T.suave.on.join()==='retoma'&&T.suave.y>300&&T.suaveUltimo.on.join()==='obs'&&T.suaveUltimo.cur.join()==='obs'&&T.suaveUltimo.topo>40&&T.suaveSobe.on.join()!=='obs'&&T.suaveSobe.on.length===1,
  'Documentos: a ficha abre a partir do negócio, volta ao formulário e o que estava escrito continua lá':T.ficha.ecra==='ficha'&&T.ficha.volta==='edit'&&T.ficha.neg==='1'&&T.fichaVolta.ecra==='edit'&&T.fichaVolta.ne&&T.fichaVolta.nome==='Joaquim Escrito Antes da Ficha',
  'gravar: o PATCH do negócio certo leva o escrito, os números à portuguesa, a fase e o extra; o chefe grava a sua nota':(()=>{const w=T.gravou.escritas.filter(e=>e[0]==='PATCH');if(w.length!==1)return false;const [,u,b]=w[0];return /baviera_control\?id=eq\.1$/.test(u)&&b.id_cliente==='Joaquim Alterado Teste'&&b.pvp===22500&&b.sinal===500.5&&b.obs==='Linha um\nLinha dois'&&b.obs_gestor==='Nota nova do chefe'&&b.status==='Frio'&&b.flag_seguro===true&&b.flag_rgpd===true&&!('id' in b)&&!('updated_at' in b)&&!!b.status_updated_at&&T.gravou.ecra==='list';})(),
  'erro ao gravar (Perdido sem motivo): o aviso sobe à vista, tem role=alert, nada é enviado e sai ao mudar de fase':!!T.erro&&/motivo da perda/.test(T.erro.texto)&&T.erro.role==='alert'&&T.erro.dentro&&T.erroSemEscrita===0&&T.erroSai,
  'negócio novo: o registo rápido fica como estava e «Mais detalhes» abre os tópicos com o título «Novo negócio» e a ficha por preencher':T.novoRapido.qf&&!T.novoRapido.ne&&T.novoRapido.titulo==='Novo negócio'&&T.novoCompleto.ne&&T.novoCompleto.titulo==='Novo negócio'&&!T.novoCompleto.sub&&T.novoCompleto.topicos.join()===TOP9&&/Ainda por preencher/.test(T.novoCompleto.docs)&&T.novoCompleto.botao==='Preencher'&&T.novoCompleto.id==='novo',
  'negócio novo: pede a fase e o nome antes de gravar, grava a fase escolhida e Carteira não inventa a data do negócio':/fase/.test(T.novoSemFase)&&T.novoCarteira.marc.join()==='Carteira'&&T.novoCarteira.neg===''&&/nome do cliente/.test(T.novoSemNome)&&(()=>{const w=T.novoGravou.escritas.filter(e=>e[0]==='POST');return w.length===1&&w[0][2].status==='Quente'&&w[0][2].id_cliente==='Cliente Novo Teste'&&w[0][2].model==='R 1300 GS'&&T.novoGravou.ecra==='list';})(),
  'sem formulário (ao voltar da ficha depois de a página se atualizar) refaz-se a partir do negócio gravado':T.cura.nome==='Maria Retoma Teste'&&T.cura.retoma==='Sim',
  'um campo novo sem tópico aparece em «Outros campos», antes dos Documentos, e no índice; sai quando o campo sai':T.outros.onde==='outros'&&T.outros.valor==='valor'&&T.outros.topicos.join()==='status,cliente,mota,negocio,retoma,entrega,extras,obs,outros,docs'&&T.outros.nav.includes('outros')&&T.outrosDepois.join()===TOP9,
  'teclado: Enter e Espaço escolhem a fase e o foco fica no botão; o índice leva o foco ao título do tópico':T.tecEnter.marc.join()==='Morno'&&T.tecEnter.foco==='status=Morno'&&T.tecEspaco.marc.join()==='Frio'&&T.tecEspaco.foco==='status=Frio'&&T.tecNav.foco==='ne-h-obs'&&T.tecNav.on.join()==='obs'&&T.voltar.ecra==='detail',
  'vendedor: mesmos tópicos e campos; a nota do chefe só se lê (não há campo) e continua visível':T.v1.topicos.join()===TOP9&&T.v1.falta.length===0&&T.v1.dup.length===0&&/Nota privada do chefe/.test(T.vObs.ro)&&!T.vObs.area&&/Observação do Chefe/.test(T.vObs.rotulo),
  'vendedor: grava o que escreveu e a fase, e nunca envia a nota do chefe; vê a ficha de margem em Documentos':(()=>{const w=T.vGravou.escritas.filter(e=>e[0]==='PATCH');return w.length===1&&w[0][2].obs==='Nota do vendedor teste'&&w[0][2].status==='Morno'&&!('obs_gestor' in w[0][2])&&T.vGravou.ecra==='list';})()&&T.vFicha.linha&&T.vFicha.botao==='Criar',
  'escuro: todos os botões, o índice e os títulos legíveis (4,5:1) com cada fase, tipo e extra marcados':T.tema==='dark'&&Object.values(T.contrasteEscuro).every(L=>L.length>20&&ctr(L,4.5)),
  'claro: o mesmo com cada fase marcada':Object.values(T.contrasteClaro).every(L=>L.length>20&&ctr(L,4.5)),
  'telemóvel: sem scroll de lado, uma só coluna, campos a 16 px, índice preso em barra por cima, botões de pelo menos 44 px (área de toque incluída)':Object.entries(T.movel).every(([k,r])=>r.med.larg&&r.med.contLarg&&r.med.pos==='sticky'&&r.med.barraTopo>=0&&r.med.barraTopo<=2&&r.preso>=0&&r.preso<=2&&r.med.coarse&&r.med.campo16>=16&&r.med.umaColuna===0&&r.med.chipAlt>=44&&r.med.tgAlt>=44&&r.med.ixAlt>=38&&r.med.ixHit.w==='44px'&&r.larguraFim.larg&&r.larguraFim.contLarg),
  'telemóvel: nome do cliente e modelo compridos cortam com reticências sem partir o cabeçalho; o salto do índice não fica escondido por baixo da barra; no fim o último tópico está à vista na barra':Object.values(T.movel).every(r=>r.titulo.corta&&r.titulo.n<=r.titulo.hdr&&r.titulo.s<=r.titulo.hdr&&r.salto.abaixoDaBarra>=-2&&r.salto.on.join()==='obs'&&r.salto.visivel&&r.fim.on==='docs'&&r.fim.visivel&&r.fim.scrollLeft>0&&r.inicio.on==='status'&&r.inicio.scrollLeft===0),
  'telemóvel: letra mínima de 11 px e todos os campos com nome':Object.values(T.movel).every(r=>r.letra.min>=11&&r.nomes.length===0),
  'tablet (768 px): sem scroll de lado e índice em barra presa':T.tablet.larg&&T.tablet.contLarg&&T.tablet.pos==='sticky'&&T.tablet.flex==='flex',
  'sem erros JS nem janelas do browser':erros.length===0&&dialogos.length===0};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 console.log(f?`FALHOU (${f})`:'Editar negócio por tópicos correto');await b.close();srv.close();process.exit(f?1:0);})();
