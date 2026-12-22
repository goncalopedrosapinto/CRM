// Declaração de Pessoa Politicamente Exposta (PEP), clientes particulares (pedido do chefe, 21/12/2026, com o modelo oficial da Caetano Baviera):
// o vendedor do negócio (ou o chefe) preenche-a na Bimby de forma simples (nome, data e as quatro declarações, tudo em «Não sou/não fui» por omissão)
// e descarrega o PDF preenchido para o cliente assinar; o PDF fica guardado no negócio tal como saiu e segue na pasta do Bizagi.
// Verifica: botão só nos negócios de particulares (perfil vazio, Particular ou Protocolo; nunca Empresa nem Estado) do vendedor do negócio e do chefe; painel com
// o nome do negócio, a data de hoje e tudo em «Não»; grava sozinho só o que se muda; o PDF lido de volta por DUAS leitoras (pdf-lib e pdf.js, que também desenha
// o que está nos campos: o nome, a data e uma só cruz por pergunta); nome do ficheiro seguro; nome vazio recusado com aviso; sem o SQL novo o PDF sai e o aviso diz
// qual é; o texto do modelo é o do original; exportação para Excel; teclado, telemóvel, claro e escuro. Dados fictícios (o modelo oficial traz um cliente
// verdadeiro preenchido: nada dele entra aqui).
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PDFLib=require(path.join(RAIZ,'vendor','pdf-lib.min.js'));
const {ligarAvisos}=require('./_avisos');
const PORTA=8830;
const TIPOS={'.pdf':'application/pdf','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':TIPOS[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vendedor Um',role:'vendedor',linha:'motorrad'},v2:{id:'v2',nome:'Vendedor Dois',role:'vendedor',linha:'motorrad'}};
const p2=n=>String(n).padStart(2,'0');
const hoje=new Date();const hojeISO=hoje.getFullYear()+'-'+p2(hoje.getMonth()+1)+'-'+p2(hoje.getDate());const hojePT=p2(hoje.getDate())+'/'+p2(hoje.getMonth()+1)+'/'+hoje.getFullYear();
const NOME='Maria Fernanda Conceição Fictícia';
const NOME_B='Maria Fernanda Conceição Fictícia Santos';
const NOME_LONGO='Maria Fernanda Conceição Fictícia de Albuquerque e Castelo Branco Santos Pereira Antunes';
const NOME_FEIO='Ana/Maria "Teste" <Silva>';
const NOME_ENORME='Maria Fernanda Conceição Fictícia de Albuquerque e Castelo Branco Santos Pereira Antunes Machado de Vasconcelos e Sousa Meireles';
(async()=>{const b=await chromium.launch(Object.assign({env:Object.assign({},process.env,{LANG:'C.UTF-8',LC_ALL:'C.UTF-8'})},process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}));
 const agora=new Date().toISOString();
 const N=(id,extra)=>Object.assign({id,vendedor_id:'v1',status:'Quente',type:'MN',id_cliente:'Cliente '+id,nif:'234567890',contacto:'913 000 111',email:'pep@exemplo.pt',model:'R 1300 GS',pvp:'24500',profile:'Particular',updated_at:agora},extra||{});
 const recs=[
  N(41,{id_cliente:NOME}),                                          // particular
  N(42,{id_cliente:'Cliente Sem Perfil',type:'MD',model:'R 18',profile:''}),   // perfil por preencher: também leva a declaração
  N(43,{id_cliente:'Cliente Protocolo',type:'MU',model:'R 1250 GS',mat:'aa-11-bb',profile:'Protocolo',status:'Carteira'}),
  N(44,{id_cliente:'Empresa Fictícia, Lda.',profile:'Empresa'}),     // sem modelo para empresas: sem botão
  N(45,{id_cliente:'Município Fictício',profile:'Estado'}),
  N(46,{id_cliente:'Cliente do Colega',vendedor_id:'v2',model:'S 1000 R'}),
  N(47,{id_cliente:NOME_FEIO}),                                      // nome com caracteres que o Windows não aceita num ficheiro
  N(48,{id_cliente:''}),                                             // sem nome: não se gera
  N(49,{id_cliente:NOME_LONGO}),                                     // nome comprido: a letra encolhe e o nome cabe
  N(50,{id_cliente:NOME_ENORME})];                                   // nome que não cabe no campo nem com a letra mais pequena que se lê: não se gera
 const est={acordos:{},escritas:[],semTipo:false,docs:[],up:[],reg:[],obj:new Map()};
 const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='acordos_venda'){const id=+(u.match(/negocio_id=eq\.(\d+)/)||[])[1];
    if(m==='GET')return json(est.acordos[id]?[{dados:est.acordos[id],updated_at:agora}]:[]);
    const body=JSON.parse(r.request().postData());est.escritas.push([m,body.negocio_id||id,JSON.parse(JSON.stringify(body.dados))]);
    if(m==='PATCH'){if(!est.acordos[id])return json([]);est.acordos[id]=body.dados;return json([{negocio_id:id,dados:body.dados}]);}
    if(m==='POST'){est.acordos[body.negocio_id]=body.dados;return json([body],201);}}
  const sm=u.match(/storage\/v1\/object\/(?:authenticated\/)?negocio-documentos\/(.+)$/);
  if(sm){const cam=sm[1];if(m==='GET'){if(!est.obj.has(cam))return json({statusCode:'404',error:'not_found',message:'Object not found'},404);return r.fulfill({status:200,contentType:'application/pdf',body:est.obj.get(cam)});}
    const bf=r.request().postDataBuffer();est.docs.push(cam);est.up.push(bf?bf.slice(0,5).toString():'');if(bf)est.obj.set(cam,bf);return json({Key:'x'});}
  if(t==='documentos_emitidos'){
    if(m==='POST'){if(est.semTipo)return json({code:'23514',message:'new row for relation "documentos_emitidos" violates check constraint "documentos_emitidos_tipo_check"'},400);
      const bd=JSON.parse(r.request().postData());est.reg.push(bd);return json([Object.assign({id:est.reg.length,criado_em:agora,criado_por:quem},bd)],201);}
    const nid=(u.match(/negocio_id=eq\.(\d+)/)||[])[1],tp=(u.match(/tipo=eq\.([a-z_]+)/)||[])[1];
    return json(est.reg.map((x,i)=>Object.assign({id:i+1,criado_em:agora,criado_por:'v1'},x)).filter(x=>(!nid||String(x.negocio_id)===nid)&&(!tp||x.tipo===tp)).reverse());}
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control')return json(recs);
  return json([]);};
 const erros=[];const avisos=[];
 // «Gerar PDF» abre logo um separador com o PDF (blob); o teste lê o PDF que a página criou
 const gerar=async(pg,sel,destino)=>{const [pop]=await Promise.all([pg.context().waitForEvent('page',{timeout:15000}),pg.click(sel)]);
   for(let i=0;i<150;i++){if(await pg.evaluate(()=>!!window.__ultimoPdf))break;await pg.waitForTimeout(100);}
   const x=await pg.evaluate(async()=>{const a=new Uint8Array(await window.__ultimoPdf.arrayBuffer());window.__ultimoPdf=null;let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);});
   fs.writeFileSync(destino,Buffer.from(x,'base64'));await pg.waitForTimeout(300);const modo=await pg.evaluate(()=>S.pdfModo);await pg.evaluate(()=>{S.pdfModo=null;});await pop.close().catch(()=>{});return modo;};
 const abrir=async(quem,o)=>{o=o||{};const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1280,height:1000},colorScheme:o.tema==='escuro'?'dark':'light',acceptDownloads:true,locale:'pt-PT'},o.movel?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await ctx.addInitScript(([t,tm])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);}catch(e){}},[jwt(quem),o.tema||'claro']);
  await ctx.addInitScript(()=>{const o=URL.createObjectURL.bind(URL);URL.createObjectURL=bl=>{if(bl&&bl.type==='application/pdf')window.__ultimoPdf=bl;return o(bl);};});
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));await ligarAvisos(p,avisos);
  await p.goto(`http://localhost:${PORTA}/`);
  await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&S.screen&&S.screen!=='loading',null,{timeout:30000}).catch(()=>{});await p.waitForTimeout(1200);return {ctx,p};};
 const negocio=async(p,id)=>{await p.evaluate(id=>{S.pepAberta=null;S.acordos={};S.docsEmit={};setState({screen:'detail',selected:S.records.find(r=>r.id===id),error:''});},id);await p.waitForTimeout(450);};
 const abrirPainel=async p=>{await p.click('[data-action="pep-abrir"]');await p.waitForFunction(()=>!!document.querySelector('#pep-box [data-ac]'),null,{timeout:8000});await p.waitForTimeout(300);};
 const painel=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s\u00a0\u202f]+/g,' ').trim():'';const box=document.getElementById('pep-box');
   const v={};document.querySelectorAll('#pep-box [data-ac]').forEach(e=>{if(e.type==='radio'){if(e.checked)v[e.dataset.ac]=e.value;}else v[e.dataset.ac]=e.value;});
   const zonas=[...document.querySelectorAll('[data-docn-emit="declaracao_pep"]')],z=zonas[0];
   return {botao:t(z&&z.querySelector('[data-action="pep-abrir"]')),zonas:zonas.length,aberto:!!box,nome:t(box&&box.querySelector('.ac-nome')),estado:t(document.getElementById('pep-est')),v,
     titulo:t(box&&box.querySelector('.vd-form-t')),sub:t(box&&box.querySelector('.vd-form-sub')),nota:t(box&&box.querySelector('.pep-nota')),
     nomeInput:box?{req:box.querySelector('#ac-pep_nome').getAttribute('aria-required'),rot:t(box.querySelector('label[for="ac-pep_nome"]')),tipoData:box.querySelector('#ac-pep_data').type,rotData:t(box.querySelector('label[for="ac-pep_data"]'))}:null,
     perguntas:[...document.querySelectorAll('#pep-box .pep-q')].map(q=>({t:t(q.querySelector('.pep-ql')),sim:q.classList.contains('sim'),grupo:q.getAttribute('role'),rot:!!document.getElementById(q.getAttribute('aria-labelledby')),ops:[...q.querySelectorAll('.pep-op')].map(o=>t(o)+(o.querySelector('input').checked?'*':'')),nomes:[...new Set([...q.querySelectorAll('input')].map(i=>i.name))]})),
     zona:z?{tem:z.classList.contains('tem'),texto:t(z.querySelector('button')),abrir:z.querySelectorAll('[data-action="doc-abrir"]').length,baixar:z.querySelectorAll('[data-action="docn-emit-baixar"]').length,expandido:z.querySelector('button').getAttribute('aria-expanded')}:null,
     historico:[...document.querySelectorAll('#pep-box .doc-hist li, #pep-box .ac-docs li')].length};});
 // o PDF lido pelo pdf-lib (campos) e pelo pdf.js da página (valores dos campos e a tinta que desenha dentro de cada campo: sem tinta, o cliente não veria nada)
 const lerPDF=async f=>{const doc=await PDFLib.PDFDocument.load(fs.readFileSync(f));const form=doc.getForm();const o={};
   form.getFields().forEach(x=>{const n=x.getName();o[n]=x instanceof PDFLib.PDFCheckBox?x.isChecked():String(x.getText()||'').replace(/[\s\u00a0\u202f]+/g,' ');});
   return {campos:o,titulo:doc.getTitle()||'',produtor:doc.getProducer()||'',autor:doc.getAuthor()||'',paginas:doc.getPageCount(),tam:{w:Math.round(doc.getPage(0).getWidth()),h:Math.round(doc.getPage(0).getHeight())}};};
 const desenhado=(p,f)=>p.evaluate(async x=>{const L=await pdfjsCarregar();const bin=atob(x);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
   const d=await L.getDocument({data:u}).promise;const pg=await d.getPage(1);const vp=pg.getViewport({scale:1});const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
   await pg.render({canvasContext:g,viewport:vp,annotationMode:(L.AnnotationMode||{}).ENABLE||1}).promise;const an=await pg.getAnnotations();
   const tinta=(x0,y0,w,h,lim)=>{const id=g.getImageData(x0,y0,w,h).data;let n=0;for(let i=0;i<id.length;i+=4)if(id[i]<lim&&id[i+1]<lim&&id[i+2]<lim)n++;return n;};   // tinta: tudo o que não é branco; escura: só os traços fortes (o sublinhado do campo não conta)
   const o={};an.forEach(a=>{const [x1,y1,x2,y2]=a.rect;const r=[Math.round(x1)+1,Math.round(vp.height-y2)+1,Math.round(x2-x1)-2,Math.round(y2-y1)-2];o[a.fieldName]={v:a.fieldValue,tinta:tinta(...r,200),escura:tinta(...r,110)};});return o;},fs.readFileSync(f).toString('base64'));
 const PERG=['pep','familia','associada','cargos'];
 // cada pergunta: uma e só uma caixa marcada (a de «Sim» ou a de «Não»), e o que o pdf-lib e o pdf.js leem é igual
 const respostas=(L,D)=>PERG.map(c=>{const s=L.campos[c+'_sim'],n=L.campos[c+'_nao'];return (s&&!n?'Sim':(n&&!s?'Não':'?'))+(D[c+'_sim'].tinta>20&&D[c+'_nao'].tinta===0?'+':(D[c+'_nao'].tinta>20&&D[c+'_sim'].tinta===0?'+':'-'));}).join(' ');
 const ordem=['nome','data','pep_sim','pep_nao','familia_sim','familia_nao','associada_sim','associada_nao','cargos_sim','cargos_nao'];
 const toast=p=>p.evaluate(()=>{const t=document.getElementById('bm-toast');return t?{txt:(t.querySelector('.bm-toast-m')||{}).textContent,role:t.getAttribute('role')}:null;});
 // ---------- o modelo: texto do original, campos e nada preenchido ----------
 const modelo=await lerPDF(path.join(RAIZ,'docs','declaracao-pep.pdf'));
 // ---------- vendedor do negócio ----------
 const V1=await abrir('v1');const p=V1.p;
 const textoModelo=await p.evaluate(async()=>{const L=await pdfjsCarregar();const d=await L.getDocument({data:new Uint8Array(await (await fetch('docs/declaracao-pep.pdf')).arrayBuffer())}).promise;let t='';for(let i=1;i<=d.numPages;i++){const pg=await d.getPage(i);t+=(await pg.getTextContent()).items.map(x=>x.str).join(' ')+' ';}return t.replace(/\s+/g,' ');});
 const brancoDesenhado=await desenhado(p,path.join(RAIZ,'docs','declaracao-pep.pdf'));
 const botoes={};for(const id of [41,42,43,44,45,46,47,48,49,50]){await negocio(p,id);botoes[id]=await painel(p);}
 await negocio(p,41);const A=await painel(p);
 await abrirPainel(p);const B=await painel(p);
 await p.evaluate(()=>document.getElementById('pep-box').scrollIntoView({block:'end'}));await p.screenshot({path:path.join(__dirname,'declaracao_pep.png')});
 // mudar o nome e a data e dizer que um familiar é PEP: grava sozinho só o que se muda
 await p.fill('#ac-pep_nome',NOME_B);await p.fill('#ac-pep_data','2026-12-23');await p.click('label.pep-op:has(input[name="pep-familia"][value="Sim"])');
 await p.waitForTimeout(1400);const C=await painel(p);const escritas1=est.escritas.slice();
 const dest1=path.join(__dirname,'declaracao_pep_teste.pdf');const modo=await gerar(p,'[data-action="pep-pdf"]',dest1);await p.waitForTimeout(900);
 const L1=await lerPDF(dest1),D1=await desenhado(p,dest1);const reg1=est.reg.slice();const escritasDepois=est.escritas.slice();const D=await painel(p);
 // a zona do negócio passa a mostrar o PDF guardado, e o Abrir dá exatamente o que ficou guardado
 const guardado=est.obj.get(est.docs[0]);let abrirIgual=false;
 if(await p.$('[data-docn-emit="declaracao_pep"] [data-action="doc-abrir"]')){const [pop]=await Promise.all([p.context().waitForEvent('page',{timeout:15000}),p.click('[data-docn-emit="declaracao_pep"] [data-action="doc-abrir"]')]);
  for(let i=0;i<150;i++){if(await p.evaluate(()=>!!window.__ultimoPdf))break;await p.waitForTimeout(100);}
  const x=await p.evaluate(async()=>{if(!window.__ultimoPdf)return null;const a=new Uint8Array(await window.__ultimoPdf.arrayBuffer());window.__ultimoPdf=null;let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);});
  abrirIgual=!!x&&!!guardado&&Buffer.from(x,'base64').equals(guardado);await pop.close().catch(()=>{});}
 // fechar e voltar a abrir noutro momento: o que ficou gravado volta (nome, data e respostas)
 await negocio(p,41);await abrirPainel(p);const E=await painel(p);
 // teclado: Tab do campo da data chega à primeira pergunta; as setas mudam a resposta (e gravam); o anel de foco vê-se
 await p.focus('#ac-pep_data');let tabs=0;for(;tabs<8;){await p.keyboard.press('Tab');tabs++;if(await p.evaluate(()=>document.activeElement&&document.activeElement.type==='radio'))break;}
 const tab1=await p.evaluate(()=>{const a=document.activeElement;const sp=a&&a.nextElementSibling;const cs=sp?getComputedStyle(sp):null;return {nome:a&&a.name,valor:a&&a.value,tipo:a&&a.type,anel:cs?cs.outlineStyle:'',larg:cs?cs.outlineWidth:''};});tab1.tabs=tabs;
 await p.keyboard.press('ArrowRight');await p.waitForTimeout(300);const tab2=await p.evaluate(()=>({sim:document.querySelector('input[name="pep-pep"][value="Sim"]').checked,classe:document.querySelector('#pep-box .pep-q').classList.contains('sim'),foco:document.activeElement.value}));
 await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);const tab3=await p.evaluate(()=>({nao:document.querySelector('input[name="pep-pep"][value="Não"]').checked,classe:document.querySelector('#pep-box .pep-q').classList.contains('sim')}));
 // o ecrã de editar: a linha «Declaração PEP» no tópico Documentos (guardada) e noutro negócio ainda por gerar
 const linhaEditar=async id=>{await p.evaluate(async id=>{const r=S.records.find(x=>x.id===id);S.fmNeg=null;S.formCompleto=false;S.docn={};S.docnEst={};S.docsEmit={};S.pepAberta=null;setState({selected:r,form:recordToForm(r),screen:'edit',error:''});},id);
   await p.waitForFunction(id=>S.docn&&S.docn[String(id)]&&S.docn[String(id)].t,id,{timeout:15000}).catch(()=>{});await p.waitForTimeout(700);
   return p.evaluate(()=>{const e=document.querySelector('#ne-t-docs [data-docn-emit="declaracao_pep"]');if(!e)return null;return {tem:e.classList.contains('tem'),titulo:e.querySelector('.ne-doc-t b').textContent,sub:[...e.querySelectorAll('.ne-doc-t small')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),botoes:[...e.querySelectorAll('button')].map(x=>x.textContent.trim())};});};
 const editar41=await linhaEditar(41);const editar42=await linhaEditar(42);
 // outro negócio, todos os valores por omissão (perfil por preencher): nome do negócio, hoje, tudo em «Não»
 await negocio(p,42);await abrirPainel(p);const F=await painel(p);
 const dest2=path.join(__dirname,'declaracao_pep_teste2.pdf');await gerar(p,'[data-action="pep-pdf"]',dest2);await p.waitForTimeout(700);const L2=await lerPDF(dest2),D2=await desenhado(p,dest2);
 // nome com caracteres que o Windows não aceita num ficheiro: o ficheiro tem nome seguro, o PDF leva o nome tal como está
 await negocio(p,47);await abrirPainel(p);const G=await painel(p);
 const dest3=path.join(__dirname,'declaracao_pep_teste3.pdf');await gerar(p,'[data-action="pep-pdf"]',dest3);await p.waitForTimeout(700);const L3=await lerPDF(dest3);const reg3=est.reg[est.reg.length-1];
 // nome comprido: cabe no campo (a letra encolhe) e vê-se
 await negocio(p,49);await abrirPainel(p);
 const dest4=path.join(__dirname,'declaracao_pep_teste4.pdf');await gerar(p,'[data-action="pep-pdf"]',dest4);await p.waitForTimeout(700);const L4=await lerPDF(dest4),D4=await desenhado(p,dest4);
 const tamLetra=await (async()=>{const doc=await PDFLib.PDFDocument.load(fs.readFileSync(dest4));const f=doc.getForm().getTextField('nome');const da=f.acroField.getDefaultAppearance()||'';return +(da.match(/([\d.]+)\s+Tf/)||[])[1]||0;})();
 // nome que não cabe no campo nem com a letra mais pequena que se lê: não se gera (o PDF cortava o nome), diz porquê e põe o foco no campo
 await negocio(p,50);await abrirPainel(p);const antes50={reg:est.reg.length,up:est.up.length};const avisos50=avisos.length;
 await p.click('[data-action="pep-pdf"]');await p.waitForTimeout(1000);
 const I=await p.evaluate(()=>({foco:document.activeElement&&document.activeElement.id,toast:(document.querySelector('#bm-toast .bm-toast-m')||{}).textContent||''}));const sem50={reg:est.reg.length-antes50.reg,up:est.up.length-antes50.up,avisos:avisos.slice(avisos50)};
 // sem nome: não se gera, há aviso e o foco vai para o campo do nome
 await negocio(p,48);await abrirPainel(p);const antes48={reg:est.reg.length,up:est.up.length};const avisos48=avisos.length;
 await p.click('[data-action="pep-pdf"]');await p.waitForTimeout(900);
 const H=await p.evaluate(()=>({foco:document.activeElement&&document.activeElement.id,toast:(document.querySelector('#bm-toast .bm-toast-m')||{}).textContent||''}));const sem48={reg:est.reg.length-antes48.reg,up:est.up.length-antes48.up,avisos:avisos.slice(avisos48)};
 // sem o SQL novo: o PDF sai e o aviso diz qual é o SQL
 await negocio(p,41);await abrirPainel(p);est.semTipo=true;const avisosAntes=avisos.length,regAntes=est.reg.length;
 const dest5=path.join(__dirname,'declaracao_pep_teste5.pdf');await gerar(p,'[data-action="pep-pdf"]',dest5);await p.waitForTimeout(1500);const avisoSemSql=avisos.slice(avisosAntes).join(' | ');const L5=await lerPDF(dest5);est.semTipo=false;const semSql={reg:est.reg.length-regAntes};
 // negócios de empresa e do Estado: sem botão e sem painel (nem a abrir à força)
 await negocio(p,44);const empresa=await painel(p);await negocio(p,45);const estado=await painel(p);
 // exportação para Excel e rótulo do documento
 const exporta=await p.evaluate(()=>{const f=EXPORT_FOLHAS();const s=f.find(x=>x.nome==='Declarações PEP');const d=f.find(x=>x.nome==='Documentos emitidos');
   const dados={pep_nome:'Nome Teste',pep_data:'2026-12-23',pep_pep:'Não',pep_familia:'Sim',pep_associada:'Não',pep_cargos:'Não'};
   return {ha:!!s,rota:s&&s.path,filtro:s&&[s.onde({dados:{pep_nome:'x'}}),s.onde({dados:{data_acordo:'x'}}),s.onde({dados:{}}),s.onde({})],cols:s&&s.cols.map(c=>c.l),
     valores:s&&s.cols.map(c=>c.c==='dados'?c.f(dados):null).filter(x=>x!==null),rotulo:d&&d.cols.find(c=>c.c==='tipo').f('declaracao_pep'),emitidos:EXPORT_FOLHAS().map(x=>x.nome)};});
 await V1.ctx.close();
 // ---------- chefe: vê a declaração em qualquer negócio de particular ----------
 const C1=await abrir('c1');await negocio(C1.p,46);const chefe46=await painel(C1.p);await abrirPainel(C1.p);const chefeAberto=await painel(C1.p);await negocio(C1.p,44);const chefe44=await painel(C1.p);await negocio(C1.p,45);const chefe45=await painel(C1.p);await C1.ctx.close();
 // ---------- outro vendedor não vê a declaração do negócio do colega ----------
 const V2=await abrir('v2');await negocio(V2.p,41);const outro=await painel(V2.p);await V2.ctx.close();
 // ---------- telemóvel ----------
 const Vm=await abrir('v1',{vp:{width:390,height:844},movel:true});await negocio(Vm.p,41);await abrirPainel(Vm.p);await Vm.p.click('label.pep-op:has(input[name="pep-cargos"][value="Sim"])');await Vm.p.waitForTimeout(500);
 const movel=await Vm.p.evaluate(()=>{const b=document.getElementById('pep-box');const ops=[...b.querySelectorAll('.pep-op')].map(e=>e.getBoundingClientRect());
   const q=[...b.querySelectorAll('.pep-q')].map(e=>e.scrollWidth<=e.clientWidth+1);const mins=[...b.querySelectorAll('*')].filter(e=>e.getClientRects().length&&e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>parseFloat(getComputedStyle(e).fontSize));
   return {larg:document.documentElement.scrollWidth<=window.innerWidth+1,dentro:q.every(Boolean),altura:Math.round(Math.min.apply(null,ops.map(r=>r.height))),largura:Math.round(Math.min.apply(null,ops.map(r=>r.width))),letra:Math.min.apply(null,mins),
     campo:[...b.querySelectorAll('input[type=text],input:not([type]),input[type=date]')].every(i=>i.getBoundingClientRect().width<=b.getBoundingClientRect().width)};});
 // as duas respostas de cada pergunta cabem lado a lado, cada uma numa só linha e dentro da pergunta (a 390 px e no telemóvel mais estreito, 320 px)
 const medirChips=()=>Vm.p.evaluate(()=>{const b=document.getElementById('pep-box');
   const dentro=[...b.querySelectorAll('.pep-q')].every(q=>{const c=q.getBoundingClientRect();return [...q.querySelectorAll('.pep-op span')].every(x=>{const r=x.getBoundingClientRect();return r.left>=c.left-1&&r.right<=c.right+1;});});
   const umaLinha=[...b.querySelectorAll('.pep-op span')].every(x=>{const g=document.createRange();g.selectNodeContents(x);return new Set([...g.getClientRects()].map(r=>Math.round(r.top))).size===1;});   // o texto da opção não parte em duas linhas
   return {larg:document.documentElement.scrollWidth<=window.innerWidth+1,dentro,umaLinha};});
 const chips390=await medirChips();
 await Vm.p.evaluate(()=>document.getElementById('pep-box').scrollIntoView({block:'start'}));await Vm.p.waitForTimeout(200);await Vm.p.screenshot({path:path.join(__dirname,'declaracao_pep_telemovel.png')});
 await Vm.p.setViewportSize({width:320,height:700});await Vm.p.waitForTimeout(500);const chips320=await medirChips();await Vm.ctx.close();
 // ---------- claro e escuro: contraste de textos e botões do painel (com uma resposta «Sou/Fui» em âmbar) ----------
 const contraste=p=>p.evaluate(()=>{
   const parse=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
   const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
   const mix=(t,bt)=>({r:t.r*t.a+bt.r*(1-t.a),g:t.g*t.a+bt.g*(1-t.a),b:t.b*t.a+bt.b*(1-t.a),a:1});
   const bgDe=el=>{const L=[];let e=el;while(e&&e.nodeType===1){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0)L.push(c);if(c&&c.a>=1)break;e=e.parentElement;}let base={r:255,g:255,b:255,a:1};const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>=1)base=root;for(let i=L.length-1;i>=0;i--)base=mix(L[i],base);return base;};
   const ratio=(a,bb)=>{const x=lum(a),y=lum(bb);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
   const alvo=[...document.querySelectorAll('#pep-box .vd-form-t,#pep-box .vd-form-sub,#pep-box label,#pep-box .ac-sec,#pep-box .pep-ql,#pep-box .pep-ql small,#pep-box .pep-op span,#pep-box .pep-nota,#pep-box .ac-nome,#pep-box .btn,#pep-box .ac-est')];
   return alvo.filter(e=>e.getClientRects().length&&(e.textContent||'').trim()).map(e=>{const cs=getComputedStyle(e);const bg=bgDe(e);let fg=parse(cs.color);if(fg.a<1)fg=mix(fg,bg);return {t:(e.className||e.tagName)+': '+(e.textContent||'').trim().slice(0,24),r:Math.round(ratio(fg,bg)*100)/100};});});
 const contrastes={};
 for(const tema of ['claro','escuro']){const X=await abrir('v1',{tema});await negocio(X.p,41);await abrirPainel(X.p);await X.p.click('label.pep-op:has(input[name="pep-familia"][value="Sim"])');await X.p.waitForTimeout(500);contrastes[tema]=await contraste(X.p);
   if(tema==='escuro'){await X.p.evaluate(()=>document.getElementById('pep-box').scrollIntoView({block:'end'}));await X.p.waitForTimeout(200);await X.p.screenshot({path:path.join(__dirname,'declaracao_pep_escuro.png')});}await X.ctx.close();}
 const ultima=escritas1[escritas1.length-1]||[];const ultimaDepois=escritasDepois[escritasDepois.length-1]||[];
 const FRASES=['Declaração Pessoa Politicamente Exposta (PEP)','declaro sob compromisso de honra e sob pena de responsabilidade criminal pela prestação de falsas declarações, que:','durante os últimos doze meses Pessoa Politicamente Exposta PEP.',
   'durante os últimos doze meses membro próximo da família de PEP.','pessoa reconhecidas como estreitamente associadas a PEP.','durante os últimos doze meses Titular de outros Cargos Políticos ou Públicos',
   'Por Pessoa Politicamente Exposta (PEP) entende-se uma pessoa que ocupe, os seguintes cargos: Chefes de Estado','chargés d’affaires (responsável de negócios)','membros de órgãos administrativos, de gestão ou de supervisão de empresas do Estado',
   'Por membro próximo da família de Pessoa Politicamente Exposta deve entender-se:','os ascendentes e descendentes diretos em linha reta de pessoa politicamente exposta;','Por “pessoa reconhecida como estreitamente associada” entende-se:',
   'conhecidos como tendo por beneficiário efetivo uma PEP;','São Titulares de outros Cargos Políticos ou Públicos, os','Gestores públicos e membros de órgão de administração de sociedade anónima de capitais públicos',
   'dirigentes máximos dos serviços das câmaras municipais e dos serviços municipalizados, quando existam.','Data:','Assinatura:','(conforme documento de identificação)'];
 const faltaFrase=FRASES.filter(f=>!textoModelo.includes(f));
 const R={modo,botoes:Object.fromEntries(Object.entries(botoes).map(([k,v])=>[k,v.botao])),A,B,C,escritas1:escritas1.map(x=>x[2]),regs:reg1.map(x=>({negocio_id:x.negocio_id,tipo:x.tipo,caminho:x.caminho,nome:x.nome})),docs:est.docs,L1,D1,D,E,tab1,tab2,tab3,editar41,editar42,F,L2,G,reg3:reg3&&reg3.nome,L3:L3.campos,L4:L4.campos.nome,tamLetra,H,sem48,avisoSemSql,semSql,empresa:empresa.botao,estado:estado.botao,exporta,
   chefe46:chefe46.botao,chefeAberto:chefeAberto.v,chefe44:{b:chefe44.botao,z:chefe44.zonas},chefe45:{b:chefe45.botao,z:chefe45.zonas},faltaFrase,D4nome:D4.nome,sem50,I,outro:outro.botao,movel,erros,modelo:{campos:Object.keys(modelo.campos),titulo:modelo.titulo,paginas:modelo.paginas,tam:modelo.tam},
   contrastes:Object.fromEntries(Object.entries(contrastes).map(([k,L])=>[k,{n:L.length,min:Math.min.apply(null,L.map(x=>x.r)),pior:L.slice().sort((a,c)=>a.r-c.r).slice(0,3)}]))};
 console.log(JSON.stringify(R,null,1));
  const contarTudo=L=>Object.values(L).flatMap(o=>Object.values(o));
 const CNT=Object.values(contrastes);
 const ok={
  'só há botão nos negócios de particulares do vendedor: perfil vazio, Particular e Protocolo sim; Empresa, Estado e o negócio do colega não':[41,42,43,47,48,49,50].every(i=>/Declaração PEP/.test(botoes[i].botao))&&[44,45,46].every(i=>!botoes[i].botao&&botoes[i].zonas===0)&&!empresa.botao&&!estado.botao&&!outro.botao&&outro.zonas===0,
  'cada negócio tem UMA só zona da declaração (o botão que abre o painel) e o painel começa fechado, com o nome do ficheiro à vista só depois de abrir':[41,42,43,47,48,49,50].every(i=>botoes[i].zonas===1)&&!A.aberto&&A.zona&&A.zona.expandido==='false'&&!A.zona.tem&&B.aberto&&B.zona.expandido==='true',
  'o painel explica em poucas palavras (o modelo, imprimir, o cliente assina, carregar a assinada) e avisa que se pergunta ao cliente antes de gerar, tudo em «Não sou/não fui» por omissão':B.titulo==='Declaração PEP'&&/O modelo da Caetano Baviera para clientes particulares/.test(B.sub)&&/o cliente lê e assina/.test(B.sub)&&/Declaração PEP - Assinada/.test(B.sub)&&/Pergunta ao cliente antes de gerar/.test(B.nota)&&/Não sou\/não fui/.test(B.nota),
  'por omissão: o nome do negócio, a data de hoje e as quatro declarações em «Não sou/não fui» (cada uma num grupo de opções com nome, só uma escolhida)':B.v.pep_nome===NOME&&B.v.pep_data===hojeISO&&['pep_pep','pep_familia','pep_associada','pep_cargos'].every(k=>B.v[k]==='Não')&&B.perguntas.length===4&&B.perguntas.every(q=>q.grupo==='radiogroup'&&q.rot&&!q.sim&&q.ops.join()==='Não sou/não fui*,Sou/Fui'&&q.nomes.length===1)&&
    B.perguntas.map(q=>q.t.replace(/durante os últimos doze meses/,'').trim()).join('|')==='Pessoa Politicamente Exposta (PEP)|Membro próximo da família de PEP|Pessoa reconhecida como estreitamente associada a PEP|Titular de outros Cargos Políticos ou Públicos'&&B.nomeInput.req==='true'&&B.nomeInput.tipoData==='date'&&B.nomeInput.rot==='Nome de quem declara'&&B.nomeInput.rotData==='Data',
  'o nome do ficheiro à vista: «Declaração PEP» + nome do cliente':B.nome==='Declaração PEP '+NOME+'.pdf'&&C.nome==='Declaração PEP '+NOME_B+'.pdf',
  'grava sozinho só o que se muda (nome, data e a resposta de «Sou/Fui»), no negócio certo e sem as respostas por omissão':ultima[1]===41&&ultima[2].pep_nome===NOME_B&&ultima[2].pep_data==='2026-12-23'&&ultima[2].pep_familia==='Sim'&&!('pep_pep' in ultima[2])&&!('pep_associada' in ultima[2])&&!('pep_cargos' in ultima[2])&&/guardado/.test(C.estado)&&C.perguntas[1].sim&&!C.perguntas[0].sim,
  'a pergunta respondida «Sou/Fui» fica em destaque (âmbar) e só essa':C.perguntas.map(q=>q.sim).join()==='false,true,false,false'&&C.v.pep_familia==='Sim',
  'PDF lido pelo pdf-lib: o nome e a data escritos, «Sou/Fui» só na segunda declaração e «Não sou/não fui» nas outras, e mais nenhum campo':L1.campos.nome===NOME_B&&L1.campos.data==='23/12/2026'&&Object.keys(L1.campos).sort().join()===ordem.slice().sort().join()&&
    L1.campos.pep_nao===true&&L1.campos.pep_sim===false&&L1.campos.familia_sim===true&&L1.campos.familia_nao===false&&L1.campos.associada_nao===true&&L1.campos.associada_sim===false&&L1.campos.cargos_nao===true&&L1.campos.cargos_sim===false,
  'PDF lido pelo pdf.js (outra leitora): os mesmos valores e, desenhado, o nome e a data têm tinta e cada pergunta tem uma só cruz, na caixa certa':D1.nome.v===NOME_B&&D1.data.v==='23/12/2026'&&D1.nome.tinta>60&&D1.data.tinta>40&&respostas(L1,D1)==='Não+ Sim+ Não+ Não+'&&D1.pep_nao.v==='Yes'&&D1.familia_sim.v==='Yes'&&D1.familia_nao.v==='Off'&&D1.pep_sim.tinta===0&&D1.familia_nao.tinta===0&&D1.familia_sim.tinta>20,
  'PDF: uma página A4, título «Declaração Pessoa Politicamente Exposta (PEP) - nome», produtor da plataforma e nenhum texto a mais (o modelo é o único conteúdo)':L1.paginas===1&&L1.tam.w===595&&L1.tam.h===842&&L1.titulo==='Declaração Pessoa Politicamente Exposta (PEP) - '+NOME_B&&/Bimby|pdf-lib/i.test(L1.produtor),
  'fica guardado no negócio tal como saiu: PDF na pasta do negócio, registo do tipo «declaracao_pep» com o nome e as respostas, e o ficheiro tem 5 bytes de PDF':est.docs.length>=1&&/^41\/declaracao_pep-\d{8}-\d{6}-\w+\.pdf$/.test(est.docs[0])&&reg1.length===1&&reg1[0].tipo==='declaracao_pep'&&reg1[0].negocio_id===41&&reg1[0].nome==='Declaração PEP '+NOME_B+'.pdf'&&reg1[0].dados&&reg1[0].dados.campos.nome===NOME_B&&reg1[0].dados.caixas.familia_sim===true&&reg1[0].dados.caixas.pep_nao===true&&est.up[0]==='%PDF-',
  'ao gerar, fica gravado o que saiu (a data e as quatro respostas, também as que estavam por omissão), para uma reimpressão não mudar':ultimaDepois[1]===41&&ultimaDepois[2].pep_data==='2026-12-23'&&['pep_pep','pep_familia','pep_associada','pep_cargos'].map(k=>ultimaDepois[2][k]).join()==='Não,Sim,Não,Não'&&ultimaDepois[2].pep_nome===NOME_B,
  'a zona do negócio passa a mostrar «PDF guardado a…» com Abrir e Descarregar dentro dela, e Abrir dá exatamente o ficheiro guardado':D.zona&&D.zona.tem&&/PDF guardado a/.test(D.zona.texto)&&D.zona.abrir===1&&D.zona.baixar===1&&D.zonas===1&&abrirIgual,
  'voltar ao negócio mais tarde: o painel traz o que ficou gravado (nome, data e respostas)':E.v.pep_nome===NOME_B&&E.v.pep_data==='2026-12-23'&&E.v.pep_familia==='Sim'&&E.v.pep_pep==='Não'&&E.perguntas[1].sim,
  'teclado: Tab chega à primeira pergunta (opção escolhida, com anel de foco visível) e as setas mudam a resposta; a pergunta passa a «Sou/Fui» e volta':tab1.nome==='pep-pep'&&tab1.tipo==='radio'&&tab1.valor==='Não'&&tab1.tabs<=4&&tab1.anel!=='none'&&tab1.larg==='2px'&&tab2.sim&&tab2.classe&&tab2.foco==='Sim'&&tab3.nao&&!tab3.classe,
  'ecrã de editar, tópico Documentos: a declaração PEP gerada aparece guardada (com Abrir e Descarregar) e noutro negócio diz que ainda não foi gerada, e onde se faz':!!editar41&&editar41.tem&&/Guardado a/.test(editar41.sub.join(' '))&&editar41.botoes.join()==='Abrir,Descarregar'&&!!editar42&&!editar42.tem&&/Ainda não gerado: faz-se no ecrã do negócio, no botão «📝 Declaração PEP»/.test(editar42.sub.join(' '))&&/Declaração PEP/.test(editar41.titulo),
  'valores por omissão num negócio sem nada escrito: o nome do negócio, a data de hoje e tudo em «Não», também no PDF':F.v.pep_nome==='Cliente Sem Perfil'&&F.v.pep_data===hojeISO&&L2.campos.nome==='Cliente Sem Perfil'&&L2.campos.data===hojePT&&respostas(L2,D2)==='Não+ Não+ Não+ Não+'&&D2.nome.tinta>40,
  'nome do ficheiro seguro (sem \\ / : * ? " < > |) e o PDF leva o nome tal como está escrito':!!reg3&&/^Declaração PEP [^\\/:*?"<>|]+\.pdf$/.test(reg3.nome)&&/\.pdf$/.test(G.nome)&&!/[\\/:*?"<>|]/.test(G.nome.replace(/\.pdf$/,'').replace(/^Declaração PEP /,''))&&L3.campos.nome===NOME_FEIO,
  'nome muito comprido: cabe no campo (a letra encolhe, sem ficar ilegível) e vê-se desenhado':L4.campos.nome===NOME_LONGO&&D4.nome.v===NOME_LONGO&&D4.nome.tinta>100&&tamLetra>=6&&tamLetra<10,
  'sem nome: não gera nada (nem PDF nem registo nem ficheiro), avisa «Escreve o nome de quem declara» e põe o foco no campo do nome':sem48.reg===0&&sem48.up===0&&H.foco==='ac-pep_nome'&&/Escreve o nome de quem declara/.test(H.toast+sem48.avisos.join(' ')),
  'nome que não cabe no campo (nem com a letra mais pequena que se lê): não gera nada, explica que o nome é comprido demais e põe o foco no campo do nome':sem50.reg===0&&sem50.up===0&&I.foco==='ac-pep_nome'&&/comprido demais/.test(I.toast+sem50.avisos.join(' ')),
  'sem o SQL novo o PDF sai (com o nome certo) e o aviso diz que SQL falta, sem registo':/2026-12-21_declaracao_pep/.test(avisoSemSql)&&semSql.reg===0&&L5.campos.nome===NOME_B&&!/2026-12-17_ficha_avaliacao/.test(avisoSemSql),
  'empresa e Estado: sem botão nem painel, para o vendedor e para o chefe; o chefe vê-a no negócio do colega que é de particular':!chefe44.botao&&!chefe45.botao&&chefe44.zonas===0&&chefe45.zonas===0&&/Declaração PEP/.test(chefe46.botao)&&chefeAberto.v.pep_nome==='Cliente do Colega'&&chefeAberto.v.pep_data===hojeISO,
  'o texto do modelo é o do original (declarações, definições de PEP, familiares, estreitamente associadas e outros cargos, data e assinatura), uma página, só com os campos esperados e nada preenchido':faltaFrase.length===0&&modelo.paginas===1&&modelo.tam.w===595&&modelo.tam.h===842&&modelo.titulo==='Declaração Pessoa Politicamente Exposta (PEP)'&&(textoModelo.match(/Sou\/Fui/g)||[]).length===4&&(textoModelo.match(/Não sou\/não fui/g)||[]).length===4,
  'o modelo em branco tem exatamente os 10 campos (nome, data e as 8 caixas), todos por preencher, e nada desenhado dentro deles':Object.keys(modelo.campos).sort().join()===ordem.slice().sort().join()&&Object.values(modelo.campos).every(v=>v===false||v==='')&&Object.keys(brancoDesenhado).sort().join()===ordem.slice().sort().join()&&Object.values(brancoDesenhado).every(x=>x.escura===0),
  'exportação para Excel: folha «Declarações PEP» só com os negócios que têm declaração gravada (nome, data e as quatro respostas em «Sou/Fui» ou «Não sou/não fui») e o rótulo do documento':exporta.ha&&/acordos_venda/.test(exporta.rota)&&exporta.filtro.join()==='true,false,false,false'&&exporta.cols[0]==='Negócio ID'&&exporta.cols[1]==='Nome'&&exporta.cols[2]==='Data'&&exporta.valores.join('|')==='Nome Teste|2026-12-23|Não sou/não fui|Sou/Fui|Não sou/não fui|Não sou/não fui'&&exporta.rotulo==='Declaração PEP'&&exporta.emitidos.includes('Documentos emitidos'),
  'telemóvel (390 px): sem scroll de lado, perguntas dentro do painel, opções com 44 px de altura e letra de pelo menos 11 px':movel.larg&&movel.dentro&&movel.altura>=44&&movel.letra>=11&&movel.campo,
  'telemóvel (390 e 320 px): «Não sou/não fui» e «Sou/Fui» lado a lado, cada um numa só linha e dentro da pergunta, sem scroll de lado':chips390.umaLinha&&chips390.dentro&&chips320.larg&&chips320.dentro&&chips320.umaLinha,
  'claro e escuro: textos e botões do painel com contraste de pelo menos 4,5:1 (com uma resposta «Sou/Fui» em âmbar)':CNT.length===2&&CNT.every(L=>L.length>12&&Math.min.apply(null,L.map(x=>x.r))>=4.5),
  '«Gerar PDF» abre logo o PDF num separador':modo==='aberto',
  'sem erros JS':!erros.length};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 if(!process.env.MANTER_PDF)for(const x of ['declaracao_pep_teste.pdf','declaracao_pep_teste2.pdf','declaracao_pep_teste3.pdf','declaracao_pep_teste4.pdf','declaracao_pep_teste5.pdf'])try{fs.unlinkSync(path.join(__dirname,x));}catch(e){}
 console.log(f?`FALHOU (${f})`:'Declaração PEP correta');await b.close();srv.close();process.exit(f?1:0);})();
