// Folha de Negócio das motas novas e demos: botão no negócio (só MN/MD, vendedor do negócio ou chefe), painel com o que vem
// do negócio, o que vem por omissão (ficha de margem, encomenda, perfil, financiamento) e os campos só da folha (guardados
// sozinhos), e o PDF preenchido «Folha de Negócio CLIENTE.pdf». O PDF descarregado é lido de volta. Dados fictícios.
// As observações do negócio saem sozinhas na folha (a do chefe nunca), acompanham o negócio enquanto não se escrever outra
// coisa lá, e a letra encolhe até caberem na caixa.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PDFLib=require(path.join(RAIZ,'vendor','pdf-lib.min.js'));
const PORTA=8783;
const TIPOS={'.pdf':'application/pdf','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':TIPOS[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vendedor Um',role:'vendedor',linha:'motorrad'},v2:{id:'v2',nome:'Vendedor Dois',role:'vendedor',linha:'motorrad'}};
const hoje=new Date();const hojePT=String(hoje.getDate()).padStart(2,'0')+'/'+String(hoje.getMonth()+1).padStart(2,'0')+'/'+hoje.getFullYear();
// nomes com acentos: o Chromium precisa de um locale UTF-8 para os manter no ficheiro descarregado (como no Windows/Mac)
(async()=>{const b=await chromium.launch(Object.assign({env:Object.assign({},process.env,{LANG:'C.UTF-8',LC_ALL:'C.UTF-8'})},process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}));
 const recs=[{id:21,vendedor_id:'v1',status:'Carteira',type:'MN',id_cliente:'Cliente Nova Ficticia',nif:'234567890',contacto:'913 000 111',email:'nova@exemplo.pt',
     model:'R 1300 GS',version:'Trophy',enc:'9100007',pvp:'24500',profile:'Particular',origin:'Lead',fin:'Fint',flag_rgpd:true,biz:'BZ-77001',morada:'Rua Nova 5, Aveiro',local:'3810-001',
     sinal:1000,sinal_forma:'MB',retoma:'Sim',retoma_modelo:'F 800 GS',retoma_mat:'11-zz-22',retoma_ano:2017,retoma_kms:48000,retoma_valor:6000,retoma_valor_comercio:5500,retoma_cor:null,retoma_data_matricula:null,
     obs:'Oferta fictícia de malas - 100,00 €\nOferta fictícia de garantia',obs_gestor:'NOTA DO CHEFE que nunca vai',updated_at:new Date().toISOString()},
   {id:22,vendedor_id:'v1',status:'Quente',type:'MD',id_cliente:'Empresa Demo Lda',model:'R 18',profile:'Empresa',updated_at:new Date().toISOString()},
   {id:23,vendedor_id:'v1',status:'Quente',type:'MU',id_cliente:'Cliente Usada',model:'R 1250 GS',updated_at:new Date().toISOString()}];
 const est={acordos:{},escritas:[]};
 const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='acordos_venda'){const id=+(u.match(/negocio_id=eq\.(\d+)/)||[])[1];
    if(m==='GET')return json(est.acordos[id]?[{dados:est.acordos[id],updated_at:new Date().toISOString()}]:[]);
    const body=JSON.parse(r.request().postData());est.escritas.push([m,body.negocio_id||id,JSON.parse(JSON.stringify(body.dados))]);
    if(m==='PATCH'){if(!est.acordos[id])return json([]);est.acordos[id]=body.dados;return json([{negocio_id:id,dados:body.dados}]);}
    if(m==='POST'){est.acordos[body.negocio_id]=body.dados;return json([body],201);}}
  if(u.includes('/storage/v1/object/negocio-documentos/')){est.docs=(est.docs||[]).concat([u.split('negocio-documentos/')[1]]);return json({Key:'x'});}
  if(t==='documentos_emitidos'){if(m==='POST'){const bd=JSON.parse(r.request().postData());est.reg=(est.reg||[]).concat([bd]);return json([Object.assign({id:1,criado_em:new Date().toISOString(),criado_por:quem},bd)],201);}return json((est.reg||[]).map((x,i)=>Object.assign({id:i+1,criado_em:new Date().toISOString(),criado_por:'v1'},x)));}
  if(t==='fichas_margem')return json(u.includes('negocio_id=eq.21')?[{estado:'arquivada',dados:{preco_venda:'25000',pac:'900'},updated_at:'2026-10-01'},{estado:'vendida',dados:{preco_venda:'23 900',pac:'750'},updated_at:'2026-09-01'}]:[]);
  if(t==='encomendas_bmw')return json(u.includes('production_number=eq.9100007')?[{model_code:'0M21'}]:[]);
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control'){if(m==='PATCH'){const bd=JSON.parse(r.request().postData());est.neg=bd;const id=+(u.match(/id=eq\.(\d+)/)||[])[1];const x=recs.find(y=>y.id===id);return json([Object.assign({},x,bd)]);}return json(recs);}
  return json([]);};
 const erros=[];
 // «Gerar PDF» abre logo um separador com o PDF (blob); o teste lê o PDF que a página criou
 const gerar=async(pg,sel,destino)=>{const [pop]=await Promise.all([pg.context().waitForEvent('page',{timeout:15000}),pg.click(sel)]);
   for(let i=0;i<150;i++){if(await pg.evaluate(()=>!!window.__ultimoPdf))break;await pg.waitForTimeout(100);}
   const b64=await pg.evaluate(async()=>{const a=new Uint8Array(await window.__ultimoPdf.arrayBuffer());window.__ultimoPdf=null;let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);});
   fs.writeFileSync(destino,Buffer.from(b64,'base64'));await pg.waitForTimeout(300);const modo=await pg.evaluate(()=>S.pdfModo);await pg.evaluate(()=>{S.pdfModo=null;});await pop.close().catch(()=>{});return modo;};
 const abrir=async(quem,vp)=>{const ctx=await b.newContext({viewport:vp||{width:1280,height:1000},acceptDownloads:true});
  await ctx.addInitScript(t=>localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3})),jwt(quem));
  await ctx.addInitScript(()=>{const o=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{if(b&&b.type==='application/pdf')window.__ultimoPdf=b;return o(b);};});
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1500);return {ctx,p};};
 const negocio=async(p,id)=>{await p.evaluate(id=>{S.folhaAberta=null;S.acordoAberto=null;setState({screen:'detail',selected:S.records.find(r=>r.id===id)});},id);await p.waitForTimeout(250);};
 const painel=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s  ]+/g,' ').trim():'';const box=document.getElementById('fn-box');
   const v={};document.querySelectorAll('#fn-box [data-ac]').forEach(e=>{v[e.dataset.ac]=e.type==='checkbox'?e.checked:e.value;});
   return {botao:t(document.querySelector('[data-action="folha-abrir"]')),acordo:!!document.querySelector('[data-action="acordo-abrir"]'),aberto:!!box,neg:t(box&&box.querySelector('.ac-neg')),
     faltas:t(box&&box.querySelector('.ac-faltas')),nome:t(box&&box.querySelector('.ac-nome')),estado:t(document.getElementById('ac-est')),v,retoma:false,
     nota:t(document.getElementById('fn-obs-nota')),tudo:t(box)+' '+Object.values(v).join(' ')};});
 const lerPDF=async f=>{const doc=await PDFLib.PDFDocument.load(fs.readFileSync(f));const form=doc.getForm();const o={};
   form.getFields().forEach(x=>{const n=x.getName();o[n]=x instanceof PDFLib.PDFCheckBox?x.isChecked():String(x.getText()||'').replace(/[\s  ]+/g,' ');});return o;};
 // ---------- vendedor do negócio ----------
 const V1=await abrir('v1');const p=V1.p;
 await negocio(p,23);const usada=await painel(p);const tvUsada=await p.evaluate(()=>folhaCaixas(S.records.find(r=>r.id===23)));
 await negocio(p,21);const A=await painel(p);
 await p.click('[data-action="folha-abrir"]');await p.waitForTimeout(700);const B=await painel(p);
 const escrever=async(k,v)=>{await p.fill('#ac-'+k,v);};
 await escrever('fn_proposta','P-2026-118');await escrever('fn_subvencao','1,5%');await escrever('fn_mat_anterior','aa-00-bb');
 await escrever('fn_observacoes','Entrega com malas.');await p.check('#ac-fn_fin_gap');
 await p.selectOption('#ac-fn_origem','BSC');
 await p.waitForTimeout(1200);const C=await painel(p);const escritas1=est.escritas.slice();
 await p.evaluate(()=>document.getElementById('fn-box').scrollIntoView({block:'end'}));await p.screenshot({path:path.join(__dirname,'folha_negocio.png')});
 const destino=path.join(__dirname,'folha_negocio_teste.pdf');const urlPop=await gerar(p,'[data-action="folha-pdf"]',destino);await p.waitForTimeout(500);
 const nomeFicheiro=((est.reg||[])[0]||{}).nome;
 const pdf=await lerPDF(destino);const guardado=est.acordos[21]||{};
 // demo de empresa sem dados: por omissão Demo, Empresa; diz o que falta
 await negocio(p,22);await p.click('[data-action="folha-abrir"]');await p.waitForTimeout(600);const D=await painel(p);
 // negócio: sinal e retoma escritos à portuguesa gravam como números
 await p.evaluate(()=>{const r=S.records.find(x=>x.id===22);setState({selected:r,form:Object.assign(recordToForm(r),{retoma:'Sim',retoma_modelo:'R 18',retoma_mat:'99-AA-11',retoma_ano:'2019',retoma_kms:'12.000 km',retoma_valor:'9 500,50',retoma_valor_comercio:'9000',sinal:'2 000',sinal_forma:'Cheque'}),screen:'edit',openGroups:{INFO:true,'Negócio':true}});});
 const vistos=await p.evaluate(()=>['sinal','sinal_forma','retoma_kms','retoma_valor_comercio'].map(k=>!!document.querySelector(`[data-field="${k}"]`)));
 await p.evaluate(()=>saveRecord());await p.waitForTimeout(800);const negGravado=est.neg||{};
 await V1.ctx.close();
 const C1=await abrir('c1');await negocio(C1.p,21);const chefe=await painel(C1.p);await C1.ctx.close();
 const V2=await abrir('v2',{width:390,height:844});await negocio(V2.p,21);const outro=await painel(V2.p);await V2.ctx.close();
 const V1b=await abrir('v1',{width:390,height:844});await negocio(V1b.p,21);await V1b.p.click('[data-action="folha-abrir"]');await V1b.p.waitForTimeout(600);
 const larg=await V1b.p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);await V1b.ctx.close();
 // observações: saem sozinhas as do negócio, acompanham-no, e o texto próprio da folha fica à parte
 const docs1=(est.docs||[]).slice(),reg1=(est.reg||[]).slice();
 for(const k of Object.keys(est.acordos))delete est.acordos[k];
 recs[0].obs='Oferta fictícia de malas - 100,00 €\nOferta fictícia de garantia';
 const V3=await abrir('v1');const q=V3.p;
 await q.evaluate(()=>{window.__toasts=[];const o=window.toast;window.toast=(m,...a)=>{window.__toasts.push(String(m));return o(m,...a);};});
 const abrirFolha=async()=>{await negocio(q,21);await q.click('[data-action="folha-abrir"]');await q.waitForTimeout(600);};
 const ob=()=>q.evaluate(()=>{const t=document.getElementById('ac-fn_observacoes');return{txt:t.value,linhas:t.rows,nota:document.getElementById('fn-obs-nota').textContent.trim(),botao:!!document.querySelector('[data-action="folha-obs-negocio"]')};});
 const gravado=()=>{const d=est.acordos[21]||{};return{tem:'fn_observacoes' in d,v:d.fn_observacoes,prop:d.fn_proposta};};
 const texto=async f=>{const doc=await PDFLib.PDFDocument.load(fs.readFileSync(f));const c=doc.getForm().getTextField('observacoes');
   const da=c.acroField.getDefaultAppearance()||'';return{v:c.getText()||'',tam:+((da.match(/([\d.]+) Tf/)||[])[1]||0),todas:doc.getForm().getFields().map(x=>x.getText?x.getText()||'':'').join(' ')};};
 const sai=async()=>{const f=path.join(__dirname,'folha_negocio_teste.pdf');await gerar(q,'[data-action="folha-pdf"]',f);await q.waitForTimeout(400);return texto(f);};
 const negocioMuda=async t=>{recs[0].obs=t;await q.evaluate(t=>{S.records.find(r=>r.id===21).obs=t;S.selected=S.records.find(r=>r.id===21);render();},t);await q.waitForTimeout(250);};
 const escreveObs=async t=>{await q.fill('#ac-fn_observacoes',t);await q.waitForTimeout(1100);};
 await abrirFolha();const o1=await ob();
 const p1=await sai();const g1=gravado();
 await negocioMuda('Texto novo do negócio');const o2=await ob();const p2=await sai();
 await escreveObs('Só na folha');const o3=await ob();const g3=gravado();
 await negocioMuda('Terceiro texto do negócio');const o3b=await ob();const p3=await sai();
 await q.click('[data-action="folha-obs-negocio"]');await q.waitForTimeout(1100);const o4=await ob();const g4=gravado();
 await escreveObs('');const o5=await ob();const g5=gravado();const p5=await sai();
 await escreveObs('Terceiro texto do negócio   \n');const g6=gravado();
 // uma cópia colada antes desta versão, igual ao negócio: não fica presa
 est.acordos[21]={fn_observacoes:'Terceiro texto do negócio\r\n',fn_proposta:'P-9'};await q.evaluate(()=>{S.acordos={};});await abrirFolha();const o7=await ob();await sai();const g7=gravado();
 const comprido=Array.from({length:14},(_,i)=>'Linha fictícia número '+(i+1)).join('\n');
 await negocioMuda(comprido);const o8=await ob();const p8=await sai();
 await negocioMuda(Array.from({length:60},(_,i)=>'Linha '+(i+1)).join('\n'));const nDocs=(est.docs||[]).length;
 await q.click('[data-action="folha-pdf"]');await q.waitForTimeout(2500);
 const semCaber=await q.evaluate(()=>({toasts:window.__toasts.slice(-3),gerando:!!S.acordoGerando}));const nDocsDepois=(est.docs||[]).length;
 await V3.ctx.close();
 const obs={o1,p1,g1,o2,p2,o3,g3,o3b,p3,o4,g4,o5,g5,p5,g6,o7,g7,o8,p8,semCaber,nDocs,nDocsDepois};
 const R={urlPop,vistos,negGravado,usada,A,B,C,escritas1,nomeFicheiro,pdf,guardado,D,chefe,outro,larg,obs,erros};
 console.log(JSON.stringify(R,null,1));
 const ultima=escritas1[escritas1.length-1]||[];
 const ok={
  'novas e demos têm a folha; a usada tem a folha e o acordo':/Folha de Negócio/.test(usada.botao)&&usada.acordo&&/Folha de Negócio/.test(A.botao)&&!A.acordo&&!A.aberto,
  'abre com o que vem do negócio (Bizagi, morada, PVP, sinal, retoma), sem faltas e sem a Observação do Chefe':B.aberto&&/BZ-77001/.test(B.neg)&&/Rua Nova 5, Aveiro, 3810-001/.test(B.neg)&&/24 500,00 €/.test(B.neg)&&/1 000,00 €/.test(B.neg)&&
    /F 800 GS · 11-ZZ-22 · 2017 · 48 000 km/.test(B.neg)&&/5 500,00 €/.test(B.neg)&&!B.faltas&&!/NOTA DO CHEFE/.test(B.tudo),
  'as observações do negócio aparecem sozinhas, com as linhas todas':B.v.fn_observacoes==='Oferta fictícia de malas - 100,00 €\nOferta fictícia de garantia'&&/Vêm do negócio/.test(B.nota),
  'por omissão: data, RGPD, Novo, origem Lead, faturação, F BMW':B.v.fn_data===`${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}-${String(hoje.getDate()).padStart(2,'0')}`&&!B.v.fn_empresa&&B.v.fn_rgpd==='Sim'&&
    B.v.fn_tipo_venda==='Novo'&&B.v.fn_origem==='Lead'&&B.v.fn_faturacao==='Particular'&&B.v.fn_fin_f_bmw===true&&B.v.fn_fin_pp===false&&!('fn_valor_fatura' in B.v)&&!('fn_sinal' in B.v),
  'grava sozinho o que se escreve (no negócio certo)':ultima[1]===21&&ultima[2].fn_proposta==='P-2026-118'&&ultima[2].fn_fin_gap===true&&ultima[2].fn_origem==='BSC'&&/guardado/.test(C.estado),
  'nome do ficheiro: Folha de Negócio + cliente':nomeFicheiro==='Folha de Negócio Cliente Nova Ficticia.pdf'&&/Folha de Negócio Cliente Nova Ficticia\.pdf/.test(B.nome),
  'PDF: negócio e cliente':pdf.vendedor==='Vendedor Um'&&pdf.n_bizagi==='BZ-77001'&&pdf.data===hojePT&&pdf.cliente_nome==='Cliente Nova Ficticia'&&pdf.cliente_morada==='Rua Nova 5, Aveiro, 3810-001'&&!pdf.cliente_empresa&&
    pdf.cliente_nif==='234567890'&&pdf.cliente_contacto==='913 000 111'&&pdf.cliente_email==='nova@exemplo.pt'&&pdf.rgpd_sim===true&&pdf.rgpd_nao===false,
  'PDF: tipo de venda e origem (uma caixa cada; a usada sai como «Usado»)':pdf.tv_novo===true&&pdf.tv_demo===false&&pdf.tv_usado===false&&tvUsada.tv_usado===true&&tvUsada.tv_novo===false&&pdf.or_bsc===true&&['or_stand','or_recomendacao','or_lead','or_angariacao','or_apv','or_eventos','or_cliente_atual'].every(k=>pdf[k]===false),
  'PDF: informações de negócio e financiamento':pdf.n_proposta==='P-2026-118'&&pdf.modelo==='R 1300 GS Trophy'&&pdf.valor_fatura==='24 500,00'&&pdf.sinal==='1 000,00'&&pdf.encomenda==='9100007'&&pdf.subvencao_taxa==='1,5%'&&
    pdf.fat_particular===true&&pdf.fat_empresa===false&&pdf.fin_f_bmw===true&&pdf.fin_gap===true&&pdf.fin_pp===false&&pdf.fin_f_ext===false&&pdf.seguro_mat_anterior==='AA-00-BB',
  'PDF: retoma (do negócio) e observações escritas na folha':pdf.retoma_modelo==='F 800 GS'&&pdf.retoma_matricula==='11-ZZ-22'&&pdf.retoma_ano==='2017'&&pdf.retoma_kms==='48 000'&&pdf.retoma_valor==='6 000,00'&&pdf.retoma_valor_comercio==='5 500,00'&&pdf.observacoes==='Entrega com malas.',
  'fica guardado no negócio tal como saiu (PDF na pasta do negócio e registo)':docs1.length===1&&/^21\/folha_negocio-\d{8}-\d{6}-\w+\.pdf$/.test(docs1[0])&&reg1[0]&&reg1[0].tipo==='folha_negocio'&&reg1[0].nome==='Folha de Negócio Cliente Nova Ficticia.pdf'&&reg1[0].dados.campos.n_proposta==='P-2026-118',
  'a Observação do Chefe não vai para o PDF; o texto escrito na folha substitui o do negócio':!Object.values(pdf).some(v=>/NOTA DO CHEFE|Oferta fictícia/.test(String(v))),
  'gerar sem escrever: saem as do negócio (cada linha na sua) e não fica cópia presa na folha':o1.linhas===3&&!o1.botao&&p1.v==='Oferta fictícia de malas - 100,00 €\nOferta fictícia de garantia'&&p1.tam===9&&!g1.tem&&!/NOTA DO CHEFE/.test(p1.todas),
  'o negócio muda: a folha acompanha':o2.txt==='Texto novo do negócio'&&p2.v==='Texto novo do negócio',
  'escrever outra coisa fica só na folha (mesmo que o negócio mude), com «Usar as do negócio»':o3.botao&&/Texto só desta folha, diferente do negócio/.test(o3.nota)&&g3.tem&&g3.v==='Só na folha'&&o3b.txt==='Só na folha'&&p3.v==='Só na folha',
  '«Usar as do negócio» volta atrás e a folha volta a acompanhar':o4.txt==='Terceiro texto do negócio'&&!o4.botao&&!g4.tem,
  'apagar tudo: a folha sai sem observações (não voltam sozinhas)':o5.txt===''&&o5.botao&&g5.tem&&g5.v===''&&p5.v==='',
  'escrever o mesmo que o negócio (com espaços a mais) não conta como texto próprio':!g6.tem,
  'uma cópia colada antes, igual ao negócio, deixa de ficar presa (o resto da folha fica)':o7.txt==='Terceiro texto do negócio'&&!o7.botao&&!g7.tem&&g7.prop==='P-9',
  'texto comprido: a letra encolhe até caber e a caixa do ecrã cresce':o8.linhas===12&&p8.v.split('\n').length===14&&p8.tam<9&&p8.tam>=6,
  'texto que não cabe nem na letra mais pequena: não gera um PDF cortado, explica':semCaber.toasts.some(t=>/não cabem na folha/.test(t))&&!semCaber.gerando&&nDocsDepois===nDocs,
  'ao descarregar fica guardado tal como saiu (data incluída)':!!guardado.fn_data&&guardado.fn_origem==='BSC',
  'demo de empresa: Demo, Empresa e diz o que falta':D.v.fn_tipo_venda==='Demo'&&D.v.fn_empresa==='Empresa Demo Lda'&&D.v.fn_faturacao==='Empresa'&&/Falta no negócio: NIF, Morada, Contacto, E-mail, Bizagi, PVP/.test(D.faltas)&&!/Retoma/.test(D.neg),
  'chefe tem o botão; outro vendedor não':/Folha de Negócio/.test(chefe.botao)&&!outro.botao,
  'telemóvel sem scroll de lado':larg,
  'negócio: sinal e retoma aparecem no formulário e gravam como números':vistos.every(Boolean)&&negGravado.sinal===2000&&negGravado.sinal_forma==='Cheque'&&negGravado.retoma_ano===2019&&negGravado.retoma_kms===12000&&negGravado.retoma_valor===9500.5&&negGravado.retoma_valor_comercio===9000,
  '«Gerar PDF» abre logo o PDF num separador':urlPop==='aberto',
  'sem erros JS':!erros.length};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 if(!process.env.MANTER_PDF)try{fs.unlinkSync(path.join(__dirname,'folha_negocio_teste.pdf'));}catch(e){}
 console.log(f?`FALHOU (${f})`:'Folha de Negócio correta');await b.close();srv.close();process.exit(f?1:0);})();
