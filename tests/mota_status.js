// «Status da mota» em botões (pedido do chefe, 30/12/2026): sai o campo «198», o estado escolhe-se num toque, o 298 é automático
// quando a mota está entregue (fase Retail) e, sem nada escolhido, vale o que o ficheiro BMW carregado diz para a Encomenda do negócio.
// Verifica: o editar (botões, o do ficheiro, escolha à mão, aviso quando diverge, «Seguir o ficheiro», Retail, usadas, valor antigo, encomenda
// escrita), o que se grava (nunca o col_198), o ver, a lista da Carteira, o painel ao lado, sem ficheiro, telemóvel e acessibilidade. Dados fictícios.
const {chromium}=require('playwright');const {ligarAvisos}=require('./_avisos');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const PORTA=Number(process.env.PORTA)||8808;
const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const AGORA=new Date('2026-12-30T10:00:00Z');
const XSS='"><img src=x onerror=window.__xss=1>';
const R=(id,o)=>Object.assign({id,vendedor_id:'v1',status:'Carteira',type:'MN',model:'R 1300 GS',version:'Trophy',mes1:'2026/12',neg:'2026-12-01',pvp:21000,contacto:'912 000 000',chas:'WB10X'+id,mat:'',biz:'B'+id,obs:'',obs_gestor:'',
  created_at:'2026-11-01T10:00:00Z',updated_at:'2026-12-20T10:00:00Z',status_updated_at:'2026-12-20T10:00:00Z'},o);
const base=()=>({escritas:[],recs:[
  R(1,{id_cliente:'Cliente Ficheiro',enc:'900001'}),
  R(2,{id_cliente:'Cliente Diverge',enc:'900002',status_mota:'193'}),
  R(3,{id_cliente:'Cliente Igual',enc:'900003',status_mota:'198'}),
  R(4,{id_cliente:'Cliente Sem Encomenda'}),
  R(5,{id_cliente:'Cliente Usada',type:'MU'}),
  R(6,{id_cliente:'Cliente Antigo',status_mota:'295'}),
  R(7,{id_cliente:'Cliente Entregue',status:'Retail',status_mota:'198',col_298:'2026-12-10',enc:'900007'}),
  R(8,{id_cliente:'Cliente Funil',status:'Quente',enc:'900004',alert_date:'2027-01-05'}),
  R(9,{id_cliente:'Cliente Historico',status:'Retail',col_198:'09/09/2026',col_298:'2026-12-11'}),
  R(10,{id_cliente:'Cliente Injeta',status_mota:XSS}),
],hist:[{id:1,negocio_id:3,tipo:'alteracao',campo:'col_198',valor_antes:'',valor_depois:'21/07/2026',autor_id:'v1',autor_nome:'Vera Vendas',criado_em:'2026-12-10T10:00:00Z'}]});
const ENC=[['900001','150'],['900002','198'],['900003','198'],['900004','112'],['900099','165']].map(([p,e])=>({production_number:p,order_status:e,ts_order_status:'2026-12-22',model_desc:'R 1300 GS',model_code:'0M21',color_code:'N2',processing_type:'ST',origem:'aveiro',chassis:'',customer_last:'',importado_em:'2026-12-28T09:00:00Z'}));
const P=[{id:'c1',nome:'Chefe Exemplo',role:'admin',linha:'motorrad'},{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad'}];
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],dialogos=[];const T={};
 const contexto=async(vp,db,o)=>{o=o||{};const sub=o.sub||'c1';const ctx=await b.newContext(Object.assign({viewport:vp,timezoneId:'Europe/Lisbon',locale:'pt-PT',colorScheme:o.escuro?'dark':'light'},o.mais||{}));
  await ctx.clock.install({time:AGORA});
  await ctx.addInitScript(([t,tm])=>{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);},[jwt(sub),o.escuro?'escuro':'claro']);
  await ctx.route('**/*',async r=>{const rq=r.request(),url=rq.url(),u=decodeURIComponent(url),m=rq.method();if(u.startsWith('http://localhost'))return r.continue();
   const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
   if(u.includes('/auth/v1/token'))return json({access_token:jwt(sub),refresh_token:'x'});
   const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];if(!t)return json([]);
   const q=new URL(url).searchParams;const eq=k=>{const v=q.get(k);return v&&v.startsWith('eq.')?v.slice(3):null;};
   if(m!=='GET'){let c={};try{c=rq.postDataJSON()||{};}catch(e){}
     if(t==='baviera_control'){db.escritas.push({m,id:eq('id'),c});if(m==='PATCH'){const x=db.recs.find(y=>String(y.id)===eq('id'));if(x)Object.assign(x,c);return json(x?[x]:[]);}
       const n=Object.assign({id:900+db.recs.length},c);db.recs.push(n);return json([n]);}
     return json([]);}
   if(t==='profiles')return json(eq('id')?P.filter(x=>x.id===eq('id')):P);
   if(t==='baviera_control')return json(sub==='c1'?db.recs:db.recs.filter(x=>x.vendedor_id===sub));
   if(t==='encomendas_bmw')return json(!o.semFicheiro&&u.includes('offset=0')?ENC:[]);
   if(t==='negocio_historico')return json(eq('negocio_id')?db.hist.filter(h=>String(h.negocio_id)===eq('negocio_id')):[]);
   return json([]);});
  const p=await ctx.newPage();p.on('pageerror',e=>erros.push(e.message));await ligarAvisos(p,dialogos,{erros:false});
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&!S.loading&&(S.records||[]).length,null,{timeout:20000});await p.waitForTimeout(600);
  return {ctx,p};};
 const editar=async(p,id)=>{await p.evaluate(id=>{const r=S.records.find(x=>x.id===id);S.fmNeg=null;S.formCompleto=false;setState({selected:r,form:recordToForm(r),screen:'edit',error:''});},id);await p.waitForTimeout(600);};
 const ver=async(p,id)=>{await p.evaluate(id=>{const r=S.records.find(x=>x.id===id);negAbrirPreparar(id);setState({selected:r,screen:'detail'});},id);await p.waitForTimeout(700);};
 const lista=async p=>{await p.evaluate(()=>{S.screen='dashboard';S.selected=null;S.painel=null;S.gppSec='carteira';S.perTipo='mes';render();});await p.waitForTimeout(700);};
 const ler=p=>p.evaluate(()=>{const top=document.getElementById('ne-t-entrega');const chips=[...document.querySelectorAll('#app button.ne-mota')];
   return {existe:!!document.getElementById('ne-mota'),topico:!!document.querySelector('#ne-t-entrega #ne-mota'),
     antigo:!!document.querySelector('#app [data-field="col_198"]')||!!document.querySelector('#app [data-field="status_mota"]')||!!top&&[...top.querySelectorAll('.field-label')].some(l=>l.textContent.trim()==='198'),
     n:chips.length,marc:chips.filter(x=>x.getAttribute('aria-pressed')==='true').map(x=>x.dataset.v),bmw:chips.filter(x=>x.classList.contains('bmw')).map(x=>x.dataset.v+'|'+x.getAttribute('aria-label')),
     grupo:(document.querySelector('#ne-mota .ne-chips')||{getAttribute(){return null}}).getAttribute('aria-label'),
     fixo:[...document.querySelectorAll('#ne-mota span.ne-mota')].map(x=>x.textContent),dica:((document.querySelector('#ne-mota .ne-hint')||{}).textContent||'').replace(/\s+/g,' ').trim(),seguir:!!document.querySelector('#ne-mota .ne-mota-seguir'),
     injetado:!!document.querySelector('#app img[src="x"]'),xss:!!window.__xss};});
 const chip=v=>`#app button.ne-mota[data-v="${v}"]`;
 const gravar=async(p,db)=>{db.escritas.length=0;await p.click('#app .hdr [data-action="save-record"]');await p.waitForTimeout(900);return db.escritas.map(e=>e.c);};
 // ---------- editar ----------
 const db=base();const C=await contexto({width:1440,height:900},db);const p=C.p;
 await editar(p,1);T.e1=await ler(p);
 await p.click(chip('165'));await p.waitForTimeout(250);T.e1m=await ler(p);
 await p.click(chip('165'));await p.waitForTimeout(250);T.e1l=await ler(p);
 await p.click(chip('165'));await p.waitForTimeout(250);await p.click('#ne-mota .ne-mota-seguir');await p.waitForTimeout(250);
 T.e1s=await ler(p);T.e1s.foco=await p.evaluate(()=>document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.v:'');
 await p.click(chip('181'));await p.waitForTimeout(250);T.g1=await gravar(p,db);
 await editar(p,4);T.g4=await gravar(p,db);
 // fase e tipo
 await editar(p,1);await p.click('#app .ne-chip[data-k="status"][data-v="Retail"]');await p.waitForTimeout(250);T.retail=await ler(p);
 await p.click('#app .ne-chip[data-k="status"][data-v="Carteira"]');await p.waitForTimeout(250);T.voltaCart=await ler(p);
 await p.click('#app .ne-chip[data-k="type"][data-v="MU"]');await p.waitForTimeout(300);T.mu=await ler(p);
 await p.click('#app .ne-chip[data-k="type"][data-v="MN"]');await p.waitForTimeout(300);T.mn=await ler(p);
 // encomenda escrita: os botões acompanham sem redesenhar o ecrã (negócio sem escolha à mão)
 await editar(p,4);await p.fill('[data-field="enc"]','900002');await p.waitForTimeout(250);T.enc=await ler(p);T.encFoco=await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.field);
 await p.fill('[data-field="enc"]','');await p.waitForTimeout(250);T.encVazio=await ler(p);
 await editar(p,2);T.e2=await ler(p);await p.click('#ne-mota .ne-mota-seguir');await p.waitForTimeout(250);T.g2=await gravar(p,db);
 await editar(p,6);T.e6=await ler(p);
 await editar(p,10);T.e10=await ler(p);
 await editar(p,9);T.e9=await ler(p);T.g9=await gravar(p,db);
 // ---------- ver ----------
 const db2=base();const V=await contexto({width:1440,height:900},db2);const vp=V.p;
 const lerVer=()=>vp.evaluate(()=>{const top=document.getElementById('ne-t-entrega');const f=top?[...top.querySelectorAll('.ne-f')].map(x=>[x.querySelector('.field-label').textContent.trim(),x.querySelector('.ne-val').textContent.replace(/\s+/g,' ').trim()]):[];
   return {campos:Object.fromEntries(f),injetado:!!document.querySelector('#app img[src="x"]'),hist:(document.getElementById('ne-t-coment')||{textContent:''}).textContent.replace(/\s+/g,' ')};});
 T.ver={};for(const id of [1,2,3,5,7,9,10]){await ver(vp,id);if(id===3){await vp.click('#app [data-action="neg-alt-toggle"]',{timeout:4000}).catch(()=>{});await vp.waitForTimeout(400);}T.ver[id]=await lerVer();}
 await V.ctx.close();
 // ---------- lista da Carteira ----------
 const db3=base();const L=await contexto({width:1440,height:900},db3);const lp=L.p;
 await lista(lp);
 const lerLista=()=>lp.evaluate(()=>{const o={};document.querySelectorAll('#app tr.gpp-lrow2').forEach(tr=>{const td=tr.querySelector('.st-cell');if(!td)return;const s=td.querySelector('select');
   o[tr.dataset.id]={sel:!!s,valor:s?s.value:null,texto:s?s.options[s.selectedIndex].textContent:td.textContent.trim(),bmw:(td.querySelector('.st-bmw')||{textContent:''}).textContent,rotulo:s?s.getAttribute('aria-label'):null,n:s?s.options.length:0,cls:s?s.classList.contains('bmw'):false};});
   return {o,injetado:!!document.querySelector('#app img[src="x"]'),xss:!!window.__xss,larg:document.documentElement.scrollWidth<=window.innerWidth+1,corte:[...document.querySelectorAll('#app .st-input')].filter(e=>e.scrollWidth>e.clientWidth+2).length};});
 T.l1=await lerLista();
 db3.escritas.length=0;await lp.selectOption('#app tr.gpp-lrow2[data-id="1"] .st-input','155');await lp.waitForTimeout(600);T.l2=await lerLista();T.l2.w=db3.escritas.map(e=>[e.id,e.c]);
 db3.escritas.length=0;await lp.selectOption('#app tr.gpp-lrow2[data-id="1"] .st-input','');await lp.waitForTimeout(600);T.l3=await lerLista();T.l3.w=db3.escritas.map(e=>[e.id,e.c]);
 // painel ao lado
 const painel=async id=>{await lp.click(`#app tr.gpp-lrow2[data-id="${id}"] td.gpp-lclick`);await lp.waitForTimeout(600);return lp.evaluate(()=>{const P=document.querySelector('.pn');return P?P.textContent.replace(/\s+/g,' '):'';});};
 T.pn1=await painel(1);T.pn2=await painel(2);T.pn5=await painel(5);
 await L.ctx.close();
 // ---------- sem ficheiro carregado ----------
 const db4=base();const S0=await contexto({width:1440,height:900},db4,{semFicheiro:true});
 await editar(S0.p,1);T.sf=await ler(S0.p);await lista(S0.p);T.sfl=await S0.p.evaluate(()=>[...document.querySelectorAll('#app tr.gpp-lrow2[data-id="1"] .st-input option')].map(o=>o.textContent)[0]);
 await S0.ctx.close();
 // ---------- vendedor ----------
 const db5=base();const Vd=await contexto({width:1440,height:900},db5,{sub:'v1'});
 await ver(Vd.p,1);T.vver=await Vd.p.evaluate(()=>{const f=[...document.querySelectorAll('#ne-t-entrega .ne-f')].find(x=>x.querySelector('.field-label').textContent.trim()==='Status da mota');return f?f.querySelector('.ne-val').textContent.replace(/\s+/g,' ').trim():'';});
 await editar(Vd.p,1);T.vend=await ler(Vd.p);await Vd.p.click(chip('193'));await Vd.p.waitForTimeout(250);T.vg=await gravar(Vd.p,db5);
 await Vd.ctx.close();
 // ---------- telemóvel e acessibilidade ----------
 T.a11y=[];
 for(const escuro of [false,true]){
   const M=await contexto({width:390,height:844},base(),{escuro,mais:{isMobile:true,hasTouch:true,deviceScaleFactor:2}});const mp=M.p;
   await editar(mp,2);await mp.evaluate(()=>document.getElementById('ne-t-entrega').scrollIntoView());await mp.waitForTimeout(300);
   T['tel'+(escuro?'E':'C')]=await mp.evaluate(()=>{const c=document.querySelector('#app .content');const chips=[...document.querySelectorAll('#app button.ne-mota')].map(e=>e.getBoundingClientRect());
     return {larg:document.documentElement.scrollWidth<=window.innerWidth+1&&c.scrollWidth<=c.clientWidth+1,dentro:chips.every(r=>r.left>=0&&r.right<=window.innerWidth),alto:Math.min(...chips.map(r=>r.height)),baixo:Math.min(...chips.map(r=>r.width))};});
   await mp.screenshot({path:path.join(__dirname,`mota_status_tel_${escuro?'escuro':'claro'}.png`)});
   for(const [nome,id,raiz] of [['editar',2,'#ne-t-entrega'],['ficheiro',1,'#ne-t-entrega']]){await editar(mp,id);await mp.evaluate(AXE);
     T.a11y.push(await mp.evaluate(async([raiz,n])=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});const x=await axe.run(document.querySelector(raiz),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
       return {n,v:x.violations.map(v=>v.id+': '+v.nodes.map(y=>y.target.join(' ')).slice(0,3).join(', ')),passou:x.passes.reduce((a,y)=>a+y.nodes.length,0)};},[raiz,(escuro?'escuro ':'claro ')+nome]));}
   await M.ctx.close();
   const G=await contexto({width:1440,height:900},base(),{escuro});await lista(G.p);await G.p.evaluate(AXE);
   T.a11y.push(await G.p.evaluate(async n=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});const x=await axe.run(document.querySelector('#app .gpp-ltable'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
     return {n,v:x.violations.map(v=>v.id+': '+v.nodes.map(y=>y.target.join(' ')).slice(0,3).join(', ')),passou:x.passes.reduce((a,y)=>a+y.nodes.length,0)};},(escuro?'escuro ':'claro ')+'lista'));
   await G.ctx.close();}
 // ---------- resultado ----------
 const J=JSON.stringify;const pedidos=13;
 const soStatus=(w,v)=>w.length===1&&w[0].status_mota===v&&!('col_198' in w[0]);
 const ok={
  'editar: sai o campo «198» e o «Status da mota» são botões em «Entrega e datas», com o 165 e o 105 do ficheiro BMW':T.e1.existe&&T.e1.topico&&!T.e1.antigo&&T.e1.n===pedidos&&T.e1.grupo==='Status da mota',
  'sem nada escolhido, o do ficheiro BMW aparece destacado (150) e nada fica marcado':J(T.e1.marc)==='[]'&&J(T.e1.bmw)===J(['150|150, pelo ficheiro BMW'])&&/O ficheiro BMW diz 150: fica assim/.test(T.e1.dica)&&!T.e1.seguir,
  'escolher à mão marca o botão e avisa que o ficheiro diz outra coisa':J(T.e1m.marc)===J(['165'])&&J(T.e1m.bmw)==='[]'&&/O ficheiro BMW diz 150\./.test(T.e1m.dica)&&T.e1m.seguir,
  'tocar outra vez no botão marcado, ou em «Seguir o ficheiro», volta ao do ficheiro, com o foco nele':J(T.e1l.marc)==='[]'&&J(T.e1l.bmw)===J(['150|150, pelo ficheiro BMW'])&&J(T.e1s.marc)==='[]'&&T.e1s.foco==='150',
  'gravar leva o status escolhido (e nunca o col_198); sem escolha grava vazio':soStatus(T.g1,'181')&&soStatus(T.g4,''),
  'fase Retail: só o 298, sem botões; voltar a Carteira devolve-os':T.retail.n===0&&J(T.retail.fixo)===J(['298'])&&/298/.test(T.retail.dica)&&T.voltaCart.n===pedidos&&J(T.voltaCart.fixo)==='[]',
  'usadas não têm estado de fábrica; voltar a nova devolve os botões':!T.mu.existe&&T.mu.n===0&&T.mn.existe&&T.mn.n===pedidos,
  'escrever a encomenda atualiza o que o ficheiro diz, sem tirar o foco':J(T.enc.bmw)===J(['198|198, pelo ficheiro BMW'])&&T.encFoco==='enc'&&J(T.encVazio.bmw)==='[]'&&!/BMW diz/.test(T.encVazio.dica),
  'valor diferente do ficheiro: aviso; «Seguir o ficheiro» e gravar guardam vazio':J(T.e2.marc)===J(['193'])&&/O ficheiro BMW diz 198/.test(T.e2.dica)&&T.e2.seguir&&soStatus(T.g2,''),
  'um valor antigo escrito à mão (295) continua lá, como mais um botão':T.e6.n===pedidos+1&&J(T.e6.marc)===J(['295']),
  'o que estiver gravado nunca vira HTML (botões, ver e lista)':!T.e10.injetado&&!T.e10.xss&&T.e10.marc[0]===XSS&&!T.ver[10].injetado&&!T.l1.injetado&&!T.l1.xss,
  'o «198» antigo (data) deixa de aparecer no editar e a gravação não lhe mexe':!T.e9.antigo&&T.g9.length===1&&!('col_198' in T.g9[0]),
  'ver: o do ficheiro diz que é do ficheiro; diferente diz o que o ficheiro diz; igual sem nota':T.ver[1].campos['Status da mota']==='150 pelo ficheiro BMW'&&T.ver[2].campos['Status da mota']==='193 o ficheiro BMW diz 198'&&T.ver[3].campos['Status da mota']==='198',
  'ver: entregue é 298, usada não tem o campo, o «198» antigo não aparece':T.ver[7].campos['Status da mota']==='298'&&!('Status da mota' in T.ver[5].campos)&&!('198' in T.ver[9].campos),
  'comentários antigos: a alteração do col_198 continua a chamar-se «198»':/198/.test(T.ver[3].hist)&&!/col_198/.test(T.ver[3].hist),
  'lista: do ficheiro, à mão com aviso, igual, sem encomenda, usada e antigo':T.l1.o[1].texto==='150 · BMW'&&T.l1.o[1].valor===''&&T.l1.o[1].cls&&T.l1.o[2].valor==='193'&&T.l1.o[2].bmw==='BMW 198'&&T.l1.o[3].valor==='198'&&T.l1.o[3].bmw===''&&T.l1.o[4].texto==='—'&&!T.l1.o[5].sel&&T.l1.o[5].texto==='—'&&T.l1.o[6].valor==='295'&&T.l1.o[1].n===pedidos+1&&T.l1.o[6].n===pedidos+2&&/Cliente Ficheiro/.test(T.l1.o[1].rotulo),
  'lista: escolher grava e mostra o aviso; escolher a primeira opção volta ao ficheiro':J(T.l2.w)===J([['1',{status_mota:'155'}]])&&T.l2.o[1].valor==='155'&&T.l2.o[1].bmw==='BMW 150'&&J(T.l3.w)===J([['1',{status_mota:null}]])&&T.l3.o[1].texto==='150 · BMW'&&T.l3.o[1].bmw==='',
  'lista: nada cortado nem scroll lateral':T.l1.larg&&T.l1.corte===0,
  'painel ao lado: o mesmo estado, com «(BMW)» quando vem do ficheiro':/Status da mota150 \(BMW\)/.test(T.pn1)&&/Status da mota193/.test(T.pn2)&&!/Status da mota/.test(T.pn5),
  'sem ficheiro carregado: botões simples, sem nota do ficheiro':T.sf.n===pedidos&&J(T.sf.bmw)==='[]'&&!/BMW/.test(T.sf.dica)&&T.sfl==='—',
  'o vendedor vê o do ficheiro ao abrir o negócio (não o tinha carregado ao entrar), escolhe e grava':T.vver==='150 pelo ficheiro BMW'&&T.vend.n===pedidos&&J(T.vend.bmw)===J(['150|150, pelo ficheiro BMW'])&&soStatus(T.vg,'193'),
  'telemóvel (390 px): sem scroll lateral, botões inteiros e com 44 px':[T.telC,T.telE].every(t=>t.larg&&t.dentro&&t.alto>=44&&t.baixo>=44),
  'acessibilidade (claro e escuro): axe sem violações':T.a11y.length===6&&T.a11y.every(x=>!x.v.length&&x.passou>=5),
  'sem erros JS nem perguntas':!erros.length&&dialogos.length===0};
 let falhas=0;for(const [k,val] of Object.entries(ok)){console.log((val?'✓ ':'✗ ')+k);if(!val)falhas++;}
 if(falhas&&process.env.DEPURAR)console.log(JSON.stringify(T,null,1).slice(0,9000),erros.slice(0,5),dialogos.slice(0,5));
 console.log(falhas?`FALHOU (${falhas})`:'Status da mota correto');await b.close();srv.close();process.exit(falhas?1:0);})();
