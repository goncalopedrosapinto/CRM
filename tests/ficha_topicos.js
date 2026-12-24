// Ficha de margem no desenho por tópicos (pedido do chefe, 23/12/2026): cartões por assunto, dados à esquerda e venda à direita.
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const FM={natureza:'MN',iva:23,modo:'civa',fv:2,modelo:'M 1000 XR',isv:'245.14',sgpu:'0.78',pvb:'27549.04',opc:'-509.99',bsi:'1590',ecovalor:'1.9',transporte:'922.5',pac:'1080',mg_fixa_pct:'6',mg_var_pct:'3.5',compart_conc:'275.12',pvp_plat:'28474.4',preco_venda:'26498.50',retoma_valor:'9000'};
(async()=>{
  const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const erros=[];
  const abrir=async vp=>{const p=await b.newPage({viewport:vp});p.on('pageerror',e=>erros.push(e.message));
    await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.fulfill({status:200,contentType:'application/json',body:'[]'}));
    await p.goto('file://'+FILE);await p.waitForTimeout(300);
    await p.evaluate(fm=>{localStorage.removeItem('bm_fm_esf');S.me={id:'c1',nome:'Chefe',role:'admin',linha:'motorrad',areas:[]};S.team=[S.me];S.records=[];S.fm=fm;S.fmNeg=null;S.screen='ficha';render();},FM);
    await p.waitForTimeout(300);return p;};
  const medir=p=>p.evaluate(()=>{const R=e=>e&&e.getBoundingClientRect();const tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
    const cartoes=[...document.querySelectorAll('.fm-grid .fm-card')];const venda=document.querySelector('.fm-venda'),esf=document.querySelector('.fm-esf'),painel=cartoes[0];
    const dest=[...document.querySelectorAll('.fm-venda tr.fm-dest>td')].map(t=>getComputedStyle(t).borderTopWidth);
    const civa=document.querySelector('.fm-civa .fm-iva.civa'),vivo=document.querySelector('.fm-venda .fm-iva.civa');
    return {titulos:cartoes.map(c=>tx(c.querySelector('tr.fm-sep td')).split(' — ')[0].split(' com IVA')[0]),
      campos:[...document.querySelectorAll('.fm-grid [data-fm]')].map(i=>i.dataset.fm),
      vendaTem:!!venda&&!!venda.querySelector('[data-fm="preco_venda"]')&&/Margem/.test(tx(venda))&&/Comissão/.test(tx(venda)),
      v:R(venda),pa:R(painel),es:R(esf),ult:R(cartoes[cartoes.length-1]),dest,civa:civa&&getComputedStyle(civa).display,vivo:vivo&&getComputedStyle(vivo).display,
      zeros:[...document.querySelectorAll('.fm-zero')].length,
      cortados:[...document.querySelectorAll('.fm-kpis .kpi-v')].filter(v=>v.scrollWidth>v.clientWidth+1).length,
      lado:document.documentElement.scrollWidth<=document.documentElement.clientWidth};});
  const T=[];const t=(n,ok)=>T.push([n,!!ok]);
  const P=await abrir({width:1536,height:864});const D=await medir(P);
  t('PC: seis cartões, por ordem',JSON.stringify(D.titulos)===JSON.stringify(['Painel direito da plataforma','Como na plataforma','Descontos e apoios','Custos internos','Venda','Retoma']));
  t('PC: nenhum campo repetido e todos na grelha (26)',new Set(D.campos).size===D.campos.length&&D.campos.length===26);
  t('PC: a venda à direita, ao lado dos dados, com o preço, a margem e a comissão',D.vendaTem&&D.v.left>D.pa.right&&Math.abs(D.v.top-D.pa.top)<2);
  t('PC: o preço proposto vê-se sem rolar',D.v.top+110<864);
  t('PC: esforço e retoma por baixo da venda, na mesma coluna',D.es.top>D.v.bottom&&D.ult.top>D.es.bottom&&Math.abs(D.es.left-D.v.left)<2);
  t('PC: linhas da venda sem os traços pretos',D.dest.length>0&&D.dest.every(x=>x==='0px'));
  t('«c/IVA» só onde há mistura (venda); nos cartões todos com IVA fica no título',D.civa==='none'&&D.vivo!=='none');
  t('apoios a zero sem vermelho (3 linhas em %)',D.zeros===3);
  t('sem barra de lado',D.lado);
  const fica=await P.evaluate(async()=>{const c=document.querySelector('.content'),v=document.querySelector('.fm-venda'),k=document.querySelector('.fm-kpis');c.scrollTop=700;await new Promise(r=>setTimeout(r,120));
    return {preso:document.querySelector('.fm-lado').classList.contains('preso'),d:v.getBoundingClientRect().top-k.getBoundingClientRect().bottom};});
  t('PC: ao rolar, a venda fica presa por baixo dos números',fica.preso&&Math.abs(fica.d)<2);
  const aberto=await P.evaluate(()=>{const c=document.querySelector('.content');c.scrollTop=0;document.querySelector('.fm-esf-top').click();const l=document.querySelector('.fm-lado');return {preso:l.classList.contains('preso'),alto:l.offsetHeight>c.clientHeight-document.querySelector('.fm-kpis').offsetHeight};});
  t('PC: com o esforço aberto, a coluna alta demais deixa de ficar presa',aberto.alto&&!aberto.preso);
  const M=await abrir({width:390,height:844});const m=await medir(M);
  t('telemóvel: uma coluna, esforço no topo e venda depois dos custos',m.es.top<m.pa.top&&m.v.top>m.pa.bottom&&Math.abs(m.v.left-m.pa.left)<2);
  t('telemóvel: os cinco números inteiros (sem «28 4…»)',m.cortados===0);
  t('telemóvel: sem barra de lado',m.lado);
  t('sem erros JS',!erros.length);
  await b.close();
  T.forEach(([n,ok])=>console.log((ok?'✓ ':'✗ ')+n));const f=T.filter(x=>!x[1]).length;
  if(f){console.log(JSON.stringify({D,m,fica,aberto,erros}));console.log('FALHOU ('+f+')');process.exit(1);}console.log('Ficha de margem por tópicos correta ('+T.length+' verificações)');
})();
