// Ver o negócio por tópicos e fundo do ecrã (18/12/2026). Pedido do chefe (com duas capturas): «olha o bug que acontece quando vais tudo para baixo»; o ecrã de
// ver o negócio (sem editar) «também podia ter o novo design»; e «não tem lá o tópico de documentos para inserir os documentos, só quando clico em editar».
// Verifica: (1) o erro do fundo: com a página mais alta do que o ecrã (um texto só para leitores de ecrã posicionado sem referência esticava a página), o salto do
// índice empurrava a plataforma inteira para cima e deixava um vazio por baixo; agora a página nunca se mexe, no editar e no ver, a vários tamanhos e no telemóvel;
// (2) o ecrã de ver tem os mesmos tópicos e índice do editar, mostra todos os valores que o antigo mostrava (nada se perde, nada se repete), escapa o que vem escrito,
// não tem campos para editar e continua com comentários, comissão, avisos, fichas, copiar, editar e apagar; (3) o tópico Documentos vive no ecrã de ver: o chefe e o
// vendedor do negócio carregam, abrem, descarregam e apagam sem carregar em Editar; os outros vendedores não os vêem mas ficam com a ficha de margem (a secretaria, o financeiro e o assessor não abrem este ecrã); (4) telemóvel e
// escuro legíveis, teclado e sem erros. Dados fictícios.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PDFLib=require(path.join(RAIZ,'vendor/pdf-lib.min.js'));
const PORTA=+process.env.PORTA||8803;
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
const NOME_LONGO='Cliente Com Um Nome Extremamente Comprido Para Partir Qualquer Cabeçalho Teste Silva';
// o que vem escrito pelas pessoas nunca pode virar marcação (a nota do chefe incluída)
const MAU='<img src=x onerror="window.__xss=1">';
const base=()=>[
  R(1,'Quente',{id_cliente:NOME1,contacto:'912 345 678',email:'joaquim@exemplo.pt',nif:'123456789',morada:'Rua de Teste 10',local:'3800-100',cc:'12345678 9ZZ1',profile:'Particular',origin:'Lead',lead_webapp:'L-1001',campanha:'P6 08/26',fin:'PP',obs:'Quer ver a cor azul',obs_gestor:'Nota privada do chefe',flag_rgpd:true}),
  R(2,'Carteira',{id_cliente:'Maria Retoma Teste',contacto:'+351 931 000 222',retoma:'Sim',retoma_modelo:'Honda NC750X',retoma_mat:'11-AA-22',retoma_ano:'2019',retoma_kms:'31000',retoma_cor:'Cinza',retoma_valor:6000,retoma_valor_comercio:5200,sinal:500,sinal_forma:'MB',col_198:dias(-5)}),
  R(3,'Retail',{id_cliente:'Rui Usada Teste',type:'MU',stock_id:31,mat:'AA-11-BB',col_298:dias(-2)}),
  R(4,'Perdido',{id_cliente:'Paula Perdida Teste',motivo_perda:'Preço',recontactar_em:dias(150),alert_date:null}),
  R(5,'Quente',{id_cliente:'Cliente do Vendedor Dois',vendedor_id:'v2'}),
  R(6,'Frio',{id_cliente:NOME_LONGO,model:'R 1250 GS Adventure Triple Black Edition Muito Longo',version:'Especial'}),
  R(8,'Adiado',{id_cliente:'Nuno Adiado Teste',recontactar_em:dias(60),alert_date:null}),
  R(7,'Quente',{id_cliente:MAU+'Cliente Mau',contacto:'912 000 111',email:'a"b@exemplo.pt',morada:'<b>negrito</b> & <i>itálico</i>',obs:'<script>window.__xss=2</script>linha',obs_gestor:'<svg onload="window.__xss=3">',retoma:'Sim',retoma_modelo:'"><svg onload="window.__xss=4">',model:'R 1300 GS<img src=x onerror="window.__xss=5">',version:'Trophy'})];
const est={};
const zerar=()=>{Object.assign(est,{recs:base(),docs:[],emit:[],obj:new Map(),emitObj:new Map(),rpc:[],escritas:[],nextId:1,nextEmit:100,falhas:{}});};zerar();
const maisMeses=(d,n)=>{const x=new Date(d);x.setMonth(x.getMonth()+n);return x;};
const VEEM_TUDO=['c1'];
const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  const corpo=()=>{try{return JSON.parse(r.request().postData()||'{}');}catch(e){return {};}};
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  const sm=u.match(/storage\/v1\/object\/(authenticated\/)?(negocio-carregados|negocio-documentos)\/(.+)$/);
  if(sm){const [,aut,bucket,cam]=sm;const mapa=bucket==='negocio-carregados'?est.obj:est.emitObj;
    if(m==='GET'){if(!mapa.has(cam))return json({statusCode:'404',error:'not_found',message:'Object not found'},404);return r.fulfill({status:200,contentType:'application/pdf',body:mapa.get(cam)});}
    if(m==='POST'){if(mapa.has(cam))return json({statusCode:'409',error:'Duplicate',message:'The resource already exists'},409);mapa.set(cam,r.request().postDataBuffer());return json({Key:bucket+'/'+cam});}
    if(m==='DELETE'){mapa.delete(cam);return json({message:'Successfully deleted'});}}
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control'){if(m==='GET')return json(VEEM_TUDO.includes(quem)?est.recs:est.recs.filter(x=>x.vendedor_id===quem));
    const b=corpo();est.escritas.push([m,u,b]);return json([b]);}
  if(t==='documentos_emitidos'&&m==='GET'){const nid=(u.match(/negocio_id=eq\.(\d+)/)||[])[1],tp=(u.match(/tipo=eq\.([a-z_]+)/)||[])[1];return json(est.emit.filter(x=>String(x.negocio_id)===nid&&(!tp||x.tipo===tp)).sort((a,c)=>c.criado_em.localeCompare(a.criado_em)||c.id-a.id));}   // o pedido real vem do mais recente para o mais antigo (order=criado_em.desc)
  if(t==='documentos_emitidos'&&m==='POST'){const b=corpo();const row={id:est.nextEmit++,negocio_id:b.negocio_id,tipo:b.tipo,caminho:b.caminho,nome:b.nome,criado_em:new Date().toISOString(),criado_por:quem};est.emit.push(row);return json([row],201);}
  if(t==='documentos_carregados'){
    if(m==='GET'){const nid=(u.match(/negocio_id=eq\.(\d+)/)||[])[1];return json(est.docs.filter(x=>String(x.negocio_id)===nid).sort((a,c)=>c.criado_em.localeCompare(a.criado_em)||c.id-a.id));}
    if(m==='POST'){const b=corpo(),agora=new Date();const row={id:est.nextId++,negocio_id:b.negocio_id,tipo:b.tipo,caminho:b.caminho,nome:b.nome,tamanho:b.tamanho,paginas:b.paginas,criado_em:agora.toISOString(),criado_por:quem,exportado_em:null,expira_em:b.tipo==='contrato'?null:maisMeses(agora,12).toISOString()};
      est.docs.push(row);return json([row],201);}
    if(m==='DELETE'){const id=(u.match(/id=eq\.(\d+)/)||[])[1];est.docs=est.docs.filter(x=>String(x.id)!==id);return r.fulfill({status:204,body:''});}}
  if(u.includes('/rpc/documentos_marcar_exportado')){const b=corpo();est.rpc.push(['marcar',b,quem]);return r.fulfill({status:200,contentType:'application/json',body:'null'});}
  if(u.includes('/rpc/documentos_para_apagar'))return json([]);
  if(t==='stock_usadas'||t==='stock_usadas_publico')return json([{id:31,modelo:'F 900 R',matricula:'AA-11-BB',categoria:'usada',estado:'Disponível',data_rececao:dias(-30),valor_entrada:7000,valor_anunciado:8500,created_at:new Date().toISOString(),updated_at:new Date().toISOString()}]);
  return json([]);};
const pdfTexto=async(n,titulo)=>{const d=await PDFLib.PDFDocument.create();const f=await d.embedFont(PDFLib.StandardFonts.Helvetica);for(let i=1;i<=n;i++){const pg=d.addPage([595,842]);pg.drawText(`${titulo||'Documento de teste'} (página ${i} de ${n})`,{x:60,y:760,size:16,font:f});}return Buffer.from(await d.save());};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[],dialogos=[];const T={};
 const abrir=async(quem,o)=>{o=o||{};const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1440,height:900},colorScheme:o.tema==='escuro'?'dark':'light',acceptDownloads:true},o.movel?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{},o.reduzir?{reducedMotion:'reduce'}:{}));
  await ctx.addInitScript(([t,tm])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);}catch(e){}},[jwt(quem),o.tema||'claro']);
  await ctx.addInitScript(()=>{const o=URL.createObjectURL.bind(URL);URL.createObjectURL=bl=>{if(bl&&bl.type==='application/pdf')window.__ultimoPdf=bl;return o(bl);};});   // guarda o último PDF entregue à janela (o Chromium da CI não tem leitor de PDF e descarrega-o em vez de o mostrar)
  await ctx.addInitScript(()=>{const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__ultimoNome=this.download;return c.apply(this,arguments);};});   // o nome com que se descarrega: o Chromium de Linux (locale POSIX) troca nomes com acentos por «download» no ficheiro, no Windows não, por isso mede-se o nome pedido à ligação
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));p.on('dialog',d=>{dialogos.push(d.message());d.dismiss().catch(()=>{});});
  await p.goto(`http://localhost:${PORTA}/`);
  await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&S.screen&&S.screen!=='loading',null,{timeout:30000}).catch(()=>{});await p.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});await p.waitForTimeout(1200);return {ctx,p};};
 // abre o ecrã de editar / de ver. O chefe e o vendedor do negócio carregam a lista de documentos: espera por ela
 // o botão vermelho das apagações só confirma se for mantido premido (~1 s)
 const segurar=async(p,sel,ms)=>{await p.hover(sel);await p.mouse.down();await p.waitForTimeout(ms||1350);await p.mouse.up();};
 const abrirEcra=async(p,ecra,id,dono)=>{await p.evaluate(([ecra,id])=>{const r=S.records.find(x=>x.id===id);S.fmNeg=null;S.formCompleto=false;S.docn={};S.docnEst={};S.docsEmit={};S.docnMsg='';S.confirmDelete=false;
     setState(ecra==='edit'?{selected:r,form:recordToForm(r),screen:'edit',error:''}:{selected:r,screen:'detail',error:''});},[ecra,id]);
   if(dono!==false&&await p.evaluate(()=>!!document.querySelector('#ne-t-docs [data-action="docn-tudo"]'))){await p.waitForFunction(id=>S.docn&&S.docn[String(id)]&&S.docn[String(id)].t,id,{timeout:15000}).catch(()=>{});
     await p.waitForFunction(id=>{const r=S.selected;return !r||DOCN_EMIT.every(e=>!e.ok(r)||!!(S.docsEmit||{})[docChave(id,e.t)]);},id,{timeout:15000}).catch(()=>{});}   // null = a carregar; só conta quando a lista veio
   await p.waitForTimeout(450);};
 const rolarFim=async p=>{await p.evaluate(()=>{document.querySelector('#app .content').scrollTop=1e6;});await p.waitForTimeout(250);};
 // «a página nunca se mexe»: nada rola fora da zona de conteúdo, o cabeçalho fica no sítio e o documento não é mais alto do que o ecrã
 const fundo=p=>p.evaluate(()=>{const d=document.documentElement,bd=document.body,a=document.getElementById('app'),l=document.querySelector('.app-layout'),m=document.querySelector('.main-panel'),hd=document.querySelector('#app .hdr');
   return {html:d.scrollTop,body:bd.scrollTop,app:a?a.scrollTop:0,lay:l?l.scrollTop:0,pnl:m?m.scrollTop:0,hdr:hd?Math.round(hd.getBoundingClientRect().top):0,sh:d.scrollHeight,ih:innerHeight,vv:window.visualViewport?Math.round(visualViewport.pageTop):0};});
 const fundoOk=f=>f.html===0&&f.body===0&&f.app===0&&f.lay===0&&f.pnl===0&&f.hdr===0&&f.vv===0&&f.sh<=f.ih+1;
 const percorrer=async(p,ecra,id,tag,falhas,cont)=>{await abrirEcra(p,ecra,id);const ixs=await p.$$eval('#app .ne-ix',L=>L.map(e=>e.dataset.t));const M=[['inicio',await fundo(p)]];
   for(const t of ixs){await p.click('#app .ne-ix[data-t="'+t+'"]');await p.waitForTimeout(150);M.push([t,await fundo(p)]);}
   await rolarFim(p);M.push(['fim',await fundo(p)]);
   await p.mouse.move(700,420);await p.mouse.wheel(0,5000);await p.waitForTimeout(250);M.push(['roda',await fundo(p)]);
   await p.keyboard.press('End');await p.waitForTimeout(250);M.push(['End',await fundo(p)]);
   await p.click('#app .ne-ix[data-t="'+ixs[ixs.length-1]+'"]');await p.waitForTimeout(220);await p.click('#app .ne-ix[data-t="'+ixs[0]+'"]');await p.waitForTimeout(220);M.push(['volta',await fundo(p)]);
   for(const [passo,f] of M){cont.n++;if(!fundoOk(f))falhas.push(tag+'/'+passo+': '+JSON.stringify(f));}return ixs;};
 const estrutura=p=>p.evaluate(()=>{const sec=[...document.querySelectorAll('#app .ne-top')];
   return {topicos:sec.map(s=>s.dataset.t),nav:[...document.querySelectorAll('#app .ne-ix')].map(x=>x.dataset.t),h2:sec.map(s=>s.querySelector('h2').textContent.trim()),h2ok:sec.every(s=>{const x=document.getElementById(s.getAttribute('aria-labelledby'));return !!x&&s.contains(x);}),
     campos:document.querySelectorAll('#app .ne [data-field]').length,antigo:document.querySelectorAll('#app .section-head,#app [data-action="toggle-section"],#app .detail-grid').length,
     ver:!!document.querySelector('#app .ne.ne-ver'),ordem:!!(document.querySelector('#app .ne-main').compareDocumentPosition(document.querySelector('#app .ne-idx'))&Node.DOCUMENT_POSITION_FOLLOWING)};});
 // o que o negócio tem escrito aparece, com o rótulo certo, no cartão certo; os extras aparecem todos com Sim/Não; nada repetido
 const completo=p=>p.evaluate(()=>{const r=S.selected,sem=[],dup=[];const rot=fd=>(NE_VER_LB[fd.k]||fd.l);
   const todos=[...document.querySelectorAll('#app .ne-f')].map(e=>[e.querySelector('.field-label').textContent.trim(),e.querySelector('.ne-val').textContent.trim(),(e.closest('.ne-top')||{dataset:{}}).dataset.t]);
   ALL_FIELDS.filter(fd=>fd.t!=='toggle'&&fd.k!=='status').forEach(fd=>{const v=r[fd.k];if(v==null||String(v).trim()==='')return;const achou=todos.filter(x=>x[0]===rot(fd));if(!achou.length)sem.push(fd.k);if(achou.length>1)dup.push(fd.k);});
   const extras=FIELD_GROUPS.find(g=>g.g==='Extras').fields,li=[...document.querySelectorAll('#app .ne-rt li')].map(e=>e.textContent.trim());
   const extrasOk=extras.length===li.length&&extras.every(fd=>li.includes(fd.l+' · '+(r[fd.k]?'Sim':'Não')));
   const vazios=[...document.querySelectorAll('#app .ne-val.vazio')].map(e=>e.textContent.trim());
   return {sem,dup,extrasOk,nExtras:li.length,nCampos:todos.length,vazios:vazios.every(x=>x==='—')&&vazios.length>0,valor:Object.fromEntries(todos.map(x=>[x[0],x[1]]))};});
 const letraMin=p=>p.evaluate(()=>{let min=99,onde='';const w=document.createTreeWalker(document.getElementById('app'),NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(!n.textContent.trim())continue;const e=n.parentElement;if(!e||e.closest('svg'))continue;if(!e.getClientRects().length)continue;
   const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')continue;const px=parseFloat(cs.fontSize);if(px<min){min=px;onde=(e.className||e.tagName)+': '+n.textContent.trim().slice(0,30);}}return {min,onde};});
 const contraste=p=>p.evaluate(()=>{
   const parse=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
   const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
   const mix=(t,bt)=>({r:t.r*t.a+bt.r*(1-t.a),g:t.g*t.a+bt.g*(1-t.a),b:t.b*t.a+bt.b*(1-t.a),a:1});
   const bgDe=el=>{const L=[];let e=el;while(e&&e.nodeType===1){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0)L.push(c);if(c&&c.a>=1)break;e=e.parentElement;}let base={r:255,g:255,b:255,a:1};const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>=1)base=root;for(let i=L.length-1;i>=0;i--)base=mix(L[i],base);return base;};
   const ratio=(a,bb)=>{const x=lum(a),y=lum(bb);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
   return [...document.querySelectorAll('#app .field-label,#app .ne-val,#app .ne-rt li,#app .ne-ix,#app .ne-top-t,#app .ne-hint,#app .ne-doc-t b,#app .ne-doc-t small,#app .fm-btn-neg,#app .ne-emit-ac .btn,#app .btn-copy,#app .ne-resumo .tag,#app .ne-tel .eot-tel,#app .ne-tel .wa-btn,#app .ne-resumo .eot-tel')].filter(e=>e.getClientRects().length).map(e=>{
     const cs=getComputedStyle(e);const bg=bgDe(e);let fg=parse(cs.color);if(fg.a<1)fg=mix(fg,bg);return {t:(e.className||e.tagName)+': '+(e.textContent||'').trim().slice(0,22),r:Math.round(ratio(fg,bg)*100)/100};});});
 const linhaDoc=(p,tipo)=>p.evaluate(tipo=>{const e=document.querySelector('#ne-t-docs [data-docn="'+tipo+'"]');if(!e)return null;return {tem:e.classList.contains('tem'),botoes:[...e.querySelectorAll('button')].map(x=>x.dataset.action),sub:[...e.querySelectorAll('.ne-doc-t small')].map(x=>x.textContent.replace(/\s+/g,' ').trim())};},tipo);
 const docsDoTopico=p=>p.evaluate(()=>{const q=s=>[...document.querySelectorAll('#ne-t-docs '+s)];const d=document.getElementById('ne-t-docs');
   return {existe:!!d,titulo:d?d.querySelector('h2').textContent.trim():null,linhas:q('[data-docn]').map(e=>e.dataset.docn),carregar:q('button[data-action="docn-escolher"]').length,
     emit:q('[data-docn-emit]').map(e=>e.dataset.docnEmit),fichas:q('[data-action="fm-negocio"]').length,folha:q('[data-action="folha-abrir"]').length,acordo:q('[data-action="acordo-abrir"]').length,avaliacao:q('[data-action="fichaav-abrir"]').length,
     tudo:q('[data-action="docn-tudo"]').length,tudoOff:q('[data-action="docn-tudo"]').length?q('[data-action="docn-tudo"]')[0].disabled:null,res:(q('.ne-docs-res b')[0]||{}).textContent||''};});
 // cada documento emitido (acordo, folha, avaliação) é UMA só zona no tópico Documentos: o botão que abre o painel e, havendo PDF guardado, o Abrir e o Descarregar na mesma caixa.
 // `titulos` junta o nome de cada linha do tópico (fichas, emitidos, carregados) para provar que nenhum documento aparece escrito duas vezes; `linhasEmit` são as linhas à parte do editar (no ver não há)
 const zonas=p=>p.evaluate(()=>{const d=document.getElementById('ne-t-docs');if(!d)return null;const limpa=s=>(s||'').replace(/\s+/g,' ').trim();
   const acao={acordo_venda:'acordo-abrir',folha_negocio:'folha-abrir',ficha_avaliacao:'fichaav-abrir',declaracao_pep:'pep-abrir'};const out={};
   Object.keys(acao).forEach(t=>{const L=[...d.querySelectorAll('[data-docn-emit="'+t+'"]')];const z=L[0];if(!z){out[t]=null;return;}const gerar=[...d.querySelectorAll('[data-action="'+acao[t]+'"]')];
     const ab=[...z.querySelectorAll('[data-action="doc-abrir"]')],bx=[...z.querySelectorAll('[data-action="docn-emit-baixar"]')];
     out[t]={n:L.length,tem:z.classList.contains('tem'),gerar:gerar.length,gerarDentro:gerar.length===1&&z.contains(gerar[0]),abrir:ab.length,baixar:bx.length,abrirDoc:ab[0]?ab[0].dataset.doc:'',baixarDoc:bx[0]?bx[0].dataset.doc:'',
       texto:limpa(z.querySelector('button').textContent),expandido:z.querySelector('button').getAttribute('aria-expanded'),nomes:[...z.querySelectorAll('.ne-emit-ac button')].map(b=>b.getAttribute('aria-label')),
       painelDepois:!!(z.nextElementSibling&&/^(ac|fn|fa|pep)-box$/.test(z.nextElementSibling.id))};});
   const linhas=[...d.querySelectorAll('.ne-docs > .ne-emit, .ne-docs > .ne-doc, .ne-docs > .fm-btn-neg')];
   const titulos=linhas.map(x=>x.matches('.ne-doc')?limpa(x.querySelector('.ne-doc-t b').textContent):limpa((x.matches('.ne-emit')?x.querySelector('button'):x).textContent).replace(/^[^A-Za-zÀ-ÿ0-9]+/,'').split(' · ')[0]);
   return {zonas:out,titulos,repetidos:titulos.filter((t,i)=>titulos.indexOf(t)!==i),linhasEmit:d.querySelectorAll('.ne-doc[data-docn-emit]').length,
     foraDaZona:[...d.querySelectorAll('[data-action="doc-abrir"],[data-action="docn-emit-baixar"]')].filter(b=>!b.closest('.ne-emit')&&!b.closest('.ac-box')).length,
     abrirTodos:d.querySelectorAll('.ne-emit [data-action="doc-abrir"]').length};});
 // ====================================================================================================
 // 1. o erro do fundo, no editar e no ver, a vários tamanhos de ecrã (o do chefe: 1759×1155) e no telemóvel
 // ====================================================================================================
 const falhasFundo=[];const contFundo={n:0};T.fundo={};
 for(const [rot,vp,movel] of [['1759x1155',{width:1759,height:1155}],['1440x900',{width:1440,height:900}],['1440x720',{width:1440,height:720}],['390x844',{width:390,height:844},true]]){
   const C=await abrir('c1',{vp,movel,reduzir:true});T.fundo[rot]={};
   for(const ecra of ['edit','detail']){for(const id of rot==='1759x1155'?[1,2]:[2]){T.fundo[rot][ecra+id]=(await percorrer(C.p,ecra,id,rot+'/'+ecra+'/'+id,falhasFundo,contFundo)).length;}}
   await C.ctx.close();}
 T.fundoFalhas=falhasFundo.slice(0,6);T.fundoN=contFundo.n;
 // o mesmo com o movimento normal (o salto do índice é suave) e com o teclado
 {const C=await abrir('c1',{vp:{width:1440,height:900}});const falhas=[],cont={n:0};await percorrer(C.p,'detail',2,'suave/detail',falhas,cont);await percorrer(C.p,'edit',2,'suave/edit',falhas,cont);
  await abrirEcra(C.p,'detail',2);await C.p.focus('#app .ne-ix[data-t="docs"]');await C.p.keyboard.press('Enter');
  // o salto é suave: espera-se que a página páre (300 ms sem mexer) em vez de um tempo fixo; aos 700 ms a página ficava às vezes a 6 px do destino (topo 43 em vez de 37) e o teste oscilava, também no código de antes das animações
  await C.p.evaluate(()=>new Promise(res=>{const c=document.querySelector('#app .content');let ult=-1,n=0;const f=()=>{const t=c.scrollTop;if(Math.abs(t-ult)<0.5){if(++n>=6)return res();}else n=0;ult=t;setTimeout(f,50);};f();setTimeout(res,5000);}));await C.p.waitForTimeout(100);const f=await fundo(C.p);cont.n++;if(!fundoOk(f))falhas.push('teclado: '+JSON.stringify(f));
  T.fundoSuave={falhas,n:cont.n,alvo:await C.p.evaluate(()=>{const c=document.querySelector('#app .content').getBoundingClientRect(),s=document.getElementById('ne-t-docs').getBoundingClientRect();return {topo:Math.round(s.top-c.top),foco:(document.activeElement||{}).id||''};})};await C.ctx.close();}
 // ====================================================================================================
 // 2. ecrã de ver: chefe, computador, claro
 // ====================================================================================================
 const C=await abrir('c1',{reduzir:true});const p=C.p;
 await p.evaluate(()=>setState({screen:'detail',selected:S.records.find(r=>r.id===1)}));await p.waitForTimeout(700);
 T.chefe=await estrutura(p);T.c1=await completo(p);T.letra=await letraMin(p);
 T.cab=await p.evaluate(()=>({nome:(document.querySelector('.ne-tit-n')||{}).textContent,sub:(document.querySelector('.ne-tit-s')||{}).textContent,voltar:(document.querySelector('.hdr-back')||{getAttribute(){return null}}).getAttribute('aria-label'),
   editar:document.querySelectorAll('#app .hdr [data-action="open-edit"]').length,editarFim:document.querySelectorAll('#app .ne-foot [data-action="open-edit"]').length,apagar:document.querySelectorAll('#app .ne-foot [data-action="ask-delete"]').length,
   copiar:[...document.querySelectorAll('#app .ne-foot [data-action^="copy-"]')].map(e=>e.dataset.action),resumo:[...document.querySelectorAll('#app .ne-resumo .detail-badges > *')].map(e=>e.textContent.trim()),
   tel:!!document.querySelector('#app .ne-resumo .neg-contacto a, #app .ne-val a[href^="tel:"]'),whats:!!document.querySelector('#app .ne-val a[href*="wa.me"], #app .ne-resumo a[href*="wa.me"]'),
   estado:(document.querySelector('#ne-t-status .card-status')||{}).textContent,dica:(document.querySelector('#ne-t-status .ne-hint')||{}).textContent||'',
   com:!!document.querySelector('#ne-t-coment .neg-hist'),comTexto:!!document.querySelector('#ne-t-coment #neg-com'),comissao:!!document.querySelector('#ne-t-comissao .cm-ficha'),comissaoTitulo:(document.querySelector('#ne-t-comissao h2')||{}).textContent,
   fichas:[...document.querySelectorAll('#ne-t-docs [data-action]')].map(e=>e.dataset.action).filter(a=>/^(fm-negocio|acordo-abrir|folha-abrir|fichaav-abrir)$/.test(a))}));
 await p.screenshot({path:path.join(__dirname,'negocio_ver_topo.png')});await rolarFim(p);await p.screenshot({path:path.join(__dirname,'negocio_ver_fim.png')});
 // o índice marca o primeiro e o último tópico; a ficha de margem abre a partir do tópico Documentos
 await p.evaluate(()=>{document.querySelector('#app .content').scrollTop=0;});await p.waitForTimeout(300);
 T.nav={inicio:await p.evaluate(()=>[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t)),sticky:await p.evaluate(()=>getComputedStyle(document.querySelector('#app .ne-idx')).position)};
 await rolarFim(p);T.nav.fim=await p.evaluate(()=>[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t));
 // os campos antigos que estavam escondidos até ao «mais detalhes» (retoma, perdido, adiado, demo) só aparecem quando existem
 const retomaDe=()=>p.evaluate(()=>[...document.querySelectorAll('#ne-t-retoma .ne-f')].map(e=>e.querySelector('.field-label').textContent.trim()+'='+e.querySelector('.ne-val').textContent.trim()));
 T.retoma1=await retomaDe();   // negócio 1 sem retoma: o cartão da retoma só diz «Não» (sem campos vazios da retoma)
 for(const id of [2,3,4,5,6,8]){await p.evaluate(id=>setState({screen:'detail',selected:S.records.find(r=>r.id===id)}),id);await p.waitForTimeout(600);T['c'+id]=Object.assign(await completo(p),{topicos:await p.evaluate(()=>[...document.querySelectorAll('#app .ne-top')].map(s=>s.dataset.t)),retoma:await retomaDe()});}
 T.retoma2=T.c2.retoma;
 await p.evaluate(()=>setState({screen:'detail',selected:S.records.find(r=>r.id===1)}));await p.waitForTimeout(600);
 // Editar a partir do ver abre o formulário por tópicos com o mesmo negócio, e Voltar regressa ao ver
 await p.click('#app .hdr [data-action="open-edit"]');await p.waitForFunction(()=>S.screen==='edit',null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);
 T.editar={ecra:await p.evaluate(()=>S.screen),ne:await p.evaluate(()=>!!document.querySelector('#app .ne:not(.ne-ver)')),nome:await p.inputValue('[data-field="id_cliente"]')};
 await p.evaluate(()=>setState({screen:'detail',selected:S.records.find(r=>r.id===1)}));await p.waitForTimeout(500);
 // apagar (o chefe): abre uma janela a pedir para manter o botão vermelho premido; «Cancelar» e um clique rápido desistem e nada é enviado
 est.escritas.length=0;await rolarFim(p);await p.click('#app .ne-foot [data-action="ask-delete"]');await p.waitForSelector('#cf-box');await p.waitForTimeout(300);
 T.apagar={janela:await p.evaluate(()=>({msg:(document.getElementById('cf-msg')||{}).textContent,botao:((document.querySelector('#cf-ok .fb-off')||{}).textContent||'').trim(),foco:document.activeElement&&document.activeElement.id,dica:!!document.getElementById('cf-dica'),barraAntiga:!!document.querySelector('#app .confirm-bar')}))};
 await p.click('#cf-ok');await p.waitForTimeout(350);T.apagar.rapido={aberta:await p.evaluate(()=>!!document.getElementById('cf-box')),escritas:est.escritas.length};
 await p.click('#cf-nao');await p.waitForTimeout(250);T.apagar.saiu=await p.evaluate(()=>!document.getElementById('cf-box')&&!!document.querySelector('#app [data-action="ask-delete"]'));T.apagar.escritas=est.escritas.length;
 // texto escrito pelas pessoas: nunca vira marcação (nem o do chefe, nem o do vendedor), e aparece tal e qual
 await p.evaluate(()=>{window.__xss=0;});
 const onAttrs=()=>p.evaluate(()=>[...document.querySelectorAll('#app *')].filter(e=>[...e.attributes].some(a=>/^on/i.test(a.name))).length);
 T.xssBase=await onAttrs();
 await p.evaluate(()=>setState({screen:'detail',selected:S.records.find(r=>r.id===7)}));await p.waitForTimeout(900);
 T.xss=await p.evaluate(()=>({disparou:window.__xss,img:document.querySelectorAll('#app img[src="x"]').length,svg:document.querySelectorAll('#app svg[onload]').length,scripts:document.querySelectorAll('#app script').length,negrito:document.querySelectorAll('#app .ne-val b,#app .ne-val i').length,
   texto:[...document.querySelectorAll('#app .ne-val')].map(e=>e.textContent).join('|'),titulo:(document.querySelector('.ne-tit-n')||{}).textContent,sub:(document.querySelector('.ne-tit-s')||{}).textContent}));T.xss.atributos=await onAttrs();
 // ====================================================================================================
 // 3. Documentos no ecrã de ver (o pedido principal): o chefe carrega sem carregar em Editar
 // ====================================================================================================
 // documentos emitidos já guardados: o negócio 2 tem duas folhas (só a mais recente, a de 3 páginas, fica na zona) e uma ficha de avaliação; o 3 (usada) tem o acordo de venda; o 1 não tem nenhum.
 // Páginas diferentes em cada PDF para se saber qual deles abriu
 const hAtras=n=>new Date(Date.now()-n*3600e3).toISOString();
 const semear=async(id,neg,tipo,nome,horas,quem,pags)=>{const cam=neg+'/'+tipo+'-20261219-1'+id+'-abcd.pdf';est.emit.push({id,negocio_id:neg,tipo,caminho:cam,nome,criado_em:hAtras(horas),criado_por:quem});const by=await pdfTexto(pags,nome);est.emitObj.set(cam,by);return by.length;};
 const TAM={folhaAntiga:await semear(1,2,'folha_negocio','Folha de Negócio.pdf',48,'c1',1),folha:await semear(5,2,'folha_negocio','Folha de Negócio.pdf',2,'v1',3),ficha:await semear(2,2,'ficha_avaliacao','Ficha de Avaliação.pdf',1,'c1',2),acordo:await semear(3,3,'acordo_venda','Acordo de venda.pdf',3,'c1',4)};
 await abrirEcra(p,'detail',1);T.d1=await docsDoTopico(p);
 await abrirEcra(p,'detail',2);T.d2=await docsDoTopico(p);
 // carrega um PDF a partir do ecrã de ver (sem Editar)
 await abrirEcra(p,'detail',1);
 const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:15000}),p.click('#ne-t-docs [data-docn="comprovativo_morada"] button[data-action="docn-escolher"]')]);
 await fc.setFiles({name:'morada.pdf',mimeType:'application/pdf',buffer:await pdfTexto(2,'Comprovativo de morada')});
 await p.waitForFunction(()=>!S._docnAtivo&&!Object.values(S.docnEst||{}).some(e=>e&&(e.fase==='comprimir'||e.fase==='guardar')),null,{timeout:60000});await p.waitForTimeout(500);
 T.carregou={ecra:await p.evaluate(()=>S.screen),linha:await linhaDoc(p,'comprovativo_morada'),objetos:[...est.obj.keys()],docs:est.docs.map(x=>x.tipo+':'+x.negocio_id+':'+x.criado_por),resumo:(await docsDoTopico(p)).res,tudoOff:(await docsDoTopico(p)).tudoOff};
 // abrir e descarregar a partir do ecrã de ver
 await p.evaluate(()=>{window.__ultimoPdf=null;});
 const [pop]=await Promise.all([p.context().waitForEvent('page',{timeout:15000}),p.click('#ne-t-docs [data-docn="comprovativo_morada"] [data-action="docn-abrir"]')]);
 for(let i=0;i<150;i++){if(await p.evaluate(()=>!!window.__ultimoPdf))break;await p.waitForTimeout(100);}   // a janela abre em branco e só depois recebe o PDF; não se mede o endereço dela porque o Chromium da CI não tem leitor de PDF e descarrega-o em vez de o mostrar
 T.abriu=await p.evaluate(async()=>({modo:S.pdfModo,pdf:window.__ultimoPdf?new TextDecoder().decode(new Uint8Array(await window.__ultimoPdf.arrayBuffer()).slice(0,5)):''}));await pop.close().catch(()=>{});
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('#ne-t-docs [data-docn="comprovativo_morada"] [data-action="docn-baixar"]')]);T.baixou={nome:dl.suggestedFilename(),pdf:fs.readFileSync(await dl.path()).slice(0,5).toString()};
 const [dz]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('#ne-t-docs [data-action="docn-tudo"]')]);T.zip={nome:dz.suggestedFilename(),zip:fs.readFileSync(await dz.path()).slice(0,2).toString(),rpc:est.rpc.length};
 // apagar (com confirmação) a partir do ecrã de ver
 await p.click('#ne-t-docs [data-docn="comprovativo_morada"] [data-action="docn-apagar"]');await p.waitForSelector('#cf-box');await segurar(p,'#cf-ok');for(let i=0;i<100&&est.docs.length>0;i++)await p.waitForTimeout(100);await p.waitForTimeout(500);
 T.apagou={linha:await linhaDoc(p,'comprovativo_morada'),objetos:[...est.obj.keys()].length,docs:est.docs.length,ecra:await p.evaluate(()=>S.screen)};
 // ----------------------------------------------------------------------------------------------------
 // cada documento emitido é UMA só zona (pedido do chefe, 21/12/2026: «a folha de negócio pode e deve estar compactada na zona da folha de negócio e não aparecer outra, senão visualmente é demasiado; o mesmo para os outros documentos»)
 // ----------------------------------------------------------------------------------------------------
 await abrirEcra(p,'detail',1);T.z1=await zonas(p);
 await abrirEcra(p,'detail',3);T.z3=await zonas(p);
 await abrirEcra(p,'detail',2);T.z2=await zonas(p);
 // abrir a partir da zona: abre o PDF mais recente (a folha de 3 páginas e não a antiga)
 await p.evaluate(()=>{window.__ultimoPdf=null;S.pdfModo='';});
 const [pf]=await Promise.all([p.context().waitForEvent('page',{timeout:15000}),p.click('#ne-t-docs [data-docn-emit="folha_negocio"] [data-action="doc-abrir"]')]);
 for(let i=0;i<150;i++){if(await p.evaluate(()=>!!window.__ultimoPdf))break;await p.waitForTimeout(100);}
 T.zAbriu=await p.evaluate(async()=>({modo:S.pdfModo,pdf:window.__ultimoPdf?new TextDecoder().decode(new Uint8Array(await window.__ultimoPdf.arrayBuffer()).slice(0,5)):'',tam:window.__ultimoPdf?window.__ultimoPdf.size:0}));await pf.close().catch(()=>{});
 // descarregar a partir da zona da ficha de avaliação: o ficheiro leva o nome com que ficou guardado
 await p.evaluate(()=>{window.__ultimoNome='';});
 const [dzf]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.click('#ne-t-docs [data-docn-emit="ficha_avaliacao"] [data-action="docn-emit-baixar"]')]);
 T.zBaixou={nome:await p.evaluate(()=>window.__ultimoNome),pdf:fs.readFileSync(await dzf.path()).slice(0,5).toString(),tam:fs.statSync(await dzf.path()).size};
 // teclado: Tab percorre cada zona pela ordem (gerar, Abrir, Descarregar) e passa à zona seguinte
 await p.focus('#ne-t-docs [data-action="folha-abrir"]');T.zTab=[];
 for(let i=0;i<5;i++){await p.keyboard.press('Tab');T.zTab.push(await p.evaluate(()=>{const a=document.activeElement||{};const z=a.closest&&a.closest('[data-docn-emit]');return ((a.dataset&&a.dataset.action)||a.tagName)+'@'+(z?z.dataset.docnEmit:'-');}));}
 // Enter no botão de gerar abre o painel logo por baixo da sua zona (com o histórico dos dois PDFs) e a zona continua a ter um só Abrir
 await p.focus('#ne-t-docs [data-action="folha-abrir"]');await p.keyboard.press('Enter');await p.waitForSelector('#fn-box',{timeout:10000});
 await p.waitForFunction(()=>{const b=document.getElementById('fn-box');return !!b&&!!b.querySelector('[data-action="folha-pdf"]');},null,{timeout:15000}).catch(()=>{});
 T.zPainel=await p.evaluate(()=>{const z=document.querySelector('#ne-t-docs [data-docn-emit="folha_negocio"]'),b=document.getElementById('fn-box');return {expandido:z.querySelector('button').getAttribute('aria-expanded'),logoDepois:!!b&&z.nextElementSibling===b,historico:b?b.querySelectorAll('.doc-lista li').length:-1,abrirNaZona:z.querySelectorAll('[data-action="doc-abrir"]').length,aberta:String(S.folhaAberta)};});
 // gerar um PDF novo no painel: a zona passa a ter o novo (continua uma só, com um só Abrir e um só Descarregar, os do mais recente) e o histórico do painel cresce
 const antes=await p.evaluate(()=>S.docsEmit[docChave(2,'folha_negocio')].L.length);
 const [pg]=await Promise.all([p.context().waitForEvent('page',{timeout:15000}),p.click('#fn-box [data-action="folha-pdf"]')]);
 await p.waitForFunction(n=>{const s=(S.docsEmit||{})[docChave(2,'folha_negocio')];return !!s&&!!s.L&&s.L.length>n&&!S.acordoGerando;},antes,{timeout:60000});await p.waitForTimeout(400);await pg.close().catch(()=>{});
 T.zGerou=await p.evaluate(()=>{const Z=document.querySelectorAll('#ne-t-docs [data-docn-emit="folha_negocio"]'),z=Z[0],b=document.getElementById('fn-box');return {zonas:Z.length,abrir:z.querySelectorAll('[data-action="doc-abrir"]').length,baixar:z.querySelectorAll('[data-action="docn-emit-baixar"]').length,abrirDoc:(z.querySelector('[data-action="doc-abrir"]')||{dataset:{}}).dataset.doc,baixarDoc:(z.querySelector('[data-action="docn-emit-baixar"]')||{dataset:{}}).dataset.doc,
   historico:b?b.querySelectorAll('.doc-lista li').length:-1,texto:z.querySelector('button').textContent.replace(/\s+/g,' ').trim(),painelAberto:!!b,linhasEmit:document.querySelectorAll('#ne-t-docs .ne-doc[data-docn-emit]').length};});
 T.zGerou.novo=String(Math.max(...est.emit.filter(x=>x.negocio_id===2&&x.tipo==='folha_negocio').map(x=>x.id)));   // o do «servidor»
 await p.evaluate(()=>{S.folhaAberta=null;});
 // a ficha de margem abre a partir do tópico Documentos do ecrã de ver (e a Folha de Negócio abre o seu painel)
 await abrirEcra(p,'detail',2);
 await p.click('#ne-t-docs [data-action="folha-abrir"]');await p.waitForTimeout(500);T.folha={aberta:await p.evaluate(()=>String(S.folhaAberta)),expandido:await p.getAttribute('#ne-t-docs [data-action="folha-abrir"]','aria-expanded'),painel:await p.evaluate(()=>!!document.querySelector('#ne-t-docs .ac-box'))};
 await p.click('#ne-t-docs [data-action="folha-abrir"]');await p.waitForTimeout(300);
 await p.click('#ne-t-docs [data-action="fm-negocio"]');await p.waitForFunction(()=>S.screen==='ficha',null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);T.ficha={ecra:await p.evaluate(()=>S.screen),neg:await p.evaluate(()=>S.fmNeg)};
 await p.evaluate(()=>fmVoltar());await p.waitForFunction(()=>S.screen==='detail'&&!!document.querySelector('#app .ne.ne-ver'),null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);T.fichaVolta=await p.evaluate(()=>({ecra:S.screen,ver:!!document.querySelector('#app .ne.ne-ver'),nome:(document.querySelector('.ne-tit-n')||{}).textContent}));
 await C.ctx.close();
 // ====================================================================================================
 // 4. vendedor do negócio (carrega) e vendedor que não é o do negócio (não vê os documentos, fica com a ficha de margem)
 // ====================================================================================================
 const V=await abrir('v1',{reduzir:true});const vp=V.p;await abrirEcra(vp,'detail',1);
 T.v1=Object.assign(await estrutura(vp),{docs:await docsDoTopico(vp),completo:await completo(vp),obsChefe:await vp.evaluate(()=>(document.querySelector('#ne-t-obs')||{textContent:''}).textContent.replace(/\s+/g,' ').trim())});
 const [fcv]=await Promise.all([vp.waitForEvent('filechooser',{timeout:15000}),vp.click('#ne-t-docs [data-docn="pep"] button[data-action="docn-escolher"]')]);await fcv.setFiles({name:'pep.pdf',mimeType:'application/pdf',buffer:await pdfTexto(1,'PEP')});
 await vp.waitForFunction(()=>!S._docnAtivo&&!Object.values(S.docnEst||{}).some(e=>e&&(e.fase==='comprimir'||e.fase==='guardar')),null,{timeout:60000});await vp.waitForTimeout(500);
 T.v1Carregou={ecra:await vp.evaluate(()=>S.screen),linha:await linhaDoc(vp,'pep'),docs:est.docs.map(x=>x.tipo+':'+x.criado_por)};
 // apagar: o vendedor só vê «Apagar» onde a regra deixa (não em Carteira nem em Retail); o chefe vê sempre
 T.v1Apagar={};for(const id of [1,2,3]){await abrirEcra(vp,'detail',id);T.v1Apagar[id]=await vp.evaluate(()=>document.querySelectorAll('#app .ne-foot [data-action="ask-delete"]').length);}
 // vendedor que não é o do negócio: o ecrã é o mesmo mas sem documentos (a base também os esconde)
 await vp.evaluate(()=>{const r=Object.assign({},S.records.find(x=>x.id===1),{vendedor_id:'v2'});setState({screen:'detail',selected:r});});await vp.waitForTimeout(700);
 T.v1Alheio=Object.assign(await estrutura(vp),{docs:await docsDoTopico(vp)});
 await V.ctx.close();
 // ====================================================================================================
 // 5. telemóvel (chefe e vendedor), claro e escuro; computador escuro
 // ====================================================================================================
 T.movel={};
 for(const [quem,tema] of [['c1','claro'],['v1','claro'],['c1','escuro']]){
   const M=await abrir(quem,{vp:{width:390,height:844},movel:true,tema,reduzir:true});T.movel[quem+'-'+tema]={};
   for(const id of [1,2,6]){await abrirEcra(M.p,'detail',id);await rolarFim(M.p);
     T.movel[quem+'-'+tema][id]=await M.p.evaluate(()=>{const c=document.querySelector('#app .content');const i=document.querySelector('#app .ne-idx').getBoundingClientRect(),t=document.querySelector('#app .ne-tit').getBoundingClientRect(),ct=c.getBoundingClientRect();
       const cam=[...document.querySelectorAll('#app .ne-f')].filter(e=>e.getClientRects().length);const ult=document.querySelector('#app .ne-top:last-of-type, #app .ne-main > .ne-top:last-of-type');
       return {larg:document.documentElement.scrollWidth<=innerWidth,contLarg:c.scrollWidth<=c.clientWidth+1,pos:getComputedStyle(document.querySelector('#app .ne-idx')).position,barraTopo:Math.round(i.top-ct.top),titulo:t.right<=innerWidth+1,
         duas:cam.length?new Set(cam.map(e=>Math.round(e.getBoundingClientRect().top))).size<cam.length:true,
         fimVisivel:(()=>{const u=[...document.querySelectorAll('#app .ne-top')].pop().getBoundingClientRect();return u.bottom<=ct.bottom+1&&u.height>0;})(),
         // cada zona de documento emitido cabe na largura e os seus botões ficam dentro dela (nada cortado nem a sair para o lado)
         emit:[...document.querySelectorAll('#app .ne-emit')].map(z=>{const Q=z.getBoundingClientRect();return z.scrollWidth<=z.clientWidth+1&&Q.right<=innerWidth+1&&Q.left>=-1&&[...z.querySelectorAll('button')].every(b=>{const q=b.getBoundingClientRect();return q.left>=Q.left-1&&q.right<=Q.right+1&&q.top>=Q.top-1&&q.bottom<=Q.bottom+1&&q.height>=24;});})};});
     T.movel[quem+'-'+tema][id].letra=await letraMin(M.p);}
   if(tema==='escuro'||quem==='c1'){await abrirEcra(M.p,'detail',2);T.movel[quem+'-'+tema].contraste=await contraste(M.p);}
   if(quem==='c1'&&tema==='claro'){await M.p.setViewportSize({width:390,height:2600});await M.p.waitForTimeout(300);await M.p.evaluate(()=>{document.querySelector('#app .content').scrollTop=0;});await M.p.screenshot({path:path.join(__dirname,'negocio_ver_telemovel.png')});}
   await M.ctx.close();}
 T.contraste={};
 for(const tema of ['claro','escuro']){const D=await abrir('c1',{vp:{width:1440,height:900},tema,reduzir:true});await abrirEcra(D.p,'detail',2);T.contraste[tema]=await contraste(D.p);
   await D.p.evaluate(()=>setState({screen:'detail',selected:S.records.find(r=>r.id===4)}));await D.p.waitForTimeout(600);T.contraste[tema+'Perdido']=await contraste(D.p);
   await abrirEcra(D.p,'detail',2);await D.p.evaluate(()=>{document.querySelector('#app .content').scrollTop=0;});await D.p.waitForTimeout(250);if(tema==='escuro')await D.p.screenshot({path:path.join(__dirname,'negocio_ver_escuro.png')});await D.ctx.close();}
 // ====================================================================================================
 // 6. teclado: Tab chega aos botões do conteúdo antes do índice; Enter no índice leva ao tópico e o foco vai para o título
 // ====================================================================================================
 {const K=await abrir('c1',{reduzir:true});await abrirEcra(K.p,'detail',2);
  await K.p.focus('#app .ne-ix[data-t="obs"]');await K.p.keyboard.press('Enter');await K.p.waitForTimeout(500);
  T.teclado={foco:await K.p.evaluate(()=>(document.activeElement||{}).id||''),on:await K.p.evaluate(()=>[...document.querySelectorAll('#app .ne-ix.on')].map(x=>x.dataset.t)),fundo:await fundo(K.p),
   semNome:await K.p.evaluate(()=>[...document.querySelectorAll('#app button,#app a[href],#app input,#app textarea,#app select')].filter(e=>e.getClientRects().length).filter(e=>!(e.textContent||'').trim()&&!e.getAttribute('aria-label')&&!e.getAttribute('title')&&!(e.id&&document.querySelector('label[for="'+e.id+'"]'))&&e.type!=='hidden').map(e=>e.tagName+'.'+e.className).slice(0,5)),
   paragens:await K.p.evaluate(()=>[...document.querySelectorAll('#app .ne-ix')].every(e=>e.tagName==='BUTTON'&&e.tabIndex>=0))};await K.ctx.close();}
 console.log(JSON.stringify(Object.assign(T,{erros,dialogos}),null,1));
 const TOP_BASE=['status','cliente','mota','negocio','retoma','entrega','extras','obs'];
 const ctr=(L,min)=>L.length>20&&L.every(x=>x.r>=min);
 const perfeitoMovel=r=>r.larg&&r.contLarg&&r.pos==='sticky'&&r.barraTopo>=0&&r.barraTopo<=4&&r.titulo&&r.fimVisivel&&r.letra.min>=11&&r.emit.every(Boolean);
 const ok={
  'o erro do fundo: no editar e no ver, a 4 tamanhos de ecrã (1759×1155 do chefe, 1440×900, 1440×720 e telemóvel), com cada salto do índice, o fim, a roda e a tecla End, a página nunca se mexe, o cabeçalho fica no sítio e o documento não é mais alto do que o ecrã':T.fundoN>=5*2*13&&falhasFundo.length===0,
  'o mesmo com o movimento normal (salto suave) e com o teclado (Enter no índice)':T.fundoSuave.falhas.length===0&&T.fundoSuave.n>=30&&T.fundoSuave.alvo.topo>=0&&T.fundoSuave.alvo.topo<=40,
  'ver o negócio: o mesmo desenho do editar (cartões por tópicos e índice), sem os grupos antigos nem campos para escrever; cada cartão ligado ao seu título':T.chefe.ver&&T.chefe.campos===0&&T.chefe.antigo===0&&T.chefe.h2ok&&T.chefe.nav.join()===T.chefe.topicos.join(),
  'tópicos do ecrã de ver (chefe): status, cliente, mota, negócio, retoma, entrega, extras, observações, comentários, comissão e documentos, pela ordem de trabalho e com o mesmo nome no índice':T.chefe.topicos.join()===TOP_BASE.concat(['coment','comissao','docs']).join()&&T.chefe.h2.join()==='Status,Cliente,Mota,Negócio,Retoma,Entrega e datas,Extras,Observações,Comentários,Comissão,Documentos',
  'cabeçalho: nome do cliente e «modelo versão», Voltar com nome acessível, Editar em cima e em baixo, Pedido de matrícula e Comunicação de venda':T.cab.nome===NOME1&&T.cab.sub==='R 1300 GS Trophy'&&T.cab.voltar==='Voltar'&&T.cab.editar===1&&T.cab.editarFim===1&&T.cab.copiar.join()==='copy-matricula,copy-venda',
  'Editar leva ao formulário por tópicos do mesmo negócio':T.editar.ecra==='edit'&&T.editar.ne&&T.editar.nome===NOME1,
  'nada se perde: todos os campos com valor aparecem (com o rótulo certo) e nenhum se repete; os extras aparecem todos com Sim ou Não; os vazios mostram «—»':[1,2,3,4,5,6,8].every(i=>{const x=i===1?T.c1:T['c'+i];return x.sem.length===0&&x.dup.length===0&&x.extrasOk&&x.nExtras>0;})&&T.c1.vazios,
  'os valores certos no sítio certo (nome, contacto, e-mail, NIF, morada, código postal, CC, perfil, origem, modelo, pagamento, observações, nota do chefe)':T.c1.valor.Cliente===NOME1&&/912 345 678/.test(T.c1.valor.Contacto)&&T.c1.valor.Email==='joaquim@exemplo.pt'&&T.c1.valor.NIF==='123456789'&&T.c1.valor.Morada==='Rua de Teste 10'&&T.c1.valor['Código Postal']==='3800-100'&&T.c1.valor.CC==='12345678 9ZZ1'&&
     T.c1.valor.Perfil==='Particular'&&T.c1.valor.Tipo==='Nova · MN'&&T.c1.valor.Modelo==='R 1300 GS'&&T.c1.valor['Versão']==='Trophy'&&/Quer ver a cor azul/.test(Object.values(T.c1.valor).join('|'))&&/Nota privada do chefe/.test(Object.values(T.c1.valor).join('|')),
  'status: a fase em chip com a explicação e o dia do alerta com o rótulo curto «Alertar no dia»':T.cab.estado==='Quente'&&/Compra até ao fim deste mês/.test(T.cab.dica)&&/^\d\d\/\d\d\/\d{4}$/.test(T.c1.valor['Alertar no dia']||''),
  'perdido: motivo e «Voltar a contactar em» à vista; adiado e perdido não mostram o alerta':T.c4.valor['Motivo da Perda']==='Preço'&&/^\d\d\/\d\d\/\d{4}$/.test(T.c4.valor['Voltar a contactar em']||'')&&!('Alertar no dia' in T.c4.valor)&&/^\d\d\/\d\d\/\d{4}$/.test(T.c8.valor['Voltar a contactar em']||'')&&!('Alertar no dia' in T.c8.valor),
  'retoma: com «Sim» mostra os dados da retoma; sem retoma não enche o cartão de campos vazios':T.retoma2.some(x=>/Honda NC750X/.test(x))&&T.retoma2.some(x=>/11-AA-22/.test(x))&&T.retoma1.length<=2,
  'usada: a mota do stock aparece pelo nome (modelo · matrícula) e não pelo número':T.c3.valor['Mota do Stock (modelo · matrícula)']==='F 900 R · AA-11-BB'||Object.values(T.c3.valor).includes('F 900 R · AA-11-BB'),
  'contacto com ligação para telefone e WhatsApp; os comentários (com a caixa de escrever) e a comissão continuam no ecrã, cada um no seu tópico':T.cab.tel&&T.cab.whats&&T.cab.com&&T.cab.comTexto&&T.cab.comissao&&T.cab.comissaoTitulo==='Comissão',
  'a ficha de margem, o acordo, a folha e a ficha de avaliação continuam lá, agora no tópico Documentos (cada um só com a sua elegibilidade)':T.cab.fichas.includes('fm-negocio')&&T.d1.fichas===1&&T.d1.folha===1&&T.d2.fichas===1&&T.d2.folha===1,
  'apagar: a janela pede para manter o botão «Manter para apagar» premido (foco em «Cancelar»); um clique rápido e «Cancelar» desistem e nada é enviado':T.apagar.janela.msg.includes('Apagar o negócio de «'+NOME1+'»')&&T.apagar.janela.botao==='Manter para apagar'&&T.apagar.janela.foco==='cf-nao'&&T.apagar.janela.dica&&!T.apagar.janela.barraAntiga&&T.apagar.rapido.aberta&&T.apagar.rapido.escritas===0&&T.apagar.saiu&&T.apagar.escritas===0,
  'índice: marca o primeiro tópico no início e o último no fim; fica preso; formulário antes do índice no teclado':T.nav.inicio.join()==='status'&&T.nav.fim.join()==='docs'&&T.nav.sticky==='sticky'&&T.chefe.ordem,
  'texto escrito com marcação (nome, morada, observações, nota do chefe, retoma, modelo) aparece como texto e nunca executa nada':T.xss.disparou===0&&T.xss.img===0&&T.xss.svg===0&&T.xss.scripts===0&&T.xss.negrito===0&&T.xss.atributos<=T.xssBase&&/<b>negrito<\/b>/.test(T.xss.texto)&&/<script>window\.__xss=2<\/script>linha/.test(T.xss.texto)&&/<img src=x/.test(T.xss.titulo||''),
  'DOCUMENTOS NO ECRÃ DE VER (chefe): o tópico existe sem carregar em Editar, com a lista certa (e os da retoma só com retoma), os botões Carregar e o «Descarregar tudo»':T.d1.existe&&T.d1.titulo==='Documentos'&&T.d1.linhas.join()==='cartao_cidadao,carta_conducao,comprovativo_morada,comprovativo_profissao,pep,comprovativo_sinal,fatura_sinal,contrato_cv,contrato'&&T.d1.carregar===9&&T.d1.tudo===1&&T.d1.tudoOff===true&&
     T.d2.linhas.join()==='cartao_cidadao,carta_conducao,comprovativo_morada,comprovativo_profissao,pep,comprovativo_sinal,fatura_sinal,dua_retoma,ficha_avaliacao_validada,iuc_retoma,contrato_cv,contrato',
  'ecrã de ver (chefe): cada documento emitido (acordo de venda, folha de negócio, ficha de avaliação, declaração PEP) é UMA só zona com o seu botão de gerar, só nos negócios onde existe (folha sempre; acordo só em usadas; avaliação só com retoma; declaração PEP em todos os de particulares)':
     !!T.z1.zonas.folha_negocio&&!T.z1.zonas.acordo_venda&&!T.z1.zonas.ficha_avaliacao&&!!T.z1.zonas.declaracao_pep&&!!T.z2.zonas.folha_negocio&&!!T.z2.zonas.ficha_avaliacao&&!T.z2.zonas.acordo_venda&&!!T.z2.zonas.declaracao_pep&&!!T.z3.zonas.acordo_venda&&!!T.z3.zonas.folha_negocio&&!T.z3.zonas.ficha_avaliacao&&!!T.z3.zonas.declaracao_pep&&
     [T.z1,T.z2,T.z3].every(z=>Object.values(z.zonas).filter(Boolean).every(x=>x.n===1&&x.gerar===1&&x.gerarDentro))&&T.d2.emit.join()==='folha_negocio,ficha_avaliacao,declaracao_pep'&&T.d1.emit.join()==='folha_negocio,declaracao_pep',
  'por gerar: a zona só tem o botão de gerar (sem Abrir nem Descarregar); com PDF guardado fica marcada e leva dentro o Abrir e o Descarregar do PDF mais recente (quando e por quem), com nome acessível':
     T.z1.zonas.folha_negocio.tem===false&&T.z1.zonas.folha_negocio.abrir===0&&T.z1.zonas.folha_negocio.baixar===0&&T.z3.zonas.folha_negocio.tem===false&&T.z3.zonas.folha_negocio.abrir===0&&T.z3.zonas.folha_negocio.baixar===0&&
     [T.z2.zonas.folha_negocio,T.z2.zonas.ficha_avaliacao,T.z3.zonas.acordo_venda].every(x=>x.tem&&x.abrir===1&&x.baixar===1&&x.abrirDoc===x.baixarDoc&&/PDF guardado a \d\d\/\d\d\/\d{4}/.test(x.texto))&&
     T.z2.zonas.folha_negocio.abrirDoc==='5'&&/Vendedor Um/.test(T.z2.zonas.folha_negocio.texto)&&/Chefe GPP/.test(T.z2.zonas.ficha_avaliacao.texto)&&T.z2.zonas.folha_negocio.nomes.join()==='Abrir Folha de Negócio,Descarregar Folha de Negócio'&&T.z3.zonas.acordo_venda.nomes.join()==='Abrir Acordo de venda,Descarregar Acordo de venda',
  'nenhum documento aparece duas vezes: sem linhas à parte (o Abrir e o Descarregar nunca fora da zona), nenhum título repetido no tópico (fichas, emitidos e carregados), por esta ordem: ficha de margem, acordo, folha, avaliação':
     [T.z1,T.z2,T.z3].every(z=>z.linhasEmit===0&&z.foraDaZona===0&&z.repetidos.length===0)&&T.z1.abrirTodos===0&&T.z2.abrirTodos===2&&T.z3.abrirTodos===1&&
     T.z1.titulos.slice(0,2).join()==='Ficha de margem,Folha de Negócio'&&T.z2.titulos.slice(0,3).join()==='Ficha de margem,Folha de Negócio,Ficha de Avaliação'&&T.z3.titulos.slice(0,3).join()==='Ficha de margem,Acordo de venda,Folha de Negócio',
  'abrir a partir da zona abre o PDF mais recente (a folha de 3 páginas, não a antiga) noutro separador; descarregar a partir da zona dá o ficheiro com o nome com que ficou guardado':
     new Set(Object.values(TAM)).size===4&&T.zAbriu.modo==='aberto'&&T.zAbriu.pdf==='%PDF-'&&T.zAbriu.tam===TAM.folha&&T.zAbriu.tam!==TAM.folhaAntiga&&T.zBaixou.nome==='Ficha de Avaliação.pdf'&&T.zBaixou.pdf==='%PDF-'&&T.zBaixou.tam===TAM.ficha,
  'teclado: Tab passa pela zona (gerar, Abrir, Descarregar) e segue para a zona seguinte; Enter em «gerar» abre o painel logo por baixo da sua zona, com o histórico dos dois PDFs, e a zona continua com um só Abrir':
     T.zTab.join()==='doc-abrir@folha_negocio,docn-emit-baixar@folha_negocio,fichaav-abrir@ficha_avaliacao,doc-abrir@ficha_avaliacao,docn-emit-baixar@ficha_avaliacao'&&T.zPainel.expandido==='true'&&T.zPainel.logoDepois&&T.zPainel.historico===2&&T.zPainel.abrirNaZona===1&&T.zPainel.aberta==='2',
  'gerar um PDF novo no painel: a zona passa a ter o novo, continua uma só (um só Abrir e um só Descarregar, os do mais recente) e o histórico do painel cresce para três':
     T.zGerou.zonas===1&&T.zGerou.linhasEmit===0&&T.zGerou.abrir===1&&T.zGerou.baixar===1&&T.zGerou.abrirDoc===T.zGerou.novo&&T.zGerou.baixarDoc===T.zGerou.novo&&T.zGerou.historico===3&&T.zGerou.painelAberto&&/PDF guardado a/.test(T.zGerou.texto),
  'carregar um PDF a partir do ecrã de ver: fica no ecrã de ver, o ficheiro vai para o Storage, a linha fica «carregada» com abrir, descarregar e apagar, e o resumo e o «Descarregar tudo» acompanham':T.carregou.ecra==='detail'&&T.carregou.objetos.length===1&&T.carregou.docs.join()==='comprovativo_morada:1:c1'&&!!T.carregou.linha&&T.carregou.linha.tem&&
     ['docn-abrir','docn-baixar','docn-apagar'].every(a=>T.carregou.linha.botoes.includes(a))&&/1 de 9/.test(T.carregou.resumo)&&T.carregou.tudoOff===false,
  'abrir e descarregar a partir do ecrã de ver: o PDF abre noutro separador, o ficheiro tem o nome certo e é PDF, e a pasta toda vem num zip (o chefe não começa os 6 meses)':T.abriu.modo==='aberto'&&T.abriu.pdf==='%PDF-'&&T.baixou.nome==='Comprovativo Morada - '+NOME1+'.pdf'&&T.baixou.pdf==='%PDF-'&&T.zip.nome===NOME1+'.zip'&&T.zip.zip==='PK'&&T.zip.rpc===0,
  'apagar a partir do ecrã de ver: pede confirmação, remove o ficheiro e a linha, e o ecrã continua o de ver':T.apagou.ecra==='detail'&&!!T.apagou.linha&&!T.apagou.linha.tem&&T.apagou.objetos===0&&T.apagou.docs===0,
  'a Folha de Negócio abre o seu painel no tópico e a ficha de margem abre a ficha e volta ao ecrã de ver':T.folha.aberta==='2'&&T.folha.expandido==='true'&&T.folha.painel&&T.ficha.ecra==='ficha'&&T.ficha.neg==='2'&&T.fichaVolta.ecra==='detail'&&T.fichaVolta.ver&&T.fichaVolta.nome==='Maria Retoma Teste',
  'vendedor do negócio: os mesmos tópicos, os documentos à vista, carrega um PDF sem sair do ecrã de ver (e a nota do chefe continua só de leitura)':T.v1.ver&&T.v1.topicos.includes('docs')&&T.v1.h2.includes('Documentos')&&T.v1.docs.carregar===9&&T.v1.completo.sem.length===0&&T.v1.campos===0&&T.v1Carregou.ecra==='detail'&&!!T.v1Carregou.linha&&T.v1Carregou.linha.tem&&T.v1Carregou.docs.join()==='pep:v1'&&/Nota privada do chefe/.test(T.v1.obsChefe),
  'apagar: o vendedor só vê «Apagar» onde a regra deixa (negócio Quente sim; Carteira e Retail não) e o chefe vê sempre':T.v1Apagar[1]===1&&T.v1Apagar[2]===0&&T.v1Apagar[3]===0&&T.cab.apagar===1,
  'vendedor que não é o do negócio: não vê nem pede os documentos, mas fica com a ficha de margem (tópico «Fichas»)':T.v1Alheio.ver&&T.v1Alheio.docs.linhas.length===0&&T.v1Alheio.docs.carregar===0&&T.v1Alheio.docs.tudo===0&&T.v1Alheio.docs.fichas===1&&T.v1Alheio.docs.titulo==='Fichas'&&T.v1Alheio.topicos.includes('docs'),
  'telemóvel (chefe e vendedor, claro e escuro): sem scroll de lado, índice preso em barra por cima, nomes e modelos compridos não partem o cabeçalho, o último tópico fica à vista, letra mínima de 11 px':Object.values(T.movel).every(g=>[1,2,6].every(i=>perfeitoMovel(g[i]))),
  'telemóvel: as zonas dos documentos emitidos (três no negócio 2, duas no 1 e no 6: a folha e a declaração PEP) cabem na largura com o Abrir e o Descarregar dentro delas':Object.values(T.movel).every(g=>g[1].emit.length===2&&g[2].emit.length===3&&g[6].emit.length===2),
  'telemóvel: os campos do cartão em duas colunas (não uma lista interminável)':Object.values(T.movel).every(g=>[1,2].every(i=>g[i].duas)),
  'ecrã de ver legível (4,5:1) no claro e no escuro, no computador e no telemóvel, com a fase Perdido também':ctr(T.contraste.claro,4.5)&&ctr(T.contraste.escuro,4.5)&&ctr(T.contraste.claroPerdido,4.5)&&ctr(T.contraste.escuroPerdido,4.5)&&ctr(T.movel['c1-escuro'].contraste,4.5)&&ctr(T.movel['c1-claro'].contraste,4.5),
  'teclado: Enter num item do índice leva ao tópico (foco no título, marcado) sem mexer na página; tudo o que se carrega tem nome acessível':T.teclado.foco==='ne-h-obs'&&T.teclado.on.join()==='obs'&&fundoOk(T.teclado.fundo)&&T.teclado.semNome.length===0&&T.teclado.paragens,
  'sem erros JS nem janelas do browser':erros.length===0&&dialogos.length===0};
 let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
 console.log(f?`FALHOU (${f})`:'Ver o negócio por tópicos e fundo do ecrã corretos');await b.close();srv.close();process.exit(f?1:0);})().catch(e=>{console.log('✗ o teste parou antes do fim: '+String(e&&e.message||e).split('\n').filter(Boolean).slice(0,3).join(' | '));console.log('FALHOU (o teste parou)');process.exit(1);});
