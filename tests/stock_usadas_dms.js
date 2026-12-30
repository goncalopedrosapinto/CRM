// Usadas › Stock › «Importar do DMS»: o chefe carrega o Excel «VU - Stock VU» (formato .xls do DMS) e a Bimby preenche as motas:
// VIN, matrícula, modelo, cor, potência, data de receção, data da matrícula, valor de compra e tipo de compra.
// Os dias em stock contam-se a partir da data de receção (não se guardam). Mota que já existe não se duplica nem se reescreve.
// O ficheiro é inventado aqui (mesmas colunas do mapa real, matrículas, VIN e nomes fictícios). Nunca pôr aqui o mapa real: tem nomes de clientes.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');const XLSX=require('xlsx');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PORTA=8797;
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const XLSX_JS=fs.readFileSync(path.join(__dirname,'node_modules/xlsx/dist/xlsx.full.min.js'));
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const AGORA=new Date('2026-12-10T16:00:00Z');

// ---- o mapa do DMS: mesmas 67 colunas do ficheiro real (a codificação secundária repete Gama/Modelo/Cor/Potência) ----
const CAB=['Empresa','Centro','','Seção','','','VIN','','Matrícula','','','Comissão','','Processo','Tipo Registo','Estado','Marca','Gama','Modelo','Ano Modelo','Cor','Combustível','Potência Real','Categoria',
  'Gama','Modelo','Ano Modelo','Cor','Combustível','Potência Real','Categoria','Observações','Outras Observações','Dias Em Stock','Dt. Receção','Dt. Matricula','Local Matrícula','Dt. Reserva','Dt. Retirada','Colaborador Reserva',
  'Localização','Observações Localização','Terceiro Reserva','Kms. Compra','Preço Venda','Comercializável','Preço Venda Mínimo','Valor Compra','Amortização VN','Tipo de Compra','Gastos Adicionais','Valor Desvalorizado',
  'Uso-destino','Pedidos Serviço','Carroçaria','Cedentes','Kms. Atuais','Cód. Terceiro Reserva','Programa Marca','Dt. Último Inventário','Danos Último Inventário','Dt. Próxima ITV','Dt. Validade Seguro','Observações Veículo',
  'Tipo de Tração','Caixa de Velocidades','Terceiro Condutor'];
const I=n=>CAB.indexOf(n);const IVIN=I('VIN'),IMAT=I('Matrícula'),IREG=I('Tipo Registo'),IMARCA=I('Marca'),IMOD=I('Modelo'),ICOR=I('Cor'),IPOT=I('Potência Real'),IDIAS=I('Dias Em Stock'),IREC=I('Dt. Receção'),IDMAT=I('Dt. Matricula'),
  IVC=I('Valor Compra'),ITC=I('Tipo de Compra'),ICARR=I('Carroçaria'),ICED=I('Cedentes'),IKA=I('Kms. Atuais');
const dt=s=>s?(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))-Date.UTC(1899,11,30))/86400000:'';   // número de série do Excel (inteiro), como no mapa real
const R=o=>{const r=CAB.map(()=>'');r[0]='Caetano Baviera Portugal, SA';r[1]='Aveiro';r[3]='VU Baviera Aveiro BMW Motos';r[15]='Disponível';r[IMARCA]=o.marca||'BMW Motorrad';r[ICARR]=o.carr===undefined?'MOTOCICLETA':o.carr;
  r[IVIN]=o.vin||'';r[IMAT]=o.mat||'';r[IREG]=o.reg||'Geral';r[IMOD]=o.mod===undefined?'':o.mod;r[ICOR]=o.cor||'';r[IPOT]=o.pot==null?'':String(o.pot);r[IDIAS]=o.dias==null?'':o.dias;r[IREC]=dt(o.rec);r[IDMAT]=dt(o.dmat);
  r[IVC]=o.vc==null?'':o.vc;r[ITC]=o.tc||'';r[ICED]=o.ced||'Cedente Ficticio Lda';r[IKA]=o.km==null?'':o.km;return r;};
const LINHAS=[
  R({vin:'WB1TESTE00000001A',mat:'AA11BB',reg:'Geral',mod:'R 1300 GS Adventure',cor:'Racingred uni',pot:143,dias:20,rec:'2026-11-20',dmat:'2026-05-18',vc:10000,tc:'Compra BMW PT',km:1500}),   // nova, com IVA, verão (fuso)
  R({vin:'WB1TESTE00000002B',mat:'CC22DD',reg:'REBU',mod:'R 18  Classic',cor:'VERMELHO "MARS" METALIZADO',pot:90,dias:100,rec:'2026-09-01',dmat:'2023-05-17',vc:18500,tc:'Retoma VU Simples'}),         // nova, REBU, espaços a mais
  R({vin:'WB1TESTE00000003C',mat:'EE33FF',reg:'Geral',mod:'F 900 GS',cor:'Branco',pot:103,dias:70,rec:'2026-10-01',dmat:'2024-08-31',vc:11669.0732,tc:'RAC Interna VDs'}),                                // já existe (traços), completa
  R({vin:'WB1TESTE00000004D',mat:'GG44HH',reg:'REBU',mod:'F 900 R',cor:'Preto',pot:103,dias:200,rec:'2026-05-25',dmat:'2024-08-27',vc:9000,tc:'Retoma VN Simples'}),                                   // já existe e já completa
  R({vin:'WBYTESTE00000005E',mat:'II55JJ',reg:'Geral',marca:'BMWi',carr:'SUV',mod:'iX xDrive40',cor:'Cinza',pot:322,dias:73,rec:'2026-09-30',dmat:'2023-06-26',vc:36585.3659,tc:'Retoma VN Simples'}),       // não é mota
  R({vin:'WB1TESTE00000006F',mat:'KK66LL',reg:'REBU',mod:'S 1000 R',cor:'Vermelho racing',pot:162,dias:8,rec:'2026-12-02',dmat:'2022-02-17',vc:10750,tc:'Retoma VN Simples'}),                       // já existe mas Vendida
  R({vin:'WB1TESTE00000001A',mat:'AA-11-BB',reg:'Geral',mod:'R 1300 GS Adventure',cor:'Racingred uni',pot:143,dias:20,rec:'2026-11-20',dmat:'2026-05-18',vc:10000,tc:'Compra BMW PT'}),               // repetida (mesma mota)
  R({vin:'WB1TESTE00000007G',mat:'MM77NN',reg:'Geral',mod:'G 310 R',cor:'<img src=x onerror="window.__xss=1">',pot:34,dias:13,rec:'',dmat:'',vc:'',tc:'Compra BMW PT'}),                       // nova, sem datas nem valor, com XSS na cor
  R({vin:'WB1TESTE00000008H',mat:'OO88PP',reg:'REBU',mod:'R 1300 RT',cor:'Azul',pot:143,dias:60,rec:'2026-10-11',dmat:'2025-01-10',vc:15000,tc:'Retoma VU Simples'}),                              // existe como demo
  R({vin:'WB1TESTE00000009J',mat:'QQ99RR',reg:'REBU',mod:'',cor:'Cinza',pot:34,dias:5,rec:'2026-12-05',dmat:'2025-06-01',vc:3000,tc:'Retoma VU Simples'}),                                           // sem modelo
];
const folha=[[],['Caetano Baviera Portugal, SA / Aveiro','','','','','','','','','10/12/2026'],['Português (Portugal)','','','','VU - Stock VU','','','','','','16:06'],
  [...CAB.map((_,i)=>i===17?'Codificação principal do veículo':(i===24?'Codificação Secundária do veículo':''))],CAB,...LINHAS,[],[LINHAS.length]];
const livro=(fmt)=>{const wb=XLSX.utils.book_new();const ws=XLSX.utils.aoa_to_sheet(folha);
  for(let r=5;r<5+LINHAS.length;r++)for(const c of [IREC,IDMAT]){const a=XLSX.utils.encode_cell({r,c});if(ws[a]&&ws[a].t==='n')ws[a].z='dd/mm/yyyy';}
  XLSX.utils.book_append_sheet(wb,ws,'Sheet');return XLSX.write(wb,{type:'buffer',bookType:fmt});};
const XLS=livro('biff8'),XLSX_BUF=livro('xlsx');
const ERRADO=(()=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Contrato','Marca'],['1','BMW Motorrad']]),'Sheet');return XLSX.write(wb,{type:'buffer',bookType:'biff8'});})();

// ---- o stock da Bimby antes da importação ----
const T0='2026-07-21T09:00:00Z';
const mota=o=>Object.assign({categoria:'usada',estado:'Disponível',consignada:false,maxterauto:false,tem_seguro:false,seguro_anulado:false,data_rececao:null,created_at:T0,updated_at:T0,valor_entrada:null,valor_anunciado:null,valor_min:null,valor_campanha:null,
  kms:null,ano:null,matricula:null,vin:null,cor:null,potencia:null,data_matricula:null,tipo_compra:null},o);
const STOCK0=[
  mota({id:1,modelo:'F 900 GS',matricula:'EE-33-FF',kms:8900,valor_entrada:14150,data_rececao:'2026-09-24'}),                                                    // existe, com traços; km e entrada escritos à mão (não se tocam); receção diferente do DMS
  mota({id:2,modelo:'F 900 R',matricula:'GG44HH',kms:4960,ano:24,data_rececao:'2026-05-25',valor_entrada:9000,vin:'WB1TESTE00000004D',cor:'Preto',potencia:103,data_matricula:'2024-08-27',tipo_compra:'Retoma VN Simples'}), // já completa
  mota({id:3,modelo:'S 1000 R',matricula:'KK66LL',estado:'Vendida',data_rececao:'2026-02-01'}),                                                                  // vendida
  mota({id:4,modelo:'R 1300 RT',matricula:'OO88PP',categoria:'demo'}),                                                                                           // demo
  mota({id:5,modelo:'M 1000 R',matricula:'ZZ11YY',data_rececao:'2026-08-01'}),                                                                                     // por vender e fora do mapa
  mota({id:6,modelo:'R Nine T Pure',matricula:'ZZ22YY',consignada:true}),                                                                                          // consignada: não conta como ausente
];
const COLUNAS_NOVAS=['vin','cor','potencia','data_matricula','tipo_compra'];

(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[];const R_={};
 const novoEstado=(semSQL)=>({stock:JSON.parse(JSON.stringify(STOCK0)).map(m=>{if(semSQL)COLUNAS_NOVAS.forEach(k=>delete m[k]);return m;}),escritas:[],prox:100,semSQL:!!semSQL});
 const rota=est=>async r=>{const u=decodeURIComponent(r.request().url());if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(x)});
  if(u.includes('cdnjs.cloudflare.com/ajax/libs/xlsx'))return r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:XLSX_JS});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt('c1'),refresh_token:'rt2'});
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='profiles')return json([{id:'c1',nome:'Chefe Teste',role:'admin',linha:'motorrad'}]);
  if(t==='stock_usadas'){const m=r.request().method();
    if(m==='GET')return json(est.stock);
    const corpo=JSON.parse(r.request().postData()||'null');
    const usaNovas=o=>COLUNAS_NOVAS.some(k=>k in (o||{}));
    if(est.semSQL&&(Array.isArray(corpo)?corpo.some(usaNovas):usaNovas(corpo)))return json({code:'PGRST204',message:"Could not find the 'vin' column of 'stock_usadas' in the schema cache"},400);
    if(m==='POST'){const L=Array.isArray(corpo)?corpo:[corpo];est.escritas.push({m,corpo:L});const novos=L.map(o=>mota(Object.assign({id:++est.prox,created_at:'2026-12-10T16:01:00Z'},o)));est.stock=novos.concat(est.stock);return json(novos,201);}
    if(m==='PATCH'){const id=+(u.match(/id=eq\.(\d+)/)||[])[1];est.escritas.push({m,id,corpo});const s=est.stock.find(x=>x.id===id);if(s)Object.assign(s,corpo);return json(s?[s]:[]);}
    return json([]);}
  return json([]);};
 const abrir=async(est,tz)=>{const ctx=await b.newContext({viewport:{width:1500,height:1000},timezoneId:tz||'Europe/Lisbon',locale:'pt-PT'});
  await ctx.clock.install({time:AGORA});
  await ctx.addInitScript(t=>{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));},jwt('c1'));
  await ctx.route('**/*',rota(est));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(e.message));
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(1500);
  await p.evaluate(()=>{const x=document.createElement('button');x.dataset.action='gpp-sec';x.dataset.s='stock';document.getElementById('app').appendChild(x);x.click();x.remove();});await p.waitForTimeout(900);return {ctx,p};};
 const carregar=async(p,buf,nome)=>{await p.setInputFiles('#dms-file',{name:nome||'vu.xls',mimeType:'application/vnd.ms-excel',buffer:buf});
  await p.waitForFunction(()=>S.dmsPrev||S.dmsErr,null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(250);};
 const lerPrev=p=>p.evaluate(()=>{const P=S.dmsPrev;if(!P)return null;
  return {linhas:P.linhas.map(l=>({fila:l.fila,mat:l.matricula,modelo:l.modelo,modelo_dms:l.modelo_dms,acao:l.acao,marcada:l.marcada,pode:l.pode,patch:l.patch,avisos:l.avisos,dif:l.dif,vin:l.vin,cor:l.cor,pot:l.potencia,rec:l.data_rececao,dmat:l.data_matricula,ano:l.ano,entrada:l.valor_entrada,vc:l.valor_compra_dms,iva:l.iva,tc:l.tipo_compra,dias_dms:l.dias_dms})),
    temSQL:P.temSQL,faltam:P.faltam,ausentes:P.ausentes.map(m=>m.matricula),texto:(document.querySelector('.dms-prev')||{}).innerText||'',botao:((document.querySelector('[data-action="dms-confirmar"]')||{}).textContent||'').trim(),
    botaoOff:!!(document.querySelector('[data-action="dms-confirmar"]')||{}).disabled};});
 const porMat=(P,m)=>P.linhas.find(l=>l.mat===m);

 // ================== 1) mapa .xls do DMS, fuso de Lisboa ==================
 const est=novoEstado();const C=await abrir(est);const p=C.p;
 R_.botao=await p.evaluate(()=>({tem:!!document.querySelector('#dms-file'),rotulo:((document.querySelector('label[title*="VU - Stock VU"]')||{}).textContent||'').trim()}));
 await carregar(p,XLS);
 const P=await lerPrev(p);R_.erroCarregar=await p.evaluate(()=>S.dmsErr);
 R_.resumo=P&&P.linhas.map(l=>l.mat+':'+l.acao+(l.marcada?'+':'-'));
 const A=P&&porMat(P,'AA11BB'),B=P&&porMat(P,'CC22DD'),Cc=P&&porMat(P,'EE33FF'),D=P&&porMat(P,'GG44HH'),E=P&&porMat(P,'II55JJ'),F=P&&porMat(P,'KK66LL'),G=P&&P.linhas.find(l=>l.mat==='AA-11-BB'),Hh=P&&porMat(P,'MM77NN'),Ii=P&&porMat(P,'OO88PP'),J=P&&porMat(P,'QQ99RR');
 R_.A=A;R_.B=B;R_.Cc=Cc;R_.Hh=Hh;R_.ausentes=P&&P.ausentes;R_.botaoTxt=P&&P.botao;
 await p.screenshot({path:path.join(__dirname,'stock_usadas_dms.png'),fullPage:false});

 // ================== 2) desmarcar uma linha e confirmar ==================
 await p.click('[data-dms-sel="'+(Hh?Hh.fila:0)+'"]');await p.waitForTimeout(200);
 R_.botaoDepoisDesmarcar=(await lerPrev(p)).botao;
 await p.click('[data-dms-sel="'+(Hh?Hh.fila:0)+'"]');await p.waitForTimeout(200);   // volta a marcar
 await p.click('[data-action="dms-confirmar"]');await p.waitForFunction(()=>S.dmsMsg||S.dmsErr,null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(500);
 R_.msg=await p.evaluate(()=>({msg:S.dmsMsg,err:S.dmsErr,prev:!!S.dmsPrev}));
 R_.posts=est.escritas.filter(w=>w.m==='POST');R_.patches=est.escritas.filter(w=>w.m==='PATCH');
 // tabela: as colunas novas e o XSS
 // os campos de cada mota estão na ficha que abre por baixo da linha (um toque na mota)
 await p.evaluate(()=>{window.__abrir=async m=>{const tr=[...document.querySelectorAll('.stock-tbl tr.st-row')].find(tr=>(tr.querySelector('.st-mat')||{}).textContent===m);if(!tr)return null;
   if(!tr.classList.contains('on')){tr.querySelector('.st-nome').click();await new Promise(r=>setTimeout(r,120));}return document.querySelector('.stock-tbl .st-det');};});
 R_.tabela=await p.evaluate(async()=>{const vals=async(m,L)=>{const d=await window.__abrir(m);const o={};for(const [k,f] of L){const i=d&&d.querySelector('[data-stock-f="'+f+'"]');o[k]=i?i.value:null;}return o;};
   const A=await vals('AA11BB',[['vin','vin'],['cor','cor'],['pot','potencia'],['mat','data_matricula'],['tc','tipo_compra'],['ano','ano'],['rec','data_rececao'],['ent','valor_entrada']]);
   const rot=[...document.querySelectorAll('.stock-tbl .st-det .st-f>span:first-child')].map(t=>t.textContent.trim());
   const dias=[...document.querySelectorAll('.stock-tbl tr.st-row.on .st-dias')].map(t=>t.textContent)[0];
   const X=await vals('MM77NN',[['cor','cor']]);
   const C=await vals('EE-33-FF',[['vin','vin'],['km','kms'],['ent','valor_entrada'],['ano','ano'],['rec','data_rececao'],['tc','tipo_compra']]);
   return {cab:[...document.querySelectorAll('.stock-tbl thead th')].map(t=>t.textContent.trim()).filter(Boolean),rot,...A,corXss:X.cor,x:!!document.querySelector('img[src="x"]'),xssFlag:window.__xss===1,dias,completada:C};});

 // ================== 3) importar o mesmo ficheiro outra vez: nada se duplica ==================
 await carregar(p,XLS);const P2=await lerPrev(p);R_.segunda=P2&&P2.linhas.map(l=>l.mat+':'+l.acao+(l.marcada?'+':'-'));R_.segundaBotao=P2&&P2.botao;
 await p.evaluate(()=>{S.dmsPrev=null;render();});
 R_.totalDepois=est.stock.length;

 // ================== 4) editar os campos novos na tabela ==================
 const mudar=async(mat,f,val)=>{await p.evaluate(async([m,f,val])=>{const d=await window.__abrir(m);const i=d.querySelector('[data-stock-f="'+f+'"]');i.value=val;i.dispatchEvent(new Event('change',{bubbles:true}));},[mat,f,val]);await p.waitForTimeout(400);};
 const n0=est.escritas.length;
 await mudar('AA11BB','cor','  Preto fosco ');await mudar('AA11BB','vin','wb1 teste 00000001a');await mudar('AA11BB','potencia','150');await mudar('AA11BB','data_matricula','2026-05-20');await mudar('AA11BB','tipo_compra','');
 R_.edicoes=est.escritas.slice(n0).map(w=>w.corpo&&Object.fromEntries(Object.entries(w.corpo).filter(([k])=>k!=='updated_at')));
 // exportações
 R_.csv=await p.evaluate(()=>({csv:stockExportCols(true).map(c=>c.l),pdf:stockExportCols().map(c=>c.l)}));
 await C.ctx.close();

 // ================== 5) o mesmo ficheiro em .xlsx e noutro fuso (datas iguais) ==================
 const datas={};
 for(const [rot,tz,buf,nome] of [['lisboa-xls','Europe/Lisbon',XLS,'vu.xls'],['nova-iorque-xls','America/New_York',XLS,'vu.xls'],['lisboa-xlsx','Europe/Lisbon',XLSX_BUF,'vu.xlsx'],['toquio-xlsx','Asia/Tokyo',XLSX_BUF,'vu.xlsx']]){
   const e=novoEstado();const X=await abrir(e,tz);await carregar(X.p,buf,nome);const Q=await lerPrev(X.p);
   datas[rot]=Q?Q.linhas.filter(l=>['AA11BB','CC22DD','EE33FF','GG44HH'].includes(l.mat)).map(l=>[l.mat,l.rec,l.dmat,l.ano].join('|')).join(' ; '):'sem pré-visualização';await X.ctx.close();}
 R_.datas=datas;

 // ================== 6) ficheiro que não é o mapa ==================
 {const e=novoEstado();const X=await abrir(e);await carregar(X.p,ERRADO,'contratos.xls');R_.errado=await X.p.evaluate(()=>({err:S.dmsErr,prev:!!S.dmsPrev}));await X.ctx.close();}

 // ================== 7) sem o SQL novo: avisa e só grava o que a Bimby já tinha ==================
 {const e=novoEstado(true);const X=await abrir(e);await carregar(X.p,XLS);const Q=await lerPrev(X.p);
  R_.semSQL={temSQL:Q&&Q.temSQL,aviso:/2026-12-10_stock_usadas_dms\.sql/.test(Q?Q.texto:''),acoes:Q&&Q.linhas.map(l=>l.mat+':'+l.acao).join(',')};
  await X.p.click('[data-action="dms-confirmar"]');await X.p.waitForFunction(()=>S.dmsMsg||S.dmsErr,null,{timeout:8000}).catch(()=>{});await X.p.waitForTimeout(400);
  R_.semSQL.msg=await X.p.evaluate(()=>({msg:S.dmsMsg,err:S.dmsErr}));R_.semSQL.posts=e.escritas.filter(w=>w.m==='POST').map(w=>w.corpo.map(o=>Object.keys(o).filter(k=>COLUNAS_NOVAS.includes(k)).length));
  R_.semSQL.patches=e.escritas.filter(w=>w.m==='PATCH').map(w=>Object.keys(w.corpo).filter(k=>k!=='updated_at'));await X.ctx.close();}

 // ================== 8) o servidor recusa as colunas novas (o SQL foi apagado a meio): não grava nada e diz porquê ==================
 {const e=novoEstado();const X=await abrir(e);await carregar(X.p,XLS);e.semSQL=true;   // a pré-visualização já tem as colunas; o servidor deixa de as ter
  await X.p.click('[data-action="dms-confirmar"]');await X.p.waitForFunction(()=>S.dmsMsg||S.dmsErr,null,{timeout:8000}).catch(()=>{});await X.p.waitForTimeout(400);
  R_.recusa=await X.p.evaluate(()=>({msg:S.dmsMsg,err:S.dmsErr,prev:!!S.dmsPrev}));R_.recusaEscritas=e.escritas.length;await X.ctx.close();}
 R_.erros=erros;console.log(JSON.stringify(R_,null,1));

 const post=(R_.posts[0]&&R_.posts[0].corpo)||[];const pA=post.find(o=>o.matricula==='AA11BB'),pB=post.find(o=>o.matricula==='CC22DD'),pH=post.find(o=>o.matricula==='MM77NN');
 const patch=R_.patches[0];
 const ok={
  'botão «Importar do DMS» na página das usadas':R_.botao.tem&&/Importar do DMS/.test(R_.botao.rotulo),
  'lê o mapa .xls sem erro e mostra a pré-visualização':!!P&&!R_.erroCarregar&&P.linhas.length===10,
  'mota nova com IVA: «Valor Compra» 10 000 € (Geral) passa a 12 300 € e guarda o tipo de compra':!!A&&A.acao==='nova'&&A.marcada&&A.entrada===12300&&A.iva===true&&A.vc===10000&&A.tc==='Compra BMW PT',
  'mota nova em REBU: valor de compra fica igual (sem IVA) e o modelo perde os espaços a mais':!!B&&B.acao==='nova'&&B.entrada===18500&&B.iva===false&&B.modelo==='R 18 Classic',
  '«GS Adventure» escreve-se «GSA», como no stock':!!A&&A.modelo==='R 1300 GSA'&&A.modelo_dms==='R 1300 GS Adventure',
  'datas certas (receção e matrícula, mesmo no verão) e ano vem da data da matrícula':!!A&&A.rec==='2026-11-20'&&A.dmat==='2026-05-18'&&A.ano===2026&&!!B&&B.dmat==='2023-05-17'&&B.ano===2023,
  'VIN, cor e potência (que vem como texto) lidos':!!A&&A.vin==='WB1TESTE00000001A'&&A.cor==='Racingred uni'&&A.pot===143,
  'mota que já existe (matrícula com traços) completa só o que está vazio':!!Cc&&Cc.acao==='completar'&&Cc.marcada&&JSON.stringify(Object.keys(Cc.patch).sort())===JSON.stringify(['ano','cor','data_matricula','potencia','tipo_compra','vin'])&&!('valor_entrada' in Cc.patch)&&!('data_rececao' in Cc.patch),
  'mostra, sem alterar, o que o DMS diz de diferente (receção e entrada)':!!Cc&&Cc.dif.some(x=>/receção no DMS: 01\/10\/2026/.test(x))&&Cc.dif.some(x=>/entrada no DMS: 14 352,96/.test(x.replace(/ | /g,' '))),
  'mota que já existe e está completa: nada a completar':!!D&&D.acao==='igual'&&!D.marcada&&Object.keys(D.patch).length===0,
  'não é mota (BMWi · SUV): vem desmarcada com aviso':!!E&&E.acao==='nova'&&!E.marcada&&E.pode&&E.avisos.some(x=>/não parece uma mota \(BMWi · SUV\)/.test(x)),
  'mota Vendida na Bimby: não se mexe':!!F&&F.acao==='vendida'&&!F.marcada&&!F.pode,
  'linha repetida no ficheiro só conta a primeira':!!G&&G.acao==='repetida'&&!G.marcada,
  'mota nova sem datas nem valor: avisa e deixa o ano por preencher':!!Hh&&Hh.acao==='nova'&&Hh.marcada&&Hh.ano===null&&Hh.entrada===null&&Hh.avisos.length===3,
  'está nas demos: não se mexe':!!Ii&&Ii.acao==='demo'&&!Ii.marcada&&!Ii.pode,
  'sem modelo: não se pode importar':!!J&&J.acao==='nova'&&!J.pode&&!J.marcada&&J.avisos.some(x=>/sem modelo/.test(x)),
  'por vender na Bimby e fora do mapa: lista só a normal (a consignada não conta)':JSON.stringify(R_.ausentes)==='["ZZ11YY"]'&&/ZZ11YY/.test(P.texto)&&!/ZZ22YY/.test(P.texto),
  'os dias em stock não se guardam: a pré-visualização mostra os dias desde a receção e nenhum pedido leva «dias»':/20 dias/.test(P.texto)&&R_.posts.every(w=>w.corpo.every(o=>!Object.keys(o).some(k=>/dias/i.test(k))))&&R_.patches.every(w=>!Object.keys(w.corpo).some(k=>/dias/i.test(k))),
  'botão diz o que vai acontecer e desmarcar uma linha atualiza-o':/Importar: 3 novas e 1 a completar/.test(R_.botaoTxt)&&/Importar: 2 novas e 1 a completar/.test(R_.botaoDepoisDesmarcar),
  'grava as novas num único pedido, todas com os mesmos campos':R_.posts.length===1&&post.length===3&&post.every(o=>JSON.stringify(Object.keys(o).sort())===JSON.stringify(Object.keys(post[0]).sort())),
  'mota nova gravada com tudo: categoria, estado, entrada, datas, ano, VIN, cor, potência, tipo de compra':!!pA&&pA.categoria==='usada'&&pA.estado==='Disponível'&&pA.modelo==='R 1300 GSA'&&pA.matricula==='AA11BB'&&pA.valor_entrada===12300&&pA.data_rececao==='2026-11-20'&&pA.data_matricula==='2026-05-18'&&pA.ano===2026&&pA.vin==='WB1TESTE00000001A'&&pA.cor==='Racingred uni'&&pA.potencia===143&&pA.tipo_compra==='Compra BMW PT'&&pA.maxterauto===false&&pA.consignada===false,
  'o que não vem no mapa vai vazio (null), nunca «undefined» nem zero':!!pH&&pH.data_rececao===null&&pH.data_matricula===null&&pH.ano===null&&pH.valor_entrada===null,
  'a mota que já existia leva só o que estava vazio (km e entrada escritos à mão não mudam)':R_.patches.length===1&&!!patch&&patch.id===1&&JSON.stringify(Object.keys(patch.corpo).filter(k=>k!=='updated_at').sort())===JSON.stringify(['ano','cor','data_matricula','potencia','tipo_compra','vin']),
  'a vendida, a demo e a já completa não levam nenhuma escrita':!est.escritas.some(w=>(w.m==='PATCH'&&[2,3,4].includes(w.id))),
  'mensagem final diz o que foi feito':/Importado: 3 motas novas e 1 mota completada\./.test(R_.msg.msg||'')&&!R_.msg.err&&!R_.msg.prev,
  'a lista é curta (modelo, matrícula, dias, preço, estado, aviso) e a ficha da mota mostra os campos (Matriculada, Cor, Potência, VIN, Tipo de compra)':JSON.stringify(R_.tabela.cab)===JSON.stringify(['Modelo','Matrícula','Dias','Preço','Estado','Aviso'])&&['Matriculada','Cor','Potência (cv)','VIN','Tipo de compra'].every(c=>R_.tabela.rot.includes(c)),
  'a ficha mostra a mota importada com VIN, cor, potência, matrícula, ano, receção e entrada':R_.tabela.vin==='WB1TESTE00000001A'&&R_.tabela.cor==='Racingred uni'&&R_.tabela.pot==='143'&&R_.tabela.mat==='2026-05-18'&&R_.tabela.tc==='Compra BMW PT'&&R_.tabela.ano==='2026'&&R_.tabela.rec==='2026-11-20'&&R_.tabela.ent==='12300',
  'dias em stock contados desde a receção (20 dias)':String(R_.tabela.dias).trim()==='20',
  'a mota completada mostra os campos novos e mantém km e entrada':R_.tabela.completada.vin==='WB1TESTE00000003C'&&R_.tabela.completada.km==='8900'&&R_.tabela.completada.ent==='14150'&&R_.tabela.completada.ano==='2024'&&R_.tabela.completada.rec==='2026-09-24',
  'XSS: código escrito na cor aparece como texto, nunca corre':R_.tabela.corXss==='<img src=x onerror="window.__xss=1">'&&!R_.tabela.x&&!R_.tabela.xssFlag,
  'importar o mesmo ficheiro outra vez não duplica nada: tudo o que entrou fica «já completo» e o botão diz que não há nada para importar':JSON.stringify(R_.segunda)===JSON.stringify(['AA11BB:igual-','CC22DD:igual-','EE33FF:igual-','GG44HH:igual-','II55JJ:nova-','KK66LL:vendida-','AA-11-BB:repetida-','MM77NN:igual-','OO88PP:demo-','QQ99RR:nova-'])&&R_.totalDepois===STOCK0.length+3&&R_.segundaBotao==='Nada para importar',
  'editar os campos novos na ficha grava com a forma certa (texto sem espaços a mais, VIN maiúsculo e sem espaços, número, data, vazio = null)':JSON.stringify(R_.edicoes)===JSON.stringify([{cor:'Preto fosco'},{vin:'WB1TESTE00000001A'},{potencia:150},{data_matricula:'2026-05-20'},{tipo_compra:null}]),
  'o CSV leva as colunas novas e o PDF fica como estava':JSON.stringify(R_.csv.csv.slice(-5))===JSON.stringify(['Matriculada','Cor','Potência (cv)','VIN','Tipo de compra'])&&R_.csv.pdf.length===15&&!R_.csv.pdf.includes('VIN'),
  'mesmas datas em .xls e .xlsx e em qualquer fuso horário':new Set(Object.values(datas)).size===1&&/AA11BB\|2026-11-20\|2026-05-18\|2026/.test(datas['lisboa-xls'])&&/EE33FF\|2026-10-01\|2024-08-31\|2024/.test(datas['toquio-xlsx']),
  'ficheiro que não é o mapa: erro claro e nada gravado':/Não encontrei o cabeçalho/.test(R_.errado.err||'')&&!R_.errado.prev,
  'sem o SQL novo: avisa, não manda as colunas novas e grava só o que a Bimby já tinha':R_.semSQL.temSQL===false&&R_.semSQL.aviso&&R_.semSQL.posts.length===1&&R_.semSQL.posts[0].every(n=>n===0)&&/Importado/.test(R_.semSQL.msg.msg||'')&&R_.semSQL.patches.every(ks=>ks.every(k=>!COLUNAS_NOVAS.includes(k))),
  'se o servidor recusar as colunas novas: não grava nada e diz o que falta':!!R_.recusa.err&&/SQL de atualização/.test(R_.recusa.err)&&/Não gravei nada/.test(R_.recusa.err)&&R_.recusa.prev===true&&R_.recusaEscritas===0,
  'sem erros JS':!erros.length};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 await b.close();srv.close();console.log(f?'FALHOU: '+f:'Importação do stock de usadas correta');process.exitCode=f?1:0;
})().catch(e=>{console.error(e);process.exit(1);});
