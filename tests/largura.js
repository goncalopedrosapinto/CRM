// Largura do ecrã (23/12/2026): a app ocupa a largura toda do ecrã num portátil de 13 polegadas (1280 px), num de 16 (1536 px, o Windows a 125 %),
// num monitor Full HD (1920 px) e num de 27 polegadas (2560 px). Nenhuma página fica numa coluna fixa com margens vazias dos lados (antes havia
// tetos de 1000, 1100, 1180, 980, 760 e 1480 px) e nenhum ecrã sai pelo lado. Percorre os 6 perfis (chefe, vendedor, secretária, financeira,
// assessor e eventos externos) e os ecrãs de cada um, com dados fictícios, e mede cada ecrã nas quatro larguras (a largura só mexe no CSS: basta
// redimensionar a janela). Duas medidas por ecrã: (1) a margem vazia à esquerda e à direita do conteúdo (o que está desenhado mesmo, sem contar
// a faixa de separadores nem o que desliza por dentro) e (2) as páginas (.eo-page, .ne, .reu, .pac, .qf) ocupam a largura disponível.
// Ficam estreitos de propósito, por serem formulários de uma só tarefa: Palavra-passe e Login (o Exportar passou a duas colunas à largura toda na Onda 4). Dia fixo (22/12/2026).
// `DEPURAR=1` imprime a tabela de medidas de todos os ecrãs; sem isso só aparecem os ecrãs que falham. `SO=c1-edit,v1-hoje` mede só os ecrãs
// cujo nome contém um destes textos (para depurar; a verificação de cobertura falha de propósito).
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const LARGURAS=[[1280,720,'portátil de 13 polegadas'],[1536,864,'portátil de 16 polegadas com o Windows a 125 %'],[1920,1080,'monitor Full HD'],[2560,1440,'monitor de 27 polegadas']];
const SO=process.env.SO?process.env.SO.split(','):null;
const ESTREITOS=['v1-password','login'];   // formulários de uma só tarefa: ficam estreitos e centrados de propósito
const MARGEM_MAX=48;                                     // margem vazia tolerada de cada lado, em px (o enchimento normal da página é 16 a 20 px)
(async()=>{
 const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const URL='http://127.0.0.1:'+srv.address().port+'/';
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[],alertas=[];
 const HOJE=new Date('2026-12-22T12:00:00');const AGORA=HOJE.getTime();
 const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(AGORA/1000)+3600})+'.x';
 const d=n=>{const x=new Date(HOJE);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};const ym='2026/12';
 const em=n=>new Date(AGORA+n*864e5).toISOString();const agora=HOJE.toISOString();
 const P={c1:{id:'c1',nome:'Chefe Teste',role:'admin',linha:'motorrad',areas:[]},v1:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad',areas:[]},v2:{id:'v2',nome:'Victor Valente',role:'vendedor',linha:'motorrad',areas:[]},
  s1:{id:'s1',nome:'Sofia Secretaria',role:'secretario',linha:'motorrad',areas:[],financeiro:false},f1:{id:'f1',nome:'Filipa Financeira',role:'financeiro',linha:'motorrad',areas:[]},a1:{id:'a1',nome:'Artur Assessor',role:'assessor',linha:'motorrad',areas:[]},e1:{id:'e1',nome:'Clube Externo',role:'eventos',linha:'auto',areas:[]},p1:{id:'p1',nome:'Conta Nova',role:'pendente',linha:'auto',areas:[]}};
 const R=(id,v,status,extra)=>Object.assign({id,vendedor_id:v,status,id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',type:'MN',neg:d(id*3),mes1:ym,pvp:24500,contacto:'912 000 00'+id,updated_at:agora,status_updated_at:d(id)},extra||{});
 const recs=[R(1,'v1','Quente'),R(2,'v1','Morno',{alert_date:d(2)}),R(3,'v1','Frio'),R(4,'v1','Carteira',{enc:'9100001'}),R(5,'v1','Retail',{col_298:d(5),dmat:d(100)}),R(6,'v2','Quente'),R(7,'v2','Carteira'),R(8,'v2','Retail',{col_298:d(9)}),R(9,'v1','Perdido',{motivo_perda:'Preço'}),R(10,'v2','Retail',{type:'MU',col_298:d(2)}),R(11,'v2','Retail',{type:'MU',venda_direta:true,id_cliente:'Comércio Teste',pvp:5000,valor_entrada:5200,col_298:d(3)})];
 recs.push(R(12,'v1','Quente',{sinal:null,sinal_forma:null,retoma_ano:null,retoma_kms:null,retoma_cor:null,retoma_data_matricula:null,retoma_valor:null,retoma_valor_comercio:null,data_nascimento:null,decl_circ:null,type:'MU',model:'R 1250 GS',version:'Adventure',mat:'AA-11-BB',pvp:12500,retoma:'Sim',retoma_modelo:'Honda Africa Twin',retoma_mat:'22-CC-33',fin:'PP',nif:'123456789',morada:'Rua das Flores 10, Esgueira',local:'3800-100',cc:'12345678 9ZZ1'}));
 const eot=[{contrato:'E1',cliente:'Cliente EOT Um',modelo:'F 900 GS',matricula:'AA-11-BB',data_fim:d(-60),fase:'Contactado',responsavel_id:'v1',no_mapa:true,residual:4500,prestacao:120,total:4800,fin_visto_em:null},
  {contrato:'E2',cliente:'Cliente EOT Dois',modelo:'R 1250 RT',data_fim:d(-150),fase:'Por contactar',responsavel_id:null,no_mapa:true,residual:7000,fin_visto_em:null},
  {contrato:'E3',cliente:'Cliente EOT Três',modelo:'R 1300 GS',data_fim:d(-200),fase:'Por contactar',responsavel_id:'v1',no_mapa:true,residual:9000,fin_visto_em:new Date(AGORA-3600e3).toISOString(),fin_visto_por:'f1',fin_visto_nome:'Filipa Financeira'},
  {contrato:'E4',cliente:'Cliente EOT Quatro',modelo:'R 18',data_fim:d(-90),fase:'Por contactar',responsavel_id:'v1',no_mapa:true,residual:6000,origem:'manual',criado_por:'c1',criado_em:new Date(AGORA-864e5).toISOString(),fin_visto_em:null}];
 const hist=[{id:1,contrato:'E1',tipo:'comentario',autor_id:'v1',autor_nome:'Vera Vendas',autor_role:'vendedor',criado_em:new Date(AGORA-3600e3).toISOString(),texto:'Cliente quer saber o valor para refinanciar'}];
 const enc=[1,2,3,4].map(i=>({origem:'aveiro',production_number:String(9100000+i),chassis:'6N1000'+i,model_code:'0M21',model_desc:'R 1300 GS',color_code:'N52',options:'20B 389 7A8 413 5AG',order_status:i<3?'198':'150',ts_order_status:d(i*40),processing_type:['ST','US','DE','CS'][i-1],conf_f3_from:d(-10),conf_f3_to:d(-17),customer_last:i===4?'Apelido':'',importado_em:agora}));
 const usadas=[{id:51,modelo:'R 1250 GS',matricula:'AA-00-AA',ano:2021,kms:30000,data_rececao:d(120),valor_anunciado:15900,valor_campanha:15500,categoria:'usada',estado:'Disponível'},
  {id:52,modelo:'R 1300 GS',matricula:'BB-11-BB',categoria:'demo',estado:'Disponível',data_rececao:d(30)},
  {id:53,modelo:'F 900 R',matricula:'CC-22-CC',ano:2020,kms:21000,data_rececao:d(250),valor_entrada:8000,valor_anunciado:9500,valor_min:9000,dep_manual:400,categoria:'usada',estado:'Disponível'},
  {id:54,modelo:'F 900 GS',matricula:'DD-33-DD',ano:2024,kms:9000,data_rececao:d(20),valor_entrada:13800,valor_anunciado:15000,valor_min:14500,categoria:'usada',estado:'Disponível'}];
 const evts=[{id:1,nome:'Passeio Teste',data:d(-10),local:'Aveiro',ativo:true,motas:[],lotacao:null,created_at:agora}];
 const inscs=[{id:1,evento_id:1,cliente:'Cliente Evento',telefone:'912 000 001',vendedor_id:'v1',estado:'Confirmado',funil:'Quente',obs:'Leva malas',acompanhantes:0,mota:null,data_nascimento:'1990-05-04',nif:'123456789',camisola:'M',
  pendura:true,pendura_nome:'Pendura Teste',pendura_data_nascimento:'1991-01-02',pendura_nif:'987654321',pendura_telefone:'913 000 002',pendura_camisola:'S',mota_origem:'Própria',mota_modelo:'R 1250 GS',
  docs:[{tipo:'cc',quem:'cliente',caminho:'1/1/cc.pdf',nome:'cc.pdf'}],docs_consentimento:true,created_at:agora},
  {id:2,evento_id:1,cliente:'Cliente Externo',telefone:null,vendedor_id:'e1',estado:'Lista de espera',funil:null,obs:null,acompanhantes:0,mota:null,pendura:false,docs:[],docs_consentimento:false,created_at:agora}];
 const comp=[{id:1,reuniao:d(14),vendedor_id:'v1',ponto:'eots',texto:'Ligar aos clientes EOT',prazo:d(3),feito:false,feito_em:null,adiamentos:1,adiado_em:d(7),criado_em:new Date(AGORA-14*864e5).toISOString()},
  {id:2,reuniao:d(14),vendedor_id:null,ponto:'equip',texto:'Desafio do stock morto',prazo:d(2),feito:true,feito_em:new Date(AGORA-864e5).toISOString(),criado_em:new Date(AGORA-14*864e5).toISOString()}];
 const seq=[1,2,3].map(i=>({id:i,lote:'L1',ponto_venda:'Caetano Aveiro',ref:'7622852610'+i,descricao:'Botas Teste '+i,categoria:'botas',qualidade:['Vivo','Moribundo','Morto'][i-1],antig_saida:['Últ. Saída até 3 meses','Últ. Saída de 1 a 2 anos','Sem Movimento de Saída'][i-1],ult_saida:i<3?d(i*200):null,qtd:i,custo_unit:80,desc_max:i/10,importado_em:agora}));
 // fichas de margem: uma à espera do chefe (negócio 1) e uma não aprovada à espera do vendedor (negócio 2)
 const fdados={natureza:'MN',iva:23,modo:'civa',fv:2,modelo:'R 1300 GS',pvb:'24500',preco_venda:'21000',mg_fixa_pct:'6',mg_var_pct:'3.5'};
 const fichas=[{id:31,negocio_id:1,estado:'ativa',criado_em:d(3)+'T10:00:00Z',updated_at:d(1)+'T10:00:00Z',dados:fdados,aprovada_em:null,aprovada_por:null,recusada_em:null,recusada_por:null,recusa_motivo:null},
  {id:32,negocio_id:2,estado:'ativa',criado_em:d(4)+'T10:00:00Z',updated_at:d(2)+'T10:00:00Z',dados:Object.assign({},fdados,{preco_venda:'21300'}),aprovada_em:null,aprovada_por:null,recusada_em:d(1)+'T16:20:00Z',recusada_por:'c1',recusa_motivo:'Rever o valor da retoma'}];
 // documentos carregados no negócio 1: um perto do prazo, um com a pasta já descarregada e o contrato (sem prazo)
 const docsCarr=[{id:1,tipo:'cartao_cidadao',caminho:'1/a.pdf',nome:'cartao-cidadao.pdf',tamanho:118000,paginas:1,criado_em:em(-340),criado_por:'v1',exportado_em:null,expira_em:em(10)},
  {id:2,tipo:'carta_conducao',caminho:'1/b.pdf',nome:'carta-conducao.pdf',tamanho:91000,paginas:2,criado_em:em(-20),criado_por:'v1',exportado_em:em(-5),expira_em:em(176)},
  {id:3,tipo:'contrato',caminho:'1/c.pdf',nome:'contrato.pdf',tamanho:902000,paginas:3,criado_em:em(-3),criado_por:'v1',exportado_em:null,expira_em:null}];
 async function contexto(uid){
  const ctx=await b.newContext({viewport:{width:LARGURAS[0][0],height:LARGURAS[0][1]},bypassCSP:true});await ctx.clock.setFixedTime(HOJE);
  await ctx.addInitScript(([t,uid])=>{try{if(uid)localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema','claro');}catch(e){}},[jwt(uid||'x'),uid]);
  await ctx.route('**/*',async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://127.0.0.1'))return r.continue();
    const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
    if(u.includes('/auth/v1/token'))return json({access_token:jwt(uid),refresh_token:'x'});
    const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];const id=(u.match(/[?&]id=eq\.([^&]+)/)||[])[1];
    if(m!=='GET')return json([]);
    if(t==='profiles')return json(id?[P[id]].filter(Boolean):Object.values(P));
    if(t==='baviera_control'||t==='negocios_secretaria')return json(uid==='v1'?recs.filter(x=>x.vendedor_id==='v1'):recs);
    if(t==='eot_contratos')return json(uid==='v1'?eot.filter(x=>x.responsavel_id==='v1'):eot);
    if(t==='eot_historico')return json(hist);
    if(t==='negocio_historico')return json(u.includes('negocio_id=eq.')?[{id:1,negocio_id:5,tipo:'comentario',texto:'Proposta da concorrência',imagens:['5/a.webp'],autor_id:'v1',autor_nome:'Vera Vendas',autor_role:'vendedor',criado_em:new Date(AGORA-3600e3).toISOString()}]:[]);
    if(t==='encomendas_bmw')return json(u.includes('offset=0')?enc:[]);
    if(t==='stock_equip')return json(u.includes('offset=0')?seq:[]);
    if(t==='stock_usadas')return json(usadas);
    if(t==='eventos')return json(evts);
    if(t==='inscricoes')return json(uid==='v1'?inscs.filter(x=>x.vendedor_id==='v1'):inscs);
    if(t==='evento_acessos')return json([{evento_id:1,user_id:'e1',criado_em:agora}]);
    if(t==='margens')return json(uid==='c1'?[{negocio_id:10,margem:-250}]:[]);
    if(t==='reuniao_compromissos')return json(uid==='c1'?comp:[]);
    if(t==='retomas_valores')return json(uid==='c1'?[{id:1,criado_em:new Date(AGORA-40*864e5).toISOString(),vendedor_id:'v1',matricula:'11-AA-22',modelo:'R 1250 GS',ano:2020,kms:40000,extras:'Malas',valor_retoma:9000,preparacao:300,valor_venda:12500,venda_minima:11800,estado:'proposta',notas:null},
      {id:2,criado_em:new Date(AGORA-20*864e5).toISOString(),cliente:'Outro Cliente',modelo:'R 1250 GS',ano:2020,kms:52000,valor_retoma:8500,preparacao:null,valor_venda:12000,venda_minima:null,estado:'recusada',notas:'Achou pouco'}]:[]);
    if(t==='acordos_venda')return json(u.includes('negocio_id=eq.12')?[{dados:{data_acordo:d(0),viatura_cor:'Cinzento Racing',viatura_kms:'41000',retoma_kms:'35000',retoma_valor:'6500',sinal_numerario:'500',sinal_transferencia:'1000',observacoes:'Inclui malas laterais.',bmw_fs:true},updated_at:agora}]:[]);
    if(t==='documentos_carregados')return json((u.match(/negocio_id=eq\.(\d+)/)||[])[1]==='1'?docsCarr:[]);
    if(t==='fichas_margem'){const ng=(u.match(/negocio_id=eq\.(\d+)/)||[])[1];const mine=uid==='c1'?fichas:fichas.filter(f=>recs.some(r=>r.id===f.negocio_id&&r.vendedor_id===uid));return json(mine.filter(f=>!ng||f.negocio_id===+ng));}
    return json([]);});
  return ctx;}
 // os ecrãs de cada perfil: o que a app mostra, ecrã a ecrã
 const TOP=['home','equipa','reuniao','entregas','retail','comercio','depreciacao','carteira','funil','fechados','saude','leads','eots','margem','retomas','desempenho','melhorias','premios','perdidos','pendentes','notificacoes','demos','stock','escala','comissoes','evento','stockeq','encomendas','ficha','pac','trimestre','exportar'];
 const sec=s=>`()=>{S.screen="dashboard";S.gppSec="${s}";S.perTipo="mes";S.encOrigem="aveiro";render();}`;
 const ECR={
  c1:[...TOP.map(s=>['c1-'+s,sec(s)]),
    ['c1-escala-real','()=>{setState({screen:"escala"});}'],
    ['c1-detail','()=>{setState({screen:"detail",selected:S.records.find(r=>r.id===5),openGroups:{INFO:true}});}'],
    ['c1-edit','()=>{const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",openGroups:{}});}'],
    ['c1-edit-novo','()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:emptyForm(),screen:"edit",error:"",openGroups:{}});}'],
    ['c1-eot-janela','()=>{S.screen="dashboard";S.gppSec="eots";render();eotAbrir("E1");}'],
    ['c1-home-tratar','()=>{S.screen="dashboard";S.gppSec="home";S.homeTratar=true;render();}'],
    ['c1-reuniao-conduzir','()=>{S.screen="dashboard";S.gppSec="reuniao";S.reu={dia:reuISO(reuData()),modo:"conduzir",passo:4,t0:Date.now()-150000,tp:Date.now()-30000};render();}'],
  ],
  v1:[
    ['v1-hoje','()=>{S.screen="list";S.statusFilter="_hoje";S.alertFilter=null;render();}'],
    ['v1-funil','()=>{S.screen="list";S.statusFilter="Funil";render();}'],
    ['v1-carteira','()=>{S.screen="list";S.statusFilter="Carteira";render();}'],
    ['v1-retail','()=>{S.screen="list";S.statusFilter="Retail:novas";render();}'],
    ['v1-perdido','()=>{S.screen="list";S.statusFilter="Perdido";render();}'],
    ['v1-detail','()=>{setState({screen:"detail",selected:S.records.find(r=>r.id===5),openGroups:{INFO:true}});}'],
    ['v1-edit','()=>{const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",openGroups:{}});}'],
    ['v1-veot','()=>{setState({screen:"veot"});}'],
    ['v1-vnotif','()=>{setState({screen:"vnotif"});}'],
    ['v1-vencomendas','()=>{setState({screen:"vencomendas",encOrigem:"aveiro"});}'],
    ['v1-vstockeq','()=>{setState({screen:"vstockeq"});}'],
    ['v1-stockvend','async()=>{vIrStock("stockvend");await new Promise(r=>setTimeout(r,1800));}'],
    ['v1-ficha','()=>{setState({screen:"ficha"});}'],
    ['v1-vcom','()=>{setState({screen:"vcom"});}'],
    ['v1-escala','()=>{setState({screen:"escala"});}'],
    ['v1-evento','()=>{setState({screen:"evento"});}'],
    ['v1-password','()=>{setState({screen:"password"});}'],
    ['v1-ventregas','()=>{setState({screen:"ventregas"});}'],
    ['v1-previsao','()=>{setState({screen:"previsao"});}'],
  ],
  s1:[['s1-secretaria','()=>{setState({screen:"secretaria"});}'],['s1-previsao','()=>{setState({screen:"previsao"});}']],
  f1:[['f1-financeiro-todos','()=>{setState({screen:"financeiro",finTab:"todos"});}'],['f1-financeiro-precisa','()=>{setState({screen:"financeiro",finTab:"precisa"});}'],['f1-notificacoes','()=>{setState({screen:"notificacoes"});}'],['f1-janela-eot','()=>{setState({screen:"financeiro"});eotAbrir("E1");}']],
  a1:[['a1-assessor','()=>{setState({screen:"assessor"});}']],
  e1:[['e1-eventosext','()=>{S.inscFicha=null;setState({screen:"eventosext"});}']],
  '':[['login','()=>{}']]
 };
 // a medida de um ecrã, feita dentro da página
 const medir=p=>p.evaluate(()=>{const c=document.querySelector('#app .content');if(!c)return {semConteudo:true,ovBody:document.documentElement.scrollWidth-innerWidth};
   const cb=c.getBoundingClientRect(),cs=getComputedStyle(c);const sb=c.offsetWidth-c.clientWidth;
   const left0=cb.left+(parseFloat(cs.paddingLeft)||0),right0=cb.right-sb-(parseFloat(cs.paddingRight)||0);
   // conta o que está desenhado mesmo (texto, imagens, campos, bordas ou fundo), sem a faixa de separadores nem o que desliza por dentro de uma tabela
   const sig=e=>{if(e.closest('.sec-tabs,.gpp-tot-head'))return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return false;
     if(['IMG','SVG','CANVAS','INPUT','SELECT','TEXTAREA','BUTTON','PROGRESS'].includes(e.tagName.toUpperCase()))return true;
     for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim())return true;
     const bw=['Top','Right','Bottom','Left'].some(k=>parseFloat(s['border'+k+'Width'])>0&&!/rgba\(0, 0, 0, 0\)|transparent/.test(s['border'+k+'Color']));
     const bg=s.backgroundColor;const bgv=bg&&bg!=='transparent'&&!/rgba\(\d+, \d+, \d+, 0\)/.test(bg);
     return bw||bgv;};
   const clip=e=>{let a=e.parentElement;while(a&&a!==c){const s=getComputedStyle(a);if(s.position==='fixed')return true;if(/(auto|scroll|hidden)/.test(s.overflowX)&&a.scrollWidth>a.clientWidth+1)return true;a=a.parentElement;}return false;};
   let L=1e9,R=-1e9,n=0;for(const e of c.querySelectorAll('*')){const r=e.getBoundingClientRect();if(r.width<=0||r.height<=0)continue;if(!sig(e)||clip(e))continue;
     if(getComputedStyle(e).position==='fixed')continue;L=Math.min(L,r.left);R=Math.max(R,r.right);n++;}
   const SEL='.eo-page,.ne,.reu,.pac,.qf';
   const pags=[...c.querySelectorAll(SEL)].filter(e=>!e.parentElement.closest(SEL)).map(e=>{const r=e.getBoundingClientRect();return {cls:(e.className||'').toString().split(' ').slice(0,3).join('.'),w:Math.round(r.width),x:Math.round(r.left-left0)};});
   return {cL:Math.round(cb.left),cR:Math.round(cb.right),cw:document.documentElement.clientWidth,avail:Math.round(right0-left0),esq:n?Math.round(L-left0):0,dir:n?Math.round(right0-R):0,n,pags,ovBody:document.documentElement.scrollWidth-innerWidth,ovContent:c.scrollWidth-c.clientWidth,sec:(S.screen||'')+(S.gppSec?'/'+S.gppSec:'')};});
 const M=[];   // {nome,larg,...medida}
 for(const uid of Object.keys(ECR)){
  const ctx=await contexto(uid);const p=await ctx.newPage();p.on('pageerror',e=>erros.push(uid+': '+e.message));p.on('dialog',x=>{alertas.push(x.message());x.dismiss();});
  await p.goto(URL);await p.waitForTimeout(uid?1800:900);
  for(const [nome,fn] of ECR[uid]){
   if(SO&&!SO.some(x=>nome.includes(x)))continue;
   await p.setViewportSize({width:LARGURAS[0][0],height:LARGURAS[0][1]});
   try{await p.evaluate(`(${fn})()`);}catch(e){erros.push(nome+': '+e.message);}
   await p.waitForTimeout(700);
   for(const [w,h] of LARGURAS){
    await p.setViewportSize({width:w,height:h});await p.waitForTimeout(250);
    await p.evaluate(()=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}});});
    M.push(Object.assign({nome,larg:w},await medir(p)));
   }
   await p.evaluate(()=>{if(S.eotAberto){S.eotAberto=null;render();}});
  }
  await ctx.close();
 }
 const nomes=[...new Set(M.map(m=>m.nome))];
 if(process.env.DEPURAR)for(const m of M)console.log(`  · ${m.nome}\t${m.larg}\tavail=${m.avail}\tesq=${m.esq}\tdir=${m.dir}\tpags=${(m.pags||[]).map(x=>x.cls+':'+x.w+'@'+x.x).join(' ')}\tov=${m.ovBody}/${m.ovContent}\t${m.sec}`);
 const ok={};const T=(k,v)=>{ok[k]=!!v;};const falhas=[];
 const NOMES_L={};for(const [w,,t] of LARGURAS)NOMES_L[w]=t;
 T('Cobertura: foram medidos todos os ecrãs dos 6 perfis (mais de 60), cada um nas 4 larguras, e todos mostram o conteúdo da app',nomes.length>=60&&M.length===nomes.length*LARGURAS.length&&M.every(m=>!m.semConteudo));
 for(const [w] of LARGURAS){
  const ms=M.filter(m=>m.larg===w&&!m.semConteudo);
  const margens=ms.filter(m=>!ESTREITOS.includes(m.nome)&&(m.esq>MARGEM_MAX||m.dir>MARGEM_MAX));
  const paginas=ms.filter(m=>(m.pags||[]).some(x=>x.w<m.avail-40||x.x>20));
  const lado=ms.filter(m=>m.ovBody>0||m.ovContent>1);
  const fora=ms.filter(m=>m.cL>260||m.cw-m.cR>2);   // a área do conteúdo: logo a seguir à barra lateral (232 px) e até à borda direita
  margens.forEach(m=>falhas.push(`${w} px · ${m.nome}: margem vazia de ${m.esq} px à esquerda e ${m.dir} px à direita (avail ${m.avail})`));
  paginas.forEach(m=>falhas.push(`${w} px · ${m.nome}: página mais estreita que o ecrã (${m.pags.map(x=>x.cls+' '+x.w+'@'+x.x+' em '+m.avail).join('; ')})`));
  fora.forEach(m=>falhas.push(`${w} px · ${m.nome}: a área do conteúdo começa a ${m.cL} px da esquerda e acaba a ${m.cw-m.cR} px da borda direita (devia ir da barra lateral à borda)`));
  lado.forEach(m=>falhas.push(`${w} px · ${m.nome}: sai pelo lado (página ${m.ovBody} px, conteúdo ${m.ovContent} px)`));
  T(`Em ${w} px (${NOMES_L[w]}): nenhum ecrã deixa margens vazias dos lados (mais de ${MARGEM_MAX} px de cada lado do conteúdo)`,margens.length===0);
  T(`Em ${w} px (${NOMES_L[w]}): todas as páginas ocupam a largura disponível, sem coluna fixa`,paginas.length===0&&ms.some(m=>(m.pags||[]).length));
  T(`Em ${w} px (${NOMES_L[w]}): a área do conteúdo vai da barra lateral à borda direita do ecrã (nada a limita por cima das páginas)`,fora.length===0);
  T(`Em ${w} px (${NOMES_L[w]}): nenhum ecrã sai pelo lado, nem a página nem o conteúdo`,lado.length===0);
 }
 T('Os formulários de uma só tarefa (Palavra-passe, Login) são os únicos fora da regra das margens, e continuam a caber no ecrã',ESTREITOS.every(n=>M.filter(m=>m.nome===n).length===LARGURAS.length&&M.filter(m=>m.nome===n).every(m=>m.ovBody<=0)));
 T('Sem erros JS nem janelas do browser',erros.length===0&&alertas.length===0);

 const f=Object.entries(ok).filter(([,v])=>!v).map(([k])=>k);
 if(process.env.DEPURAR||f.length)Object.entries(ok).forEach(([k,v])=>console.log((v?' ✓ ':' ✗ ')+k));
 if(falhas.length)console.log('ECRÃS A FALHAR:\n  '+falhas.slice(0,60).join('\n  ')+(falhas.length>60?'\n  … e mais '+(falhas.length-60):''));
 if(erros.length)console.log('ERROS:',erros.slice(0,6).join(' | '));
 if(alertas.length)console.log('JANELAS DO BROWSER:',alertas.join(' | '));
 console.log(f.length||erros.length||alertas.length?`FALHOU (${f.length} de ${Object.keys(ok).length}${erros.length?', '+erros.length+' erros JS':''}${alertas.length?', '+alertas.length+' janelas':''})`:`Largura toda do ecrã correta (${Object.keys(ok).length} verificações: ${nomes.length} ecrãs em ${LARGURAS.map(l=>l[0]).join(', ')} px)`);
 await b.close();srv.close();process.exit(f.length||erros.length||alertas.length?1:0);})();
