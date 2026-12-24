// Ficha de margem: retoma no fim (pedido do chefe, 17/12/2026). Em pequenino, no fim do ecrã e do PDF, o valor da retoma e a diferença para o
// valor proposto de venda: 30 000 € proposto − 25 000 € de retoma = «Sua moto mais 5 000 €». É só informativa: não entra na margem, na comissão,
// no esforço nem na aprovação. Cada ficha tem o seu valor (a retoma de uma mota em stock vale mais do que a de uma encomenda); se estiver vazio,
// vale o «valor dado ao cliente pela retoma» do negócio, quando o negócio tem retoma. A ficha solta só usa o que está escrito na ficha.
// O PDF continua numa única folha A4, com as assinaturas no fundo, letra ≥ 7 pt e sem mais cores.
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{
  const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const p=await b.newPage();
  const erros=[];p.on('pageerror',e=>erros.push(String(e&&e.message||e)));
  await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await p.goto('file://'+FILE);await p.waitForTimeout(300);
  const R=await p.evaluate(()=>{S.me={id:'u',role:'vendedor',nome:'T'};
    const N=s=>String(s==null?'':s).replace(/<[^>]+>/g,'').replace(/[\u00a0\u202f\u2009\u2060]/g,' ').replace(/\s+/g,' ').trim();
    const base={natureza:'MN',iva:23,modo:'civa',fv:2,pvb:'35000',isv:'0',sgpu:'0',mg_fixa_pct:'6',mg_var_pct:'3.5'};
    // um caso: devolve o que a ficha diz (função e ecrã). neg: null (solta) | 'novo' (+ form) | id (+ records)
    const caso=(fm,neg,recs,form)=>{S.fm=Object.assign({},base,fm);S.fmNeg=neg===undefined?null:neg;S.records=recs||[];S.form=form||null;
      const c=fmCalc(),r=fmRetoma(c);const d=document.createElement('div');d.innerHTML=renderFichaMargem();
      const inp=d.querySelector('input[data-fm="retoma_valor"]'),fim=d.querySelector('tr.fm-ret-fim'),lin=inp&&inp.closest('tr'),fl=lin&&lin.querySelector('.fm-l');
      return {valor:r.valor,venda:r.venda,dif:r.dif,final:N(r.final),linha:N(r.linha),dica:N(r.dica),doNegocio:r.doNegocio,
        fim:fim?N(fim.textContent):null,inp:inp?{v:inp.value,ph:inp.placeholder,tipo:inp.type,cls:inp.className}:null,etiqueta:fl?N(fl.textContent):null,
        sep:[...d.querySelectorAll('tr.fm-sep')].map(t=>N(t.textContent)).pop()};};
    const O={};
    // o exemplo do chefe: proposto 30 000, retoma 25 000 → «Sua moto mais 5 000»
    O.exemplo=caso({preco_venda:'30000',retoma_valor:'25000'});
    O.semRetoma=caso({preco_venda:'30000'});
    O.centimos=caso({preco_venda:'12500',retoma_valor:'4000.5'});
    O.recebe=caso({preco_venda:'20000',retoma_valor:'25000'});
    O.igual=caso({preco_venda:'25000',retoma_valor:'25000'});
    O.semVenda=caso({retoma_valor:'25000'});
    O.zero=caso({preco_venda:'30000',retoma_valor:'0'});
    O.espacos=caso({preco_venda:'30000',retoma_valor:'  '});
    // do negócio: ficha sem valor + negócio com retoma e valor
    const neg=(o)=>[Object.assign({id:5,status:'Funil'},o)];
    O.doNeg=caso({preco_venda:'30000'},'5',neg({retoma:'Sim',retoma_valor:25000}));
    O.doNegTxt=caso({preco_venda:'30000'},'5',neg({retoma:'Sim',retoma_valor:'25000.50'}));
    O.proprioDifere=caso({preco_venda:'30000',retoma_valor:'20000'},'5',neg({retoma:'Sim',retoma_valor:25000}));
    O.proprioIgual=caso({preco_venda:'30000',retoma_valor:'25000'},'5',neg({retoma:'Sim',retoma_valor:25000}));
    O.negSemValor=caso({preco_venda:'30000'},'5',neg({retoma:'Sim',retoma_valor:null}));
    O.negSemValor0=caso({preco_venda:'30000'},'5',neg({retoma:'Sim',retoma_valor:0}));
    O.negNaoTem=caso({preco_venda:'30000'},'5',neg({retoma:'Não',retoma_valor:25000}));      // valor antigo de um negócio que deixou de ter retoma
    O.negOutro=caso({preco_venda:'30000'},'5',[{id:9,retoma:'Sim',retoma_valor:25000}]);       // o negócio da ficha não está na lista
    O.negProprioSemRet=caso({preco_venda:'30000',retoma_valor:'21000'},'5',neg({retoma:'Não',retoma_valor:null}));
    // rascunho de um negócio novo (os dados estão no formulário)
    O.novo=caso({preco_venda:'30000'},'novo',[],{retoma:'Sim',retoma_valor:'18000'});
    O.novoNao=caso({preco_venda:'30000'},'novo',[],{retoma:'Não',retoma_valor:'18000'});
    // solta: o negócio não conta, mesmo havendo registos
    O.solta=caso({preco_venda:'30000'},null,neg({retoma:'Sim',retoma_valor:25000}));
    // a retoma não mexe em nada do resto: margem, comissão, esforço, aprovação, desconto, PVP… (é o objeto todo da conta)
    const igual=(fm,x)=>{S.fmNeg=null;S.fm=Object.assign({},base,fm);const a=JSON.stringify(fmCalc());S.fm=Object.assign({},base,fm,x);return a===JSON.stringify(fmCalc());};
    const cheia={preco_venda:'31000',compart_conc:'77',subv_conc:'60',pac:'200',apoio:'500',protocolo_pct:'1',recondicionamento:'123',pvp_plat:'35000'};
    O.contasIguais=[igual({preco_venda:'30000'},{retoma_valor:'25000'}),igual(cheia,{retoma_valor:'25000'}),igual(cheia,{retoma_valor:'999999'}),igual({preco_venda:'34000'},{retoma_valor:'1'})];
    // guardar: ficha solta (neste dispositivo) e rascunho do negócio novo
    S.screen='ficha';S.fmNeg=null;S.fm=Object.assign({},base,{preco_venda:'30000'});try{localStorage.removeItem('bc_fm');}catch(e){}
    fmSet('retoma_valor','25000');O.solta_guardada=(JSON.parse(localStorage.getItem('bc_fm')||'{}')||{}).retoma_valor;
    S.fmNeg='novo';S.form={retoma:'Não'};S.fm=Object.assign({},base,{preco_venda:'30000'});fmSet('retoma_valor','21000');O.novo_guardada=(S.fmRascunho||{}).retoma_valor;
    S.fmNeg=null;S.fmRascunho=null;try{localStorage.removeItem('bc_fm');}catch(e){}
    // PDF: o exemplo, a mesma ficha sem retoma e o pior caso (nomes compridos, todas as linhas, aviso de aprovação) com retoma
    const pdf=fm=>{S.fmNeg=null;S.records=[];S.form=null;S.fm=fm;let cap='';const o=window.open;window.open=()=>({document:{open(){},write(h){cap+=h},close(){}},focus(){},print(){}});fmPDF();window.open=o;return cap;};
    const cheio={natureza:'MN',iva:23,modo:'civa',fv:2,pvb:'10000',isv:'0',sgpu:'0',mg_fixa_pct:'6',mg_var_pct:'3.5',preco_venda:'9050',compart_conc:'77',subv_conc:'60',pvp_plat:'10000',
      cliente:'Maria Antónia Fernandes de Albuquerque e Castro Sobrinho',modelo:'R 1300 GS Adventure Option 719 Triple Black com pack conforto',proposta:'PRP-2026-000123',
      pagamento:'BMW Financial Services',tipo:'Empresa',recondicionamento:'123',ofertas:'50',protocolo_pct:'2',apoio_demo_pct:'1',apoio_adic_pct:'0.5',depreciacoes:'100',
      apoio:'50',pac:'200',bsi:'300',acess_marca:'150',acess_conc:'80',ecovalor:'5',iuc_s:'20',transporte:'150'};
    O.pdfExemplo=pdf(Object.assign({},base,{preco_venda:'30000',retoma_valor:'25000'}));
    O.pdfSem=pdf(Object.assign({},base,{preco_venda:'30000'}));
    O.pdfSoRetoma=pdf(Object.assign({},base,{retoma_valor:'25000'}));
    O.pdfCheio=pdf(Object.assign({},cheio,{retoma_valor:'8000'}));
    O.pdfCheioSem=pdf(cheio);
    return O;});
  const medir=async html=>{const q=await b.newPage();await q.setContent(html);await q.waitForTimeout(200);
    const r=await q.evaluate(()=>{const N=s=>s.replace(/[\u00a0\u202f\u2009\u2060]/g,' ').replace(/\s+/g,' ').trim();
      const ret=document.querySelector('.ret'),ass=document.querySelector('.ass');
      const vis=[...document.querySelectorAll('body *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
      const rgb=c=>(c.match(/\d+(\.\d+)?/g)||[]).map(Number);
      const vermelhos=[...document.querySelectorAll('body *')].filter(e=>!e.matches('.sg,.sw')).filter(e=>{const [r,g,b2,a]=rgb(getComputedStyle(e).backgroundColor);return (a===undefined||a>0)&&r>200&&r-g>10&&r-b2>10;}).map(e=>e.className);
      const cor=ret?rgb(getComputedStyle(ret).color):[0,0,0],corB=ret&&ret.querySelector('b')?rgb(getComputedStyle(ret.querySelector('b')).color):[0,0,0];
      return {n:document.querySelectorAll('.ret').length,ret:ret?N(ret.textContent):null,negrito:ret&&ret.querySelector('b')?N(ret.querySelector('b').textContent):null,
        antes:!!ret&&!!ret.previousElementSibling&&ret.previousElementSibling.classList.contains('nota')&&!ret.previousElementSibling.classList.contains('ret'),depois:!!ret&&ret.nextElementSibling===ass,
        fonte:ret?parseFloat(getComputedStyle(ret).fontSize):null,minimo:Math.min(...vis.map(e=>parseFloat(getComputedStyle(e).fontSize))),
        cinzento:Math.abs(cor[0]-cor[1])<=8&&Math.abs(cor[1]-cor[2])<=8&&Math.abs(corB[0]-corB[1])<=8&&Math.abs(corB[1]-corB[2])<=8,
        blocos:[...document.querySelectorAll('.bt')].map(e=>e.firstChild.textContent).join('|'),iva:document.querySelectorAll('.iva').length,vermelhos:vermelhos.join(','),
        fundo:Math.round(document.body.getBoundingClientRect().height-ass.getBoundingClientRect().bottom),assinaturas:document.querySelectorAll('.ass .ln').length,
        dentro:document.documentElement.scrollWidth<=document.documentElement.clientWidth&&[...document.querySelectorAll('.kp,.esf,.cols,.ass,table.r,.ret')].every(e=>e.getBoundingClientRect().right<=document.body.getBoundingClientRect().right+0.5)};});
    const pdf=await q.pdf({preferCSSPageSize:true,printBackground:true});r.paginas=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;await q.close();return r;};
  const P={exemplo:await medir(R.pdfExemplo),sem:await medir(R.pdfSem),soRetoma:await medir(R.pdfSoRetoma),cheio:await medir(R.pdfCheio),cheioSem:await medir(R.pdfCheioSem)};
  // No ecrã, escrever o valor na ficha (como o vendedor): o fim da tabela acompanha
  await p.evaluate(()=>{S.screen='ficha';S.fmNeg=null;S.records=[];S.form=null;S.fm={natureza:'MN',iva:23,modo:'civa',fv:2,pvb:'35000',isv:'0',sgpu:'0',mg_fixa_pct:'6',mg_var_pct:'3.5',preco_venda:'30000'};render();});
  await p.waitForTimeout(150);
  const SEL='input[data-fm="retoma_valor"]';const antes=await p.evaluate(()=>({fim:!!document.querySelector('tr.fm-ret-fim')}));
  await p.fill(SEL,'25000');await p.dispatchEvent(SEL,'change');await p.waitForTimeout(250);
  const tela=await p.evaluate(()=>{const N=s=>String(s==null?'':s).replace(/[\u00a0\u202f\u2009\u2060]/g,' ').replace(/\s+/g,' ').trim();const f=document.querySelector('tr.fm-ret-fim');
    const t=[...document.querySelectorAll('.fm-tbl')].pop(),ult=t&&[...t.querySelectorAll('tbody tr')].pop(),pen=t&&[...t.querySelectorAll('tbody tr')].slice(-2,-1)[0];
    const cs=f?getComputedStyle(f.firstElementChild):null;
    return {fim:f?N(f.textContent):null,valor:document.querySelector('input[data-fm="retoma_valor"]').value,ultima:ult===f,penultimaRetoma:!!pen&&!!pen.querySelector('input[data-fm="retoma_valor"]'),
      alinhado:cs&&cs.textAlign,tamanho:cs&&parseFloat(cs.fontSize),guardada:(JSON.parse(localStorage.getItem('bc_fm')||'{}')||{}).retoma_valor,
      mais:document.querySelectorAll('input[data-fm="retoma_valor"]').length,larg:document.documentElement.scrollWidth<=document.documentElement.clientWidth};});
  await p.fill(SEL,'');await p.dispatchEvent(SEL,'change');await p.waitForTimeout(250);
  const limpa=await p.evaluate(()=>({fim:!!document.querySelector('tr.fm-ret-fim'),campo:document.querySelector('input[data-fm="retoma_valor"]').value}));
  // telemóvel: o fim da tabela cabe na largura
  const t=await b.newPage({viewport:{width:375,height:740},isMobile:true,hasTouch:true});
  await t.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await t.goto('file://'+FILE);await t.waitForTimeout(300);
  const tel=await t.evaluate(()=>{S.me={id:'u',role:'vendedor',nome:'T'};S.screen='ficha';S.fmNeg=null;S.fm={natureza:'MN',iva:23,modo:'civa',fv:2,pvb:'35000',isv:'0',sgpu:'0',mg_fixa_pct:'6',mg_var_pct:'3.5',preco_venda:'30000',retoma_valor:'25000'};render();
    const f=document.querySelector('tr.fm-ret-fim'),w=[...document.querySelectorAll('.fm-tbl')].pop(),i=document.querySelector('input[data-fm="retoma_valor"]');
    const fr=f.getBoundingClientRect(),wr=(w.parentElement||w).getBoundingClientRect();
    return {larg:document.documentElement.scrollWidth<=document.documentElement.clientWidth,dentro:fr.right<=wr.right+1&&fr.left>=wr.left-1,input:i.getBoundingClientRect().width>40};});
  const E=R.exemplo;
  const ok={
    'exemplo do chefe: proposto 30 000 − retoma 25 000 = «Sua moto mais 5 000 €»':E.valor===25000&&E.venda===30000&&E.dif===5000&&E.final==='Sua moto mais 5 000 €'&&E.linha==='Valor proposto de venda 30 000 € − retoma 25 000 € = Sua moto mais 5 000 €',
    'ecrã: no fim da tabela, a linha pequena com a conta e o campo «Valor da retoma»':E.fim===E.linha&&E.inp&&E.inp.v==='25000'&&E.inp.tipo==='number'&&/^Valor da retoma/.test(E.etiqueta)&&/^Retoma/.test(E.sep||''),
    'sem retoma: o campo está lá (vazio) e não há linha nenhuma':R.semRetoma.valor==null&&R.semRetoma.fim==null&&R.semRetoma.linha===''&&R.semRetoma.inp&&R.semRetoma.inp.v===''&&R.semRetoma.inp.ph==='valor da retoma',
    'cêntimos só quando existem: 12 500 − 4 000,50 = «Sua moto mais 8 499,50 €»':R.centimos.final==='Sua moto mais 8 499,50 €'&&/retoma 4 000,50 €/.test(R.centimos.linha),
    'retoma acima do valor proposto: «Sua moto e recebe 5 000 €»':R.recebe.final==='Sua moto e recebe 5 000 €'&&R.recebe.dif===-5000,
    'retoma igual ao valor proposto: «Sua moto, sem diferença a pagar»':R.igual.final==='Sua moto, sem diferença a pagar'&&R.igual.dif===0,
    'sem valor proposto: só diz a retoma, sem inventar a diferença':R.semVenda.valor===25000&&R.semVenda.dif==null&&R.semVenda.final===''&&R.semVenda.linha==='Retoma 25 000 €'&&R.semVenda.fim===R.semVenda.linha,
    'retoma a 0 ou só espaços conta como sem retoma':R.zero.valor==null&&R.zero.linha===''&&R.espacos.valor==null&&R.espacos.linha==='',
    'ficha sem valor usa o do negócio com retoma («do negócio…», valor sugerido no campo vazio)':R.doNeg.valor===25000&&R.doNeg.final==='Sua moto mais 5 000 €'&&R.doNeg.doNegocio&&/^do negócio/.test(R.doNeg.dica)&&R.doNeg.inp.v===''&&R.doNeg.inp.ph==='25000'&&/do negócio/.test(R.doNeg.etiqueta)&&R.doNeg.fim===R.doNeg.linha,
    'valor do negócio guardado como texto com ponto decimal':R.doNegTxt.valor===25000.5&&R.doNegTxt.final==='Sua moto mais 4 999,50 €',
    'o valor escrito na ficha ganha ao do negócio e a ficha mostra o do negócio':R.proprioDifere.valor===20000&&R.proprioDifere.final==='Sua moto mais 10 000 €'&&!R.proprioDifere.doNegocio&&R.proprioDifere.dica==='no negócio: 25 000 €'&&R.proprioDifere.inp.v==='20000',
    'valor igual ao do negócio: sem aviso':R.proprioIgual.valor===25000&&R.proprioIgual.dica===''&&R.proprioIgual.inp.v==='25000',
    'negócio com retoma mas sem valor (ou a 0): avisa e não inventa':R.negSemValor.valor==null&&R.negSemValor.linha===''&&R.negSemValor.dica==='o negócio tem retoma, ainda sem valor'&&R.negSemValor0.valor==null&&R.negSemValor0.dica==='o negócio tem retoma, ainda sem valor',
    'negócio que já não tem retoma («Não»): o valor antigo não conta':R.negNaoTem.valor==null&&R.negNaoTem.linha===''&&R.negNaoTem.dica==='',
    'negócio que não está na lista: não conta':R.negOutro.valor==null&&R.negOutro.linha==='',
    'valor escrito na ficha vale mesmo que o negócio não tenha retoma':R.negProprioSemRet.valor===21000&&R.negProprioSemRet.final==='Sua moto mais 9 000 €',
    'rascunho de negócio novo: usa a retoma do formulário':R.novo.valor===18000&&R.novo.final==='Sua moto mais 12 000 €'&&R.novo.doNegocio&&R.novoNao.valor==null,
    'ficha solta: só conta o que está escrito na ficha':R.solta.valor==null&&R.solta.linha===''&&R.solta.dica==='',
    'a retoma não mexe nas contas (margem, comissão, esforço, aprovação, desconto, PVP)':R.contasIguais.every(Boolean)&&R.contasIguais.length===4,
    'o valor escrito fica guardado (ficha solta neste dispositivo; rascunho do negócio novo)':R.solta_guardada==='25000'&&R.novo_guardada==='21000',
    'ao escrever no campo, o fim da tabela muda; ao limpar, a linha desaparece':antes.fim===false&&tela.fim==='Valor proposto de venda 30 000 € − retoma 25 000 € = Sua moto mais 5 000 €'&&tela.valor==='25000'&&tela.guardada==='25000'&&limpa.fim===false&&limpa.campo==='',
    'a linha é a última da tabela, pequena e à direita; só há um campo de retoma':tela.ultima&&tela.penultimaRetoma&&tela.alinhado==='right'&&tela.tamanho<=12&&tela.mais===1&&tela.larg,
    'telemóvel: a linha e o campo cabem na largura':tel.larg&&tel.dentro&&tel.input,
    'PDF do exemplo: uma linha pequena a seguir à nota, antes das assinaturas, com a conta e o final':P.exemplo.n===1&&P.exemplo.ret==='Valor proposto de venda 30 000 € − retoma 25 000 € = Sua moto mais 5 000 €'&&P.exemplo.negrito==='Sua moto mais 5 000 €'&&P.exemplo.antes&&P.exemplo.depois,
    'PDF sem retoma: nada é acrescentado':P.sem.n===0&&P.sem.ret==null,
    'PDF sem valor proposto: só «Retoma 25 000 €»':P.soRetoma.ret==='Retoma 25 000 €'&&P.soRetoma.antes&&P.soRetoma.depois,
    'PDF: continua numa única folha, com as assinaturas no fundo e a letra ≥ 7 pt (9,33 px)':[P.exemplo,P.sem,P.soRetoma].every(x=>x.paginas===1&&Math.abs(x.fundo)<=1&&x.assinaturas===3&&x.minimo>=9.33&&x.dentro)&&P.exemplo.fonte>=9.33,
    'PDF: nada de novo a cores (só o aviso de aprovação) e a linha em cinzento/preto':[P.exemplo,P.cheio].every(x=>!/\bret\b/.test(x.vermelhos))&&P.exemplo.cinzento&&P.cheio.cinzento&&P.exemplo.vermelhos===P.sem.vermelhos&&P.cheio.vermelhos===P.cheioSem.vermelhos,
    'PDF: os blocos e as linhas «c/IVA» ficam como estavam':P.exemplo.blocos===P.sem.blocos&&P.exemplo.iva===P.sem.iva&&P.cheio.blocos===P.cheioSem.blocos&&P.cheio.iva===P.cheioSem.iva&&P.cheio.iva===3,
    'PDF do pior caso (nomes compridos, todas as linhas, aviso) + retoma: uma folha, assinaturas no fundo':P.cheio.paginas===1&&P.cheioSem.paginas===1&&P.cheio.n===1&&P.cheio.ret==='Valor proposto de venda 9 050 € − retoma 8 000 € = Sua moto mais 1 050 €'&&Math.abs(P.cheio.fundo)<=1&&P.cheio.minimo>=9.33&&P.cheio.dentro&&P.cheio.antes&&P.cheio.depois,
    'sem erros JS':!erros.length};
  let f=0;for(const [k,v] of Object.entries(ok)){console.log((v?'✓ ':'✗ ')+k);if(!v)f++;}
  if(f){console.log(JSON.stringify({R:Object.fromEntries(Object.entries(R).filter(([k])=>!/^pdf/.test(k))),P,tela,limpa,antes,tel,erros}).slice(0,6000));}
  console.log(f?`FALHOU (${f})`:'Retoma no fim da ficha correta');await b.close();process.exit(f?1:0);
})();
