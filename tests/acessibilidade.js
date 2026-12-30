// Auditoria de acessibilidade (axe-core, WCAG 2.2 AA) aos ecrãs principais de cada perfil, com dados fictícios.
// Falha se houver alguma violação real (contraste medido incluído). Uso: node acessibilidade.js ../index.html
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));const OUT=null;const CAP=null;
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const PORTA=8773;const srv=http.createServer((q,s)=>{s.writeHead(200,{'content-type':'text/html; charset=utf-8'});s.end(fs.readFileSync(FILE));}).listen(PORTA);
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';
const hoje=new Date();const d=n=>{const x=new Date(hoje);x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};const ym=hoje.getFullYear()+'/'+String(hoje.getMonth()+1).padStart(2,'0');
const P={c1:{id:'c1',nome:'Chefe Teste',role:'admin',linha:'motorrad',areas:[]},v1:{id:'v1',nome:'Vera Vendas',role:'vendedor',linha:'motorrad',areas:[]},v2:{id:'v2',nome:'Victor Valente',role:'vendedor',linha:'motorrad',areas:[]},
  s1:{id:'s1',nome:'Sofia Secretaria',role:'secretario',linha:'motorrad',areas:[],financeiro:false},f1:{id:'f1',nome:'Filipa Financeira',role:'financeiro',linha:'motorrad',areas:[]},a1:{id:'a1',nome:'Artur Assessor',role:'assessor',linha:'motorrad',areas:[]},e1:{id:'e1',nome:'Clube Externo',role:'eventos',linha:'auto',areas:[]},p1:{id:'p1',nome:'Conta Nova',role:'pendente',linha:'auto',areas:[]}};
const R=(id,v,status,extra)=>Object.assign({id,vendedor_id:v,status,id_cliente:'Cliente '+id,model:'R 1300 GS',version:'Trophy',type:'MN',neg:d(id*3),mes1:ym,pvp:24500,contacto:'912 000 00'+id,updated_at:new Date().toISOString(),status_updated_at:d(id)},extra||{});
const recs=[R(1,'v1','Quente'),R(2,'v1','Morno',{alert_date:d(2)}),R(3,'v1','Frio'),R(4,'v1','Carteira',{enc:'9100001'}),R(5,'v1','Retail',{col_298:d(5),dmat:d(100)}),R(6,'v2','Quente'),R(7,'v2','Carteira'),R(8,'v2','Retail',{col_298:d(9)}),R(9,'v1','Perdido',{motivo_perda:'Preço'}),R(10,'v2','Retail',{type:'MU',col_298:d(2)}),R(11,'v2','Retail',{type:'MU',venda_direta:true,id_cliente:'Comércio Teste',pvp:5000,valor_entrada:5200,col_298:d(3)})];
recs.push(R(12,'v1','Quente',{sinal:null,sinal_forma:null,retoma_ano:null,retoma_kms:null,retoma_cor:null,retoma_data_matricula:null,retoma_valor:null,retoma_valor_comercio:null,data_nascimento:null,decl_circ:null,type:'MU',model:'R 1250 GS',version:'Adventure',mat:'AA-11-BB',pvp:12500,retoma:'Sim',retoma_modelo:'Honda Africa Twin',retoma_mat:'22-CC-33',fin:'PP',nif:'123456789',morada:'Rua das Flores 10, Esgueira',local:'3800-100',cc:'12345678 9ZZ1'}));
const eot=[{contrato:'E1',cliente:'Cliente EOT Um',modelo:'F 900 GS',matricula:'AA-11-BB',data_fim:d(-60),fase:'Contactado',responsavel_id:'v1',no_mapa:true,residual:4500,prestacao:120,total:4800,fin_visto_em:null},
  {contrato:'E2',cliente:'Cliente EOT Dois',modelo:'R 1250 RT',data_fim:d(-150),fase:'Por contactar',responsavel_id:null,no_mapa:true,residual:7000,fin_visto_em:null},
  {contrato:'E3',cliente:'Cliente EOT Três',modelo:'R 1300 GS',data_fim:d(-200),fase:'Por contactar',responsavel_id:'v1',no_mapa:true,residual:9000,fin_visto_em:new Date(Date.now()-3600e3).toISOString(),fin_visto_por:'f1',fin_visto_nome:'Filipa Financeira'},
  {contrato:'E4',cliente:'Cliente EOT Quatro',modelo:'R 18',data_fim:d(-90),fase:'Por contactar',responsavel_id:'v1',no_mapa:true,residual:6000,origem:'manual',criado_por:'c1',criado_em:new Date(Date.now()-864e5).toISOString(),fin_visto_em:null}];
const hist=[{id:1,contrato:'E1',tipo:'comentario',autor_id:'v1',autor_nome:'Vera Vendas',autor_role:'vendedor',criado_em:new Date(Date.now()-3600e3).toISOString(),texto:'Cliente quer saber o valor para refinanciar'}];
const enc=[1,2,3,4].map(i=>({origem:'aveiro',production_number:String(9100000+i),chassis:'6N1000'+i,model_code:'0M21',model_desc:'R 1300 GS',color_code:'N52',options:'20B 389 7A8 413 5AG',order_status:i<3?'198':'150',ts_order_status:d(i*40),processing_type:['ST','US','DE','CS'][i-1],conf_f3_from:d(-10),conf_f3_to:d(-17),customer_last:i===4?'Apelido':'',importado_em:new Date().toISOString()}));
const usadas=[{id:51,modelo:'R 1250 GS',matricula:'AA-00-AA',ano:2021,kms:30000,data_rececao:d(120),valor_anunciado:15900,valor_campanha:15500,categoria:'usada',estado:'Disponível'},
  {id:52,modelo:'R 1300 GS',matricula:'BB-11-BB',categoria:'demo',estado:'Disponível',data_rececao:d(30)},
  {id:53,modelo:'F 900 R',matricula:'CC-22-CC',ano:2020,kms:21000,data_rececao:d(250),valor_entrada:8000,valor_anunciado:9500,valor_min:9000,dep_manual:400,categoria:'usada',estado:'Disponível'},
  {id:54,modelo:'F 900 GS',matricula:'DD-33-DD',ano:2024,kms:9000,data_rececao:d(20),valor_entrada:13800,valor_anunciado:15000,valor_min:14500,categoria:'usada',estado:'Disponível'}];
const evts=[{id:1,nome:'Passeio Teste',data:d(-10),local:'Aveiro',ativo:true,motas:[],lotacao:null,created_at:new Date().toISOString()}];
const inscs=[{id:1,evento_id:1,cliente:'Cliente Evento',telefone:'912 000 001',vendedor_id:'v1',estado:'Confirmado',funil:'Quente',obs:'Leva malas',acompanhantes:0,mota:null,data_nascimento:'1990-05-04',nif:'123456789',camisola:'M',
  pendura:true,pendura_nome:'Pendura Teste',pendura_data_nascimento:'1991-01-02',pendura_nif:'987654321',pendura_telefone:'913 000 002',pendura_camisola:'S',mota_origem:'Própria',mota_modelo:'R 1250 GS',
  docs:[{tipo:'cc',quem:'cliente',caminho:'1/1/cc.pdf',nome:'cc.pdf'}],docs_consentimento:true,created_at:new Date().toISOString()},
  {id:2,evento_id:1,cliente:'Cliente Externo',telefone:null,vendedor_id:'e1',estado:'Lista de espera',funil:null,obs:null,acompanhantes:0,mota:null,pendura:false,docs:[],docs_consentimento:false,created_at:new Date().toISOString()}];
const comp=[{id:1,reuniao:d(14),vendedor_id:'v1',ponto:'eots',texto:'Ligar aos clientes EOT',prazo:d(3),feito:false,feito_em:null,adiamentos:1,adiado_em:d(7),criado_em:new Date(Date.now()-14*864e5).toISOString()},
  {id:2,reuniao:d(14),vendedor_id:null,ponto:'equip',texto:'Desafio do stock morto',prazo:d(2),feito:true,feito_em:new Date(Date.now()-864e5).toISOString(),criado_em:new Date(Date.now()-14*864e5).toISOString()}];
const seq=[1,2,3].map(i=>({id:i,lote:'L1',ponto_venda:'Caetano Aveiro',ref:'7622852610'+i,descricao:'Botas Teste '+i,categoria:'botas',qualidade:['Vivo','Moribundo','Morto'][i-1],antig_saida:['Últ. Saída até 3 meses','Últ. Saída de 1 a 2 anos','Sem Movimento de Saída'][i-1],ult_saida:i<3?d(i*200):null,qtd:i,custo_unit:80,desc_max:i/10,importado_em:new Date().toISOString()}));
// fichas de margem: uma à espera do chefe (negócio 1) e uma não aprovada à espera do vendedor (negócio 2)
const fdados={natureza:'MN',iva:23,modo:'civa',fv:2,modelo:'R 1300 GS',pvb:'24500',preco_venda:'21000',mg_fixa_pct:'6',mg_var_pct:'3.5'};
const fichas=[{id:31,negocio_id:1,estado:'ativa',criado_em:d(3)+'T10:00:00Z',updated_at:d(1)+'T10:00:00Z',dados:fdados,aprovada_em:null,aprovada_por:null,recusada_em:null,recusada_por:null,recusa_motivo:null},
  {id:32,negocio_id:2,estado:'ativa',criado_em:d(4)+'T10:00:00Z',updated_at:d(2)+'T10:00:00Z',dados:Object.assign({},fdados,{preco_venda:'21300'}),aprovada_em:null,aprovada_por:null,recusada_em:d(1)+'T16:20:00Z',recusada_por:'c1',recusa_motivo:'Rever o valor da retoma'}];
// documentos carregados no negócio 1: um perto do prazo (pasta por descarregar), um com a pasta já descarregada e o contrato (sem prazo)
const em=n=>new Date(Date.now()+n*864e5).toISOString();
const docsCarr=[{id:1,tipo:'cartao_cidadao',caminho:'1/a.pdf',nome:'cartao-cidadao.pdf',tamanho:118000,paginas:1,criado_em:em(-340),criado_por:'v1',exportado_em:null,expira_em:em(10)},
  {id:2,tipo:'carta_conducao',caminho:'1/b.pdf',nome:'carta-conducao.pdf',tamanho:91000,paginas:2,criado_em:em(-20),criado_por:'v1',exportado_em:em(-5),expira_em:em(176)},
  {id:3,tipo:'contrato',caminho:'1/c.pdf',nome:'contrato.pdf',tamanho:902000,paginas:3,criado_em:em(-3),criado_por:'v1',exportado_em:null,expira_em:null}];
// Onda 4 (23/12/2026): Evento (chefe, vendedor e pessoa de fora), PAC, Leads, Exportar e as vendas do Assessor, agora com dados (um 2.º evento com motas e inscrições em todos os estados,
// o ranking, linhas de equipamento e leads com campanha) e com os formulários abertos.
evts.push({id:2,nome:'Experience Day',data:d(-30),local:'Porto',ativo:true,motas:['R 1300 GS · CH33PA','F 900 XR · AA11BB','R 1250 RT · CC22DD'],lotacao:null,created_at:new Date().toISOString()});
['Ana Santos','Bruno Reis','Carla Dias','Diogo Lopes','Elisa Matos','Fábio Cruz'].forEach((n,i)=>inscs.push({id:10+i,evento_id:2,cliente:n,telefone:i%2?'91 100 00'+i:null,vendedor_id:['v1','c1','e1'][i%3],estado:['Confirmado','Lista de espera','Não veio','Cancelado','Confirmado','Confirmado'][i],
  funil:['Quente','Morno','Frio',null][i%4],obs:i===0?'Leva malas':null,acompanhantes:i%3===0?1:0,mota:i<3?evts[1].motas[i]:null,pendura:i===1,pendura_nome:i===1?'Pendura Teste':null,docs:[],docs_consentimento:false,created_at:new Date().toISOString()}));
const rankEv=[{vendedor_id:'v1',nome:'Vera Vendas',total:2,acompanhantes:2},{vendedor_id:'c1',nome:'Chefe Teste',total:2,acompanhantes:0},{vendedor_id:'e1',nome:'Clube Externo',total:2,acompanhantes:0}];
const equipA=[{id:1,data:d(12),wip:'W1001',fatura:'F-4001',artigo:'7622001',descricao:'Capacete System 7 Carbon',qtd:1,custo:400,venda:699,campanha:'',vendedor_id:'a1',estado_stock:null},
  {id:2,data:d(8),wip:'W1002',fatura:'F-4002',artigo:'7622002',descricao:'Casaco Rallye',qtd:2,custo:180,venda:329,campanha:'artmes',vendedor_id:'a1',estado_stock:null},
  {id:3,data:d(5),wip:'',fatura:'F-4003',artigo:'7622003',descricao:'Luvas Pro',qtd:1,custo:90,venda:89,campanha:'dress',vendedor_id:'a1',estado_stock:null},
  {id:4,data:d(2),wip:'W1005',fatura:'F-4004',artigo:'7622004',descricao:'Botas Tourer',qtd:1,custo:210,venda:349,campanha:'aparte',vendedor_id:'a1',estado_stock:null}].map(l=>Object.assign(l,{data:l.data.slice(0,7)===ym.replace('/','-')?l.data:d(1)}));
const lead4=(id,v,status,extra)=>R(id,v,status,Object.assign({campanha:'P6 08/26'},extra||{}));
const LEADS4=JSON.stringify([lead4(40,'v1','Quente',{alert_date:d(3),obs:'Passou na oficina'}),lead4(41,'v2','Morno',{alert_date:d(-4)}),lead4(42,null,'',{status:''}),lead4(43,'v1','Retail',{col_298:d(3)}),lead4(44,'v2','Perdido',{motivo_perda:'Preço'}),lead4(45,'v1','Carteira'),lead4(46,'v2','Frio',{campanha:'P5 05/26'})]);
async function contexto(b,uid,vp,tema){
  const ctx=await b.newContext({viewport:vp,bypassCSP:true,colorScheme:tema==='escuro'?'dark':'light'});
  await ctx.addInitScript(([t,tm,uid])=>{try{if(uid)localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);}catch(e){}},[jwt(uid||'x'),tema,uid]);
  await ctx.route('**/*',async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
    const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
    if(u.includes('/auth/v1/token'))return json({access_token:jwt(uid),refresh_token:'x'});
    const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];const id=(u.match(/[?&]id=eq\.([^&]+)/)||[])[1];
    if(t==='inscricoes_ranking')return json(rankEv);
    if(m!=='GET')return json([]);
    if(t==='profiles')return json(id?[P[id]].filter(Boolean):Object.values(P));
    if(t==='baviera_control'||t==='negocios_secretaria')return json(uid==='v1'?recs.filter(x=>x.vendedor_id==='v1'):recs);
    if(t==='eot_contratos')return json(uid==='v1'?eot.filter(x=>x.responsavel_id==='v1'):eot);
    if(t==='eot_historico')return json(hist);
    if(t==='negocio_historico')return json(u.includes('negocio_id=eq.')?[{id:1,negocio_id:5,tipo:'comentario',texto:'Proposta da concorrência',imagens:['5/a.webp'],autor_id:'v1',autor_nome:'Vera Vendas',autor_role:'vendedor',criado_em:new Date(Date.now()-3600e3).toISOString()}]:[]);
    if(t==='encomendas_bmw')return json(u.includes('offset=0')?enc:[]);
    if(t==='stock_equip')return json(u.includes('offset=0')?seq:[]);
    if(t==='stock_usadas')return json(usadas);
    if(t==='stock_usadas_publico')return json(usadas.filter(x=>(x.categoria||'usada')==='usada'&&x.estado!=='Vendida').map(x=>{const y=Object.assign({},x);delete y.valor_entrada;delete y.dep_manual;return y;}));
    if(t==='stock_norma_publico')return json([{id:71,ordem:1,modelo:'R 1300 GS Demo',matricula:'EE-44-EE',kms:3000,estado:'Disponível',data_matricula:'2026-03-01',tem_seguro:true},{id:72,ordem:2,modelo:'F 900 XR Demo',matricula:'FF-55-FF',kms:1500,estado:'A negociar',data_matricula:'2026-05-10'}]);
    if(t==='stock_norma')return json(uid==='c1'?normaT:[]);
    if(t==='eventos')return json(evts);
    if(t==='inscricoes')return json(uid==='v1'?inscs.filter(x=>x.vendedor_id==='v1'):inscs);
    if(t==='inscricoes_publico')return json(inscs);
    if(t==='equipamento')return json(uid==='a1'?equipA:[]);
    if(t==='evento_acessos')return json([{evento_id:1,user_id:'e1',criado_em:new Date().toISOString()},{evento_id:2,user_id:'e1',criado_em:new Date().toISOString()}]);
    if(t==='margens')return json(uid==='c1'?[{negocio_id:10,margem:-250}]:[]);
    if(t==='reuniao_compromissos')return json(uid==='c1'?comp:[]);
    if(t==='retomas_valores')return json(uid==='c1'?[{id:1,criado_em:new Date(Date.now()-40*864e5).toISOString(),vendedor_id:'v1',matricula:'11-AA-22',modelo:'R 1250 GS',ano:2020,kms:40000,extras:'Malas',valor_retoma:9000,preparacao:300,valor_venda:12500,venda_minima:11800,estado:'proposta',notas:null},
      {id:2,criado_em:new Date(Date.now()-20*864e5).toISOString(),cliente:'Outro Cliente',modelo:'R 1250 GS',ano:2020,kms:52000,valor_retoma:8500,preparacao:null,valor_venda:12000,venda_minima:null,estado:'recusada',notas:'Achou pouco'}]:[]);
    if(t==='acordos_venda')return json(u.includes('negocio_id=eq.12')?[{dados:{data_acordo:d(0),viatura_cor:'Cinzento Racing',viatura_kms:'41000',retoma_kms:'35000',retoma_valor:'6500',sinal_numerario:'500',sinal_transferencia:'1000',observacoes:'Inclui malas laterais.',bmw_fs:true},updated_at:new Date().toISOString()}]:[]);
    if(t==='documentos_carregados')return json((u.match(/negocio_id=eq\.(\d+)/)||[])[1]==='1'?docsCarr:[]);
    if(t==='fichas_margem'){const ng=(u.match(/negocio_id=eq\.(\d+)/)||[])[1];const mine=uid==='c1'?fichas:fichas.filter(f=>recs.some(r=>r.id===f.negocio_id&&r.vendedor_id===uid));return json(mine.filter(f=>!ng||f.negocio_id===+ng));}
    return json([]);});
  return ctx;}
// festejos e notas ficam FORA do #app (sobrevivem aos render): cada estado limpa o anterior
const LIMPA='document.querySelectorAll("#cel,#bm-nota,#cf-bd").forEach(e=>e.remove());';
// Stock BMW Novas e Stock Equipamento: cada estado começa por repor o que os anteriores abriram (painel de filtros, pesquisa, ficheiro por confirmar, venda aberta…)
const ENCR='S.encPainel=false;S.encF={q:"",ex:{}};S.encPrev=null;S.encErr="";S.encErrImp="";S.encMsg="";S.encEscolher=null;S.seqF={};S.seqPrev=null;S.seqVender=null;S.seqFora=false;S.seqMsg="";S.seqErrImp="";S.eoNotas={};';
// o dia 14 (LEMB_DIA) não pode decidir se o bloco «Lembretes» se vê: durante a renderização o relógio fica no dia 20 do mês (o resto do tempo, o real)
// Demos, Comissões, Os meus prémios e As minhas comissões (22/12/2026, Onda 3b parte 2). O arranque não carrega as margens, o equipamento, os assessores nem os prémios
// (só o que o menu pede), por isso cada estado põe-nos antes de desenhar. As datas seguem o dia de hoje: os negócios do mês aparecem em qualquer dia do ano.
const mkNorma=(i,o)=>Object.assign({id:i,ordem:i,modelo:['R 1300 GS','R 1250 GS','F 900 GS','F 900 XR','S 1000 XR','R 18','R 12 nineT','C 400 GT','K 1600 GT','R 1300 RT','F 800 GS','CE 04','R 1250 RT','G 310 GS'][i-1],estado:'Em falta',matricula:'',chassi:'',encomenda:'',data_matricula:null,kms:null,pvp:null,preco:null,vendida:false,maxterauto:false,tem_seguro:false,obs:'',updated_at:new Date().toISOString()},o);
const normaT=[mkNorma(1,{estado:'Matriculada',matricula:'AA-10-BB',chassi:'WB10A0000N000001',data_matricula:d(150),kms:3200,pvp:24500,preco:21900,maxterauto:true,tem_seguro:true,obs:'Em parque, cor Racing Blue'}),
  mkNorma(2,{estado:'Matriculada',matricula:'BB-20-CC',data_matricula:d(230),kms:1800,pvp:21000,preco:18900,maxterauto:true}),
  mkNorma(3,{estado:'Matriculada',matricula:'CC-30-DD',data_matricula:d(100),kms:5200,pvp:17500,preco:15900,maxterauto:false,tem_seguro:true,obs:'Atribuída ao Victor'}),
  mkNorma(4,{estado:'Matriculada',matricula:'DD-40-EE',data_matricula:d(60),kms:7100,pvp:13500,preco:11900,vendida:true,maxterauto:true,encomenda:'Proposta Nº 4405'}),
  mkNorma(5,{estado:'Encomendada',encomenda:'Proposta Nº 4410 / VIN WB10…'}),mkNorma(6,{estado:'Encomendada',encomenda:'Proposta Nº 4411'}),mkNorma(7,{}),
  mkNorma(8,{estado:'Matriculada',matricula:'EE-80-FF',data_matricula:d(20),kms:900,pvp:9900,preco:8800,maxterauto:true}),mkNorma(9,{}),
  mkNorma(10,{estado:'Matriculada',matricula:'FF-10-GG',data_matricula:d(130),kms:2900,pvp:23900,preco:20900}),mkNorma(11,{}),mkNorma(12,{}),mkNorma(13,{}),mkNorma(14,{})];
const mgT={'5':{negocio_id:5,margem:900,comissao_fixa:150},'10':{negocio_id:10,margem:-250}};   // o negócio 8 fica sem margem: «por lançar»
const equipT=[{id:1,data:d(3),wip:'W1001',fatura:'F-4001',artigo:'7622001',descricao:'Capacete System 7 Carbon',qtd:1,custo:400,venda:699,campanha:'',vendedor_id:'v1',estado_stock:null},
  {id:2,data:d(5),wip:'W1002',fatura:'F-4002',artigo:'7622002',descricao:'Casaco Rallye Pro',qtd:1,custo:300,venda:520,campanha:'dress',vendedor_id:'v1',estado_stock:'morto'},
  {id:3,data:d(1),wip:'W1003',fatura:'F-4003',artigo:'7622003',descricao:'Luvas Urban GTX',qtd:2,custo:60,venda:95,campanha:'artmes',vendedor_id:'v2',estado_stock:'moribundo'},
  {id:4,data:d(1),wip:'W1004',fatura:'F-4004',artigo:'7622004',descricao:'T-shirt Motorrad Logo',qtd:3,custo:20,venda:45,campanha:'',vendedor_id:'a1',estado_stock:null}];
const esquemaT={ref:400,base:1000,subFerias:true,subNatal:false,valido:'Condições fictícias de teste.',qtd:{lim:[0.9,1,1.1],vn:[0.05,0.08,0.11],vo:[0.03,0.05,0.07]},marg:{passo:0.01,vn:[0.04,0.06,0.08],vo:[0.02,0.03,0.04]},fin:{lim:[0.9,1,1.1],vn:[0.04,0.06,0.08],vo:[0.02,0.03,0.04]},
  bm:{lim:[0.9,1,1.1],obj:[0.1,0.2,0.3],demo:[0,0.1],enc:[0,0.05,0.15]},media:{lim:[5,6,7],val:[0.04,0.08,0.12]},pen:{ccgo:{abaixo:1,apartir:2,neg:-0.1,pos:0.1},stock:{neg:-0.05,pos:0.05},consent:{abaixo:0.2,acima:0.5,neg:-0.1,pos:0.1},voc:{neg:-0.1,pos:0.1},leads:{abaixo:0.1,apartir:0.12,neg:-0.1,pos:0.1},ret:{lim:0.28,neg:-0.1,pos:0.1}},ficheiro:'esq.xlsx',importado_em:'2026-12-01T09:00:00Z'};
const premiosT={esquema:esquemaT,'2026/10':{fvn_o:10,fvn_r:11,fvo_o:3,fvo_r:3,mvn_o:5,mvn_r:5.8,mvn_to:5,mvn_tr:5.4,mvo_o:4,mvo_r:4,rvn_o:1500,rvn_r:1700,bm_norma:'Sim',bm_obj:105,bm_demo:'Sim',bm_enc:'Sim',media:6.2,ccgo:1.5,stk365:0,stk180:1,consent:55,voc:10.5,voc_nac:10,leads:13,ret:30},
  '2026/11':{fvn_o:10,fvn_r:9,fvo_o:3,fvo_r:4,mvn_o:5,mvn_r:4.2,bm_norma:'Sim',bm_obj:88,bm_demo:'Não',bm_enc:'Sim',media:5.1,ccgo:0.6,consent:18,leads:9},
  '2026/12':{fvn_o:12,fvn_r:8,fvo_o:3,fvo_r:2,mvn_o:5,mvn_r:5,bm_norma:'Sim',media:5.5,ccgo:2.2,consent:51,fe_ccgo:1.6,fe_consent:30}};
const FECHO='{mes:"'+ym+'",fechado_em:"2026-12-22T10:00:00Z",fechado_por:"c1"}';
const RD='S.normaAberta=null;S.pedAutOpen=false;S.pedAutSel={};S.eoNotas={};S.pdfMenu=false;';
const RC='S.margens='+JSON.stringify(mgT)+';S.margensErr="";S.equip='+JSON.stringify(equipT)+';S.equipErr="";S.assessores=['+JSON.stringify(P.a1)+'];S.comFecho={};S.comFechoErr="";S.perTipo="mes";S.dashMes="'+ym+'";S.eqColarAberto=null;S.pdfMenu=false;S.eoNotas={};S.normaAberta=null;S.pedAutOpen=false;';
const RP='S.premiosMes='+JSON.stringify(premiosT)+';S.premiosMesErr="";S.perTipo="mes";S.dashMes="2026/12";S.eoNotas={};S.pdfMenu=false;';
const COMD_C1=[
  ['Demos: os 14 demonstradores','()=>{'+RD+'S.screen="dashboard";S.gppSec="demos";render();}'],
  ['Demos: uma demo aberta','()=>{'+RD+'S.screen="dashboard";S.gppSec="demos";S.normaAberta=1;render();}'],
  ['Demos: pedido de autorização com uma demo escolhida','()=>{'+RD+'S.screen="dashboard";S.gppSec="demos";S.pedAutOpen=true;S.pedAutSel={"4":"vendida"};render();}'],
  ['Comissões: com margens, equipamento e assessor','()=>{'+RC+'S.screen="dashboard";S.gppSec="comissoes";render();}'],
  // o menu do PDF abre por cima da barra do mês e o axe lê os meses tapados como botões pequenos: a barra fica escondida só para esta medição (os meses medem-se nos outros estados)
  ['Comissões: caixa de colar do Excel e menu do PDF abertos','()=>{'+RC+'S.eqColarAberto="v1";S.pdfMenu=true;S.screen="dashboard";S.gppSec="comissoes";render();const b=document.querySelector("#app .content .eo-page > .eo-bar");if(b)b.style.visibility="hidden";}'],
  ['Comissões: mês lançado','()=>{'+RC+'S.comFecho={"'+ym+'":'+FECHO+'};S.screen="dashboard";S.gppSec="comissoes";render();}'],
  ['Comissões: trimestre','()=>{'+RC+'S.perTipo="trimestre";S.screen="dashboard";S.gppSec="comissoes";render();}'],
  ['Os meus prémios: dezembro com o esquema da marca','()=>{'+RP+'S.screen="dashboard";S.gppSec="premios";render();}'],
  ['Os meus prémios: novembro','()=>{'+RP+'S.dashMes="2026/11";S.screen="dashboard";S.gppSec="premios";render();}'],
  ['Os meus prémios: regras do esquema abertas','()=>{'+RP+'S.screen="dashboard";S.gppSec="premios";render();const r=document.querySelector("details.pe-regras");if(r)r.open=true;}'],
  ['Os meus prémios: sem esquema','()=>{'+RP+'S.premiosMes={};S.screen="dashboard";S.gppSec="premios";render();}']];
const COMD_V=[
  ['Comissões: com margens e equipamento','()=>{S.eoNotas={};S.margens='+JSON.stringify(mgT)+';S.margensErr="";S.equip='+JSON.stringify(equipT.filter(l=>l.vendedor_id==='v1'))+';S.equipErr="";S.comFecho={};S.vMesCom=null;setState({screen:"vcom"});}'],
  ['Comissões: mês lançado pelo chefe','()=>{S.eoNotas={};S.comFecho={"'+ym+'":'+FECHO+'};S.vMesCom=null;setState({screen:"vcom"});}'],
  ['Comissões: a nota «Como se lê» aberta','()=>{S.comFecho={};S.eoNotas={"vc-nota":true};S.vMesCom=null;setState({screen:"vcom"});}']];
// Onda 4: cada estado repõe o que os outros abriram (formulários, pesquisa, filtro, caixa de colar, notas, mensagens do Exportar)
const R4='S.eventoAdding=false;S.eventoErr="";S.inscAdding=false;S.inscFicha=null;S.inscBusca="";S.inscVendFiltro="";S.leadAdding=false;S.leadErr="";S.leadOk="";S.campSel=null;S.eqColarAberto=null;S.asTab="vendas";S.exportMsg="";S.prog=null;S.eoNotas={};S.asMes=null;';
const O4_EV_C=n=>'S.eventoSel='+n+';S.screen="dashboard";S.gppSec="evento";render();await loadRanking('+n+');await loadEvtAcessos();render();';
const ON4_C1=[
  ['Evento: com motas, ranking, estados e filtros','async()=>{'+R4+O4_EV_C(2)+'}'],
  ['Evento: novo evento aberto, com erro','async()=>{'+R4+'S.eventoAdding=true;S.eventoErr="Indica o nome do evento.";'+O4_EV_C(1)+'}'],
  ['Evento: pesquisa e filtro por vendedor','async()=>{'+R4+'S.inscBusca="a";S.inscVendFiltro="v1";'+O4_EV_C(2)+'}'],
  ['Evento: ficha de uma inscrição aberta, com o ranking','async()=>{'+R4+O4_EV_C(2)+'inscFichaAbrir(10);}'],
  ['Leads: campanha com leads','()=>{'+R4+'S.records=S.records.filter(r=>!r.campanha).concat('+LEADS4+');S.screen="dashboard";S.gppSec="leads";render();}'],
  ['Leads: formulário aberto, com erro','()=>{'+R4+'S.records=S.records.filter(r=>!r.campanha).concat('+LEADS4+');S.leadAdding=true;S.leadErr="Indica o nome do cliente.";S.leadForm={campanha:"P6 08/26",vendedor_id:"v1"};S.screen="dashboard";S.gppSec="leads";render();}'],
  ['Leads: outra campanha e nota aberta','()=>{'+R4+'S.records=S.records.filter(r=>!r.campanha).concat('+LEADS4+');S.campSel="P5 05/26";S.eoNotas={"ld-nota":true};S.screen="dashboard";S.gppSec="leads";render();}'],
  ['PAC do trimestre: gravado e já acabado','()=>{'+R4+'fmSairDoNegocio();S._pacCarr=true;S.pac=Object.assign(pacPadrao(new Date(2026,8,22)),{modelos:[{m:"R 1300 GS",v:1260,nota:""},{m:"F 900 GS",v:1080,nota:"por confirmar (visto em 2 fichas)"}]});S.pacEd=null;S.screen="dashboard";S.gppSec="pac";render();}'],
  ['Exportar: mensagem de erro','()=>{'+R4+'S.exportMsg="Falhou a folha Inscrições. Tenta outra vez.";S.screen="dashboard";S.gppSec="exportar";render();}']];
const O4_EV_V=n=>'S.eventoSel='+n+';await Promise.all([loadInscricoesAll(),loadRanking('+n+')]);setState({screen:"evento"});';
const ON4_V=[
  ['Evento (vendedor): dois eventos ativos, ranking e inscrições da equipa','async()=>{'+R4+O4_EV_V(2)+'}'],
  ['Evento (vendedor): inscrição rápida aberta, com erro','async()=>{'+R4+'S.inscAdding=true;S.eventoErr="Falta o nome do cliente.";'+O4_EV_V(1)+'}'],
  ['Evento (vendedor): ficha de uma inscrição aberta','async()=>{'+R4+O4_EV_V(2)+'inscFichaAbrir(10);}']];
const ON4_A=[
  ['Assessor: vendas do mês','()=>{'+R4+'S.equip='+JSON.stringify(equipA)+';S.equipErr="";setState({screen:"assessor"});}'],
  ['Assessor: caixa de colar aberta e nota «Como funciona»','()=>{'+R4+'S.equip='+JSON.stringify(equipA)+';S.equipErr="";S.eqColarAberto="a1";S.eoNotas={"as-nota":true};setState({screen:"assessor"});}']];
const ON4_E=[
  ['Eventos (externo): vários eventos e inscrições, com pesquisa','()=>{'+R4+'S.eventoSel=2;S.inscBusca="a";setState({screen:"eventosext"});}'],
  ['Eventos (externo): lista inteira, sem pesquisa','()=>{'+R4+'S.eventoSel=2;setState({screen:"eventosext"});}']];
const DIA20='const D=Date;window.Date=class extends D{constructor(...a){if(a.length){super(...a);}else{super();this.setDate(Math.max(this.getDate(),20));}}};try{render();}finally{window.Date=D;}';
// o ecrã da Escala (screen "escala"; o gppSec "escala" não o desenha): com todos os estados marcados e, no chefe, o mês submetido
const ESCALA_ECRA='()=>{const E=["Stand","Apoio","Livre","Folga","Férias","Ausente","Formação"];S.escalaMes=null;S.escalaLinha=null;S.escala={};const L=escalaLinhaAtiva();escalaDias().forEach((d,i)=>{if(d.dom)return;S.team.filter(p=>p.linha===L).forEach((v,j)=>{S.escala[d.iso+"|"+v.id]={estado:E[(i+j*3)%E.length]};});});S.folgaSaldo={};S.team.forEach((v,i)=>S.folgaSaldo[v.id]={ganhas:3+i,gozadas:4});S.escalaMeses={[L+"|"+escalaMesRef()]:{linha:L,mes:escalaMesRef(),estado:"submetido",submetido_por:"v1",submetido_em:new Date().toISOString()}};setState({screen:"escala"});}';
const ECRAS={
  c1:[['Home','()=>{S.screen="dashboard";S.gppSec="home";render();}'],['A tratar: vendedores a ver','()=>{S.screen="dashboard";S.gppSec="pendentes";S.eqDados=null;render();}'],['A tratar','()=>{S.screen="dashboard";S.gppSec="pendentes";render();}'],['Notificações EOT','()=>{S.screen="dashboard";S.gppSec="notificacoes";render();}'],
      ['Funil','()=>{S.screen="dashboard";S.gppSec="funil";render();}'],['Carteira','()=>{S.screen="dashboard";S.gppSec="carteira";render();}'],['Retail','()=>{S.screen="dashboard";S.gppSec="retail";render();}'],
      ['EOTs','()=>{S.screen="dashboard";S.gppSec="eots";render();}'],['Stock BMW Novas','()=>{S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="aveiro";render();}'],['Stock Equipamento','()=>{S.screen="dashboard";S.gppSec="stockeq";render();}'],
      ['Stock BMW Novas: filtros abertos','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="aveiro";S.encPainel=true;render();}'],['Stock BMW Novas: Rede (concessionários)','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="rede";render();}'],['Stock BMW Novas: Tudo (as três origens)','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="tudo";render();}'],['Stock BMW Novas: ficheiro por confirmar, erro e mensagem','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="aveiro";S.encPrev={ficheiros:[{nome:"Stock_Aveiro.csv",origem:"aveiro",porque:"o nome do ficheiro diz Aveiro",linhas:[{model_code:"0M21",processing_type:"ST"},{model_code:"0M21",processing_type:"US"},{model_code:"0M22",processing_type:"DE"}],aviso:"",corrigidos:[],suspeitos:[],duplicados:0,temAnterior:true,entram:1,saem:2,mudamEstado:0}]};S.encErrImp="Não consegui ler o ficheiro: faltam colunas.";S.encMsg="Substituí o Stock Aveiro: 4 motas.";render();}'],['Stock BMW Novas: pesquisa sem resultados','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="aveiro";S.encF={q:"zzzz",ex:{}};render();}'],['Stock Equipamento: Stock Lifestyle','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="stockeq";S.seqF={tab:"lifestyle"};render();}'],['Stock Equipamento: venda aberta','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="stockeq";S.seqVender=4;render();}'],['Stock Equipamento: venda fora do stock','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="stockeq";S.seqFora=true;render();}'],['Stock Equipamento: mapa por confirmar, erro e mensagem','()=>{'+ENCR+'S.screen="dashboard";S.gppSec="stockeq";S.seqPrev={nome:"Stock de Peças - Detalhe.xlsx",linhas:[{ponto_venda:"Caetano Aveiro",qtd:2},{ponto_venda:"Caetano Aveiro",qtd:1},{ponto_venda:"Caetano Porto",qtd:3}],temPrecoAv:true,temVendaSite:false};S.seqErrImp="Ficheiro sem a folha certa.";S.seqMsg="Mapa gravado.";render();}'],
      ['Ficha de Margem','()=>{S.screen="dashboard";S.gppSec="ficha";render();}'],['Comissões','()=>{S.screen="dashboard";S.gppSec="comissoes";render();}'],['Escala','()=>{S.screen="dashboard";S.gppSec="escala";render();}'],['Escala: ecrã do mês, submetida (chefe)',ESCALA_ECRA],
      ['Negócio (detalhe)','()=>{setState({screen:"detail",selected:S.records.find(r=>r.id===5),openGroups:{INFO:true}});}'],['Negócio (editar)','()=>{const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",openGroups:{INFO:true,"Identificação":true,"Negócio":true}});}'],
      ['Negócio (detalhe): documentos emitidos, cada um numa só zona','()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): documentos emitidos, com o painel da folha aberto','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};S.folhaAberta=12;await acordoCarregar(12);setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): declaração PEP aberta, com uma resposta «Sou/Fui»','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);S.docsEmit={};S.pepAberta=12;await acordoCarregar(12);const st=S.acordos["12"]||(S.acordos["12"]={dados:{}});st.dados=Object.assign({},st.dados||{},{pep_familia:"Sim"});setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("pep-box"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-80;},150);}'],
      ['Janela EOT','()=>{S.screen="dashboard";S.gppSec="eots";render();eotAbrir("E1");}'],
      ['Leads','()=>{S.screen="dashboard";S.gppSec="leads";render();}'],['Perdidos','()=>{S.screen="dashboard";S.gppSec="perdidos";render();}'],['Demos','()=>{S.screen="dashboard";S.gppSec="demos";render();}'],
      ['Stock Usadas','()=>{S.screen="dashboard";S.gppSec="stock";S.stockAberto=null;S.stockAdding=false;render();}'],['Stock Usadas · importar do DMS','()=>{S.screen="dashboard";S.gppSec="stock";const H=["VIN","Matrícula","Modelo","Cor","Potência Real","Dias Em Stock","Dt. Receção","Dt. Matricula","Valor Compra","Tipo de Compra","Tipo Registo","Marca","Carroçaria"];const base=dmsParse([H,["WB10000000000001","AA-00-AA","R 1250 GS","Cinzento","136",120,"2021-01-01","2021-03-05",12000,"Compra BMW PT","Geral","BMW","Motociclo"],["WB10000000000002","BB-11-BB","R 1300 GS Adventure","Preto","145",10,"2026-11-30","2026-10-01",20000,"Retoma","REBU","BMW","Motociclo"],["WB10000000000003","CC-22-CC","iX","Branco","300",5,"2026-12-01","2025-01-01",40000,"Retoma","Geral","BMWi","SUV"],["WB10000000000004","BB-11-BB","R 1300 GS","Preto","145",10,"2026-11-30","2026-10-01",20000,"Retoma","REBU","BMW","Motociclo"]]);S.dmsPrev=Object.assign({nome:"VU - Stock VU.xls",faltam:base.faltam},dmsComparar(base,S.stock));render();}'],['Exportar','()=>{S.screen="dashboard";S.gppSec="exportar";render();}'],['Saúde da equipa','()=>{S.screen="dashboard";S.gppSec="saude";render();}'],
      ['Trimestre','()=>{S.screen="dashboard";S.gppSec="trimestre";render();}'],['Evento','()=>{S.screen="dashboard";S.gppSec="evento";render();}'],['Escolher negócio (stock)','()=>{S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="aveiro";render();setState({encEscolher:"9100003"});}'],
      ['Vendas a comerciante (margem)','()=>{S.screen="dashboard";S.gppSec="comercio";render();}'],['Usadas · Margem','()=>{S.screen="dashboard";S.gppSec="margem";S.perTipo="mes";render();}'],
      ['Reunião (preparação)','()=>{S.screen="dashboard";S.gppSec="reuniao";S.reu={dia:reuISO(reuData()),modo:"prep",passo:0,t0:null,tp:null};render();}'],
      ['Reunião (a conduzir)','()=>{S.screen="dashboard";S.gppSec="reuniao";S.reu={dia:reuISO(reuData()),modo:"conduzir",passo:4,t0:Date.now()-150000,tp:Date.now()-30000};render();}'],
      ['Usadas · Desempenho','()=>{S.screen="dashboard";S.gppSec="desempenho";render();}'],['Usadas · Melhorias','()=>{S.screen="dashboard";S.gppSec="melhorias";render();}'],
      ['Usadas · Retomas (já deste valores)','()=>{S.screen="dashboard";S.gppSec="retomas";S.retomas=null;S.retForm={v:{matricula:"11 aa 22",modelo:"R 1250 GS",ano:"2020"},erros:{valor_retoma:"Falta o valor que ofereceste"}};render();}'],
      ['Usadas · Stock: formulário de adicionar aberto','()=>{S.screen="dashboard";S.gppSec="stock";S.stockVendOpen=false;S.stockAdding=true;S.stockFormMax=false;render();}'],
      ['Usadas · Stock: vendidas abertas','()=>{S.screen="dashboard";S.gppSec="stock";S.stockAdding=false;S.stockVendOpen=true;render();}'],
      ['Usadas · Stock: ficha de uma mota aberta','()=>{S.screen="dashboard";S.gppSec="stock";S.stockAdding=false;S.stockVendOpen=false;S.stockAberto=53;render();}'],
      ['Demos à venda: ficha aberta','()=>{S.screen="dashboard";S.gppSec="demos";S.stockAdding=false;S.stockAberto=52;render();}'],
      ['Demos à venda: formulário de adicionar aberto','()=>{S.screen="dashboard";S.gppSec="demos";S.stockAberto=null;S.stockAdding=true;render();}'],
      ['Usadas · Depreciação','()=>{S.screen="dashboard";S.gppSec="depreciacao";S.stockAdding=false;S.stockVendOpen=false;S.depVendOpen=false;render();}'],
      ['Usadas · Depreciação: vendidas abertas','()=>{S.screen="dashboard";S.gppSec="depreciacao";S.depVendOpen=true;render();}'],
      ['Usadas · Margem: mês sem vendas','()=>{S.screen="dashboard";S.gppSec="margem";S.perTipo="mes";S.depVendOpen=false;if(S.dashMes!=="2020/01")S._dm0=S.dashMes;S.dashMes="2020/01";render();}'],
      ['Usadas · Retomas: filtro por estado','()=>{if("_dm0" in S){S.dashMes=S._dm0;delete S._dm0;}S.screen="dashboard";S.gppSec="retomas";S.retomas=null;S.retForm=null;S.retF="recusada";render();}'],
      ['EOTs: contrato à mão (erros e repetido)','()=>{S.screen="dashboard";S.gppSec="eots";S.eotNovo={v:{contrato:"E1"},erros:{cliente:"Falta o cliente",data_fim:"Falta a data de fim"},dup:"E1"};render();}'],
      ['Janela EOT (criada à mão)','()=>{S.eotNovo=null;S.screen="dashboard";S.gppSec="eots";render();eotAbrir("E4");}'],
      ['Fichas: não aprovar (motivo) e não aprovadas','()=>{S.screen="dashboard";S.gppSec="home";S.homeTratar=true;S.faRecusar=31;S.faMotivo="";S.faRecsAberto=true;render();}'],
      ['Ficha: não aprovar (motivo)','()=>{S.faRecusar=null;fmAbrirNegocio("1","31").then(()=>{S.faRecusar=31;render();});}'],
      ['Evento: ficha de inscrição e acesso externo','()=>{S.screen="dashboard";S.gppSec="evento";S.eventoSel=1;render();inscFichaAbrir(1);}'],
      ['Ficha não aprovada (chefe)','()=>{S.faRecusar=null;fmSairDoNegocio();fmAbrirNegocio("2","32");}'],
      ['Ficha: taxa de esforço com a explicação aberta','()=>{try{localStorage.setItem("bm_fm_esf","1");}catch(e){}render();const e=document.querySelector(".fm-esf");if(e)e.scrollIntoView({block:"center"});}'],
      ['Ficha: proposta BMW lida, antes de preencher','()=>{fmSairDoNegocio();S.screen="ficha";S.fmNeg=null;S.fm={natureza:"MN",iva:23,modo:"civa",fv:2,preco_venda:"21000"};const P=[["Concessionário Motorrad","Cliente Ficticio","Portugal","Nº Contribuinte 999999990","NºProposta 9001","Data de validade 01.02.2020"],["RESUMO GERAL.","BMW M 1000 XR (0E91, 01.11.2026)","Modelo 27.549,04","Equipamento opcional -509,99","Desconto -1.624,40","Serviço & Garantia 1.590,00","Retoma -100,00","Diversos - Outras Despesas -155,60","Preço total (impostos incl.) 26.850,00","ISV (1,18 %) 245,14","SGPU 0,78","IVA (23,00 %) 5.020,73","Valor a pagar 26.850,00"],["DIVERSOS - OUTRAS DESPESAS.","Oferta BMSI -1.080,00","ECO EcoValor 1,90","TRA Transporte 922,50"]];const X=fmPropPreparar(bmwPropostaLer(P),S.fm);X.ficheiro="proposta.pdf";S.fmProp=X;render();}'],
      ['PAC do trimestre','()=>{fmSairDoNegocio();S.screen="dashboard";S.gppSec="pac";S._pacCarr=true;S.pac=null;S.pacEd=pacPadrao(new Date(2026,10,22));S.pacEd.modelos=[{m:"R 1300 GS",v:1260,nota:"por confirmar (visto em 2 fichas)"}];render();}'],
      ['Ficha: sugestão do PAC do trimestre','()=>{S.screen="ficha";S.fmNeg=null;S.pac=Object.assign(pacPadrao(new Date(2026,10,22)),{modelos:[{m:"R 1300 GS",v:1260,nota:""}]});S.fm={natureza:"MN",iva:23,modo:"civa",fv:2,modelo:"R 1300 GS",pvb:"25000"};render();const e=document.querySelector(".fm-pac");if(e)e.scrollIntoView({block:"center"});}'],
      ['Home: «A tratar» aberto','()=>{fmSairDoNegocio();S.screen="dashboard";S.gppSec="home";S.homeTratar=true;render();}'],
      ['Negócio: editar (por tópicos)','()=>{S.homeTratar=false;setState({selected:S.records[0],form:recordToForm(S.records[0]||{}),screen:"edit",error:"",openGroups:{}});}'],
      ['Negócio: editar (empresa, por preencher e com NIF inválido)','()=>{const o=S.records;const r=Object.assign({},o.find(x=>x.id===4),{profile:"Empresa",empresa_nome:"",empresa_nif:"501234567"});S.records=o.map(x=>x.id===4?r:x);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});S.records=o;}'],
      ['Negócio: editar (Carteira com retoma)','()=>{const r=S.records.find(x=>x.id===4);setState({selected:r,form:Object.assign(recordToForm(r),{retoma:"Sim",retoma_modelo:"Honda NC750X",retoma_mat:"11-AA-22",retoma_valor:"6000",sinal:"500",sinal_forma:"MB"}),screen:"edit",error:""});}'],
      ['Negócio: editar (documentos carregados, com aviso de prazo)','()=>{S.docn={};S.docnEst={};S._docnAtivo=null;const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs");if(e)e.scrollIntoView({block:"start"});},120);}'],
      ['Negócio: editar (documentos: prazos explicados)','()=>{S.docn={};S.docnEst={};S._docnAtivo=null;const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{const d=document.querySelector("#ne-t-docs .ne-docs-reg");if(d)d.open=true;},150);}'],
      ['Negócio: editar (documentos a comprimir)','()=>{S.docn={};const r=S.records.find(x=>x.id===1);S._docnAtivo="1|pep";S.docnEst={"1|pep":{fase:"comprimir",msg:"A comprimir…"}};setState({selected:r,form:recordToForm(r),screen:"edit",error:""});}'],
      ['Negócio: editar (documento com erro ao carregar)','()=>{S.docn={};const r=S.records.find(x=>x.id===1);S._docnAtivo=null;S.docnEst={"1|pep":{fase:"erro",msg:"Só aceito fotografias (JPG, PNG) e PDF."}};setState({selected:r,form:recordToForm(r),screen:"edit",error:""});}'],
      ['Negócio: editar (documentos sem o SQL)','()=>{const r=S.records.find(x=>x.id===1);S._docnAtivo=null;S.docnEst={};S.docn={"1":{L:[],t:Date.now()+3e5,erro:DOCN_SEM_SQL,semSql:true}};setState({selected:r,form:recordToForm(r),screen:"edit",error:""});}'],
      ['Negócio: editar (retoma: DUA e IUC por juntar)','()=>{S.docn={};S.docnEst={};S._docnAtivo=null;const r=S.records.find(x=>x.id===4);setState({selected:r,form:Object.assign(recordToForm(r),{retoma:"Sim"}),screen:"edit",error:""});}'],
      ['Negócio: editar (retoma e financiamento: todos os documentos do Bizagi por juntar)','()=>{S.docn={};S.docnEst={};S._docnAtivo=null;S.pepAberta=null;const r=S.records.find(x=>x.id===4);setState({selected:r,form:Object.assign(recordToForm(r),{retoma:"Sim",fin:"Fint"}),screen:"edit",error:""});}'],
      ['Negócio: editar (Retail)','()=>{const r=S.records.find(x=>x.id===5);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});}'],
      ['Negócio: editar (Perdido)','()=>{const r=S.records.find(x=>x.id===9);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});}'],
      ['Negócio: editar (usada com retoma e mota do stock)','()=>{S.stockLoaded=false;const r=S.records.find(x=>x.id===12);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});}'],
      ['Negócio: editar (aviso de erro ao gravar)','()=>{const r=S.records.find(x=>x.id===9);setState({selected:r,form:Object.assign(recordToForm(r),{motivo_perda:""}),screen:"edit",error:"Indica o motivo da perda antes de guardar. Sem motivo, não é possível perceber onde estamos a perder negócio."});}'],
      ['Negócio: editar (fim da página: observações e documentos)','()=>{const r=S.records.find(x=>x.id===12);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{const c=document.querySelector("#app .content");if(c)c.scrollTop=1e5;},60);}'],
      ['Negócio novo (registo rápido)','()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:emptyForm(),screen:"edit",error:"",openGroups:{}});}'],
      ['Aviso de erro e apagar com «Anular»','()=>{S.screen="dashboard";S.gppSec="home";render();toast("Linha de equipamento apagada","",{lb:"Anular",ms:60000,fn:()=>{}});}'],
      ['Aviso de erro (em vez da janela do browser)','()=>{avisoErro("Não gravei: sem ligação. Tenta outra vez.");}'],
      ['Pergunta de confirmação na página','()=>{confirmar("Tirar este contrato do mapa? Não dá para voltar atrás.",{ok:"Tirar",perigo:true});}'],
      ['Janela EOT (fase Renovado e temperatura Quente marcadas)','()=>{S.eotNovo=null;S.screen="dashboard";S.gppSec="eots";render();eotAbrir("E1");S.eotEd={fase:"Renovado",temperatura:"Quente"};render();}'],
      ['EOTs com a nota explicativa aberta','()=>{S.eotAberto=null;S.eoNotas={eots:true};S.screen="dashboard";S.gppSec="eots";render();}'],
      ['Notificações EOT com a equipa à espera','()=>{S.eotAberto=null;S.eoNotas={};S.screen="dashboard";S.gppSec="notificacoes";render();}'],
      ['Pergunta para segurar e apagar','()=>{document.querySelectorAll("#cf-bd").forEach(e=>e.remove());confirmar("Apagar o negócio de «Cliente Um»? Isto não se pode desfazer.",{ok:"Apagar",perigo:true,segurar:true});}'],
      ['Pergunta para segurar e apagar (botão a encher)','()=>{document.querySelectorAll("#cf-bd").forEach(e=>e.remove());confirmar("Apagar o negócio de «Cliente Um»? Isto não se pode desfazer.",{ok:"Apagar",perigo:true,segurar:true});setTimeout(()=>{const b=document.getElementById("cf-ok");if(b){b.style.setProperty("--p",".5");b.classList.add("segura");}},250);}'],
      ['Negócio: editar a guardar (botão com barra)','()=>{document.querySelectorAll("#cf-bd").forEach(e=>e.remove());const r=S.records.find(x=>x.id===2);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{S.prog={guardar:{p:0,msg:"A guardar…",indet:true}};render();},250);}'],
      ['Negócio: editar com um documento a carregar (barra a meio)','()=>{const r=S.records.find(x=>x.id===1);S.docn={};S.prog={};setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{const ch="1|cartao_cidadao";S._docnAtivo=ch;S.docnEst={[ch]:{fase:"guardar",msg:"A guardar…"}};S.prog={["docn:"+ch]:{p:.5,msg:"A guardar…"}};render();},350);}'],
      ['Negócio: editar com «Descarregar tudo» concluído','()=>{const r=S.records.find(x=>x.id===1);S.docn={};S.docnEst={};S._docnAtivo=null;S.prog={};setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{S.prog={"docnzip:1":{p:1,msg:"Pasta descarregada",ok:true}};render();},350);}'],
      ['Exportar: Excel a correr','()=>{S.prog={xlsx:{p:.4,msg:"A carregar Negócios (1/38)…"}};S.docnEst={};S.screen="dashboard";S.gppSec="exportar";render();}'],
      ['Exportar: Excel descarregado','()=>{S.prog={xlsx:{p:1,msg:"Excel descarregado",ok:true}};S.screen="dashboard";S.gppSec="exportar";render();}'],
      ['Nota sóbria: Perdido (com «Funil limpo»)','()=>{'+LIMPA+'S.prog={};S.screen="dashboard";S.gppSec="home";render();notaPerdido({cli:"Cliente Um",motivo:"Preço",dias:75});}'],
      ['Nota sóbria: Adiado','()=>{'+LIMPA+'S.prog={};S.screen="dashboard";S.gppSec="home";render();notaAdiado({cli:"Cliente Um",data:"2027-06-20",dias:null});}'],
      ['Festejo: objetivo da equipa','()=>{'+LIMPA+'S.prog={};S.screen="dashboard";S.gppSec="home";render();celebrar({tipo:"obj",mesTxt:"dezembro",org:null});}'],
      ['Festejo: Parabéns com o carimbo «Negócio completo»','()=>{'+LIMPA+'S.prog={};S.screen="dashboard";S.gppSec="home";render();celebrar({para:"Retail",cli:"Cliente Um",modelo:"R 1300 GS Trophy",org:null,completo:true});}'],
      // desenho por tópicos nas vendas e listas (21/12/2026): os estados com formulários, filtros e notas abertos também se medem
      ['Fechados','()=>{S.screen="dashboard";S.gppSec="fechados";S.perTipo="mes";render();}'],
      ['Saúde da equipa','()=>{S.screen="dashboard";S.gppSec="saude";S.perTipo="mes";render();}'],
      ['Retail de sempre, com filtros','()=>{S.screen="dashboard";S.gppSec="retail";S.retailModo="sempre";S.retailVend="v1";S.retailTipo="novas";S.retailMat="cliente";render();}'],
      ['Retail: remarketing a registar','()=>{S.retailModo="mes";S.retailVend="";S.retailTipo="";S.retailMat="";S.screen="dashboard";S.gppSec="retail";S.amAdding=true;S.amForm={};S.amErr="";render();}'],
      ['Vendas a comerciante: venda a registar','()=>{S.amAdding=false;S.screen="dashboard";S.gppSec="comercio";S.vdAdding=true;S.vdForm={};S.vdErr="";render();}'],
      ['Home: ritmo do mês com objetivo','()=>{S.vdAdding=false;S.screen="dashboard";S.gppSec="home";S.perTipo="mes";S.objEquipa=[{id:1,mes:curYM().replace("/","-")+"-01",tipo:"novas",objetivo:6}];render();}'],
      ['Funil: um vendedor escolhido','()=>{S.screen="dashboard";S.gppSec="funil";S.funVend="v1";render();}'],
      ['Trimestre: email copiado','()=>{S.funVend="";S.screen="dashboard";S.gppSec="trimestre";S.perTipo="mes";S.objEquipa=[{id:1,mes:curYM().replace("/","-")+"-01",tipo:"novas",objetivo:6}];S.triEmailPrev=true;render();}'],
      ['Carteira, Fechados e Perdidos no ano','()=>{S.triEmailPrev=false;S.screen="dashboard";S.gppSec="carteira";S.perTipo="ano";render();}'],
      ['Notas explicativas abertas (vendas e listas)','()=>{S.perTipo="mes";S.eoNotas={fechados:true,comercio:true,trimestre:true,saude:true};S.screen="dashboard";S.gppSec="saude";render();}'],
      // portas de entrada no desenho por tópicos (22/12/2026): Entregas, Novo negócio e A tratar hoje (os estados que mudam os dados ficam no fim)
      ['Entregas','()=>{S.eoNotas={};S.screen="dashboard";S.gppSec="entregas";S.perTipo="mes";render();}'],
      ['Entregas: aviso de erro','()=>{S.screen="dashboard";S.gppSec="entregas";S.entregasErr="relation does not exist";render();}'],
      ['Entregas: mês sem negócios, nota aberta','()=>{S.entregasErr="";S.eoNotas={entregas:true};S.dashMes="2030/01";S.screen="dashboard";S.gppSec="entregas";render();}'],
      ['Negócio novo: Carteira com mota demo, lead e retoma','()=>{S.dashMes=null;S.eoNotas={};S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:Object.assign(emptyForm(),{status:"Carteira",type:"MD",origin:"Lead",retoma:"Sim"}),screen:"edit",error:"",openGroups:{}});}'],
      ['Negócio novo: Adiado','()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:Object.assign(emptyForm(),{status:"Adiado"}),screen:"edit",error:"",openGroups:{}});}'],
      ['Negócio novo: Retail com mota usada e NIF por acabar','()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:Object.assign(emptyForm(),{status:"Retail",type:"MU",nif:"123"}),screen:"edit",error:"",openGroups:{}});}'],
      ['Negócio novo: aviso de erro','()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:emptyForm(),screen:"edit",error:"Escreve o nome do cliente.",openGroups:{}});}'],
      ['A tratar hoje: todos os blocos','()=>{'+LIMPA+'S.error=null;S.eoNotas={};const rs=S.records.slice();const i=rs.findIndex(r=>r.status==="Carteira");if(i>=0)rs[i]=Object.assign({},rs[i],{mes1_pedido:ymSoma(curYM(),1),mes1_validado:false});const j=rs.findIndex((r,k)=>r.status==="Carteira"&&k!==i);if(j>=0)rs[j]=Object.assign({},rs[j],{mes1_validado:false});S.records=rs;const em=ymSoma(curYM(),1).replace("/","-");S.escalaMeses={};S.escalaMeses["motorrad|"+em]={linha:"motorrad",mes:em,estado:"submetido",submetido_por:"v1",submetido_em:new Date().toISOString()};S.stock=(S.stock||[]).concat([{id:991,categoria:"usada",estado:"Vendida",modelo:"R 1200 GS Vendida",matricula:"ZZ-11-ZZ",maxterauto:true}]);S.comsRec=[{id:901,negocio_id:1,autor_nome:"Vera Vendas",autor_role:"vendedor",texto:"O cliente ligou outra vez",criado_em:new Date().toISOString()},{id:902,negocio_id:6,autor_nome:"Victor Valente",autor_role:"vendedor",texto:"Quer ver a mota no sábado",criado_em:new Date().toISOString()}];S.enc=(S.enc||[]).concat([{origem:"aveiro",production_number:"8000001",model_code:"0M21",model_desc:"R 1300 GS",color_code:"N52",processing_type:"ST",order_status:"193",ts_order_status:"'+d(120)+'",importado_em:new Date().toISOString()}]);S.screen="dashboard";S.gppSec="pendentes";S.homeTratar=false;S.faRecsAberto=true;S.faRecusar=null;S.dashAlertOpen=null;S.dashMes=null;S.perTipo="mes";'+DIA20+'}'],
      ['A tratar hoje: painel «Não aprovar» aberto','()=>{const b=document.querySelector(\'.fa-box [data-action="fa-recusar"]\');if(b)b.click();}'],
      ['A tratar hoje: lista das ações aberta','()=>{S.faRecusar=null;const h=document.querySelector(\'.tr-card:not(.tr-mx) .home-act-h[data-action="dash-alert-toggle"]\');if(h)h.click();}'],
      ['Home: «A tratar» aberto, com todos os blocos','()=>{S.dashAlertOpen=null;S.faRecusar=null;S.screen="dashboard";S.gppSec="home";S.homeTratar=true;'+DIA20+'}'],
      ['Entregas: negócios prontos, com peças e notas','()=>{S.homeTratar=false;S.eoNotas={};const rs=S.records.slice();const i=rs.findIndex(r=>r.id===4);if(i>=0)rs[i]=Object.assign({},rs[i],{biz:"B100",mat:"AA-11-BB",dmat:"'+d(20)+'"});S.records=rs;const docs={};if(i>=0)entDocsFor(rs[i]).forEach(x=>{docs[x]=true;});S.entregas={4:{prep_pedida:true,pecas_precisa:true,pecas_chegaram:true,pago:true,fs_tratado:true,docs:docs,obs:"Entrega marcada para sábado"},7:{prep_pedida:true,pecas_precisa:true,pecas_chegaram:false,pecas_obs:"Retrovisor esquerdo",docs_obs:"Falta o comprovativo de morada"}};S.screen="dashboard";S.gppSec="entregas";S.perTipo="mes";S.dashMes=null;render();}'],
      ...COMD_C1,
      ...ON4_C1,
      ['Painel ao lado: Carteira, o que falta','()=>{'+LIMPA+'S.vhAcao=null;S.homeTratar=false;S.screen="dashboard";S.gppSec="carteira";S.painel={id:4,sec:"carteira"};render();}'],
      ['Painel ao lado: funil, com o motivo da perda aberto','()=>{S.gppSec="funil";S.painel={id:2,sec:"funil"};S.vhAcao={id:2,t:"perdido",onde:"pn"};render();}'],
      ['Painel ao lado: Retail','()=>{S.vhAcao=null;S.gppSec="retail";S.painel={id:5,sec:"retail"};render();}'],
      ['Menu «Mais» aberto (botão Carregar)','()=>{'+LIMPA+'S.screen="dashboard";S.gppSec="home";S.gppBusca="";S.gppMais=true;render();}'],
      ['Esqueleto da página a carregar','()=>{S.gppMais=false;'+LIMPA+'S.prog={};setState({screen:"loading"});}']],
  v1:[['Hoje','()=>{S.screen="list";S.statusFilter="_hoje";S.alertFilter=null;render();}'],['Funil','()=>{S.screen="list";S.statusFilter="Funil";render();}'],['Carteira','()=>{S.screen="list";S.statusFilter="Carteira";render();}'],
      ['Negócio (detalhe)','()=>{setState({screen:"detail",selected:S.records.find(r=>r.id===5),openGroups:{INFO:true}});}'],['Negócio (editar)','()=>{const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",openGroups:{INFO:true,"Identificação":true}});}'],
      ['Negócio (editar, empresa por preencher e com NIF inválido)','()=>{const o=S.records;const r=Object.assign({},o.find(x=>x.id===4),{profile:"Empresa",empresa_nome:"",empresa_nif:"501234567"});S.records=o.map(x=>x.id===4?r:x);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});S.records=o;}'],
      ['Negócio (editar, documentos carregados)','()=>{S.docn={};S.docnEst={};S._docnAtivo=null;const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs");if(e)e.scrollIntoView({block:"start"});},120);}'],
      ['Negócio (detalhe): documentos emitidos, cada um numa só zona','()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): documentos emitidos, com o painel da folha aberto','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};S.folhaAberta=12;await acordoCarregar(12);setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): declaração PEP aberta, com uma resposta «Sou/Fui»','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);S.docsEmit={};S.pepAberta=12;await acordoCarregar(12);const st=S.acordos["12"]||(S.acordos["12"]={dados:{}});st.dados=Object.assign({},st.dados||{},{pep_familia:"Sim"});setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("pep-box"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-80;},150);}'],
      ['Negócio (editar, com a nota do chefe só para ler)','()=>{const r=S.records.find(x=>x.id===12);setState({selected:r,form:Object.assign(recordToForm(r),{obs_gestor:"Rever o desconto antes de fechar."}),screen:"edit",error:""});}'],
      ['EOTs','()=>{setState({screen:"veot"});}'],['Notificações','()=>{setState({screen:"vnotif"});}'],
      ['EOTs com pesquisa','()=>{setState({screen:"veot",vEotF:"abertos",eotQ:"cliente eot"});}'],['EOTs: pesquisa sem resultado','()=>{setState({screen:"veot",vEotF:"abertos",eotQ:"zzzz"});}'],
      ['EOTs: pesquisa que também encontra noutra lista','()=>{setState({screen:"veot",vEotF:"acao",eotQ:"eot um"});}'],['Notificações com pesquisa','()=>{setState({screen:"vnotif",eotQ:"eot um"});}'],['Stock BMW Novas','()=>{setState({screen:"vencomendas",encOrigem:"aveiro"});}'],['Stock Equipamento','()=>{setState({screen:"vstockeq"});}'],
      ['Ficha de Margem','()=>{setState({screen:"ficha"});}'],['Comissões','()=>{setState({screen:"vcom"});}'],...COMD_V,['Janela EOT','()=>{setState({screen:"veot"});eotAbrir("E1");}'],
      ['Janela EOT (fase Liquidado e temperatura Frio marcadas)','()=>{S.eoNotas={};setState({screen:"veot"});eotAbrir("E1");S.eotEd={fase:"Liquidado",temperatura:"Frio"};render();}'],
      ['EOTs com a nota explicativa aberta','()=>{S.eotAberto=null;S.eoNotas={veot:true};setState({screen:"veot"});}'],
      ['Stock usadas/demos','()=>{setState({screen:"stockvend"});}'],
      ['Stock Equipamento: venda aberta','()=>{'+ENCR+'setState({screen:"vstockeq",seqVender:4});}'],['Stock BMW Novas: filtros abertos','()=>{'+ENCR+'S.encPainel=true;setState({screen:"vencomendas",encOrigem:"aveiro"});}'],['Stock usadas/demos: usadas com dados','async()=>{'+ENCR+'await loadStockPublico();await loadNormaPublico();S.stockCat="usada";setState({screen:"stockvend"});}'],['Stock usadas/demos: Demos com dados','async()=>{'+ENCR+'await loadStockPublico();await loadNormaPublico();S.stockCat="demo";setState({screen:"stockvend"});}'],['Escala','()=>{setState({screen:"escala"});}'],['Menu aberto','()=>{setState({screen:"list",statusFilter:"_hoje",sidebarOpen:true});}'],['Alterar password','()=>{setState({screen:"password"});}'],
      ['Ficha não aprovada (vendedor)','()=>{setState({sidebarOpen:false});fmAbrirNegocio("2","32");}'],
      ['Folha de Negócio (nova)','async()=>{S.acordoAberto=null;S.folhaAberta=1;await acordoCarregar(1);setState({screen:"detail",selected:S.records.find(r=>r.id===1),openGroups:{INFO:true}});setTimeout(()=>{const e=document.getElementById("fn-box");if(e)e.scrollIntoView();},50);}'],
      ['Acordo de venda (usada)','async()=>{if(typeof fmSairDoNegocio==="function")fmSairDoNegocio();S.folhaAberta=null;S.acordoAberto=12;await acordoCarregar(12);setState({screen:"detail",selected:S.records.find(r=>r.id===12),openGroups:{INFO:true}});setTimeout(()=>{const e=document.getElementById("ac-box");if(e)e.scrollIntoView();},50);}'],
      ['Ficha de Avaliação (retoma)','async()=>{if(typeof fmSairDoNegocio==="function")fmSairDoNegocio();S.acordoAberto=null;S.folhaAberta=null;const r=S.records.find(x=>x.id===1);r.retoma="Sim";r.retoma_modelo="F 800 GS";r.retoma_mat="11-ZZ-22";r.retoma_kms=48000;r.retoma_valor=6000;S.fichaAvAberta=1;await acordoCarregar(1);setState({screen:"detail",selected:r,openGroups:{INFO:true}});setTimeout(()=>{const e=document.getElementById("fa-box");if(e)e.scrollIntoView();},50);}'],
      ['EOTs com a pesquisa aberta (o ícone só existe no telemóvel)','()=>{document.querySelectorAll("#cf-bd").forEach(e=>e.remove());S.acordoAberto=null;S.folhaAberta=null;S.fichaAvAberta=null;setState({screen:"veot"});setTimeout(()=>{const i=document.querySelector(".eot-busca-ic");if(i&&getComputedStyle(i).display!=="none")i.click();},250);}'],
      ['Negócio: editar a guardar (botão com barra)','()=>{S.acordoAberto=null;S.folhaAberta=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{S.prog={guardar:{p:0,msg:"A guardar…",indet:true}};render();},250);}'],
      ['Nota sóbria: Perdido (com «Funil limpo»)','()=>{'+LIMPA+'S.prog={};S.statusFilter="_hoje";setState({screen:"list"});notaPerdido({cli:"Cliente Um",motivo:"Preço",dias:75});}'],
      ['Festejo: objetivo da equipa','()=>{'+LIMPA+'S.prog={};S.statusFilter="_hoje";setState({screen:"list"});celebrar({tipo:"obj",mesTxt:"dezembro",org:null});}'],
      ['Festejo: Parabéns com recorde pessoal e «Negócio completo»','()=>{'+LIMPA+'S.prog={};S.statusFilter="_hoje";setState({screen:"list"});celebrar({para:"Carteira",cli:"Cliente Um",modelo:"R 1300 GS Trophy",org:null,rec:{n:5,antes:4,mesTxt:"dezembro"},completo:true});}'],
      // listas do vendedor no desenho por tópicos (21/12/2026)
      ['Carteira: todos os meses','()=>{S.statusFilter="Carteira";S.vMesSel=Object.assign({},S.vMesSel,{Carteira:"all"});setState({screen:"list"});}'],
      ['Retail','()=>{S.statusFilter="Retail:novas";setState({screen:"list"});}'],
      ['Perdidos','()=>{S.statusFilter="Perdido";setState({screen:"list"});}'],
      ['Funil: período aberto','()=>{S.statusFilter="Funil";S.filtersOpen=true;setState({screen:"list"});}'],
      ['Funil: período com mês escolhido','()=>{S.statusFilter="Funil";S.filtersOpen=true;S.monthFilter=["2026/12"];setState({screen:"list"});}'],
      ['Funil: aviso de erro','()=>{S.monthFilter=[];S.filtersOpen=false;S.statusFilter="Funil";S.error="Não consegui atualizar. Tenta outra vez.";setState({screen:"list"});}'],
      ['Escala: ecrã do mês (vendedor)',ESCALA_ECRA],
      ['Adiados: lista vazia','()=>{S.error=null;S.statusFilter="Adiado";setState({screen:"list"});}'],
      ['Funil: carregar mais','()=>{S.statusFilter="Funil";S.renderLimit=2;setState({screen:"list"});}'],
      // portas de entrada no desenho por tópicos (22/12/2026): Hoje e Novo negócio (os estados que mudam os dados ficam no fim)
      ['Hoje: registar contacto aberto','()=>{S.search="";S.vhNovoAberto=true;S.vhNovoErr="";S.alertFilter=null;S.statusFilter="_hoje";setState({screen:"list"});}'],
      ['Hoje: registar sem nome (aviso)','()=>{S.vhNovoAberto=true;S.vhNovoErr="Escreve o nome do cliente para registar.";S.statusFilter="_hoje";setState({screen:"list"});}'],
      ['Hoje: painel Adiar','()=>{S.vhNovoAberto=false;S.vhNovoErr="";S.statusFilter="_hoje";setState({screen:"list"});const b=document.querySelector(\'.vh-crow [data-action="vh-acao"][data-t="adiar"]\');if(b)b.click();}'],
      ['Hoje: painel Perdido','()=>{S.vhAcao=null;S.statusFilter="_hoje";setState({screen:"list"});const b=document.querySelector(\'.vh-crow [data-action="vh-acao"][data-t="perdido"]\');if(b)b.click();}'],
      ['Hoje: pesquisa com resultados','()=>{S.vhAcao=null;S.statusFilter="_hoje";S.search="Cliente";setState({screen:"list"});}'],
      ['Hoje: pesquisa sem resultados','()=>{S.statusFilter="_hoje";S.search="zzzzz";setState({screen:"list"});}'],
      ['Negócio novo (vendedor): Carteira com a nota do mês de entrega','()=>{S.search="";S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:Object.assign(emptyForm(),{status:"Carteira",type:"MN"}),screen:"edit",error:"",openGroups:{}});}'],
      ['Negócio novo (vendedor): Adiado com lead e retoma','()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:Object.assign(emptyForm(),{status:"Adiado",origin:"Lead",retoma:"Sim"}),screen:"edit",error:"",openGroups:{}});}'],
      ['Negócio novo (vendedor): aviso de erro','()=>{S.fmRascunho=null;S.formCompleto=false;setState({encNovoVend:null,selected:null,form:emptyForm(),screen:"edit",error:"Escreve o nome do cliente.",openGroups:{}});}'],
      ['Hoje: comentários novos do chefe','()=>{S.error=null;S.search="";S.comsRec=[{id:901,negocio_id:1,autor_nome:"Chefe Teste",autor_role:"admin",texto:"Liga ao cliente hoje",criado_em:new Date().toISOString()}];S.statusFilter="_hoje";setState({screen:"list"});}'],
      ...ON4_V,
      ['Hoje: fotografar um documento','()=>{const r=(S.records||[]).find(x=>x.status==="Carteira"&&x.vendedor_id===S.me.id);S.comsRec=[];S.search="";S.statusFilter="_hoje";S.vhFoto={neg:r?String(r.id):"",tipo:"cartao_cidadao",msg:"Cartão Cidadão guardado: 220 KB, 1 página."};setState({screen:"list"});}'],
      ['Hoje: fotografia com erro','()=>{const r=(S.records||[]).find(x=>x.status==="Carteira"&&x.vendedor_id===S.me.id);S.comsRec=[];S.search="";S.statusFilter="_hoje";S.vhFoto={neg:r?String(r.id):"",tipo:"carta_conducao",msg:""};if(r)S.docnEst={[r.id+"|carta_conducao"]:{fase:"erro",msg:"Não consegui guardar: falha de rede."}};setState({screen:"list"});}'],
      ['Lista de negócios a carregar (esqueleto)','()=>{'+LIMPA+'S.prog={};S.records=[];S.statusFilter="Funil";S.loading=true;setState({screen:"list"});}']],
  s1:[['Secretaria','()=>{setState({screen:"secretaria"});}'],['Secretaria: retail','()=>{S.secTab="retail";setState({screen:"secretaria"});}'],['Secretaria: entregas','()=>{S.secTab="entregas";setState({screen:"secretaria"});}'],
      ['Secretaria: pesquisa sem resultado','()=>{S.secTab="carteira";S.secQ="zzzz";setState({screen:"secretaria"});}'],['Secretaria: com a nota aberta','()=>{S.secQ="";S.eoNotas={secretaria:true};S.secTab="carteira";setState({screen:"secretaria"});}'],
      ['Previsão do mês','()=>{S.secQ="";S.eoNotas={};setState({screen:"previsao"});}']],
  f1:[['EOTs','()=>{setState({screen:"financeiro",finTab:"todos"});}'],['Notificações','()=>{setState({screen:"notificacoes"});}'],['Janela EOT','()=>{setState({screen:"financeiro"});eotAbrir("E1");}'],
      ['EOTs com pesquisa','()=>{setState({screen:"financeiro",finTab:"todos",eotQ:"cliente"});}'],['EOTs: pesquisa sem resultado','()=>{setState({screen:"financeiro",finTab:"precisa",eotQ:"zzzz"});}'],
      ['EOTs: pesquisa que também encontra fora da vista','()=>{setState({screen:"financeiro",finTab:"precisa",eotQ:"três"});}'],['Notificações com pesquisa','()=>{setState({screen:"notificacoes",eotQ:"eot um"});}'],
      ['Janela EOT (fase Perdido e temperatura Morno marcadas)','()=>{S.eoNotas={};setState({screen:"financeiro"});eotAbrir("E1");S.eotEd={fase:"Perdido",temperatura:"Morno"};render();}'],
      ['EOTs com a nota explicativa aberta','()=>{S.eotAberto=null;S.eoNotas={fin:true};setState({screen:"financeiro",finTab:"todos",eotQ:""});}'],
      ['EOTs com a pesquisa aberta (o ícone só existe no telemóvel)','()=>{S.eoNotas={};setState({screen:"financeiro",finTab:"todos",eotQ:""});setTimeout(()=>{const i=document.querySelector(".eot-busca-ic");if(i&&getComputedStyle(i).display!=="none")i.click();},250);}']],
  a1:[['Assessor','()=>{setState({screen:"assessor"});}'],...ON4_A],
  e1:[['Eventos (externo)','()=>{S.inscFicha=null;setState({screen:"eventosext"});}'],['Ficha de inscrição (externo)','()=>{setState({screen:"eventosext"});inscFichaAbrir(1);}'],['Ficha nova (externo)','()=>{setState({screen:"eventosext"});inscFichaAbrir(null,1);}'],...ON4_E],
  '':[['Entrada (login)','()=>{}'],['Entrada: recuperar acesso aberta','()=>{setState({recAberto:true});}']]};
const PERFIL={c1:'Chefe',v1:'Vendedor',s1:'Secretário',f1:'Financeiro',a1:'Assessor',e1:'Eventos (externo)','':'Sem sessão'};
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const res=[];
 for(const [vpN,vp] of [['computador',{width:1440,height:900}],['telemovel',{width:390,height:844}]])for(const tema of ['claro','escuro'])for(const uid of Object.keys(ECRAS)){
  const ctx=await contexto(b,uid,vp,tema);const p=await ctx.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));
  await p.goto(`http://localhost:${PORTA}/`);await p.waitForTimeout(uid?1600:900);
  for(const [nome,fn] of ECRAS[uid]){
    if(process.env.SO&&!process.env.SO.split(',').some(x=>nome.includes(x)))continue;   // SO="Festejo,Nota sóbria" mede só os estados cujo nome contém um destes textos
    try{await p.evaluate(`(${fn})()`);}catch(e){erros.push(nome+': '+e.message);}
    await p.waitForTimeout(500);
    if(await p.evaluate(()=>typeof axe==='undefined'))await p.evaluate(AXE);
    const r=await p.evaluate(async()=>{document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}}); /* avisos a meio da animação (ex.: "Gravado") medem-se no estado final */const x=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations','incomplete']});
      const mp=(L,inc)=>L.map(v=>({id:(inc?'?':'')+v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>({t:n.target.join(' '),h:n.html.slice(0,160),d:(n.any[0]||n.all[0]||{}).data||null}))}));return mp(x.violations).concat(mp(x.incomplete.filter(v=>v.id==='color-contrast'),true));});

    const med=await p.evaluate((sels)=>{
      const parse=c=>{const m=String(c).match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
      const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
      const mix=(top,bot)=>({r:top.r*top.a+bot.r*(1-top.a),g:top.g*top.a+bot.g*(1-top.a),b:top.b*top.a+bot.b*(1-top.a),a:1});
      const bgDe=el=>{const L=[];let e=el;while(e&&e.nodeType===1){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0)L.push(c);if(c&&c.a>=1)break;e=e.parentElement;}
        let base={r:255,g:255,b:255,a:1};const root=parse(getComputedStyle(document.body).backgroundColor);if(root&&root.a>=1)base=root;
        for(let i=L.length-1;i>=0;i--)base=mix(L[i],base);return base;};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
      const out=[];
      const testar=(el,fgCss,rotulo)=>{if(el.closest&&el.closest('#cel'))return;   /* o texto da festa assenta num degradê que o fundo não mostra: mede-se no pior ponto do degradê em festejos.js e movimento.js */
        const cs=getComputedStyle(el);let fg=parse(fgCss||cs.color);if(!fg)return;const bg=bgDe(el);if(fg.a<1)fg=mix(fg,bg);
        const px=parseFloat(cs.fontSize),w=parseInt(cs.fontWeight)||400;const grande=px>=24||(px>=18.66&&w>=700);const r=ratio(fg,bg);const min=grande?3:4.5;
        if(r<min-0.01&&el.getClientRects().length&&cs.visibility!=='hidden'&&parseFloat(cs.opacity)>0)out.push({t:rotulo,r:Math.round(r*100)/100,min,fg:fgCss||cs.color,bg:'rgb('+[bg.r,bg.g,bg.b].map(Math.round).join(',')+')',px,w,txt:(el.textContent||el.placeholder||'').trim().slice(0,30),cls:el.className&&el.className.baseVal===undefined?String(el.className).slice(0,40):''});};
      sels.forEach(s=>{try{document.querySelectorAll(s).forEach(el=>{if(el.namespaceURI==='http://www.w3.org/2000/svg')return;testar(el,null,s);});}catch(e){}});
      document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el=>{if(!el.value&&el.getClientRects().length)testar(el,getComputedStyle(el,'::placeholder').color,'placeholder '+(el.id||el.className));});
      return out;},(r.find(v=>v.id==='?color-contrast')||{nodes:[]}).nodes.map(n=>n.t));
    if(med.length)r.push({id:'contraste-medido',impact:'serious',help:'Contraste medido à mão (casos que o axe não decide)',nodes:med.map(m=>({t:m.t,h:m.txt+' · '+m.cls,d:{fgColor:m.fg,bgColor:m.bg,contrastRatio:m.r,fontSize:m.px+'px',fontWeight:m.w}}))});
    // a página nunca pode ser mais alta do que o ecrã: um elemento posicionado solto (absolute/fixed sem antepassado posicionado) estica-a, e o salto para um tópico empurrava a plataforma toda para cima (erro do fundo do ecrã, 18/12/2026)
    const esticada=await p.evaluate(()=>{const d=document.documentElement;return {sh:d.scrollHeight,ih:innerHeight,st:d.scrollTop+document.body.scrollTop};});
    if(esticada.sh>esticada.ih+1||esticada.st>0)r.push({id:'pagina-esticada',impact:'serious',help:'A página é mais alta do que o ecrã (algo posicionado solto estica-a e o salto para um tópico empurra a plataforma toda)',nodes:[{t:'html',h:'altura da página '+esticada.sh+' px, ecrã '+esticada.ih+' px, rolada '+esticada.st+' px',d:null}]});
    const ecra=await p.evaluate(()=>S.screen+(S.gppSec?'/'+S.gppSec:''));
    res.push({perfil:PERFIL[uid],ecra:nome,real:ecra,vp:vpN,tema,v:r});
    if(CAP){await p.screenshot({path:path.join(CAP,`${vpN}-${tema}-${PERFIL[uid]}-${nome}`.replace(/[^a-z0-9\-]+/gi,'_')+'.png')});}
    await p.evaluate(()=>{if(S.eotAberto){S.eotAberto=null;render();}});
  }
  if(erros.length)res.push({perfil:PERFIL[uid],ecra:'(erros JS)',vp:vpN,tema,erros});
  await ctx.close();}
 if(OUT)fs.writeFileSync(OUT,JSON.stringify(res,null,1));
 // resumo por regra
 const porRegra={};res.forEach(x=>(x.v||[]).forEach(v=>{const k=v.id;porRegra[k]=porRegra[k]||{impact:v.impact,help:v.help,nos:0,ecras:new Set(),ex:new Map()};porRegra[k].nos+=v.nodes.length;porRegra[k].ecras.add(x.perfil+'·'+x.ecra+'·'+x.vp+'·'+x.tema);v.nodes.forEach(n=>{const key=n.t.replace(/:nth-child\(\d+\)/g,'');if(!porRegra[k].ex.has(key))porRegra[k].ex.set(key,{h:n.h,d:n.d});});}));
 for(const [k,v] of Object.entries(porRegra).filter(([k])=>!k.startsWith('?')).sort((a,b)=>b[1].nos-a[1].nos)){console.log(`\n## ${k} [${v.impact}] ${v.help} — ${v.nos} nós em ${v.ecras.size} ecrãs`);
   console.log('  em: '+[...v.ecras].slice(0,6).join(' ; '));
   [...v.ex.entries()].slice(0,25).forEach(([t,e])=>console.log('  · '+t.slice(0,110)+' | '+(e.d&&e.d.contrastRatio?`${e.d.fgColor} sobre ${e.d.bgColor} = ${e.d.contrastRatio} (${e.d.fontSize},${e.d.fontWeight})`:'')+' | '+e.h.slice(0,90)));}
 const errs=res.filter(x=>x.erros);if(errs.length)console.log('\nERROS JS:',JSON.stringify(errs).slice(0,800));
 console.log('\nIncompletos do axe (medidos à mão acima): '+Object.entries(porRegra).filter(([k])=>k.startsWith('?')).reduce((a,[,v])=>a+v.nos,0)+' nós; '+res.filter(x=>x.v).length+' medições');
 const reais=Object.entries(porRegra).filter(([k])=>!k.startsWith('?')).reduce((a,[,v])=>a+v.nos,0);const errJS=res.filter(x=>x.erros).length;
 console.log(reais||errJS?'FALHOU ('+reais+' violações, '+errJS+' ecrãs com erros JS)':'Acessibilidade correta: 0 violações WCAG 2.2 AA em '+res.length+' medições');
 await b.close();srv.close();process.exit(reais||errJS?1:0);})();
