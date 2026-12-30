// «Carregar»: um só botão no menu do chefe. Reconhece o ficheiro pelos cabeçalhos (stock do DMS, equipamento, portal BMW ou mapa
// das EOTs), abre o ecrã certo com a pré-visualização de sempre e não grava nada sozinho. Ficheiros e nomes inventados aqui.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');const XLSX=require('xlsx');
const RAIZ=path.resolve(__dirname,'..');const FILE=path.resolve(process.argv[2]||path.join(RAIZ,'index.html'));
const PORTA=+(process.env.PORTA||8806);
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'||u==='/index.html'?FILE:path.join(RAIZ,u.replace(/^\/+/,''));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)){s.writeHead(404);return s.end('');}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(PORTA);
const XLSX_JS=fs.readFileSync(path.join(__dirname,'node_modules/xlsx/dist/xlsx.full.min.js'));
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt=sub=>b64({alg:'ES256'})+'.'+b64({sub,exp:Math.floor(Date.now()/1000)+3600})+'.x';

// ---- os quatro ficheiros ----
const livro=(aoa,tipo)=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'Folha1');return XLSX.write(wb,{type:'buffer',bookType:tipo||'xlsx'});};
const DMS_CAB=['VIN','Matrícula','Modelo','Cor','Potência Real','Dias Em Stock','Dt. Receção','Dt. Matricula','Valor Compra','Tipo de Compra'];
const DMS_LINHA=['WB1TESTE00000001A','AA11BB','R 1300 GS','Preto',143,20,'20/11/2026','18/05/2026',10000,'Compra BMW PT'];
const DMS=livro([['VU - Stock VU'],[],DMS_CAB,DMS_LINHA],'biff8');
// um «.xls» que por dentro é uma página HTML (alguns programas exportam assim)
const DMS_HTML=Buffer.from('<html><body><table><tr>'+DMS_CAB.map(c=>'<td>'+c+'</td>').join('')+'</tr><tr>'+DMS_LINHA.map(c=>'<td>'+c+'</td>').join('')+'</tr></table></body></html>','utf8');
const EQUIP=livro([['Stock de Peças - Detalhe'],['Polo','Marca Peça','Família Peça','Sub-Familia Peça','Qualidade de Stock no Polo','Antig - Últ. Saída','Últ. Saída Stock','Ref. Peça','Descrição Peça','Qtd Stock','Cst Stock'],
  ['Centro->Aveiro - Av. Europa','BMW Motos','Mota','Botas','Morto','Sem Movimento de Saída','20230101','7600000001','Botas teste',1,100],
  ['Centro->Aveiro - Av. Europa','BMW Motos','Mota','Luvas','Vivo','Últ. Saída até 3 meses','','7600000002','Luvas teste',2,60]]);
const PT_CAB=['Production Number','Chassis No.','Model Code','Model Description','Color Code','Options String','Order Status','Timestamp Order Status','Processing Type','Actual Production Date','Exp. Del. Wk.','Conf F3 From','Conf.F3 To','Customer (Last)','Dealer Number'];
const portal=(n,dealer)=>Buffer.from([PT_CAB,[n,'6N0'+n.slice(-4),'0M21','R 1300 GS','N52','389','150','01.12.2026','VM','','','','','',"'"+dealer]].map(r=>r.join(';')).join('\n')+'\n','latin1');
const EOT_CAB=['Concessionário','Vendedor','Tipo','Contrato','Cliente','Contacto','Telefone','Telemóvel','Data Fim','Prazo','Prestação','Kms Contratados','Matrícula','Marca','Modelo','Seguro','Manutenção','Manutenção','Valor Residual a Refinanciar','Despesas Finais','Valor Total a Pagar','Concessionário Responsável'];
const EOT=livro([['Mapa de contratos a terminar'],[],EOT_CAB,['Caetano Baviera Aveiro','Vendedor X','Leasing','100001','Cliente Um',null,null,'911111111','10/01/2027',48,150,'40000','AA-00-AA','BMW Motorrad','R 1250 GS',null,null,null,5000,0,5600,'Caetano Baviera Aveiro']]);
const OUTRO=Buffer.from('a;b;c\n1;2;3\n','latin1');
const f=(name,buffer)=>({name,mimeType:'application/octet-stream',buffer});

(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const erros=[];const ok={};const T=(k,v)=>{ok[k]=!!v;};const dep=(k,o)=>{if(process.env.DEPURAR)console.log('  ·',k,JSON.stringify(o));};
 const escritas=[];
 const abrir=async(papel,vw,vh)=>{const ctx=await b.newContext({viewport:{width:vw||1536,height:vh||864},locale:'pt-PT'});
   await ctx.addInitScript(t=>{localStorage.setItem('bc_session',JSON.stringify({refresh_token:'rt',access_token:t,exp:Date.now()+3600e3}));},jwt('c1'));
   await ctx.route('**/*',async r=>{const u=decodeURIComponent(r.request().url()),m=r.request().method();if(u.startsWith('http://localhost'))return r.continue();
     const json=x=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(x)});
     if(u.includes('cdnjs.cloudflare.com/ajax/libs/xlsx'))return r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:XLSX_JS});
     if(u.includes('/auth/v1/token'))return json({access_token:jwt('c1'),refresh_token:'rt2'});
     const t=(u.match(/rest\/v1\/(?:rpc\/)?([a-z_0-9]+)/)||[])[1];
     if(m!=='GET'&&/^(stock_usadas|stock_equip|eot_contratos|encomendas_bmw|encomendas_bmw_substituir)$/.test(t||''))escritas.push(m+' '+t);
     if(t==='profiles')return json([{id:'c1',nome:papel==='vendedor'?'Vera Vendas':'Chefe Teste',role:papel||'admin',linha:'motorrad'}]);
     return json([]);});
   const p=await ctx.newPage();p.on('pageerror',e=>erros.push(e.message));await p.goto(`http://localhost:${PORTA}/`);
   await p.waitForFunction(()=>typeof S!=='undefined'&&S.me&&!S.loading,null,{timeout:10000});await p.waitForTimeout(600);return{ctx,p};};
 const carregar=async(p,ficheiros,botao)=>{await p.evaluate(()=>{S.dmsPrev=S.seqPrev=S.encPrev=S.eotPrev=null;S.dmsErr=S.seqErrImp=S.encErrImp=S.eotErrImp='';const t=document.getElementById('bm-toast');if(t)t.className='bm-toast';});
   const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:5000}),p.click(botao||'.gpp-nav .gpp-carregar')]);await fc.setFiles(ficheiros);
   await p.waitForFunction(()=>!S.carregarBusy&&!S.dmsBusy&&!S.seqBusy&&!S.encBusy&&!S.eotBusy&&(S.dmsPrev||S.seqPrev||S.encPrev||S.eotPrev||S.dmsErr||S.seqErrImp||S.encErrImp||S.eotErrImp||document.querySelector('#bm-toast.show')),null,{timeout:10000}).catch(()=>{});
   await p.waitForTimeout(350);return fc;};
 const estado=p=>p.evaluate(()=>{const t=document.getElementById('bm-toast');return{sec:S.gppSec,aviso:t&&t.classList.contains('show')?t.querySelector('.bm-toast-m').textContent:'',erroToast:!!(t&&t.classList.contains('erro')),
   dms:S.dmsPrev?S.dmsPrev.linhas.length:0,eq:S.seqPrev?S.seqPrev.linhas.length:0,enc:S.encPrev?S.encPrev.ficheiros.map(x=>x.origem).join(','):'',eot:S.eotPrev?S.eotPrev.novos.length:0,
   erro:S.dmsErr||S.seqErrImp||S.encErrImp||S.eotErrImp||'',painel:!!document.querySelector('.dms-prev')};});

 try{
 let {ctx,p}=await abrir('admin');
 const btn=await p.evaluate(()=>{const x=document.querySelector('#app .gpp-nav .gpp-carregar');if(!x)return null;const r=x.getBoundingClientRect(),s=document.querySelector('.gpp-nav-search').getBoundingClientRect();return{txt:x.textContent.trim(),tag:x.tagName,h:r.height,abaixo:r.top>=s.bottom-1,n:document.querySelectorAll('#app .gpp-carregar').length};});
 dep('botao',btn);
 T('o menu do chefe tem um só botão «Carregar ficheiro», por baixo da pesquisa e com altura de toque',btn&&btn.n===1&&btn.txt==='Carregar ficheiro'&&btn.tag==='BUTTON'&&btn.h>=40&&btn.abaixo);

 const fc=await carregar(p,[f('qualquer nome.xls',DMS)]);
 T('o botão aceita Excel e CSV, vários de uma vez',fc.isMultiple());
 let E=await estado(p);dep('dms',E);
 T('stock do DMS (.xls): abre Usadas com a pré-visualização de 1 mota e diz o que reconheceu',E.sec==='stock'&&E.dms===1&&E.painel&&/Reconheci o stock de usadas do DMS\. Confere antes de gravar\./.test(E.aviso)&&!E.erro);
 await carregar(p,[f('exportacao.xls',DMS_HTML)]);E=await estado(p);dep('dms-html',E);
 T('um «.xls» que por dentro é HTML também é reconhecido',E.sec==='stock'&&E.dms===1&&!E.erro);
 await carregar(p,[f('mapa.xlsx',EQUIP)]);E=await estado(p);dep('equip',E);
 T('mapa de equipamento: abre o Stock Equipamento com as 2 referências para confirmar',E.sec==='stockeq'&&E.eq===2&&/equipamento/.test(E.aviso)&&!E.erro);
 await carregar(p,[f('Stock Aveiro.csv',portal('9000001','052895')),f('Rede.csv',portal('9000002','011111'))]);E=await estado(p);dep('portal',E);
 T('portal BMW: dois ficheiros de uma vez vão os dois para as encomendas, cada um com a sua origem',E.sec==='encomendas'&&E.enc==='aveiro,rede'&&/portal BMW/.test(E.aviso)&&!E.erroToast&&!E.erro);
 await carregar(p,[f('contratos.xlsx',EOT)]);E=await estado(p);dep('eot',E);
 T('mapa das EOTs: abre as EOTs com o contrato novo para confirmar (tem matrícula e modelo e não passa por stock)',E.sec==='eots'&&E.eot===1&&/EOTs/.test(E.aviso)&&E.dms===0&&!E.erro);
 const antes=await p.evaluate(()=>S.gppSec);await carregar(p,[f('lista.csv',OUTRO)]);E=await estado(p);dep('outro',E);
 T('ficheiro desconhecido: fica onde estava, sem pré-visualização, e diz o que sabe ler',E.sec===antes&&!E.dms&&!E.eq&&!E.enc&&!E.eot&&E.erroToast&&/Não reconheci o ficheiro «lista\.csv»/.test(E.aviso)&&/Não gravei nada/.test(E.aviso));
 await carregar(p,[f('partido.xlsx',Buffer.from([0x50,0x4B,3,4,0,0,0]))]);E=await estado(p);
 T('ficheiro estragado: aviso em vez de erro escondido',E.erroToast&&/Não reconheci/.test(E.aviso));
 await carregar(p,[f('stock.xls',DMS),f('contratos.xlsx',EOT),f('lista.csv',OUTRO)]);E=await estado(p);dep('misto',E);
 T('tipos diferentes de uma vez: lê o primeiro e diz quais faltam carregar, um de cada vez',E.sec==='stock'&&E.dms===1&&!E.eot&&E.erroToast&&/como o stock de usadas do DMS\. Falta: (lista\.csv, contratos\.xlsx|contratos\.xlsx, lista\.csv)\. Carrega um de cada vez\./.test(E.aviso));
 dep('escritas',escritas);
 T('reconhecer e pré-visualizar não grava nada',escritas.length===0);
 await ctx.close();

 ({ctx,p}=await abrir('admin',390,844));
 await p.click('[data-action="gpp-mais"]');await p.waitForTimeout(300);
 const m=await p.evaluate(()=>{const x=document.querySelector('.gpp-sheet .gpp-carregar');if(!x)return null;const r=x.getBoundingClientRect();return{h:r.height,dentro:r.right<=innerWidth,txt:x.textContent.trim()};});
 T('no telemóvel o botão está no menu «Mais»',m&&m.h>=40&&m.dentro&&m.txt==='Carregar ficheiro');
 await carregar(p,[f('stock.xls',DMS)],'.gpp-sheet .gpp-carregar');E=await estado(p);
 T('no telemóvel carregar fecha o menu e abre a pré-visualização',E.sec==='stock'&&E.dms===1&&await p.evaluate(()=>!document.querySelector('.gpp-sheet')));
 await ctx.close();

 ({ctx,p}=await abrir('vendedor'));
 T('o vendedor não tem este botão',await p.evaluate(()=>!!S.me&&S.me.role==='vendedor'&&!document.querySelector('.gpp-carregar')));
 await ctx.close();
 T('sem erros JS',!erros.length);
 }catch(e){erros.push(e.message);console.log('ERROS: exceção:',e.message);T('sem exceções',false);}
 let n=0;for(const [k,v] of Object.entries(ok)){if(!v){console.log('✗ '+k);n++;}else if(process.env.DEPURAR)console.log('✓ '+k);}
 if(erros.length)console.log('ERROS JS: '+erros.join(' | '));
 console.log(n?`FALHOU (${n} de ${Object.keys(ok).length})`:`OK — ${Object.keys(ok).length} verificações`);
 await b.close();srv.close();process.exitCode=n?1:0;})();
