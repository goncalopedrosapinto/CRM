// Nome e NIF da empresa no negócio (30/12/2026). Pedido do chefe: «quando seleciono cliente empresa, tem de abrir um campo para por o nome da
// empresa, nif da empresa». «Cliente», «NIF» e «CC» continuam a ser da pessoa; a empresa que compra vai em campos próprios.
// Verifica: os campos abrem logo por baixo do perfil e só com «Empresa»; o escrito não se perde; o NIF da empresa tem a sua própria dica; grava-se
// (e o particular grava vazio); ver o negócio; dados em falta; folha de negócio e acordo (PDF lidos de volta: na folha sai o NIF da empresa);
// mensagens de matrícula e de venda; pesquisa; secretaria; exportações; telemóvel; e, sem as colunas na base, tudo como antes. Dados fictícios.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PDFLib=require(path.join(RAIZ,'vendor','pdf-lib.min.js'));
const PORTA=+(process.env.PORTA||8808);
const TIPOS={'.pdf':'application/pdf','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':TIPOS[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vendedor Um',role:'vendedor',linha:'motorrad'}};
const h=new Date();const ym=`${h.getFullYear()}/${String(h.getMonth()+1).padStart(2,'0')}`;const iso=d=>d.toISOString().slice(0,10);
const COLS={sinal:null,sinal_forma:null,retoma_ano:null,retoma_kms:null,retoma_cor:null,retoma_data_matricula:null,retoma_valor:null,retoma_valor_comercio:null,data_nascimento:null,decl_circ:null,empresa_nome:null,empresa_nif:null};
const EMP={empresa_nome:'Empresa Ficticia, Lda',empresa_nif:'501234560'};
const R=(id,st,extra)=>Object.assign({id,vendedor_id:'v1',status:st,type:'MN',id_cliente:'Cliente '+id,nif:'123456789',contacto:'912 000 00'+(id%10),email:'c'+id+'@exemplo.pt',morada:'Rua de Teste '+id,local:'3800-100',
  cc:'12345678 9ZZ1',model:'R 1300 GS',version:'Trophy',pvp:21000,biz:'B'+id,enc:'90000'+id,neg:iso(h),mes1:ym,obs:'',obs_gestor:'',updated_at:new Date().toISOString()},COLS,extra||{});
const base=()=>[
  R(1,'Carteira',{id_cliente:'Ana Pessoa Teste',profile:'Empresa'}),
  R(2,'Quente',{id_cliente:'Bruno Particular Teste',profile:'Particular'}),
  R(3,'Retail',Object.assign({id_cliente:'Carla Pessoa Teste',profile:'Empresa',col_298:iso(h)},EMP)),
  R(4,'Carteira',Object.assign({id_cliente:'Duarte Pessoa Teste',profile:'Empresa',type:'MU',mat:'AA-11-BB',dmat:'2022-05-04'},EMP))];
// base sem o SQL corrido: os negócios não têm as colunas
const semColunas=()=>base().map(r=>{const x=Object.assign({},r);delete x.empresa_nome;delete x.empresa_nif;return x;});
const limpar=t=>String(t||'').replace(/\s+/g,' ').trim();
(async()=>{const b=await chromium.launch(Object.assign({env:Object.assign({},process.env,{LANG:'C.UTF-8',LC_ALL:'C.UTF-8'})},process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}));
 const erros=[];const T={};
 const abrir=async(quem,recs,o)=>{o=o||{};const est={recs,escritas:[]};
  const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1440,height:900},acceptDownloads:true},o.movel?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}));
  await ctx.addInitScript(t=>localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3})),jwt(quem));
  await ctx.addInitScript(()=>{const c=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{if(b&&b.type==='application/pdf')window.__ultimoPdf=b;if(b&&/^text\/csv/.test(b.type))window.__ultimoCsv=b;return c(b);};});
  await ctx.route('**/*',async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
    const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
    if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
    const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
    if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
    if(t==='baviera_control'){if(m==='GET')return json(est.recs);const bd=JSON.parse(r.request().postData()||'{}');est.escritas.push([m,u,bd]);
      if(m==='POST'){const n=Object.assign({id:900+est.escritas.length,vendedor_id:'v1'},bd);est.recs.push(n);return json([n],201);}
      const id=+(u.match(/id=eq\.(\d+)/)||[])[1];const x=est.recs.find(y=>y.id===id);if(x)Object.assign(x,bd);return json([x||bd]);}
    if(t==='documentos_emitidos'&&m==='POST')return json([Object.assign({id:1,criado_em:new Date().toISOString()},JSON.parse(r.request().postData()))],201);
    if(u.includes('/storage/v1/object/'))return json({Key:'x'});
    return json([]);});
  const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));p.on('dialog',d=>d.accept().catch(()=>{}));
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1500);return {ctx,p,est};};
 const editar=async(p,id)=>{await p.evaluate(id=>{const r=S.records.find(x=>x.id===id);setState({selected:r,form:recordToForm(r),screen:'edit',error:''});},id);await p.waitForTimeout(350);};
 const ver=async(p,id)=>{await p.evaluate(id=>{S.folhaAberta=null;S.acordoAberto=null;setState({screen:'detail',selected:S.records.find(r=>r.id===id),painel:null});},id);await p.waitForTimeout(350);};
 // o que está no tópico Cliente do formulário: ordem dos campos, dica do NIF da empresa, nota
 const cliente=p=>p.evaluate(()=>{const s=document.getElementById('ne-t-cliente');const v=k=>{const e=s.querySelector('[data-field="'+k+'"]');return e?e.value:null;};
   const d=document.getElementById('nif-emp-dica'),dp=document.getElementById('nif-dica');const a=document.activeElement;
   return {ordem:[...s.querySelectorAll('[data-field]')].map(e=>e.dataset.field),rotulos:[...s.querySelectorAll('label.field-label')].map(e=>e.textContent),nome:v('empresa_nome'),nif:v('empresa_nif'),
     dicaEmp:d?(d.hidden?'':d.textContent):null,dicaPessoa:dp?(dp.hidden?'':dp.textContent):null,nota:((s.querySelector('.ne-hint')||{}).textContent||''),foco:a&&a.dataset?a.dataset.field||'':''};});
 const gravar=async(p)=>{await p.evaluate(()=>{const c=document.querySelector('#app .content');if(c)c.scrollTop=1e5;});await p.click('#app .ne-foot [data-action="save-record"]');await p.waitForTimeout(900);};
 const gerar=async(pg,sel)=>{const [pop]=await Promise.all([pg.context().waitForEvent('page',{timeout:20000}),pg.click(sel)]);
   for(let i=0;i<150;i++){if(await pg.evaluate(()=>!!window.__ultimoPdf))break;await pg.waitForTimeout(100);}
   const s=await pg.evaluate(async()=>{const a=new Uint8Array(await window.__ultimoPdf.arrayBuffer());window.__ultimoPdf=null;let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);});
   await pg.waitForTimeout(400);await pop.close().catch(()=>{});
   const doc=await PDFLib.PDFDocument.load(Buffer.from(s,'base64'));const o={};doc.getForm().getFields().forEach(x=>{if(x.getText)o[x.getName()]=limpar(x.getText());});return o;};
 const documento=(p,caixa)=>p.evaluate(caixa=>{const b=document.getElementById(caixa);return {neg:[...b.querySelectorAll('.ac-neg>div')].map(d=>d.querySelector('span').textContent+'='+d.querySelector('b').textContent),
   faltas:((b.querySelector('.ac-faltas b')||{}).textContent||''),campos:[...b.querySelectorAll('[data-ac]')].map(e=>e.dataset.ac)};},caixa);
 // ---------- chefe: editar, computador ----------
 const C=await abrir('c1',base());const p=C.p;
 await editar(p,2);T.particular=await cliente(p);
 await p.focus('#ne-t-cliente [data-field="profile"]');await p.selectOption('#ne-t-cliente [data-field="profile"]','Empresa');await p.waitForTimeout(350);T.abriu=await cliente(p);
 await p.fill('[data-field="empresa_nome"]','Empresa Nova Ficticia, SA');await p.fill('[data-field="empresa_nif"]','501234567');await p.waitForTimeout(150);T.nifMau=await cliente(p);
 await p.fill('[data-field="empresa_nif"]','501234560');await p.waitForTimeout(150);T.nifBom=await cliente(p);
 await p.click('#app .ne-chip[data-k="status"][data-v="Morno"]');await p.waitForTimeout(300);T.depoisFase=await cliente(p);
 await p.selectOption('#ne-t-cliente [data-field="profile"]','Particular');await p.waitForTimeout(300);T.fechou=await cliente(p);
 await p.selectOption('#ne-t-cliente [data-field="profile"]','Empresa');await p.waitForTimeout(300);T.reabriu=await cliente(p);
 C.est.escritas.length=0;await gravar(p);T.gravou=C.est.escritas.filter(e=>e[0]==='PATCH').map(e=>e[2]);
 // particular sem empresa: grava vazio a sério (não texto vazio)
 await p.evaluate(()=>{S.formCompleto=true;setState({selected:null,form:emptyForm(),screen:'edit',error:''});});await p.waitForTimeout(350);
 T.novoAntes=await cliente(p);
 await p.fill('[data-field="id_cliente"]','Novo Particular Teste');await p.click('#app .ne-chip[data-k="status"][data-v="Quente"]');await p.waitForTimeout(250);
 C.est.escritas.length=0;await gravar(p);T.novo=C.est.escritas.filter(e=>e[0]==='POST').map(e=>e[2]);
 // ver o negócio
 await ver(p,3);T.verEmpresa=await p.evaluate(()=>(document.getElementById('ne-t-cliente')||{}).innerText||'');
 await ver(p,1);T.verSemDados=await p.evaluate(()=>(document.getElementById('ne-t-cliente')||{}).innerText||'');
 await p.evaluate(()=>{const r=S.records.find(x=>x.id===2);r.profile='Particular';r.empresa_nome=null;r.empresa_nif=null;});
 await ver(p,2);T.verParticular=await p.evaluate(()=>(document.getElementById('ne-t-cliente')||{}).innerText||'');
 // dados em falta, painel, mensagens, pesquisa, secretaria
 T.logica=await p.evaluate(()=>{const g=id=>S.records.find(r=>r.id===id);
   return {f1:negFaltas(g(1)),f2:negFaltas(g(2)),f4:negFaltas(g(4)),painel:(painelFaltas(Object.assign({},g(1),{biz:'x',chas:'x'})).find(x=>x.l==='Dados do cliente')||{}).c,
     mat4:textoMatricula(g(4)),mat2:textoMatricula(g(2)),venda4:textoVenda(g(4)),venda2:textoVenda(g(2)),
     acha:S.records.filter(r=>negProcura(r,'ficticia, lda')).map(r=>r.id),sec:(S.secQ='501234560',secFiltrarQ(S.records).map(r=>r.id)),
     secDet:(S.secAberto=4,secDetalhe(g(4),5)),excel:EXPORT_FOLHAS()[0].cols.map(c=>c.c+':'+c.l)};});
 await p.evaluate(()=>{S.secQ='';S.secAberto=null;});
 const csv=async pess=>{await p.evaluate(x=>exportCSV(x),pess);return p.evaluate(async()=>{const t=await window.__ultimoCsv.text();window.__ultimoCsv=null;return t;});};
 T.csv=await csv(true);T.csvLimpo=await csv(false);
 // ---------- chefe: documentos ----------
 await ver(p,4);await p.click('[data-action="folha-abrir"]');await p.waitForTimeout(700);T.folha4=await documento(p,'fn-box');T.folhaPdf4=await gerar(p,'[data-action="folha-pdf"]');
 await ver(p,4);await p.click('[data-action="acordo-abrir"]');await p.waitForTimeout(900);T.acordo4=await documento(p,'ac-box');T.acordoPdf4=await gerar(p,'[data-action="acordo-pdf"]');
 await ver(p,1);await p.click('[data-action="folha-abrir"]');await p.waitForTimeout(700);T.folha1=await documento(p,'fn-box');T.folhaPdf1=await gerar(p,'[data-action="folha-pdf"]');
 // preencher depois de já se ter tirado a folha: o que está no negócio manda
 await p.evaluate(()=>Object.assign(S.records.find(x=>x.id===1),{empresa_nome:'Empresa Depois, Lda',empresa_nif:'500000000'}));
 await ver(p,1);await p.click('[data-action="folha-abrir"]');await p.waitForTimeout(700);T.folhaPdf1b=await gerar(p,'[data-action="folha-pdf"]');
 await p.evaluate(()=>{const r=S.records.find(x=>x.id===2);r.profile='Particular';});
 await ver(p,2);await p.click('[data-action="folha-abrir"]');await p.waitForTimeout(700);T.folha2=await documento(p,'fn-box');T.folhaPdf2=await gerar(p,'[data-action="folha-pdf"]');
 await C.ctx.close();
 // ---------- vendedor: dados em falta no Hoje ----------
 const V=await abrir('v1',base());
 await V.p.evaluate(()=>setState({screen:'list',statusFilter:'all'}));await V.p.waitForTimeout(400);
 T.vFalta=await V.p.evaluate(()=>{const d=document.createElement('div');d.innerHTML=vhIncompletosHTML(S.records);return [...d.querySelectorAll('.vh-row')].map(r=>r.querySelector('b').textContent+': '+[...r.querySelectorAll('.ve-chip')].map(c=>c.textContent).join(', '));});
 await V.ctx.close();
 // ---------- sem o SQL: nada aparece e nada é enviado ----------
 const S0=await abrir('c1',semColunas());const s=S0.p;
 await editar(s,1);T.sem=await cliente(s);
 S0.est.escritas.length=0;await gravar(s);T.semGravou=S0.est.escritas.filter(e=>e[0]==='PATCH').map(e=>Object.keys(e[2]));
 await ver(s,1);await s.click('[data-action="folha-abrir"]');await s.waitForTimeout(700);T.semFolha=await documento(s,'fn-box');T.semFaltas=await s.evaluate(()=>negFaltas(S.records[0]));
 await S0.ctx.close();
 // ---------- telemóvel (390 px) ----------
 const M=await abrir('v1',base(),{vp:{width:390,height:844},movel:true});await editar(M.p,4);
 T.movel=await M.p.evaluate(()=>{const s=document.getElementById('ne-t-cliente');const larg=s.querySelector('.ne-top-b').clientWidth-36;const f=k=>s.querySelector('[data-field="'+k+'"]');
   return {semScroll:document.documentElement.scrollWidth<=window.innerWidth+1&&document.querySelector('#app .content').scrollWidth<=document.querySelector('#app .content').clientWidth+1,
     inteiros:['empresa_nome','empresa_nif'].every(k=>f(k).closest('.ne-f').getBoundingClientRect().width>=larg*0.9),letra:Math.min(...['empresa_nome','empresa_nif'].map(k=>parseFloat(getComputedStyle(f(k)).fontSize)))};});
 await M.ctx.close();
 const i=(L,k)=>L.indexOf(k);
 const temEmp=c=>c.ordem.includes('empresa_nome')&&c.ordem.includes('empresa_nif');
 const semEmp=c=>!c.ordem.includes('empresa_nome')&&!c.ordem.includes('empresa_nif')&&c.nota==='';
 const linhaDe=(t,a)=>t.split('\n').some(l=>l===a);
 const ok={
  'particular: não há campos de empresa nem nota':semEmp(T.particular),
  'escolher «Empresa» abre logo por baixo do perfil o nome e o NIF da empresa, com nomes e a nota de quem é quem; o foco fica no perfil':temEmp(T.abriu)&&i(T.abriu.ordem,'empresa_nome')===i(T.abriu.ordem,'profile')+1&&i(T.abriu.ordem,'empresa_nif')===i(T.abriu.ordem,'profile')+2&&T.abriu.rotulos.includes('Nome da empresa')&&T.abriu.rotulos.includes('NIF da empresa')&&/«Cliente», «NIF» e «CC» fica a pessoa/.test(T.abriu.nota)&&T.abriu.foco==='profile',
  'o NIF da empresa tem a sua própria dica (inválido avisa, válido cala) sem mexer na do NIF da pessoa':/NIF inválido/.test(T.nifMau.dicaEmp)&&T.nifMau.dicaPessoa===''&&T.nifBom.dicaEmp==='',
  'o que se escreveu fica ao mudar de fase e ao trocar o perfil e voltar':T.depoisFase.nome==='Empresa Nova Ficticia, SA'&&T.depoisFase.nif==='501234560'&&semEmp(T.fechou)&&T.reabriu.nome==='Empresa Nova Ficticia, SA'&&T.reabriu.nif==='501234560',
  'gravar envia o nome e o NIF da empresa':T.gravou.length===1&&T.gravou[0].profile==='Empresa'&&T.gravou[0].empresa_nome==='Empresa Nova Ficticia, SA'&&T.gravou[0].empresa_nif==='501234560',
  'negócio novo sem empresa grava os dois vazios (nulos)':semEmp(T.novoAntes)&&T.novo.length===1&&T.novo[0].empresa_nome===null&&T.novo[0].empresa_nif===null,
  'ver o negócio mostra a empresa (mesmo por preencher) e não a mostra num particular':/Empresa Ficticia, Lda/.test(T.verEmpresa)&&/501234560/.test(T.verEmpresa)&&/Nome da empresa/i.test(T.verSemDados)&&!/da empresa/i.test(T.verParticular),
  'dados em falta: a empresa sem nome e NIF falta; preenchida e o particular não':T.logica.f1.includes('nome da empresa')&&T.logica.f1.includes('NIF da empresa')&&!T.logica.f2.some(x=>/empresa/.test(x))&&!T.logica.f4.some(x=>/empresa/.test(x))&&T.logica.painel==='empresa_nome',
  'o vendedor vê a falta no Hoje, só no negócio por preencher':T.vFalta.length===1&&/^Ana Pessoa Teste: .*nome da empresa, NIF da empresa/.test(T.vFalta[0]),
  'pedido de matrícula e comunicação de venda levam a empresa (e a pessoa continua lá); o particular não muda':linhaDe(T.logica.mat4,'Empresa: Empresa Ficticia, Lda')&&linhaDe(T.logica.mat4,'NIF da empresa: 501234560')&&linhaDe(T.logica.mat4,'NIF: 123456789')&&linhaDe(T.logica.mat4,'Nome: Duarte Pessoa Teste')&&linhaDe(T.logica.venda4,'Empresa: Empresa Ficticia, Lda')&&!/Empresa/.test(T.logica.mat2+T.logica.venda2),
  'pesquisa pelo nome da empresa; a secretaria encontra pelo NIF e vê a empresa no detalhe':T.logica.acha.join()==='3,4'&&T.logica.sec.join()==='3,4'&&/NIF da empresa<\/span><b>501234560/.test(T.logica.secDet)&&/Empresa Ficticia, Lda/.test(T.logica.secDet),
  'Excel e CSV levam as duas colunas; o CSV sem dados pessoais não leva o NIF da empresa':T.logica.excel.includes('empresa_nome:Empresa')&&T.logica.excel.includes('empresa_nif:NIF da empresa')&&/;Empresa;NIF_Empresa;/.test(T.csv)&&/501234560/.test(T.csv)&&/;Empresa;/.test(T.csvLimpo)&&!/501234560|NIF_Empresa/.test(T.csvLimpo),
  'folha de negócio: mostra a empresa e o NIF dela (não o da pessoa) e já não pede a empresa à parte':T.folha4.neg.includes('Empresa=Empresa Ficticia, Lda')&&T.folha4.neg.includes('NIF da empresa=501234560')&&!T.folha4.neg.some(x=>x.startsWith('NIF='))&&!T.folha4.campos.includes('fn_empresa'),
  'folha em PDF: nome da pessoa, empresa e NIF da empresa':T.folhaPdf4.cliente_nome==='Duarte Pessoa Teste'&&T.folhaPdf4.cliente_empresa==='Empresa Ficticia, Lda'&&T.folhaPdf4.cliente_nif==='501234560',
  'folha de empresa por preencher: avisa o que falta e nunca mete a pessoa nem o NIF dela no lugar da empresa':/Nome da empresa, NIF da empresa/.test(T.folha1.faltas)&&T.folha1.neg.includes('Empresa=falta')&&T.folhaPdf1.cliente_empresa===''&&T.folhaPdf1.cliente_nif==='',
  'preenchida a empresa depois de já ter saído uma folha, a folha seguinte já a leva':T.folhaPdf1b.cliente_empresa==='Empresa Depois, Lda'&&T.folhaPdf1b.cliente_nif==='500000000',
  'folha de particular como antes (NIF da pessoa)':T.folha2.neg.includes('NIF=123456789')&&T.folha2.campos.includes('fn_empresa')&&T.folhaPdf2.cliente_nif==='123456789'&&T.folhaPdf2.cliente_empresa==='',
  'acordo de venda: empresa e NIF vêm do negócio (os outros dados da empresa continuam a escrever-se lá)':T.acordo4.neg.includes('NIF da empresa=501234560')&&!T.acordo4.campos.includes('empresa_nome')&&!T.acordo4.campos.includes('empresa_nif')&&T.acordo4.campos.includes('empresa_morada')&&T.acordoPdf4.empresa_nome==='Empresa Ficticia, Lda'&&T.acordoPdf4.empresa_nif==='501234560'&&T.acordoPdf4.cliente_nif==='123456789'&&T.acordoPdf4.cliente_nome==='Duarte Pessoa Teste',
  'sem o SQL corrido: nada aparece, nada é enviado e a folha fica como antes':semEmp(T.sem)&&T.semGravou.length===1&&!T.semGravou[0].some(k=>/^empresa_/.test(k))&&T.semFolha.campos.includes('fn_empresa')&&T.semFolha.neg.includes('NIF=123456789')&&!T.semFaltas.some(x=>/empresa/.test(x)),
  'telemóvel: sem scroll de lado, os dois campos a toda a largura e a 16 px':T.movel.semScroll&&T.movel.inteiros&&T.movel.letra>=16,
  'sem erros JS':erros.length===0};
 if(Object.values(ok).some(v=>!v))console.log(JSON.stringify(Object.assign({},T,{csv:(T.csv||'').slice(0,600),csvLimpo:(T.csvLimpo||'').slice(0,600)}),null,1),erros);
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 console.log(f?`FALHOU (${f})`:'Nome e NIF da empresa corretos');await b.close();srv.close();process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
