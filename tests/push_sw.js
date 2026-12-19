// Service worker dos alertas push (sw.js).
//  A) a lógica, num Node com um «self» de mentira (corre em qualquer lado): sem cache nem pedidos, um aviso por cada push (mesmo com
//     dados estragados), contagem que soma os avisos da mesma etiqueta por ler («Tens 2 leads novas»), tocar no aviso volta à janela
//     da plataforma (ou abre uma), troca de subscrição avisa a página, e os ícones existem (o do Android é só silhueta).
//  B) num Chromium a sério (só se este mostrar notificações; o «headless shell» da CI não mostra): regista o sw.js, recebe pushes pelo
//     protocolo do DevTools e confere as notificações que o navegador realmente criou.
const fs=require('fs');const path=require('path');const http=require('http');const vm=require('vm');const zlib=require('zlib');
const RAIZ=path.resolve(__dirname,'..');
const SRC=fs.readFileSync(process.env.SW_FILE?path.resolve(process.env.SW_FILE):path.join(RAIZ,'sw.js'),'utf8');   // SW_FILE: uma cópia sabotada, para provar que o teste a apanha
const R=[];const t=(d,ok,extra)=>R.push([d,!!ok,ok?'':String(extra==null?'':extra)]);
const ESCOPO='https://exemplo.github.io/CRM/';

// ---------- A) sw.js num «self» de mentira ----------
function mundo(opc){
  opc=opc||{};
  const ouvintes={},espera=[],m={ouvintes,mostradas:[],pedidasEtiquetas:[],abertas:[],claim:0,skip:0,fechadas:0};
  m.janelas=opc.janelas||[];
  const self={
    addEventListener:(n,f)=>{(ouvintes[n]=ouvintes[n]||[]).push(f);},
    skipWaiting:()=>{m.skip++;return Promise.resolve();},
    clients:{claim:()=>{m.claim++;return Promise.resolve();},matchAll:async o=>{m.matchAllOpc=o;return m.janelas;},openWindow:async u=>{m.abertas.push(u);return null;}},
    registration:{scope:ESCOPO,
      showNotification:async(titulo,o)=>{if(opc.falhaMostrar)throw new Error('sem permissão');m.mostradas.push({titulo,...o});},
      getNotifications:async f=>{m.pedidasEtiquetas.push(f&&f.tag);if(opc.falhaListar)throw new Error('não deu');return (opc.existentes||[]).filter(x=>!f||!f.tag||x.tag===f.tag);}},
  };
  vm.runInNewContext(SRC,{self},{filename:'sw.js'});
  m.emitir=async(nome,ev)=>{const esp=[];const e=Object.assign({waitUntil:p=>esp.push(Promise.resolve(p))},ev||{});for(const f of ouvintes[nome]||[])f(e);await Promise.all(esp);return esp.length;};
  // dados === undefined: push sem corpo; um Error: corpo que não é JSON; qualquer outra coisa: o que o JSON tinha
  m.push=dados=>m.emitir('push',{data:dados===undefined?null:{json:()=>{if(dados instanceof Error)throw dados;return dados;}}});
  return m;
}
const aviso=(extra)=>Object.assign({t:'Bimby Motorrad',b:'Tens 1 lead nova',bp:'Tens {n} leads novas',tag:'lead',n:1},extra||{});
const existente=(tag,n)=>({tag,data:{n,tag}});

(async()=>{
  { // arranque e o que o service worker NÃO faz
    const m=mundo();
    t('só escuta install, activate, push, notificationclick e pushsubscriptionchange (sem fetch: não intercepta nada nem guarda cache)',JSON.stringify(Object.keys(m.ouvintes).sort())===JSON.stringify(['activate','install','notificationclick','push','pushsubscriptionchange']),Object.keys(m.ouvintes));
    await m.emitir('install');t('install: passa logo a ativo (skipWaiting)',m.skip===1,m.skip);
    const n=await m.emitir('activate');t('activate: toma conta das janelas abertas (clients.claim) e espera por isso',m.claim===1&&n===1,m.claim+'/'+n);
  }
  { // um push, um aviso
    const m=mundo();const n=await m.push(aviso());
    const a=m.mostradas[0]||{};
    t('push: um aviso por push e o evento espera por ele (waitUntil)',m.mostradas.length===1&&n===1,m.mostradas.length+'/'+n);
    t('push: título, texto, etiqueta e contagem do servidor',a.titulo==='Bimby Motorrad'&&a.body==='Tens 1 lead nova'&&a.tag==='lead'&&a.data&&a.data.n===1&&a.data.tag==='lead',JSON.stringify(a));
    t('push: ícone, silhueta do Android, e volta a tocar/vibrar se já havia um da mesma etiqueta',a.icon==='icon-192.png'&&a.badge==='badge-96.png'&&a.renotify===true,JSON.stringify(a));
    t('push: só mostra o que o servidor mandou (nada de dados da página, de imagens nem de ações)',Object.keys(a).sort().join()==='badge,body,data,icon,renotify,tag,titulo',Object.keys(a).sort().join());
  }
  { // contagem
    let m=mundo({existentes:[existente('lead',1)]});await m.push(aviso());
    t('contagem: um aviso por ler + um novo = «Tens 2 leads novas»',m.mostradas[0].body==='Tens 2 leads novas'&&m.mostradas[0].data.n===2,JSON.stringify(m.mostradas[0]));
    t('contagem: só procura avisos da mesma etiqueta',m.pedidasEtiquetas.length===1&&m.pedidasEtiquetas[0]==='lead',m.pedidasEtiquetas);
    m=mundo({existentes:[existente('lead',2),existente('docs',4)]});await m.push(aviso({n:3}));
    t('contagem: 2 por ler + 3 novas = 5 (os de outra etiqueta não entram)',m.mostradas[0].body==='Tens 5 leads novas'&&m.mostradas[0].data.n===5,JSON.stringify(m.mostradas[0]));
    m=mundo();await m.push(aviso({n:4}));
    t('contagem: o servidor pode mandar logo vários («Tens 4 leads novas»)',m.mostradas[0].body==='Tens 4 leads novas',m.mostradas[0].body);
    m=mundo({existentes:[{tag:'lead',data:null}]});await m.push(aviso());
    t('contagem: um aviso antigo sem número conta como 1',m.mostradas[0].data.n===2,JSON.stringify(m.mostradas[0]));
    m=mundo({existentes:[existente('lead',998)]});await m.push(aviso({n:5}));
    t('contagem: nunca passa de 999',m.mostradas[0].data.n===999&&/999/.test(m.mostradas[0].body),JSON.stringify(m.mostradas[0]));
    m=mundo({falhaListar:true});await m.push(aviso());
    t('contagem: se não consegue ver os avisos por ler, mostra só este',m.mostradas.length===1&&m.mostradas[0].body==='Tens 1 lead nova',JSON.stringify(m.mostradas));
    m=mundo({existentes:[existente('lead',3)]});await m.push(aviso({bp:undefined}));
    t('contagem: sem texto no plural fica o do singular (e a contagem continua)',m.mostradas[0].body==='Tens 1 lead nova'&&m.mostradas[0].data.n===4,JSON.stringify(m.mostradas[0]));
    m=mundo();await m.push(aviso({bp:'Tens {n} leads novas ({n})',n:2}));
    t('contagem: o {n} troca-se em todo o texto',m.mostradas[0].body==='Tens 2 leads novas (2)',m.mostradas[0].body);
  }
  { // dados estragados: o navegador exige um aviso por push, por isso mostra-se sempre algum
    const casos=[['sem corpo',undefined],['texto que não é JSON',new SyntaxError('x')],['JSON que é um número',42],['JSON null',null],['lista',[1,2]]];
    for(const [nome,dados] of casos){const m=mundo();const n=await m.push(dados);
      const a=m.mostradas[0]||{};
      t('push estragado ('+nome+'): mesmo assim mostra um aviso genérico',m.mostradas.length===1&&n===1&&a.titulo==='Bimby Motorrad'&&a.body==='Tens novidades na plataforma.'&&a.tag==='bimby'&&a.data.n===1,JSON.stringify(a)+'/'+n);}
    let m=mundo();await m.push({t:'x'.repeat(500),b:'Texto',tag:'lead',n:1});
    t('título gigante é cortado a 80',m.mostradas[0].titulo.length===80,m.mostradas[0].titulo.length);
    for(const tag of ['Lead','com espaço','x'.repeat(41),'a/b','',7,null,{}]){m=mundo();await m.push(aviso({tag}));
      t('etiqueta inválida ('+JSON.stringify(tag).slice(0,20)+') → «bimby»',m.mostradas[0].tag==='bimby',m.mostradas[0].tag);}
    for(const n of [0,-3,1.5,'4',null,NaN,'x',undefined]){m=mundo();await m.push(aviso({n}));
      t('contagem inválida ('+String(n)+') conta 1',m.mostradas[0].data.n===1&&m.mostradas[0].body==='Tens 1 lead nova',JSON.stringify(m.mostradas[0]));}
    m=mundo();await m.push(aviso({n:100000}));
    t('contagem enorme fica em 999',m.mostradas[0].data.n===999,m.mostradas[0].data.n);
    m=mundo();await m.push(aviso({b:'',bp:undefined}));
    t('sem texto: «Tens novidades na plataforma.»',m.mostradas[0].body==='Tens novidades na plataforma.',m.mostradas[0].body);
    m=mundo({falhaMostrar:true});let rejeitou=false;try{await m.push(aviso());}catch(e){rejeitou=true;}
    t('se o sistema recusar o aviso, o evento falha em vez de o esconder',rejeitou);
  }
  { // tocar no aviso
    const janela=(url,o)=>{const j={url,focado:0,msgs:[],focus:async()=>{j.focado++;if(o&&o.recusaFoco)throw new Error('recusado');return j;},postMessage:x=>j.msgs.push(x)};return j;};
    const fecha=()=>{const x={fechou:0,close(){x.fechou++;},data:{n:2,tag:'lead'}};return x;};
    let m=mundo({janelas:[janela('https://outro.pt/'),janela(ESCOPO+'index.html')]});let nt=fecha();await m.emitir('notificationclick',{notification:nt});
    t('toque: fecha o aviso, foca a janela da plataforma que já está aberta e diz-lhe qual foi o aviso (não abre outra)',nt.fechou===1&&m.janelas[1].focado===1&&JSON.stringify(m.janelas[1].msgs)===JSON.stringify([{bm:'push-aberto',tag:'lead'}])&&m.abertas.length===0&&m.janelas[0].focado===0,JSON.stringify({f:nt.fechou,j:m.janelas.map(j=>[j.focado,j.msgs]),a:m.abertas}));
    t('toque: procura entre as janelas de qualquer separador (também as que ainda não eram controladas)',m.matchAllOpc&&m.matchAllOpc.type==='window'&&m.matchAllOpc.includeUncontrolled===true,JSON.stringify(m.matchAllOpc));
    m=mundo({janelas:[janela('https://outro.pt/'),janela('https://exemplo.github.io/OUTRA/')]});nt=fecha();await m.emitir('notificationclick',{notification:nt});
    t('toque sem janela da plataforma: abre uma na raiz do escopo (as de outros sites ficam como estão)',m.abertas.length===1&&m.abertas[0]===ESCOPO&&m.janelas.every(j=>j.focado===0&&!j.msgs.length),JSON.stringify(m.abertas));
    m=mundo({janelas:[]});await m.emitir('notificationclick',{notification:fecha()});
    t('toque sem nenhuma janela: abre a plataforma',m.abertas.length===1&&m.abertas[0]===ESCOPO,JSON.stringify(m.abertas));
    m=mundo({janelas:[janela(ESCOPO,{recusaFoco:true})]});await m.emitir('notificationclick',{notification:fecha()});
    t('toque: se o sistema recusar o foco, ainda assim avisa a página (e não abre outra janela)',m.janelas[0].msgs.length===1&&m.abertas.length===0,JSON.stringify(m.janelas[0].msgs));
    m=mundo({janelas:[janela(ESCOPO)]});await m.emitir('notificationclick',{notification:{close(){},data:null}});
    t('toque num aviso sem dados: funciona na mesma',m.janelas[0].msgs.length===1&&m.janelas[0].msgs[0].tag==='',JSON.stringify(m.janelas[0].msgs));
  }
  { // subscrição renovada
    const j=(url)=>({url,msgs:[],postMessage(x){this.msgs.push(x);}});
    const m=mundo({janelas:[j(ESCOPO),j(ESCOPO+'x.html')]});await m.emitir('pushsubscriptionchange');
    t('subscrição trocada: avisa todas as janelas abertas para a registarem de novo',m.janelas.every(x=>JSON.stringify(x.msgs)===JSON.stringify([{bm:'push-mudou'}])),JSON.stringify(m.janelas.map(x=>x.msgs)));
    const m2=mundo({janelas:[]});let ok=true;try{await m2.emitir('pushsubscriptionchange');}catch(e){ok=false;}
    t('subscrição trocada sem janelas abertas: não falha (fica para o arranque seguinte)',ok);
  }
  { // ficheiros ao lado
    const manifest=JSON.parse(fs.readFileSync(path.join(RAIZ,'manifest.json'),'utf8'));
    t('o sw.js está na mesma pasta do index.html e do manifesto: o escopo apanha a plataforma toda e o «start_url» cai dentro dele',fs.existsSync(path.join(RAIZ,'index.html'))&&manifest.scope==='./'&&manifest.start_url==='./',JSON.stringify([manifest.scope,manifest.start_url]));
    const b=fs.readFileSync(path.join(RAIZ,'badge-96.png'));
    const png=decodificar(b);
    t('badge-96.png é 96×96 RGBA',png.w===96&&png.h===96&&png.tipo===6&&png.prof===8,JSON.stringify([png.w,png.h,png.tipo,png.prof]));
    let transp=0,opaco=0,naoBranco=0;for(let i=0;i<png.px.length;i+=4){const a=png.px[i+3];if(a===0)transp++;else{if(a>0)opaco++;if(png.px[i]<250||png.px[i+1]<250||png.px[i+2]<250)naoBranco++;}}
    t('badge-96.png é só silhueta: pixels brancos sobre transparente (o Android só usa a transparência)',naoBranco===0&&transp>3000&&opaco>1500,JSON.stringify({transp,opaco,naoBranco}));
    t('badge-96.png não é um quadrado cheio (há margem transparente em todos os lados)',margemTransparente(png),'');
    const i=decodificar(fs.readFileSync(path.join(RAIZ,'icon-192.png')));
    t('icon-192.png existe (192×192)',i.w===192&&i.h===192,JSON.stringify([i.w,i.h]));
  }

  // ---------- B) Chromium a sério ----------
  const {chromium}=require('playwright');
  const PORTA=8810;
  const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);
    if(u==='/'){s.writeHead(200,{'content-type':'text/html; charset=utf-8'});return s.end('<!doctype html><title>sw</title><p>teste do service worker</p>');}
    const f=path.join(RAIZ,u.replace(/^\/+/,''));if(!f.startsWith(RAIZ)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end('');}
    s.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':(f.endsWith('.png')?'image/png':'application/octet-stream')});s.end(fs.readFileSync(f));});
  await new Promise(r=>srv.listen(PORTA,r));
  const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const ctx=await b.newContext();await ctx.grantPermissions(['notifications'],{origin:'http://localhost:'+PORTA});
    const p=await ctx.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));await p.goto('http://localhost:'+PORTA+'/');
    const perm=await p.evaluate(()=>Notification.permission);
    const reg=await p.evaluate(async()=>{const r=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;return {scope:r.scope,activo:!!r.active};});
    t('Chromium: o sw.js regista-se e fica ativo, com o escopo na raiz da plataforma',reg.activo&&reg.scope==='http://localhost:'+PORTA+'/',JSON.stringify(reg));
    for(const f of ['icon-192.png','badge-96.png']){const r=await p.evaluate(async f=>{const x=await fetch(f);return [x.status,x.headers.get('content-type')];},f);t('Chromium: '+f+' é servido (200, image/png)',r[0]===200&&r[1]==='image/png',JSON.stringify(r));}
    if(perm!=='granted'){
      console.log('  (B) este Chromium não mostra notificações (permissão: '+perm+'): ficam por fazer as verificações das notificações a sério; a lógica ficou provada em A)');
    }else{
      const cdp=await ctx.newCDPSession(p);await cdp.send('ServiceWorker.enable');const regs=[];cdp.on('ServiceWorker.workerRegistrationUpdated',e=>{for(const x of e.registrations)regs.push(x);});
      await p.waitForTimeout(600);
      const regId=()=>regs[regs.length-1].registrationId;
      const empurrar=d=>cdp.send('ServiceWorker.deliverPushMessage',{origin:'http://localhost:'+PORTA,registrationId:regId(),data:typeof d==='string'?d:JSON.stringify(d)});
      const lista=()=>p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return (await r.getNotifications()).map(n=>({t:n.title,b:n.body,tag:n.tag,d:n.data,icon:n.icon,badge:n.badge,renotify:n.renotify}));});
      const esperar=async(f)=>{for(let i=0;i<40;i++){const l=await lista();if(f(l))return l;await p.waitForTimeout(150);}return lista();};
      await empurrar(aviso());
      let l=await esperar(x=>x.length>=1);
      t('Chromium: um push cria uma notificação com o texto, a etiqueta e os ícones certos',l.length===1&&l[0].t==='Bimby Motorrad'&&l[0].b==='Tens 1 lead nova'&&l[0].tag==='lead'&&l[0].icon.endsWith('/icon-192.png')&&l[0].badge.endsWith('/badge-96.png')&&l[0].renotify===true,JSON.stringify(l));
      await empurrar(aviso());
      l=await esperar(x=>x.length===1&&x[0].d&&x[0].d.n===2);
      t('Chromium: o segundo push substitui o primeiro e soma («Tens 2 leads novas»)',l.length===1&&l[0].b==='Tens 2 leads novas'&&l[0].d.n===2,JSON.stringify(l));
      await empurrar(aviso({tag:'docs',b:'Há 1 negócio com os documentos completos',bp:'Há {n} negócios com os documentos completos'}));
      l=await esperar(x=>x.length>=2);
      t('Chromium: etiquetas diferentes convivem (leads e documentos)',l.length===2&&l.some(x=>x.tag==='docs'&&x.b==='Há 1 negócio com os documentos completos')&&l.some(x=>x.tag==='lead'&&x.d.n===2),JSON.stringify(l));
      await empurrar('isto não é JSON');
      l=await esperar(x=>x.some(y=>y.tag==='bimby'));
      t('Chromium: um push que não é JSON mostra o aviso genérico',l.some(x=>x.tag==='bimby'&&x.b==='Tens novidades na plataforma.'),JSON.stringify(l));
    }
    t('Chromium: a página não teve erros',erros.length===0,erros.join('|'));
  }finally{await b.close();srv.close();}

  let falhas=0;for(const [d,ok,extra] of R){if(!ok)falhas++;console.log(`${ok?'✓':'✗'} ${d}${ok?'':'\n    '+extra}`);}
  console.log(`\n${R.length-falhas}/${R.length} verificações corretas`);
  process.exit(falhas?1:0);
})().catch(e=>{console.error('ERRO',e);process.exit(1);});

// ---------- PNG à mão (sem bibliotecas): chega para ver a silhueta ----------
function decodificar(buf){
  let p=8,w=0,h=0,prof=0,tipo=0;const idat=[];
  while(p<buf.length){const n=buf.readUInt32BE(p),tp=buf.toString('latin1',p+4,p+8),d=buf.subarray(p+8,p+8+n);
    if(tp==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);prof=d[8];tipo=d[9];}else if(tp==='IDAT')idat.push(d);
    p+=12+n;}
  if(tipo!==6||prof!==8)return {w,h,prof,tipo,px:Buffer.alloc(0)};
  const raw=zlib.inflateSync(Buffer.concat(idat)),bpp=4,linha=w*bpp,px=Buffer.alloc(h*linha);
  for(let y=0;y<h;y++){const f=raw[y*(linha+1)];
    for(let x=0;x<linha;x++){const c=raw[y*(linha+1)+1+x],a=x>=bpp?px[y*linha+x-bpp]:0,b=y>0?px[(y-1)*linha+x]:0,cc=(x>=bpp&&y>0)?px[(y-1)*linha+x-bpp]:0;
      let v;if(f===0)v=c;else if(f===1)v=c+a;else if(f===2)v=c+b;else if(f===3)v=c+((a+b)>>1);else{const pp=a+b-cc,pa=Math.abs(pp-a),pb=Math.abs(pp-b),pc=Math.abs(pp-cc);v=c+((pa<=pb&&pa<=pc)?a:(pb<=pc?b:cc));}
      px[y*linha+x]=v&255;}}
  return {w,h,prof,tipo,px};
}
function margemTransparente(png){
  const {w,h,px}=png;const opaco=(x,y)=>px[(y*w+x)*4+3]>0;
  for(let i=0;i<w;i++){if(opaco(i,0)||opaco(i,h-1))return false;}
  for(let j=0;j<h;j++){if(opaco(0,j)||opaco(w-1,j))return false;}
  return true;
}
