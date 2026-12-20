// Alertas push na página (2026-12-19): o botão «Ligar alertas» nos quatro sítios onde há menu da conta, ligar, desligar, voltar sozinho
// ao arrancar, «Sair», e o que o service worker pede à página. Supabase simulado; o service worker é o sw.js a sério (registado pela
// página sob a CSP dela); só o gestor de push do navegador é de mentira (o do Chromium precisa dos servidores da Google).
// Verifica: quem vê o botão (perfis, navegador sem push, iPhone sem a app instalada, notificações bloqueadas); a autorização pedida logo
// ao tocar, antes de qualquer pedido à rede; o que se manda ao servidor (subscrição e chave pública); recusas e falhas com mensagem clara
// e sem ficar a meio; desligar (mesmo que o servidor falhe); subscrição que já existia ou criada com outra chave; ao arrancar só volta
// a ligar quem já tinha ligado (e nunca mexe em quem não ligou); «Sair» tira o dispositivo e voltar a entrar recoloca-o; outra pessoa no
// mesmo dispositivo não herda os alertas; mensagens do service worker; e o aviso do computador das EOTs não se repete com o push ligado.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PORTA=+process.env.PORTA||8811;
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end('');}
  s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':(f.endsWith('.js')?'text/javascript':(f.endsWith('.json')?'application/json':(f.endsWith('.png')?'image/png':'application/octet-stream')))});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin'},v1:{id:'v1',nome:'Vendedor Um',role:'vendedor'},v2:{id:'v2',nome:'Vendedor Dois',role:'vendedor'},
  f1:{id:'f1',nome:'Financeira Um',role:'financeiro'},s1:{id:'s1',nome:'Secretaria Um',role:'secretario'},a1:{id:'a1',nome:'Assessor Um',role:'assessor'},
  e1:{id:'e1',nome:'Externo Um',role:'eventos'},p1:{id:'p1',nome:'Pendente Um',role:'pendente'}};
for(const k in PERFIS)PERFIS[k].linha='motorrad';
// chave pública do serviço (65 bytes a começar em 4, como uma chave P-256 não comprimida; esta é só para o teste e não serve a nada)
const CHAVE=Buffer.concat([Buffer.from([4]),Buffer.from(Array.from({length:64},(_,i)=>(i*7+3)&255))]).toString('base64url');
const CHAVE2=Buffer.concat([Buffer.from([4]),Buffer.from(Array.from({length:64},(_,i)=>(i*11+9)&255))]).toString('base64url');
const est={},chamadas=[],tempo=[];
const zerar=()=>{Object.assign(est,{chave:CHAVE,eot:true,estadoFalha:false,registarFalha:false,removerFalha:false,login:null,leituras:0});chamadas.length=0;tempo.length=0;};zerar();
const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(est.login||quem),refresh_token:'rt2'});
  const rpc=(u.match(/rest\/v1\/rpc\/(push_[a-z_]+)/)||[])[1];
  if(rpc){let corpo={};try{corpo=JSON.parse(r.request().postData()||'{}');}catch(e){}
    chamadas.push({rpc,corpo,auth:r.request().headers()['authorization'],m});tempo.push('rpc:'+rpc);
    if(rpc==='push_estado')return est.estadoFalha?json({message:'falha de teste'},500):json({chave:est.chave,eot:est.eot});
    if(rpc==='push_registar'){if(est.registarFalha)return json({code:'42501',message:'Sem permissão'},403);
      const ok=/^https:\/\/\S+$/.test(corpo.p_endpoint||'')&&(corpo.p_p256dh||'').length>=80&&(corpo.p_p256dh||'').length<=100&&(corpo.p_auth||'').length>=16&&(corpo.p_auth||'').length<=40;
      return ok?r.fulfill({status:204,body:''}):json({code:'22023',message:'Subscrição inválida'},400);}
    if(rpc==='push_remover')return est.removerFalha?json({message:'falha de teste'},500):r.fulfill({status:204,body:''});
    return json({message:'rpc desconhecida'},404);}
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='profiles'){const id=(u.match(/[?&]id=eq\.([^&]+)/)||[])[1];return json(id?[PERFIS[id]].filter(Boolean):Object.values(PERFIS));}
  if(t==='baviera_control'&&m==='GET')est.leituras++;
  return json([]);};
const iPhone='Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[],avisosErro=[];const T={};
  // c: {permissao, resposta, semPush, sub:{endpoint,chave}, standalone, flag, movel, ua, tema}
  const abrir=async(quem,c)=>{c=c||{};
    const ctx=await b.newContext(Object.assign({viewport:c.vp||(c.movel?{width:390,height:844}:{width:1440,height:900}),colorScheme:c.tema==='escuro'?'dark':'light'},c.movel?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{},c.ua?{userAgent:c.ua}:{}));
    await ctx.exposeFunction('__ev',n=>{tempo.push(n);});
    await ctx.addInitScript(([t,tm,flag])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);if(flag)localStorage.setItem('bm_push',flag);}catch(e){}},[jwt(quem),c.tema||'claro',c.flag||'']);
    await ctx.addInitScript(cfg=>{
      const E=window.__push={eventos:[],sub:null,perm:cfg.permissao||'default',n:0,paginaAvisos:[],toasts:[]};const ev=n=>{E.eventos.push(n);try{window.__ev(n);}catch(e){}};
      // tudo o que passou pelo aviso no fundo do ecrã (o último texto esconde os anteriores, e um «Gravado» a piscar também conta)
      const vigiar=()=>{new MutationObserver(()=>{const x=document.getElementById('bm-toast');if(x&&/\bshow\b/.test(x.className)){const s=(x.innerText||'').trim();if(s&&E.toasts[E.toasts.length-1]!==s)E.toasts.push(s);}}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});};
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',vigiar);else vigiar();
      const N=function(t,o){E.paginaAvisos.push({t,body:o&&o.body});};N.prototype.close=function(){};
      Object.defineProperty(N,'permission',{get:()=>E.perm});
      N.requestPermission=async()=>{ev('permissao');E.perm=cfg.resposta||'granted';return E.perm;};
      window.Notification=N;
      if(cfg.semPush){try{delete window.PushManager;}catch(e){}}
      const bytes=b=>{const t=b.replace(/-/g,'+').replace(/_/g,'/');const s=atob(t+'='.repeat((4-t.length%4)%4));const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;};
      const b64u=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
      const mk=(endpoint,chave)=>({endpoint,options:{applicationServerKey:bytes(chave)},chave,toJSON(){return {endpoint,keys:{p256dh:'B'+'p'.repeat(86),auth:'a'.repeat(22)}};},unsubscribe:async()=>{ev('unsubscribe');E.sub=null;return true;}});
      const gestor={getSubscription:async()=>E.sub,subscribe:async o=>{ev('subscribe');E.opcoes={userVisibleOnly:o.userVisibleOnly,chave:b64u(o.applicationServerKey)};E.sub=mk('https://fcm.googleapis.com/fcm/send/teste-'+(++E.n),E.opcoes.chave);return E.sub;}};
      try{Object.defineProperty(ServiceWorkerRegistration.prototype,'pushManager',{configurable:true,get(){return gestor;}});}catch(e){}
      if(cfg.sub)E.sub=mk(cfg.sub.endpoint,cfg.sub.chave);
      if(cfg.standalone)Object.defineProperty(navigator,'standalone',{value:true,configurable:true});
    },{permissao:c.permissao,resposta:c.resposta,semPush:c.semPush,sub:c.sub,standalone:c.standalone});
    await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&/Content Security|Refused|service worker|ServiceWorker/i.test(m.text()))erros.push(quem+' (consola): '+m.text().slice(0,200));});
    const pronta=async()=>{await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&S.screen&&S.screen!=='loading',null,{timeout:30000}).catch(()=>{});await p.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});await p.waitForTimeout(500);};
    if(c.preRegistar){ // o dispositivo já tinha o service worker (registado quando alguém ligou os alertas, noutra sessão)
      await p.goto(`http://localhost:${PORTA}/sw.js`);await p.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;});tempo.length=0;chamadas.length=0;}
    await p.goto(`http://localhost:${PORTA}/`);await pronta();
    return {ctx,p};};
  const eventos=p=>p.evaluate(()=>window.__push.eventos.slice());
  const botao=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s||'[data-action="push-menu"]');if(!e)return null;const r=e.getBoundingClientRect();return {txt:(e.textContent||'').replace(/\s+/g,' ').trim(),aria:e.getAttribute('aria-label'),title:e.getAttribute('title'),on:e.classList.contains('on'),cor:getComputedStyle(e).color,w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y),cortado:((e.querySelector('svg')||{innerHTML:''}).innerHTML.indexOf('m2 2 20 20')>=0)};},sel);
  const toastTxt=p=>p.evaluate(()=>{const t=document.getElementById('bm-toast');return t&&/\bshow\b/.test(t.className)?{txt:t.innerText.trim(),role:t.getAttribute('role')}:null;});
  const flag=p=>p.evaluate(()=>localStorage.getItem('bm_push'));
  const regs=p=>p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistrations();return r.map(x=>({escopo:x.scope,sw:(x.active||x.installing||x.waiting||{}).scriptURL}));});
  const esperar=(p,f,arg)=>p.waitForFunction(f,arg,{timeout:10000}).catch(()=>{});
  const so=nome=>chamadas.filter(c=>c.rpc===nome);
  const quemE=auth=>{try{return JSON.parse(Buffer.from(String(auth||'').replace(/^Bearer /,'').split('.')[1],'base64url').toString()).sub;}catch(e){return null;}};

  // ---------------- quem vê o botão ----------------
  zerar();
  let {ctx,p}=await abrir('v1');
  T.vendBotao=await botao(p,'.vnav-quemlinha [data-action="push-menu"]');
  T.vendCaixa=await p.evaluate(()=>{const side=document.querySelector('.sidebar').getBoundingClientRect();const caixas=[...document.querySelectorAll('.vnav-fbs > *, .vnav-quemlinha > *')].filter(e=>e.offsetParent!==null);
    const rs=caixas.map(e=>e.getBoundingClientRect());const nome=document.querySelector('.vnav-quem').getBoundingClientRect();const sino=document.querySelector('.vnav-quemlinha [data-action="push-menu"]').getBoundingClientRect();
    return {n:caixas.length,fbs:[...document.querySelectorAll('.vnav-fbs > *')].filter(e=>e.offsetParent!==null).length,dentro:rs.every(r=>r.left>=side.left-0.5&&r.right<=side.right+0.5),sobrepoe:rs.some((r,i)=>rs.some((q,j)=>j>i&&r.left<q.right-0.5&&q.left<r.right-0.5&&r.top<q.bottom-0.5&&q.top<r.bottom-0.5)),sinoNaLinhaDoNome:Math.abs((sino.top+sino.height/2)-(nome.top+nome.height/2))<12&&sino.left>=nome.left};});
  await p.screenshot({path:path.join(__dirname,'push_vendedor_desligado.png')});
  T.vendSemSW=await regs(p);T.vendSemRpc=chamadas.length;T.vendEventos=await eventos(p);
  await ctx.close();

  zerar();({ctx,p}=await abrir('c1'));
  T.chefeBotao=await botao(p,'.gpp-foot [data-action="push-menu"]');
  T.chefeCaixa=await p.evaluate(()=>{const f=document.querySelector('.gpp-foot');const r=f.getBoundingClientRect();const bs=[...f.children].filter(e=>e.offsetParent!==null).map(e=>e.getBoundingClientRect());return {n:bs.length,dentro:bs.every(x=>x.left>=r.left-0.5&&x.right<=r.right+0.5&&x.bottom<=innerHeight+0.5),largura:Math.round(r.width)};});
  await p.screenshot({path:path.join(__dirname,'push_chefe_desktop.png')});
  await ctx.close();

  zerar();({ctx,p}=await abrir('c1',{movel:true}));
  await p.click('[data-action="gpp-mais"]');await p.waitForTimeout(300);
  T.chefeMovel=await botao(p,'.gpp-sheet-item[data-action="push-menu"]');
  T.chefeMovelCaixa=await p.evaluate(()=>{const it=[...document.querySelectorAll('.gpp-sheet-item')].filter(e=>e.closest('.gpp-sheet-grid')&&/Tema|Password|Sair|alertas|Alertas/.test(e.textContent)).map(e=>e.getBoundingClientRect());return {n:it.length,mesmaLinha:new Set(it.map(r=>Math.round(r.top))).size,dentro:it.every(r=>r.left>=0&&r.right<=innerWidth),scrollX:document.documentElement.scrollWidth>innerWidth};});
  await p.screenshot({path:path.join(__dirname,'push_chefe_movel.png')});
  await ctx.close();

  for(const q of ['f1','s1','a1']){zerar();({ctx,p}=await abrir(q));
    await p.click('.conta-btn');await p.waitForTimeout(200);
    T['menu_'+q]=await botao(p,'.conta-menu [data-action="push-menu"]');
    if(q==='f1')await p.screenshot({path:path.join(__dirname,'push_menu_conta.png')});
    await ctx.close();}
  for(const q of ['e1','p1']){zerar();({ctx,p}=await abrir(q,{flag:q}));
    T['inelegivel_'+q]={botao:await botao(p),modo:await p.evaluate(()=>pushModo()),elegivel:await p.evaluate(()=>pushElegivel()),rpc:chamadas.length};await ctx.close();}
  zerar();({ctx,p}=await abrir('v1',{semPush:true}));T.semPush={botao:await botao(p),modo:await p.evaluate(()=>pushModo())};await ctx.close();

  // ---------------- iPhone ----------------
  zerar();({ctx,p}=await abrir('v1',{ua:iPhone,movel:true}));
  // no telemóvel o menu do vendedor é a gaveta: abre-se e o botão vê-se
  await p.evaluate(()=>{S.sidebarOpen=true;render();});await p.waitForTimeout(250);
  T.iosBotao=await botao(p,'.vnav-quemlinha [data-action="push-menu"]');
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await p.waitForTimeout(250);
  T.iosModal=await p.evaluate(()=>{const m=document.getElementById('push-bd');if(!m)return null;return {titulo:(m.querySelector('#push-tit')||{}).textContent,passos:[...m.querySelectorAll('li')].map(x=>x.textContent),dialogo:!!m.querySelector('[role="dialog"][aria-modal="true"]'),foco:document.activeElement&&document.activeElement.id,cfMsg:!!document.getElementById('cf-msg')};});
  await p.screenshot({path:path.join(__dirname,'push_ios_aviso.png')});
  await p.keyboard.press('Escape');await p.waitForTimeout(150);
  T.iosFechou=await p.evaluate(()=>!document.getElementById('push-bd'));
  T.iosSemNada={eventos:await eventos(p),rpc:chamadas.length,sw:await regs(p)};
  await ctx.close();
  zerar();({ctx,p}=await abrir('v1',{ua:iPhone,standalone:true,movel:true}));
  await p.evaluate(()=>{S.sidebarOpen=true;render();});await p.waitForTimeout(250);
  T.iosInstaladaBotao=await botao(p,'.vnav-quemlinha [data-action="push-menu"]');
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>S.pushOn);
  T.iosInstaladaLiga={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.map(c=>c.rpc),modal:await p.evaluate(()=>!!document.getElementById('push-bd'))};
  await ctx.close();

  // ---------------- notificações bloqueadas ----------------
  zerar();({ctx,p}=await abrir('v1',{permissao:'denied'}));
  T.bloqBotao=await botao(p,'.vnav-quemlinha [data-action="push-menu"]');
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await p.waitForTimeout(250);
  T.bloqModal=await p.evaluate(()=>{const m=document.getElementById('push-bd');return m?{titulo:m.querySelector('#push-tit').textContent,passos:m.querySelectorAll('li').length}:null;});
  T.bloqSemNada={eventos:await eventos(p),rpc:chamadas.length};
  await ctx.close();

  // ---------------- ligar ----------------
  zerar();({ctx,p}=await abrir('v1'));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>S.pushOn);await p.waitForTimeout(300);
  T.ligaOrdem=tempo.slice();
  T.ligaEstado={on:await p.evaluate(()=>S.pushOn),flag:await flag(p),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]'),toast:await toastTxt(p),sw:await regs(p),opcoes:await p.evaluate(()=>window.__push.opcoes),toasts:await p.evaluate(()=>window.__push.toasts.slice())};
  T.ligaRegistar=so('push_registar')[0];T.ligaEstadoRpc=so('push_estado')[0];
  await p.screenshot({path:path.join(__dirname,'push_vendedor_ligado.png')});
  // desligar
  const epLigado=await p.evaluate(()=>window.__push.sub&&window.__push.sub.endpoint);
  tempo.length=0;await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>!S.pushOn);await p.waitForTimeout(300);
  T.desliga={on:await p.evaluate(()=>S.pushOn),flag:await flag(p),sub:await p.evaluate(()=>window.__push.sub),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]'),toast:await toastTxt(p),remover:so('push_remover').map(c=>c.corpo),ep:epLigado,ordem:tempo.slice(),toasts:await p.evaluate(()=>window.__push.toasts.slice())};
  await ctx.close();

  // duplo toque: só uma ligação
  zerar();({ctx,p}=await abrir('v1'));
  await p.evaluate(()=>{pushMenu();pushMenu();});await esperar(p,()=>S.pushOn);await p.waitForTimeout(300);
  T.duplo={registar:so('push_registar').length,estado:so('push_estado').length,subscribe:(await eventos(p)).filter(x=>x==='subscribe').length,permissao:(await eventos(p)).filter(x=>x==='permissao').length};
  await ctx.close();

  // autorização recusada
  zerar();({ctx,p}=await abrir('v1',{resposta:'denied'}));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await p.waitForTimeout(500);
  T.recusa={toast:await toastTxt(p),on:await p.evaluate(()=>S.pushOn),flag:await flag(p),rpc:chamadas.length,eventos:await eventos(p),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]'),sw:await regs(p)};
  await ctx.close();
  // autorização ignorada (fechou a pergunta sem responder)
  zerar();({ctx,p}=await abrir('v1',{resposta:'default'}));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await p.waitForTimeout(500);
  T.ignorada={toast:await toastTxt(p),on:await p.evaluate(()=>S.pushOn),rpc:chamadas.length,botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]')};
  await ctx.close();
  // servidor ainda sem chaves
  zerar();est.chave=null;({ctx,p}=await abrir('v1'));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await p.waitForTimeout(600);
  T.semChaves={toast:await toastTxt(p),on:await p.evaluate(()=>S.pushOn),flag:await flag(p),rpc:chamadas.map(c=>c.rpc),eventos:await eventos(p),sw:await regs(p)};
  await ctx.close();
  // servidor recusa o registo
  zerar();est.registarFalha=true;({ctx,p}=await abrir('v1'));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await p.waitForTimeout(700);
  T.registarFalha={toast:await toastTxt(p),on:await p.evaluate(()=>S.pushOn),flag:await flag(p),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]'),ocupado:await p.evaluate(()=>!!S._pushOcup)};
  est.registarFalha=false;await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>S.pushOn);
  T.registarDepois={on:await p.evaluate(()=>S.pushOn),flag:await flag(p),subscribe:(await eventos(p)).filter(x=>x==='subscribe').length};
  await ctx.close();
  // erro ao pedir o estado ao servidor
  zerar();est.estadoFalha=true;({ctx,p}=await abrir('v1'));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await p.waitForTimeout(600);
  T.estadoFalha={toast:await toastTxt(p),on:await p.evaluate(()=>S.pushOn),eventos:await eventos(p)};
  await ctx.close();
  // subscrição que já existia, com a mesma chave: reaproveita-se
  zerar();({ctx,p}=await abrir('v1',{sub:{endpoint:'https://fcm.googleapis.com/fcm/send/antiga',chave:CHAVE}}));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>S.pushOn);await p.waitForTimeout(200);
  T.reaproveita={eventos:await eventos(p),registar:so('push_registar').map(c=>c.corpo.p_endpoint)};
  await ctx.close();
  // subscrição criada com outra chave: refaz-se
  zerar();({ctx,p}=await abrir('v1',{sub:{endpoint:'https://fcm.googleapis.com/fcm/send/chave-velha',chave:CHAVE2}}));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>S.pushOn);await p.waitForTimeout(200);
  T.refaz={eventos:await eventos(p),registar:so('push_registar').map(c=>c.corpo.p_endpoint),chave:await p.evaluate(()=>window.__push.opcoes&&window.__push.opcoes.chave)};
  await ctx.close();
  // desligar com o servidor em baixo
  zerar();({ctx,p}=await abrir('v1'));
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>S.pushOn);est.removerFalha=true;tempo.length=0;
  await p.click('.vnav-quemlinha [data-action="push-menu"]');await esperar(p,()=>!S.pushOn);await p.waitForTimeout(300);
  T.desligaFalha={on:await p.evaluate(()=>S.pushOn),flag:await flag(p),sub:await p.evaluate(()=>window.__push.sub),toast:await toastTxt(p),ordem:tempo.slice()};
  await ctx.close();

  // ---------------- ao arrancar ----------------
  zerar();({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v1'}));
  await esperar(p,()=>S.pushOn);await p.waitForTimeout(300);
  T.arranque={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.map(c=>c.rpc),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]'),sw:await regs(p),eventos:await eventos(p),toast:await toastTxt(p),eot:await p.evaluate(()=>S.pushEot),toasts:await p.evaluate(()=>window.__push.toasts.slice())};
  await ctx.close();
  zerar();({ctx,p}=await abrir('v1',{permissao:'default',flag:'v1'}));
  T.arranqueSemPermissao={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.length,eventos:await eventos(p),sw:await regs(p),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]')};
  await ctx.close();
  zerar();({ctx,p}=await abrir('v1',{permissao:'granted'}));
  T.arranqueSemFlag={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.length,eventos:await eventos(p),sw:await regs(p),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]')};
  await ctx.close();
  zerar();({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v2',preRegistar:true,sub:{endpoint:'https://fcm.googleapis.com/fcm/send/do-outro',chave:CHAVE}}));
  await esperar(p,()=>window.__push.eventos.includes('unsubscribe'));await p.waitForTimeout(300);
  T.outraPessoa={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.length,eventos:await eventos(p),flag:await flag(p),sub:await p.evaluate(()=>window.__push.sub),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]')};
  await ctx.close();
  zerar();est.chave=null;({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v1'}));await p.waitForTimeout(500);
  T.arranqueSemChaves={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.map(c=>c.rpc),toast:await toastTxt(p),eventos:await eventos(p)};
  await ctx.close();
  zerar();est.estadoFalha=true;({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v1'}));await p.waitForTimeout(500);
  T.arranqueEstadoFalha={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.map(c=>c.rpc),toast:await toastTxt(p),erro:await p.evaluate(()=>!!document.querySelector('[role="alert"]'))};
  await ctx.close();
  zerar();({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v1',sub:{endpoint:'https://fcm.googleapis.com/fcm/send/chave-velha',chave:CHAVE2}}));
  await esperar(p,()=>S.pushOn);await p.waitForTimeout(300);
  T.arranqueChaveTrocada={eventos:await eventos(p),registar:so('push_registar').map(c=>c.corpo.p_endpoint)};
  await ctx.close();

  // ---------------- Sair e voltar a entrar ----------------
  zerar();({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v1'}));
  await esperar(p,()=>S.pushOn);await p.waitForTimeout(200);
  const epAntes=await p.evaluate(()=>window.__push.sub.endpoint);tempo.length=0;chamadas.length=0;
  await p.evaluate(()=>{(document.querySelector('.vnav-fbs [data-action="logout"]')||{click(){}}).click();});await esperar(p,()=>S.screen==='login');await p.waitForTimeout(400);
  T.sair={ecra:await p.evaluate(()=>S.screen),on:await p.evaluate(()=>S.pushOn),flag:await flag(p),sub:await p.evaluate(()=>window.__push.sub),remover:so('push_remover').map(c=>({ep:c.corpo.p_endpoint,quem:quemE(c.auth)})),epAntes,ordem:tempo.slice(),toasts:await p.evaluate(()=>window.__push.toasts.slice())};
  // a mesma pessoa volta a entrar: os alertas voltam sozinhos
  tempo.length=0;chamadas.length=0;await p.evaluate(()=>{S.screen='login';render();});await p.fill('#f-email','v1@teste.pt');await p.fill('#f-pw','segredo123');await p.click('[data-action="login"]');
  await esperar(p,()=>S.pushOn);await p.waitForTimeout(300);
  T.voltaEntrar={on:await p.evaluate(()=>S.pushOn),rpc:chamadas.map(c=>c.rpc),registar:so('push_registar').map(c=>c.corpo.p_endpoint),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]'),subscribe:(await eventos(p)).filter(x=>x==='subscribe').length,unsub:(await eventos(p)).filter(x=>x==='unsubscribe').length};
  // sair outra vez e entrar OUTRA pessoa: não herda
  await p.evaluate(()=>{(document.querySelector('.vnav-fbs [data-action="logout"]')||{click(){}}).click();});await esperar(p,()=>S.screen==='login');await p.waitForTimeout(300);
  est.login='v2';chamadas.length=0;await p.fill('#f-email','v2@teste.pt');await p.fill('#f-pw','segredo123');await p.click('[data-action="login"]');
  await esperar(p,()=>S.me&&S.me.id==='v2'&&S.screen!=='login'&&S.screen!=='loading');await p.waitForTimeout(500);
  T.outraEntra={eu:await p.evaluate(()=>S.me&&S.me.id),on:await p.evaluate(()=>S.pushOn),flag:await flag(p),rpc:chamadas.map(c=>c.rpc),sub:await p.evaluate(()=>window.__push.sub),botao:await botao(p,'.vnav-quemlinha [data-action="push-menu"]')};
  await ctx.close();
  // sair sem alertas ligados: nada a fazer no servidor
  zerar();({ctx,p}=await abrir('v1'));
  await p.evaluate(()=>{(document.querySelector('.vnav-fbs [data-action="logout"]')||{click(){}}).click();});await esperar(p,()=>S.screen==='login');await p.waitForTimeout(300);
  T.sairSem={ecra:await p.evaluate(()=>S.screen),rpc:chamadas.length,eventos:await eventos(p)};
  await ctx.close();

  // ---------------- o que o service worker pede à página ----------------
  zerar();({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v1'}));
  await esperar(p,()=>S.pushOn);await p.waitForTimeout(300);
  const lei0=est.leituras;chamadas.length=0;
  await p.evaluate(()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{bm:'push-aberto',tag:'lead'}})));await p.waitForTimeout(900);
  T.msgAberto={leituras:est.leituras-lei0};
  await p.evaluate(()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{bm:'push-mudou'}})));await p.waitForTimeout(900);
  T.msgMudou={rpc:chamadas.map(c=>c.rpc)};
  const lei1=est.leituras;chamadas.length=0;
  for(const d of ['texto',null,42,{bm:'outra-coisa'},{},[1]])await p.evaluate(d=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:d})),d);await p.waitForTimeout(500);
  T.msgOutras={leituras:est.leituras-lei1,rpc:chamadas.length};
  await ctx.close();
  zerar();({ctx,p}=await abrir('v1',{permissao:'granted',flag:'v1'}));
  await p.evaluate(()=>{S.me=null;});const lei2=est.leituras;chamadas.length=0;
  await p.evaluate(()=>{navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{bm:'push-aberto'}}));navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{bm:'push-mudou'}}));});await p.waitForTimeout(500);
  T.msgSemSessao={leituras:est.leituras-lei2,rpc:chamadas.length};
  await ctx.close();

  // ---------------- o aviso do computador das EOTs não se repete ----------------
  const avisoEot=(p)=>p.evaluate(()=>{window.__push.paginaAvisos.length=0;
    Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});
    const orig=window.notifLista;let L=[];window.notifLista=()=>L;_notifVistos=null;notifAnunciar();
    L=[{contrato:'E9',eot:{cliente:'Cliente X'},ultimo:{id:5,autor_nome:'Alguém',texto:'olá'}}];notifAnunciar();
    window.notifLista=orig;return window.__push.paginaAvisos.length;});
  zerar();({ctx,p}=await abrir('c1',{permissao:'granted',flag:'c1'}));await esperar(p,()=>S.pushOn);
  T.eotComPush=await avisoEot(p);
  await p.evaluate(()=>{S.pushOn=false;S.pushEot=true;});T.eotSemPush=await avisoEot(p);
  await ctx.close();
  // a regra das EOTs desligada no servidor (push_estado devolve eot:false): a página fica a sabê-lo sozinha e mantém o seu aviso
  zerar();est.eot=false;({ctx,p}=await abrir('c1',{permissao:'granted',flag:'c1'}));await esperar(p,()=>S.pushOn);
  T.eotRegraOff={pushEot:await p.evaluate(()=>S.pushEot),aviso:await avisoEot(p)};
  await ctx.close();

  // ---------------- escuro e telemóvel ----------------
  zerar();({ctx,p}=await abrir('v1',{tema:'escuro',permissao:'granted',flag:'v1'}));await esperar(p,()=>S.pushOn);
  T.escuroOn=await botao(p,'.vnav-quemlinha [data-action="push-menu"]');await p.screenshot({path:path.join(__dirname,'push_vendedor_escuro.png')});
  await ctx.close();
  zerar();({ctx,p}=await abrir('f1',{tema:'escuro',permissao:'granted',flag:'f1'}));await esperar(p,()=>S.pushOn);
  await p.click('.conta-btn');await p.waitForTimeout(200);
  T.menuLigado=await botao(p,'.conta-menu [data-action="push-menu"]');
  T.menuCor=await p.evaluate(()=>getComputedStyle(document.querySelector('.conta-menu [data-action="push-menu"] .ic')).color);
  await p.screenshot({path:path.join(__dirname,'push_menu_conta_ligado.png')});
  await ctx.close();
  zerar();({ctx,p}=await abrir('c1',{movel:true,tema:'escuro',permissao:'granted',flag:'c1'}));await esperar(p,()=>S.pushOn);
  await p.click('[data-action="gpp-mais"]');await p.waitForTimeout(300);
  T.sheetLigado=await botao(p,'.gpp-sheet-item[data-action="push-menu"]');
  T.sheetCor=await p.evaluate(()=>getComputedStyle(document.querySelector('.gpp-sheet-item[data-action="push-menu"] .gpp-sheet-ic')).color);
  await ctx.close();

  // ---------------- sem alertas ligados, nada muda para quem não os quer ----------------
  zerar();({ctx,p}=await abrir('v1'));
  T.semAlertas={sw:await regs(p),rpc:chamadas.length,eventos:await eventos(p),flag:await flag(p)};
  await ctx.close();
  await b.close();srv.close();

  console.log(JSON.stringify(T,null,1));
  console.log('ERROS DA PÁGINA',JSON.stringify(erros));
  const isIn=(a,x)=>Array.isArray(a)&&a.includes(x);
  const idx=(a,x)=>a.indexOf(x);
  const K=T.ligaEstado||{};
  const ok={
    // quem vê o botão
    'vendedor (computador): «Ligar alertas» ao lado do nome, no rodapé do menu, com nome acessível; os 4 botões de sempre continuam todos dentro da barra':!!T.vendBotao&&T.vendBotao.aria==='Ligar alertas'&&T.vendBotao.title==='Ligar alertas'&&!T.vendBotao.on&&T.vendBotao.w>=40&&T.vendBotao.h>=40&&T.vendCaixa.dentro&&!T.vendCaixa.sobrepoe&&T.vendCaixa.fbs===4&&T.vendCaixa.sinoNaLinhaDoNome,
    'chefe (computador): o botão está no rodapé da barra lateral, dentro dela (com o das celebrações, o tema e a password são 5 botões, «Sair» na linha de baixo)':!!T.chefeBotao&&T.chefeBotao.aria==='Ligar alertas'&&T.chefeCaixa.dentro&&T.chefeCaixa.n===5,
    'chefe (telemóvel): «Ligar alertas» na folha «Conta», na mesma linha que Tema, Password e Sair, sem scroll de lado':!!T.chefeMovel&&/Ligar alertas/.test(T.chefeMovel.txt)&&T.chefeMovelCaixa.n===4&&T.chefeMovelCaixa.mesmaLinha===1&&T.chefeMovelCaixa.dentro&&!T.chefeMovelCaixa.scrollX,
    'financeiro, secretaria e assessor: «Ligar alertas» no menu da conta':['f1','s1','a1'].every(q=>T['menu_'+q]&&/^Ligar alertas$/.test(T['menu_'+q].txt)&&T['menu_'+q].h>=40),
    'eventos e pendente: sem botão e sem mexer em nada':['e1','p1'].every(q=>T['inelegivel_'+q].botao===null&&T['inelegivel_'+q].modo===''&&T['inelegivel_'+q].elegivel===false&&T['inelegivel_'+q].rpc===0),
    'navegador sem push: o botão não aparece':T.semPush.botao===null&&T.semPush.modo==='',
    // iPhone
    'iPhone no Safari (app não instalada): o botão aparece e abre uma explicação com 3 passos (sem usar a pergunta da plataforma)':!!T.iosBotao&&!!T.iosModal&&/iPhone e no iPad/.test(T.iosModal.titulo)&&T.iosModal.passos.length===3&&/Partilhar/.test(T.iosModal.passos[0])&&/ecrã principal/.test(T.iosModal.passos[1])&&T.iosModal.dialogo&&T.iosModal.foco==='push-ok'&&!T.iosModal.cfMsg,
    'iPhone: Esc fecha a explicação e não pediu autorização, nem falou com o servidor, nem registou service worker':T.iosFechou&&T.iosSemNada.eventos.length===0&&T.iosSemNada.rpc===0&&T.iosSemNada.sw.length===0,
    'iPhone com a app instalada (ecrã principal): liga como nos outros':!!T.iosInstaladaBotao&&T.iosInstaladaLiga.on&&!T.iosInstaladaLiga.modal&&isIn(T.iosInstaladaLiga.rpc,'push_registar'),
    'notificações bloqueadas: o botão diz «Alertas bloqueados» (sino cortado) e explica como desbloquear, sem pedir nada':!!T.bloqBotao&&T.bloqBotao.aria==='Alertas bloqueados'&&T.bloqBotao.cortado===true&&T.vendBotao.cortado===false&&!!T.bloqModal&&/bloqueados/.test(T.bloqModal.titulo)&&T.bloqModal.passos===3&&T.bloqSemNada.eventos.length===0&&T.bloqSemNada.rpc===0,
    // ligar
    'ligar: a autorização é pedida primeiro, antes de qualquer pedido à rede; depois chave, subscrição e registo (por esta ordem)':T.ligaOrdem[0]==='permissao'&&idx(T.ligaOrdem,'rpc:push_estado')>0&&idx(T.ligaOrdem,'subscribe')>idx(T.ligaOrdem,'rpc:push_estado')&&idx(T.ligaOrdem,'rpc:push_registar')>idx(T.ligaOrdem,'subscribe'),
    'ligar: fica ligado (estado, botão verde «Alertas ligados», lembrete neste dispositivo) e avisa com o texto certo, sem «Gravado»':K.on===true&&K.flag==='v1'&&K.botao.aria==='Alertas ligados'&&K.botao.on&&K.botao.cor==='rgb(74, 222, 128)'&&K.toast&&K.toast.txt==='Alertas ligados neste dispositivo'&&K.toast.role!=='alert'&&!/Gravado/.test(K.toast.txt),
    'ligar: pede a subscrição só com avisos visíveis e com a chave pública do servidor (a mesma, byte a byte)':K.opcoes&&K.opcoes.userVisibleOnly===true&&K.opcoes.chave===CHAVE,
    'ligar: regista no servidor o endereço, as duas chaves do dispositivo e o navegador, com a sessão de quem ligou':!!T.ligaRegistar&&/^https:\/\/fcm\.googleapis\.com\/fcm\/send\/teste-1$/.test(T.ligaRegistar.corpo.p_endpoint)&&T.ligaRegistar.corpo.p_p256dh.length===87&&T.ligaRegistar.corpo.p_auth.length===22&&/Chrome|Mozilla/.test(T.ligaRegistar.corpo.p_agente)&&quemE(T.ligaRegistar.auth)==='v1'&&Object.keys(T.ligaRegistar.corpo).sort().join()==='p_agente,p_auth,p_endpoint,p_p256dh',
    'ligar: o service worker registado é o sw.js, com o escopo na raiz, e a página não teve erros de CSP':K.sw.length===1&&/\/sw\.js$/.test(K.sw[0].sw)&&K.sw[0].escopo===`http://localhost:${PORTA}/`&&erros.length===0,
    'nenhum «Gravado» a piscar: ligar, desligar, arrancar e sair só mostram os avisos próprios (os pedidos dos alertas não dão o aviso de gravação)':[K.toasts,T.desliga.toasts,T.arranque.toasts,T.sair.toasts].every(l=>Array.isArray(l)&&!l.some(x=>/Gravado/.test(x)))&&K.toasts.length===1&&T.desliga.toasts.length===2&&T.arranque.toasts.length===0,
    'ligar duas vezes seguidas: só uma ligação (uma autorização, um registo)':T.duplo.registar===1&&T.duplo.estado===1&&T.duplo.subscribe===1&&T.duplo.permissao===1,
    'autorização recusada: avisa que o navegador bloqueou, não fala com o servidor e o botão passa a «Alertas bloqueados»':!!T.recusa.toast&&T.recusa.toast.role==='alert'&&/bloqueou/.test(T.recusa.toast.txt)&&T.recusa.on===false&&!T.recusa.flag&&T.recusa.rpc===0&&T.recusa.botao.aria==='Alertas bloqueados'&&T.recusa.sw.length===0,
    'autorização ignorada (pergunta fechada): avisa, não liga e o botão continua «Ligar alertas»':!!T.ignorada.toast&&/não deu autorização/.test(T.ignorada.toast.txt)&&T.ignorada.on===false&&T.ignorada.rpc===0&&T.ignorada.botao.aria==='Ligar alertas',
    'servidor ainda sem chaves: avisa e não cria subscrição nem registo':!!T.semChaves.toast&&/ainda não estão preparados/.test(T.semChaves.toast.txt)&&T.semChaves.on===false&&!T.semChaves.flag&&JSON.stringify(T.semChaves.rpc)==='["push_estado"]'&&!T.semChaves.eventos.includes('subscribe')&&T.semChaves.sw.length===0,
    'servidor recusa o registo: erro claro, fica desligado, o botão volta ao normal e dá para tentar outra vez':!!T.registarFalha.toast&&/Não consegui ligar os alertas/.test(T.registarFalha.toast.txt)&&T.registarFalha.on===false&&!T.registarFalha.flag&&T.registarFalha.botao.aria==='Ligar alertas'&&!T.registarFalha.ocupado&&T.registarDepois.on===true&&T.registarDepois.flag==='v1'&&T.registarDepois.subscribe===1,
    'erro ao pedir o estado ao servidor: erro claro e nada fica a meio':!!T.estadoFalha.toast&&/Não consegui ligar os alertas/.test(T.estadoFalha.toast.txt)&&T.estadoFalha.on===false&&!T.estadoFalha.eventos.includes('subscribe'),
    'subscrição que já existia com a mesma chave: reaproveita-se (não cria outra) e regista-se':!T.reaproveita.eventos.includes('subscribe')&&!T.reaproveita.eventos.includes('unsubscribe')&&JSON.stringify(T.reaproveita.registar)==='["https://fcm.googleapis.com/fcm/send/antiga"]',
    'subscrição feita com outra chave: é desfeita e refeita com a chave certa':T.refaz.eventos.includes('unsubscribe')&&T.refaz.eventos.includes('subscribe')&&T.refaz.chave===CHAVE&&JSON.stringify(T.refaz.registar)==='["https://fcm.googleapis.com/fcm/send/teste-1"]',
    // desligar
    'desligar: tira o dispositivo do servidor (o endereço certo), cancela a subscrição, esquece o lembrete e o botão volta a «Ligar alertas»':T.desliga.on===false&&!T.desliga.flag&&T.desliga.sub===null&&T.desliga.botao.aria==='Ligar alertas'&&!T.desliga.botao.on&&JSON.stringify(T.desliga.remover)===JSON.stringify([{p_endpoint:T.desliga.ep}])&&T.desliga.ordem.indexOf('rpc:push_remover')<T.desliga.ordem.indexOf('unsubscribe')&&!!T.desliga.toast&&T.desliga.toast.txt==='Alertas desligados neste dispositivo',
    'desligar com o servidor em baixo: desliga na mesma neste dispositivo, sem erro':T.desligaFalha.on===false&&!T.desligaFalha.flag&&T.desligaFalha.sub===null&&!!T.desligaFalha.toast&&T.desligaFalha.toast.role!=='alert'&&T.desligaFalha.ordem.includes('unsubscribe'),
    // arranque
    'arranque com os alertas já ligados: volta a registar sozinho (sem tocar em nada), pergunta a chave, cria a subscrição e o botão aparece ligado':T.arranque.on===true&&JSON.stringify(T.arranque.rpc)==='["push_estado","push_registar"]'&&T.arranque.botao.aria==='Alertas ligados'&&T.arranque.sw.length===1&&!T.arranque.eventos.includes('permissao')&&T.arranque.toast===null&&T.arranque.eot===true,
    'arranque sem autorização do navegador (foi reposta): não liga, não pergunta e não mexe em nada':T.arranqueSemPermissao.on===false&&T.arranqueSemPermissao.rpc===0&&T.arranqueSemPermissao.eventos.length===0&&T.arranqueSemPermissao.sw.length===0&&T.arranqueSemPermissao.botao.aria==='Ligar alertas',
    'arranque de quem nunca ligou os alertas: nada (nem service worker, nem pedidos, nem perguntas)':T.arranqueSemFlag.on===false&&T.arranqueSemFlag.rpc===0&&T.arranqueSemFlag.eventos.length===0&&T.arranqueSemFlag.sw.length===0&&T.arranqueSemFlag.botao.aria==='Ligar alertas'&&T.semAlertas.sw.length===0&&T.semAlertas.rpc===0&&T.semAlertas.eventos.length===0&&!T.semAlertas.flag,
    'alertas ligados por outra pessoa neste dispositivo: a subscrição dela é cancelada, o lembrete limpa-se e não ficam para quem entrou agora':T.outraPessoa.on===false&&T.outraPessoa.rpc===0&&T.outraPessoa.eventos.includes('unsubscribe')&&!T.outraPessoa.flag&&T.outraPessoa.sub===null&&T.outraPessoa.botao.aria==='Ligar alertas',
    'arranque com o servidor sem chaves ou em baixo: em silêncio (sem avisos de erro) e fica desligado':T.arranqueSemChaves.on===false&&T.arranqueSemChaves.toast===null&&!T.arranqueSemChaves.eventos.includes('subscribe')&&T.arranqueEstadoFalha.on===false&&T.arranqueEstadoFalha.toast===null&&!T.arranqueEstadoFalha.erro,
    'arranque com a subscrição feita com outra chave: refaz-se sozinho':T.arranqueChaveTrocada.eventos.includes('unsubscribe')&&T.arranqueChaveTrocada.eventos.includes('subscribe')&&JSON.stringify(T.arranqueChaveTrocada.registar)==='["https://fcm.googleapis.com/fcm/send/teste-1"]',
    // sair
    '«Sair» com alertas ligados: tira este dispositivo do servidor com a sessão de quem sai, cancela a subscrição e mantém o lembrete':T.sair.ecra==='login'&&T.sair.on===false&&T.sair.flag==='v1'&&T.sair.sub===null&&JSON.stringify(T.sair.remover)===JSON.stringify([{ep:T.sair.epAntes,quem:'v1'}])&&T.sair.ordem.includes('unsubscribe'),
    'voltar a entrar (a mesma pessoa): os alertas voltam sozinhos, com subscrição nova':T.voltaEntrar.on===true&&JSON.stringify(T.voltaEntrar.rpc)==='["push_estado","push_registar"]'&&T.voltaEntrar.botao.aria==='Alertas ligados'&&T.voltaEntrar.subscribe===2,
    'entra outra pessoa no mesmo dispositivo: não herda os alertas de quem saiu, e o botão está desligado':T.outraEntra.eu==='v2'&&T.outraEntra.on===false&&!T.outraEntra.flag&&JSON.stringify(T.outraEntra.rpc)==='[]'&&T.outraEntra.sub===null&&T.outraEntra.botao.aria==='Ligar alertas',
    '«Sair» sem alertas ligados: não faz nada além de sair':T.sairSem.ecra==='login'&&T.sairSem.rpc===0&&T.sairSem.eventos.length===0,
    // service worker → página
    'tocaram num aviso: a página vai buscar os dados novos':T.msgAberto.leituras>=1,
    'a subscrição mudou: a página volta a registá-la no servidor':isIn(T.msgMudou.rpc,'push_registar')&&isIn(T.msgMudou.rpc,'push_estado'),
    'mensagens que não são do service worker dos alertas são ignoradas (texto, número, lista, objetos de outro tipo)':T.msgOutras.leituras===0&&T.msgOutras.rpc===0,
    'mensagens sem ninguém com sessão iniciada não fazem nada':T.msgSemSessao.leituras===0&&T.msgSemSessao.rpc===0,
    // EOTs
    'EOTs: com o push ligado (e a regra das EOTs ligada) a página não repete o aviso do computador':T.eotComPush===0,
    'EOTs: se a regra das EOTs do push estiver desligada no servidor, a página fica a sabê-lo (S.pushEot falso) e o aviso do computador mantém-se':T.eotRegraOff.pushEot===false&&T.eotRegraOff.aviso===1,
    'EOTs: sem push neste dispositivo, o aviso do computador da página mantém-se':T.eotSemPush===1,
    // aspeto
    'escuro: o botão ligado é verde claro e o do menu da conta e da folha também ficam verdes':T.escuroOn.on&&T.escuroOn.cor==='rgb(74, 222, 128)'&&T.menuLigado.on&&T.menuLigado.txt==='Alertas ligados'&&T.menuCor==='rgb(74, 222, 128)'&&T.sheetLigado.on&&/Alertas ligados/.test(T.sheetLigado.txt)&&T.sheetCor==='rgb(74, 222, 128)',
    'sem erros na página (nem de CSP nem do service worker) em todos os cenários':erros.length===0,
  };
  let falhas=0;for(const k in ok){if(!ok[k])falhas++;console.log((ok[k]?'✓ ':'✗ ')+k);}
  console.log(`\n${Object.keys(ok).length-falhas}/${Object.keys(ok).length} verificações corretas`);process.exit(falhas?1:0);
})().catch(e=>{console.error('ERRO',e);process.exit(1);});
