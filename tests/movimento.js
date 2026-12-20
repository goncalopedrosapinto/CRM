// Movimento da plataforma (20/12/2026). Dados fictícios, Supabase simulado. Primeiro o computador (1366×768, o ThinkPad do trabalho), depois o telemóvel.
// - segurar para confirmar: apagar negócio, documento, EOT à mão e ficha de margem gravada pedem para manter o botão vermelho premido (~1 s);
//   um clique rápido, largar a meio, sair do botão ou Esc não apagam; Espaço mantido também confirma; com leitor de ecrã (clique sem ponteiro) confirma logo;
// - botão que vira barra de progresso: Guardar, Gerar PDF, Carregar (documentos), Descarregar tudo (zip) e Excel completo; sem animar o que não se mede (brilho);
// - esqueleto com passagem: página inteira no arranque, lista de negócios e stock; o esqueleto desvanece-se por cima enquanto o conteúdo entra;
// - menus que crescem a partir do botão (e encolhem para ele); pesquisa das EOTs: ícone que cresce até ao campo no telemóvel, sempre à vista e a alargar ao focar no computador;
// - celebração («Parabéns!», tinta, visto que se desenha, balões) só quando um negócio passa do funil para Carteira ou Retail; liga/desliga por dispositivo;
// - «reduzir movimento»: sem deslocações, sem balões, sem esqueleto a desvanecer.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));const RAIZ=path.resolve(__dirname,'..');
const PORTA=+process.env.PORTA||8820;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png','.pdf':'application/pdf','.css':'text/css','.woff2':'font/woff2'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end('');}
  s.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const hoje=new Date();const dias=n=>{const d=new Date(hoje);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
const ha=h=>new Date(Date.now()-h*3600e3).toISOString();
const ym=`${hoje.getFullYear()}/${String(hoje.getMonth()+1).padStart(2,'0')}`;
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad'},f1:{id:'f1',nome:'Filipa Financeira',role:'financeiro',linha:'motorrad'}};
const R=(id,st,extra)=>Object.assign({id,vendedor_id:'v1',status:st,type:'MN',id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',neg:dias(-20),mes1:ym,pvp:21000,enc:'90000'+id,chas:'CH'+id,biz:'B'+id,obs:'',obs_gestor:'',updated_at:new Date().toISOString(),created_at:new Date().toISOString(),alert_date:dias(3),status_updated_at:new Date().toISOString(),contacto:'912345678',origin:'Lead',fin:'PP',profile:'Particular'},extra||{});
const base=()=>[R(1,'Quente',{id_cliente:'Joaquim Silva'}),R(2,'Morno',{id_cliente:'Maria Pacheco',model:'F 900 R'}),R(3,'Frio',{id_cliente:'Rui Costa',model:'S 1000 RR'}),R(4,'Carteira',{id_cliente:'Ana Sousa',model:'R 18'}),
  R(5,'Retail',{id_cliente:'Luís Matos',type:'MU',stock_id:31,mat:'AA-11-BB',col_298:dias(-2)}),R(6,'Quente',{id_cliente:'Teresa Lima',model:'R 1250 RT',type:'MU',stock_id:31}),R(7,'Perdido',{id_cliente:'Paula Perdida',motivo_perda:'Preço'}),R(8,'Adiado',{id_cliente:'Nuno Adiado',recontactar_em:dias(60)})];
const E=(c,cli,mod,mat,fim,fase,resp)=>({contrato:c,cliente:cli,modelo:mod,matricula:mat,data_fim:dias(fim),fase,responsavel_id:resp,no_mapa:true,residual:5000,criado_em:ha(24*20),ultima_import:ha(2),fin_visto_em:null,fin_visto_por:null,fin_visto_nome:null});
const EOTS=[E('4400123','JOÃO ÁVILA CONCEIÇÃO','R 1300 GS','CI-86-CJ',20,'Por contactar','v1'),E('4400456','Maria Sousa Pacheco','F 900 R','AB-12-CD',60,'Contactado','v1'),E('4400789','Carmindo Jorge da Silva Pacheco','R 18','99-XY-88',100,'Proposta','v1')];
const STOCK=[{id:31,modelo:'F 900 R',matricula:'AA-11-BB',categoria:'usada',estado:'Disponível',kms:12000,ano:2021,valor_anunciado:8500,created_at:ha(500),updated_at:ha(500)},{id:32,modelo:'R 1250 GS',matricula:'CC-22-DD',categoria:'usada',estado:'A negociar',kms:30000,ano:2020,valor_anunciado:15500,created_at:ha(400),updated_at:ha(400)}];
const est={recs:[],escritas:[],delay:{},storageDelay:0,stockDelay:0,delayTodos:0,docs:[],emit:[],falhaPatch:false};
const zerar=()=>{est.recs=base();est.escritas.length=0;est.delay={};est.storageDelay=0;est.stockDelay=0;est.delayTodos=0;est.docs=[];est.emit=[];est.falhaPatch=false;};
const dorme=ms=>new Promise(ok=>setTimeout(ok,ms));
const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  const corpo=()=>{try{return JSON.parse(r.request().postData()||'{}');}catch(e){return {};}};
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  if(u.includes('/storage/v1/')){if(est.storageDelay)await dorme(est.storageDelay);
    if(m==='GET')return r.fulfill({status:200,contentType:'application/pdf',body:Buffer.from('%PDF-1.4\n%teste\n')});return json({Key:'teste'});}
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(est.delay[t])await dorme(est.delay[t]);
  if(est.delayTodos&&m==='GET'&&t)await dorme(est.delayTodos);
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control'){if(m==='GET')return json(quem==='v1'?est.recs.filter(x=>x.vendedor_id==='v1'):est.recs);const bd=corpo();est.escritas.push([m,u,bd]);
    if(m==='PATCH'){if(est.falhaPatch)return json({message:'erro simulado'},500);const id=(u.match(/id=eq\.(\d+)/)||[])[1];const x=est.recs.find(y=>String(y.id)===id);if(x)Object.assign(x,bd);return json([x||bd]);}
    if(m==='DELETE'){const id=(u.match(/id=eq\.(\d+)/)||[])[1];est.recs=est.recs.filter(y=>String(y.id)!==id);return r.fulfill({status:204,body:''});}
    const novo=Object.assign({id:100+est.recs.length},bd);est.recs.push(novo);return json([novo]);}
  if(t==='eot_contratos')return json(EOTS.map(x=>Object.assign({},x)));
  if(t==='stock_usadas'||t==='stock_usadas_publico'){if(est.stockDelay)await dorme(est.stockDelay);return json(STOCK);}
  if(t==='documentos_carregados'){if(m==='GET'){const id=+(u.match(/negocio_id=eq\.(\d+)/)||[])[1];return json(est.docs.filter(x=>x.negocio_id===id));}
    if(m==='POST'){const bd=corpo();const row=Object.assign({id:est.docs.length+1,criado_em:new Date().toISOString(),criado_por:quem,exportado_em:null,expira_em:null},bd);est.docs.push(row);return json([row]);}
    if(m==='DELETE'){const id=+(u.match(/id=eq\.(\d+)/)||[])[1];est.docs=est.docs.filter(x=>x.id!==id);return r.fulfill({status:204,body:''});}}
  if(t==='documentos_emitidos'){if(m==='GET'){const id=+(u.match(/negocio_id=eq\.(\d+)/)||[])[1],tp=(u.match(/tipo=eq\.([a-z_]+)/)||[])[1];return json(est.emit.filter(x=>x.negocio_id===id&&x.tipo===tp));}
    if(m==='POST'){const bd=corpo();const row=Object.assign({id:est.emit.length+1,criado_em:new Date().toISOString(),criado_por:quem},bd);est.emit.push(row);return json([row]);}}
  if(u.includes('/rpc/'))return json(null);
  return json([]);};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[],alertas=[];const X={};
 const abrir=async(quem,o)=>{o=o||{};
  const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1366,height:768},acceptDownloads:true},o.movel?{isMobile:true,hasTouch:true}:{},o.reduzir?{reducedMotion:'reduce'}:{}));
  await ctx.addInitScript(([t,cel])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));if(cel)localStorage.setItem('bm_cel',cel);}catch(e){}},[jwt(quem),o.cel||'']);
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));p.on('dialog',d=>{alertas.push(d.message());d.dismiss();});
  await p.goto(`http://localhost:${PORTA}/`);
  if(!o.semEspera){await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&S.screen&&S.screen!=='loading',null,{timeout:30000});await p.waitForTimeout(900);}
  return {ctx,p};};
 X.seg={};X.prog={upAmostras:[],pdfAmostras:[],zipAmostras:[],xlsxAmostras:[]};X.sk={};X.menu={};X.busca={};X.cel={};
 const falhas=[];const sec=async(n,f)=>{try{await f();}catch(e){falhas.push('a secção '+n+' rebentou: '+String(e&&e.message||e).split('\n')[0]);}};
 const dels=()=>est.escritas.filter(e=>e[0]==='DELETE'&&/baviera_control/.test(e[1])).length;
 const pv=sel=>`parseFloat(document.querySelector('${sel}').style.getPropertyValue('--p')||'0')`;

 // ============================================================ 1. segurar para confirmar (chefe, computador)
 await sec(1,async()=>{
 zerar();const C=await abrir('c1');const p=C.p;X.seg={};
 const segurar=async(sel,ms)=>{await p.hover(sel);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();};
 const abrirApagar=async id=>{await p.evaluate(id=>{const r=S.records.find(x=>x.id===id);setState({selected:r,screen:'detail'});},id);await p.waitForTimeout(450);
   const bt=p.locator('#app [data-action="ask-delete"]');await bt.scrollIntoViewIfNeeded();
   const anim=await bt.evaluate(b=>{b.click();const bx=document.getElementById('cf-box');return bx?bx.getAnimations().length:-1;});   // a janela abre a crescer: mede-se logo a seguir ao clique
   await p.waitForSelector('#cf-box');await p.waitForTimeout(350);return anim;};
 const estadoOk=()=>p.evaluate(()=>{const e=document.getElementById('cf-ok');return e?{p:parseFloat(e.style.getPropertyValue('--p')||'0'),segura:e.classList.contains('segura'),aberta:true}:{aberta:false};});
 const animAbrir=await abrirApagar(1);
 X.seg.janela=await p.evaluate(()=>({msg:(document.getElementById('cf-msg')||{}).textContent||'',btn:((document.querySelector('#cf-ok .fb-off')||{}).textContent||'').trim(),hold:document.getElementById('cf-ok').classList.contains('hold'),foco:document.activeElement&&document.activeElement.id,dica:(document.getElementById('cf-dica')||{}).textContent||'',descr:document.getElementById('cf-box').getAttribute('aria-describedby'),barraAntiga:!!document.querySelector('#app .confirm-bar'),
   }));X.seg.janela.animada=animAbrir;
 await p.click('#cf-ok');await p.waitForTimeout(350);X.seg.rapido={...await estadoOk(),apagou:dels()};                                   // clique rápido: não apaga
 await p.hover('#cf-ok');await p.mouse.down();await p.waitForTimeout(550);X.seg.meio=await estadoOk();await p.mouse.up();await p.waitForTimeout(350);X.seg.solto={...await estadoOk(),apagou:dels()};   // a meio e largar: recua
 await p.hover('#cf-ok');await p.mouse.down();await p.waitForTimeout(300);await p.mouse.move(8,8);await p.waitForTimeout(300);X.seg.fora=await estadoOk();await p.mouse.up();await p.waitForTimeout(250);X.seg.foraFim={...await estadoOk(),apagou:dels()};   // sair do botão cancela
 await p.focus('#cf-ok');await p.keyboard.press('Space');await p.waitForTimeout(300);X.seg.espacoCurto={...await estadoOk(),apagou:dels()};                  // Espaço rápido: não apaga
 await p.keyboard.down('Space');await p.waitForTimeout(400);X.seg.espacoMeio=await estadoOk();await p.waitForTimeout(1000);await p.keyboard.up('Space');await p.waitForTimeout(900);   // Espaço mantido: apaga
 X.seg.espacoLongo={...await estadoOk(),apagou:dels(),ecra:await p.evaluate(()=>S.screen),existe:est.recs.some(x=>x.id===1)};
 await abrirApagar(2);await segurar('#cf-ok',1400);await p.waitForTimeout(900);                                                                                       // rato mantido: apaga
 X.seg.rato={...await estadoOk(),apagou:dels(),ecra:await p.evaluate(()=>S.screen),existe:est.recs.some(x=>x.id===2)};
 await abrirApagar(3);await p.evaluate(()=>document.getElementById('cf-ok').click());await p.waitForTimeout(700);                                                     // leitor de ecrã: ativar confirma logo
 X.seg.leitor={...await estadoOk(),apagou:dels(),existe:est.recs.some(x=>x.id===3)};
 await abrirApagar(6);await p.keyboard.press('Escape');await p.waitForTimeout(300);X.seg.esc={...await estadoOk(),apagou:dels(),existe:est.recs.some(x=>x.id===6)};
 await abrirApagar(6);await p.click('#cf-nao');await p.waitForTimeout(300);X.seg.cancelar={...await estadoOk(),apagou:dels(),existe:est.recs.some(x=>x.id===6)};
 // a mesma janela por baixo de tudo: pergunta normal (sem segurar) continua a confirmar com um clique e com o foco em «Confirmar»
 X.seg.normal=await p.evaluate(async()=>{const pr=confirmar('Pergunta simples?',{ok:'Sim, avança'});await new Promise(r=>setTimeout(r,300));const ok=document.getElementById('cf-ok');const r={hold:ok.classList.contains('hold'),texto:ok.textContent.trim(),foco:document.activeElement&&document.activeElement.id};ok.click();r.res=await pr;return r;});
 const SRC=fs.readFileSync(FILE,'utf8');const corpo=nome=>{const i=SRC.indexOf('function '+nome+'(');return i<0?'':SRC.slice(i,i+1800);};
 X.seg.fonte={neg:/segurar:true/.test(corpo('apagarNegocioPerguntar')),doc:/segurar:true/.test(corpo('docnApagar')),eot:/segurar:true/.test(corpo('eotApagarManual')),ficha:/_real\?\{ok:'Apagar',perigo:true,segurar:true\}:undefined/.test(corpo('fmLimpar'))};
 await C.ctx.close();
 });

 // ============================================================ 2. botão que vira barra de progresso
 await sec(2,async()=>{
 zerar();const V=await abrir('v1');const vp=V.p;X.prog={};
 // -- Guardar
 await vp.evaluate(()=>{const r=S.records.find(x=>x.id===2);setState({selected:r,form:Object.assign(recordToForm(r),{obs:'nota nova'}),screen:'edit'});});await vp.waitForTimeout(700);
 const gBtns=()=>vp.evaluate(()=>[...document.querySelectorAll('[data-action="save-record"]')].map(e=>({prog:e.classList.contains('prog'),indet:e.classList.contains('indet'),dis:e.disabled,busy:e.getAttribute('aria-busy'),txt:(e.querySelector('.fb-t')||e).textContent.trim(),larg:Math.round(e.getBoundingClientRect().width)})));
 X.prog.guardarAntes=await gBtns();est.delay.baviera_control=1200;
 await vp.click('#app .hdr [data-action="save-record"]');await vp.waitForTimeout(300);X.prog.guardarDurante=await gBtns();
 await vp.waitForFunction(()=>S.screen==='list',null,{timeout:20000});est.delay.baviera_control=0;X.prog.guardarFim={cel:!!(await vp.$('#cel')),patch:est.escritas.filter(e=>e[0]==='PATCH').length,prog:await vp.evaluate(()=>Object.keys(S.prog||{}))};
 // -- Gerar PDF (Folha de Negócio)
 await vp.evaluate(()=>{S.acordoAberto=null;setState({screen:'detail',selected:S.records.find(r=>r.id===4)});});await vp.waitForTimeout(600);
 await vp.click('[data-action="folha-abrir"]');await vp.waitForSelector('#fn-box [data-action="folha-pdf"]');await vp.waitForTimeout(500);
 est.storageDelay=1000;est.delay.documentos_emitidos=500;
 const pBtn=()=>vp.evaluate(()=>{const e=document.querySelector('#fn-box .ac-acts .btn');return e?{prog:e.classList.contains('prog'),ok:e.classList.contains('ok'),dis:e.disabled,p:parseFloat(e.style.getPropertyValue('--p')||'0'),txt:([...e.querySelectorAll('.fb-t')].map(x=>x.textContent)[0]||e.textContent).trim(),ck:!!e.querySelector('.fb-ck')}:null;});
 X.prog.pdfAntes=await pBtn();
 const [pop]=await Promise.all([vp.context().waitForEvent('page',{timeout:15000}),vp.click('[data-action="folha-pdf"]')]);
 X.prog.pdfAmostras=[];for(let i=0;i<45;i++){X.prog.pdfAmostras.push(await pBtn());await vp.waitForTimeout(110);}
 await pop.close().catch(()=>{});est.storageDelay=0;est.delay.documentos_emitidos=0;
 // -- Carregar um documento (frente e verso)
 const foto=(p_,w,hh,rot)=>p_.evaluate(async([w,hh,rot])=>{const c=document.createElement('canvas');c.width=w;c.height=hh;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,w,hh);gr.addColorStop(0,'#c9d3df');gr.addColorStop(1,'#7f97b3');g.fillStyle=gr;g.fillRect(0,0,w,hh);
   const id=g.getImageData(0,0,w,hh),d=id.data;let s=rot.length*7919;for(let i=0;i<d.length;i+=4){s=(s*1664525+1013904223)>>>0;const n=((s>>>24)&15)-8;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}g.putImageData(id,0,0);
   g.fillStyle='#0b1220';g.font=Math.round(hh/7)+'px sans-serif';g.fillText(rot,w/16,hh/2);const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',0.92));const a=new Uint8Array(await bl.arrayBuffer());let bin='';for(let i=0;i<a.length;i+=0x8000)bin+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(bin);},[w,hh,rot]).then(x=>Buffer.from(x,'base64'));
 await vp.evaluate(()=>{const r=S.records.find(x=>x.id===1);S.fmNeg=null;S.formCompleto=false;S.docn={};S.docnEst={};S.docnMsg='';S.prog={};setState({selected:r,form:recordToForm(r),screen:'edit',error:''});});await vp.waitForTimeout(900);
 est.storageDelay=1300;est.delay.documentos_carregados=250;
 const f1=await foto(vp,2400,1600,'FRENTE'),f2=await foto(vp,2400,1600,'VERSO');
 const linhaUp=()=>vp.evaluate(()=>{const e=document.querySelector('#ne-t-docs [data-docn="cartao_cidadao"]');if(!e)return null;const bt=e.querySelector('button.prog');return {prog:!!bt,p:bt?parseFloat(bt.style.getPropertyValue('--p')||'0'):null,indet:bt?bt.classList.contains('indet'):null,dis:bt?bt.disabled:null,txt:bt?([...bt.querySelectorAll('.fb-t')].map(x=>x.textContent)[0]||'').trim():null,sub:[...e.querySelectorAll('.ne-doc-t small')].map(x=>x.textContent.trim()),
   outros:[...document.querySelectorAll('#ne-t-docs button[data-action="docn-escolher"]')].map(x=>x.disabled),abrir:!!e.querySelector('[data-action="docn-abrir"]')};});
 await vp.evaluate(()=>{window.__pp=[];const f=()=>{const e=document.querySelector('#ne-t-docs [data-docn="cartao_cidadao"] button.prog');if(e){const x={p:parseFloat(e.style.getPropertyValue('--p')||'0'),t:([...e.querySelectorAll('.fb-t')].map(y=>y.textContent)[0]||'').trim(),dis:e.disabled},l=window.__pp[window.__pp.length-1];if(!l||l.p!==x.p||l.t!==x.t)window.__pp.push(x);}requestAnimationFrame(f);};f();});
 const [fc]=await Promise.all([vp.waitForEvent('filechooser',{timeout:15000}),vp.click('#ne-t-docs [data-docn="cartao_cidadao"] button[data-action="docn-escolher"][data-modo="novo"]')]);
 await fc.setFiles([{name:'frente.jpg',mimeType:'image/jpeg',buffer:f1},{name:'verso.jpg',mimeType:'image/jpeg',buffer:f2}]);
 X.prog.upAmostras=[];for(let i=0;i<150;i++){const a=await linhaUp();X.prog.upAmostras.push(a);if(!(await vp.evaluate(()=>!!S._docnAtivo)))break;await vp.waitForTimeout(60);}
 await vp.waitForTimeout(500);X.prog.upFim=await linhaUp();X.prog.upPassos=await vp.evaluate(()=>window.__pp);est.storageDelay=0;est.delay.documentos_carregados=0;
 // -- Descarregar tudo (zip)
 est.storageDelay=500;
 const zBtn=()=>vp.evaluate(()=>{const e=document.querySelector('#ne-t-docs .ne-docs-top .btn');return e?{prog:e.classList.contains('prog'),ok:e.classList.contains('ok'),dis:e.disabled,act:e.dataset.action,p:parseFloat(e.style.getPropertyValue('--p')||'0'),txt:([...e.querySelectorAll('.fb-t')].map(x=>x.textContent)[0]||e.textContent).trim()}:null;});
 X.prog.zipAntes=await zBtn();
 const dzP=vp.waitForEvent('download',{timeout:30000});await vp.click('#ne-t-docs [data-action="docn-tudo"]');   // a pasta só sai no fim: mede-se enquanto se prepara
 X.prog.zipAmostras=[];{let viuOk=false;for(let i=0;i<150;i++){const a=await zBtn();X.prog.zipAmostras.push(a);if(a&&a.ok)viuOk=true;if(viuOk&&a&&!a.prog)break;await vp.waitForTimeout(80);}}
 const dz=await dzP;X.prog.zipNome=dz.suggestedFilename();est.storageDelay=0;
 await V.ctx.close();
 // -- Excel completo (chefe)
 zerar();const CX=await abrir('c1');const cp=CX.p;await cp.evaluate(()=>setState({gppSec:'exportar'}));await cp.waitForSelector('[data-action="export-xlsx"]');await cp.waitForTimeout(400);
 est.delayTodos=45;
 const xBtn=()=>cp.evaluate(()=>{const e=document.querySelector('[data-action="export-xlsx"]');return e?{prog:e.classList.contains('prog'),ok:e.classList.contains('ok'),dis:e.disabled,p:parseFloat(e.style.getPropertyValue('--p')||'0'),txt:([...e.querySelectorAll('.fb-t')].map(x=>x.textContent)[0]||e.textContent).trim()}:null;});
 X.prog.xlsxAntes=await xBtn();
 const dxP=cp.waitForEvent('download',{timeout:60000});await cp.click('[data-action="export-xlsx"]');
 X.prog.xlsxAmostras=[];{let viuOk=false;for(let i=0;i<200;i++){const a=await xBtn();X.prog.xlsxAmostras.push(a);if(a&&a.ok)viuOk=true;if(viuOk&&a&&!a.prog)break;await cp.waitForTimeout(80);}}
 const dx=await dxP;X.prog.xlsxNome=dx.suggestedFilename();est.delayTodos=0;
 await CX.ctx.close();
 });

 // ============================================================ 3. esqueleto com passagem
 await sec(3,async()=>{
 zerar();X.sk={};
 est.delay.profiles=700;est.delay.baviera_control=1500;
 const S1=await abrir('v1',{semEspera:true});const sp=S1.p;await sp.waitForSelector('[data-sk="app"]',{timeout:8000});
 X.sk.pagina=await sp.evaluate(()=>{const e=document.querySelector('[data-sk="app"]');const k=e.querySelector('.sk');return {role:e.getAttribute('role'),sr:(e.querySelector('.sr-only')||{}).textContent,cartoes:e.querySelectorAll('.sk-card').length,blocos:e.querySelectorAll('.sk').length,brilho:getComputedStyle(k,'::after').animationName,fase:e.style.getPropertyValue('--sk-d'),textoAntigo:/A carregar\.\.\./.test(document.getElementById('app').textContent)};});
 await sp.waitForFunction(()=>!document.querySelector('[data-sk="app"]')&&S.screen==='list',null,{timeout:20000});
 X.sk.passagem=await sp.evaluate(()=>{const al=[...document.querySelectorAll('#app .hdr,#app .content > *')];return {fantasmas:document.querySelectorAll('.sk-ghost').length,esqueletos:document.querySelectorAll('[data-sk]').length,alvos:al.length,animados:al.filter(e=>e.getAnimations().length).length};});
 await sp.waitForFunction(()=>!document.querySelector('.sk-ghost'),null,{timeout:5000});X.sk.fantasmasFim=await sp.evaluate(()=>document.querySelectorAll('.sk-ghost').length);
 // lista de negócios: só esqueleto enquanto não há nada para mostrar
 est.delay.baviera_control=1200;await sp.evaluate(()=>{S.records=[];S.statusFilter='Funil';setState({screen:'list'});loadRecords();});await sp.waitForTimeout(350);
 X.sk.lista=await sp.evaluate(()=>{const e=document.querySelector('[data-sk="lista"]');return e?{cartoes:e.querySelectorAll('.sk-card').length,role:e.getAttribute('role'),sr:(e.querySelector('.sr-only')||{}).textContent}:null;});
 await sp.waitForFunction(()=>!document.querySelector('[data-sk="lista"]')&&document.querySelectorAll('#app .vcard:not(.sk-card)').length>0,null,{timeout:15000});X.sk.listaFim=await sp.evaluate(()=>({cartoes:document.querySelectorAll('#app .vcard:not(.sk-card)').length,fantasmas:document.querySelectorAll('.sk-ghost').length}));
 // stock do vendedor
 est.delay.baviera_control=0;est.stockDelay=1300;await sp.evaluate(()=>{S.stockLoaded=false;S.stock=[];setState({screen:'stockvend'});loadStockPublico().then(()=>render());});await sp.waitForTimeout(350);
 X.sk.stock=await sp.evaluate(()=>{const e=document.querySelector('[data-sk="stock"]');return e?{caixas:e.querySelectorAll('.sk-box').length,role:e.getAttribute('role')}:null;});
 await sp.waitForFunction(()=>S.stockLoaded&&!document.querySelector('[data-sk="stock"]'),null,{timeout:15000});X.sk.stockFim=await sp.evaluate(()=>({cartoes:document.querySelectorAll('#app .stock-card:not(.sk-box)').length,fantasmas:document.querySelectorAll('.sk-ghost').length}));
 await S1.ctx.close();
 // sem movimento: o esqueleto fica quieto e não há fantasma
 zerar();est.delay.profiles=500;est.delay.baviera_control=1100;
 const S2=await abrir('v1',{semEspera:true,reduzir:true});const rp=S2.p;await rp.waitForSelector('[data-sk="app"]',{timeout:8000});
 X.sk.reduzido={brilho:await rp.evaluate(()=>{const k=document.querySelector('[data-sk="app"] .sk');return parseFloat(getComputedStyle(k,'::after').animationDuration);})};
 let fantasmas=0;const t0=Date.now();while(Date.now()-t0<9000){fantasmas=Math.max(fantasmas,await rp.evaluate(()=>document.querySelectorAll('.sk-ghost').length).catch(()=>0));if(await rp.evaluate(()=>!document.querySelector('[data-sk]')&&S.screen==='list').catch(()=>false)){await rp.waitForTimeout(500);break;}await rp.waitForTimeout(40);}
 X.sk.reduzido.fantasmas=Math.max(fantasmas,await rp.evaluate(()=>document.querySelectorAll('.sk-ghost').length));X.sk.reduzido.chegou=await rp.evaluate(()=>S.screen);
 await S2.ctx.close();
 });

 // ============================================================ 4. menus que crescem a partir do botão
 await sec(4,async()=>{
 zerar();X.menu={};
 const F=await abrir('f1');const fp=F.p;
 const medirMenu=async(p_)=>{const bb=await p_.locator('.conta-btn').boundingBox();await p_.locator('.conta-btn').click();await p_.waitForSelector('#app .conta-menu');
   const a=await p_.evaluate(()=>{const m=document.querySelector('#app .conta-menu');const an=m.getAnimations();const kf=an[0]?an[0].effect.getKeyframes():[];return {n:an.length,escala:kf.some(k=>k.transform&&/scale/.test(String(k.transform))),origem:m.style.transformOrigin};});
   await p_.waitForTimeout(450);const f=await p_.evaluate(()=>{const m=document.querySelector('#app .conta-menu');const r=m.getBoundingClientRect();return {l:r.left,t:r.top,w:r.width,h:r.height,alvo:!!document.querySelector('[data-action="cel-toggle"]')};});
   const [ox,oy]=String(a.origem).split(' ').map(parseFloat);const cx=bb.x+bb.width/2-f.l,cy=bb.y+bb.height/2-f.t;
   return {n:a.n,escala:a.escala,origem:a.origem,dx:Math.abs(ox-Math.max(-120,Math.min(f.w+120,cx))),dy:Math.abs(oy-Math.max(-120,Math.min(f.h+120,cy))),celItem:f.alvo};};
 X.menu.pc=await medirMenu(fp);
 await fp.mouse.click(300,20);await fp.waitForTimeout(40);X.menu.fechar={fantasma:await fp.evaluate(()=>document.querySelectorAll('body > .conta-menu').length),noEcra:await fp.evaluate(()=>!!document.querySelector('#app .conta-menu'))};
 await fp.waitForTimeout(700);X.menu.fecharFim=await fp.evaluate(()=>document.querySelectorAll('body > .conta-menu').length);
 // (a pesquisa das EOTs, no computador, no mesmo ecrã do financeiro)
 X.busca={};
 const larg=p_=>p_.evaluate(()=>{const c=document.querySelector('.eo-bar .eot-busca-c'),bar=document.querySelector('.eo-bar');return c&&bar?{c:Math.round(c.getBoundingClientRect().width),barra:Math.round(bar.getBoundingClientRect().width)}:null;});
 X.busca.pcRepouso={...await larg(fp),ic:await fp.evaluate(()=>getComputedStyle(document.querySelector('.eot-busca-ic')).display),x:await fp.evaluate(()=>getComputedStyle(document.querySelector('.eot-busca-x')).display),visivel:await fp.locator('#eot-q').isVisible()};
 await fp.locator('#eot-q').click();await fp.waitForTimeout(700);X.busca.pcFoco=await larg(fp);
 await fp.keyboard.type('silva');await fp.waitForTimeout(300);await fp.mouse.click(700,400);await fp.waitForTimeout(700);X.busca.pcTexto={...await larg(fp),valor:await fp.inputValue('#eot-q')};
 await fp.locator('[data-action="eot-q-limpar"]').click();await fp.waitForTimeout(300);await fp.mouse.click(700,420);await fp.waitForTimeout(700);X.busca.pcVazio=await larg(fp);
 await F.ctx.close();
 // sem movimento: o menu abre só com fade
 const FR=await abrir('f1',{reduzir:true});X.menu.reduzido=await medirMenu(FR.p);await FR.ctx.close();
 });

 // ============================================================ 5. pesquisa das EOTs no telemóvel
 await sec(5,async()=>{
 zerar();
 const M=await abrir('f1',{movel:true,vp:{width:390,height:844}});const m=M.p;
 const est_=()=>m.evaluate(()=>{const e=document.querySelector('.eot-busca'),c=document.querySelector('.eot-busca-c'),ic=document.querySelector('.eot-busca-ic'),x=document.querySelector('.eot-busca-x'),i=document.getElementById('eot-q');
   const vis=el=>!!el&&getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().width>0;const r=ic?ic.getBoundingClientRect():{width:0,height:0};
   return {aberta:!!e&&e.classList.contains('aberta'),campo:vis(c),ic:vis(ic),icW:Math.round(r.width),icH:Math.round(r.height),icNome:ic?ic.getAttribute('aria-label'):null,icExp:ic?ic.getAttribute('aria-expanded'):null,fechar:vis(x),limpar:vis(document.querySelector('[data-action="eot-q-limpar"]')),foco:document.activeElement&&document.activeElement.id,larg:Math.round(i?i.getBoundingClientRect().width:0),semScroll:document.documentElement.scrollWidth<=innerWidth+1,altoI:Math.round(i?i.getBoundingClientRect().height:0)};});
 X.busca.movRepouso=await est_();
 await m.locator('.eot-busca-ic').tap();await m.waitForTimeout(450);X.busca.movAberta=await est_();
 await m.keyboard.type('carmin');await m.waitForTimeout(350);X.busca.movTexto={...await est_(),linhas:await m.evaluate(()=>document.querySelectorAll('.fin-tbl tbody tr').length)};
 await m.locator('[data-action="eot-q-limpar"]').tap();await m.waitForTimeout(350);X.busca.movLimpa=await est_();
 await m.locator('[data-action="eot-busca-fechar"]').tap();await m.waitForTimeout(350);X.busca.movFechada=await est_();
 await m.evaluate(()=>setState({screen:'notificacoes'}));await m.waitForTimeout(500);
 X.busca.movNotifF=await m.evaluate(()=>({barra:!!document.querySelector('.eot-busca'),ic:!!document.querySelector('.eot-busca-ic')}));
 await M.ctx.close();
 const MV=await abrir('v1',{movel:true,vp:{width:390,height:844}});const mv=MV.p;
 await mv.evaluate(()=>setState({screen:'vnotif'}));await mv.waitForTimeout(500);
 X.busca.movNotifV=await mv.evaluate(()=>{const e=document.querySelector('.eo-bar .eot-busca');const c=e&&e.querySelector('.eot-busca-c');return {barra:!!e,aberta:!!e&&e.classList.contains('aberta'),ic:!!(e&&e.querySelector('.eot-busca-ic')),campo:!!c&&getComputedStyle(c).display!=='none'};});
 await mv.evaluate(()=>setState({screen:'veot'}));await mv.waitForTimeout(500);
 X.busca.movVend={ic:await mv.locator('.eot-busca-ic').isVisible(),campo:await mv.locator('#eot-q').isVisible()};
 await MV.ctx.close();
 });

 // ============================================================ 6. celebração
 await sec(6,async()=>{
 X.cel={};
 const caso=async(quem,id,para,extra,o)=>{o=o||{};zerar();const P=await abrir(quem,o);const q=P.p;
   await q.evaluate(([id,para,extra])=>{const r=S.records.find(x=>x.id===id);setState({selected:r,form:Object.assign(recordToForm(r),{status:para},extra||{}),screen:'edit'});},[id,para,extra||{}]);await q.waitForTimeout(600);
   const sel=o.movel?'#app .ne-foot [data-action="save-record"]':'#app .hdr [data-action="save-record"]';
   const bb=await q.locator(sel).first().boundingBox();if(o.falha)est.falhaPatch=true;
   await q.locator(sel).first().click();
   await q.waitForTimeout(o.espera||900);
   const dom=await q.evaluate(()=>{const c=document.getElementById('cel');if(!c)return null;const tint=c.querySelector('.cel-tinta'),an=tint?tint.getAnimations():[],kf=an[0]?an[0].effect.getKeyframes():[];
     return {role:c.getAttribute('role'),texto:c.textContent.replace(/\s+/g,' ').trim(),retail:c.classList.contains('cel-retail'),reduz:c.classList.contains('cel-reduz'),cx:parseFloat(c.style.getPropertyValue('--cx')),cy:parseFloat(c.style.getPropertyValue('--cy')),baloes:c.querySelectorAll('.cel-b').length,confetti:c.querySelectorAll('.cel-p').length,
       svg:!!c.querySelector('svg .cel-ck-c')&&!!c.querySelector('svg .cel-ck-t'),tintaAnim:an.length,tintaDe:kf[0]?String(kf[0].clipPath):'',tintaA:kf[1]?String(kf[1].clipPath):'',tintaDisplay:tint?getComputedStyle(tint).display:'',balDisplay:getComputedStyle(c.querySelector('.cel-bal')).display,
       cartao:(()=>{const r=c.querySelector('.cel-card').getBoundingClientRect();return {l:Math.round(r.left),r:Math.round(r.right)};})(),semScroll:document.documentElement.scrollWidth<=innerWidth+1,fab:(()=>{const f=document.querySelector('.fab');return f?getComputedStyle(f).visibility:'sem';})(),z:getComputedStyle(c).zIndex};});
   return {P,q,dom,bb,patch:est.escritas.filter(e=>e[0]==='PATCH'||e[0]==='POST').map(e=>e[0]),ecra:await q.evaluate(()=>S.screen),erro:await q.evaluate(()=>S.error||'')};};
 const fecha=async c=>{await c.P.ctx.close();};
 // Quente → Retail (chefe): tudo o que a festa tem; o visto fecha o círculo e só depois desenha-se
 let c=await caso('c1',1,'Retail',{},{espera:350});X.cel.retail=c.dom;X.cel.retailBb=c.bb;X.cel.retailPatch=c.patch;
 X.cel.amostras=await c.q.evaluate(()=>new Promise(res=>{const out=[];const t0=performance.now();const ci=document.querySelector('.cel-ck-c'),tk=document.querySelector('.cel-ck-t'),t=document.querySelector('.cel-t');
   const f=()=>{out.push([Math.round(performance.now()-t0),parseFloat(getComputedStyle(ci).strokeDashoffset),parseFloat(getComputedStyle(tk).strokeDashoffset),parseFloat(getComputedStyle(t).opacity)]);if(performance.now()-t0<2800)requestAnimationFrame(f);else res(out);};f();}));
 X.cel.baloesSobem=await c.q.evaluate(()=>new Promise(res=>{const b=document.querySelector('.cel-b');const a=b.getBoundingClientRect().top;setTimeout(()=>res([a,b.getBoundingClientRect().top]),700);}));
 const porCima=()=>{const t=document.getElementById('bm-toast'),f=document.getElementById('cel');if(!t||!f)return null;const ct=getComputedStyle(t);return {naFrente:t.parentElement===f.parentElement&&ct.position==='fixed'&&Number(ct.zIndex)>Number(getComputedStyle(f).zIndex)&&/show/.test(t.className)&&+ct.opacity>0.9,z:ct.zIndex,texto:t.textContent.trim()};};
 // o texto da festa é branco sobre um degradê (o axe não o mede): o pior ponto é a cor mais clara do degradê; o chip é um comprimido branco com a cor da festa; nada de texto com opacidade
 const contrasteCel=()=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});const c=document.getElementById('cel');if(!c)return null;const cs=getComputedStyle(c);
   const parse=x=>{const t=String(x).trim();const m=t.match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);return [n>>16,(n>>8)&255,n&255];}const r=t.match(/rgba?\(([^)]+)\)/);return r?r[1].split(',').slice(0,3).map(Number):null;};
   const lum=k=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(k[0])+0.7152*f(k[1])+0.0722*f(k[2]);};
   const rat=(x,y)=>{const a=lum(x),b=lum(y);return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);};
   const A=parse(cs.getPropertyValue('--cel-a')),B=parse(cs.getPropertyValue('--cel-b')),br=[255,255,255];const chip=c.querySelector('.cel-chip'),cc=chip?getComputedStyle(chip):null;
   const op=sel=>{const e=c.querySelector(sel);return e?+getComputedStyle(e).opacity:null;};
   return {a:Math.round(rat(br,A)*100)/100,b:Math.round(rat(br,B)*100)/100,chip:cc?Math.round(rat(parse(cc.color),parse(cc.backgroundColor))*100)/100:null,op:[op('.cel-t'),op('.cel-s'),op('.cel-m'),op('.cel-x')],branco:getComputedStyle(c).color};};
 X.cel.zToast=await c.q.evaluate(`(()=>{toast('Teste do aviso por cima da festa');return new Promise(res=>setTimeout(()=>res((${porCima.toString()})()),400));})()`);
 await c.q.keyboard.press('Escape');await c.q.waitForTimeout(250);X.cel.escLogo=await c.q.evaluate(()=>!!document.getElementById('cel'));await c.q.waitForTimeout(1600);X.cel.escFim=await c.q.evaluate(()=>!!document.getElementById('cel'));await fecha(c);
 // Quente → Carteira (chefe, usada com a mota do stock): azul; fecha com um clique
 c=await caso('c1',6,'Carteira',{stock_id:31});X.cel.carteira=c.dom;X.cel.contrCarteira=await c.q.evaluate(contrasteCel);await c.q.mouse.click(600,300);await c.q.waitForTimeout(1700);X.cel.cliqueFim=await c.q.evaluate(()=>!!document.getElementById('cel'));await fecha(c);
 // Adiado → Retail: também vem do funil; e fecha sozinha
 c=await caso('c1',8,'Retail',{});X.cel.adiado=c.dom;X.cel.contrRetail=await c.q.evaluate(contrasteCel);await c.q.waitForTimeout(5600);X.cel.sozinha=await c.q.evaluate(()=>!!document.getElementById('cel'));await fecha(c);
 // o que NÃO festeja
 c=await caso('c1',1,'Morno',{});X.cel.morno={dom:c.dom,patch:c.patch};await fecha(c);
 c=await caso('c1',5,'Carteira',{});X.cel.retailCarteira={dom:c.dom,patch:c.patch,erro:c.erro};await fecha(c);
 c=await caso('c1',7,'Retail',{});X.cel.perdido={dom:c.dom,patch:c.patch};await fecha(c);
 c=await caso('c1',1,'Retail',{},{falha:true});X.cel.falha={dom:c.dom,patch:c.patch,ecra:c.ecra,erro:c.erro};await fecha(c);
 // um negócio novo registado logo em Retail (formulário rápido) também não festeja
 zerar();{const P=await abrir('c1');const q=P.p;await q.evaluate(()=>{setState({selected:null,form:Object.assign(emptyForm(),{status:'Retail',id_cliente:'Cliente Novo Direto',model:'R 1300 GS',type:'MN',venda_direta:1}),screen:'edit',error:''});});await q.waitForTimeout(600);
   const bt=q.locator('#app [data-action="save-record"]').first();await bt.click();await q.waitForTimeout(1000);X.cel.novo={dom:await q.evaluate(()=>!!document.getElementById('cel')),patch:est.escritas.map(e=>e[0]),ecra:await q.evaluate(()=>S.screen),erro:await q.evaluate(()=>S.error||'')};await P.ctx.close();}
 // desligada neste dispositivo
 c=await caso('c1',1,'Retail',{},{cel:'nao'});X.cel.desligada={dom:c.dom,patch:c.patch};
 await c.q.evaluate(()=>setState({screen:'list',selected:null}));await c.q.waitForTimeout(500);
 const tg=c.q.locator('[data-action="cel-toggle"]').first();X.cel.toggle={existe:await tg.count(),pressed:await tg.getAttribute('aria-pressed')};
 await tg.click();await c.q.waitForTimeout(1200);X.cel.ligar={ls:await c.q.evaluate(()=>localStorage.getItem('bm_cel')),previa:await c.q.evaluate(()=>{const e=document.getElementById('cel');return e?e.textContent.replace(/\s+/g,' ').trim():null;}),pressed:await c.q.locator('[data-action="cel-toggle"]').first().getAttribute('aria-pressed')};
 await c.q.keyboard.press('Escape');await c.q.waitForTimeout(1600);
 await c.q.locator('[data-action="cel-toggle"]').first().click();await c.q.waitForTimeout(500);X.cel.desligar={ls:await c.q.evaluate(()=>localStorage.getItem('bm_cel')),festa:await c.q.evaluate(()=>!!document.getElementById('cel')),toast:await c.q.evaluate(()=>(document.getElementById('bm-toast')||{textContent:''}).textContent)};await fecha(c);
 // vendedor: também festeja, e o aviso do mês chega por cima da festa
 c=await caso('v1',6,'Carteira',{stock_id:31},{espera:1100});X.cel.vendedor={dom:c.dom,toast:await c.q.evaluate(porCima)};await fecha(c);
 // o financeiro nunca vê o interruptor
 zerar();{const P=await abrir('f1');X.cel.financeiro=await P.p.evaluate(()=>document.querySelectorAll('[data-action="cel-toggle"]').length);await P.p.locator('.conta-btn').click();await P.p.waitForTimeout(300);X.cel.financeiroMenu=await P.p.evaluate(()=>document.querySelectorAll('[data-action="cel-toggle"]').length);await P.ctx.close();}
 // sem movimento: cartão quieto e completo, sem balões
 c=await caso('c1',1,'Retail',{},{reduzir:true,espera:500});X.cel.reduzido=c.dom;X.cel.contrReduzido=await c.q.evaluate(contrasteCel);X.cel.reduzidoDash=await c.q.evaluate(()=>({c:parseFloat(getComputedStyle(document.querySelector('.cel-ck-c')).strokeDashoffset),t:parseFloat(getComputedStyle(document.querySelector('.cel-ck-t')).strokeDashoffset)}));await fecha(c);
 // telemóvel
 c=await caso('c1',1,'Retail',{},{movel:true,vp:{width:390,height:844},espera:1500});X.cel.movel=c.dom;await fecha(c);
 });

 const T=X;const near=(a,b,d)=>Math.abs(a-b)<=d;const am=T.cel.amostras||[];
 const circuloFechou=am.find(s=>s[1]<=0.5),vistoTerminou=am.find(s=>s[2]<=0.5),primeira=am[0]||[0,0,0,0];
 const subiu=(T.cel.baloesSobem||[0,0]);const lbl=s=>(s&&s.txt)||'';
 const prog=T.prog;const mono=L=>L.every((x,i)=>i===0||x>=L[i-1]-1e-9);const distintos=L=>new Set(L.map(x=>Math.round(x*100))).size;
 const upProg=prog.upAmostras.filter(a=>a&&a.prog);const upP=upProg.map(a=>a.p);const pas=prog.upPassos||[];
 const pdfA=prog.pdfAmostras.filter(Boolean);const pdfProg=pdfA.filter(a=>a.prog&&!a.ok);const pdfOk=pdfA.find(a=>a.ok);
 const zipA=prog.zipAmostras.filter(Boolean);const xA=prog.xlsxAmostras.filter(Boolean);const xProg=xA.filter(a=>a.prog&&!a.ok);
 const ok={
  // 1. segurar
  'apagar negócio: a janela pede para manter o botão «Manter para apagar» premido, com o foco em «Cancelar», a dica dita e sem a barra «Sim/Não» antiga (e abre a crescer)':()=>/Apagar o negócio de «Joaquim Silva»/.test(T.seg.janela.msg)&&T.seg.janela.hold&&T.seg.janela.btn==='Manter para apagar'&&T.seg.janela.foco==='cf-nao'&&/1 segundo/.test(T.seg.janela.dica)&&T.seg.janela.descr==='cf-dica'&&!T.seg.janela.barraAntiga&&T.seg.janela.animada>=1,
  'um clique rápido não apaga (o botão nem chega a encher)':()=>T.seg.rapido.aberta&&T.seg.rapido.apagou===0&&T.seg.rapido.p<0.3,
  'manter premido enche o botão (a meio, entre 30% e 95%) e largar antes do fim recua sem apagar':()=>T.seg.meio.segura&&T.seg.meio.p>0.3&&T.seg.meio.p<0.95&&T.seg.solto.aberta&&T.seg.solto.p===0&&!T.seg.solto.segura&&T.seg.solto.apagou===0,
  'sair do botão com o rato premido cancela (sem apagar)':()=>!T.seg.fora.segura&&T.seg.fora.p===0&&T.seg.foraFim.aberta&&T.seg.foraFim.apagou===0,
  'teclado: Espaço rápido não apaga; Espaço mantido ~1 s apaga e volta à lista':()=>T.seg.espacoCurto.aberta&&T.seg.espacoCurto.apagou===0&&T.seg.espacoMeio.segura&&!T.seg.espacoLongo.aberta&&T.seg.espacoLongo.apagou===1&&T.seg.espacoLongo.ecra==='list'&&!T.seg.espacoLongo.existe,
  'rato mantido ~1 s apaga o negócio (DELETE enviado) e volta à lista':()=>!T.seg.rato.aberta&&T.seg.rato.apagou===2&&T.seg.rato.ecra==='list'&&!T.seg.rato.existe,
  'com leitor de ecrã (ativar o botão, sem ponteiro) confirma logo, para ninguém ficar sem a ação':()=>!T.seg.leitor.aberta&&T.seg.leitor.apagou===3&&!T.seg.leitor.existe,
  'Esc e «Cancelar» fecham sem apagar':()=>!T.seg.esc.aberta&&T.seg.esc.existe&&T.seg.esc.apagou===3&&!T.seg.cancelar.aberta&&T.seg.cancelar.existe&&T.seg.cancelar.apagou===3,
  'uma pergunta simples (sem segurar) continua com um clique e o foco em «Confirmar»':()=>!T.seg.normal.hold&&T.seg.normal.texto==='Sim, avança'&&T.seg.normal.foco==='cf-ok'&&T.seg.normal.res===true,
  'segurar está ligado a apagar negócio, documento, EOT à mão e ficha de margem gravada (o rascunho limpa-se à vontade)':()=>T.seg.fonte.neg&&T.seg.fonte.doc&&T.seg.fonte.eot&&T.seg.fonte.ficha,
  // 2. progresso
  'Guardar: os dois botões do ecrã viram barra (corre, desligados, aria-busy) com a mesma ação, e voltam ao normal; um Morno que fica Morno não festeja':()=>T.prog.guardarAntes.length===2&&T.prog.guardarAntes.every(x=>!x.prog&&!x.dis)&&T.prog.guardarDurante.length===2&&T.prog.guardarDurante.every(x=>x.prog&&x.indet&&x.dis&&x.busy==='true'&&/A guardar/.test(x.txt))&&!T.prog.guardarFim.cel&&T.prog.guardarFim.patch===1&&!T.prog.guardarFim.prog.includes('guardar'),
  'Gerar PDF: o botão vira barra (a guardar no negócio, a encher), mostra «✓ PDF pronto» e volta a «Gerar PDF»':()=>T.prog.pdfAntes&&!T.prog.pdfAntes.prog&&T.prog.pdfAntes.txt==='Gerar PDF'&&pdfProg.length>=2&&pdfProg.every(a=>a.dis)&&pdfProg.some(a=>a.p>=0.65&&/A guardar no negócio/.test(a.txt))&&!!pdfOk&&pdfOk.ck&&/PDF pronto/.test(pdfOk.txt)&&pdfOk.p===1&&(()=>{const u=pdfA[pdfA.length-1];return u&&!u.prog&&!u.dis&&u.txt==='Gerar PDF';})(),
  'Carregar um documento: o botão vira barra que só avança (comprimir → guardar, com vários passos), os outros «Carregar» desligam e, no fim, a linha volta ao normal com o documento':()=>upProg.length>=3&&upProg.every(a=>a.dis)&&pas.length>=6&&pas.every(a=>a.dis)&&mono(pas.map(a=>a.p))&&distintos(pas.map(a=>a.p))>=5&&distintos(pas.filter(a=>/A comprimir/.test(a.t)).map(a=>a.p))>=3&&pas.some(a=>/A guardar/.test(a.t))&&upProg.some(a=>/A comprimir/.test(a.txt))&&upProg.some(a=>/A guardar/.test(a.txt))&&upProg.some(a=>a.sub.some(s=>/A comprimir|A guardar/.test(s)))&&upProg.some(a=>a.outros.some(Boolean))&&prog.upFim&&!prog.upFim.prog&&prog.upFim.abrir,
  'Descarregar tudo (zip): o botão do topo vira barra com a mesma ação, mostra «✓ Pasta descarregada» e volta ao normal':()=>prog.zipAntes&&!prog.zipAntes.prog&&prog.zipAntes.act==='docn-tudo'&&prog.zipNome==='Joaquim Silva.zip'&&zipA.some(a=>a.prog&&!a.ok&&a.dis&&a.act==='docn-tudo')&&zipA.some(a=>a.ok&&/Pasta descarregada/.test(a.txt))&&(()=>{const u=zipA[zipA.length-1];return u&&!u.prog&&!u.dis&&/Descarregar tudo/.test(u.txt);})(),
  'Excel completo: o botão enche folha a folha, mostra «✓ Excel descarregado» e volta ao normal; o ficheiro sai':()=>prog.xlsxAntes&&!prog.xlsxAntes.prog&&xProg.length>=1&&/^baviera_control_\d{4}-\d{2}-\d{2}\.xlsx$/.test(prog.xlsxNome)&&xA.some(a=>a.ok&&/Excel descarregado/.test(a.txt))&&(()=>{const u=xA[xA.length-1];return u&&!u.prog&&!u.dis;})(),
  // 3. esqueleto
  'arranque: página inteira em esqueleto (role=status, texto para leitores de ecrã, 7 cartões, brilho animado, relógio comum) e já não o «A carregar...» solto':()=>T.sk.pagina.role==='status'&&/A carregar/.test(T.sk.pagina.sr)&&T.sk.pagina.cartoes===7&&T.sk.pagina.blocos>=20&&/skVai/.test(T.sk.pagina.brilho)&&/^-\d+ms;?$/.test(T.sk.pagina.fase)&&!T.sk.pagina.textoAntigo,
  'passagem: o esqueleto sai e o conteúdo entra (um fantasma desvanece-se por cima, os cartões entram animados) e o fantasma desaparece':()=>T.sk.passagem.esqueletos===0&&T.sk.passagem.fantasmas>=1&&T.sk.passagem.alvos>=2&&T.sk.passagem.animados>=2&&T.sk.fantasmasFim===0,
  'lista de negócios vazia a carregar: 6 cartões de esqueleto (role=status) e depois os negócios, sem esqueleto nem fantasma':()=>!!T.sk.lista&&T.sk.lista.cartoes===6&&T.sk.lista.role==='status'&&/A carregar/.test(T.sk.lista.sr)&&T.sk.listaFim.cartoes>=3&&T.sk.listaFim.fantasmas<=1,
  'stock do vendedor: caixas de esqueleto enquanto carrega e depois as motas':()=>!!T.sk.stock&&T.sk.stock.caixas===4&&T.sk.stock.role==='status'&&T.sk.stockFim.cartoes>=2,
  'sem movimento: o esqueleto fica quieto (brilho parado) e passa sem fantasma':()=>T.sk.reduzido.brilho<0.01&&T.sk.reduzido.fantasmas===0&&T.sk.reduzido.chegou==='list',
  // 4. menus e pesquisa
  'menu da conta cresce a partir do botão (origem no centro do botão, escala animada) e traz o «Celebrações» só para quem festeja':()=>T.menu.pc.n>=1&&T.menu.pc.escala&&T.menu.pc.dx<=2.5&&T.menu.pc.dy<=2.5&&!T.menu.pc.celItem,
  'fechar o menu: um fantasma encolhe e desaparece, o menu verdadeiro já saiu':()=>T.menu.fechar.fantasma===1&&!T.menu.fechar.noEcra&&T.menu.fecharFim===0,
  'sem movimento: o menu abre só com fade (sem escala)':()=>T.menu.reduzido.n>=1&&!T.menu.reduzido.escala,
  'pesquisa no computador: continua à vista (campo sem ícone nem «Fechar»), em repouso estreita (≤ 480 px), alarga ao focar, fica larga com texto e volta a estreita sem texto':()=>T.busca.pcRepouso.visivel&&T.busca.pcRepouso.ic==='none'&&T.busca.pcRepouso.x==='none'&&T.busca.pcRepouso.c<=480&&T.busca.pcFoco.c>=T.busca.pcFoco.barra*0.85&&T.busca.pcTexto.valor==='silva'&&T.busca.pcTexto.c>=T.busca.pcTexto.barra*0.85&&T.busca.pcVazio.c<=480,
  'pesquisa no telemóvel: em repouso só o ícone (40×40, com nome e aria-expanded=false), sem campo':()=>!T.busca.movRepouso.campo&&T.busca.movRepouso.ic&&T.busca.movRepouso.icW>=40&&T.busca.movRepouso.icH>=40&&T.busca.movRepouso.icNome==='Procurar nas EOTs'&&T.busca.movRepouso.icExp==='false'&&!T.busca.movRepouso.aberta&&T.busca.movRepouso.semScroll,
  'tocar no ícone abre o campo com o foco (o teclado abre) e «Fechar»; escrever troca «Fechar» por «Limpar» e filtra':()=>T.busca.movAberta.aberta&&T.busca.movAberta.campo&&!T.busca.movAberta.ic&&T.busca.movAberta.foco==='eot-q'&&T.busca.movAberta.fechar&&T.busca.movAberta.larg>=250&&T.busca.movAberta.altoI>=44&&T.busca.movTexto.limpar&&!T.busca.movTexto.fechar&&T.busca.movTexto.linhas===1&&T.busca.movTexto.semScroll,
  '«Limpar» esvazia e deixa o campo aberto; «Fechar» volta ao ícone e devolve o foco ao ícone':()=>T.busca.movLimpa.aberta&&T.busca.movLimpa.campo&&T.busca.movLimpa.fechar&&!T.busca.movFechada.aberta&&T.busca.movFechada.ic&&!T.busca.movFechada.campo&&T.busca.movFechada.foco==='',
  'telemóvel: nos Avisos (só a pesquisa) fica sempre aberta, sem ícone; nas EOTs do vendedor há o ícone e o campo escondido':()=>T.busca.movNotifF.barra&&!T.busca.movNotifF.ic&&T.busca.movNotifV.barra&&T.busca.movNotifV.aberta&&!T.busca.movNotifV.ic&&T.busca.movNotifV.campo&&T.busca.movVend.ic&&!T.busca.movVend.campo,
  // 5. celebração
  'Quente → Retail festeja: cartão «Parabéns!» com o cliente e «Retail» (verde), role=status, balões, confettis, visto em SVG e a gravação feita':()=>!!T.cel.retail&&T.cel.retail.role==='status'&&/Parabéns!/.test(T.cel.retail.texto)&&/Joaquim Silva passou para Retail/.test(T.cel.retail.texto)&&T.cel.retail.retail&&T.cel.retail.baloes>=6&&T.cel.retail.confetti>=10&&T.cel.retail.svg&&T.cel.retailPatch.join()==='PATCH',
  'a tinta espalha-se a partir do botão que se carregou (círculo que cresce da posição do «Guardar» até cobrir o ecrã)':()=>!!T.cel.retail&&T.cel.retail.tintaAnim>=1&&near(T.cel.retail.cx,T.cel.retailBb.x+T.cel.retailBb.width/2,3)&&near(T.cel.retail.cy,T.cel.retailBb.y+T.cel.retailBb.height/2,3)&&/^circle\(0px at /.test(T.cel.retail.tintaDe)&&/circle\(\d+px at /.test(T.cel.retail.tintaA)&&!/circle\(0px/.test(T.cel.retail.tintaA),
  'o círculo do visto fecha-se primeiro e depois o visto desenha-se; o «Parabéns!» aparece a seguir':()=>primeira[1]>200&&primeira[2]>60&&!!circuloFechou&&circuloFechou[2]>20&&!!vistoTerminou&&vistoTerminou[0]>circuloFechou[0]&&primeira[3]<0.3&&am[am.length-1][3]>0.95,
  'os balões sobem; o aviso «Gravado» e os avisos do mês ficam por cima da festa; o botão «+» não aparece por cima':()=>subiu[1]<subiu[0]-20&&T.cel.zToast.naFrente&&Number(T.cel.zToast.z)>Number(T.cel.retail.z)&&T.cel.retail.fab!=='visible',
  'Esc fecha a festa (a tinta recolhe-se) e ela desaparece':()=>T.cel.escLogo===true&&T.cel.escFim===false,
  'Quente → Carteira festeja em azul (sem a classe verde) e um clique fecha':()=>!!T.cel.carteira&&/passou para Carteira/.test(T.cel.carteira.texto)&&!T.cel.carteira.retail&&T.cel.cliqueFim===false,
  'Adiado → Retail também vem do funil e festeja; sem fazer nada a festa fecha sozinha':()=>!!T.cel.adiado&&/Nuno Adiado passou para Retail/.test(T.cel.adiado.texto)&&T.cel.sozinha===false,
  'só festeja a passagem do funil para Carteira/Retail: Quente→Morno, Retail→Carteira, Perdido→Retail e uma gravação que falha não festejam':()=>T.cel.morno.dom===null&&T.cel.morno.patch.join()==='PATCH'&&T.cel.retailCarteira.dom===null&&T.cel.retailCarteira.patch.join()==='PATCH'&&T.cel.perdido.dom===null&&T.cel.perdido.patch.join()==='PATCH'&&T.cel.falha.dom===null&&T.cel.falha.ecra==='edit'&&/Erro ao guardar/.test(T.cel.falha.erro),
  'um negócio novo registado logo em Retail (venda direta) não festeja':()=>T.cel.novo.dom===false&&T.cel.novo.patch.join()==='POST'&&T.cel.novo.ecra==='list',
  'desligada neste dispositivo: não festeja; o interruptor (aria-pressed) liga com uma pré-visualização e desliga com aviso':()=>T.cel.desligada.dom===null&&T.cel.desligada.patch.join()==='PATCH'&&T.cel.toggle.existe>=1&&T.cel.toggle.pressed==='false'&&T.cel.ligar.ls==='sim'&&/Assim é a celebração/.test(T.cel.ligar.previa||'')&&T.cel.ligar.pressed==='true'&&T.cel.desligar.ls==='nao'&&T.cel.desligar.festa===false&&/desligadas/i.test(T.cel.desligar.toast),
  'o vendedor também festeja (Quente → Carteira) e o aviso «Mês de entrega enviado ao chefe» aparece por cima da festa':()=>!!T.cel.vendedor.dom&&/passou para Carteira/.test(T.cel.vendedor.dom.texto)&&!!T.cel.vendedor.toast&&/Mês de entrega enviado ao chefe/.test(T.cel.vendedor.toast.texto)&&T.cel.vendedor.toast.naFrente,
  'o financeiro não tem o interruptor das celebrações (nem no menu)':()=>T.cel.financeiro===0&&T.cel.financeiroMenu===0,
  'sem movimento: cartão quieto e completo (visto já desenhado), sem balões nem confettis nem tinta':()=>!!T.cel.reduzido&&T.cel.reduzido.reduz&&T.cel.reduzido.baloes===0&&T.cel.reduzido.confetti===0&&T.cel.reduzido.tintaDisplay==='none'&&T.cel.reduzido.balDisplay==='none'&&/Parabéns!/.test(T.cel.reduzido.texto)&&T.cel.reduzidoDash.c<=0.5&&T.cel.reduzidoDash.t<=0.5,
  'telemóvel: a festa cabe no ecrã (cartão dentro dos 390 px, sem scroll lateral)':()=>!!T.cel.movel&&T.cel.movel.cartao.l>=0&&T.cel.movel.cartao.r<=390&&T.cel.movel.semScroll&&/Parabéns!/.test(T.cel.movel.texto),
  'o texto da festa lê-se (≥ 4,5:1) em qualquer ponto do degradê, em Carteira, Retail e no cartão quieto: branco sobre a cor mais clara, o chip branco com a cor da festa e nada de texto com opacidade':()=>[T.cel.contrCarteira,T.cel.contrRetail,T.cel.contrReduzido].every(k=>!!k&&k.a>=4.5&&k.b>=4.5&&k.chip>=4.5&&k.op.every(o=>o===null||o>=0.99)&&k.branco==='rgb(255, 255, 255)'),
  'sem erros JS nem alertas':()=>!erros.length&&!alertas.length};
 let n=0;for(const [k,f] of Object.entries(ok)){let v=false,msg='';try{v=!!f();}catch(e){msg=' (não deu para medir: '+String(e&&e.message||e).split('\n')[0]+')';}console.log((v?'✓ ':'✗ ')+k+msg);if(!v)n++;}
 for(const f of falhas){console.log('✗ '+f);n++;}
 if(n||process.env.DEPURAR){console.log('--- depuração ---');const dp=process.env.DEPURAR,quais=dp&&dp!=='1'?dp.split(','):null;const pega=(o,c)=>c.split('.').reduce((a,k)=>a==null?a:a[k],o);
  console.log(JSON.stringify(quais?Object.fromEntries(quais.map(k=>[k,pega(X,k)])):X,(k,v)=>/Amostras$|^amostras$/.test(k)&&Array.isArray(v)&&!quais?v.slice(0,8):v).slice(0,quais?20000:9000));console.log('erros',JSON.stringify(erros),'alertas',JSON.stringify(alertas));}
 console.log(n?`FALHOU (${n})`:'Movimento correto');await b.close();srv.close();process.exit(n?1:0);})().catch(e=>{console.error(e);process.exit(1);});
