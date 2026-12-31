// Documentos do negócio (18/12/2026; lista do Bizagi a 21/12/2026). Pedido do chefe: no editar negócio, um tópico «Documentos» onde se juntam o cartão de cidadão,
// a carta de condução, o comprovativo de morada e de profissão, a declaração PEP assinada, o sinal (comprovativo e fatura), o contrato (por assinar e assinado) e, só com
// retoma, o DUA, a ficha de avaliação validada e o IUC; só com financiamento interno ou externo, a cotação, a checklist, o IBAN, o IRS e os recibos. Cada documento tem
// o nome do Bizagi (a plataforma de tesouraria que os pede um a um); frente e verso viram UM só PDF pequeno (só esse fica guardado), descarrega-se cada documento e
// «tudo» numa pasta com o nome do cliente e os ficheiros com os nomes do Bizagi, e os documentos apagam-se 6 meses depois de o vendedor descarregar a pasta. Dados fictícios.
// Verifica: lista certa por negócio (retoma, financiamento, sinal), fotografias reduzidas e juntas num PDF (frente e verso na mesma folha), juntar páginas e substituir,
// PDF pequeno fica igual e PDF grande é reduzido (o contrato e a fatura nunca), só o PDF final no Storage, erros claros e sem lixo, descarregar um e a pasta toda
// (zip válido, nomes do Bizagi com acentos lidos também por um leitor externo, data do ficheiro), 6 meses só a partir do vendedor do negócio, aviso de prazo, limpeza
// pelo chefe, sem SQL, sem scroll de lado no telemóvel, contraste no escuro e teclado.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');const os=require('os');const {execFileSync}=require('child_process');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PDFLib=require(path.join(RAIZ,'vendor/pdf-lib.min.js'));
const PORTA=8801;
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':(f.endsWith('.js')?'text/javascript':(f.endsWith('.json')?'application/json':'application/octet-stream'))});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},v1:{id:'v1',nome:'Vendedor Um',role:'vendedor',linha:'motorrad'},v2:{id:'v2',nome:'Vendedor Dois',role:'vendedor',linha:'motorrad'}};
const h=new Date();const iso=d=>d.toISOString().slice(0,10);const dias=n=>{const x=new Date(h);x.setDate(x.getDate()+n);return iso(x);};
const ym=`${h.getFullYear()}/${String(h.getMonth()+1).padStart(2,'0')}`;
const COLS={sinal:null,sinal_forma:null,retoma_ano:null,retoma_kms:null,retoma_cor:null,retoma_data_matricula:null,retoma_valor:null,retoma_valor_comercio:null,data_nascimento:null,decl_circ:null};
const R=(id,st,extra)=>Object.assign({id,vendedor_id:'v1',status:st,type:'MN',id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',neg:dias(-20),mes1:ym,pvp:21000,enc:'90000'+id,chas:'CH'+id,biz:'B'+id,obs:'',obs_gestor:'',updated_at:new Date().toISOString(),status_updated_at:dias(-1)+'T10:00:00Z',alert_date:dias(5),retoma:'Não'},COLS,extra||{});
const NOME1='Joaquim Manuel Teste Silva';
const base=()=>[
  R(1,'Quente',{id_cliente:NOME1,contacto:'912 345 678',nif:'123456789',profile:'Particular',origin:'Lead',fin:'PP'}),
  R(2,'Carteira',{id_cliente:'Maria Retoma Teste',retoma:'Sim',retoma_modelo:'Honda NC750X',retoma_mat:'11-AA-22',retoma_valor:6000,col_198:dias(-5)}),
  R(3,'Retail',{id_cliente:'Rui Usada Teste',type:'MU',stock_id:31,mat:'AA-11-BB',col_298:dias(-2)}),
  R(4,'Perdido',{id_cliente:'Paula Perdida Teste',motivo_perda:'Preço',recontactar_em:dias(150),alert_date:null}),
  R(5,'Quente',{id_cliente:'Cliente do Vendedor Dois',vendedor_id:'v2'}),
  R(6,'Frio',{id_cliente:'Cliente Com Um Nome Extremamente Comprido Para Partir Qualquer Cabeçalho Teste Silva',model:'R 1250 GS Adventure Triple Black Edition Muito Longo'})];
const est={};
const zerar=()=>{Object.assign(est,{recs:base(),docs:[],emit:[],obj:new Map(),emitObj:new Map(),rpc:[],escritas:[],postsObj:0,delsObj:0,falhas:{},nextId:1,reqDocs:0});};zerar();
const maisMeses=(d,n)=>{const x=new Date(d);x.setMonth(x.getMonth()+n);return x;};
const MIN=(a,c)=>a<c?a:c;
const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  const corpo=()=>{try{return JSON.parse(r.request().postData()||'{}');}catch(e){return {};}};
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  // Storage
  const sm=u.match(/storage\/v1\/object\/(authenticated\/)?(negocio-carregados|negocio-documentos)\/(.+)$/);
  if(sm){const [,aut,bucket,cam]=sm;const mapa=bucket==='negocio-carregados'?est.obj:est.emitObj;
    if(m==='GET'){if(!mapa.has(cam))return json({statusCode:'404',error:'not_found',message:'Object not found'},404);return r.fulfill({status:200,contentType:'application/pdf',body:mapa.get(cam)});}
    if(m==='POST'){if(est.demora)await new Promise(ok=>setTimeout(ok,est.demora));if(est.falhas.storage)return json({statusCode:'500',error:'Internal',message:'falha de teste no Storage'},500);if(mapa.has(cam))return json({statusCode:'409',error:'Duplicate',message:'The resource already exists'},409);
      mapa.set(cam,r.request().postDataBuffer());est.postsObj++;return json({Key:bucket+'/'+cam});}
    if(m==='DELETE'){est.delsObj++;mapa.delete(cam);return json({message:'Successfully deleted'});}}
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control'){if(m==='GET')return json(quem==='c1'?est.recs:est.recs.filter(x=>x.vendedor_id===quem));
    const b=corpo();est.escritas.push([m,u,b]);return json([b]);}
  if(t==='documentos_emitidos'&&m==='GET'){const nid=(u.match(/negocio_id=eq\.(\d+)/)||[])[1],tp=(u.match(/tipo=eq\.([a-z_]+)/)||[])[1];return json(est.emit.filter(x=>String(x.negocio_id)===nid&&(!tp||x.tipo===tp)));}
  if(t==='documentos_carregados'){est.reqDocs++;
    if(est.falhas.tabela)return json({code:'PGRST205',message:"Could not find the table 'public.documentos_carregados' in the schema cache"},404);
    if(m==='GET'){const nid=(u.match(/negocio_id=eq\.(\d+)/)||[])[1];return json(est.docs.filter(x=>String(x.negocio_id)===nid).sort((a,c)=>c.criado_em.localeCompare(a.criado_em)||c.id-a.id));}
    if(m==='POST'){if(est.falhas.linha)return json({code:'42501',message:'new row violates row-level security policy for table "documentos_carregados"'},403);
      const b=corpo(),agora=new Date();const row={id:est.nextId++,negocio_id:b.negocio_id,tipo:b.tipo,caminho:b.caminho,nome:b.nome,tamanho:b.tamanho,paginas:b.paginas,criado_em:agora.toISOString(),criado_por:quem,exportado_em:null,expira_em:b.tipo==='contrato'?null:maisMeses(agora,12).toISOString()};
      est.docs.push(row);return json([row],201);}
    if(m==='DELETE'){const id=(u.match(/id=eq\.(\d+)/)||[])[1];est.docs=est.docs.filter(x=>String(x.id)!==id);return r.fulfill({status:204,body:''});}}
  if(u.includes('/rpc/documentos_marcar_exportado')){const b=corpo();est.rpc.push(['marcar',b,quem]);const n=est.recs.find(x=>x.id===b.p_negocio);if(!n||n.vendedor_id!==quem)return r.fulfill({status:200,contentType:'application/json',body:'null'});
    const agora=new Date();est.docs.filter(x=>x.negocio_id===b.p_negocio&&x.expira_em).forEach(x=>{x.exportado_em=agora.toISOString();x.expira_em=MIN(maisMeses(new Date(x.criado_em),12),maisMeses(agora,6)).toISOString();});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(agora.toISOString())});}
  if(u.includes('/rpc/documentos_para_apagar')){est.rpc.push(['para_apagar',{},quem]);if(quem!=='c1')return json({code:'42501',message:'permission denied'},403);
    const agora=Date.now();return json(est.docs.filter(x=>x.expira_em&&new Date(x.expira_em).getTime()<agora).map(x=>({id:x.id,caminho:x.caminho})).concat((est.orfaos||[]).map(c=>({id:null,caminho:c}))));}
  if(u.includes('/rpc/documentos_apagados')){const b=corpo();est.rpc.push(['apagados',b,quem]);est.docs=est.docs.filter(x=>!(b.p_ids||[]).includes(x.id));return json((b.p_ids||[]).length);}
  if(t==='stock_usadas'||t==='stock_usadas_publico')return json([{id:31,modelo:'F 900 R',matricula:'AA-11-BB',categoria:'usada',estado:'Disponível',data_rececao:dias(-30),valor_entrada:7000,valor_anunciado:8500,created_at:new Date().toISOString(),updated_at:new Date().toISOString()}]);
  return json([]);};
// ---------- ficheiros de teste (fictícios) ----------
const pdfTexto=async(n,titulo)=>{const d=await PDFLib.PDFDocument.create();const f=await d.embedFont(PDFLib.StandardFonts.Helvetica);for(let i=1;i<=n;i++){const pg=d.addPage([595,842]);pg.drawText(`${titulo||'Documento de teste'} (página ${i} de ${n})`,{x:60,y:760,size:16,font:f});}return Buffer.from(await d.save());};
const pdfDeFotos=async(fotos)=>{const d=await PDFLib.PDFDocument.create();for(const f of fotos){const im=await d.embedJpg(f);const pg=d.addPage([im.width*0.36,im.height*0.36]);pg.drawImage(im,{x:0,y:0,width:im.width*0.36,height:im.height*0.36});}return Buffer.from(await d.save());};
const PROTEGIDO=Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n4 0 obj<</Filter/Standard/V 1/R 2/O(aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa)/U(bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb)/P -4>>endobj\ntrailer<</Root 1 0 R/Size 5/Encrypt 4 0 R>>\nstartxref\n0\n%%EOF\n');
const paginasImagens=async buf=>{const d=await PDFLib.PDFDocument.load(buf,{updateMetadata:false});return d.getPages().map(pg=>{const res=pg.node.Resources();const xo=res&&res.lookupMaybe(PDFLib.PDFName.of('XObject'),PDFLib.PDFDict);return xo?xo.keys().length:0;});};
const tamPagina=async buf=>{const d=await PDFLib.PDFDocument.load(buf,{updateMetadata:false});const z=d.getPage(0).getSize();return {w:Math.round(z.width),h:Math.round(z.height)};};
// EXIF mínimo com a orientação 6 (rodar 90º), como as fotografias tiradas com o telemóvel em pé
const comExif=jpg=>{const seg=Buffer.concat([Buffer.from([0xFF,0xE1,0x00,0x22]),Buffer.from('Exif\0\0','latin1'),Buffer.from([0x49,0x49,0x2A,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x12,0x01,0x03,0x00,0x01,0x00,0x00,0x00,0x06,0x00,0x00,0x00,0x00,0x00,0x00,0x00])]);return Buffer.concat([jpg.slice(0,2),seg,jpg.slice(2)]);};
const palavras=async buf=>{const d=await PDFLib.PDFDocument.load(buf,{updateMetadata:false});return {n:d.getPageCount(),kw:String(d.getKeywords()||''),titulo:d.getTitle()||'',produtor:d.getProducer()||''};};
// PDF mal construído por dentro (índice das páginas sem «/Type /Pages», como alguns programas os escrevem): o pdf-lib carrega-o e rebenta ao contar; os leitores abrem-no
const estragarIndice=buf=>Buffer.from(buf.toString('latin1').replace('/Type /Pages','/Tipo /Pages'),'latin1');
const pdfSemIndice=async(n,titulo)=>{const d=await PDFLib.PDFDocument.load(await pdfTexto(n,titulo),{updateMetadata:false});return estragarIndice(Buffer.from(await d.save({useObjectStreams:false})));};
const pdfAMao=objs=>{let s='%PDF-1.7\n';const off=[];for(const [n,c] of objs){off[n]=s.length;s+=`${n} 0 obj\n${c}\nendobj\n`;}const x=s.length,max=Math.max(...objs.map(o=>o[0]));
  s+=`xref\n0 ${max+1}\n0000000000 65535 f \n`;for(let i=1;i<=max;i++)s+=String(off[i]||0).padStart(10,'0')+(off[i]===undefined?' 65535 f \n':' 00000 n \n');return Buffer.from(s+`trailer\n<</Size ${max+1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`,'latin1');};
const FOLHA=pai=>`<</Type/Page/Parent ${pai} 0 R/MediaBox[0 0 595 842]>>`;
// um nó do meio do índice sem «/Type»: o pdf-lib salta o ramo todo. SEM_NADA: conta zero páginas. PARCIAL: conta 1 das 3 que há
const SEM_NADA=pdfAMao([[1,'<</Type/Catalog/Pages 2 0 R>>'],[2,'<</Type/Pages/Kids[3 0 R]/Count 1>>'],[3,'<</Parent 2 0 R/Kids[4 0 R]/Count 1>>'],[4,FOLHA(3)]]);
const PARCIAL=pdfAMao([[1,'<</Type/Catalog/Pages 2 0 R>>'],[2,'<</Type/Pages/Kids[3 0 R 4 0 R]/Count 3>>'],[3,FOLHA(2)],[4,'<</Parent 2 0 R/Kids[5 0 R 6 0 R]/Count 2>>'],[5,FOLHA(4)],[6,FOLHA(4)]]);
const LIXO=Buffer.from('%PDF-1.7\nisto não é um PDF\n');
const contaPdfLib=async b=>{try{return (await PDFLib.PDFDocument.load(b,{updateMetadata:false})).getPageCount();}catch(e){return e.message;}};
// ---------- leitor de zip independente do que a página escreve ----------
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=t[(c^b[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;};})();
const lerZip=buf=>{let e=buf.length-22;while(e>=0&&buf.readUInt32LE(e)!==0x06054b50)e--;if(e<0)throw new Error('sem fim de diretório');
  const n=buf.readUInt16LE(e+10),off=buf.readUInt32LE(e+16);const L=[];let p=off;
  for(let i=0;i<n;i++){if(buf.readUInt32LE(p)!==0x02014b50)throw new Error('diretório central partido');
    const fl=buf.readUInt16LE(p+8),met=buf.readUInt16LE(p+10),tm=buf.readUInt16LE(p+12),dt=buf.readUInt16LE(p+14),crc=buf.readUInt32LE(p+16),cs=buf.readUInt32LE(p+20),nl=buf.readUInt16LE(p+28),el=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32),lo=buf.readUInt32LE(p+42);
    const nome=buf.slice(p+46,p+46+nl).toString((fl&0x800)?'utf8':'latin1');if(buf.readUInt32LE(lo)!==0x04034b50)throw new Error('cabeçalho local partido');
    const lnl=buf.readUInt16LE(lo+26),lel=buf.readUInt16LE(lo+28),dados=buf.slice(lo+30+lnl+lel,lo+30+lnl+lel+cs);
    L.push({nome,met,fl,tm,dt,crcOk:CRC(dados)===crc,dados,ltm:buf.readUInt16LE(lo+10),ldt:buf.readUInt16LE(lo+12)});p+=46+nl+el+cl;}
  return {n,L};};
const dosHoje=()=>{const d=new Date();return {dt:((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate()};};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[],dialogos=[];const T={};
 const abrir=async(quem,o)=>{o=o||{};const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1440,height:1000},colorScheme:o.tema==='escuro'?'dark':'light',acceptDownloads:true},o.movel?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{},o.reduzir?{reducedMotion:'reduce'}:{}));
  await ctx.addInitScript(([t,tm])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);}catch(e){}},[jwt(quem),o.tema||'claro']);
  await ctx.addInitScript(()=>{const o=URL.createObjectURL.bind(URL);URL.createObjectURL=bl=>{if(bl&&bl.type==='application/pdf')window.__ultimoPdf=bl;return o(bl);};});
  await ctx.addInitScript(()=>{const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__ultimoNome=this.download;return c.apply(this,arguments);};});   // o nome pedido ao descarregar: o Chromium de Linux (locale POSIX) troca por «download» um nome com acentos
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));p.on('dialog',d=>{dialogos.push(d.message());d.dismiss().catch(()=>{});});
  await p.goto(`http://localhost:${PORTA}/`);
  // espera que a plataforma acabe de arrancar (com a CPU ocupada demora mais do que 1,5 s e os últimos pedidos redesenhavam o ecrã a meio de um passo)
  await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&S.screen&&S.screen!=='loading',null,{timeout:30000}).catch(()=>{});await p.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});await p.waitForTimeout(1500);return {ctx,p};};
 const editar=async(p,id)=>{await p.evaluate(id=>{const r=S.records.find(x=>x.id===id);S.fmNeg=null;S.formCompleto=false;S.docn={};S.docnEst={};S.docnMsg='';setState({selected:r,form:recordToForm(r),screen:'edit',error:''});},id);
   await p.waitForFunction(id=>S.docn&&S.docn[String(id)]&&S.docn[String(id)].t,id,{timeout:15000});await p.waitForTimeout(250);};
 const livre=(p)=>p.waitForFunction(()=>!S._docnAtivo&&!S._docnZip&&!Object.values(S.docnEst||{}).some(e=>e&&(e.fase==='comprimir'||e.fase==='guardar')),null,{timeout:60000}).then(()=>p.waitForTimeout(300));
 // fotografia fictícia (cor com ruído, para o JPEG não a comprimir como uma cor lisa)
 const foto=(p,w,hh,rot,tipo)=>p.evaluate(async([w,hh,rot,tipo])=>{const c=document.createElement('canvas');c.width=w;c.height=hh;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,w,hh);gr.addColorStop(0,'#c9d3df');gr.addColorStop(1,'#7f97b3');g.fillStyle=gr;g.fillRect(0,0,w,hh);
   const id=g.getImageData(0,0,w,hh),d=id.data;let s=rot.length*7919;for(let i=0;i<d.length;i+=4){s=(s*1664525+1013904223)>>>0;const n=((s>>>24)&15)-8;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}g.putImageData(id,0,0);
   g.fillStyle='#0b1220';g.font=Math.round(hh/7)+'px sans-serif';g.fillText(rot,w/16,hh/2);g.strokeStyle='#0b1220';g.lineWidth=Math.max(3,w/250);g.strokeRect(w/40,hh/40,w-w/20,hh-hh/20);
   const bl=await new Promise(r=>c.toBlob(r,tipo||'image/jpeg',0.92));const a=new Uint8Array(await bl.arrayBuffer());let bin='';for(let i=0;i<a.length;i+=0x8000)bin+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(bin);},[w,hh,rot,tipo]).then(x=>Buffer.from(x,'base64'));
 const ficheiro=(nome,tipo,buffer)=>({name:nome,mimeType:tipo,buffer});
 // abre o seletor de ficheiros com uma tecla (Enter ou Espaço). O ecrã redesenha-se por completo e um botão perde o foco quando isso acontece:
 // se o seletor não abrir, guarda o estado do ecrã para diagnóstico e repete (até 3 vezes). `tentativas` fica no relatório.
 const teclaAbre=async(p,sel,tecla,diag)=>{for(let i=1;i<=3;i++){
   const r=await Promise.all([p.waitForEvent('filechooser',{timeout:i<3?4000:15000}).catch(()=>null),(async()=>{await p.focus(sel);await p.keyboard.press(tecla);})()]);
   if(r[0])return {fc:r[0],tentativas:i};
   diag.push({tecla,tentativa:i,estado:await p.evaluate(s=>{const a=document.activeElement,b=document.querySelector(s);return {foco:a?(a.tagName+'|'+(a.dataset&&a.dataset.action||'')+'|'+(a.dataset&&a.dataset.tipo||'')):null,botao:!!b,desligado:!!(b&&b.disabled),ativo:S._docnAtivo||null,ecra:S.screen};},sel)});}
  throw new Error('o seletor não abriu com '+tecla+' em 3 tentativas: '+JSON.stringify(diag));};
 const BTN=(tipo,modo)=>`#ne-t-docs [data-docn="${tipo}"] button[data-action="docn-escolher"][data-modo="${modo}"]`;
 const escolher=async(p,tipo,modo,fs_,antes)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:15000}),p.click(BTN(tipo,modo))]);if(antes)await antes();await fc.setFiles(fs_);};
 const enviar=async(p,tipo,modo,fs_)=>{await escolher(p,tipo,modo,fs_);await livre(p);};
 const objs=()=>[...est.obj.entries()];
 const linha=(p,tipo)=>p.evaluate(tipo=>{const e=document.querySelector('#ne-t-docs [data-docn="'+tipo+'"]');if(!e)return null;const q=s=>e.querySelector(s);return {tem:e.classList.contains('tem'),titulo:(q('.ne-doc-t b')||{}).textContent,sub:[...e.querySelectorAll('.ne-doc-t small:not(.ne-doc-zip)')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),zip:((q('.ne-doc-zip')||{}).textContent||'').trim(),erro:(q('.ne-doc-erro')||{}).textContent||'',erroRole:(q('.ne-doc-erro')||{getAttribute(){return null}}).getAttribute('role'),
     botoes:[...e.querySelectorAll('button')].map(x=>x.textContent.trim()).filter(Boolean),escolher:[...e.querySelectorAll('button[data-action="docn-escolher"]')].map(x=>x.dataset.modo+(x.disabled?'!':'')),aria:[...e.querySelectorAll('button')].map(x=>x.getAttribute('aria-label'))};},tipo);
 const resumo=p=>p.evaluate(()=>{const q=s=>document.querySelector('#ne-t-docs '+s);return {res:(q('.ne-docs-res b')||{}).textContent,falta:(q('.ne-docs-res small')||{}).textContent,
   linhas:[...document.querySelectorAll('#ne-t-docs [data-docn]')].map(e=>e.dataset.docn),emit:[...document.querySelectorAll('#ne-t-docs [data-docn-emit]')].map(e=>e.dataset.docnEmit),
   grupos:[...document.querySelectorAll('#ne-t-docs .ne-doc-g')].map(e=>e.textContent),tudoOff:q('[data-action="docn-tudo"]')?q('[data-action="docn-tudo"]').disabled:null,aviso:(q('.mg-aviso')||{}).textContent||'',
   nota:(q('.ne-docs-nota')||{}).textContent||'',msg:(q('.sr-only[role="status"]')||{}).textContent||'',reg:!!q('.ne-docs-reg')};});
 const toastTxt=p=>p.evaluate(()=>{const t=document.getElementById('bm-toast');return t?{txt:(t.querySelector('.bm-toast-m')||{}).textContent,role:t.getAttribute('role'),vis:/show/.test(t.className)}:null;});
 const capturaPdf=async(p,sel)=>{await p.evaluate(()=>{window.__ultimoPdf=null;});const [pop]=await Promise.all([p.context().waitForEvent('page',{timeout:15000}),p.click(sel)]);
   for(let i=0;i<150;i++){if(await p.evaluate(()=>!!window.__ultimoPdf))break;await p.waitForTimeout(100);}
   const x=await p.evaluate(async()=>{if(!window.__ultimoPdf)return null;const a=new Uint8Array(await window.__ultimoPdf.arrayBuffer());let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);});await p.waitForTimeout(200);const modo=await p.evaluate(()=>S.pdfModo);await pop.close().catch(()=>{});return {buf:x?Buffer.from(x,'base64'):null,modo};};
 // o botão vermelho das apagações só confirma se for mantido premido (~1 s): hover, rato premido, espera, largar
 const segurar=async(p,sel,ms)=>{await p.hover(sel);await p.mouse.down();await p.waitForTimeout(ms||1350);await p.mouse.up();};
 const descarregar=async(p,sel)=>{await p.evaluate(()=>{window.__ultimoNome='';});const [dl]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click(sel)]);const f=await dl.path();return {nome:dl.suggestedFilename(),pedido:await p.evaluate(()=>window.__ultimoNome),buf:fs.readFileSync(f)};};
 const letraMin=p=>p.evaluate(()=>{let min=99,onde='';const w=document.createTreeWalker(document.querySelector('#ne-t-docs'),NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(!n.textContent.trim())continue;const e=n.parentElement;if(!e||e.closest('svg'))continue;if(!e.getClientRects().length)continue;
   const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')continue;const px=parseFloat(cs.fontSize);if(px<min){min=px;onde=(e.className||e.tagName)+': '+n.textContent.trim().slice(0,30);}}return {min,onde};});
 const contraste=p=>p.evaluate(()=>{
   const parse=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
   const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
   const mix=(t,bt)=>({r:t.r*t.a+bt.r*(1-t.a),g:t.g*t.a+bt.g*(1-t.a),b:t.b*t.a+bt.b*(1-t.a),a:1});
   const bgDe=el=>{const L=[];let e=el;while(e&&e.nodeType===1){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0)L.push(c);if(c&&c.a>=1)break;e=e.parentElement;}let base={r:255,g:255,b:255,a:1};const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>=1)base=root;for(let i=L.length-1;i>=0;i--)base=mix(L[i],base);return base;};
   const ratio=(a,bb)=>{const x=lum(a),y=lum(bb);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
   const alvo=[...document.querySelectorAll('#ne-t-docs .ne-doc-t b,#ne-t-docs .ne-doc-t small,#ne-t-docs .ne-docs-res b,#ne-t-docs .ne-docs-res small,#ne-t-docs .ne-doc-g,#ne-t-docs .ne-docs-nota,#ne-t-docs .ne-docs-reg summary,#ne-t-docs .ne-docs-reg li,#ne-t-docs .mg-aviso,#ne-t-docs .btn')];
   return alvo.filter(e=>e.getClientRects().length).map(e=>{const cs=getComputedStyle(e);const bg=bgDe(e);let fg=parse(cs.color);if(fg.a<1)fg=mix(fg,bg);return {t:(e.className||e.tagName)+': '+(e.textContent||'').trim().slice(0,24),r:Math.round(ratio(fg,bg)*100)/100};});});
 // ============ chefe, computador, claro ============
 const C=await abrir('c1',{reduzir:true});const p=C.p;
 est.emit.push({id:1,negocio_id:1,tipo:'folha_negocio',caminho:'1/folha_negocio-20261218-100000-abcd.pdf',nome:'Folha de Negócio.pdf',criado_em:new Date().toISOString(),criado_por:'c1'});
 est.emitObj.set('1/folha_negocio-20261218-100000-abcd.pdf',await pdfTexto(1,'Folha de Negócio de teste'));
 est.emit.push({id:2,negocio_id:1,tipo:'declaracao_pep',caminho:'1/declaracao_pep-20261221-100000-abcd.pdf',nome:'Declaração PEP.pdf',criado_em:new Date().toISOString(),criado_por:'c1'});
 est.emitObj.set('1/declaracao_pep-20261221-100000-abcd.pdf',await pdfTexto(1,'Declaração PEP de teste'));
 await editar(p,1);
 // ---- 1. lista certa para um negócio sem retoma ----
 T.ini=await resumo(p);T.iniCartao=await linha(p,'cartao_cidadao');T.iniNovo=null;
 T.iniEmit=await p.evaluate(()=>[...document.querySelectorAll('#ne-t-docs [data-docn-emit]')].map(e=>[e.dataset.docnEmit,((e.querySelector('.ne-doc-zip')||{}).textContent||'').trim()]));
 // ---- 2. cartão de cidadão: frente e verso (duas fotografias grandes) viram UM PDF pequeno, na mesma folha ----
 const fFrente=await foto(p,2400,1600,'FRENTE CARTAO'),fVerso=await foto(p,2400,1600,'VERSO CARTAO');
 await enviar(p,'cartao_cidadao','novo',[ficheiro('frente.jpg','image/jpeg',fFrente),ficheiro('verso.jpg','image/jpeg',fVerso)]);
 const o1=objs();if(process.env.MANTER_PDF&&o1[0])fs.writeFileSync(process.env.MANTER_PDF,o1[0][1]);T.cartao={entrada:fFrente.length+fVerso.length,objetos:o1.length,caminho:o1[0]&&o1[0][0],tamanho:o1[0]&&o1[0][1].length,linhas:est.docs.map(x=>({t:x.tipo,pag:x.paginas,tam:x.tamanho,neg:x.negocio_id,nome:x.nome})),
   imagens:o1[0]?await paginasImagens(o1[0][1]):null,meta:o1[0]?await palavras(o1[0][1]):null,pdf:o1[0]?o1[0][1].slice(0,5).toString():'',linha:await linha(p,'cartao_cidadao'),resumo:await resumo(p),msg:await p.evaluate(()=>S.docnMsg),toast:await toastTxt(p)};
 // ---- 3. abrir e descarregar um documento ----
 const aberto=await capturaPdf(p,'#ne-t-docs [data-docn="cartao_cidadao"] [data-action="docn-abrir"]');
 T.abrir={modo:aberto.modo,igual:!!aberto.buf&&!!o1[0]&&aberto.buf.equals(o1[0][1])};
 const baixado=await descarregar(p,'#ne-t-docs [data-docn="cartao_cidadao"] [data-action="docn-baixar"]');
 T.baixar={nome:baixado.pedido,igual:!!o1[0]&&baixado.buf.equals(o1[0][1])};
 // ---- 4. carta de condução: a frente sozinha; «Juntar páginas» põe o verso na ranhura livre da mesma folha; mais fotografias vão para folhas novas ----
 const fCarta1=await foto(p,1800,1200,'CARTA FRENTE'),fCarta2=await foto(p,1800,1200,'CARTA VERSO'),fCarta3=await foto(p,1200,1800,'CARTA EXTRA');
 await enviar(p,'carta_conducao','novo',[ficheiro('carta-frente.png','image/png',fCarta1)]);
 const cam1=est.docs.find(x=>x.tipo==='carta_conducao');const pdf1=cam1&&est.obj.get(cam1.caminho);
 T.carta1={imagens:pdf1?await paginasImagens(pdf1):null,meta:pdf1?await palavras(pdf1):null,linha:await linha(p,'carta_conducao')};
 await enviar(p,'carta_conducao','juntar',[ficheiro('carta-verso.jpg','image/jpeg',fCarta2)]);
 const cam2=est.docs.find(x=>x.tipo==='carta_conducao');const pdf2=cam2&&est.obj.get(cam2.caminho);
 T.carta2={imagens:pdf2?await paginasImagens(pdf2):null,meta:pdf2?await palavras(pdf2):null,docs:est.docs.filter(x=>x.tipo==='carta_conducao').length,objetos:est.obj.size,antigoSaiu:!est.obj.has(cam1.caminho)};
 await enviar(p,'carta_conducao','juntar',[ficheiro('carta-extra.jpg','image/jpeg',fCarta3)]);
 const cam3=est.docs.find(x=>x.tipo==='carta_conducao');const pdf3=cam3&&est.obj.get(cam3.caminho);
 T.carta3={imagens:pdf3?await paginasImagens(pdf3):null,meta:pdf3?await palavras(pdf3):null,docs:est.docs.filter(x=>x.tipo==='carta_conducao').length,objetos:est.obj.size,linha:await linha(p,'carta_conducao')};
 // «Substituir» troca tudo por um PDF novo; o anterior só sai depois de o novo estar guardado
 await enviar(p,'carta_conducao','subst',[ficheiro('carta-nova.jpg','image/jpeg',fCarta1),ficheiro('carta-nova2.jpg','image/jpeg',fCarta2)]);
 const cam4=est.docs.find(x=>x.tipo==='carta_conducao');const pdf4=cam4&&est.obj.get(cam4.caminho);
 T.cartaSubst={imagens:pdf4?await paginasImagens(pdf4):null,docs:est.docs.filter(x=>x.tipo==='carta_conducao').length,objetos:est.obj.size,antigoSaiu:!est.obj.has(cam3.caminho),novo:cam4.caminho!==cam3.caminho};
 // ---- 5. comprovativo de morada em PDF: pequeno fica igual; grande (digitalização) é reduzido ----
 const pequeno=await pdfTexto(2,'Comprovativo de morada de teste');
 await enviar(p,'comprovativo_morada','novo',[ficheiro('morada.pdf','application/pdf',pequeno)]);
 const camM=est.docs.find(x=>x.tipo==='comprovativo_morada');T.pdfPequeno={igual:!!camM&&est.obj.get(camM.caminho).equals(pequeno),pag:camM&&camM.paginas,tam:camM&&camM.tamanho,entrada:pequeno.length};
 const fa=await foto(p,1900,1300,'DIGITALIZACAO 1'),fb=await foto(p,1900,1300,'DIGITALIZACAO 2');const grande=await pdfDeFotos([fa,fb]);
 await enviar(p,'comprovativo_morada','subst',[ficheiro('morada-grande.pdf','application/pdf',grande)]);
 const camM2=est.docs.find(x=>x.tipo==='comprovativo_morada');const pdfM2=camM2&&est.obj.get(camM2.caminho);
 T.pdfGrande={entrada:grande.length,saida:pdfM2&&pdfM2.length,pag:camM2&&camM2.paginas,paginasPdf:pdfM2?(await palavras(pdfM2)).n:null,docs:est.docs.filter(x=>x.tipo==='comprovativo_morada').length,objetos:est.obj.size,msg:await p.evaluate(()=>S.docnMsg)};
 // juntar um PDF a um PDF que já existe: as páginas somam-se
 await enviar(p,'comprovativo_morada','juntar',[ficheiro('mais.pdf','application/pdf',pequeno)]);
 const camM3=est.docs.find(x=>x.tipo==='comprovativo_morada');T.pdfJuntar={pag:camM3&&camM3.paginas,paginasPdf:camM3?(await palavras(est.obj.get(camM3.caminho))).n:null};
 // ---- 6. contrato: um PDF grande fica tal como veio e nunca se apaga sozinho ----
 await enviar(p,'contrato','novo',[ficheiro('contrato.pdf','application/pdf',grande)]);
 const camC=est.docs.find(x=>x.tipo==='contrato');T.contrato={igual:!!camC&&est.obj.get(camC.caminho).equals(grande),expira:camC&&camC.expira_em,linha:await linha(p,'contrato'),resumo:(await resumo(p)).res};
 // ---- 6b. o sinal e o contrato por assinar (tipos novos, aceites pelo servidor sem SQL): a fotografia do comprovativo vira PDF; a fatura e o contrato (PDF) ficam tal como vieram; têm prazo (só o assinado não tem) ----
 await enviar(p,'comprovativo_sinal','novo',[ficheiro('sinal.jpg','image/jpeg',fCarta2)]);
 await enviar(p,'fatura_sinal','novo',[ficheiro('fatura.pdf','application/pdf',grande)]);
 await enviar(p,'contrato_cv','novo',[ficheiro('contrato-por-assinar.pdf','application/pdf',grande)]);
 {const dS=est.docs.find(x=>x.tipo==='comprovativo_sinal'),dF=est.docs.find(x=>x.tipo==='fatura_sinal'),dV=est.docs.find(x=>x.tipo==='contrato_cv');
  T.novosTipos={sinal:{pdf:!!dS&&est.obj.get(dS.caminho).slice(0,5).toString()==='%PDF-',nome:dS&&dS.nome,pag:dS&&dS.paginas,expira:!!(dS&&dS.expira_em)},
   fatura:{igual:!!dF&&est.obj.get(dF.caminho).equals(grande),nome:dF&&dF.nome,expira:!!(dF&&dF.expira_em)},cv:{igual:!!dV&&est.obj.get(dV.caminho).equals(grande),nome:dV&&dV.nome,expira:!!(dV&&dV.expira_em)},
   linhas:{cv:await linha(p,'contrato_cv'),ass:await linha(p,'contrato')},resumo:(await resumo(p)).res};}
 // ---- 7. recusas claras, sem deixar lixo no Storage nem linhas ----
 const antesObj=est.obj.size,antesDocs=est.docs.length,antesPosts=est.postsObj;T.recusas={};
 const tenta=async(nome,tipo,modo,fs_)=>{await enviar(p,tipo,modo,fs_);T.recusas[nome]={erro:(await linha(p,tipo)||{}).erro,role:(await linha(p,tipo)||{}).erroRole,toast:(await toastTxt(p)||{}).txt,obj:est.obj.size-antesObj,docs:est.docs.length-antesDocs,posts:est.postsObj-antesPosts};};
 await tenta('misto','pep','novo',[ficheiro('a.jpg','image/jpeg',fFrente),ficheiro('b.pdf','application/pdf',pequeno)]);
 await tenta('dois pdf','pep','novo',[ficheiro('a.pdf','application/pdf',pequeno),ficheiro('b.pdf','application/pdf',pequeno)]);
 await tenta('texto','pep','novo',[ficheiro('nota.txt','text/plain',Buffer.from('olá'))]);
 const fp=await foto(p,400,300,'PEQUENA');await tenta('nove fotos','pep','novo',Array.from({length:9},(_,i)=>ficheiro('f'+i+'.jpg','image/jpeg',fp)));
 await tenta('protegido','pep','novo',[ficheiro('protegido.pdf','application/pdf',PROTEGIDO)]);
 await tenta('imagem partida','pep','novo',[ficheiro('partida.jpg','image/jpeg',Buffer.from('isto não é uma imagem'))]);
 // falha do Storage: nada fica; o documento que já existia continua
 est.falhas.storage=true;const cartaoAntes=est.docs.find(x=>x.tipo==='cartao_cidadao');await tenta('storage em baixo','cartao_cidadao','subst',[ficheiro('nova.jpg','image/jpeg',fFrente)]);est.falhas.storage=false;
 T.recusas['storage em baixo'].manteve=!!est.docs.find(x=>x.id===cartaoAntes.id)&&est.obj.has(cartaoAntes.caminho);
 // falha do registo depois de o ficheiro subir: o ficheiro é apagado (não fica lixo)
 est.falhas.linha=true;const delsAntes=est.delsObj;await tenta('registo recusado','pep','novo',[ficheiro('pep.pdf','application/pdf',pequeno)]);est.falhas.linha=false;T.recusas['registo recusado'].apagou=est.delsObj-delsAntes;
 // e depois de um erro, o mesmo botão volta a funcionar
 await enviar(p,'pep','novo',[ficheiro('pep.pdf','application/pdf',pequeno)]);T.depoisDoErro={pep:!!est.docs.find(x=>x.tipo==='pep'),erro:(await linha(p,'pep')||{}).erro};
 // ---- 8. apagar: pede confirmação; «Cancelar» não apaga; «Apagar» tira o ficheiro e o registo ----
 const pepDoc=est.docs.find(x=>x.tipo==='pep'),objAntes=est.obj.size;
 await p.click('#ne-t-docs [data-docn="pep"] [data-action="docn-apagar"]');await p.waitForSelector('#cf-box');T.confirma={msg:await p.textContent('#cf-msg'),btn:(await p.textContent('#cf-ok .fb-off')).trim(),foco:await p.evaluate(()=>document.activeElement&&document.activeElement.id)};
 await p.click('#cf-nao');await p.waitForTimeout(300);T.cancelou={docs:est.docs.some(x=>x.id===pepDoc.id),obj:est.obj.size===objAntes};
 await p.click('#ne-t-docs [data-docn="pep"] [data-action="docn-apagar"]');await p.waitForSelector('#cf-box');
 await p.click('#cf-ok');await p.waitForTimeout(400);T.rapido={aberta:await p.evaluate(()=>!!document.getElementById('cf-box')),docs:est.docs.some(x=>x.id===pepDoc.id)};   // um clique rápido não apaga
 await segurar(p,'#cf-ok');await p.waitForTimeout(700);
 T.apagou={docs:est.docs.some(x=>x.id===pepDoc.id),obj:est.obj.has(pepDoc.caminho),linha:await linha(p,'pep'),msg:await p.evaluate(()=>S.docnMsg)};
 // ---- 9. «Descarregar tudo»: a pasta com o nome do cliente, cada documento com o nome certo; o chefe não começa os 6 meses ----
 est.rpc.length=0;
 const zipChefe=await descarregar(p,'#ne-t-docs [data-action="docn-tudo"]');await p.waitForTimeout(600);
 const zc=lerZip(zipChefe.buf);const tmpZip=path.join(os.tmpdir(),'bimby-doc-teste-'+process.pid+'.zip');fs.writeFileSync(tmpZip,zipChefe.buf);
 let py='';try{py=execFileSync('python3',['-I','-c','import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nprint(repr(z.testzip()))\nprint("|".join(z.namelist()))\nprint(z.getinfo(z.namelist()[0]).date_time)',tmpZip],{encoding:'utf8'});}catch(e){py='ERRO '+e.message;}try{fs.unlinkSync(tmpZip);}catch(e){}
 const hoje=new Date();
 T.zip={nome:zipChefe.pedido,nomes:zc.L.map(x=>x.nome),crc:zc.L.every(x=>x.crcOk),pdf:zc.L.every(x=>x.dados.slice(0,5).toString()==='%PDF-'),utf8:zc.L.every(x=>(x.fl&0x800)!==0),metodo:zc.L.map(x=>x.met),
   data:zc.L.map(x=>x.dt).every(d=>d===dosHoje().dt),dataLocal:zc.L.map(x=>x.ldt).every(d=>d===dosHoje().dt),horaNaoZero:zc.L.every(x=>x.tm!==0||(hoje.getHours()===0&&hoje.getMinutes()===0)),py:py.trim().split('\n'),
   igualCartao:(()=>{const e=zc.L.find(x=>/\/Cartão Cidadão\.pdf$/.test(x.nome));const o=est.docs.find(x=>x.tipo==='cartao_cidadao');return !!e&&!!o&&e.dados.equals(est.obj.get(o.caminho));})(),
   igualFolha:(()=>{const e=zc.L.find(x=>/\/Ficha Gestão\.pdf$/.test(x.nome));return !!e&&e.dados.equals(est.emitObj.get('1/folha_negocio-20261218-100000-abcd.pdf'));})(),
   igualPep:(()=>{const e=zc.L.find(x=>/\/Declaração Pessoa Politicamente Exposta \(PEP\)\.pdf$/.test(x.nome));return !!e&&e.dados.equals(est.emitObj.get('1/declaracao_pep-20261221-100000-abcd.pdf'));})(),
   rpc:est.rpc.filter(x=>x[0]==='marcar').length,msg:await p.evaluate(()=>S.docnMsg),exportados:est.docs.filter(x=>x.exportado_em).length};
 // ---- 10. negócio com retoma: aparecem o DUA e o IUC da retoma; sem retoma desaparecem (se ainda não têm ficheiro) ----
 await editar(p,2);T.retomaSim={resumo:await resumo(p),dua:await linha(p,'dua_retoma'),iuc:await linha(p,'iuc_retoma')};
 await enviar(p,'dua_retoma','novo',[ficheiro('dua.jpg','image/jpeg',fFrente),ficheiro('dua2.jpg','image/jpeg',fVerso)]);
 T.retomaDua={doc:est.docs.find(x=>x.tipo==='dua_retoma'),pag:(est.docs.find(x=>x.tipo==='dua_retoma')||{}).paginas,imagens:await paginasImagens(est.obj.get((est.docs.find(x=>x.tipo==='dua_retoma')||{}).caminho)),resumo:(await resumo(p)).res};
 await p.selectOption('#app [data-field="retoma"]','Não');await p.waitForTimeout(400);
 T.retomaNao={resumo:await resumo(p),dua:await linha(p,'dua_retoma'),iuc:await linha(p,'iuc_retoma')};
 await p.selectOption('#app [data-field="retoma"]','Sim');await p.waitForTimeout(300);
 // ---- 11. documentos emitidos que se pedem a cada tipo de negócio ----
 T.emitRetoma=(await resumo(p)).emit;await editar(p,3);T.emitUsada=(await resumo(p)).emit;await editar(p,1);T.emitNova=(await resumo(p)).emit;
 // ---- 11b. financiamento: só com financiamento interno (Fint) ou externo (Fext) pedem a cotação, a checklist, o IBAN, o IRS e os recibos; PP ou sem nada, não ----
 {const fin=async v=>{await p.selectOption('#app [data-field="fin"]',v);await p.waitForTimeout(400);return resumo(p);};
  T.fin={pp:await resumo(p),int:await fin('Fint'),ext:await fin('Fext'),vazio:await fin('')};
  await editar(p,2);T.fin.retoma=await fin('Fint');
  // a lista toda do Bizagi de uma vez (retoma + financiamento): captura do cartão inteiro
  await p.evaluate(()=>{document.querySelectorAll('#bm-toast').forEach(t=>t.style.display='none');});const vp0=p.viewportSize();await p.setViewportSize({width:vp0.width,height:2700});await p.evaluate(()=>{document.querySelector('#ne-t-docs').scrollIntoView({block:'start'});});await p.waitForTimeout(350);await p.screenshot({path:path.join(__dirname,'documentos_completo.png')});await p.setViewportSize(vp0);await p.waitForTimeout(250);
  await editar(p,1);}   // o 2 tem retoma: com financiamento, os dois grupos
 // ---- 12. prazos: aviso quando faltam 30 dias ou menos e ninguém descarregou a pasta ----
 est.docs.length=0;est.obj.clear();const agora=Date.now();const dd=n=>new Date(agora+n*86400000).toISOString();
 est.docs.push({id:50,negocio_id:1,tipo:'cartao_cidadao',caminho:'1/cartao_cidadao-aviso.pdf',nome:'cartao-cidadao.pdf',tamanho:120000,paginas:1,criado_em:dd(-340),criado_por:'v1',exportado_em:null,expira_em:dd(10)},
   {id:51,negocio_id:1,tipo:'carta_conducao',caminho:'1/carta_conducao-ok.pdf',nome:'carta-conducao.pdf',tamanho:90000,paginas:1,criado_em:dd(-20),criado_por:'v1',exportado_em:dd(-5),expira_em:dd(176)},
   {id:52,negocio_id:1,tipo:'pep',caminho:'1/pep-1.pdf',nome:'pep.pdf',tamanho:30000,paginas:1,criado_em:dd(-3),criado_por:'v1',exportado_em:null,expira_em:dd(362)},
   {id:53,negocio_id:1,tipo:'contrato',caminho:'1/contrato-1.pdf',nome:'contrato.pdf',tamanho:200000,paginas:3,criado_em:dd(-3),criado_por:'v1',exportado_em:null,expira_em:null});
 await p.evaluate(()=>{S.docn={};render();});await p.waitForFunction(()=>S.docn&&S.docn['1']&&S.docn['1'].t);await p.waitForTimeout(300);
 T.prazos={aviso:await linha(p,'cartao_cidadao'),exportado:await linha(p,'carta_conducao'),longe:await linha(p,'pep'),contrato:await linha(p,'contrato'),resumo:await resumo(p),
   avisoCor:await p.evaluate(()=>{const e=document.querySelector('#ne-t-docs [data-docn="cartao_cidadao"] .ne-doc-av');return e?getComputedStyle(e).color:null;})};
 await p.evaluate(()=>{document.querySelector('#ne-t-docs').scrollIntoView({block:'start'});});await p.waitForTimeout(250);
 await p.evaluate(()=>{document.querySelectorAll('#bm-toast').forEach(t=>t.style.display='none');});await p.screenshot({path:path.join(__dirname,'documentos.png')});
 // ---- 13. limpeza pelo chefe: o que passou o prazo e ficheiros sem registo apagam-se pela API do Storage, no máximo de hora a hora ----
 est.docs.push({id:60,negocio_id:1,tipo:'cartao_cidadao',caminho:'1/cartao_cidadao-velho.pdf',nome:'cartao-cidadao.pdf',tamanho:100000,paginas:1,criado_em:dd(-400),criado_por:'v1',exportado_em:dd(-190),expira_em:dd(-2)});
 est.obj.set('1/cartao_cidadao-velho.pdf',pequeno);est.obj.set('1/orfao-sem-registo.pdf',pequeno);est.orfaos=['1/orfao-sem-registo.pdf'];est.rpc.length=0;est.delsObj=0;
 await p.evaluate(()=>{S._docnLimpoEm=0;return docnLimpar();});await p.waitForTimeout(800);
 T.limpeza={para:est.rpc.filter(x=>x[0]==='para_apagar').length,apagados:est.rpc.filter(x=>x[0]==='apagados').map(x=>x[1].p_ids),objVelho:est.obj.has('1/cartao_cidadao-velho.pdf'),orfao:est.obj.has('1/orfao-sem-registo.pdf'),linhaVelha:est.docs.some(x=>x.id===60),dels:est.delsObj};
 await p.evaluate(()=>docnLimpar());await p.waitForTimeout(300);T.limpezaDuas={para:est.rpc.filter(x=>x[0]==='para_apagar').length};
 // ---- 14. negócio novo: só a ficha de margem e o aviso; nenhum pedido aos documentos ----
 est.reqDocs=0;await p.evaluate(()=>{S.fmRascunho=null;S.formCompleto=true;setState({encNovoVend:null,selected:null,form:emptyForm(),screen:'edit',error:''});});await p.waitForTimeout(500);
 T.novo=await p.evaluate(()=>({ficha:!!document.querySelector('#ne-t-docs [data-action="fm-negocio"]'),nota:(document.querySelector('#ne-t-docs .ne-docs-nota')||{textContent:''}).textContent,tudo:!!document.querySelector('#ne-t-docs [data-action="docn-tudo"]'),ficheiros:document.querySelectorAll('#ne-t-docs [data-action="docn-escolher"],#ne-t-docs input[type=file]').length}));T.novo.pedidos=est.reqDocs;
 // ---- 15. sem o SQL: aviso claro, sem botões de carregar, o resto do tópico continua ----
 est.falhas.tabela=true;await editar(p,1);T.semSql={resumo:await resumo(p),inputs:await p.evaluate(()=>document.querySelectorAll('#ne-t-docs [data-action="docn-escolher"]').length),ficha:await p.evaluate(()=>!!document.querySelector('#ne-t-docs [data-action="fm-negocio"]'))};est.falhas.tabela=false;
 T.errosChefe=erros.slice();
 // ---- unidades: nomes seguros, tamanhos, zip com data ----
 T.unid=await p.evaluate(()=>{const z=_zip([{nome:'a/b.txt',dados:new Uint8Array([1,2,3]),data:new Date(2026,11,18,15,30,44)},{nome:'c.txt',dados:new Uint8Array([4])}]);
   const dv=new DataView(z.buffer);return {nomes:{barra:docnNomeSeguro('Ana/Silva\\..\\x'),ponto:docnNomeSeguro('..'),pontos2:docnNomeSeguro('../..'),reservado:docnNomeSeguro('CON'),com1:docnNomeSeguro('com1.txt'),finais:docnNomeSeguro('Rui Teste...  '),bidi:docnNomeSeguro('Rui\u202Egnp.exe'),
     longo:docnNomeSeguro('A'.repeat(200)).length,vazio:docnNomeSeguro('   ...  '),acentos:docnNomeSeguro('João Conceição d’Ávila'),ctrl:docnNomeSeguro('A\u0000B\nC'),aspas:docnNomeSeguro('Rui "O Rápido" <Silva>: 1|2?*'),nulo:docnNomeSeguro(null)},
     tam:[docnTam(0),docnTam(1023),docnTam(2048),docnTam(1.5*1048576)],dos:{tm1:dv.getUint16(10,true),dt1:dv.getUint16(12,true)},esperado:{tm:(15<<11)|(30<<5)|(44>>1),dt:((2026-1980)<<9)|(12<<5)|18},
     semData:(()=>{const x=_zip([{nome:'x',dados:new Uint8Array([9])}]);const d=new DataView(x.buffer);return [d.getUint16(10,true),d.getUint16(12,true)];})(),
     nomeFicheiro:[docnNomeFicheiro('cartao-cidadao',{id_cliente:'Ana/Maria'}),docnNomeFicheiro('pep',{id_cliente:''})]};});
 await C.ctx.close();
 // ============ robustez do carregamento ============
 zerar();const Rb=await abrir('c1',{reduzir:true});const rp=Rb.p;await editar(rp,1);
 // (a) o ecrã redesenha-se com o seletor aberto (dados que chegam, atualização automática): a escolha não se perde
 const fR1=await foto(rp,1800,1200,'REDESENHO FRENTE'),fR2=await foto(rp,1800,1200,'REDESENHO VERSO');
 await escolher(rp,'cartao_cidadao','novo',[ficheiro('f.jpg','image/jpeg',fR1),ficheiro('v.jpg','image/jpeg',fR2)],async()=>{await rp.evaluate(()=>{for(let i=0;i<3;i++)render();});await rp.waitForTimeout(300);});await livre(rp);
 T.redesenho={docs:est.docs.map(x=>x.tipo),pdf:est.docs[0]?await paginasImagens(est.obj.get(est.docs[0].caminho)):null,campos:await rp.evaluate(()=>document.querySelectorAll('input[type=file]').length)};
 // (b) fotografia de telemóvel «em pé» (a rotação vem no EXIF): a folha sai em pé, não deitada
 const horiz=await foto(rp,1800,1200,'DEITADA');
 await enviar(rp,'pep','novo',[ficheiro('exif.jpg','image/jpeg',comExif(horiz))]);const dPep=est.docs.find(x=>x.tipo==='pep');
 const semExif=await (async()=>{await enviar(rp,'comprovativo_morada','novo',[ficheiro('normal.jpg','image/jpeg',horiz)]);const d=est.docs.find(x=>x.tipo==='comprovativo_morada');return tamPagina(est.obj.get(d.caminho));})();
 T.exif={comExif:await tamPagina(est.obj.get(dPep.caminho)),semExif};
 // (c) fotografia de 12 MP: reduzida a um PDF pequeno, sem demorar nem encher a memória
 const grande12=await foto(rp,4032,3024,'FOTO 12 MEGAPIXEIS');const t12=Date.now();
 await enviar(rp,'comprovativo_profissao','novo',[ficheiro('12mp.jpg','image/jpeg',grande12)]);const d12=est.docs.find(x=>x.tipo==='comprovativo_profissao');
 T.mp12={entrada:grande12.length,saida:d12&&d12.tamanho,ms:Date.now()-t12,pag:d12&&d12.paginas};
 // (d) mudar de negócio durante o carregamento: o outro negócio não herda o «a guardar…» nem a mensagem; só um carregamento de cada vez
 est.demora=900;const fD1=await foto(rp,2000,1300,'DURANTE 1'),fD2=await foto(rp,2000,1300,'DURANTE 2');
 await escolher(rp,'cartao_cidadao','subst',[ficheiro('d1.jpg','image/jpeg',fD1),ficheiro('d2.jpg','image/jpeg',fD2)]);
 await rp.waitForFunction(()=>!!S._docnAtivo,null,{timeout:5000});
 T.durante={ocupadoAqui:await linha(rp,'cartao_cidadao'),trava:await rp.evaluate(()=>{const b=document.querySelector('#ne-t-docs [data-action="docn-escolher"][data-tipo="pep"]');return b?b.disabled:null;})};
 T.durante.segundo=await rp.waitForEvent('filechooser',{timeout:600}).then(()=>'abriu',()=>'recusado').catch(()=>'?');
 await rp.evaluate(()=>{const b=document.querySelector('#ne-t-docs [data-action="docn-escolher"][data-tipo="pep"]');if(b){b.disabled=false;b.click();}});
 await rp.evaluate(()=>{const r=S.records.find(x=>x.id===2);S.selected=r;S.form=recordToForm(r);render();});await rp.waitForFunction(()=>S.docn&&S.docn['2']&&S.docn['2'].t,null,{timeout:5000}).catch(()=>{});
 T.durante.outro=await linha(rp,'cartao_cidadao');T.durante.msgOutro=await rp.evaluate(()=>S.docnMsg);
 await livre(rp);est.demora=0;
 T.durante.fim={docs:est.docs.filter(x=>x.tipo==='cartao_cidadao').map(x=>({n:x.negocio_id,pag:x.paginas,cam:x.caminho.split('/')[0]})),msgOutro:await rp.evaluate(()=>S.docnMsg),outroSub:(await linha(rp,'cartao_cidadao')).sub};
 T.errosRb=erros.slice();await Rb.ctx.close();
 // ============ PDF mal construído por dentro (31/12/2026: «r.catalog.Pages(...).traverse is not a function» no contrato assinado) ============
 {zerar();const W=await abrir('c1',{reduzir:true});const wp=W.p;await editar(wp,1);const M=T.mau={};
  const doc=t=>est.docs.find(x=>x.tipo===t),obj=t=>{const d=doc(t);return d?est.obj.get(d.caminho):null;};
  const sobe=async(t,modo,nome,buf)=>{if(await wp.$(BTN(t,modo||'novo')))await enviar(wp,t,modo||'novo',[ficheiro(nome,'application/pdf',buf)]);/* sem o botão (um passo anterior falhou) o teste chumba nas verificações em vez de rebentar */return {pag:doc(t)&&doc(t).paginas,erro:((await linha(wp,t))||{}).erro};};
  const mau=await pdfSemIndice(2,'Contrato assinado de teste');
  M.amostras=[await contaPdfLib(mau),await contaPdfLib(SEM_NADA),await contaPdfLib(PARCIAL)];
  M.contrato=Object.assign(await sobe('contrato','novo','assinado.pdf',mau),{igual:!!obj('contrato')&&obj('contrato').equals(mau)});
  M.pequeno=Object.assign(await sobe('pep','novo','pep.pdf',mau),{igual:!!obj('pep')&&obj('pep').equals(mau)});
  M.semNada=Object.assign(await sobe('contrato_cv','novo','zero.pdf',SEM_NADA),{igual:!!obj('contrato_cv')&&obj('contrato_cv').equals(SEM_NADA)});
  M.parcial=await sobe('comprovativo_profissao','novo','parcial.pdf',PARCIAL);
  M.parcialJuntar=Object.assign(await sobe('comprovativo_profissao','juntar','mais.pdf',await pdfTexto(1,'Mais uma')),{lidas:await contaPdfLib(obj('comprovativo_profissao')||LIXO)});
  // grande (> 350 KB) num documento que se reduz: as páginas refazem-se e o resultado já é um PDF bem construído
  const g1=await foto(wp,1900,1300,'MAU GRANDE 1'),g2=await foto(wp,1900,1300,'MAU GRANDE 2');
  const grandeMau=estragarIndice(Buffer.from(await (await PDFLib.PDFDocument.load(await pdfDeFotos([g1,g2]),{updateMetadata:false})).save({useObjectStreams:false})));
  M.grande=Object.assign(await sobe('comprovativo_morada','novo','grande.pdf',grandeMau),{amostra:await contaPdfLib(grandeMau),entrada:grandeMau.length,saida:(obj('comprovativo_morada')||[]).length,lidas:await contaPdfLib(obj('comprovativo_morada')||LIXO)});
  // juntar: fotografia a um PDF mal construído, e um PDF mal construído a um bom
  if(await wp.$(BTN('contrato','juntar')))await enviar(wp,'contrato','juntar',[ficheiro('anexo.jpg','image/jpeg',g1)]);
  M.juntarFoto={pag:doc('contrato')&&doc('contrato').paginas,erro:((await linha(wp,'contrato'))||{}).erro,lidas:await contaPdfLib(obj('contrato')||LIXO)};
  await sobe('fatura_sinal','novo','fatura.pdf',await pdfTexto(1,'Fatura'));
  M.juntarMau=Object.assign(await sobe('fatura_sinal','juntar','mau.pdf',mau),{lidas:await contaPdfLib(obj('fatura_sinal')||LIXO)});
  M.lixo=Object.assign(await sobe('comprovativo_sinal','novo','lixo.pdf',LIXO),{guardado:!!doc('comprovativo_sinal')});
  M.objetos=est.obj.size;M.docs=est.docs.length;M.erros=erros.slice();await W.ctx.close();}
 // ============ vendedor ============
 zerar();est.emit.push({id:1,negocio_id:1,tipo:'folha_negocio',caminho:'1/folha_negocio-v.pdf',nome:'Folha.pdf',criado_em:new Date().toISOString(),criado_por:'v1'});est.emitObj.set('1/folha_negocio-v.pdf',await pdfTexto(1,'Folha v'));
 const V=await abrir('v1',{reduzir:true});const vp=V.p;await editar(vp,1);
 T.vIni={resumo:await resumo(vp),cartao:await linha(vp,'cartao_cidadao')};
 const vFrente=await foto(vp,2000,1400,'V FRENTE'),vVerso=await foto(vp,2000,1400,'V VERSO');
 await enviar(vp,'cartao_cidadao','novo',[ficheiro('f.jpg','image/jpeg',vFrente),ficheiro('v.jpg','image/jpeg',vVerso)]);
 T.vCartao={docs:est.docs.map(x=>x.tipo+':'+x.criado_por),expira:est.docs[0]&&est.docs[0].expira_em,exportado:est.docs[0]&&est.docs[0].exportado_em,linha:await linha(vp,'cartao_cidadao')};
 est.rpc.length=0;const zipV=await descarregar(vp,'#ne-t-docs [data-action="docn-tudo"]');await vp.waitForTimeout(800);
 const zv=lerZip(zipV.buf);const d6=est.docs[0]&&est.docs[0].expira_em?new Date(est.docs[0].expira_em):null;const em6=new Date();em6.setMonth(em6.getMonth()+6);
 T.vZip={nome:zipV.pedido,nomes:zv.L.map(x=>x.nome),rpc:est.rpc.filter(x=>x[0]==='marcar').map(x=>[x[1],x[2]]),exportado:!!(est.docs[0]&&est.docs[0].exportado_em),seisMeses:d6?Math.abs(d6-em6)<2*86400000:false,msg:await vp.evaluate(()=>S.docnMsg),linha:await linha(vp,'cartao_cidadao'),toast:await toastTxt(vp)};
 // um vendedor que não é o do negócio não carrega nem apaga (a base também o recusa)
 T.vAlheio=await vp.evaluate(()=>{const r=Object.assign({},S.selected,{vendedor_id:'v2'});S.selected=r;render();return {inputs:document.querySelectorAll('#ne-t-docs [data-action="docn-escolher"]').length,apagar:document.querySelectorAll('#ne-t-docs [data-action="docn-apagar"]').length,abrir:document.querySelectorAll('#ne-t-docs [data-action="docn-abrir"]').length};});
 await vp.evaluate(()=>{S._docnLimpoEm=0;return docnLimpar();});await vp.waitForTimeout(400);T.vLimpa=est.rpc.filter(x=>x[0]==='para_apagar').length;
 T.errosV=erros.slice();await V.ctx.close();
 // ============ teclado: o botão de carregar chega-se com Tab e abre com Enter ============
 zerar();const K=await abrir('c1',{reduzir:true});const kp=K.p;await editar(kp,1);
 T.teclado=await kp.evaluate(()=>{const b=document.querySelector('#ne-t-docs [data-docn="pep"] button[data-action="docn-escolher"]');return {rotulo:b.getAttribute('aria-label'),tag:b.tagName,tipo:b.type,sr:!!document.querySelector('#ne-t-docs .sr-only[role="status"]'),campoDentroDoEcra:!!document.querySelector('#app input[type=file]')};});
 await kp.focus(BTN('pep','novo'));T.tecladoFoco=await kp.evaluate(()=>{const a=document.activeElement;const cs=getComputedStyle(a);return {foco:!!a&&a.dataset.action==='docn-escolher'&&a.dataset.tipo==='pep',anel:cs.outlineStyle,larg:cs.outlineWidth};});
 const dgK=[];
 {const {fc,tentativas}=await teclaAbre(kp,BTN('pep','novo'),'Enter',dgK);await fc.setFiles([ficheiro('pep.pdf','application/pdf',await pdfTexto(1,'PEP'))]);await livre(kp);T.tecladoEnter={docs:est.docs.map(x=>x.tipo),tentativas};}
 {const {fc,tentativas}=await teclaAbre(kp,BTN('comprovativo_morada','novo'),'Space',dgK);await fc.setFiles([ficheiro('m.pdf','application/pdf',await pdfTexto(1,'Morada'))]);await livre(kp);T.tecladoEspaco={docs:est.docs.map(x=>x.tipo),tentativas};}
 T.tecladoDiag=dgK;
 await K.ctx.close();
 // ============ escuro e claro: contraste dos textos e botões do tópico ============
 const contrastes={};
 for(const tema of ['escuro','claro']){zerar();const t0=Date.now();est.docs.push({id:50,negocio_id:1,tipo:'cartao_cidadao',caminho:'1/a.pdf',nome:'a.pdf',tamanho:120000,paginas:1,criado_em:dd(-340),criado_por:'v1',exportado_em:null,expira_em:dd(10)},{id:51,negocio_id:1,tipo:'carta_conducao',caminho:'1/b.pdf',nome:'b.pdf',tamanho:90000,paginas:1,criado_em:dd(-20),criado_por:'v1',exportado_em:dd(-5),expira_em:dd(176)});
  const X=await abrir('c1',{tema,reduzir:true});await editar(X.p,1);contrastes[tema]={vazio:await contraste(X.p)};
  await enviar(X.p,'pep','novo',[ficheiro('a.txt','text/plain',Buffer.from('x'))]);contrastes[tema].erro=await contraste(X.p);
  await editar(X.p,2);contrastes[tema].retoma=await contraste(X.p);
  if(tema==='escuro'){await editar(X.p,1);await X.p.evaluate(()=>{document.querySelector('#ne-t-docs').scrollIntoView({block:'start'});});await X.p.waitForTimeout(250);await X.p.evaluate(()=>{document.querySelectorAll('#bm-toast').forEach(t=>t.style.display='none');});await X.p.screenshot({path:path.join(__dirname,'documentos_escuro.png')});}
  await X.ctx.close();}
 // ============ telemóvel (390 px) ============
 T.movel={};
 for(const [quem,tema] of [['c1','claro'],['v1','escuro']]){zerar();est.docs.push({id:50,negocio_id:1,tipo:'cartao_cidadao',caminho:'1/a.pdf',nome:'cartao-cidadao.pdf',tamanho:120000,paginas:1,criado_em:dd(-340),criado_por:'v1',exportado_em:null,expira_em:dd(10)},{id:51,negocio_id:1,tipo:'carta_conducao',caminho:'1/b.pdf',nome:'carta-conducao.pdf',tamanho:90000,paginas:2,criado_em:dd(-20),criado_por:'v1',exportado_em:dd(-5),expira_em:dd(176)},{id:53,negocio_id:1,tipo:'contrato',caminho:'1/c.pdf',nome:'contrato.pdf',tamanho:900000,paginas:3,criado_em:dd(-3),criado_por:'v1',exportado_em:null,expira_em:null});
  est.recs[0].retoma='Sim';est.recs[0].fin='Fint';est.recs[0].id_cliente='Cliente Com Um Nome Extremamente Comprido Para Partir Qualquer Cabeçalho Teste Silva';
  const M=await abrir(quem,{vp:{width:390,height:844},movel:true,tema,reduzir:true});const mp=M.p;await editar(mp,1);
  await mp.evaluate(()=>{document.querySelector('#ne-t-docs').scrollIntoView({block:'start'});});await mp.waitForTimeout(300);
  T.movel[quem+'-'+tema]=await mp.evaluate(()=>{const c=document.querySelector('#app .content'),sec=document.querySelector('#ne-t-docs');const bt=[...sec.querySelectorAll('.btn')].filter(e=>e.getClientRects().length);
    const dentro=[...sec.querySelectorAll('.ne-doc')].every(e=>e.scrollWidth<=e.clientWidth+1);const linhas=[...sec.querySelectorAll('.ne-doc')].map(e=>e.getBoundingClientRect().height);
    const lab=sec.querySelector('button[data-action="docn-escolher"]');const csA=lab?getComputedStyle(lab,'::after'):null;const bA=sec.querySelector('button.btn-sm');
    return {larg:document.documentElement.scrollWidth<=window.innerWidth+1,contLarg:c.scrollWidth<=c.clientWidth+1,dentro,coarse:matchMedia('(pointer:coarse)').matches,
     botoes:bt.length,menor:Math.min.apply(null,bt.map(e=>Math.round(e.getBoundingClientRect().height))),hitBtn:bA?getComputedStyle(bA,'::after').height:null,hitLabel:csA?csA.height:null,carregar:!!lab,
     linhaMax:Math.round(Math.max.apply(null,linhas)),textoLongo:(()=>{const t=sec.querySelector('.ne-docs-res');return t.scrollWidth<=t.clientWidth+1;})()};});
  T.movel[quem+'-'+tema].letra=await letraMin(mp);
  if(quem==='c1'){await mp.setViewportSize({width:390,height:1900});await mp.evaluate(()=>{document.querySelector('#ne-t-docs').scrollIntoView({block:'start'});});await mp.waitForTimeout(300);await mp.evaluate(()=>{document.querySelectorAll('#bm-toast').forEach(t=>t.style.display='none');});await mp.screenshot({path:path.join(__dirname,'documentos_telemovel.png')});}
  await M.ctx.close();}
 // ============ vendedor, telemóvel: «Fotografar um documento» no Hoje ============
 zerar();est.recs.find(x=>x.id===3).col_298=dias(-70);est.recs.push(R(7,'Retail',{id_cliente:'Zeca Retail Hoje',col_298:dias(0)}));
 {const hoje=async(pg)=>{await pg.evaluate(()=>{setState({screen:'list',statusFilter:'_hoje'});});await pg.waitForSelector('.vh',{timeout:15000});await pg.waitForTimeout(250);};
  const D=await abrir('v1');await hoje(D.p);const semPc=await D.p.evaluate(()=>!document.querySelector('.vh-foto-abrir'));await D.ctx.close();
  const A=await abrir('c1',{vp:{width:390,height:844},movel:true,reduzir:true});await A.p.evaluate(()=>{S.viewVendedor='v1';});await hoje(A.p);const semChefe=await A.p.evaluate(()=>!document.querySelector('.vh-foto-abrir'));await A.ctx.close();
  const V=await abrir('v1',{vp:{width:390,height:844},movel:true,reduzir:true});const vp=V.p;await hoje(vp);
  const cartao=()=>vp.evaluate(()=>{const c=document.querySelector('.vh-foto');if(!c)return null;const q=s=>c.querySelector(s),txt=e=>(e?e.textContent:'').trim();const neg=q('[data-vhfoto="neg"]'),tp=q('[data-vhfoto="tipo"]');
    return {neg:neg&&neg.value,negs:neg?[...neg.options].map(o=>o.value).filter(Boolean):[],tipo:tp&&tp.value,tipos:tp?[...tp.options].map(o=>o.value):[],marcados:tp?[...tp.options].filter(o=>o.textContent.startsWith('✓')).map(o=>o.value):[],
      botoes:[...c.querySelectorAll('[data-action="vh-foto-tirar"]')].map(x=>x.dataset.modo),ok:txt(q('.vh-ok')),erro:txt(q('.vh-n-err[role="alert"]')),
      largo:document.documentElement.scrollWidth>window.innerWidth+1,baixo:[...c.querySelectorAll('select,button')].filter(e=>e.getBoundingClientRect().height<44).length};});
  const T1=T.foto={semPc,semChefe,botao:await vp.evaluate(()=>{const b=document.querySelector('.vh-foto-abrir');return b?{txt:b.textContent.trim(),h:b.getBoundingClientRect().height}:null;})};
  await vp.click('.vh-foto-abrir');await vp.waitForTimeout(250);T1.aberto=await cartao();
  await vp.selectOption('[data-vhfoto="neg"]','2');await vp.waitForSelector('[data-vhfoto="tipo"]',{timeout:15000});await vp.waitForTimeout(250);T1.escolhido=await cartao();
  const tirar=async(modo,buf)=>{const [fc]=await Promise.all([vp.waitForEvent('filechooser',{timeout:15000}),vp.click(`[data-action="vh-foto-tirar"][data-modo="${modo}"]`)]);
    const campo=await fc.element().evaluate(x=>({id:x.id,cap:x.getAttribute("capture"),acc:x.accept,varios:x.multiple}));if(buf){await fc.setFiles([ficheiro('foto.jpg','image/jpeg',buf)]);await livre(vp);}return campo;};
  const f1=await foto(vp,1600,1000,'FRENTE'),f2=await foto(vp,1600,1000,'VERSO');
  T1.campo=await tirar('novo',f1);T1.frente=await cartao();T1.docs1=est.docs.map(d=>d.negocio_id+':'+d.tipo+':'+d.criado_por+':'+d.paginas);T1.toast=(await toastTxt(vp)||{}).txt||'';
  await tirar('juntar',f2);T1.verso=await cartao();T1.docs2=est.docs.map(d=>d.negocio_id+':'+d.tipo+':'+d.paginas);const c2=est.docs[0]&&est.obj.get(est.docs[0].caminho);T1.imagens=c2?(await paginasImagens(c2)).join():'';T1.objetos=est.obj.size;
  await vp.selectOption('[data-vhfoto="tipo"]','carta_conducao');await vp.waitForTimeout(200);T1.outro=await cartao();
  est.falhas.storage=true;await tirar('novo',f1);T1.falha=await cartao();T1.docsFalha=est.docs.length;est.falhas.storage=false;
  await vp.selectOption('[data-vhfoto="neg"]','7');await vp.waitForSelector('[data-vhfoto="tipo"]',{timeout:15000});await vp.waitForTimeout(250);T1.mudou=await cartao();
  // carregado noutro aparelho entretanto: ao escolher o negócio outra vez, volta a ler
  est.docs.push({id:900,negocio_id:7,tipo:'cartao_cidadao',caminho:'7/x.pdf',nome:'x.pdf',tamanho:1000,paginas:1,criado_em:new Date().toISOString(),criado_por:'v1'});
  await vp.selectOption('[data-vhfoto="neg"]','2');await vp.waitForTimeout(400);await vp.selectOption('[data-vhfoto="neg"]','7');await vp.waitForTimeout(900);T1.relido=await cartao();
  await vp.click('[data-action="vh-foto-fechar"]');await vp.waitForTimeout(200);T1.fechado=await vp.evaluate(()=>!document.querySelector('.vh-foto')&&!!document.querySelector('.vh-foto-abrir'));
  await V.ctx.close();}
 console.log(JSON.stringify(Object.assign(T,{erros,dialogos,contrastes:Object.fromEntries(Object.entries(contrastes).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([e,L])=>[e,{n:L.length,min:Math.min.apply(null,L.map(x=>x.r)),pior:L.slice().sort((a,c)=>a.r-c.r).slice(0,3)}]))]))}),(k,v)=>k==='dados'?undefined:v,1));
 // ---------- verificações ----------
const BIZ9=['Cartão Cidadão','Carta Condução','Comprovativo Morada','Comprovativo Profissão','Declaração PEP - Assinada','Comprovativo Pagamento Sinal','Fatura Sinal','Contrato Compra e Venda','Contrato Compra e Venda - Assinado'];
 const NOMES9=BIZ9.join(', ');
 const LIN9='cartao_cidadao,carta_conducao,comprovativo_morada,comprovativo_profissao,pep,comprovativo_sinal,fatura_sinal,contrato_cv,contrato';
 const LIN14='cartao_cidadao,carta_conducao,comprovativo_morada,comprovativo_profissao,pep,comprovativo_sinal,fatura_sinal,cotacao_financiamento,checklist_financiamento,comprovativo_iban,irs,rendimento_3_meses,contrato_cv,contrato';
 const LIN12='cartao_cidadao,carta_conducao,comprovativo_morada,comprovativo_profissao,pep,comprovativo_sinal,fatura_sinal,dua_retoma,ficha_avaliacao_validada,iuc_retoma,contrato_cv,contrato';
 const ctr=(L,min)=>L.length>8&&L.every(x=>x.r>=min);
 const CNT=Object.values(contrastes).flatMap(o=>Object.values(o));
 const ok={
  'sem retoma e sem financiamento (PP): pedem-se os 5 documentos do cliente, o sinal (comprovativo e fatura) e o contrato (por assinar e assinado), 9, com os nomes do Bizagi; sem DUA, ficha validada nem documentos do financiamento; o resumo diz «0 de 9» e o que falta; «Descarregar tudo» ligado (há emitidos)':T.ini.res==='0 de 9 documentos carregados'&&T.ini.falta.includes('Faltam: '+NOMES9+'.')&&/Os da retoma só aparecem se o negócio tiver retoma/.test(T.ini.falta)&&/os do financiamento só aparecem com financiamento interno ou externo/.test(T.ini.falta)&&T.ini.linhas.join()===LIN9&&T.ini.tudoOff===false&&T.ini.grupos.join()==='Fichas e documentos emitidos,Cliente,Sinal,Contrato'&&T.ini.reg,
  'cada linha diz o nome do ficheiro no zip só quando é diferente do que se lê (a PEP assinada e, nos emitidos, a folha de negócio = «Ficha Gestão» e a declaração PEP); os outros não repetem o nome':T.iniCartao.zip===''&&T.iniEmit.join('|')==='folha_negocio,No zip: Ficha Gestão.pdf|declaracao_pep,No zip: Declaração Pessoa Politicamente Exposta (PEP).pdf'&&T.apagou.linha.zip==='No zip: Declaração Pessoa Politicamente Exposta (PEP) - Assinada.pdf'&&T.prazos.contrato.zip==='',
  'cartão de cidadão: duas fotografias grandes viram um só PDF pequeno (frente e verso na mesma folha), e só esse PDF fica guardado':T.cartao.objetos===1&&T.cartao.linhas.length===1&&T.cartao.linhas[0].t==='cartao_cidadao'&&T.cartao.linhas[0].pag===1&&T.cartao.linhas[0].neg===1&&T.cartao.linhas[0].nome==='Cartão Cidadão.pdf'&&T.cartao.pdf==='%PDF-'&&T.cartao.imagens.join()==='2'&&T.cartao.tamanho<=400*1024&&T.cartao.tamanho<T.cartao.entrada/4&&T.cartao.linhas[0].tam===T.cartao.tamanho,
  'o ficheiro vai para a pasta do negócio e o PDF tem título e produtor da plataforma':/^1\/cartao_cidadao-\d{8}-\d{6}-[a-z0-9]+\.pdf$/.test(T.cartao.caminho)&&T.cartao.meta.titulo==='Cartão Cidadão'&&T.cartao.meta.produtor==='Bimby Motorrad'&&T.cartao.meta.kw==='bimby-cartao-2',
  'depois de carregar: a linha fica marcada com tamanho, páginas, data e prazo; o resumo passa a «1 de 9»; mensagem para leitor de ecrã e aviso no ecrã':T.cartao.linha.tem&&T.cartao.linha.sub[0].includes('1 página')&&/KB/.test(T.cartao.linha.sub[0])&&/apaga-se a/.test(T.cartao.linha.sub[0])&&T.cartao.resumo.res==='1 de 9 documentos carregados'&&T.cartao.resumo.tudoOff===false&&/Cartão Cidadão guardado/.test(T.cartao.msg)&&T.cartao.resumo.msg===T.cartao.msg&&!!T.cartao.toast&&/guardado/.test(T.cartao.toast.txt),
  'abrir mostra o PDF guardado num separador e descarregar dá «Cartão Cidadão - Nome do cliente.pdf» (o nome do Bizagi), iguais ao guardado':T.abrir.modo==='aberto'&&T.abrir.igual&&T.baixar.nome==='Cartão Cidadão - '+NOME1+'.pdf'&&T.baixar.igual,
  'carta de condução: a frente sozinha fica numa folha; «Juntar páginas» põe o verso na ranhura livre da mesma folha; mais uma fotografia vai para folha nova; o anterior sai sempre depois do novo':T.carta1.imagens.join()==='1'&&T.carta1.meta.kw==='bimby-cartao-1'&&T.carta2.imagens.join()==='2'&&T.carta2.meta.n===1&&T.carta2.meta.kw==='bimby-cartao-2'&&T.carta2.docs===1&&T.carta2.antigoSaiu&&T.carta3.meta.n===2&&T.carta3.imagens.join()==='2,1'&&T.carta3.docs===1&&T.carta3.linha.sub[0].includes('2 páginas'),
  '«Substituir» troca o documento por um novo (frente e verso) e apaga o anterior; no Storage fica um objeto por documento':T.cartaSubst.imagens.join()==='2'&&T.cartaSubst.docs===1&&T.cartaSubst.antigoSaiu&&T.cartaSubst.novo&&T.cartaSubst.objetos===2,
  'PDF pequeno fica exatamente como veio; PDF grande (digitalização) é reduzido e mantém as páginas; juntar PDFs soma as páginas':T.pdfPequeno.igual&&T.pdfPequeno.pag===2&&T.pdfGrande.saida<T.pdfGrande.entrada*0.8&&T.pdfGrande.pag===2&&T.pdfGrande.paginasPdf===2&&T.pdfGrande.docs===1&&T.pdfGrande.objetos===3&&T.pdfJuntar.pag===4&&T.pdfJuntar.paginasPdf===4,
  'contrato: o PDF fica tal como veio (nunca é reduzido), não tem prazo e a linha não fala em apagar':T.contrato.igual&&T.contrato.expira===null&&T.contrato.linha.tem&&!/apaga-se/.test(T.contrato.linha.sub.join(' '))&&T.contrato.linha.titulo==='Contrato Compra e Venda - Assinado'&&T.contrato.resumo==='4 de 9 documentos carregados',
  'recusas: misto, dois PDF, texto, nove fotografias, PDF protegido e imagem partida dão erro claro (role=alert) e não guardam nada':['misto','dois pdf','texto','nove fotos','protegido','imagem partida'].every(k=>T.recusas[k]&&T.recusas[k].obj===0&&T.recusas[k].docs===0&&T.recusas[k].posts===0&&T.recusas[k].role==='alert'&&T.recusas[k].erro)&&/só fotografias ou só um PDF/.test(T.recusas.misto.erro)&&/um PDF de cada vez/.test(T.recusas['dois pdf'].erro)&&/Só aceito fotografias/.test(T.recusas.texto.erro)&&/No máximo 8/.test(T.recusas['nove fotos'].erro)&&/palavra-passe/.test(T.recusas.protegido.erro)&&/Não consegui ler/.test(T.recusas['imagem partida'].erro),
  'Storage em baixo: o erro aparece, não fica ficheiro nem registo novo e o documento que já existia continua':T.recusas['storage em baixo'].manteve&&T.recusas['storage em baixo'].obj===0&&T.recusas['storage em baixo'].docs===0&&!!T.recusas['storage em baixo'].erro&&T.recusas['storage em baixo'].role==='alert',
  'registo recusado depois de o ficheiro subir: o ficheiro é apagado (não fica lixo) e há erro':T.recusas['registo recusado'].apagou>=1&&T.recusas['registo recusado'].obj===0&&T.recusas['registo recusado'].docs===0&&!!T.recusas['registo recusado'].erro&&T.recusas['registo recusado'].posts===1,
  'depois de um erro, carregar outra vez funciona e o erro desaparece':T.depoisDoErro.pep&&!T.depoisDoErro.erro,
  'apagar pede confirmação que nomeia o documento (botão «Manter para apagar», com o foco em «Cancelar»); «Cancelar» e um clique rápido não apagam; manter o botão premido tira o ficheiro e o registo':/Apagar «Declaração PEP - Assinada»/.test(T.confirma.msg)&&T.confirma.btn==='Manter para apagar'&&T.confirma.foco==='cf-nao'&&T.cancelou.docs&&T.cancelou.obj&&T.rapido.aberta&&T.rapido.docs&&!T.apagou.docs&&!T.apagou.obj&&T.apagou.linha&&!T.apagou.linha.tem&&/apagad[oa]/.test(T.apagou.msg),
  '«Descarregar tudo»: zip «Nome do cliente.zip» com a pasta do cliente e cada documento com o nome do Bizagi (acentos e espaços incluídos), carregados e emitidos (a folha é a «Ficha Gestão»), válido (CRC e leitor externo que lê os nomes com acentos), com data de hoje':T.zip.nome===NOME1+'.zip'&&T.zip.nomes.join()===['Cartão Cidadão','Carta Condução','Comprovativo Morada','Comprovativo Pagamento Sinal','Fatura Sinal','Contrato Compra e Venda','Contrato Compra e Venda - Assinado','Ficha Gestão','Declaração Pessoa Politicamente Exposta (PEP)'].map(n=>NOME1+'/'+n+'.pdf').join()&&T.zip.crc&&T.zip.pdf&&T.zip.utf8&&T.zip.metodo.every(m=>m===0)&&T.zip.data&&T.zip.dataLocal&&T.zip.py[0]==='None'&&T.zip.py[1]===T.zip.nomes.join('|')&&T.zip.igualCartao&&T.zip.igualFolha&&T.zip.igualPep,
  'sinal e contrato por assinar (tipos novos, o servidor aceita-os sem SQL): o comprovativo (fotografia) vira PDF; a fatura e o contrato por assinar (PDF) ficam tal como vieram; guardam-se com o nome do Bizagi e, ao contrário do contrato assinado, têm prazo':T.novosTipos.sinal.pdf&&T.novosTipos.sinal.pag===1&&T.novosTipos.sinal.nome==='Comprovativo Pagamento Sinal.pdf'&&T.novosTipos.sinal.expira&&T.novosTipos.fatura.igual&&T.novosTipos.fatura.nome==='Fatura Sinal.pdf'&&T.novosTipos.fatura.expira&&T.novosTipos.cv.igual&&T.novosTipos.cv.nome==='Contrato Compra e Venda.pdf'&&T.novosTipos.cv.expira&&T.novosTipos.linhas.cv.tem&&/apaga-se a/.test(T.novosTipos.linhas.cv.sub.join(' '))&&T.novosTipos.linhas.ass.tem&&!/apaga-se/.test(T.novosTipos.linhas.ass.sub.join(' '))&&T.novosTipos.resumo==='7 de 9 documentos carregados',
  'o chefe descarrega a pasta mas NÃO começa os 6 meses (só o vendedor do negócio); a mensagem explica':T.zip.rpc===0&&T.zip.exportados===0&&/só começam quando o vendedor do negócio descarregar/.test(T.zip.msg),
  'com retoma: o DUA, a ficha de avaliação validada e o IUC da retoma aparecem (grupo Retoma) e o resumo passa a 12; o DUA (folha A4) junta as duas fotografias num só PDF, uma por folha':T.retomaSim.resumo.res==='0 de 12 documentos carregados'&&T.retomaSim.resumo.linhas.join()===LIN12&&T.retomaSim.resumo.grupos.join()==='Fichas e documentos emitidos,Cliente,Sinal,Retoma,Contrato'&&T.retomaSim.dua&&T.retomaSim.iuc&&!/Os da retoma só aparecem/.test(T.retomaSim.resumo.falta)&&/Ficha Avaliação Retoma - Validada/.test(T.retomaSim.resumo.falta)&&/os do financiamento só aparecem/i.test(T.retomaSim.resumo.falta)&&T.retomaDua.pag===2&&T.retomaDua.imagens.join()==='1,1'&&T.retomaDua.resumo==='1 de 12 documentos carregados',
  'retoma passa a Não: o IUC e a ficha validada (sem ficheiro) desaparecem, o DUA já carregado continua à vista mas deixa de contar, e o resumo volta a 9':T.retomaNao.resumo.res==='0 de 9 documentos carregados'&&T.retomaNao.iuc===null&&!!T.retomaNao.dua&&T.retomaNao.dua.tem&&T.retomaNao.resumo.linhas.includes('dua_retoma')&&!T.retomaNao.resumo.linhas.includes('iuc_retoma')&&!T.retomaNao.resumo.linhas.includes('ficha_avaliacao_validada'),
  'financiamento: só com financiamento interno (Fint) ou externo (Fext) pedem a cotação, a checklist, o IBAN, o IRS e os recibos (grupo Financiamento, 14 documentos); com PP ou sem financiamento não; com retoma e financiamento são 17':/ de 9 documentos/.test(T.fin.pp.res)&&!T.fin.pp.grupos.includes('Financiamento')&&/os do financiamento só aparecem/i.test(T.fin.pp.falta)&&[T.fin.int,T.fin.ext].every(x=>/ de 14 documentos/.test(x.res)&&x.grupos.join()==='Fichas e documentos emitidos,Cliente,Sinal,Financiamento,Contrato'&&x.linhas.join()===LIN14&&!/os do financiamento só aparecem/i.test(x.falta)&&/os da retoma só aparecem/i.test(x.falta)&&/Cotação Financiamento, Checklist Financiamento, Comprovativo IBAN, IRS, Declaração Rendimento Últimos 3 meses \(recibos\)/.test(x.falta))&&/ de 9 documentos/.test(T.fin.vazio.res)&&!T.fin.vazio.grupos.includes('Financiamento')&&/ de 17 documentos/.test(T.fin.retoma.res)&&T.fin.retoma.grupos.join()==='Fichas e documentos emitidos,Cliente,Sinal,Retoma,Financiamento,Contrato'&&T.fin.retoma.linhas.length===17&&!/só aparecem/.test(T.fin.retoma.falta),
  'documentos emitidos pedidos conforme o negócio: ficha de avaliação com retoma, acordo de venda na usada, folha de negócio na mota nova, e a declaração PEP em todos':T.emitRetoma.join()==='folha_negocio,ficha_avaliacao,declaracao_pep'&&T.emitUsada.join()==='acordo_venda,declaracao_pep'&&T.emitNova.join()==='folha_negocio,declaracao_pep',
  'prazos: aviso (⚠️, a cor de aviso) quando faltam 30 dias ou menos e ninguém descarregou a pasta; com a pasta descarregada ou longe, só a data; o contrato não fala em prazo':!!T.prazos.aviso&&T.prazos.aviso.sub.length===2&&/descarrega a pasta antes/.test(T.prazos.aviso.sub[1])&&/⚠️/.test(T.prazos.aviso.sub[1])&&T.prazos.avisoCor!==null&&T.prazos.exportado.sub.length===1&&/pasta descarregada a/.test(T.prazos.exportado.sub[0])&&/apaga-se a/.test(T.prazos.exportado.sub[0])&&T.prazos.longe.sub.length===1&&!/descarrega a pasta antes/.test(T.prazos.longe.sub.join())&&T.prazos.contrato.sub.length===1&&!/apaga-se/.test(T.prazos.contrato.sub[0]),
  'limpeza pelo chefe: o que passou o prazo e o ficheiro sem registo apagam-se pela API do Storage, a lista de apagados vai ao servidor, e só uma vez por hora':T.limpeza.para===1&&T.limpeza.apagados.length===1&&T.limpeza.apagados[0].join()==='60'&&!T.limpeza.objVelho&&!T.limpeza.orfao&&!T.limpeza.linhaVelha&&T.limpeza.dels===2&&T.limpezaDuas.para===1,
  'negócio novo: só a ficha de margem e o aviso para gravar primeiro; sem «Descarregar tudo», sem campos de ficheiro e sem pedidos aos documentos':T.novo.ficha&&/Grava o negócio/.test(T.novo.nota)&&!T.novo.tudo&&T.novo.ficheiros===0&&T.novo.pedidos===0,
  'sem o SQL: aviso claro com o nome do ficheiro, sem botões de carregar, e a ficha de margem continua':/Falta correr o SQL "2026-12-18_documentos_carregados"/.test(T.semSql.resumo.aviso)&&T.semSql.inputs===0&&T.semSql.ficha,
  'nomes seguros: sem barras, sem «..», sem nomes reservados do Windows, sem setas de direção, sem pontos finais, até 80 letras, acentos mantêm-se':!/[\\/]/.test(T.unid.nomes.barra)&&T.unid.nomes.ponto===''&&T.unid.nomes.pontos2===''&&T.unid.nomes.reservado==='_CON'&&T.unid.nomes.com1==='_com1.txt'&&T.unid.nomes.finais==='Rui Teste'&&!/\u202e/.test(T.unid.nomes.bidi)&&T.unid.nomes.longo===80&&T.unid.nomes.vazio===''&&T.unid.nomes.acentos==='João Conceição d’Ávila'&&T.unid.nomes.ctrl==='A B C'&&!/[<>:"|?*]/.test(T.unid.nomes.aspas)&&T.unid.nomes.nulo===''&&T.unid.nomeFicheiro[0]==='cartao-cidadao - Ana Maria.pdf'&&T.unid.nomeFicheiro[1]==='pep.pdf',
  'tamanhos à portuguesa e zip com a data e a hora certas (e sem data fica a zero como antes, para o XLSX não mudar)':T.unid.tam.join()==='0 B,1023 B,2 KB,1,5 MB'&&T.unid.dos.tm1===T.unid.esperado.tm&&T.unid.dos.dt1===T.unid.esperado.dt&&T.unid.semData.join()==='0,0',
  'o ecrã redesenha-se com o seletor aberto e a escolha não se perde (há um só campo de ficheiro, fora do ecrã que se redesenha)':T.redesenho.docs.join()==='cartao_cidadao'&&T.redesenho.pdf.join()==='2'&&T.redesenho.campos===1,
  'fotografia de telemóvel com a rotação no EXIF sai em pé (folha A4 vertical); sem EXIF, a mesma fotografia deitada sai numa folha deitada':T.exif.comExif.w<T.exif.comExif.h&&T.exif.semExif.w>T.exif.semExif.h,
  'fotografia de 12 MP (4032×3024) fica num PDF pequeno (até 250 KB) e depressa':T.mp12.saida<=250*1024&&T.mp12.saida<T.mp12.entrada/10&&T.mp12.ms<25000&&T.mp12.pag===1,
  'mudar de negócio durante o carregamento: o outro não herda «a guardar…» nem a mensagem, o documento fica no negócio certo, e só um carregamento de cada vez (os botões desligam e um segundo clique não abre o seletor)':!!T.durante.ocupadoAqui&&T.durante.ocupadoAqui.sub.some(x=>/A comprimir|A guardar/.test(x))&&T.durante.trava===true&&T.durante.segundo==='recusado'&&!T.durante.outro.sub.some(x=>/A comprimir|A guardar/.test(x))&&T.durante.msgOutro===''&&T.durante.fim.docs.length===1&&T.durante.fim.docs[0].cam==='1'&&T.durante.fim.docs[0].n===1&&T.durante.fim.docs[0].pag===1&&T.durante.fim.msgOutro===''&&T.durante.outro.escolher.every(x=>x.endsWith('!')),
  'vendedor do negócio: carrega, vê o resumo e as ações; descarregar a pasta começa os 6 meses (o servidor marca) e a linha mostra «pasta descarregada a…»':T.vIni.cartao.escolher.join()==='novo'&&T.vCartao.docs.join()==='cartao_cidadao:v1'&&T.vCartao.exportado===null&&T.vZip.rpc.length===1&&T.vZip.rpc[0][0].p_negocio===1&&T.vZip.rpc[0][1]==='v1'&&T.vZip.exportado&&T.vZip.seisMeses&&/apagam-se daqui a 6 meses/.test(T.vZip.msg)&&/pasta descarregada a/.test(T.vZip.linha.sub[0])&&T.vZip.nome===NOME1+'.zip'&&T.vZip.nomes.join()===['Cartão Cidadão','Ficha Gestão'].map(n=>NOME1+'/'+n+'.pdf').join(),
  'vendedor que não é o do negócio: só vê/abre, nunca carrega nem apaga; e o vendedor nunca corre a limpeza':T.vAlheio.inputs===0&&T.vAlheio.apagar===0&&T.vAlheio.abrir>=1&&T.vLimpa===0,
  'teclado: o botão de carregar é um botão com nome acessível, fica focável com anel visível e abre o seletor com Enter e com Espaço (o campo de ficheiro está fora do ecrã que se redesenha)':/Carregar Declaração PEP - Assinada/.test(T.teclado.rotulo)&&T.teclado.tag==='BUTTON'&&T.teclado.tipo==='button'&&T.teclado.sr&&!T.teclado.campoDentroDoEcra&&T.tecladoFoco.foco&&T.tecladoFoco.anel!=='none'&&T.tecladoEnter.docs.join()==='pep'&&T.tecladoEspaco.docs.join()==='pep,comprovativo_morada',
  'escuro e claro: textos e botões do tópico com contraste de pelo menos 4,5:1 (vazio, com erro e com retoma)':CNT.length===6&&CNT.every(L=>L.length>8&&Math.min.apply(null,L.map(x=>x.r))>=4.5),
  'telemóvel (390 px): sem scroll de lado, linhas dentro do cartão, letra de pelo menos 11 px, botões com área de toque de 44 px (o de carregar também)':Object.values(T.movel).every(r=>r.larg&&r.contLarg&&r.dentro&&r.coarse&&r.letra.min>=11&&r.textoLongo&&r.hitBtn==='44px'&&r.carregar&&r.hitLabel==='44px'),
  'Hoje do vendedor no telemóvel: botão «Fotografar um documento» (área de toque de 44 px); não aparece no computador nem ao chefe a ver o Hoje de um vendedor':T.foto.semPc&&T.foto.semChefe&&!!T.foto.botao&&T.foto.botao.txt==='Fotografar um documento'&&T.foto.botao.h>=44,
  'fotografar: não escolhe negócio por ele e só mostra as Carteiras e os Retail deste mês do próprio vendedor; sem negócio não há câmara':T.foto.aberto.neg===''&&T.foto.aberto.negs.slice().sort().join()==='2,7'&&T.foto.aberto.botoes.length===0,
  'fotografar: escolhido o negócio, propõe o primeiro documento em falta, com os da retoma e sem os do financiamento':T.foto.escolhido.tipo==='cartao_cidadao'&&T.foto.escolhido.tipos.includes('dua_retoma')&&!T.foto.escolhido.tipos.includes('irs')&&T.foto.escolhido.botoes.join()==='novo'&&!T.foto.escolhido.largo&&T.foto.escolhido.baixo===0,
  'fotografar: abre logo a câmara de trás (uma fotografia de cada vez) e o PDF vai para o negócio escolhido, gravado pelo vendedor':T.foto.campo.id==='docn-foto'&&T.foto.campo.cap==='environment'&&T.foto.campo.acc==='image/*'&&!T.foto.campo.varios&&T.foto.docs1.join()==='2:cartao_cidadao:v1:1'&&/Cartão Cidadão guardado/.test(T.foto.toast)&&T.foto.frente.tipo==='cartao_cidadao'&&T.foto.frente.marcados.join()==='cartao_cidadao'&&/Cartão Cidadão guardado/.test(T.foto.frente.ok)&&T.foto.frente.botoes.join()==='juntar,subst',
  'fotografar: «Juntar foto» põe o verso na mesma folha e continua a haver um só ficheiro':T.foto.docs2.join()==='2:cartao_cidadao:1'&&T.foto.imagens==='2'&&T.foto.objetos===1,
  'fotografar: mudar de documento ou de negócio limpa a mensagem; um erro aparece no cartão e não grava nada':T.foto.outro.tipo==='carta_conducao'&&!/guardado/.test(T.foto.outro.ok)&&T.foto.outro.botoes.join()==='novo'&&!!T.foto.falha.erro&&T.foto.docsFalha===1&&T.foto.mudou.neg==='7'&&T.foto.mudou.tipo==='cartao_cidadao'&&T.foto.mudou.marcados.length===0&&!T.foto.mudou.erro&&T.foto.fechado,
  'fotografar: ao escolher um negócio volta a ler o que ele já tem (carregado noutro aparelho)':T.foto.relido.neg==='7'&&T.foto.relido.marcados.join()==='cartao_cidadao'&&T.foto.relido.tipo!=='cartao_cidadao'&&T.foto.relido.botoes.join()==='novo',
  'as amostras mal construídas reproduzem o problema no pdf-lib: o erro «traverse is not a function», zero páginas, e 1 de 3':/traverse is not a function/.test(String(T.mau.amostras[0]))&&T.mau.amostras[1]===0&&T.mau.amostras[2]===1,
  'um PDF com o índice mal escrito entra no «Contrato Compra e Venda - Assinado»: guardado tal e qual, 2 páginas, sem erro (e o mesmo num documento que se reduz, se for pequeno)':T.mau.contrato.igual&&T.mau.contrato.pag===2&&!T.mau.contrato.erro&&T.mau.pequeno.igual&&T.mau.pequeno.pag===2&&!T.mau.pequeno.erro,
  'índice que o pdf-lib lê a zero ou pela metade: contam-se as páginas certas (1 e 3) e o ficheiro zero fica como veio':T.mau.semNada.igual&&T.mau.semNada.pag===1&&!T.mau.semNada.erro&&T.mau.parcial.pag===3&&!T.mau.parcial.erro,
  'juntar a um PDF com o índice pela metade não deita nenhuma página fora (3 + 1 = 4)':T.mau.parcialJuntar.pag===4&&T.mau.parcialJuntar.lidas===4&&!T.mau.parcialJuntar.erro,
  'mal construído e grande num documento que se reduz: fica mais pequeno e o resultado já se lê bem (2 páginas)':/traverse is not a function/.test(String(T.mau.grande.amostra))&&T.mau.grande.entrada>350*1024&&T.mau.grande.saida>0&&T.mau.grande.saida<T.mau.grande.entrada*0.8&&T.mau.grande.pag===2&&T.mau.grande.lidas===2&&!T.mau.grande.erro,
  'juntar com um PDF mal construído: uma fotografia ao contrato (2 + 1) e o PDF mal construído a uma fatura boa (1 + 2), o resultado lê-se bem':T.mau.juntarFoto.pag===3&&T.mau.juntarFoto.lidas===3&&!T.mau.juntarFoto.erro&&T.mau.juntarMau.pag===3&&T.mau.juntarMau.lidas===3&&!T.mau.juntarMau.erro,
  'um ficheiro que não é PDF nenhum: mensagem clara em português (nunca o erro técnico) e nada guardado':T.mau.lixo.erro==='Não consegui abrir este PDF. Confirma que não está danificado.'&&!T.mau.lixo.guardado,
  'sem erros JS nem janelas do browser':erros.length===0&&dialogos.length===0};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 console.log(f?`FALHOU (${f})`:'Documentos do negócio corretos');await b.close();srv.close();process.exit(f?1:0);})();
