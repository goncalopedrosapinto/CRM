// Festejos raros e notas sóbrias (20/12/2026). Dados fictícios, Supabase simulado. Primeiro o computador (1366×768, o ThinkPad do trabalho), depois o telemóvel.
// 1) Perdido nunca festeja: uma nota sóbria («Perdido, mas registado.») com o motivo e o ponto da situação do funil («Tens ainda X negócios ativos, Y com próximo passo esta semana»);
//    «Funil limpo» quando o negócio estava parado há mais de 60 dias (Perdido ou Adiado); a nota fecha sozinha (9 s) ou no ×, e pára com o rato ou o teclado em cima;
// 2) recorde pessoal (o negócio que faz o mês passar o melhor mês de sempre) e carimbo «Negócio completo» (venda + retoma) no cartão do «Parabéns!»;
// 3) objetivo da equipa: o servidor diz se já foi atingido; chefe e vendedores veem o festejo uma só vez por mês, na primeira vez que a plataforma estiver À VISTA,
//    sem depender de quem registou o Retail, do dispositivo, nem de a janela estar minimizada ou o computador desligado quando aconteceu; sem números.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));const RAIZ=path.resolve(__dirname,'..');
const PORTA=+process.env.PORTA||8821;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png','.pdf':'application/pdf','.css':'text/css','.woff2':'font/woff2'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end('');}
  s.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const hoje=new Date();const pad=n=>String(n).padStart(2,'0');
const dias=n=>{const d=new Date(hoje);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
const ha=h=>new Date(Date.now()-h*3600e3).toISOString();
const ym=`${hoje.getFullYear()}/${pad(hoje.getMonth()+1)}`;
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const dataMes=k=>{const d=new Date(hoje.getFullYear(),hoje.getMonth()+k,15);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-15`;};   // dia 15 do mês de hoje + k meses
const isoMes=k=>dataMes(k).slice(0,7);
const nomeMes=k=>{const d=new Date(hoje.getFullYear(),hoje.getMonth()+k,1);return MESES[d.getMonth()]+(d.getFullYear()!==hoje.getFullYear()?' '+d.getFullYear():'');};
const PERFIS={c1:{id:'c1',nome:'Chefe GPP',role:'admin',linha:'motorrad'},c2:{id:'c2',nome:'Chefe Dois',role:'admin',linha:'motorrad'},f1:{id:'f1',nome:'Filipa Financeira',role:'financeiro',linha:'motorrad'}};
for(let i=1;i<=15;i++)PERFIS['v'+i]={id:'v'+i,nome:'Vendedor '+i,role:'vendedor',linha:'motorrad'};
const R=(id,st,extra)=>Object.assign({id,vendedor_id:'v1',status:st,type:'MN',id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',neg:dias(0),mes1:ym,pvp:21000,enc:'90000'+id,chas:'CH'+id,biz:'B'+id,obs:'',obs_gestor:'',updated_at:ha(1),created_at:ha(1),alert_date:dias(3),status_updated_at:ha(1),contacto:'912345678',origin:'Lead',fin:'PP',profile:'Particular'},extra||{});
const STOCK=[{id:31,modelo:'F 900 R',matricula:'AA-11-BB',categoria:'usada',estado:'Disponível',kms:12000,ano:2021,valor_anunciado:8500,created_at:ha(500),updated_at:ha(500)}];
// funil do vendedor com negócios parados há muito tempo: 75, 61, 60 (exatos: NÃO é parado), 10 e 90 dias (este sem data da fase: conta pelo updated_at); todos com o contacto atrasado, para estarem no Hoje
const dadosFunil=()=>[R(1,'Quente',{id_cliente:'Joaquim Silva',status_updated_at:ha(24*75+5),alert_date:dias(-1)}),R(2,'Morno',{id_cliente:'Maria Pacheco',status_updated_at:ha(24*61+2),alert_date:dias(-1)}),
  R(3,'Frio',{id_cliente:'Rui Costa',status_updated_at:ha(24*60+2),alert_date:dias(-1)}),R(6,'Quente',{id_cliente:'Teresa Lima',status_updated_at:ha(24*10),alert_date:dias(-1)}),
  R(9,'Frio',{id_cliente:'Fátima Fria',status_updated_at:null,updated_at:ha(24*90+3),alert_date:dias(-1)}),R(4,'Carteira',{id_cliente:'Ana Sousa'}),R(5,'Retail',{id_cliente:'Luís Matos',col_298:dias(-2)}),
  R(7,'Perdido',{id_cliente:'Paula Perdida',motivo_perda:'Preço'}),R(8,'Adiado',{id_cliente:'Nuno Adiado',recontactar_em:dias(60),status_updated_at:ha(24*100)})];
const dadosAdiado=()=>[R(11,'Morno',{id_cliente:'Zeca Parado',status_updated_at:ha(24*70+3),alert_date:dias(-1)}),R(12,'Morno',{id_cliente:'Lena Fresca',status_updated_at:ha(24*5),alert_date:dias(-1)}),R(13,'Quente',{id_cliente:'Gil Parado',status_updated_at:ha(24*66+3),alert_date:dias(-1)})];
// o chefe vê tudo: um negócio parado há 80 dias (Adiado) e outro há 75 (Perdido); ficam 3 ativos e só o último parado a sair deixa dizer «Já não há nenhum parado»
const dadosChefe=()=>[R(1,'Quente',{id_cliente:'Joaquim Silva',status_updated_at:ha(24*75+5),alert_date:dias(40)}),R(2,'Morno',{id_cliente:'Maria Pacheco',alert_date:dias(40)}),R(3,'Frio',{id_cliente:'Rui Costa',vendedor_id:'v2',alert_date:dias(40)}),
  R(10,'Morno',{id_cliente:'Ivo Antigo',vendedor_id:'v2',status_updated_at:ha(24*80+4),alert_date:dias(40)}),R(4,'Carteira',{id_cliente:'Ana Sousa'}),R(7,'Perdido',{id_cliente:'Paula Perdida',motivo_perda:'Preço'}),R(8,'Adiado',{id_cliente:'Nuno Adiado',recontactar_em:dias(60)})];
// o vendedor tem 5 meses de histórico (2, 3, 3, 3, 2 negócios fechados: o melhor mês foi 3) e já fechou 3 este mês: o próximo faz 4 e é recorde
const dadosRec=()=>{const L=[];let id=200;[2,3,3,3,2].forEach((n,i)=>{for(let j=0;j<n;j++)L.push(R(id++,j%2?'Retail':'Carteira',{neg:dataMes(-(i+1)),id_cliente:'Antigo '+id}));});
  for(let j=0;j<3;j++)L.push(R(id++,'Carteira',{neg:dias(0),id_cliente:'Deste mês '+j}));
  L.push(R(6,'Quente',{id_cliente:'Teresa Lima',type:'MU',stock_id:31,model:'R 1250 RT',retoma:'Sim',retoma_valor:4500,retoma_modelo:'R 1200 GS',retoma_mat:'AA-11-BB'}));return L;};
const est={recs:[],escritas:[],falhaPatch:false,obj:null};
const novoObj=()=>({pend:{},vistos:{},gets:[],posts:[],cfg:{}});
const zerar=recs=>{est.recs=recs||[];est.escritas.length=0;est.falhaPatch=false;est.obj=novoObj();};
const dorme=ms=>new Promise(ok=>setTimeout(ok,ms));
const rota=quem=>async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
  const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
  const corpo=()=>{try{return JSON.parse(r.request().postData()||'{}');}catch(e){return {};}};
  if(u.includes('/auth/v1/token'))return json({access_token:jwt(quem),refresh_token:'rt2'});
  if(u.includes('/storage/v1/'))return json({Key:'teste'});
  if(u.includes('/rpc/celebracao_objetivo')){const cf=est.obj.cfg[quem]||{};est.obj.gets.push({quem,t:Date.now()});
    if(cf.off)return json({code:'PGRST202',details:null,hint:null,message:'Could not find the function public.celebracao_objetivo without parameters in the schema cache'},404);
    if(cf.delay)await dorme(cf.delay);const vis=est.obj.vistos[quem]||[];return json((est.obj.pend[quem]||[]).filter(x=>!vis.includes(x.chave)));}
  if(u.includes('/rpc/celebracao_visto')){const bd=corpo();est.obj.posts.push({quem,p_chaves:bd.p_chaves});est.obj.vistos[quem]=(est.obj.vistos[quem]||[]).concat(bd.p_chaves||[]);return json(null);}
  const t=(u.match(/rest\/v1\/([a-z_]+)/)||[])[1];
  if(t==='profiles')return json([PERFIS[quem]].concat(Object.values(PERFIS).filter(p=>p.id!==quem)));
  if(t==='baviera_control'){if(m==='GET')return json(PERFIS[quem].role==='vendedor'?est.recs.filter(x=>x.vendedor_id===quem):est.recs);const bd=corpo();est.escritas.push([m,u,bd]);
    if(m==='PATCH'){if(est.falhaPatch)return json({message:'erro simulado'},500);const id=(u.match(/id=eq\.(\d+)/)||[])[1];const x=est.recs.find(y=>String(y.id)===id);if(x)Object.assign(x,bd);return json([x||bd]);}
    const novo=Object.assign({id:100+est.recs.length},bd);est.recs.push(novo);return json([novo]);}
  if(t==='stock_usadas'||t==='stock_usadas_publico')return json(STOCK);
  if(u.includes('/rpc/'))return json(null);
  return json([]);};
// relógio e visibilidade da página, controlados pelo teste: «À vista» ou «escondida» (minimizada, outro separador), a hora de «agora» (para a semana do funil) e o intervalo de 60 s
const RELOGIO=([vis,fake])=>{const RD=Date,real0=RD.now(),T0=fake?new RD(fake).getTime():null;let off=0;const agora=()=>(T0==null?RD.now():T0+(RD.now()-real0))+off;
  function FD(...a){if(!new.target)return new RD(agora()).toString();return a.length?new RD(...a):new RD(agora());}
  Object.setPrototypeOf(FD,RD);FD.prototype=RD.prototype;FD.now=agora;window.Date=FD;window.__avanca=ms=>{off+=ms;};window.__irPara=iso=>{off+=new RD(iso).getTime()-agora();};
  let v=vis||'visible';Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>v});Object.defineProperty(document,'hidden',{configurable:true,get:()=>v!=='visible'});
  window.__vis=x=>{v=x;document.dispatchEvent(new Event('visibilitychange'));};window.__foco=()=>window.dispatchEvent(new Event('focus'));   // são dois eventos independentes: outro separador só muda a visibilidade; voltar de outra aplicação só dá o foco
  const si=window.setInterval;window.__ivs=[];window.__ticks60=[];window.setInterval=function(f,ms,...a){window.__ivs.push(ms);if(ms===60000)window.__ticks60.push(f);return si.call(window,f,ms,...a);};
  window.__tickCel=()=>{const L=window.__ticks60.filter(f=>/celObjVerificar/.test(String(f)));L.forEach(f=>f());return L.length;};};   // a sondagem de 60 s do objetivo (há outras sondagens de 60 s na plataforma)
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[],alertas=[];const X={};const falhas=[];
const SO=process.env.SEC?process.env.SEC.split(',').map(Number):null;   // SEC=6,9 corre só essas secções (para depurar)
 const sec=async(n,f)=>{if(SO&&!SO.includes(n))return;try{await f();}catch(e){falhas.push('a secção '+n+' rebentou: '+String(e&&e.message||e).split('\n')[0]);}};
 const abrir=async(quem,o)=>{o=o||{};
  const ctx=await b.newContext(Object.assign({viewport:o.vp||{width:1366,height:768}},o.movel?{isMobile:true,hasTouch:true}:{},o.reduzir?{reducedMotion:'reduce'}:{}));
  await ctx.addInitScript(RELOGIO,[o.vis||'visible',o.fake||null]);
  await ctx.addInitScript(([t,cel])=>{try{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));if(cel)localStorage.setItem('bm_cel',cel);}catch(e){}},[jwt(quem),o.cel||'']);
  await ctx.route('**/*',rota(quem));const p=await ctx.newPage();p.on('pageerror',e=>erros.push(quem+': '+e.message));p.on('dialog',d=>{alertas.push(d.message());d.dismiss();});
  await p.goto(`http://localhost:${PORTA}/`);
  if(!o.semEspera){await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&S.screen&&S.screen!=='loading',null,{timeout:30000});await p.waitForTimeout(o.espera==null?900:o.espera);}
  return {ctx,p,quem};};
 const notaInfo=async(p,quem,ms)=>{await p.waitForFunction(q=>{const e=document.getElementById('bm-nota');return !!e&&e.classList.contains('show')&&(!q||e.textContent.includes(q));},quem||null,{timeout:ms||7000}).catch(()=>{});await p.waitForTimeout(350);
  return p.evaluate(()=>{const e=document.getElementById('bm-nota');if(!e)return null;const cs=getComputedStyle(e),r=e.getBoundingClientRect(),x=e.querySelector('.bm-nota-x'),xr=x?x.getBoundingClientRect():{width:0,height:0};
   return {titulo:(e.querySelector('.bm-nota-t')||{}).textContent||'',linhas:[...e.querySelectorAll('.bm-nota-l')].map(l=>({t:l.textContent.replace(/\s+/g,' ').trim(),ok:l.classList.contains('bm-nota-ok'),ctx:l.classList.contains('bm-nota-ctx')})),
    role:e.getAttribute('role'),live:e.getAttribute('aria-live'),show:e.classList.contains('show'),op:+cs.opacity,z:+cs.zIndex,x:!!x,xLabel:x?x.getAttribute('aria-label'):null,xW:Math.round(xr.width),xH:Math.round(xr.height),n:document.querySelectorAll('#bm-nota').length,
    rect:{l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom)},W:innerWidth,H:innerHeight,semScroll:document.documentElement.scrollWidth<=innerWidth+1};});};
 const estado=p=>p.evaluate(()=>({cel:!!document.getElementById('cel'),toastShow:!!document.querySelector('#bm-toast.show'),toastErro:!!document.querySelector('#bm-toast.show.erro'),toast:(document.getElementById('bm-toast')||{textContent:''}).textContent.trim(),nota:(document.getElementById('bm-nota')||{textContent:''}).textContent}));
 const abrirHoje=async(p,movel)=>{await p.evaluate(m=>{S.screen='list';S.statusFilter='_hoje';S.sidebarOpen=!m;render();},!!movel);await p.waitForSelector('.vh-crow',{timeout:8000}).catch(()=>{});await p.waitForTimeout(250);};
 const lista=p=>p.evaluate(()=>[...document.querySelectorAll('.vh-crow .vh-cnome b')].map(x=>x.textContent));
 const painel=async(p,cli,t)=>{await p.click(`.vh-crow:has-text("${cli}") [data-action="vh-acao"][data-t="${t}"]`);await p.waitForSelector('.vh-painel',{timeout:5000});};
 const perdidoHoje=async(p,cli,motivo)=>{await painel(p,cli,'perdido');await p.click(`.vh-painel [data-action="vh-perdido"][data-m="${motivo}"]`);};
 const adiadoHoje=async(p,cli,meses)=>{await painel(p,cli,'perdido');await p.click(`.vh-painel [data-action="vh-adiado"][data-meses="${meses}"]`);};
 // o texto do cartão e tudo o que o torna um cartão (festa, rec, selo); o contraste mede-se com o degradê no pior ponto, como no teste do movimento
 const celInfo=p=>p.evaluate(()=>{const c=document.getElementById('cel');if(!c)return null;const card=c.querySelector('.cel-card').getBoundingClientRect(),selo=c.querySelector('.cel-selo'),rec=c.querySelector('.cel-rec');
  const tx=e=>e.textContent.replace(/\s+/g,' ').trim();
  return {cls:c.className,texto:[...c.querySelectorAll('.cel-t,.cel-s,.cel-m,.cel-rec,.cel-selo,.cel-x')].map(e=>e===selo?[...e.children].map(tx).join(' '):tx(e)).join(' '),role:c.getAttribute('role'),live:c.getAttribute('aria-live'),baloes:c.querySelectorAll('.cel-b').length,confetti:c.querySelectorAll('.cel-p').length,reduz:c.classList.contains('cel-reduz'),
   tintaDisplay:getComputedStyle(c.querySelector('.cel-tinta')).display,balDisplay:getComputedStyle(c.querySelector('.cel-bal')).display,card:{l:Math.round(card.left),r:Math.round(card.right),t:Math.round(card.top),b:Math.round(card.bottom)},W:innerWidth,H:innerHeight,semScroll:document.documentElement.scrollWidth<=innerWidth+1,
   rec:rec?tx(rec):null,selo:selo?{txt:[...selo.children].map(tx).join(' '),role:selo.getAttribute('role'),label:selo.getAttribute('aria-label'),anim:selo.getAnimations().length,op:+getComputedStyle(selo).opacity}:null,recAnim:rec?getComputedStyle(rec).animationName:null,recOp:rec?+getComputedStyle(rec).opacity:null};});
 const contrasteCel=()=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});const c=document.getElementById('cel');if(!c)return null;const cs=getComputedStyle(c);
   const parse=x=>{const t=String(x).trim();const m=t.match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);return [n>>16,(n>>8)&255,n&255];}const r=t.match(/rgba?\(([^)]+)\)/);return r?r[1].split(',').slice(0,3).map(Number):null;};
   const lum=k=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(k[0])+0.7152*f(k[1])+0.0722*f(k[2]);};
   const rat=(x,y)=>{const a=lum(x),b=lum(y);return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);};
   const A=parse(cs.getPropertyValue('--cel-a')),B=parse(cs.getPropertyValue('--cel-b')),br=[255,255,255];const chip=c.querySelector('.cel-chip'),cc=chip?getComputedStyle(chip):null,rec=c.querySelector('.cel-rec');
   const alfa=rec?parseFloat((getComputedStyle(rec).backgroundColor.match(/rgba\([^)]*,\s*([\d.]+)\)/)||[0,1])[1]):null;   // o comprimido do recorde escurece o degradê: o pior ponto é a cor mais clara, já escurecida
   const op=sel=>{const e=c.querySelector(sel);return e?+getComputedStyle(e).opacity:null;};
   return {a:Math.round(rat(br,A)*100)/100,b:Math.round(rat(br,B)*100)/100,chip:cc?Math.round(rat(parse(cc.color),parse(cc.backgroundColor))*100)/100:null,rec:rec?Math.round(rat(br,A.map(v=>v*(1-alfa)))*100)/100:null,op:[op('.cel-t'),op('.cel-s'),op('.cel-m'),op('.cel-x'),op('.cel-rec'),op('.cel-selo')],branco:getComputedStyle(c).color};};
 const contrasteNota=()=>{const e=document.getElementById('bm-nota');if(!e)return null;
   const parse=x=>{const r=String(x).match(/rgba?\(([^)]+)\)/);return r?r[1].split(',').slice(0,3).map(Number):null;};
   const lum=k=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(k[0])+0.7152*f(k[1])+0.0722*f(k[2]);};
   const rat=(x,y)=>{const a=lum(x),b=lum(y);return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);};
   const bg=parse(getComputedStyle(e).backgroundColor),o={};[['titulo','.bm-nota-t'],['linha','.bm-nota-l:not(.bm-nota-ok):not(.bm-nota-ctx)'],['ok','.bm-nota-ok'],['ctx','.bm-nota-ctx'],['x','.bm-nota-x']].forEach(([k,s])=>{const el=e.querySelector(s);if(el)o[k]=Math.round(rat(parse(getComputedStyle(el).color),bg)*100)/100;});return o;};

 // ============================================================ 1. Perdido no ecrã Hoje (vendedor)
 await sec(1,async()=>{
 zerar(dadosFunil());const V=await abrir('v1');const p=V.p;const S1=X.perd={};
 await abrirHoje(p);S1.lista=(await lista(p)).slice().sort();
 for(const [k,cli] of [['a','Teresa Lima'],['b','Joaquim Silva'],['c','Fátima Fria'],['d','Maria Pacheco'],['e','Rui Costa']]){
   await perdidoHoje(p,cli,'Preço');S1[k]=await notaInfo(p,cli);S1[k+'x']=await estado(p);}
 S1.patches=est.escritas.filter(e=>e[0]==='PATCH').map(e=>[(e[1].match(/id=eq\.(\d+)/)||[])[1],e[2].status,e[2].motivo_perda]);
 S1.listaFim=await lista(p);
 await p.click('#bm-nota .bm-nota-x');await p.waitForTimeout(120);S1.xLogo=await p.evaluate(()=>{const e=document.getElementById('bm-nota');return e?e.classList.contains('show'):'removida';});
 await p.waitForTimeout(500);S1.xFim=await p.evaluate(()=>!!document.getElementById('bm-nota'));
 // contraste da nota, tema claro e escuro
 await p.evaluate(()=>notaPerdido({cli:'Contraste',motivo:'Preço',dias:70}));await notaInfo(p,'Contraste');
 S1.contrClaro=await p.evaluate(contrasteNota);await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await p.waitForTimeout(150);S1.contrEscuro=await p.evaluate(contrasteNota);
 await p.evaluate(()=>document.documentElement.removeAttribute('data-theme'));
 await V.ctx.close();
 });

 // ============================================================ 2. Adiado no Hoje e servidor que recusa
 await sec(2,async()=>{
 zerar(dadosAdiado());const V=await abrir('v1');const p=V.p;const S2=X.adi={};
 await abrirHoje(p);
 await adiadoHoje(p,'Lena Fresca',3);await p.waitForTimeout(1300);S2.fresca=await estado(p);
 await adiadoHoje(p,'Zeca Parado',3);S2.parada=await notaInfo(p,'Zeca Parado');S2.paradaPatch=est.escritas.filter(e=>e[0]==='PATCH').slice(-1)[0][2];S2.paradaEst=await estado(p);
 est.falhaPatch=true;await perdidoHoje(p,'Gil Parado','Preço');await p.waitForTimeout(1500);
 S2.falha=Object.assign(await estado(p),{linha:await lista(p),status:await p.evaluate(()=>(S.records.find(r=>r.id_cliente==='Gil Parado')||{}).status)});
 await V.ctx.close();
 });

 // ============================================================ 3. como a nota se comporta: fecha sozinha, pára com o rato, pára com o teclado
 await sec(3,async()=>{
 zerar([]);const [A,B,C]=await Promise.all([abrir('v2'),abrir('v3'),abrir('v4')]);X.tempo={};
 const mostra=p=>p.evaluate(()=>notaPerdido({cli:'Teste',motivo:'Preço',dias:null}));
 const ate=async(p,ms)=>{const t0=Date.now();while(Date.now()-t0<ms){if(!(await p.evaluate(()=>!!document.getElementById('bm-nota'))))return Date.now()-t0;await p.waitForTimeout(200);}return null;};
 const auto=(async()=>{await mostra(A.p);return ate(A.p,13000);})();
 const rato=(async()=>{await mostra(B.p);await B.p.waitForTimeout(1200);await B.p.hover('#bm-nota .bm-nota-c');await B.p.waitForTimeout(10500);
   const ainda=await B.p.evaluate(()=>{const e=document.getElementById('bm-nota');return !!e&&e.classList.contains('show');});await B.p.mouse.move(3,3);return {ainda,fecho:await ate(B.p,9000)};})();
 const teclado=(async()=>{await mostra(C.p);await C.p.waitForTimeout(1200);await C.p.focus('#bm-nota .bm-nota-x');await C.p.waitForTimeout(10500);
   const ainda=await C.p.evaluate(()=>{const e=document.getElementById('bm-nota');return !!e&&e.classList.contains('show');});await C.p.evaluate(()=>document.activeElement&&document.activeElement.blur());return {ainda,fecho:await ate(C.p,9000)};})();
 [X.tempo.auto,X.tempo.rato,X.tempo.teclado]=await Promise.all([auto,rato,teclado]);
 await Promise.all([A.ctx.close(),B.ctx.close(),C.ctx.close()]);
 });

 // ============================================================ 4. o chefe grava no editar: Perdido, Adiado e o que NÃO tem nota
 await sec(4,async()=>{
 zerar(dadosChefe());const C=await abrir('c1');const p=C.p;const S4=X.edit={};
 const guardar=async(id,mudar,sel)=>{await p.evaluate(([id,mudar])=>{const r=id==null?null:S.records.find(x=>x.id===id);setState({selected:r,form:Object.assign(r?recordToForm(r):emptyForm(),mudar),screen:'edit',error:''});},[id,mudar]);await p.waitForTimeout(500);
   const n0=est.escritas.length;await p.locator(sel||'#app .hdr [data-action="save-record"]').first().click();
   await p.waitForFunction(()=>S.screen==='list'||!!S.error,null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(250);return {n:est.escritas.length-n0,erro:await p.evaluate(()=>S.error||''),ecra:await p.evaluate(()=>S.screen)};};
 // Adiado parado há 80 dias (Ivo): «Adiado.» com «Funil limpo»; ainda há outro parado (Joaquim, 75), por isso sem «Já não há nenhum parado»
 S4.g1=await guardar(10,{status:'Adiado',recontactar_em:dias(60)});S4.adiadoParado=await notaInfo(p,'Ivo Antigo');
 // Perdido parado há 75 dias (Joaquim): é o último parado
 S4.g2=await guardar(1,{status:'Perdido',motivo_perda:'Concorrência'});S4.perdidoParado=await notaInfo(p,'Joaquim Silva');S4.perdidoParadoEst=await estado(p);
 // sem motivo não grava e não há nota
 S4.g3=await guardar(2,{status:'Perdido',motivo_perda:''});await p.waitForTimeout(900);S4.semMotivo=Object.assign(await estado(p),{});
 // Perdido que já era Perdido (só a observação muda): grava, sem nota nova
 S4.g4=await guardar(7,{obs:'Voltou a ligar'});await p.waitForTimeout(900);S4.mesmoEstado=await estado(p);
 // Adiado fresco (5 dias): sem nota (fica o aviso de sempre)
 S4.g5=await guardar(2,{status:'Adiado',recontactar_em:dias(60)});await p.waitForTimeout(900);S4.adiadoFresco=await estado(p);
 // um negócio novo registado logo como Perdido: nota, sem «Funil limpo»
 S4.g6=await guardar(null,{status:'Perdido',motivo_perda:'Preço',id_cliente:'Cliente Perdido Direto',model:'R 1300 GS',type:'MN'});S4.novoPerdido=await notaInfo(p,'Cliente Perdido Direto');
 await C.ctx.close();
 });

 // ============================================================ 5. as contas: semana do funil, dias parado, recorde e negócio completo
 await sec(5,async()=>{
 zerar([]);const V=await abrir('v1');const p=V.p;
 X.puro=await p.evaluate(()=>{
  const out={};const com=(recs,f)=>{const bak=S.records;S.records=recs;try{return f();}finally{S.records=bak;}};
  const como=(role,id,f)=>{const bak=S.me;S.me=Object.assign({},S.me,{role,id:id||S.me.id});try{return f();}finally{S.me=bak;}};
  const A=(id,st,al,extra)=>Object.assign({id,status:st,alert_date:al,vendedor_id:S.me.id},extra||{});
  // ---- «Tens ainda X negócios ativos, Y com próximo passo esta semana»: quarta 16, sábado 19, domingo 20 (de dia e à noite), segunda 21 e sexta 25 de dezembro de 2026
  const base=[A(1,'Quente','2026-12-15'),A(2,'Morno','2026-12-16'),A(3,'Frio','2026-12-18'),A(4,'Quente','2026-12-20'),A(5,'Morno','2026-12-21'),A(6,'Frio',null),A(11,'Quente','2026-12-27'),A(12,'Morno','2026-12-28'),A(13,'Quente','2026-12-22T09:00:00+00:00'),
    A(7,'Adiado','2026-12-17'),A(8,'Perdido','2026-12-17'),A(9,'Carteira','2026-12-17'),A(10,'Retail','2026-12-17')];
  const ctx=(iso,recs,adm)=>{__irPara(iso);return com(recs,()=>adm?como('admin',null,()=>funilCtxTxt()):funilCtxTxt());};
  out.quarta=ctx('2026-12-16T11:00:00',base);out.sabado=ctx('2026-12-19T11:00:00',base);out.domingo=ctx('2026-12-20T11:00:00',base);out.domingoNoite=ctx('2026-12-20T23:30:00',base);out.segunda=ctx('2026-12-21T09:00:00',base);out.sexta=ctx('2026-12-25T18:00:00',base);
  out.chefe=ctx('2026-12-16T11:00:00',base,true);
  out.singular=ctx('2026-12-16T11:00:00',[A(1,'Quente','2026-12-17')]);
  out.zero=ctx('2026-12-16T11:00:00',[A(7,'Adiado','2026-12-17'),A(8,'Perdido',null)]);out.zeroChefe=ctx('2026-12-16T11:00:00',[],true);
  out.vendaDireta=ctx('2026-12-16T11:00:00',[A(1,'Quente','2026-12-17',{venda_direta:true})]);
  // ---- dias parado: 60 dias + 2 h ainda é 60 (não é parado), 61 é; sem data da fase conta o updated_at e depois o created_at; datas inválidas ou futuras não contam
  const h=n=>new Date(Date.now()-n*3600e3).toISOString();
  out.dias={d60:funilParadoDias({status_updated_at:h(24*60+2)}),d61:funilParadoDias({status_updated_at:h(24*61+2)}),upd:funilParadoDias({status_updated_at:null,updated_at:h(24*90+3)}),cri:funilParadoDias({status_updated_at:null,updated_at:null,created_at:h(24*33+1)}),nada:funilParadoDias({}),futuro:funilParadoDias({status_updated_at:h(-2)}),lixo:funilParadoDias({status_updated_at:'não é data'}),nulo:funilParadoDias(null)};
  out.parado={q61:funilParado({status:'Quente',status_updated_at:h(24*61+2)}),q60:funilParado({status:'Quente',status_updated_at:h(24*60+2)}),adiado:funilParado({status:'Adiado',status_updated_at:h(24*200)}),perdido:funilParado({status:'Perdido',status_updated_at:h(24*200)}),carteira:funilParado({status:'Carteira',status_updated_at:h(24*200)}),nulo:funilParado(null)};
  const velho=A(50,'Morno','2026-12-30',{status_updated_at:h(24*70)});
  out.limpo={resta:com([velho],()=>notaFunilLimpo(75).txt),semResta:com([],()=>notaFunilLimpo(75).txt),semRestaChefe:com([],()=>como('admin',null,()=>notaFunilLimpo(75).txt)),nulo:notaFunilLimpo(null),ok:com([],()=>notaFunilLimpo(75).tipo)};
  // ---- recorde pessoal: janeiro a dezembro não interessa, só o mês de hoje (16/12/2026) contra o melhor mês antes dele
  const mes=k=>{const d=new Date(new Date().getFullYear(),new Date().getMonth()+k,15);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-15';};
  const hist=(cont,atual,extra,sem)=>{let id=100;const L=[];cont.forEach((n,i)=>{for(let j=0;j<n;j++)L.push(Object.assign({id:id++,vendedor_id:S.me.id,status:(sem===i?'Perdido':(j%2?'Retail':'Carteira')),neg:mes(-(i+1))},extra||{}));});
    for(let j=0;j<atual;j++)L.push(Object.assign({id:id++,vendedor_id:S.me.id,status:'Carteira',neg:mes(0)},extra||{}));return L;};
  const alvo=ex=>Object.assign({id:1,vendedor_id:S.me.id,status:'Quente',neg:mes(0)},ex||{});
  const rec=(recs,F,Rr)=>com(recs,()=>celRecorde(F,Rr));
  out.rec={ok:rec(hist([2,3,3,3,2],3),{},alvo()),abaixo:rec(hist([2,3,3,3,2],2),{},alvo()),jaRecorde:rec(hist([2,3,3,3,2],4),{},alvo()),tresMeses:rec(hist([3,3,3],3),{},alvo()),melhorDois:rec(hist([2,2,2,2],2),{},alvo()),
    quatroMeses:rec(hist([3,1,1,1],3),{},alvo()),outroVend:rec(hist([2,3,3,3,2],3,{vendedor_id:'outro'}),{},alvo()),vendaDireta:rec(hist([2,3,3,3,2],3,{venda_direta:true}),{},alvo()),automat:rec(hist([2,3,3,3,2],3,{automatricula:true}),{},alvo()),
    alvoDireto:rec(hist([2,3,3,3,2],3),{},alvo({venda_direta:true})),mesAnterior:rec(hist([2,3,3,3,2],3),{},alvo({neg:mes(-1)})),formNeg:rec(hist([2,3,3,3,2],3),{neg:mes(0)},alvo({neg:mes(-1)})),formNegAnterior:rec(hist([2,3,3,3,2],3),{neg:mes(-1)},alvo()),
    perdidosNaoContam:rec(hist([3,3,3,3],3,null,3),{},alvo()),proprioNaLista:rec(hist([2,3,3,3,2],3).concat([alvo({status:'Carteira'})]),{},alvo()),
    chefe:como('admin','c1',()=>rec(hist([2,3,3,3,2],3,{vendedor_id:'v1'}),{},alvo({vendedor_id:'v1'}))),vazio:rec([],null,null),semDono:rec(hist([2,3,3,3,2],3),{},{id:1,neg:mes(0)})};
  // ---- negócio completo
  const comp=(F,Rr)=>celCompleto(F,Rr);const cheio={retoma:'Sim',retoma_valor:4500,retoma_modelo:'R 1200 GS',retoma_mat:'AA-11-BB'};
  out.comp={ok:comp({},cheio),do_form:comp(cheio,{}),texto:comp({retoma:'Sim',retoma_valor:'4.500,00',retoma_modelo:'R 1200 GS',retoma_mat:'AA-11-BB'},{}),nao:comp({retoma:'Não'},cheio),zero:comp({},Object.assign({},cheio,{retoma_valor:0})),zeroTxt:comp({retoma_valor:'0,00'},cheio),semModelo:comp({},Object.assign({},cheio,{retoma_modelo:''})),
    semMat:comp({},Object.assign({},cheio,{retoma_mat:'  '})),lixo:comp({retoma_valor:'abc'},{retoma:'Sim',retoma_modelo:'x',retoma_mat:'y'}),vazio:comp(null,null)};
  // ---- tudo junto, como o celPreparar o usa
  const r6=alvo({id:6,retoma:'Sim',retoma_valor:4500,retoma_modelo:'R 1200 GS',retoma_mat:'AA-11-BB'});
  const prep=(st,recs,quem)=>com(recs,()=>{S.selected=r6;S.form=Object.assign({},r6,{status:st});return quem?como('admin','c1',()=>celPreparar()):celPreparar();});
  const pc=prep('Carteira',hist([2,3,3,3,2],3));const pf=prep('Perdido',hist([2,3,3,3,2],3));const pm=prep('Morno',hist([2,3,3,3,2],3));const pa=prep('Carteira',hist([2,3,3,3,2],3),true);
  out.prep={carteira:pc&&{para:pc.para,rec:pc.rec,completo:pc.completo},perdido:pf,morno:pm,chefe:pa&&{rec:pa.rec,completo:pa.completo}};
  return out;});
 await V.ctx.close();
 });

 // ============================================================ 6. recorde e «Negócio completo» no cartão de um negócio fechado
 await sec(6,async()=>{
 const fecha=async(p)=>{await p.evaluate(()=>setState({selected:null,screen:'list'}));};
 const caso=async(o)=>{zerar(dadosRec());const P=await abrir('v1',o);const q=P.p;
   await q.evaluate(()=>{const r=S.records.find(x=>x.id===6);setState({selected:r,form:Object.assign(recordToForm(r),{status:'Carteira',stock_id:31}),screen:'edit',error:''});});await q.waitForTimeout(600);
   await q.locator('#app .hdr [data-action="save-record"]').first().click();await q.waitForSelector('#cel',{timeout:8000});return P;};
 const P1=await caso({});const q=P1.p;X.rec={};X.rec.r1=await celInfo(q);
 X.rec.contr=await q.evaluate(contrasteCel);   // acaba as animações: a seguir mede-se outra vez com um cartão novo
 await q.keyboard.press('Escape');await q.waitForTimeout(900);await P1.ctx.close();
 const P1b=await caso({});const q1=P1b.p;
 X.rec.anim=await q1.evaluate(()=>({selo:document.querySelector('.cel-selo').getAnimations().length,card:document.querySelector('.cel-card').getAnimations().length,rec:getComputedStyle(document.querySelector('.cel-rec')).animationName}));
 X.rec.amostras=await q1.evaluate(()=>new Promise(res=>{const s=document.querySelector('.cel-selo'),r=document.querySelector('.cel-rec'),t0=performance.now(),out=[];const f=()=>{const t=performance.now()-t0;out.push([Math.round(t),+getComputedStyle(s).opacity,+getComputedStyle(r).opacity]);if(t<3300)setTimeout(f,100);else res(out);};f();}));
 await q1.waitForTimeout(1900);X.rec.aos53=await q1.evaluate(()=>!!document.getElementById('cel'));   // a festa normal já fechou às 4,9 s; esta fica até aos 5,8 s
 await q1.waitForTimeout(2200);X.rec.aos75=await q1.evaluate(()=>!!document.getElementById('cel'));
 X.rec.patch=est.escritas.map(e=>e[0]);
 await P1b.ctx.close();
 // sem movimento: tudo quieto e completo, sem animações
 const P2=await caso({reduzir:true});X.rec.reduz=await celInfo(P2.p);X.rec.contrReduz=await P2.p.evaluate(contrasteCel);
 await P2.p.waitForTimeout(3700);X.rec.reduzAos37=await P2.p.evaluate(()=>!!document.getElementById('cel'));await P2.p.waitForTimeout(1700);X.rec.reduzAos54=await P2.p.evaluate(()=>!!document.getElementById('cel'));await P2.ctx.close();
 // só retoma completa (sem recorde) e só recorde (sem retoma): cada coisa por si
 zerar(dadosRec().filter(x=>x.id_cliente!=='Deste mês 0'));const P3=await abrir('v1');
 await P3.p.evaluate(()=>{const r=S.records.find(x=>x.id===6);setState({selected:r,form:Object.assign(recordToForm(r),{status:'Carteira',stock_id:31}),screen:'edit',error:''});});await P3.p.waitForTimeout(500);
 await P3.p.locator('#app .hdr [data-action="save-record"]').first().click();await P3.p.waitForSelector('#cel',{timeout:8000});X.rec.soSelo=await celInfo(P3.p);await P3.ctx.close();
 zerar(dadosRec().map(x=>x.id===6?Object.assign(x,{retoma:'Não',retoma_valor:null,retoma_modelo:'',retoma_mat:''}):x));const P4=await abrir('v1');
 await P4.p.evaluate(()=>{const r=S.records.find(x=>x.id===6);setState({selected:r,form:Object.assign(recordToForm(r),{status:'Carteira',stock_id:31}),screen:'edit',error:''});});await P4.p.waitForTimeout(500);
 await P4.p.locator('#app .hdr [data-action="save-record"]').first().click();await P4.p.waitForSelector('#cel',{timeout:8000});X.rec.soRec=await celInfo(P4.p);await P4.ctx.close();
 });

 // ============================================================ 7. o objetivo da equipa
 await sec(7,async()=>{
 const O=X.obj={};const MES=isoMes(0),CH='objetivo:'+MES,CHP='objetivo:'+isoMes(-1);
 zerar([]);est.obj.pend.v1=[{chave:CH,mes:MES}];est.obj.pend.c1=[{chave:CH,mes:MES}];
 // ---- v1 entra e nada registou: vê o festejo (com o ecrã à vista) e fica registado por pessoa
 const V=await abrir('v1',{semEspera:true});const p=V.p;
 await p.waitForSelector('#cel.cel-obj',{timeout:15000});await p.waitForTimeout(500);
 O.v1=await celInfo(p);O.v1contr=await p.evaluate(contrasteCel);O.v1posts=JSON.parse(JSON.stringify(est.obj.posts));O.v1gets=est.obj.gets.filter(g=>g.quem==='v1').length;
 await p.keyboard.press('Escape');await p.waitForTimeout(1000);O.v1fechou=await p.evaluate(()=>!document.getElementById('cel'));
 // se o servidor ainda o devolver (o aviso de visto falhou), esta página não repete: já o mostrou
 est.obj.vistos.v1=[];await p.evaluate(()=>{__vis('hidden');__vis('visible');return celObjVerificar(true);});await p.waitForTimeout(1500);O.v1memoria={cel:await p.evaluate(()=>!!document.getElementById('cel')),gets:est.obj.gets.filter(g=>g.quem==='v1').length};
 est.obj.vistos.v1=[CH];
 // ---- o chefe tem o seu (a flag é por pessoa) e vê-o sem ter registado nada
 const C=await abrir('c1',{semEspera:true});await C.p.waitForSelector('#cel.cel-obj',{timeout:15000});O.c1=await celInfo(C.p);O.c1posts=JSON.parse(JSON.stringify(est.obj.posts)).filter(x=>x.quem==='c1');await C.ctx.close();
 // ---- recarregar a página, e outro dispositivo (contexto novo), não repetem
 const D=await abrir('v1',{semEspera:true});
 await Promise.all([p.reload(),dorme(5800)]);await p.waitForTimeout(300);O.recarregar={cel:await p.evaluate(()=>!!document.getElementById('cel')),gets:est.obj.gets.filter(g=>g.quem==='v1').length};
 O.outroDispositivo={cel:await D.p.evaluate(()=>!!document.getElementById('cel')),posts:est.obj.posts.filter(x=>x.quem==='v1').length};
 await D.ctx.close();await V.ctx.close();
 });

 await sec(8,async()=>{
 const O=X.obj2={};const MES=isoMes(0),CH='objetivo:'+MES;zerar([]);
 for(const q of ['f1','v6','v7','v8'])est.obj.pend[q]=[{chave:CH,mes:MES}];est.obj.cfg.v7={off:true};
 // quem não festeja, quem desligou, a função que ainda não existe e a janela escondida: nada acontece (e nada se perde)
 const [F,D,N,H]=await Promise.all([abrir('f1',{semEspera:true}),abrir('v6',{cel:'nao',semEspera:true}),abrir('v7',{semEspera:true}),abrir('v8',{vis:'hidden',semEspera:true})]);
 await dorme(6000);
 const n=q=>est.obj.gets.filter(g=>g.quem===q).length;
 O.financeiro={gets:n('f1'),cel:await F.p.evaluate(()=>!!document.getElementById('cel')),ecra:await F.p.evaluate(()=>S.screen)};
 O.desligada={gets:n('v6'),cel:await D.p.evaluate(()=>!!document.getElementById('cel')),posts:est.obj.posts.filter(x=>x.quem==='v6').length};
 O.semFuncao={gets:n('v7'),cel:await N.p.evaluate(()=>!!document.getElementById('cel')),toast:await N.p.evaluate(()=>!!document.querySelector('#bm-toast.show')),erro:await N.p.evaluate(()=>S.error||'')};
 await N.p.evaluate(()=>{__vis('hidden');__vis('visible');__avanca(20000);return celObjVerificar();});await N.p.waitForTimeout(1500);await N.p.evaluate(()=>{__avanca(70000);__tickCel();});await N.p.waitForTimeout(1200);
 O.semFuncao2={gets:n('v7'),cel:await N.p.evaluate(()=>!!document.getElementById('cel')),toast:await N.p.evaluate(()=>!!document.querySelector('#bm-toast.show'))};
 O.escondida={gets:n('v8'),cel:await H.p.evaluate(()=>!!document.getElementById('cel')),vis:await H.p.evaluate(()=>document.visibilityState)};
 // desligada → ligar neste dispositivo: aparece (a surpresa não se gastou)
 await D.p.evaluate(()=>{localStorage.setItem('bm_cel','sim');__vis('hidden');__vis('visible');});await D.p.waitForSelector('#cel.cel-obj',{timeout:6000}).catch(()=>{});
 O.ligou={cel:await D.p.evaluate(()=>!!document.getElementById('cel')),posts:est.obj.posts.filter(x=>x.quem==='v6').length};
 // escondida → à vista: aparece então
 await H.p.evaluate(()=>__vis('visible'));await H.p.waitForSelector('#cel.cel-obj',{timeout:6000}).catch(()=>{});await H.p.waitForTimeout(400);
 O.apareceu={cel:await H.p.evaluate(()=>!!document.getElementById('cel')),gets:n('v8'),posts:est.obj.posts.filter(x=>x.quem==='v8').length};
 await Promise.all([F.ctx.close(),D.ctx.close(),N.ctx.close(),H.ctx.close()]);
 });

 await sec(9,async()=>{
 const O=X.obj3={};const MES=isoMes(0),CH='objetivo:'+MES,CHP='objetivo:'+isoMes(-1);zerar([]);
 // escondeu-se enquanto o servidor respondia: não mostra (nem regista o visto) e volta a perguntar logo que a janela estiver à vista outra vez
 est.obj.pend.v9=[{chave:CH,mes:MES}];est.obj.cfg.v9={delay:2000};
 const A=await abrir('v9',{semEspera:true});const n=q=>est.obj.gets.filter(g=>g.quem===q).length;
 for(let i=0;i<80&&n('v9')<1;i++)await dorme(200);
 await A.p.evaluate(()=>__vis('hidden'));await dorme(3200);
 O.respondeuEscondida={gets:n('v9'),cel:await A.p.evaluate(()=>!!document.getElementById('cel')),posts:est.obj.posts.filter(x=>x.quem==='v9').length};
 await A.p.evaluate(()=>__vis('visible'));await A.p.waitForSelector('#cel.cel-obj',{timeout:9000}).catch(()=>{});await A.p.waitForTimeout(500);
 O.voltou={cel:await A.p.evaluate(()=>!!document.getElementById('cel')),gets:n('v9'),posts:est.obj.posts.filter(x=>x.quem==='v9').length};await A.ctx.close();
 // a sondagem de 60 s: existe, não pergunta mais de uma vez em 15 s, e mostra quando o servidor passa a dizer que sim
 const S_=await abrir('v10');for(let i=0;i<60&&n('v10')<1;i++)await dorme(200);
 est.obj.pend.v10=[{chave:CH,mes:MES}];
 O.sonda={intervalos:await S_.p.evaluate(()=>window.__ticks60.filter(f=>/celObjVerificar/.test(String(f))).length),gets0:n('v10')};
 await S_.p.evaluate(()=>window.__tickCel());await S_.p.waitForTimeout(900);O.sonda.seguido={gets:n('v10'),cel:await S_.p.evaluate(()=>!!document.getElementById('cel'))};
 await S_.p.evaluate(()=>{__avanca(16000);window.__tickCel();});await S_.p.waitForSelector('#cel.cel-obj',{timeout:6000}).catch(()=>{});
 O.sonda.depois={gets:n('v10'),cel:await S_.p.evaluate(()=>!!document.getElementById('cel'))};await S_.ctx.close();
 // só o foco volta à janela (não esteve escondida: estava outra aplicação à frente): também pergunta e mostra, uma só vez
 const FO=await abrir('v15');for(let i=0;i<60&&n('v15')<1;i++)await dorme(200);est.obj.pend.v15=[{chave:CH,mes:MES}];
 await FO.p.evaluate(()=>{__avanca(16000);__foco();});await FO.p.waitForSelector('#cel.cel-obj',{timeout:6000}).catch(()=>{});
 O.foco={gets:n('v15'),cel:await FO.p.evaluate(()=>!!document.getElementById('cel')),posts:est.obj.posts.filter(x=>x.quem==='v15').length};await FO.ctx.close();
 // nunca por cima de uma pergunta (janela de confirmação) nem de outro festejo: espera, sem perguntar ao servidor, e aparece logo a seguir
 const W=await abrir('v11');for(let i=0;i<60&&n('v11')<1;i++)await dorme(200);est.obj.pend.v11=[{chave:CH,mes:MES}];
 await W.p.evaluate(()=>{const d=document.createElement('div');d.id='cf-bd';document.body.appendChild(d);return celObjVerificar(true);});await W.p.waitForTimeout(4200);
 O.pergunta={gets:n('v11'),cel:await W.p.evaluate(()=>!!document.getElementById('cel'))};
 await W.p.evaluate(()=>document.getElementById('cf-bd').remove());await W.p.waitForSelector('#cel.cel-obj',{timeout:6000}).catch(()=>{});O.perguntaDepois={gets:n('v11'),cel:await W.p.evaluate(()=>!!document.querySelector('#cel.cel-obj'))};
 est.obj.pend.v11=[{chave:CHP,mes:isoMes(-1)}];await W.p.keyboard.press('Escape');await W.p.waitForTimeout(1000);
 await W.p.evaluate(()=>{celebrar({para:'Carteira',cli:'Cliente do Teste',modelo:''});return celObjVerificar(true);});await W.p.waitForTimeout(2600);
 O.outroFesto={gets:n('v11'),texto:((await celInfo(W.p))||{}).texto};
 await W.p.keyboard.press('Escape');await W.p.waitForSelector('#cel.cel-obj',{timeout:9000}).catch(()=>{});
 {const i=(await celInfo(W.p))||{};O.outroFestoDepois={gets:n('v11'),cel:i.cls,texto:i.texto};}await W.ctx.close();
 // o chefe grava um Retail: sai logo o «Parabéns!» do negócio e só depois o do objetivo (o servidor passou a dizer que sim com esta gravação); a verificação não espera os 15 s
 zerar([R(1,'Quente',{id_cliente:'Joaquim Silva',vendedor_id:'v2'})]);const Ch=await abrir('c2');for(let i=0;i<60&&n('c2')<1;i++)await dorme(200);
 est.obj.pend.c2=[{chave:CH,mes:MES}];
 await Ch.p.evaluate(()=>{const r=S.records.find(x=>x.id===1);setState({selected:r,form:Object.assign(recordToForm(r),{status:'Retail'}),screen:'edit',error:''});});await Ch.p.waitForTimeout(500);
 await Ch.p.locator('#app .hdr [data-action="save-record"]').first().click();await Ch.p.waitForSelector('#cel',{timeout:8000});await Ch.p.waitForTimeout(300);
 O.registar={primeiro:await Ch.p.evaluate(()=>{const c=document.getElementById('cel');return c?{obj:c.classList.contains('cel-obj'),texto:c.textContent.replace(/\s+/g,' ').trim()}:null;}),gets:n('c2')};
 await Ch.p.waitForTimeout(2200);O.registar.aos25={obj:await Ch.p.evaluate(()=>{const c=document.getElementById('cel');return c?c.classList.contains('cel-obj'):null;}),gets:n('c2'),posts:est.obj.posts.filter(x=>x.quem==='c2').length};
 await Ch.p.waitForFunction(()=>{const c=document.getElementById('cel');return c&&c.classList.contains('cel-obj');},null,{timeout:10000}).catch(()=>{});
 O.registar.depois={obj:await Ch.p.evaluate(()=>{const c=document.getElementById('cel');return c?c.classList.contains('cel-obj'):null;}),gets:n('c2'),posts:est.obj.posts.filter(x=>x.quem==='c2').map(x=>x.p_chaves)};await Ch.ctx.close();
 });

 await sec(10,async()=>{
 const O=X.obj4={};const MES=isoMes(0),CH='objetivo:'+MES;zerar([]);
 // dois meses por mostrar (o do mês e o anterior nos primeiros dias): um só festejo, e os dois ficam vistos
 est.obj.pend.v12=[{chave:CH,mes:MES},{chave:'objetivo:'+isoMes(-1),mes:isoMes(-1)}];
 const A=await abrir('v12',{semEspera:true});await A.p.waitForSelector('#cel.cel-obj',{timeout:15000});await A.p.waitForTimeout(500);O.dois={info:await celInfo(A.p),posts:est.obj.posts.filter(x=>x.quem==='v12').map(x=>x.p_chaves)};await A.ctx.close();
 // o mês anterior de outro ano diz o ano
 est.obj.pend.v5=[{chave:'objetivo:2025-12',mes:'2025-12'}];
 const B=await abrir('v5',{semEspera:true});await B.p.waitForSelector('#cel.cel-obj',{timeout:15000});O.outroAno=await celInfo(B.p);await B.ctx.close();
 // sem movimento: cartão quieto e completo, sem balões nem confettis nem tinta
 est.obj.pend.v13=[{chave:CH,mes:MES}];const R_=await abrir('v13',{reduzir:true,semEspera:true});await R_.p.waitForSelector('#cel.cel-obj',{timeout:15000});await R_.p.waitForTimeout(400);
 O.reduz=await celInfo(R_.p);O.reduzContr=await R_.p.evaluate(contrasteCel);await R_.p.waitForTimeout(4000);O.reduzAos46=await R_.p.evaluate(()=>!!document.getElementById('cel'));await R_.p.waitForTimeout(1500);O.reduzAos61=await R_.p.evaluate(()=>!!document.getElementById('cel'));await R_.ctx.close();
 // telemóvel
 est.obj.pend.v14=[{chave:CH,mes:MES}];const M=await abrir('v14',{movel:true,vp:{width:390,height:844},semEspera:true});await M.p.waitForSelector('#cel.cel-obj',{timeout:15000});await M.p.waitForTimeout(500);O.movel=await celInfo(M.p);await M.ctx.close();
 });

 // ============================================================ 11. telemóvel: a nota fica à vista, por cima da barra de baixo
 await sec(11,async()=>{
 zerar(dadosFunil());const M=await abrir('v1',{movel:true,vp:{width:390,height:844}});const p=M.p;X.movel={};
 await abrirHoje(p,true);await perdidoHoje(p,'Joaquim Silva','Preço');X.movel.nota=await notaInfo(p,'Joaquim Silva');
 X.movel.barra=await p.evaluate(()=>{const v=document.querySelector('.vbn');const r=v?v.getBoundingClientRect():null;return r?{t:Math.round(r.top),visivel:getComputedStyle(v).display!=='none'}:null;});
 await M.ctx.close();
 });

 // ====================================================================================== resultado
 const T=X;const near=(a,b,d)=>Math.abs(a-b)<=d;
 const txtL=(n,i)=>n&&n.linhas&&n.linhas[i]?n.linhas[i].t:'';
 const PE=T.perd||{},AD=T.adi||{},ED=T.edit||{},PU=T.puro||{},RC=T.rec||{},O1=T.obj||{},O2=T.obj2||{},O3=T.obj3||{},O4=T.obj4||{};
 const am=RC.amostras||[];const antesDoSelo=am.find(s=>s[0]<900)||[0,1,1],depoisDoSelo=am[am.length-1]||[0,0,0];
 const ok={
  // 1. Perdido no Hoje
  'Perdido no Hoje: sem festa e sem o aviso antigo; nota sóbria «Perdido, mas registado.» (role=status, aria-live=polite, na frente) com o cliente, o motivo e «re-contactar daqui a 6 meses»':()=>PE.lista.join()==='Fátima Fria,Joaquim Silva,Maria Pacheco,Rui Costa,Teresa Lima'&&!!PE.a&&PE.a.titulo==='Perdido, mas registado.'&&PE.a.role==='status'&&PE.a.live==='polite'&&PE.a.show&&PE.a.op>0.99&&PE.a.z>=390&&PE.a.n===1&&txtL(PE.a,0)==='Teresa Lima · motivo: Preço. Para re-contactar daqui a 6 meses.'&&!PE.ax.cel&&!PE.ax.toastShow&&!/passou a Perdido/.test(PE.ax.toast),
  'Perdido fresco (10 dias): sem «Funil limpo»; duas linhas (a decisão e o ponto da situação do funil, certo: 4 ativos)':()=>PE.a.linhas.length===2&&!PE.a.linhas.some(l=>l.ok)&&PE.a.linhas[1].ctx&&/^Tens ainda 4 negócios ativos, 0 com próximo passo (esta semana|na próxima semana)\.$/.test(txtL(PE.a,1)),
  'Funil limpo: 75 dias (e 90 pelo updated_at quando falta a data da fase) dizem os dias e não dizem «Já não tens nenhum» enquanto houver outro parado há mais de 60 dias':()=>PE.b.linhas.length===3&&PE.b.linhas[1].ok&&txtL(PE.b,1)==='Funil limpo: este negócio estava parado há 75 dias.'&&/^Tens ainda 3 negócios ativos, 0 com/.test(txtL(PE.b,2))&&PE.c.linhas.length===3&&txtL(PE.c,1)==='Funil limpo: este negócio estava parado há 90 dias.'&&/^Tens ainda 2 negócios ativos, 0 com/.test(txtL(PE.c,2)),
  'o último parado a sair (61 dias) deixa dizer «Já não tens nenhum parado há mais de 60 dias» (60 dias exatos não é parado); no singular: «1 negócio ativo»':()=>txtL(PE.d,1)==='Funil limpo: este negócio estava parado há 61 dias. Já não tens nenhum parado há mais de 60 dias.'&&/^Tens ainda 1 negócio ativo, 0 com próximo passo (esta semana|na próxima semana)\.$/.test(txtL(PE.d,2)),
  'com 60 dias exatos não há «Funil limpo»; sem negócios ativos diz «Já não tens negócios ativos no funil. Regista novos contactos.»; cada um grava Perdido com o motivo (5 gravações)':()=>PE.e.linhas.length===2&&!PE.e.linhas.some(l=>l.ok)&&txtL(PE.e,1)==='Já não tens negócios ativos no funil. Regista novos contactos.'&&PE.patches.length===5&&PE.patches.every(x=>x[1]==='Perdido'&&x[2]==='Preço')&&PE.patches.map(x=>x[0]).join()==='6,1,9,2,3'&&PE.listaFim.length===0,
  'nenhum Perdido festeja nem deixa o «Gravado» à vista por baixo da nota':()=>['ax','bx','cx','dx','ex'].every(k=>PE[k]&&!PE[k].cel&&!PE[k].toastShow),
  '× fecha a nota na hora (o fade e sai do ecrã) e o contraste das linhas é ≥ 4,5:1 nos temas claro e escuro':()=>PE.xLogo===false&&PE.xFim===false&&['titulo','linha','ok','ctx'].every(k=>PE.contrClaro&&PE.contrClaro[k]>=4.5&&PE.contrEscuro&&PE.contrEscuro[k]>=4.5),
  // 2. Adiado e falha
  'Adiado fresco (5 dias) no Hoje: fica o aviso de sempre, sem nota; Adiado parado há 70 dias: nota «Adiado.» com a data, «Funil limpo» (70 dias) e o ponto da situação':()=>AD.fresca&&!AD.fresca.nota&&/Lena Fresca passou a Adiado · volta a aparecer a/.test(AD.fresca.toast)&&!!AD.parada&&AD.parada.titulo==='Adiado.'&&/^Zeca Parado volta a aparecer a .+ \(muda a data no negócio se o cliente disse outra\)\.$/.test(txtL(AD.parada,0))&&txtL(AD.parada,1)==='Funil limpo: este negócio estava parado há 70 dias.'&&/^Tens ainda 1 negócio ativo, 0 com/.test(txtL(AD.parada,2))&&AD.paradaPatch.status==='Adiado'&&AD.paradaPatch.motivo_perda===null&&!AD.paradaEst.cel,
  'o servidor recusa: nada de nota (nem festa), o erro vê-se e a linha volta ao Hoje':()=>AD.falha&&!/Gil Parado/.test(AD.falha.nota)&&AD.falha.toastErro&&/Não gravei/.test(AD.falha.toast)&&AD.falha.linha.includes('Gil Parado')&&AD.falha.status==='Quente'&&!AD.falha.cel,
  // 3. tempo da nota
  'a nota fecha sozinha ao fim de 9 s; com o rato em cima não fecha e, ao sair, fecha 4,5 s depois; com o foco no ×, igual':()=>T.tempo.auto>=8800&&T.tempo.auto<=10600&&T.tempo.rato.ainda===true&&T.tempo.rato.fecho>=4300&&T.tempo.rato.fecho<=5800&&T.tempo.teclado.ainda===true&&T.tempo.teclado.fecho>=4300&&T.tempo.teclado.fecho<=5800,
  // 4. o chefe grava no editar
  'chefe, Adiado parado há 80 dias: nota «Adiado.» com «Funil limpo» (80 dias), sem «Já não há» porque ainda há outro parado; frase do chefe «O funil tem ainda 3 negócios ativos…»':()=>ED.g1.n===1&&!!ED.adiadoParado&&ED.adiadoParado.titulo==='Adiado.'&&/^Ivo Antigo volta a aparecer a /.test(txtL(ED.adiadoParado,0))&&txtL(ED.adiadoParado,1)==='Funil limpo: este negócio estava parado há 80 dias.'&&/^O funil tem ainda 3 negócios ativos, 0 com próximo passo (esta semana|na próxima semana)\.$/.test(txtL(ED.adiadoParado,2)),
  'chefe, Perdido parado há 75 dias: «Já não há nenhum parado há mais de 60 dias» (palavras do chefe), motivo e funil restante':()=>!!ED.perdidoParado&&ED.perdidoParado.titulo==='Perdido, mas registado.'&&txtL(ED.perdidoParado,0)==='Joaquim Silva · motivo: Concorrência. Para re-contactar daqui a 6 meses.'&&txtL(ED.perdidoParado,1)==='Funil limpo: este negócio estava parado há 75 dias. Já não há nenhum parado há mais de 60 dias.'&&/^O funil tem ainda 2 negócios ativos, 0 com/.test(txtL(ED.perdidoParado,2))&&!ED.perdidoParadoEst.cel,
  'sem motivo da perda não grava (como antes) e não há nota; Perdido que continua Perdido e Adiado fresco também não têm nota nova':()=>ED.g3.n===0&&/Indica o motivo da perda/.test(ED.g3.erro)&&!/Maria Pacheco/.test(ED.semMotivo.nota)&&ED.g4.n===1&&!/Paula Perdida/.test(ED.mesmoEstado.nota)&&ED.g5.n===1&&!/Maria Pacheco/.test(ED.adiadoFresco.nota),
  'um negócio novo registado logo como Perdido: nota sem «Funil limpo»':()=>ED.g6.n===1&&!!ED.novoPerdido&&ED.novoPerdido.titulo==='Perdido, mas registado.'&&/^Cliente Perdido Direto · motivo: Preço\./.test(txtL(ED.novoPerdido,0))&&!ED.novoPerdido.linhas.some(l=>l.ok)&&ED.novoPerdido.linhas.length===2,
  // 5. as contas
  'semana do funil: quarta → até domingo («esta semana»), sábado e domingo (de dia e à noite) → a semana que vem, segunda → até domingo, sexta → só sexta a domingo':()=>PU.quarta==='Tens ainda 9 negócios ativos, 3 com próximo passo esta semana.'&&PU.sabado==='Tens ainda 9 negócios ativos, 3 com próximo passo na próxima semana.'&&PU.domingo===PU.sabado&&PU.domingoNoite===PU.sabado&&PU.segunda==='Tens ainda 9 negócios ativos, 3 com próximo passo esta semana.'&&PU.sexta==='Tens ainda 9 negócios ativos, 1 com próximo passo esta semana.',
  'ativos = Quente, Morno e Frio (Adiado, Perdido, Carteira e Retail ficam fora); o chefe fala de «O funil»; singular; zero ativos; vendas diretas fora da vista do vendedor':()=>PU.chefe==='O funil tem ainda 9 negócios ativos, 3 com próximo passo esta semana.'&&PU.singular==='Tens ainda 1 negócio ativo, 1 com próximo passo esta semana.'&&PU.zero==='Já não tens negócios ativos no funil. Regista novos contactos.'&&PU.zeroChefe==='O funil já não tem negócios ativos.'&&PU.vendaDireta==='Já não tens negócios ativos no funil. Regista novos contactos.',
  'dias parado: 60 dias + 2 h é 60 e 61 é 61; sem data da fase conta o updated_at e depois o created_at; sem datas, futuras ou inválidas não contam; só o funil pode estar parado':()=>PU.dias.d60===60&&PU.dias.d61===61&&PU.dias.upd===90&&PU.dias.cri===33&&PU.dias.nada===null&&PU.dias.futuro===null&&PU.dias.lixo===null&&PU.dias.nulo===null&&PU.parado.q61===true&&PU.parado.q60===false&&!PU.parado.adiado&&!PU.parado.perdido&&!PU.parado.carteira&&PU.parado.nulo===false,
  'frase do «Funil limpo»: com outro parado ainda no funil só a primeira frase; sem nenhum, «Já não tens/há nenhum parado há mais de 60 dias»; sem dias não há linha':()=>PU.limpo.resta==='Funil limpo: este negócio estava parado há 75 dias.'&&PU.limpo.semResta==='Funil limpo: este negócio estava parado há 75 dias. Já não tens nenhum parado há mais de 60 dias.'&&PU.limpo.semRestaChefe==='Funil limpo: este negócio estava parado há 75 dias. Já não há nenhum parado há mais de 60 dias.'&&PU.limpo.nulo===null&&PU.limpo.ok==='ok',
  'recorde pessoal: só o negócio que faz o mês passar o melhor mês (4.º com melhor 3), só em dezembro, com 4+ meses de histórico e melhor ≥ 3; só o próprio vendedor; sem vendas diretas nem automatrículas; perdidos não contam':()=>JSON.stringify(PU.rec.ok)==='{"n":4,"antes":3,"mesTxt":"dezembro"}'&&PU.rec.abaixo===null&&PU.rec.jaRecorde===null&&PU.rec.tresMeses===null&&PU.rec.melhorDois===null&&PU.rec.quatroMeses&&PU.rec.quatroMeses.n===4&&PU.rec.outroVend===null&&PU.rec.vendaDireta===null&&PU.rec.automat===null&&PU.rec.alvoDireto===null&&PU.rec.perdidosNaoContam===null&&PU.rec.chefe===null&&PU.rec.vazio===null&&PU.rec.semDono===null,
  'recorde: o mês é o da Data Negócio do formulário (se mudar, conta o novo); um negócio de outro mês não festeja; o próprio negócio na lista não conta duas vezes':()=>PU.rec.mesAnterior===null&&PU.rec.formNeg&&PU.rec.formNeg.n===4&&PU.rec.formNegAnterior===null&&PU.rec.proprioNaLista&&PU.rec.proprioNaLista.n===4,
  'negócio completo: retoma «Sim» com valor > 0 (também «4.500,00»), modelo e matrícula; sem qualquer um, com valor 0, «Não» ou texto sem número não há carimbo':()=>PU.comp.ok===true&&PU.comp.do_form===true&&PU.comp.texto===true&&PU.comp.nao===false&&PU.comp.zero===false&&PU.comp.zeroTxt===false&&PU.comp.semModelo===false&&PU.comp.semMat===false&&PU.comp.lixo===false&&PU.comp.vazio===false,
  'celPreparar junta tudo: Carteira leva o recorde e o carimbo; Perdido e Morno não festejam; o chefe a gravar um negócio do vendedor leva o carimbo mas não o recorde':()=>PU.prep.carteira&&PU.prep.carteira.para==='Carteira'&&PU.prep.carteira.rec&&PU.prep.carteira.rec.n===4&&PU.prep.carteira.completo===true&&PU.prep.perdido===null&&PU.prep.morno===null&&PU.prep.chefe&&PU.prep.chefe.rec===null&&PU.prep.chefe.completo===true,
  // 6. recorde e carimbo no cartão
  'cartão de um negócio fechado com recorde e retoma: «Parabéns!», a linha do recorde («4 negócios fechados em dezembro, o melhor até agora: 3») e o carimbo «Negócio completo / venda + retoma» (role=img)':()=>!!RC.r1&&/Parabéns!/.test(RC.r1.texto)&&RC.r1.rec==='★ Recorde pessoal: 4 negócios fechados em '+nomeMes(0)+' (o melhor até agora: 3)'&&!!RC.r1.selo&&RC.r1.selo.role==='img'&&RC.r1.selo.label==='Negócio completo: venda e retoma'&&/^Negócio completo\s*venda \+ retoma$/i.test(RC.r1.selo.txt)&&RC.patch.join()==='PATCH',
  'o carimbo cai depois de se ler o cartão (invisível no início, visível aos 3 s, com animação) e a linha do recorde sobe; a festa fica mais tempo (ainda aos 5,3 s, fechada aos 7,5 s)':()=>antesDoSelo[1]===0&&antesDoSelo[2]<0.2&&depoisDoSelo[1]===1&&depoisDoSelo[2]===1&&RC.anim.selo>=1&&RC.anim.card>=1&&/celSobe/.test(RC.anim.rec)&&RC.aos53===true&&RC.aos75===false,
  'sem movimento: o recorde e o carimbo vêm quietos e completos (sem animações, visíveis), sem balões; fecha aos 4,2 s':()=>!!RC.reduz&&RC.reduz.reduz&&RC.reduz.selo&&RC.reduz.selo.op===1&&RC.reduz.selo.anim===0&&RC.reduz.recOp===1&&RC.reduz.recAnim==='none'&&RC.reduz.baloes===0&&RC.reduz.confetti===0&&RC.reduzAos37===true&&RC.reduzAos54===false,
  'recorde sem retoma completa só tem a linha do recorde; retoma completa sem recorde só tem o carimbo':()=>!!RC.soRec&&!!RC.soRec.rec&&!RC.soRec.selo&&!!RC.soSelo&&!!RC.soSelo.selo&&!RC.soSelo.rec,
  'o texto do cartão lê-se (≥ 4,5:1): branco sobre a cor mais clara, o comprimido do recorde (já escurecido) e o carimbo; sem texto com opacidade':()=>[RC.contr,RC.contrReduz].every(k=>!!k&&k.a>=4.5&&k.b>=4.5&&k.chip>=4.5&&(k.rec==null||k.rec>=4.5)&&k.op.every(o=>o===null||o>=0.99)&&k.branco==='rgb(255, 255, 255)'),
  // 7. objetivo
  'objetivo: quem não registou nada vê o festejo ao entrar: laranja, «Objetivo atingido!», «A equipa chegou ao objetivo de <mês>», sem um único número, e mais festa que a de um negócio (mais balões e confettis)':()=>!!O1.v1&&/\bcel-obj\b/.test(O1.v1.cls)&&!/cel-retail/.test(O1.v1.cls)&&O1.v1.role==='status'&&O1.v1.live==='polite'&&O1.v1.texto.startsWith('Objetivo atingido! A equipa chegou ao objetivo de '+nomeMes(0)+' Obrigado a todos pelo trabalho do mês.')&&(nomeMes(0).includes(' ')||!/\d/.test(O1.v1.texto))&&O1.v1.baloes>=RC.r1.baloes*1.7&&O1.v1.confetti>=RC.r1.confetti*2,
  'objetivo: o servidor fica a saber que esta pessoa já viu (uma chamada, a chave do mês) e a pergunta só se fez uma vez':()=>O1.v1posts.length===1&&O1.v1posts[0].quem==='v1'&&JSON.stringify(O1.v1posts[0].p_chaves)===JSON.stringify(['objetivo:'+isoMes(0)])&&O1.v1gets===1&&O1.v1fechou===true,
  'objetivo: se o servidor ainda o devolver (o visto não chegou), esta página não o repete':()=>O1.v1memoria&&O1.v1memoria.cel===false&&O1.v1memoria.gets===2,
  'objetivo: o chefe tem o seu (a marca é por pessoa) e também o vê sem ter registado nada':()=>!!O1.c1&&/cel-obj/.test(O1.c1.cls)&&O1.c1posts.length===1&&O1.c1posts[0].p_chaves[0]==='objetivo:'+isoMes(0),
  'objetivo: recarregar a página ou entrar noutro dispositivo (outro contexto) não o repete':()=>O1.recarregar&&O1.recarregar.cel===false&&O1.recarregar.gets>=2&&O1.outroDispositivo&&O1.outroDispositivo.cel===false&&O1.outroDispositivo.posts===1,
  'objetivo: quem não festeja (financeiro) nem pergunta; com as celebrações desligadas não pergunta nem gasta a surpresa; e se ligar, vê-a':()=>O2.financeiro.gets===0&&!O2.financeiro.cel&&O2.desligada.gets===0&&!O2.desligada.cel&&O2.desligada.posts===0&&O2.ligou.cel===true&&O2.ligou.posts===1,
  'objetivo: com a plataforma escondida (minimizada ou noutro separador) não pergunta nem mostra; quando fica à vista, mostra-o e regista o visto':()=>O2.escondida.gets===0&&!O2.escondida.cel&&O2.escondida.vis==='hidden'&&O2.apareceu.cel===true&&O2.apareceu.gets===1&&O2.apareceu.posts===1,
  'objetivo: se a função ainda não existe no servidor (404) fica tudo em silêncio: uma pergunta, nenhum aviso, nenhum erro e nunca mais pergunta':()=>O2.semFuncao.gets===1&&!O2.semFuncao.cel&&!O2.semFuncao.toast&&O2.semFuncao.erro===''&&O2.semFuncao2.gets===1&&!O2.semFuncao2.cel&&!O2.semFuncao2.toast,
  'objetivo: se a janela se esconder enquanto o servidor responde, não mostra nem regista; ao voltar a ficar à vista pergunta logo outra vez e mostra':()=>O3.respondeuEscondida.gets===1&&!O3.respondeuEscondida.cel&&O3.respondeuEscondida.posts===0&&O3.voltou.cel===true&&O3.voltou.gets===2&&O3.voltou.posts===1,
  'objetivo: sondagem de 60 s (existe); duas verificações seguidas só perguntam uma vez (15 s); passados os 15 s, pergunta e mostra':()=>O3.sonda.intervalos===1&&O3.sonda.gets0===1&&O3.sonda.seguido.gets===1&&!O3.sonda.seguido.cel&&O3.sonda.depois.gets===2&&O3.sonda.depois.cel===true,
  'objetivo: quando só o foco volta à janela (nunca esteve escondida) também pergunta e mostra, e regista o visto uma só vez':()=>O3.foco.gets===2&&O3.foco.cel===true&&O3.foco.posts===1,
  'objetivo: nunca por cima de uma pergunta (janela de confirmação) nem de outro festejo: espera sem perguntar ao servidor e só aparece quando fecham':()=>O3.pergunta.gets===1&&!O3.pergunta.cel&&O3.perguntaDepois.cel===true&&O3.outroFesto.gets===2&&/Cliente do Teste passou para Carteira/.test(O3.outroFesto.texto||'')&&O3.outroFestoDepois.gets===3&&/cel-obj/.test(O3.outroFestoDepois.cel||'')&&/Objetivo atingido! A equipa chegou ao objetivo de /.test(O3.outroFestoDepois.texto||''),
  'objetivo: quem grava o Retail vê primeiro o «Parabéns!» do negócio e só depois o do objetivo, sem esperar 15 s para perguntar, e o objetivo fica registado uma vez':()=>!!O3.registar.primeiro&&!O3.registar.primeiro.obj&&/Parabéns!/.test(O3.registar.primeiro.texto)&&O3.registar.aos25.obj===false&&O3.registar.aos25.gets===1&&O3.registar.depois.obj===true&&O3.registar.depois.gets===2&&JSON.stringify(O3.registar.depois.posts)===JSON.stringify([['objetivo:'+isoMes(0)]]),
  'objetivo: dois meses por mostrar dão um só festejo (o primeiro) e os dois ficam vistos; o mês de outro ano diz o ano':()=>!!O4.dois&&O4.dois.posts.length===1&&O4.dois.posts[0].length===2&&O4.dois.info.texto.includes('objetivo de '+nomeMes(0))&&!!O4.outroAno&&/objetivo de dezembro 2025/.test(O4.outroAno.texto),
  'objetivo, sem movimento: cartão quieto e completo, sem balões, confettis nem tinta; fecha aos 5,2 s':()=>!!O4.reduz&&O4.reduz.reduz&&/cel-obj/.test(O4.reduz.cls)&&O4.reduz.baloes===0&&O4.reduz.confetti===0&&O4.reduz.tintaDisplay==='none'&&O4.reduz.balDisplay==='none'&&/Objetivo atingido!/.test(O4.reduz.texto)&&O4.reduzAos46===true&&O4.reduzAos61===false,
  'objetivo no telemóvel: o cartão cabe no ecrã (390 px) e não há scroll lateral':()=>!!O4.movel&&O4.movel.card.l>=0&&O4.movel.card.r<=390&&O4.movel.card.t>=0&&O4.movel.card.b<=O4.movel.H&&O4.movel.semScroll&&/Objetivo atingido!/.test(O4.movel.texto),
  'o objetivo lê-se (≥ 4,5:1): branco sobre #C2410C (a cor mais clara do degradê) e sobre a mais escura, chip branco com a cor da festa, sem texto com opacidade':()=>!!O1.v1contr&&O1.v1contr.a>=4.5&&O1.v1contr.b>=4.5&&O1.v1contr.chip>=4.5&&O1.v1contr.op.every(o=>o===null||o>=0.99)&&O1.v1contr.branco==='rgb(255, 255, 255)'&&!!O4.reduzContr&&O4.reduzContr.a>=4.5&&O4.reduzContr.chip>=4.5,
  // 8. telemóvel
  'telemóvel: a nota cabe no ecrã, sem scroll lateral, por cima da barra de baixo, com o × tocável (≥ 24 px)':()=>!!T.movel.nota&&T.movel.nota.rect.l>=0&&T.movel.nota.rect.r<=390&&T.movel.nota.semScroll&&!!T.movel.barra&&T.movel.barra.visivel&&T.movel.nota.rect.b<=T.movel.barra.t&&T.movel.nota.xW>=24&&T.movel.nota.xH>=24,
  'sem erros JS nem alertas':()=>!erros.length&&!alertas.length};
 let n=0;for(const [k,f] of Object.entries(ok)){let v=false,msg='';try{v=!!f();}catch(e){msg=' (não deu para medir: '+String(e&&e.message||e).split('\n')[0]+')';}console.log((v?'✓ ':'✗ ')+k+msg);if(!v)n++;}
 for(const f of falhas){console.log('✗ '+f);n++;}
 if(n||process.env.DEPURAR){console.log('--- depuração ---');const dp=process.env.DEPURAR,quais=dp&&dp!=='1'?dp.split(','):null;const pega=(o,c)=>c.split('.').reduce((a,k)=>a==null?a:a[k],o);
  console.log(JSON.stringify(quais?Object.fromEntries(quais.map(k=>[k,pega(X,k)])):X,(k,v)=>/^amostras$/.test(k)&&Array.isArray(v)&&!quais?v.slice(0,6):v).slice(0,quais?20000:12000));console.log('erros',JSON.stringify(erros),'alertas',JSON.stringify(alertas));}
 console.log(n?`FALHOU (${n})`:'Festejos corretos');await b.close();srv.close();process.exit(n?1:0);})().catch(e=>{console.error(e);process.exit(1);});
