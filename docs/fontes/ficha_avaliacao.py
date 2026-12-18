# Gera docs/ficha-avaliacao.pdf: a Ficha de Avaliação Usados (retomas) com campos preenchíveis.
# Visual novo, com o logótipo BMW Motorrad e o nome «BMW Motorrad Premium Selection». O texto das condições e as
# secções são os da ficha original; o equipamento, o estado geral e as anomalias estão adaptados a motas.
# Os nomes dos campos são os que a app preenche (index.html, FICHAAV_*).
# Uso: python3 docs/fontes/ficha_avaliacao.py   (precisa de reportlab, Pillow e das fontes Carlito: fonts-crosextra-carlito)
import io
import os
import unicodedata

from PIL import Image
from reportlab.lib.colors import Color, black, white
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', 'ficha-avaliacao.pdf')
FONTES = '/usr/share/fonts/truetype/crosextra/'
pdfmetrics.registerFont(TTFont('Carlito', FONTES + 'Carlito-Regular.ttf'))
pdfmetrics.registerFont(TTFont('Carlito-Bold', FONTES + 'Carlito-Bold.ttf'))

# dados da empresa (iguais aos do acordo de venda e da folha de negócio)
EMPRESA = 'Caetano Baviera Portugal, S.A.'
LOJA = 'Caetano BMW Motorrad Aveiro'
LOJA_MORADA = 'Quinta do Simão - Esgueira, EN 109 - Apartado 3019'
LOJA_CP_TEL = '3801-903 Aveiro · Tel. (+351) 234 305 150'
SEDE = ['Sede Social - Rua do Barreiro, 547 - Madalena,',
        '4409-513 Vila Nova de Gaia - Cap. Social - 35.650.000€',
        'Matr. C.R.C. V. N. Gaia e NIPC 517 304 406']

W, H = 595.28, 841.89
X0, X1 = 30, 565.28
CINZA_BARRA = Color(.85098, .85098, .85098)
CINZA_LINHA = Color(.478431, .478431, .478431)
CINZA_TXT = Color(.419608, .419608, .419608)
CINZA_CLARO = Color(.78, .78, .78)

c = canvas.Canvas(SAIDA, pagesize=(W, H))
c.setTitle('Ficha de Avaliação Usados')
c.setAuthor(EMPRESA)
c.setSubject('BMW Motorrad Premium Selection - Ficha de Avaliação Usados (retomas)')
c.setCreator('Bimby Motorrad')
form = c.acroForm


def slug(s):
    t = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode()
    return ''.join(ch if ch.isalnum() else '_' for ch in t.lower()).strip('_')


def larg(t, fonte='Carlito', tam=8.5):
    return pdfmetrics.stringWidth(t, fonte, tam)


def barra(y, titulo, x0=X0, x1=X1):
    """Barra cinzenta de secção com o topo em y; devolve a linha de base da 1.ª fila."""
    c.setFillColor(CINZA_BARRA)
    c.rect(x0, y - 14, x1 - x0, 14, stroke=0, fill=1)
    c.setFillColor(black)
    c.setFont('Carlito-Bold', 9)
    c.drawString(x0 + 4, y - 10, titulo)
    c.setStrokeColor(black)
    c.setLineWidth(1.4)
    c.line(x0, y, x1, y)
    return y - 14 - 16


def campo(nome, rotulo, x, base, fim, tam=8, multilinha=False, altura=12):
    """Rótulo + linha + campo de texto (sem borda) por cima da linha."""
    c.setFillColor(black)
    c.setFont('Carlito', 8.5)
    c.drawString(x, base, rotulo)
    lx = x + larg(rotulo) + 4
    c.setStrokeColor(CINZA_LINHA)
    c.setLineWidth(.5)
    c.line(lx, base - 2, fim, base - 2)
    form.textfield(name=nome, tooltip=rotulo.rstrip(':'), x=lx, y=base - 2, width=fim - lx, height=altura,
                   borderWidth=0, borderColor=None, fillColor=None, textColor=black, forceBorder=False,
                   fontName='Helvetica', fontSize=tam, maxlen=0, fieldFlags='multiline' if multilinha else '')
    c.setStrokeColor(black)


def caixa(nome, rotulo, x, base, tam=8.5, lado=9, tip=None):
    """Caixa de marcar + rótulo; devolve o x a seguir ao rótulo."""
    form.checkbox(name=nome, tooltip=tip or rotulo, x=x, y=base - 1.6, size=lado, buttonStyle='check', borderWidth=.8,
                  borderColor=black, fillColor=white, textColor=black, forceBorder=True, fieldFlags='')
    c.setFillColor(black)
    c.setFont('Carlito', tam)
    c.drawString(x + lado + 4, base, rotulo)
    return x + lado + 4 + larg(rotulo, 'Carlito', tam)


# ---------- cabeçalho: faixa preta com o logótipo BMW Motorrad e o título ----------
# o logótipo é o do ficheiro logo-bmw-motorrad.png (branco sobre preto); recorta-se à volta do desenho e amplia-se
# para a faixa, onde o fundo preto da imagem se confunde com a faixa
logo = Image.open(os.path.join(AQUI, 'logo-bmw-motorrad.png')).convert('RGB')
fundo = logo.getpixel((0, 0))
esq, cima, dir_, baixo = Image.eval(logo, lambda v: 255 if v > 8 else 0).convert('L').getbbox()
logo = logo.crop((esq - 6, cima - 6, dir_ + 6, baixo + 6))
logo = logo.resize((logo.width * 3, logo.height * 3), Image.LANCZOS)
buf = io.BytesIO()
logo.save(buf, 'PNG', optimize=True)
buf.seek(0)
BANDA_ALT = 44
BANDA_BASE = 818 - BANDA_ALT
c.setFillColorRGB(fundo[0] / 255, fundo[1] / 255, fundo[2] / 255)
c.rect(X0, BANDA_BASE, X1 - X0, BANDA_ALT, stroke=0, fill=1)
logo_h = 34
logo_w = logo_h * logo.width / logo.height
c.drawImage(ImageReader(buf), X0 + 12, BANDA_BASE + (BANDA_ALT - logo_h) / 2, width=logo_w, height=logo_h)
c.setFillColor(white)
c.setFont('Carlito-Bold', 17)
c.drawRightString(X1 - 14, BANDA_BASE + 25, 'FICHA DE AVALIAÇÃO USADOS')
c.setFillColor(CINZA_CLARO)
c.setFont('Carlito', 9.5)
c.drawRightString(X1 - 14, BANDA_BASE + 11, 'BMW Motorrad Premium Selection')
c.setFillColor(black)

TOPO = BANDA_BASE
y = TOPO
# ---------- proprietário / origem ----------
b = barra(y, 'PROPRIETÁRIO / ORIGEM')
campo('nome', 'Nome:', 34, b, 400)
campo('n_crm', 'Nº CRM:', 410, b, 561.28)
b -= 19
campo('morada', 'Morada:', 34, b, 400)
campo('telemovel', 'Telem.:', 410, b, 561.28)
y = b - 8
# ---------- viatura ----------
b = barra(y, 'VIATURA')
campo('matricula', 'Matrícula:', 34, b, 170)
campo('marca', 'Marca:', 180, b, 350)
campo('modelo', 'Modelo:', 360, b, 561.28)
b -= 19
campo('versao', 'Versão:', 34, b, 350)
campo('tipo_veiculo', 'Tipo de Veículo:', 360, b, 561.28)
b -= 19
campo('cilindrada', 'Cilindrada (cc):', 34, b, 170)
campo('potencia_cv', 'Potência (CV):', 180, b, 350)
campo('kms', 'Km:', 360, b, 561.28)
b -= 19
campo('combustivel', 'Combustível:', 34, b, 170)
campo('data_matricula', 'Data de Matrícula:', 180, b, 350)
campo('cor', 'Cor:', 360, b, 561.28)
b -= 19
campo('origem', 'Origem:', 34, b, 170)
c.setFont('Carlito', 8.5)
c.setFillColor(black)
c.drawString(180, b, 'Reserva de propriedade:')
xx = 180 + larg('Reserva de propriedade:') + 10
xx = caixa('reserva_sim', 'Sim', xx, b) + 14
caixa('reserva_nao', 'Não', xx, b)
b -= 19
c.setFont('Carlito', 8.5)
c.drawString(34, b, 'Livro de Revisões de acordo com a marca:')
xx = 34 + larg('Livro de Revisões de acordo com a marca:') + 10
xx = caixa('livro_sim', 'Sim', xx, b, tip='Livro de Revisões de acordo com a marca: Sim') + 14
caixa('livro_nao', 'Não', xx, b, tip='Livro de Revisões de acordo com a marca: Não')
y = b - 8
# ---------- equipamento ----------
EQUIP = ['ABS', 'Controlo de tração', 'Controlo de estabilidade', 'Modos de condução',
         'Suspensão eletrónica (ESA)', 'Quickshifter', 'Caixa automática (ASA)', 'Cruise control',
         'Computador de bordo', 'Keyless Ride', 'Navegador / GPS', 'Bluetooth',
         'Faróis LED', 'Punhos aquecidos', 'Banco aquecido', 'Alarme',
         'Jantes liga leve', 'Jantes raiadas', 'Malas / Top case', 'Proteção de motor']
b = barra(y, 'EQUIPAMENTO')
COL = (X1 - X0 - 8) / 4
for i, item in enumerate(EQUIP):
    caixa('eq_' + slug(item), item, 34 + (i % 4) * COL, b - (i // 4) * 14, tam=8.3, lado=8.5)
b -= (len(EQUIP) // 4 - 1) * 14 + 18
campo('eq_outros', 'Outros:', 34, b, 561.28)
b -= 17
campo('eq_opcionais', 'Opcionais:', 34, b, 561.28)
y = b - 8
# ---------- estado geral ----------
ESTADO = ['Pintura', 'Banco / comandos', 'Motor', 'Carenagens / quadro', 'Pneus', 'Estado geral']
ESTADO_CH = ['pintura', 'banco', 'motor', 'carenagens', 'pneus', 'geral']
b = barra(y, 'ESTADO GERAL DA VIATURA')
GW = (X1 - X0) / 2
LROT = max(larg(n, 'Carlito-Bold', 8.5) for n in ESTADO) + 10
for i, (nome, ch) in enumerate(zip(ESTADO, ESTADO_CH)):
    gx = X0 + (i % 2) * GW
    base = b - (i // 2) * 17
    c.setFillColor(black)
    c.setFont('Carlito-Bold', 8.5)
    c.drawString(gx + 4, base, nome)
    itens = [('Bom', 'bom'), ('Médio', 'medio'), ('Mau', 'mau')]
    ls = [8.5 + 4 + larg(t, 'Carlito', 8.3) for t, _ in itens]
    folga = (GW - 8 - LROT - sum(ls)) / 3
    px = gx + 4 + LROT + folga / 2
    for (t, k), l in zip(itens, ls):
        caixa('eg_%s_%s' % (ch, k), t, px, base, tam=8.3, lado=8.5, tip='%s: %s' % (nome, t))
        px += l + folga
    if i % 2:
        c.setStrokeColor(CINZA_LINHA)
        c.setLineWidth(.5)
        c.line(gx, base + 10, gx, base - 7)
b -= 2 * 17
y = b - 12 + 1
# ---------- anomalias | check-list ----------
XC = 372
b = barra(y, 'DESCRIÇÃO DE ANOMALIAS', X0, XC - 6)
barra(y, 'CHECK-LIST', XC, X1)
for i, (nome, ch) in enumerate(zip(ESTADO, ESTADO_CH)):
    campo('an_' + ch, nome + ':', 34, b - i * 17, XC - 12)
c.setFillColor(black)
c.setFont('Carlito-Bold', 7.8)
c.drawString(X1 - 78, y - 10, 'Sim')
c.drawString(X1 - 40, y - 10, 'Não')
# (18/12/2026, a pedido do chefe: sem «Inspeção válida» e sem «IVA dedutível»; sem «· Usados de Seleção» no cabeçalho)
CHECK = ['Manuais', 'Livro de Revisões', 'Duplicado da chave', 'IUC válido']
for i, item in enumerate(CHECK):
    base = b - i * 17
    c.setFillColor(black)
    c.setFont('Carlito', 8.5)
    c.drawString(XC + 4, base, item)
    c.setStrokeColor(CINZA_CLARO)
    c.setLineWidth(.4)
    c.line(XC + 4, base - 5, X1 - 4, base - 5)
    form.checkbox(name='ck_%s_sim' % slug(item), tooltip=item + ': Sim', x=X1 - 74, y=base - 1.6, size=9, buttonStyle='check',
                  borderWidth=.8, borderColor=black, fillColor=white, textColor=black, forceBorder=True, fieldFlags='')
    form.checkbox(name='ck_%s_nao' % slug(item), tooltip=item + ': Não', x=X1 - 36, y=base - 1.6, size=9, buttonStyle='check',
                  borderWidth=.8, borderColor=black, fillColor=white, textColor=black, forceBorder=True, fieldFlags='')
c.setStrokeColor(black)
c.setLineWidth(.8)
c.line(XC - 3, y - 14, XC - 3, b - 5 * 17 - 8)
y = b - 5 * 17 - 8
# ---------- observações ----------
obs_topo = y
c.setFillColor(CINZA_BARRA)
c.rect(X0, obs_topo - 14, X1 - X0, 14, stroke=0, fill=1)
c.setFillColor(black)
c.setFont('Carlito-Bold', 9)
c.drawString(X0 + 4, obs_topo - 10, 'OBSERVAÇÕES')
c.setStrokeColor(black)
c.setLineWidth(1.4)
c.line(X0, obs_topo, X1, obs_topo)
OBS_ALT = 32
form.textfield(name='observacoes', tooltip='Observações', x=34, y=obs_topo - 14 - 3 - OBS_ALT, width=561.28 - 34,
               height=OBS_ALT, borderWidth=0, borderColor=None, fillColor=None, textColor=black,
               forceBorder=False, fontName='Helvetica', fontSize=9, maxlen=0, fieldFlags='multiline')
y = obs_topo - 14 - 3 - OBS_ALT - 4
# ---------- avaliação ----------
b = barra(y, 'AVALIAÇÃO')
c.setFillColor(black)
c.setFont('Carlito-Bold', 9)
c.drawRightString(X1 - 6, y - 10, 'Avaliação válida por 30 dias')
caixa_topo = b + 8
CX_ALT = 40
LARG_CX = 157
for nome_campo, rotulo, cx in [('valor_avaliacao', 'Avaliação BMW Motorrad Premium Selection', 34),
                              ('preco_compra', 'Preço de Compra', 34 + LARG_CX + 9)]:
    c.setStrokeColor(black)
    c.setLineWidth(.9)
    c.rect(cx, caixa_topo - CX_ALT, LARG_CX, CX_ALT, stroke=1, fill=0)
    c.setFillColor(CINZA_TXT)
    c.setFont('Carlito-Bold', 7.4)
    c.drawString(cx + 6, caixa_topo - 10, rotulo)
    c.setFillColor(black)
    c.setFont('Carlito-Bold', 13)
    c.drawRightString(cx + LARG_CX - 7, caixa_topo - CX_ALT + 9, '€')
    form.textfield(name=nome_campo, tooltip=rotulo + ' (€)', x=cx + 6, y=caixa_topo - CX_ALT + 6, width=LARG_CX - 26, height=20,
                   borderWidth=0, borderColor=None, fillColor=None, textColor=black, forceBorder=False,
                   fontName='Helvetica', fontSize=11, maxlen=0, fieldFlags='')
# condições (texto da ficha original)
CX_COND = 34 + 2 * LARG_CX + 9 + 14
c.setFillColor(black)
c.setFont('Carlito', 7.4)
ty = caixa_topo - 8
txt = [('O valor de avaliação proposto nesta ficha poderá ser alterado em função das seguintes circunstâncias:', 0),
       ('a) Variação, pelo tempo, do valor de mercado do veículo', 8),
       ('b) Não conformidade verificada à data de entrega, entre o estado real do veículo e a descrição constante na presente ficha.', 8)]
for t, rec in txt:
    for ln in simpleSplit(t, 'Carlito', 7.4, X1 - 4 - CX_COND - rec):
        c.drawString(CX_COND + rec, ty, ln)
        ty -= 8.6
    ty -= 1.5
# avaliador / vendedor / local / previsão
b = caixa_topo - CX_ALT - 16
campo('avaliador', 'Avaliador:', 34, b, 190)
campo('vendedor', 'Vendedor:', 199, b, 355)
b -= 18
campo('local_data', 'Local/Data:', 34, b, 190)
campo('previsao_entrega', 'Previsão de Entrega:', 199, b, 355)
# assinaturas
BASE_ASS = 66
for x0, x1, rot in [(60, 270, 'Ass. Avaliador'), (325, 535, 'Ass. Cliente')]:
    c.setStrokeColor(CINZA_LINHA)
    c.setLineWidth(.6)
    c.line(x0, BASE_ASS + 14, x1, BASE_ASS + 14)
    c.setFillColor(black)
    c.setFont('Carlito-Bold', 8.5)
    c.drawCentredString((x0 + x1) / 2, BASE_ASS + 4, rot)
# quadro
c.setStrokeColor(black)
c.setLineWidth(1.2)
c.rect(X0, BASE_ASS - 6, X1 - X0, TOPO - (BASE_ASS - 6), stroke=1, fill=0)
c.setLineWidth(2.2)
c.line(X1, TOPO, X1, BASE_ASS - 6)
c.line(X0, BASE_ASS - 6, X1, BASE_ASS - 6)
# ---------- rodapé: Caetano à esquerda, dados da loja ao centro e da sede à direita ----------
c.drawImage(os.path.join(AQUI, 'logo-caetano.png'), 30, 28.5, width=70, height=70 * 38 / 178)
RX = 112
c.setFillColor(CINZA_TXT)
for i, (neg, t) in enumerate([('Empresa', EMPRESA), ('Marc. Oficina', '808 919 970'), ('Internet', 'caetano.pt/bmw')]):
    yy = 44 - 8 * i
    c.setFont('Carlito-Bold', 6.6)
    c.drawString(RX, yy, neg)
    c.setFont('Carlito', 6.6)
    c.drawString(RX + larg(neg + ' ', 'Carlito-Bold', 6.6), yy, t)
c.setFillColor(Color(.227451, .227451, .227451))
c.setFont('Carlito-Bold', 7)
c.drawCentredString(W / 2 + 22, 44, LOJA)
c.setFont('Carlito', 6.6)
c.drawCentredString(W / 2 + 22, 36, LOJA_MORADA)
c.drawCentredString(W / 2 + 22, 28, LOJA_CP_TEL)
c.setFillColor(CINZA_TXT)
for i, t in enumerate(SEDE):
    c.drawRightString(X1, 44 - 8 * i, t)
c.showPage()
c.save()
print('gerado', os.path.abspath(SAIDA))
