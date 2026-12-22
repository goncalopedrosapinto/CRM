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
async function contexto(b,uid,vp,tema){
  const ctx=await b.newContext({viewport:vp,bypassCSP:true,colorScheme:tema==='escuro'?'dark':'light'});
  await ctx.addInitScript(([t,tm,uid])=>{try{if(uid)localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));localStorage.setItem('bm_tema',tm);}catch(e){}},[jwt(uid||'x'),tema,uid]);
  await ctx.route('**/*',async r=>{const u=decodeURIComponent(r.request().url());const m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
    const json=(x,st)=>r.fulfill({status:st||200,contentType:'application/json',body:JSON.stringify(x)});
    if(u.includes('/auth/v1/token'))return json({access_token:jwt(uid),refresh_token:'x'});
    const t=(u.match(/rest\/v1\/(rpc\/)?([a-z_]+)/)||[])[2];const id=(u.match(/[?&]id=eq\.([^&]+)/)||[])[1];
    if(m!=='GET')return json([]);
    if(t==='profiles')return json(id?[P[id]].filter(Boolean):Object.values(P));
    if(t==='baviera_control'||t==='negocios_secretaria')return json(uid==='v1'?recs.filter(x=>x.vendedor_id==='v1'):recs);
    if(t==='eot_contratos')return json(uid==='v1'?eot.filter(x=>x.responsavel_id==='v1'):eot);
    if(t==='eot_historico')return json(hist);
    if(t==='negocio_historico')return json(u.includes('negocio_id=eq.')?[{id:1,negocio_id:5,tipo:'comentario',texto:'Proposta da concorrência',imagens:['5/a.webp'],autor_id:'v1',autor_nome:'Vera Vendas',autor_role:'vendedor',criado_em:new Date(Date.now()-3600e3).toISOString()}]:[]);
    if(t==='encomendas_bmw')return json(u.includes('offset=0')?enc:[]);
    if(t==='stock_equip')return json(u.includes('offset=0')?seq:[]);
    if(t==='stock_usadas')return json(usadas);
    if(t==='eventos')return json(evts);
    if(t==='inscricoes')return json(uid==='v1'?inscs.filter(x=>x.vendedor_id==='v1'):inscs);
    if(t==='evento_acessos')return json([{evento_id:1,user_id:'e1',criado_em:new Date().toISOString()}]);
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
const ECRAS={
  c1:[['Home','()=>{S.screen="dashboard";S.gppSec="home";render();}'],['A tratar','()=>{S.screen="dashboard";S.gppSec="pendentes";render();}'],['Notificações EOT','()=>{S.screen="dashboard";S.gppSec="notificacoes";render();}'],
      ['Funil','()=>{S.screen="dashboard";S.gppSec="funil";render();}'],['Carteira','()=>{S.screen="dashboard";S.gppSec="carteira";render();}'],['Retail','()=>{S.screen="dashboard";S.gppSec="retail";render();}'],
      ['EOTs','()=>{S.screen="dashboard";S.gppSec="eots";render();}'],['Stock BMW Novas','()=>{S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="aveiro";render();}'],['Stock Equipamento','()=>{S.screen="dashboard";S.gppSec="stockeq";render();}'],
      ['Ficha de Margem','()=>{S.screen="dashboard";S.gppSec="ficha";render();}'],['Comissões','()=>{S.screen="dashboard";S.gppSec="comissoes";render();}'],['Escala','()=>{S.screen="dashboard";S.gppSec="escala";render();}'],
      ['Negócio (detalhe)','()=>{setState({screen:"detail",selected:S.records.find(r=>r.id===5),openGroups:{INFO:true}});}'],['Negócio (editar)','()=>{const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",openGroups:{INFO:true,"Identificação":true,"Negócio":true}});}'],
      ['Negócio (detalhe): documentos emitidos, cada um numa só zona','()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): documentos emitidos, com o painel da folha aberto','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};S.folhaAberta=12;await acordoCarregar(12);setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): declaração PEP aberta, com uma resposta «Sou/Fui»','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);S.docsEmit={};S.pepAberta=12;await acordoCarregar(12);const st=S.acordos["12"]||(S.acordos["12"]={dados:{}});st.dados=Object.assign({},st.dados||{},{pep_familia:"Sim"});setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("pep-box"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-80;},150);}'],
      ['Janela EOT','()=>{S.screen="dashboard";S.gppSec="eots";render();eotAbrir("E1");}'],
      ['Leads','()=>{S.screen="dashboard";S.gppSec="leads";render();}'],['Perdidos','()=>{S.screen="dashboard";S.gppSec="perdidos";render();}'],['Demos','()=>{S.screen="dashboard";S.gppSec="demos";render();}'],
      ['Stock Usadas','()=>{S.screen="dashboard";S.gppSec="stock";render();}'],['Stock Usadas · importar do DMS','()=>{S.screen="dashboard";S.gppSec="stock";const H=["VIN","Matrícula","Modelo","Cor","Potência Real","Dias Em Stock","Dt. Receção","Dt. Matricula","Valor Compra","Tipo de Compra","Tipo Registo","Marca","Carroçaria"];const base=dmsParse([H,["WB10000000000001","AA-00-AA","R 1250 GS","Cinzento","136",120,"2021-01-01","2021-03-05",12000,"Compra BMW PT","Geral","BMW","Motociclo"],["WB10000000000002","BB-11-BB","R 1300 GS Adventure","Preto","145",10,"2026-11-30","2026-10-01",20000,"Retoma","REBU","BMW","Motociclo"],["WB10000000000003","CC-22-CC","iX","Branco","300",5,"2026-12-01","2025-01-01",40000,"Retoma","Geral","BMWi","SUV"],["WB10000000000004","BB-11-BB","R 1300 GS","Preto","145",10,"2026-11-30","2026-10-01",20000,"Retoma","REBU","BMW","Motociclo"]]);S.dmsPrev=Object.assign({nome:"VU - Stock VU.xls",faltam:base.faltam},dmsComparar(base,S.stock));render();}'],['Exportar','()=>{S.screen="dashboard";S.gppSec="exportar";render();}'],['Saúde da equipa','()=>{S.screen="dashboard";S.gppSec="saude";render();}'],
      ['Trimestre','()=>{S.screen="dashboard";S.gppSec="trimestre";render();}'],['Evento','()=>{S.screen="dashboard";S.gppSec="evento";render();}'],['Escolher negócio (stock)','()=>{S.screen="dashboard";S.gppSec="encomendas";S.encOrigem="aveiro";render();setState({encEscolher:"9100003"});}'],
      ['Vendas a comerciante (margem)','()=>{S.screen="dashboard";S.gppSec="comercio";render();}'],['Usadas · Margem','()=>{S.screen="dashboard";S.gppSec="margem";S.perTipo="mes";render();}'],
      ['Reunião (preparação)','()=>{S.screen="dashboard";S.gppSec="reuniao";S.reu={dia:reuISO(reuData()),modo:"prep",passo:0,t0:null,tp:null};render();}'],
      ['Reunião (a conduzir)','()=>{S.screen="dashboard";S.gppSec="reuniao";S.reu={dia:reuISO(reuData()),modo:"conduzir",passo:4,t0:Date.now()-150000,tp:Date.now()-30000};render();}'],
      ['Usadas · Desempenho','()=>{S.screen="dashboard";S.gppSec="desempenho";render();}'],['Usadas · Melhorias','()=>{S.screen="dashboard";S.gppSec="melhorias";render();}'],
      ['Usadas · Retomas (já deste valores)','()=>{S.screen="dashboard";S.gppSec="retomas";S.retomas=null;S.retForm={v:{matricula:"11 aa 22",modelo:"R 1250 GS",ano:"2020"},erros:{valor_retoma:"Falta o valor que ofereceste"}};render();}'],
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
      ['Esqueleto da página a carregar','()=>{'+LIMPA+'S.prog={};setState({screen:"loading"});}']],
  v1:[['Hoje','()=>{S.screen="list";S.statusFilter="_hoje";S.alertFilter=null;render();}'],['Funil','()=>{S.screen="list";S.statusFilter="Funil";render();}'],['Carteira','()=>{S.screen="list";S.statusFilter="Carteira";render();}'],
      ['Negócio (detalhe)','()=>{setState({screen:"detail",selected:S.records.find(r=>r.id===5),openGroups:{INFO:true}});}'],['Negócio (editar)','()=>{const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",openGroups:{INFO:true,"Identificação":true}});}'],
      ['Negócio (editar, documentos carregados)','()=>{S.docn={};S.docnEst={};S._docnAtivo=null;const r=S.records.find(x=>x.id===1);setState({selected:r,form:recordToForm(r),screen:"edit",error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs");if(e)e.scrollIntoView({block:"start"});},120);}'],
      ['Negócio (detalhe): documentos emitidos, cada um numa só zona','()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): documentos emitidos, com o painel da folha aberto','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);const L=(id,t,h)=>({L:[{id,caminho:"12/"+t+".pdf",nome:t+".pdf",criado_em:new Date(Date.now()-h*3600e3).toISOString(),criado_por:"c1"}]});S.docsEmit={};S.docsEmit[docChave(12,"acordo_venda")]=L(1,"acordo_venda",5);S.docsEmit[docChave(12,"ficha_avaliacao")]=L(2,"ficha_avaliacao",2);S.docsEmit[docChave(12,"folha_negocio")]={L:[]};S.folhaAberta=12;await acordoCarregar(12);setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("ne-t-docs"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-60;},150);}'],
      ['Negócio (detalhe): declaração PEP aberta, com uma resposta «Sou/Fui»','async()=>{S.docn={};S.docnEst={};S.folhaAberta=null;S.acordoAberto=null;S.fichaAvAberta=null;const r=S.records.find(x=>x.id===12);S.docsEmit={};S.pepAberta=12;await acordoCarregar(12);const st=S.acordos["12"]||(S.acordos["12"]={dados:{}});st.dados=Object.assign({},st.dados||{},{pep_familia:"Sim"});setState({screen:"detail",selected:r,error:""});setTimeout(()=>{const e=document.getElementById("pep-box"),c=document.querySelector("#app .content");if(e&&c)c.scrollTop+=e.getBoundingClientRect().top-c.getBoundingClientRect().top-80;},150);}'],
      ['Negócio (editar, com a nota do chefe só para ler)','()=>{const r=S.records.find(x=>x.id===12);setState({selected:r,form:Object.assign(recordToForm(r),{obs_gestor:"Rever o desconto antes de fechar."}),screen:"edit",error:""});}'],
      ['EOTs','()=>{setState({screen:"veot"});}'],['Notificações','()=>{setState({screen:"vnotif"});}'],
      ['EOTs com pesquisa','()=>{setState({screen:"veot",vEotF:"abertos",eotQ:"cliente eot"});}'],['EOTs: pesquisa sem resultado','()=>{setState({screen:"veot",vEotF:"abertos",eotQ:"zzzz"});}'],
      ['EOTs: pesquisa que também encontra noutra lista','()=>{setState({screen:"veot",vEotF:"acao",eotQ:"eot um"});}'],['Notificações com pesquisa','()=>{setState({screen:"vnotif",eotQ:"eot um"});}'],['Stock BMW Novas','()=>{setState({screen:"vencomendas",encOrigem:"aveiro"});}'],['Stock Equipamento','()=>{setState({screen:"vstockeq"});}'],
      ['Ficha de Margem','()=>{setState({screen:"ficha"});}'],['Comissões','()=>{setState({screen:"vcom"});}'],['Janela EOT','()=>{setState({screen:"veot"});eotAbrir("E1");}'],
      ['Janela EOT (fase Liquidado e temperatura Frio marcadas)','()=>{S.eoNotas={};setState({screen:"veot"});eotAbrir("E1");S.eotEd={fase:"Liquidado",temperatura:"Frio"};render();}'],
      ['EOTs com a nota explicativa aberta','()=>{S.eotAberto=null;S.eoNotas={veot:true};setState({screen:"veot"});}'],
      ['Stock usadas/demos','()=>{setState({screen:"stockvend"});}'],['Escala','()=>{setState({screen:"escala"});}'],['Menu aberto','()=>{setState({screen:"list",statusFilter:"_hoje",sidebarOpen:true});}'],['Alterar password','()=>{setState({screen:"password"});}'],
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
      ['Adiados: lista vazia','()=>{S.error=null;S.statusFilter="Adiado";setState({screen:"list"});}'],
      ['Funil: carregar mais','()=>{S.statusFilter="Funil";S.renderLimit=2;setState({screen:"list"});}'],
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
  a1:[['Assessor','()=>{setState({screen:"assessor"});}']],
  e1:[['Eventos (externo)','()=>{S.inscFicha=null;setState({screen:"eventosext"});}'],['Ficha de inscrição (externo)','()=>{setState({screen:"eventosext"});inscFichaAbrir(1);}'],['Ficha nova (externo)','()=>{setState({screen:"eventosext"});inscFichaAbrir(null,1);}']],
  '':[['Entrada (login)','()=>{}']]};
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
