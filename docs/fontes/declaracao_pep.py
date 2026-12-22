# Gera docs/declaracao-pep.pdf: a Declaração Pessoa Politicamente Exposta (PEP) para particulares, com campos preenchíveis.
# É o modelo oficial da Caetano Baviera (ficheiro «DeclaracaoPPEParticularesBaviera.pdf», enviado pelo chefe a 21/12/2026) refeito
# com campos de formulário: o texto (palavra por palavra, gralhas incluídas), a ordem, os tamanhos e as posições são os do original.
# O original é em Arial; aqui usa-se a Liberation Sans, que tem as mesmas métricas, por isso as linhas partem nos mesmos sítios.
# O cabeçalho (logótipo Caetano) e o rodapé (dados da empresa) são recortes das imagens do original: pep-cabecalho.jpg e pep-rodape.jpg.
# Os nomes dos campos são os que a app preenche (index.html, PEP_*).
# Uso: python3 docs/fontes/declaracao_pep.py   (precisa de reportlab e das fontes Liberation: fonts-liberation)
import os

from reportlab.lib.colors import Color, black
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', 'declaracao-pep.pdf')
FONTES = '/usr/share/fonts/truetype/liberation/'
pdfmetrics.registerFont(TTFont('Arial', FONTES + 'LiberationSans-Regular.ttf'))
pdfmetrics.registerFont(TTFont('Arial-Bold', FONTES + 'LiberationSans-Bold.ttf'))

EMPRESA = 'Caetano Baviera Portugal, S.A.'
W, H = 595.28, 841.89
MARGEM_E, MARGEM_D = 56.7, 538.6          # o texto corre entre estes dois x
CINZA_LINHA = Color(.478431, .478431, .478431)

c = canvas.Canvas(SAIDA, pagesize=(W, H))
c.setTitle('Declaração Pessoa Politicamente Exposta (PEP)')
c.setAuthor(EMPRESA)
c.setSubject('Declaração Pessoa Politicamente Exposta (PEP) - particulares')
c.setCreator('Bimby Motorrad')
form = c.acroForm


def y(topo):
    """Linha de base medida a partir do topo da página (como nas medidas do original) -> coordenada do PDF."""
    return H - topo


def larg(t, fonte='Arial', tam=10.5):
    return pdfmetrics.stringWidth(t, fonte, tam)


def linha(x, base, partes, tam, justificar=False):
    """Escreve uma linha feita de partes (texto, fonte). Com justificar, reparte a folga pelos espaços até MARGEM_D (como o original)."""
    palavras = []   # (palavra, fonte) com o espaço que a segue já contado à parte
    for texto, fonte in partes:
        for i, p in enumerate(texto.split(' ')):
            if p == '':
                continue
            palavras.append((p, fonte))
    natural = sum(larg(p, f, tam) for p, f in palavras) + larg(' ', 'Arial', tam) * (len(palavras) - 1)
    espaco = larg(' ', 'Arial', tam)
    if justificar and len(palavras) > 1:
        espaco += (MARGEM_D - x - natural) / (len(palavras) - 1)
    cx = x
    for p, f in palavras:
        c.setFont(f, tam)
        c.drawString(cx, y(base), p)
        cx += larg(p, f, tam) + espaco
    return cx


# ---------- cabeçalho: logótipo Caetano (recorte da imagem do original, na mesma posição e escala) ----------
c.drawImage(os.path.join(AQUI, 'pep-cabecalho.jpg'), 53.13, y(27.83 + 29.5), width=124.4, height=29.5)

# ---------- título ----------
c.setFillColor(black)
c.setFont('Arial-Bold', 13)
c.drawCentredString(W / 2, y(97.7), 'Declaração Pessoa Politicamente Exposta (PEP)')

# ---------- «Eu, [nome], declaro sob compromisso de honra...» ----------
B1 = 124.1
c.setFont('Arial', 10.5)
c.drawString(MARGEM_E, y(B1), 'Eu,')
x_nome = MARGEM_E + larg('Eu, ')
depois = ', declaro sob compromisso de honra e sob'
w_nome = MARGEM_D - x_nome - larg(depois) - 6
c.drawString(x_nome + w_nome, y(B1), depois)
c.setStrokeColor(CINZA_LINHA)
c.setLineWidth(.5)
c.line(x_nome, y(B1 + 1.8), x_nome + w_nome, y(B1 + 1.8))
form.textfield(name='nome', tooltip='Nome de quem declara (conforme documento de identificação)', x=x_nome, y=y(B1 + 3.5), width=w_nome, height=14.5,
               borderWidth=0, borderColor=None, fillColor=None, textColor=black, forceBorder=False,
               fontName='Helvetica', fontSize=10, maxlen=0, fieldFlags='')
c.setFont('Arial', 10.5)
c.drawString(MARGEM_E, y(142.2), 'pena de responsabilidade criminal pela prestação de falsas declarações, que:')

# ---------- as quatro declarações: «Sou/Fui» e «Não sou/não fui», com o texto por baixo ----------
DECLARACOES = [
    ('pep', 'durante os últimos doze meses Pessoa Politicamente Exposta PEP.', 'Pessoa Politicamente Exposta (PEP)'),
    ('familia', 'durante os últimos doze meses membro próximo da família de PEP.', 'Membro próximo da família de PEP'),
    ('associada', 'pessoa reconhecidas como estreitamente associadas a PEP.', 'Pessoa reconhecida como estreitamente associada a PEP'),
    ('cargos', 'durante os últimos doze meses Titular de outros Cargos Políticos ou Públicos', 'Titular de outros Cargos Políticos ou Públicos'),
]
LADO_CAIXA = 15            # a caixa de marcar; o recuo do original (25,1 x 17,6) fica desenhado à volta
for i, (chave, texto, rotulo) in enumerate(DECLARACOES):
    opcoes = 160.3 + 36.2 * i
    frase = 178.4 + 36.2 * i
    for x0, nome, legenda in [(56.7, chave + '_sim', 'Sou/Fui'), (157.7, chave + '_nao', 'Não sou/não fui')]:
        # o recuadro do original: lados e topo finos, base grossa
        topo, base = opcoes - 10.5, opcoes + 7.1
        c.setStrokeColor(CINZA_LINHA)
        c.setLineWidth(.5)
        c.line(x0 + .3, y(topo), x0 + .3, y(base))
        c.line(x0 + 24.9, y(topo), x0 + 24.9, y(base))
        c.line(x0, y(topo), x0 + 25.1, y(topo))
        c.setStrokeColor(Color(.4, .4, .4))
        c.setLineWidth(1.5)
        c.line(x0, y(base), x0 + 25.1, y(base))
        form.checkbox(name=nome, tooltip='%s: %s' % (rotulo, legenda), x=x0 + (25.1 - LADO_CAIXA) / 2, y=y(base) + (17.6 - LADO_CAIXA) / 2 + .2,
                      size=LADO_CAIXA, buttonStyle='cross', borderWidth=0, borderColor=None, fillColor=None, textColor=black,
                      forceBorder=False, fieldFlags='')
        c.setFillColor(black)
        c.setFont('Arial', 10.5)
        c.drawString(x0 + 32.2, y(opcoes), legenda)
    c.setFillColor(black)
    c.setFont('Arial', 10.5)
    c.drawString(MARGEM_E, y(frase), texto)

# ---------- definições (Arial 9, justificadas como no original) ----------
BOLD, REG = 'Arial-Bold', 'Arial'
P = 8.15   # do topo da linha à linha de base, a 9 pt
LH = 11.9


def bloco(topo, linhas):
    """linhas: (partes, justificar, x). Cada bloco começa na linha cujo topo é `topo`."""
    for k, (partes, just, x) in enumerate(linhas):
        linha(x, topo + P + LH * k, partes, 9, just)


bloco(307.6, [
    ([('Por Pessoa Politicamente Exposta (PEP)', BOLD), (' entende-se uma pessoa que ocupe, os seguintes cargos: Chefes de Estado,', REG)], True, MARGEM_E),
    ([('Chefes de Governo, Ministros e Deputados ou Ministros Adjuntos, Membros do Parlamento ou de órgãos legislativos', REG)], True, MARGEM_E),
    ([('semelhantes, membros de órgãos governativos de partidos políticos, membros do Supremo Tribunal de Justiça, do', REG)], True, MARGEM_E),
    ([('Tribunal Constitucional ou de outros órgãos judiciais superiores, cujas decisões não estejam sujeitas a recurso, exceto', REG)], True, MARGEM_E),
    ([('em circunstâncias excecionais, membros dos Tribunais de Contas ou da administração de bancos centrais, embaixadores,', REG)], True, MARGEM_E),
    ([('chargés d’affaires (responsável de negócios) e altas patentes das Forças Armadas, membros de órgãos administrativos,', REG)], True, MARGEM_E),
    ([('de gestão ou de supervisão de empresas do Estado, subdiretores e membros do conselho de administração ou função', REG)], True, MARGEM_E),
    ([('equivalente de uma organização internacional.', REG)], False, MARGEM_E),
])
bloco(414.7, [
    ([('Por membro próximo da família de Pessoa Politicamente Exposta', BOLD), (' deve entender-se:', REG)], False, MARGEM_E),
    ([('a)', REG)], False, MARGEM_E),
    ([('b)', REG)], False, MARGEM_E),
    ([('c)', REG)], False, MARGEM_E),
])
# a lista a), b), c) tem o texto recuado (x = 74,7), como no original; escreve-se por cima das etiquetas
bloco(426.6, [
    ([('os ascendentes e descendentes diretos em linha reta de pessoa politicamente exposta;', REG)], False, 74.7),
    ([('os cônjuges ou unidos de facto de pessoa politicamente exposta;', REG)], False, 74.7),
    ([('os cônjuges ou unidos de facto dos ascendentes e descendentes diretos em linha reta de pessoa politicamente', REG)], True, 74.7),
    ([('exposta.;', REG)], False, 74.7),
])
bloco(486.1, [
    ([('Por “pessoa reconhecida como estreitamente associada”', BOLD), (' entende-se:', REG)], False, MARGEM_E),
    ([('a) Qualquer pessoa singular, conhecida como comproprietária, com PEP, de uma pessoa coletiva ou de um centro de', REG)], True, MARGEM_E),
    ([('interesses coletivos sem personalidade jurídica;', REG)], False, MARGEM_E),
    ([('b) Qualquer pessoa singular que seja proprietária de capital social ou detentora de direitos de voto de uma pessoa coletiva,', REG)], True, MARGEM_E),
    ([('ou de património de um centro de interesses coletivos sem personalidade jurídica, conhecidos como tendo por beneficiário', REG)], True, MARGEM_E),
    ([('efetivo uma PEP;', REG)], False, MARGEM_E),
    ([('c) Qualquer pessoa singular, conhecida como tendo relações societárias, comerciais ou profissionais com PEP.', REG)], False, MARGEM_E),
])
bloco(581.3, [
    ([('São Titulares de outros Cargos Políticos ou Públicos, os', BOLD)], False, MARGEM_E),
    ([('a) Gestores públicos e membros de órgão de administração de sociedade anónima de capitais públicos, que exerçam', REG)], True, MARGEM_E),
    ([('funções executivas;', REG)], False, MARGEM_E),
    ([('b) Titulares de órgão de gestão de empresa participada pelo Estado, quando designados por este;', REG)], False, MARGEM_E),
    ([('c) Membros de órgãos de gestão das empresas que integram os sectores empresarial regional ou local;', REG)], False, MARGEM_E),
    ([('d) Membros de órgãos diretivos dos institutos públicos;', REG)], False, MARGEM_E),
    ([('e) Membros do conselho de administração de entidade administrativa independente;', REG)], False, MARGEM_E),
    ([('f) Titulares de cargos de direção superior do 1.º grau e do 2.º grau, e equiparados, e dirigentes máximos dos serviços das', REG)], True, MARGEM_E),
    ([('câmaras municipais e dos serviços municipalizados, quando existam.', REG)], False, MARGEM_E),
])

# ---------- data e assinatura ----------
B_DATA = 700.3 + 9.5
c.setFillColor(black)
c.setFont('Arial-Bold', 10.5)
c.drawString(MARGEM_E, y(B_DATA), 'Data:')
x_data = MARGEM_E + larg('Data: ', 'Arial-Bold')
W_DATA = 92
c.setStrokeColor(CINZA_LINHA)
c.setLineWidth(.5)
c.line(x_data, y(B_DATA + 1.8), x_data + W_DATA, y(B_DATA + 1.8))
form.textfield(name='data', tooltip='Data da declaração (dd/mm/aaaa)', x=x_data, y=y(B_DATA + 3.5), width=W_DATA, height=14.5,
               borderWidth=0, borderColor=None, fillColor=None, textColor=black, forceBorder=False,
               fontName='Helvetica', fontSize=10, maxlen=0, fieldFlags='')

B_ASS = 728.1 + 9.5
c.setFont('Arial-Bold', 10.5)
c.drawString(MARGEM_E, y(B_ASS), 'Assinatura:')
x_ass = MARGEM_E + larg('Assinatura: ', 'Arial-Bold') + 4
c.setStrokeColor(black)
c.setLineWidth(.6)
c.line(x_ass, y(B_ASS + 1.5), 511.5, y(B_ASS + 1.5))
c.setFont('Arial', 10)
c.drawCentredString((x_ass + 511.5) / 2, y(751.05), '(conforme documento de identificação)')

# ---------- rodapé: dados da empresa (recorte da imagem do original, na mesma posição e escala) ----------
c.drawImage(os.path.join(AQUI, 'pep-rodape.jpg'), 39.30, y(792.8 + 32.74), width=517.4, height=32.74)

c.showPage()
c.save()
print('gerado', os.path.abspath(SAIDA))
