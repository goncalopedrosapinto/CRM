// Ficha de Avaliação Usados (BMW Motorrad Premium Selection): botão no negócio SÓ quando há retoma (vendedor do negócio ou chefe),
// painel com o que vem do negócio e os campos só da ficha (guardados sozinhos, só o que se escreve), e o PDF novo preenchido com a
// mota retomada («Ficha de Avaliação MATRÍCULA.pdf»), guardado no negócio tal como saiu. O PDF descarregado é lido de volta.
// Confere também o nome novo («BMW Motorrad Premium Selection», já sem «BMW Premium Selection») nos modelos de PDF. Dados fictícios.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PDFLib=require(path.join(RAIZ,'vendor','pdf-lib.min.js'));
const {ligarAvisos}=require('./_avisos');
const PORTA=8799;
const TIPOS={'.pdf':'application/pdf','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':TIPOS[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vendedor Um',role:'vendedor',linha:'motorrad'},v2:{id:'v2',nome:'Vendedor Dois',role:'vendedor',linha:'motorrad'}};
const p2=n=>String(n).padStart(2,'0');
const nb=s=>String(s==null?'':s).replace(/[\s\u00a0\u202f]+/g,' ');   // os milhares levam espaço duro
const hoje=new Date();const hojeISO=hoje.getFullYear()+'-'+p2(hoje.getMonth()+1)+'-'+p2(hoje.getDate());const hojePT=p2(hoje.getDate())+'/'+p2(hoje.getMonth()+1)+'/'+hoje.getFullYear();
(async()=>{const b=await chromium.launch(Object.assign({env:Object.assign({},process.env,{LANG:'C.UTF-8',LC_ALL:'C.UTF-8'})},process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}));
 const agora=new Date().toISOString();
 const recs=[
  // 31: mota nova com retoma completa (com valor do comércio e nota interna, que não podem ir para o PDF)
  {id:31,vendedor_id:'v1',status:'Quente',type:'MN',id_cliente:'João Conceição Fictício',nif:'234567890',contacto:'913 000 111',email:'av@exemplo.pt',model:'R 1300 GS',pvp:'24500',
   morada:'Rua Nova 5, Aveiro',local:'3810-001',retoma:'Sim',retoma_modelo:'F 800 GS',retoma_mat:'11-zz-22',retoma_ano:2017,retoma_kms:48000,retoma_cor:'Preta',retoma_data_matricula:'2017-05-12',
   retoma_valor:6000,retoma_valor_comercio:5500,obs:'NOTA INTERNA que não pode ir para a ficha',obs_gestor:'NOTA DO CHEFE que não pode ir para a ficha',updated_at:agora},
  // 32: usada com retoma de outra marca, só com o ano e um valor com cêntimos
  {id:32,vendedor_id:'v1',status:'Carteira',type:'MU',id_cliente:'Cliente Usada',model:'R 1250 GS',mat:'aa-11-bb',retoma:'Sim',retoma_modelo:'Yamaha MT-07',retoma_mat:'cc-33-dd',retoma_ano:2020,retoma_kms:35000,retoma_valor:5200.5,updated_at:agora},
  // 33: demo sem retoma («Não»); 34: usada sem o campo da retoma; 35: retoma de outro vendedor
  {id:33,vendedor_id:'v1',status:'Quente',type:'MD',id_cliente:'Cliente Demo',model:'R 18',retoma:'Não',updated_at:agora},
  {id:34,vendedor_id:'v1',status:'Quente',type:'MU',id_cliente:'Cliente Sem Retoma',model:'R 1250 RT',updated_at:agora},
  {id:35,vendedor_id:'v2',status:'Quente',type:'MN',id_cliente:'Cliente do Colega',model:'S 1000 R',retoma:'Sim',retoma_modelo:'Z 900',retoma_mat:'ee-55-ff',retoma_valor:4000,updated_at:agora}];
 const est={acordos:{},escritas:[],semSql:false,docs:[],up:[],reg:[]};
 const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='acordos_venda'){const id=+(u.match(/negocio_id=eq\.(\d+)/)||[])[1];
    if(m==='GET')return json(est.acordos[id]?[{dados:est.acordos[id],updated_at:agora}]:[]);
    const body=JSON.parse(r.request().postData());est.escritas.push([m,body.negocio_id||id,JSON.parse(JSON.stringify(body.dados))]);
    if(m==='PATCH'){if(!est.acordos[id])return json([]);est.acordos[id]=body.dados;return json([{negocio_id:id,dados:body.dados}]);}
    if(m==='POST'){est.acordos[body.negocio_id]=body.dados;return json([body],201);}}
  if(u.includes('/storage/v1/object/negocio-documentos/')){est.docs.push(u.split('negocio-documentos/')[1]);const bf=r.request().postDataBuffer();est.up.push(bf?bf.slice(0,5).toString():'');return json({Key:'x'});}
  if(t==='documentos_emitidos'){
    if(m==='POST'){if(est.semTipo)return json({code:'23514',message:'new row for relation "documentos_emitidos" violates check constraint "documentos_emitidos_tipo_check"'},400);
      const bd=JSON.parse(r.request().postData());est.reg.push(bd);return json([Object.assign({id:1,criado_em:agora,criado_por:quem},bd)],201);}
    return json(est.reg.map((x,i)=>Object.assign({id:i+1,criado_em:agora,criado_por:'v1'},x)));}
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control')return json(recs);
  return json([]);};
 const erros=[];const avisos=[];
 // «Gerar PDF» abre logo um separador com o PDF (blob); o teste lê o PDF que a página criou
 const gerar=async(pg,sel,destino)=>{const [pop]=await Promise.all([pg.context().waitForEvent('page',{timeout:15000}),pg.click(sel)]);
   for(let i=0;i<150;i++){if(await pg.evaluate(()=>!!window.__ultimoPdf))break;await pg.waitForTimeout(100);}
   const b64=await pg.evaluate(async()=>{const a=new Uint8Array(await window.__ultimoPdf.arrayBuffer());window.__ultimoPdf=null;let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);});
   fs.writeFileSync(destino,Buffer.from(b64,'base64'));await pg.waitForTimeout(300);const modo=await pg.evaluate(()=>S.pdfModo);await pg.evaluate(()=>{S.pdfModo=null;});await pop.close().catch(()=>{});return modo;};
 const abrir=async(quem,vp)=>{const ctx=await b.newContext({viewport:vp||{width:1280,height:1000},acceptDownloads:true});
  await ctx.addInitScript(t=>localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3})),jwt(quem));
  await ctx.addInitScript(()=>{const o=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{if(b&&b.type==='application/pdf')window.__ultimoPdf=b;return o(b);};});
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));await ligarAvisos(p,avisos);
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1500);return {ctx,p};};
 const negocio=async(p,id)=>{await p.evaluate(id=>{S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;setState({screen:'detail',selected:S.records.find(r=>r.id===id)});},id);await p.waitForTimeout(250);};
 const painel=p=>p.evaluate(()=>{const t=e=>e?e.textContent.replace(/[\s  ]+/g,' ').trim():'';const box=document.getElementById('fa-box');
   const v={};document.querySelectorAll('#fa-box [data-ac]').forEach(e=>{v[e.dataset.ac]=e.type==='checkbox'?e.checked:e.value;});
   return {botao:t(document.querySelector('[data-action="fichaav-abrir"]')),acordo:!!document.querySelector('[data-action="acordo-abrir"]'),folha:!!document.querySelector('[data-action="folha-abrir"]'),
     aberto:!!box,neg:t(box&&box.querySelector('.ac-neg')),faltas:t(box&&box.querySelector('.ac-faltas')),nome:t(box&&box.querySelector('.ac-nome')),estado:t(document.getElementById('fa-est')),v};});
 const lerPDF=async f=>{const doc=await PDFLib.PDFDocument.load(fs.readFileSync(f));const form=doc.getForm();const o={};
   form.getFields().forEach(x=>{const n=x.getName();o[n]=x instanceof PDFLib.PDFCheckBox?x.isChecked():String(x.getText()||'').replace(/[\s  ]+/g,' ');});return o;};
 // ---------- vendedor do negócio ----------
 const V1=await abrir('v1');const p=V1.p;
 await p.evaluate(()=>{S.entregas={'31':{negocio_id:31,data_entrega:'2027-01-15'}};});
 const botoes={};for(const id of [31,32,33,34,35]){await negocio(p,id);botoes[id]=await painel(p);}
 await negocio(p,31);const A=await painel(p);
 await p.click('[data-action="fichaav-abrir"]');await p.waitForTimeout(700);const B=await painel(p);
 const escrever=async(k,v)=>{await p.fill('#ac-'+k,v);};
 await escrever('fa_versao','Adventure');await escrever('fa_tipo','Trail');await escrever('fa_cilindrada','798');await escrever('fa_potencia','95');await escrever('fa_crm','12345');
 await escrever('fa_avaliador','Chefe GPP');await escrever('fa_outros','Malas laterais');await escrever('fa_opcionais','Punhos aquecidos');await escrever('fa_observacoes','Liquidação de 8 904,13 € até 17/12.');
 await escrever('fa_avaliacao','6.500');await p.selectOption('#ac-fa_reserva','Sim');await p.selectOption('#ac-fa_livro','Não');
 await p.waitForTimeout(1200);const C=await painel(p);const escritas1=est.escritas.slice();
 await p.evaluate(()=>document.getElementById('fa-box').scrollIntoView({block:'end'}));await p.screenshot({path:path.join(__dirname,'ficha_avaliacao.png')});
 const destino=path.join(__dirname,'ficha_avaliacao_teste.pdf');const modo=await gerar(p,'[data-action="fichaav-pdf"]',destino);await p.waitForTimeout(500);
 const nomeReg=((est.reg||[])[0]||{}).nome;const pdf=await lerPDF(destino);
 // a retoma de outra marca (só com o ano e cêntimos): marca e modelo, ano no lugar da data
 await negocio(p,32);await p.click('[data-action="fichaav-abrir"]');await p.waitForTimeout(600);const D=await painel(p);
 const destino2=path.join(__dirname,'ficha_avaliacao_teste2.pdf');await gerar(p,'[data-action="fichaav-pdf"]',destino2);const pdf2=await lerPDF(destino2);
 // se a retoma passa a «Não», o botão e o painel desaparecem
 await negocio(p,31);await p.click('[data-action="fichaav-abrir"]');await p.waitForTimeout(400);
 await p.evaluate(()=>{const r=S.records.find(x=>x.id===31);r.retoma='Não';setState({selected:Object.assign({},r)});});await p.waitForTimeout(300);const semRetoma=await painel(p);
 await p.evaluate(()=>{const r=S.records.find(x=>x.id===31);r.retoma='Sim';setState({selected:Object.assign({},r)});});
 // sem o SQL novo: o PDF sai e o aviso diz que SQL falta
 est.semTipo=true;await negocio(p,31);await p.click('[data-action="fichaav-abrir"]');await p.waitForTimeout(500);
 const avisosAntes=avisos.length;await gerar(p,'[data-action="fichaav-pdf"]',path.join(__dirname,'ficha_avaliacao_teste3.pdf'));await p.waitForTimeout(1200);const avisoSemSql=avisos.slice(avisosAntes).join(' | ');est.semTipo=false;
 // modelos de PDF: o nome novo (e nenhum «BMW Premium Selection»), lido com o PDF.js da página
 const textos=await p.evaluate(async()=>{const L=await pdfjsCarregar();const o={};for(const f of ['docs/ficha-avaliacao.pdf','docs/acordo-venda-usados.pdf','docs/folha-negocio.pdf']){
   const d=await L.getDocument({data:new Uint8Array(await (await fetch(f)).arrayBuffer())}).promise;let t='';for(let i=1;i<=d.numPages;i++){const pg=await d.getPage(i);t+=(await pg.getTextContent()).items.map(x=>x.str).join(' ')+' ';}o[f]={t:t.replace(/\s+/g,' '),paginas:d.numPages};}return o;});
 const exporta=await p.evaluate(()=>{const f=EXPORT_FOLHAS();const s=f.find(x=>x.nome==='Fichas de avaliação');const d=f.find(x=>x.nome==='Documentos emitidos');
   return {ha:!!s,rota:s&&s.path,filtro:s&&[s.onde({dados:{fa_data:'2026-12-17'}}),s.onde({dados:{data_acordo:'x'}}),s.onde({dados:{}})],
     valores:s&&s.cols.filter(c=>c.c==='dados').slice(0,5).map(c=>c.f({fa_data:'D',fa_avaliador:'A',fa_avaliacao:'V',fa_preco:'P',fa_previsao:'Q'})),rotulo:d&&d.cols.find(c=>c.c==='tipo').f('ficha_avaliacao')};});
 await V1.ctx.close();
 // ---------- chefe: vê a ficha em qualquer negócio com retoma, e o avaliador por omissão é ele ----------
 const C1=await abrir('c1');await negocio(C1.p,35);const chefe35=await painel(C1.p);await negocio(C1.p,33);const chefe33=await painel(C1.p);
 await negocio(C1.p,31);await C1.p.click('[data-action="fichaav-abrir"]');await C1.p.waitForTimeout(600);const chefeAberto=await painel(C1.p);
 await negocio(C1.p,35);await C1.p.click('[data-action="fichaav-abrir"]');await C1.p.waitForTimeout(600);const chefeFaltas=await painel(C1.p);await C1.ctx.close();
 // ---------- outro vendedor não vê a retoma do colega ----------
 const V2=await abrir('v2');await negocio(V2.p,31);const outro=await painel(V2.p);await V2.ctx.close();
 // ---------- telemóvel ----------
 const V1b=await abrir('v1',{width:390,height:844});await negocio(V1b.p,31);await V1b.p.click('[data-action="fichaav-abrir"]');await V1b.p.waitForTimeout(600);
 const larg=await V1b.p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);await V1b.p.screenshot({path:path.join(__dirname,'ficha_avaliacao_telemovel.png')});await V1b.ctx.close();
 const R={modo,botoes:Object.fromEntries(Object.entries(botoes).map(([k,v])=>[k,v.botao])),A,B,C,escritas1,nomeReg,reg:est.reg.map(x=>({negocio_id:x.negocio_id,tipo:x.tipo,caminho:x.caminho,nome:x.nome})),docs:est.docs,pdf,D,pdf2,semRetoma,avisoSemSql,exporta,
   chefe35:chefe35.botao,chefe33:chefe33.botao,chefeAberto,chefeFaltas:chefeFaltas.faltas,outro:outro.botao,larg,erros,
   modelos:Object.fromEntries(Object.entries(textos).map(([k,v])=>[k,{paginas:v.paginas,trecho:(v.t.match(/.{0,40}Premium Selection.{0,30}/)||[''])[0]}]))};
 console.log(JSON.stringify(R,null,1));
 const ultima=escritas1[escritas1.length-1]||[];const tipoPDF=textos['docs/ficha-avaliacao.pdf'].t,acordoPDF=textos['docs/acordo-venda-usados.pdf'].t;
 const ok={
  'só há botão com retoma «Sim» (mota nova, usada); sem retoma, com «Não» ou do colega não há':/Ficha de Avaliação/.test(botoes[31].botao)&&/Ficha de Avaliação/.test(botoes[32].botao)&&!botoes[33].botao&&!botoes[34].botao&&!botoes[35].botao,
  'a usada com retoma continua com o acordo e a folha; a nova só com a folha':botoes[32].acordo&&botoes[32].folha&&!botoes[31].acordo&&botoes[31].folha,
  'o painel começa fechado e abre com o que vem do negócio (cliente, retoma, km, cor, valor) sem faltas':!A.aberto&&B.aberto&&/João Conceição Fictício/.test(B.neg)&&/Rua Nova 5, Aveiro, 3810-001/.test(B.neg)&&/F 800 GS/.test(B.neg)&&/11-ZZ-22/.test(B.neg)&&
    /12\/05\/2017/.test(B.neg)&&/48 000 km/.test(B.neg)&&/Preta/.test(B.neg)&&/6 000,00 €/.test(B.neg)&&!B.faltas,
  'o valor do comércio e as notas internas nunca aparecem no painel':!/5 500/.test(B.neg)&&!/NOTA/.test(B.neg)&&!/5 500/.test(JSON.stringify(B.v)),
  'por omissão: data de hoje, o chefe como avaliador, marca BMW, gasolina, nacional, avaliação e preço = valor dado ao cliente, previsão da entrega':B.v.fa_data===hojeISO&&B.v.fa_marca==='BMW'&&B.v.fa_combustivel==='Gasolina'&&B.v.fa_origem==='Nacional'&&
    nb(B.v.fa_avaliacao)==='6 000,00'&&nb(B.v.fa_preco)==='6 000,00'&&B.v.fa_previsao==='15/01/2027'&&B.v.fa_avaliador==='Chefe GPP'&&B.v.fa_reserva===''&&B.v.fa_livro==='',
  'grava sozinho só o que se escreve (no negócio certo, sem o que é por omissão)':ultima[1]===31&&ultima[2].fa_versao==='Adventure'&&ultima[2].fa_avaliacao==='6.500'&&ultima[2].fa_reserva==='Sim'&&ultima[2].fa_livro==='Não'&&/guardado/.test(C.estado)&&
    !('fa_data' in ultima[2])&&!('fa_preco' in ultima[2])&&!('fa_marca' in ultima[2]),
  'nome do ficheiro: Ficha de Avaliação + matrícula da retoma':nomeReg==='Ficha de Avaliação 11-ZZ-22.pdf'&&/Ficha de Avaliação 11-ZZ-22\.pdf/.test(B.nome),
  'PDF: proprietário (nome, morada com código postal, telemóvel, Nº CRM)':pdf.nome==='João Conceição Fictício'&&pdf.morada==='Rua Nova 5, Aveiro, 3810-001'&&pdf.telemovel==='913 000 111'&&pdf.n_crm==='12345',
  'PDF: a mota retomada (matrícula, marca, modelo, versão, tipo, cc, cv, km, combustível, data, cor, origem)':pdf.matricula==='11-ZZ-22'&&pdf.marca==='BMW'&&pdf.modelo==='F 800 GS'&&pdf.versao==='Adventure'&&pdf.tipo_veiculo==='Trail'&&pdf.cilindrada==='798'&&
    pdf.potencia_cv==='95'&&pdf.kms==='48 000'&&pdf.combustivel==='Gasolina'&&pdf.data_matricula==='12/05/2017'&&pdf.cor==='Preta'&&pdf.origem==='Nacional',
  'PDF: reserva de propriedade «Sim» e livro de revisões «Não» (uma caixa cada)':pdf.reserva_sim===true&&pdf.reserva_nao===false&&pdf.livro_sim===false&&pdf.livro_nao===true,
  'PDF: equipamento, observações e as caixas de papel ficam em branco':pdf.eq_outros==='Malas laterais'&&pdf.eq_opcionais==='Punhos aquecidos'&&pdf.observacoes==='Liquidação de 8 904,13 € até 17/12.'&&
    Object.entries(pdf).filter(([k])=>/^(eq_|eg_|ck_)/.test(k)&&!/^eq_(outros|opcionais)$/.test(k)).every(([,v])=>v===false)&&!pdf.an_pintura&&!pdf.an_motor,
  'PDF: avaliação (6.500 = 6 500,00) e preço de compra (o valor dado ao cliente), sem o valor do comércio':pdf.valor_avaliacao==='6 500,00'&&pdf.preco_compra==='6 000,00'&&!Object.values(pdf).some(v=>/5 500/.test(String(v))),
  'PDF: avaliador, vendedor, local e data, previsão de entrega':pdf.avaliador==='Chefe GPP'&&pdf.vendedor==='Vendedor Um'&&pdf.local_data==='Aveiro, '+hojePT&&pdf.previsao_entrega==='15/01/2027',
  'as notas internas do negócio não vão para o PDF':!Object.values(pdf).some(v=>/NOTA/.test(String(v))),
  'fica guardado no negócio tal como saiu (PDF na pasta do negócio e registo do tipo certo)':est.docs.length===3&&/^31\/ficha_avaliacao-\d{8}-\d{6}-\w+\.pdf$/.test(est.docs[0])&&est.reg[0]&&est.reg[0].tipo==='ficha_avaliacao'&&est.reg[0].negocio_id===31&&
    est.reg[0].dados&&nb(est.reg[0].dados.campos.valor_avaliacao)==='6 500,00'&&est.reg[0].dados.caixas.reserva_sim===true&&est.up.length===3&&est.up.every(x=>x==='%PDF-'),
  'retoma de outra marca: marca Yamaha, modelo sem a marca, ano no lugar da data, valor com cêntimos, sem previsão':D.v.fa_marca==='Yamaha'&&pdf2.marca==='Yamaha'&&pdf2.modelo==='MT-07'&&pdf2.matricula==='CC-33-DD'&&pdf2.data_matricula==='2020'&&
    pdf2.valor_avaliacao==='5 200,50'&&pdf2.preco_compra==='5 200,50'&&pdf2.kms==='35 000'&&!pdf2.previsao_entrega&&!D.faltas,
  'o painel diz o que falta no negócio (km da retoma) e nada quando o negócio está completo':/Falta no negócio: Km da retoma/.test(chefeFaltas.faltas)&&!/Cliente|Modelo|Matrícula|Valor/.test(chefeFaltas.faltas.replace(/^Falta no negócio:/,''))&&!D.faltas&&!B.faltas,
  'se a retoma passa a «Não», o botão e o painel desaparecem':!semRetoma.botao&&!semRetoma.aberto,
  'sem o SQL novo o PDF sai e o aviso diz que SQL falta':/2026-12-17_ficha_avaliacao/.test(avisoSemSql),
  'modelo de PDF: «BMW Motorrad Premium Selection» sozinho no cabeçalho, as condições e os 30 dias':/BMW Motorrad Premium Selection/.test(tipoPDF)&&!/Usados de Seleção/.test(tipoPDF)&&/Avaliação válida por 30 dias/.test(tipoPDF)&&
    /Variação, pelo tempo, do valor de mercado/.test(tipoPDF)&&/Não conformidade verificada à data de entrega/.test(tipoPDF)&&textos['docs/ficha-avaliacao.pdf'].paginas===1&&!/BMW Premium Selection/.test(tipoPDF),
  'check-list da ficha só com manuais, livro de revisões, duplicado da chave e IUC (sem «Inspeção válida» nem «IVA dedutível», no texto e nos campos)':
    /Manuais/.test(tipoPDF)&&/Livro de Revisões/.test(tipoPDF)&&/Duplicado da chave/.test(tipoPDF)&&/IUC válido/.test(tipoPDF)&&!/Inspeção válida/.test(tipoPDF)&&!/IVA dedutível/.test(tipoPDF)&&
    Object.keys(pdf).filter(k=>/^ck_/.test(k)).sort().join()==='ck_duplicado_da_chave_nao,ck_duplicado_da_chave_sim,ck_iuc_valido_nao,ck_iuc_valido_sim,ck_livro_de_revisoes_nao,ck_livro_de_revisoes_sim,ck_manuais_nao,ck_manuais_sim',
  'o acordo de venda também passou a «BMW Motorrad Premium Selection»':/Viaturas Usadas\s+·\s+BMW Motorrad Premium Selection/.test(acordoPDF)&&!/BMW Premium Selection/.test(acordoPDF)&&!/Premium Selection/.test(textos['docs/folha-negocio.pdf'].t),
  'exportação para Excel: folha «Fichas de avaliação» só com o que tem dados da ficha e rótulo do documento':exporta.ha&&/baviera_control.retoma=eq.Sim/.test(exporta.rota)&&exporta.filtro.join()==='true,false,false'&&exporta.valores.join('|')==='D|A|V|P|Q'&&exporta.rotulo==='Ficha de Avaliação',
  'chefe: vê a ficha em qualquer negócio com retoma («Sim»), não nos outros, e é o avaliador por omissão':/Ficha de Avaliação/.test(chefe35.botao)&&!chefe33.botao&&chefeAberto.aberto&&chefeAberto.v.fa_avaliador==='Chefe GPP',
  'outro vendedor não vê a ficha da retoma do colega':!outro.botao,
  'telemóvel sem scroll de lado':larg,
  '«Gerar PDF» abre logo o PDF num separador':modo==='aberto',
  'sem erros JS':!erros.length};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 if(!process.env.MANTER_PDF)for(const x of ['ficha_avaliacao_teste.pdf','ficha_avaliacao_teste2.pdf','ficha_avaliacao_teste3.pdf'])try{fs.unlinkSync(path.join(__dirname,x));}catch(e){}
 console.log(f?`FALHOU (${f})`:'Ficha de Avaliação correta');await b.close();srv.close();process.exit(f?1:0);})();
