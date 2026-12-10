// Ficha de margem: esforço = (desconto ao cliente % + custos do concessionário %) acima da MG. FIXA, tudo sobre Model and Options s/IVA.
// Só a MG. FIXA não é esforço (regra do chefe, 16/11/2026): os apoios da BMW também são esforço e cobrem a sua parte (esfApoiosPct);
// o resto sai da MG. VARIÁVEL (esfConcPct). Vai à chefia todo o esforço acima da MG. VARIÁVEL, com ou sem apoios.
// Exceção (decisão do chefe, 10/12/2026): o APOIO (€) já vem descontado no PVP da plataforma e não conta como esforço, como o PAC.
// A parte da variável tem de bater certo com a margem: esfConc = MG. VARIÁVEL − margem/base (quando positivo).
const {chromium}=require('playwright');const path=require('path');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
(async()=>{
  const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});const p=await b.newPage();
  await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await p.goto('file://'+FILE);await p.waitForTimeout(300);
  const casos=await p.evaluate(()=>{S.me={id:'u',role:'vendedor',nome:'T'};
    const base={natureza:'MN',iva:23,modo:'civa',fv:2,pvb:'10000',isv:'0',sgpu:'0',mg_fixa_pct:'6',mg_var_pct:'3,5'};
    const pv=d=>String(10000-d*(10000/1.23)*1.23);
    const C=[['9,5 % sem custos',{preco_venda:'9050'},3.5,0],['9,5 % + comparticipação 77 € s/IVA',{preco_venda:'9050',compart_conc:'77'},4.447,-77],
      ['9,5 % + subvenção 77 € s/IVA (igual à comparticipação)',{preco_venda:'9050',subv_conc:'77'},4.447,-77],
      ['9,5 % + comparticipação 77 € + subvenção 77 €',{preco_venda:'9050',compart_conc:'77',subv_conc:'77'},5.394,-154],
      ['9,5 % + preparação 123 € c/IVA',{preco_venda:'9050',recondicionamento:'123'},4.73,-100],['5 % sem custos',{preco_venda:pv(0.05)},0,null],
      ['5 % + comparticipação 77 €',{preco_venda:pv(0.05),compart_conc:'77'},0,null],['5 % + comparticipação 500 €',{preco_venda:pv(0.05),compart_conc:'500'},5.15,null],
      ['6 % exatos',{preco_venda:pv(0.06)},0,null],
      ['S 1000 RR real: apoio demo 6 % (da BMW) + comparticipação 275,12 €',{pvb:'21858.99',opc:'2890.99',isv:'245.14',sgpu:'0.78',bsi:'333',ecovalor:'1.9',iuc_s:'138.15',transporte:'925',apoio_demo_pct:'6',pvp_plat:'26148.99',compart_conc:'275.12',preco_venda:'22990'},2.305,237.5]];
    return C.map(([n,x,esf,marg])=>{S.fm=Object.assign({},base,x);const c=fmCalc();const e=c.esfConcPct*100;const ident=Math.max(0,3.5-c.margem/c.base*100);
      const soma=Math.abs(c.esforcoPct-c.esfApoiosPct-c.esfConcPct)<1e-12&&Math.abs(c.esforcoPct-Math.max(0,c.descCliPct+c.internosPct-c.margFixaPct))<1e-12&&(x.apoio_demo_pct?Math.abs(c.esforcoPct*100-8.305)<0.01&&Math.abs(c.esfApoiosPct-0.06)<1e-9:c.esfApoiosPct===0);
      return {n,esf:+e.toFixed(3),esperado:esf,ok:soma&&Math.abs(e-esf)<0.01&&Math.abs(e-ident)<0.001&&(marg==null||Math.abs(c.margem-marg)<0.01)};});});
  // Caso real (demo S 1000 RR): a plataforma mostra o PVP sem o apoio demo; o apoio demo não conta para o esforço.
  const real=await p.evaluate(()=>{S.fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'245.14',sgpu:'0.78',pvb:'21858.99',opc:'2890.99',bsi:'333',ecovalor:'1.9',iuc_s:'138.15',transporte:'925',
      mg_fixa_pct:'6',mg_var_pct:'3.5',apoio_demo_pct:'6',compart_conc:'275.12',preco_venda:'22990',pvp_plat:'26148.99'};const c=fmCalc();
    return {pvp:+c.pvpDesc.toFixed(2),pvpPlat:+c.pvpPlat.toFixed(2),difPlat:+c.difPlat.toFixed(2),margem:+c.margem.toFixed(2),esf:+(c.esfConcPct*100).toFixed(2),tot:+(c.esforcoPct*100).toFixed(2),ap:+(c.esfApoiosPct*100).toFixed(2),desc:+(c.descCliPct*100).toFixed(2)};});
  const realOk=Math.abs(real.pvp-24682.08)<0.02&&Math.abs(real.difPlat)<=0.05&&Math.abs(real.margem-237.5)<0.05&&Math.abs(real.esf-2.31)<0.01&&Math.abs(real.tot-8.31)<0.01&&real.ap===6;
  casos.push({n:'demo S 1000 RR: esforço '+real.tot+' %, apoio demo cobre '+real.ap+' %, variável (PVP plataforma '+real.pvpPlat+', dif. '+real.difPlat+', margem '+real.margem+')',esf:real.esf,esperado:2.31,ok:realOk});
  // O PAC entra nos Diversos da plataforma (o PVP da plataforma já vem sem ele); protocolo e apoio adicional ficam fora.
  // PAC 200 € + protocolo 2 % + apoio adicional 1 %: PVP da plataforma = PVP (c/ impostos) − PAC = 9 800 €.
  const apoios=await p.evaluate(()=>{S.fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'0',sgpu:'0',pvb:'10000',mg_fixa_pct:'6',mg_var_pct:'3.5',pac:'200',protocolo_pct:'2',apoio_adic_pct:'1',pvp_plat:'9800',preco_venda:'9000'};
    const c=fmCalc();return {plat:+c.pvpPlat.toFixed(2),dif:+c.difPlat.toFixed(2),desc:+(c.descCliPct*100).toFixed(3),descEsperado:+((9800-9000)/1.23/(10000/1.23)*100).toFixed(3),descEsf:+(c.descEsfPct*100).toFixed(3),esf:+(c.esfConcPct*100).toFixed(3),tot:+(c.esforcoPct*100).toFixed(3),ap:+(c.esfApoiosPct*100).toFixed(3),apDisp:+(c.apoiosEsfPct*100).toFixed(3),ident:+Math.max(0,3.5-c.margem/c.base*100).toFixed(3)};});
  casos.push({n:'PAC nos Diversos da plataforma; protocolo e apoio adicional fora (PVP plataforma '+apoios.plat+', dif. '+apoios.dif+', desconto '+apoios.desc+' %, p/ esforço '+apoios.descEsf+' %)',esf:apoios.esf,esperado:apoios.ident,
    ok:apoios.plat===9800&&Math.abs(apoios.dif)<=0.05&&apoios.desc===apoios.descEsperado&&apoios.desc>apoios.descEsf&&Math.abs(apoios.esf-apoios.ident)<0.001&&apoios.tot===2&&apoios.ap===2&&apoios.apDisp===3});
  // Caso real (M 1000 XR, 03/11/2026): PAC 1 080 € nos Diversos da plataforma. A plataforma mostra PVP 28 474,40 € e
  // desconto 7,39 % (1 606,42 € s/IVA) com 26 498,50 €. Antes a ficha media contra o PVP sem o PAC e dava 11,42 %.
  const xr=await p.evaluate(()=>{const fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'245.14',sgpu:'0.78',pvb:'27549.04',opc:'-509.99',bsi:'1590',ecovalor:'1.9',transporte:'922.5',
      pac:'1080',mg_fixa_pct:'6',mg_var_pct:'3.5',compart_conc:'275.12',pvp_plat:'28474.4'};
    S.fm=Object.assign({},fm,{preco_venda:'26498.50'});const a=fmCalc();S.fm=Object.assign({},fm,{preco_venda:'26500'});const c=fmCalc();
    S.screen='ficha';S.fmNeg=null;render();const tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
    const linha=lb=>tx([...document.querySelectorAll('.fm-tbl tr')].find(t=>t.querySelector('.fm-l')&&t.querySelector('.fm-l').textContent.startsWith(lb)));
    let cap='';const o=window.open;window.open=()=>({document:{open(){},write(h){cap+=h},close(){}},focus(){},print(){}});fmPDF();window.open=o;
    return {plat:+a.pvpPlat.toFixed(2),dif:+a.difPlat.toFixed(2),descA:+a.descCli.toFixed(2),pctA:+(a.descCliPct*100).toFixed(2),pctC:+(c.descCliPct*100).toFixed(2),
      margem:+c.margem.toFixed(2),esf:+(c.esforcoPct*100).toFixed(2),kpi:tx(document.querySelector('.fm-kpis .kpi-c')),linhaPlat:linha('PVP na plataforma'),ver:tx(document.querySelector('.fm-ver')),
      desc:linha('Desconto ao cliente'),pdfPvp:/PVP<\/div><div class="rv">28 474<span class="u"> €<\/span>/.test(cap.replace(/\u2060/g,'').replace(/[\u00a0\u202f\u2009]/g,' '))&&/já sem o PAC/.test(cap),pdfDesc:/Desconto ao cliente[\s\S]{0,200}?7,38 %/.test(cap.replace(/\u2060/g,'').replace(/[\u00a0\u202f\u2009]/g,' '))};});
  casos.push({n:'M 1000 XR: desconto igual à plataforma (PVP '+xr.plat+', '+xr.pctA+' % = '+xr.descA+' € com 26 498,50 €; '+xr.pctC+' % com 26 500 €; KPI «'+xr.kpi+'»)',esf:xr.esf,esperado:2.65,
    ok:Math.abs(xr.plat-28474.4)<=0.02&&Math.abs(xr.dif)<=0.05&&xr.pctA===7.39&&Math.abs(xr.descA-1606.42)<=0.02&&xr.pctC===7.38&&xr.margem===184.76&&xr.esf===2.65&&
      /28\s474 €/.test(xr.kpi.replace(/[\u00a0\u202f]/g,' '))&&/já sem o PAC/.test(xr.kpi)&&/28\s474,4\d €/.test(xr.linhaPlat.replace(/[\u00a0\u202f]/g,' '))&&/bate com a plataforma/.test(xr.ver)&&/7,38 %/.test(xr.desc)&&/já sem o PAC/.test(xr.desc)&&xr.pdfPvp&&xr.pdfDesc});
  // Engano a escrever o PVP da plataforma (+10 €): o desconto ao cliente não muda, só aparece a diferença (caso F 900 R de 22/10)
  const engano=await p.evaluate(()=>{const fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'0',sgpu:'0',pvb:'10000',mg_fixa_pct:'6',mg_var_pct:'3.5',preco_venda:'9300'};
    S.fm=Object.assign({},fm);const a=fmCalc();S.fm=Object.assign({},fm,{pvp_plat:(a.pvpPlat+10).toFixed(2)});const c=fmCalc();
    return {sem:+a.descCli.toFixed(2),com:+c.descCli.toFixed(2),pct:+(c.descCliPct*100).toFixed(3),pctSem:+(a.descCliPct*100).toFixed(3),dif:+c.difPlat.toFixed(2),venda:+(a.pvpPlat-a.descCli*a.k).toFixed(2)};});
  casos.push({n:'engano de +10 € no PVP da plataforma não muda o desconto (desconto '+engano.com+' €, dif. '+engano.dif+')',esf:engano.pct,esperado:engano.pctSem,
    ok:engano.sem===engano.com&&engano.pct===engano.pctSem&&Math.abs(engano.dif-10)<0.01&&Math.abs(engano.venda-9300)<0.01});
  // Caso real (F 900 R, 10/12/2026): PAC 1 189 € e APOIO 1 000 €, e a plataforma desconta os dois ao PVP: mostra PVP 13 278,43 € e
  // desconto 632,87 € (7,14 %) com 12 500 €. A ficha media contra 14 278,43 € (só sem o PAC) e dava 1 445,88 € (16,31 %).
  // O APOIO (€) deixa de contar como esforço, como o PAC (decisão do chefe, 10/12/2026): o esforço (2,02 %) mede-se contra o PVP da
  // plataforma e fica dentro da variável, sem aprovação. A margem e a comissão não mudam. O esforço é o mesmo de uma ficha sem APOIO
  // com o mesmo desconto ao cliente. Protocolo, apoio demo e apoio adicional continuam a contar (casos de 16/11/2026, mais abaixo).
  const ap=await p.evaluate(()=>{const fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'245.14',sgpu:'0.78',pvb:'9664.04',opc:'1542',bsi:'1351.01',acess_marca:'1844.37',ecovalor:'1.9',iuc_s:'138.15',
      transporte:'925',pac:'1189',apoio:'1000',mg_fixa_pct:'8',mg_var_pct:'3.5',compart_conc:'255.55',preco_venda:'12500'};
    S.fm=Object.assign({},fm,{pvp_plat:'13278.43'});const a=fmCalc();
    S.fm=Object.assign({},fm,{pvp_plat:'13278.88'});const g=fmCalc();                       // o engano de 0,45 € ao escrever o PVP da plataforma
    S.fm=Object.assign({},fm,{apoio:'',preco_venda:'13500'});const ss=fmCalc();             // sem APOIO e com o mesmo desconto ao cliente (632,87 €)
    S.fm=Object.assign({},fm,{pvp_plat:'13278.43'});S.screen='ficha';S.fmNeg=null;render();
    const tx=e=>e?e.textContent.replace(/[\u00a0\u202f\u2009]/g,' ').replace(/\s+/g,' ').trim():'';
    const linha=lb=>tx([...document.querySelectorAll('.fm-tbl tr')].find(t=>t.querySelector('.fm-l')&&t.querySelector('.fm-l').textContent.startsWith(lb)));
    const kp=document.querySelectorAll('.fm-kpis .kpi-c');
    const ecra={pvp:tx(kp[0]),prop:tx(kp[1]),kpis:tx(document.querySelector('.fm-kpis')),ver:tx(document.querySelector('.fm-ver')),desc:linha('Desconto ao cliente'),platL:linha('PVP na plataforma'),
      apoioL:tx([...document.querySelectorAll('.fm-tbl tr')].find(t=>t.querySelector('.fm-l')&&t.querySelector('.fm-l').firstChild&&t.querySelector('.fm-l').firstChild.textContent==='APOIO')),
      esfN:tx(document.querySelector('.fm-esf-n')),esfSub:tx(document.querySelector('.fm-esf-sub')),linhas:[...document.querySelectorAll('.fm-esf-li')].map(tx)};
    S.fm=Object.assign({},fm,{pvp_plat:'13278.88'});render();ecra.ver2=tx(document.querySelector('.fm-ver'));
    S.fm=Object.assign({},fm,{pvp_plat:'13278.43'});
    let cap='';const o=window.open;window.open=()=>({document:{open(){},write(h){cap+=h},close(){}},focus(){},print(){}});fmPDF();window.open=o;
    const pdf=cap.replace(/⁠/g,'').replace(/[\u00a0\u202f\u2009]/g,' ');
    // o mesmo caso escrito s/IVA (vista «net») tem de dar o mesmo PVP e o mesmo desconto
    const antes={plat:a.pvpPlat,desc:a.descCli};fmSetModo('siva');const sv=fmCalc();fmSetModo('civa');
    // protocolo, apoio demo e apoio adicional continuam fora do PVP da plataforma
    S.fm=Object.assign({},fm,{apoio:'',protocolo_pct:'2',apoio_demo_pct:'1',apoio_adic_pct:'1',pvp_plat:''});const sa=fmCalc();
    return {tab:+a.pvpTab.toFixed(2),plat:+a.pvpPlat.toFixed(2),dif:+a.difPlat.toFixed(2),difG:+g.difPlat.toFixed(2),desc:+a.descCli.toFixed(2),pct:+(a.descCliPct*100).toFixed(2),descG:+g.descCli.toFixed(2),
      esf:+(a.esforcoPct*100).toFixed(2),esfG:+(g.esforcoPct*100).toFixed(2),esfSem:+(ss.esforcoPct*100).toFixed(2),descSem:+ss.descCli.toFixed(2),
      apoiosEsf:+(a.apoiosEsfPct*100).toFixed(2),esfApoios:+(a.esfApoiosPct*100).toFixed(2),esfConc:+(a.esfConcPct*100).toFixed(2),
      marg:+a.margem.toFixed(2),margSem:+ss.margem.toFixed(2),com:+a.com.toFixed(2),aprovEsf:a.aprovEsforco,aprov:a.aprovacao,sem:a.platSem.join('+'),
      siva:{plat:+sv.pvpPlat.toFixed(2),desc:+sv.descCli.toFixed(2),mesmo:Math.abs(sv.pvpPlat-antes.plat)<1e-6&&Math.abs(sv.descCli-antes.desc)<1e-6},
      semApoio:{plat:+sa.pvpPlat.toFixed(2),tab:+sa.pvpTab.toFixed(2),sem:sa.platSem.join('+')},
      ecra,pdf:{pvp:/já sem o PAC e o APOIO; 15 467 € antes/.test(pdf),desc:/Desconto ao cliente[\s\S]{0,200}?7,14 %/.test(pdf),apoio:/APOIO no PVP/.test(pdf),antes:/antes do PAC e do APOIO/.test(pdf),
        esf:/<div class="ek">Esforço<\/div><div class="ev">2,0 %/.test(pdf),aprov:/<div class="aprov/.test(pdf)}};});
  const apOk=ap.tab===15467.43&&ap.plat===13278.43&&Math.abs(ap.dif)<=0.05&&ap.desc===632.87&&ap.pct===7.14&&ap.sem==='PAC+APOIO'&&
    ap.esf===2.02&&ap.esf===ap.esfSem&&ap.descSem===ap.desc&&ap.esfG===ap.esf&&                   // o APOIO não conta: o esforço é o de uma ficha sem APOIO com o mesmo desconto
    ap.apoiosEsf===0&&ap.esfApoios===0&&ap.esfConc===2.02&&                                       // e também não cobre esforço
    ap.marg===131.11&&ap.margSem===ap.marg&&ap.com===35&&!ap.aprovEsf&&!ap.aprov&&               // margem e comissão não mudam; deixa de pedir aprovação
    ap.difG===0.45&&ap.descG===ap.desc&&                                                  // o PVP escrito só confirma: o desconto e o esforço não mudam
    ap.siva.plat===13278.43&&ap.siva.desc===632.87&&ap.siva.mesmo&&
    ap.semApoio.plat===ap.semApoio.tab-1189&&ap.semApoio.sem==='PAC'&&                    // protocolo, apoio demo e adicional não baixam o PVP da plataforma
    /13 278 €/.test(ap.ecra.pvp)&&/já sem o PAC e o APOIO; 15 467 € antes/.test(ap.ecra.pvp)&&/desconto 7,1 %/.test(ap.ecra.prop)&&
    !/precisa aprovação/.test(ap.ecra.kpis)&&/^2,0 ?%$/.test(ap.ecra.esfN)&&/dentro da margem variável de 3,5 %/.test(ap.ecra.esfSub)&&
    /bate com a plataforma/.test(ap.ecra.ver)&&/diferença \+0,45 €/.test(ap.ecra.ver2)&&/a ficha calcula 13 278,43 €/.test(ap.ecra.ver2)&&
    /7,14 %/.test(ap.ecra.desc)&&/632,87 €/.test(ap.ecra.desc)&&/já sem o PAC e o APOIO/.test(ap.ecra.desc)&&!/1 445,88/.test(ap.ecra.desc)&&
    /13 278,43 €/.test(ap.ecra.platL)&&/não é desconto ao cliente/.test(ap.ecra.apoioL)&&/não conta para o esforço/.test(ap.ecra.apoioL)&&
    ap.ecra.linhas.some(l=>/^Desconto ao cliente.*7,1 %$/.test(l))&&ap.ecra.linhas.some(l=>/^Esforço.*2,0 %$/.test(l))&&
    !ap.ecra.linhas.some(l=>/^APOIO no PVP/.test(l))&&!ap.ecra.linhas.some(l=>/acima do PVP da plataforma/.test(l))&&
    ap.ecra.linhas.some(l=>/^Apoios.*Sem apoios nesta ficha.*O PAC e o APOIO não entram: o PVP da plataforma já vem sem eles/.test(l))&&
    ap.pdf.pvp&&ap.pdf.desc&&!ap.pdf.apoio&&ap.pdf.antes&&ap.pdf.esf&&!ap.pdf.aprov;
  if(!apOk)console.log('APOIO: '+JSON.stringify(ap));
  casos.push({n:'F 900 R com PAC + APOIO: desconto igual à plataforma (PVP '+ap.plat+', '+ap.pct+' % = '+ap.desc+' €; dif. '+ap.dif+'); o APOIO não conta como esforço (esforço '+ap.esf+' %, sem aprovação); margem '+ap.marg+' € e comissão '+ap.com+' € iguais',
    esf:ap.esf,esperado:ap.esfSem,ok:apOk});
  // Comparticipação em % do preço de custo (os dois com IVA), mostrada ao lado do campo e no PDF
  const cpc=await p.evaluate(()=>{S.fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'0',sgpu:'0',pvb:'12300',mg_fixa_pct:'6',mg_var_pct:'3.5',compart_conc:'255.55',preco_venda:'11800'};
    const c=fmCalc();S.screen='ficha';render();const el=document.querySelector('.fm-cpc');
    return {pct:c.compartCustoPct,esperado:255.55*c.k/c.custo,txt:el?el.textContent:''};});
  casos.push({n:'comparticipação = '+(cpc.pct*100).toFixed(2)+' % do preço de custo ('+cpc.txt+')',esf:+(cpc.pct*100).toFixed(2),esperado:+(cpc.esperado*100).toFixed(2),
    ok:Math.abs(cpc.pct-cpc.esperado)<1e-9&&cpc.txt.includes((cpc.esperado*100).toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2}))&&/do preço de custo/.test(cpc.txt)});
  // Subvenção: sem IVA em qualquer modo (mudar c/IVA ↔ s/IVA não lhe mexe), % do preço de custo ao lado e no PDF
  const subv=await p.evaluate(()=>{S.fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'0',sgpu:'0',pvb:'12300',mg_fixa_pct:'6',mg_var_pct:'3.5',compart_conc:'255.55',subv_conc:'100',preco_venda:'11800'};
    const c=fmCalc();S.screen='ficha';render();
    const linha=lb=>{const tr=[...document.querySelectorAll('tr')].find(t=>t.textContent.includes(lb));return tr?{tag:(tr.querySelector('.fm-tag,[class*="tag"]')||{}).textContent||'',pct:(tr.querySelector('.fm-cpc')||{}).textContent||'',inp:!!tr.querySelector('input[data-fm="subv_conc"]'),nota:tr.textContent}:null;};
    const L=linha('Subvenção Concessionário');
    fmSetModo('siva');const emSiva=S.fm.subv_conc;fmSetModo('civa');const deVolta=S.fm.subv_conc;
    let cap='';const o=window.open;window.open=()=>({document:{open(){},write(h){cap+=h},close(){}},focus(){},print(){}});fmPDF();window.open=o;
    const pdfLinha=(cap.match(/Subven[^<]*Concession[^<]*<span[^>]*>s\/IVA<\/span><\/td><td[^>]*>([^<]*)</)||[])[1]||'';
    return {pct:c.subvCustoPct,esperado:100*c.k/c.custo,custoInclui:Math.abs(c.custo-((12300/1.23-0)*1.23*1+(255.55+100)*1.23-c.desc*c.k))<0.01,L,emSiva,deVolta,pdfLinha,ajuda:/Comparticipação e a Subvenção Concessionário são sem IVA/.test(document.body.textContent)};});
  const pctTxt=(subv.esperado*100).toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2});
  casos.push({n:'subvenção = '+(subv.pct*100).toFixed(2)+' % do preço de custo, s/IVA, no ecrã e no PDF ('+(subv.L&&subv.L.pct)+' · PDF '+subv.pdfLinha+')',esf:+(subv.pct*100).toFixed(2),esperado:+(subv.esperado*100).toFixed(2),
    ok:Math.abs(subv.pct-subv.esperado)<1e-9&&subv.custoInclui&&!!subv.L&&subv.L.inp&&subv.L.pct.includes(pctTxt)&&/escreve-se sem IVA/.test(subv.L.nota)&&!/a única/.test(subv.L.nota)&&
      subv.emSiva==='100'&&subv.deVolta==='100'&&subv.pdfLinha.includes(pctTxt.replace('.',','))&&subv.ajuda});
  // Taxa de esforço (regra do chefe, 16/11/2026): MG. FIXA 6 % + apoios 5 % + 6 % + 10,5 % = 27,5 % de desconto → esforço 21,5 %
  // (tudo acima da fixa), coberto pelos apoios. Acima disso sai da variável; passando a variável vai à chefia.
  // O cartão mostra o número, a barra e a legenda; a explicação (como se chega ao esforço, quem o paga, preços-limite) é retrátil.
  const T=await p.evaluate(()=>{try{localStorage.removeItem('bm_fm_esf');}catch(e){}
    const fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'0',sgpu:'0',pvb:'10000',mg_fixa_pct:'6',mg_var_pct:'3,5',protocolo_pct:'5',apoio_demo_pct:'6',apoio_adic_pct:'10,5'};
    const lim=e=>e?e.textContent.replace(/[  ]/g,' ').replace(/\s+/g,' ').trim():'';const r3=n=>n==null?null:+(n*100).toFixed(3);
    const ver=x=>{S.fm=Object.assign({},fm,x);const c=fmCalc(),P=fmEsforcoPassos(c);S.screen='ficha';S.fmNeg=null;render();const el=document.querySelector('.fm-esf');
      return {esf:r3(c.esforcoPct),ap:r3(c.esfApoiosPct),conc:r3(c.esfConcPct),aprov:c.aprovEsforco,p0:P&&P.precoSemEsf,p1:P&&P.precoLimite,p2:P&&P.precoCoberto,marca:!!document.querySelector('.fm-esf-mk'),
        n:lim(document.querySelector('.fm-esf-n')),neg:!!document.querySelector('.fm-esf-n.neg'),sub:lim(document.querySelector('.fm-esf-sub')),leg:[...document.querySelectorAll('.fm-esf-lg')].map(lim),
        seg:[...document.querySelectorAll('.fm-esf-sg')].map(e=>e.className.replace('fm-esf-sg ','')+':'+parseFloat(e.style.width).toFixed(1)),
        linhas:[...document.querySelectorAll('.fm-esf-li')].map(lim),grupos:[...document.querySelectorAll('.fm-esf-gt')].map(lim),fechado:!!(document.querySelector('.fm-esf-b')||{}).hidden,
        kpi:lim([...document.querySelectorAll('.fm-kpis .kpi-c')].pop()),aviso:lim(document.querySelector('.fm-aprov')),txt:lim(el)};};
    const R={semPreco:ver({}),noLimite:ver({preco_venda:'7250'}),abaixoFixa:ver({preco_venda:'9500'}),dentro:ver({preco_venda:'9200'}),meio:ver({preco_venda:'8000'}),esf15:ver({preco_venda:'7100'}),chefia:ver({preco_venda:'6800'}),
      compart:ver({preco_venda:'7250',compart_conc:'81.30'}),semApoios:ver({protocolo_pct:'',apoio_demo_pct:'',apoio_adic_pct:'',preco_venda:'9050'}),semFixa:ver({mg_fixa_pct:'',preco_venda:'7250'})};
    // retrátil: abre com o botão, fica aberto ao voltar a desenhar e ao recarregar (guardado no browser); o foco não sai do botão
    ver({preco_venda:'7100',compart_conc:'81.30'});const bt=document.querySelector('[data-action="fm-esf-toggle"]');const a0=bt.getAttribute('aria-expanded');bt.focus();bt.click();
    const a1=bt.getAttribute('aria-expanded'),vis1=!document.querySelector('.fm-esf-b').hidden,foco=document.activeElement===bt;render();
    R.retratil={a0,a1,vis1,foco,aposRender:!document.querySelector('.fm-esf-b').hidden&&document.querySelector('[data-action="fm-esf-toggle"]').getAttribute('aria-expanded')==='true',guardado:localStorage.getItem('bm_fm_esf')};
    return R;});
  await p.setViewportSize({width:1100,height:900});await p.evaluate(()=>{render();const e=document.querySelector('.fm-esf');if(e)e.scrollIntoView({block:'center'});});
  await p.screenshot({path:path.join(__dirname,'ficha_esforco.png')});
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{S.sidebarOpen=false;render();window.scrollTo(0,0);const e=document.querySelector('.fm-esf');if(e)e.scrollIntoView({block:'start'});const m=document.querySelector('.main,main');});
  const telLarg=await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);await p.screenshot({path:path.join(__dirname,'ficha_esforco_telemovel.png'),fullPage:false});
  await p.evaluate(()=>{document.querySelector('[data-action="fm-esf-toggle"]').click();render();const e=document.querySelector('.fm-esf');if(e)e.scrollIntoView({block:'start'});});await p.screenshot({path:path.join(__dirname,'ficha_esforco_fechado.png')});
  await p.emulateMedia({colorScheme:'dark'});await p.evaluate(()=>{document.documentElement.setAttribute('data-theme','dark');document.querySelector('[data-action="fm-esf-toggle"]').click();});await p.screenshot({path:path.join(__dirname,'ficha_esforco_escuro.png')});
  await p.evaluate(()=>{document.documentElement.removeAttribute('data-theme');});
  if(process.env.DBG)console.log(JSON.stringify(T,null,1));
  const L=T.noLimite;
  casos.push({n:'fixa 6 % + apoios 21,5 % = 27,5 % de desconto → esforço 21,5 %, coberto pelos apoios, mas acima da variável: vai à chefia',esf:L.esf,esperado:21.5,
    ok:L.esf===21.5&&L.ap===21.5&&L.conc===0&&L.aprov&&L.n==='21,5 %'&&L.neg&&/acima da margem variável de 3,5 % — precisa de aprovação da chefia/.test(L.sub)&&/esforço de 21,5 %, acima da margem variável de 3,5 %/.test(L.aviso)&&L.marca&&
      JSON.stringify(L.leg)===JSON.stringify(['Margem fixa 6,0 %','Apoios 21,5 %','Margem variável 0,0 % de 3,5 %','Chefia acima de 3,5 % de esforço'])&&L.seg.length===2&&/^fx:19\.[34]$/.test(L.seg[0])&&/^ap:69\.[34]$/.test(L.seg[1])&&/chefia acima de 3,5 % · apoios 21,5 %/.test(L.kpi)});
  casos.push({n:'explicação separa Desconto ao cliente, Custos do concessionário, Margem fixa e Apoios; começa fechada',esf:L.esf,esperado:21.5,
    ok:L.fechado&&JSON.stringify(L.grupos)===JSON.stringify(['Como se chega ao esforço','Quem paga o esforço','Preços-limite'])&&/^Desconto ao cliente.*SA3\.27,5 %$/.test(L.linhas[0])&&/^Custos do concessionário.*\+ 0,0 %$/.test(L.linhas[1])&&
      /^Margem fixa.*− 6,0 %$/.test(L.linhas[2])&&/^Esforço.*Acima de 3,5 % vai à chefia\.21,5 %$/.test(L.linhas[3])&&/^Apoios.*Protocolo 5,0 % · Apoio demo 6,0 % · Apoio adicional 10,5 %.*pagos pela BMW\.21,5 %$/.test(L.linhas[4])&&/^Margem variável.*sai daqui\.0,0 %de 3,5 %$/.test(L.linhas[5])});
  casos.push({n:'preços-limite: sem esforço '+L.p0+' € (fixa); sem ir à chefia '+L.p1+' € (fixa + variável); coberto até '+L.p2+' € (com os apoios)',esf:L.p0,esperado:9400,
    ok:L.p0===9400&&L.p1===9050&&L.p2===6900&&/^Sem esforço.*9 ?400 €$/.test(L.linhas[6])&&/^Sem ir à chefia pelo esforço.*9,5 %.*9 ?050 €$/.test(L.linhas[7])&&/^Coberto por apoios e margem variável.*31,0 %.*6 ?900 €$/.test(L.linhas[8])});
  casos.push({n:'desconto de 5 % (abaixo da fixa): sem esforço, diz quanto da fixa foi usada',esf:T.abaixoFixa.esf,esperado:0,ok:T.abaixoFixa.esf===0&&T.abaixoFixa.conc===0&&!T.abaixoFixa.aprov&&/sem esforço: usou 5,0 % dos 6,0 % da margem fixa/.test(T.abaixoFixa.sub)&&T.abaixoFixa.leg[0]==='Margem fixa 5,0 % de 6,0 %'});
  casos.push({n:'desconto de 8 %: esforço 2 %, dentro da variável, não vai à chefia mesmo com apoios',esf:T.dentro.esf,esperado:2,ok:T.dentro.esf===2&&T.dentro.ap===2&&!T.dentro.aprov&&!T.dentro.neg&&/dentro da margem variável de 3,5 %/.test(T.dentro.sub)&&T.dentro.aviso===''&&T.dentro.leg[1]==='Apoios 2,0 % de 21,5 %'});
  casos.push({n:'desconto de 20 %: esforço 14 %, os apoios cobrem 14 % dos 21,5 %, vai à chefia',esf:T.meio.esf,esperado:14,ok:T.meio.esf===14&&T.meio.ap===14&&T.meio.conc===0&&T.meio.aprov&&T.meio.leg[1]==='Apoios 14,0 % de 21,5 %'});
  casos.push({n:'desconto de 29 %: esforço 23 %, 1,5 % sai da variável, vai à chefia',esf:T.esf15.esf,esperado:23,ok:T.esf15.esf===23&&T.esf15.conc===1.5&&T.esf15.aprov&&T.esf15.neg&&T.esf15.leg[2]==='Margem variável 1,5 % de 3,5 %'});
  casos.push({n:'desconto de 32 %: esforço 26 %; 1 % já nem apoios nem variável cobrem',esf:T.chefia.esf,esperado:26,
    ok:T.chefia.esf===26&&T.chefia.conc===4.5&&T.chefia.aprov&&T.chefia.neg&&T.chefia.leg[3]==='Fora dos apoios e da variável 1,0 %'&&/^Fora dos apoios e da variável.*1,0 %$/.test(T.chefia.linhas[6])&&
      /esforço de 26,0 %, acima da margem variável de 3,5 %/.test(T.chefia.aviso)});
  casos.push({n:'comparticipação de 1 % da mota conta: esforço 22,5 %; sem esforço só até '+T.compart.p0+' €, chefia abaixo de '+T.compart.p1+' €',esf:T.compart.esf,esperado:22.5,
    ok:T.compart.esf===22.5&&T.compart.conc===1&&T.compart.p0===9500&&T.compart.p1===9150&&T.compart.p2===7000&&/^Custos do concessionário.*Comparticipação 1,0 %\..*\+ 1,0 %$/.test(T.compart.linhas[1])});
  casos.push({n:'sem apoios: 3,5 % exatos não vão à chefia; sem preço mostra só os preços-limite; sem MG. FIXA não aparece; cabe no telemóvel',esf:T.semApoios.esf,esperado:3.5,
    ok:T.semApoios.esf===3.5&&T.semApoios.ap===0&&!T.semApoios.aprov&&T.semApoios.leg.length===3&&T.semApoios.p2===null&&T.semPreco.n==='—'&&T.semPreco.seg.length===0&&T.semPreco.linhas.length===3&&/escreve o valor proposto/.test(T.semPreco.sub)&&T.semFixa.txt===''&&telLarg});
  casos.push({n:'explicação retrátil: abre com o botão, mantém-se ao redesenhar e fica guardada; o foco não sai do botão',esf:0,esperado:0,
    ok:T.retratil.a0==='false'&&T.retratil.a1==='true'&&T.retratil.vis1&&T.retratil.foco&&T.retratil.aposRender&&T.retratil.guardado==='1'});
  // Troca do BMSI (decisão do chefe, 22/11/2026): sem a linha do PAC na proposta, o PAC fica como apoio da BMW e não sai do PVP;
  // o desconto ao cliente inclui a parte trocada (como no SA3) e o esforço fica com a regra de sempre: a parte trocada conta,
  // e o PAC entra nos apoios que a pagam. A margem é a mesma da oferta normal do BMSI.
  const troca=await p.evaluate(()=>{const fm={natureza:'MN',iva:23,modo:'civa',fv:2,isv:'0',sgpu:'0',pvb:'10000',mg_fixa_pct:'6',mg_var_pct:'3.5',pac:'500'};
    S.fm=Object.assign({},fm,{preco_venda:'8000'});const n=fmCalc();
    S.fm=Object.assign({},fm,{pac_troca:'1',preco_venda:'8000'});const t=fmCalc();S.screen='ficha';S.fmNeg=null;render();
    const lim=e=>e?e.textContent.replace(/[  ]/g,' ').replace(/\s+/g,' ').trim():'';
    const lab=document.querySelector('[data-fm-chk="pac_troca"]');
    let cap='';const o=window.open;window.open=()=>({document:{open(){},write(h){cap+=h},close(){}},focus(){},print(){}});fmPDF();window.open=o;
    return {n:{plat:+n.pvpPlat.toFixed(2),desc:+(n.descCliPct*100).toFixed(3),esf:+(n.esforcoPct*100).toFixed(3),marg:+n.margem.toFixed(2)},
      t:{plat:+t.pvpPlat.toFixed(2),tab:+t.pvpTab.toFixed(2),desc:+(t.descCliPct*100).toFixed(3),esf:+(t.esforcoPct*100).toFixed(3),marg:+t.margem.toFixed(2),troca:t.pacTroca,tp:+(t.pacTrocaPct*100).toFixed(3),ap:+(t.esfApoiosPct*100).toFixed(3),aprov:t.aprovEsforco},
      chk:!!(lab&&lab.checked),linhas:[...document.querySelectorAll('.fm-esf-li')].map(lim),pdf:/BMSI trocado: o PAC não sai do PVP/.test(cap)};});
  casos.push({n:'BMSI trocado: PAC fica como apoio, não sai do PVP; desconto ao cliente e esforço com a troca (regra de sempre), pagos pelo PAC; margem igual',esf:troca.t.esf,esperado:+(troca.n.esf+troca.t.tp).toFixed(3),
    ok:troca.t.troca&&troca.t.plat===troca.t.tab&&troca.n.plat===+(troca.t.tab-500).toFixed(2)&&Math.abs(troca.t.desc-troca.n.desc-troca.t.tp)<0.001&&Math.abs(troca.t.esf-troca.n.esf-troca.t.tp)<0.001&&troca.t.ap>=troca.t.tp-0.001&&troca.t.aprov&&troca.t.marg===troca.n.marg&&troca.chk&&troca.linhas.some(l=>/^Apoios.*PAC \(BMSI trocado\) 5,0 %/.test(l))&&!troca.linhas.some(l=>/^BMSI trocado/.test(l))&&troca.pdf});
  casos.forEach(c=>console.log((c.ok?'✓ ':'✗ ')+c.n+': esforço '+c.esf+' % (esperado '+c.esperado+' %)'));
  const ok=casos.every(c=>c.ok);console.log(ok?'Esforço correto':'FALHOU');await b.close();process.exit(ok?0:1);
})();
