"""Final year mock examination papers (Robotics), set out in the style of the national examination.
Usage: python3 scripts/worksheets/mock-papers.py
  -> teaching/mock/Robotics-Mock-Paper-1-Objective.pdf    question booklet, 40 objective questions
  -> teaching/mock/Robotics-Mock-Paper-1-Answer-Sheet.pdf  shading sheet (print one per candidate)
  -> teaching/mock/Robotics-Mock-Paper-2-Essay.pdf         essay paper
  -> teaching/mock/Robotics-Mock-Marking-Scheme.pdf        teacher only
Questions come from src/data/paper1.json and paper2.json (the site's practice papers). The files stay in teaching/
(never published on the site), because they are examination papers.
Objective answers are spread evenly over A to D: each correct option is moved to its planned letter, except where all
the options are numbers (those keep their sorted order). The marking scheme always matches the printed papers."""
import json, pathlib, random, re
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import black, white, HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.platypus import (BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether,
                                PageBreak, Flowable, CondPageBreak)

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'teaching/mock'
OUT.mkdir(parents=True, exist_ok=True)
F = '/usr/share/fonts/truetype/liberation/'
for n, f in [('Serif', 'LiberationSerif-Regular'), ('Serif-Bold', 'LiberationSerif-Bold'), ('Serif-Italic', 'LiberationSerif-Italic'), ('Serif-BoldItalic', 'LiberationSerif-BoldItalic')]:
    pdfmetrics.registerFont(TTFont(n, F + f + '.ttf'))
registerFontFamily('Serif', normal='Serif', bold='Serif-Bold', italic='Serif-Italic', boldItalic='Serif-BoldItalic')

SCHOOL = 'KOASE STEM SENIOR HIGH/TECHNICAL SCHOOL'
CAPTION = f'{SCHOOL} FINAL YEAR MOCK'
HEADING = f'{SCHOOL}<br/>FINAL YEAR MOCK'  # printed heading: the school, then the examination
GREY = HexColor('#555555')
W = A4[0] - 4.4 * cm

body = ParagraphStyle('b', fontName='Serif', fontSize=12, leading=16.5)
bold = ParagraphStyle('bb', parent=body, fontName='Serif-Bold')
centre = ParagraphStyle('c', parent=body, alignment=1)
ctitle = ParagraphStyle('ct', parent=body, fontName='Serif-Bold', fontSize=15, leading=20, alignment=1)
csub = ParagraphStyle('cs', parent=body, fontName='Serif-Bold', fontSize=13, leading=18, alignment=1)
cbig = ParagraphStyle('cb', parent=body, fontName='Serif-Bold', fontSize=22, leading=28, alignment=1)
small = ParagraphStyle('s', parent=body, fontSize=10.5, leading=14, textColor=GREY)
cell = ParagraphStyle('cell', parent=body, spaceAfter=0)
qstem = ParagraphStyle('qs', parent=body, leftIndent=26, firstLineIndent=-26, spaceAfter=4)
opt = ParagraphStyle('o', parent=body, leftIndent=26)
ans = ParagraphStyle('ans', parent=body, fontSize=11.5, leading=15.5)
ansb = ParagraphStyle('ansb', parent=ans, fontName='Serif-Bold')


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


# ---------------------------------------------------------------- data
P1 = json.load(open(ROOT / 'src/data/paper1.json'))
P2 = json.load(open(ROOT / 'src/data/paper2.json'))
L = 'ABCD'


def is_number(s):
    try: float(s.replace('−', '-').replace(',', '').split()[0]); return True
    except (ValueError, IndexError): return False


def balance(questions):
    """Move each correct option to a planned letter so that A to D are each correct a quarter of the time."""
    fixed = [q for q in questions if all(is_number(v) for v in q['options'].values())]
    counts = {k: sum(1 for q in fixed if q['answer'] == k) for k in L}
    per = len(questions) // 4
    plan = [k for k in L for _ in range(max(0, per - counts[k]))]
    rng = random.Random(2026)
    for _ in range(200):  # avoid the same letter three times in a row
        rng.shuffle(plan)
        out, it = [], iter(plan)
        seq = [q['answer'] if q in fixed else next(it) for q in questions]
        if all(not (seq[i] == seq[i + 1] == seq[i + 2]) for i in range(len(seq) - 2)):
            break
    result = []
    for q, target in zip(questions, seq):
        opts = [q['options'][k] for k in L]
        right = opts[L.index(q['answer'])]
        if q not in fixed:
            others = [o for o in opts if o != right]
            opts = others[:L.index(target)] + [right] + others[L.index(target):]
        # Explanations that name an option by letter ("Option A") follow the option to its new letter.
        old_letter = {v: k for k, v in q['options'].items()}
        new_letter = {old_letter[v]: L[i] for i, v in enumerate(opts)}
        expl = re.sub(r'\b([Oo]ption) ([A-D])\b', lambda m: f'{m.group(1)} {new_letter[m.group(2)]}', q.get('explanation', ''))
        result.append({**q, 'options': dict(zip(L, opts)), 'answer': L[opts.index(right)], 'explanation': expl})
    return result


P1B = balance(P1)


# ---------------------------------------------------------------- page furniture
class Numbered(rl_canvas.Canvas):
    """Page numbers at the top, and "Turn over" at the foot of every page except the last."""
    def __init__(self, *a, label='', **k):
        super().__init__(*a, **k); self._pages = []; self.label = label
    def showPage(self):
        self._pages.append(dict(self.__dict__)); self._startPage()
    def save(self):
        n = len(self._pages)
        for i, st in enumerate(self._pages):
            self.__dict__.update(st)
            if i > 0:
                self.setFont('Serif', 11); self.drawCentredString(A4[0] / 2, A4[1] - 1.3 * cm, str(i + 1))
                if self.label: self.setFont('Serif-Italic', 9); self.setFillColor(GREY); self.drawString(2.2 * cm, A4[1] - 1.3 * cm, self.label); self.setFillColor(black)
            if i < n - 1 and self.label:
                self.setFont('Serif-BoldItalic', 11); self.drawRightString(A4[0] - 2.2 * cm, 1.2 * cm, 'Turn over')
            super().showPage()
        super().save()


def build(path, story, label, title):
    doc = BaseDocTemplate(str(path), pagesize=A4, leftMargin=2.2 * cm, rightMargin=2.2 * cm, topMargin=2.0 * cm, bottomMargin=2.0 * cm,
                          title=title, author=SCHOOL, subject=CAPTION)
    doc.addPageTemplates([PageTemplate(frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='f')])])
    doc.build(story, canvasmaker=lambda *a, **k: Numbered(*a, label=label, **k))


class Boxes(Flowable):
    """A row of empty boxes (index number)."""
    def __init__(self, n, size=0.75 * cm):
        super().__init__(); self.n = n; self.s = size
    def wrap(self, aw, ah): return self.n * self.s, self.s
    def draw(self):
        for i in range(self.n): self.canv.rect(i * self.s, 0, self.s, self.s)


class Bubbles(Flowable):
    """A B C D answer spaces; `shade` fills one (for the example)."""
    def __init__(self, shade=None, r=7):
        super().__init__(); self.shade = shade; self.r = r
    def wrap(self, aw, ah): return 4 * 3.2 * self.r + 10, 2.4 * self.r
    def draw(self):
        c = self.canv
        for i, k in enumerate(L):
            x = self.r + 2 + i * 3.2 * self.r; y = self.r + 1
            c.setLineWidth(0.8); c.ellipse(x - self.r * 1.1, y - self.r * 0.8, x + self.r * 1.1, y + self.r * 0.8, fill=1 if k == self.shade else 0)
            if k != self.shade: c.setFont('Serif', self.r * 1.25); c.drawCentredString(x, y - self.r * 0.42, k)


def candidate_block():
    t = Table([[Paragraph('<b>Name:</b>', body), Paragraph('.' * 95, body)],
               [Paragraph('<b>Index Number:</b>', body), Boxes(10)],
               [Paragraph('<b>Class:</b>', body), Paragraph('.' * 40, body)]],
              colWidths=[3.6 * cm, W - 3.6 * cm], rowHeights=[0.95 * cm, 1.05 * cm, 0.95 * cm])
    t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LEFTPADDING', (0, 0), (-1, -1), 0)]))
    return t


def title_box(paper, kind, time):
    t = Table([[Paragraph(HEADING, ctitle)], [Spacer(1, 6)], [Paragraph('ROBOTICS', cbig)], [Paragraph(paper, csub)],
               [Paragraph(kind, csub)], [Paragraph(time, ParagraphStyle('tm', parent=centre, fontName='Serif-Italic', fontSize=13))]],
              colWidths=[W])
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 1.6, black),
                           ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    return t


def instructions_box(lines, heading='INSTRUCTIONS TO CANDIDATES'):
    rows = [[Paragraph(f'<b>{heading}</b>', centre)]] + [[Paragraph(x, body)] for x in lines]
    t = Table(rows, colWidths=[W])
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.8, black), ('LEFTPADDING', (0, 0), (-1, -1), 10), ('RIGHTPADDING', (0, 0), (-1, -1), 10),
                           ('TOPPADDING', (0, 0), (-1, -1), 3), ('BOTTOMPADDING', (0, 0), (-1, -1), 3)]))
    return t


# ---------------------------------------------------------------- Paper 1
def paper1():
    s = [candidate_block(), Spacer(1, 14), title_box('PAPER 1', 'OBJECTIVE TEST', '1 hour'), Spacer(1, 14),
         Paragraph('<b>Do not open this booklet until you are told to do so.</b> While you are waiting, read the following instructions carefully.', body), Spacer(1, 8)]
    s.append(instructions_box([
        '1. Write your <b>name</b>, <b>index number</b> and <b>class</b> in the spaces provided above and on your answer sheet.',
        '2. Use <b>HB or 2B pencil</b> throughout.',
        '3. This paper consists of <b>40</b> questions. Answer <b>all</b> the questions.',
        '4. Each question is followed by four options lettered <b>A</b> to <b>D</b>. Find the correct option for each question and shade, in pencil, '
        'on your answer sheet the answer space which bears the same letter as the option you have chosen.',
        '5. Give only <b>one</b> answer to each question. If you change an answer, erase the first one completely.',
        '6. Do all rough work on this question booklet. Non-programmable calculators may be used.',
    ]))
    ex = Table([[Paragraph('<b>Example:</b> Which of the following is a sensor?', body), ''],
                [Paragraph('A.&nbsp;&nbsp;Gear', body), Paragraph('B.&nbsp;&nbsp;Ultrasonic sensor', body)],
                [Paragraph('C.&nbsp;&nbsp;Wheel', body), Paragraph('D.&nbsp;&nbsp;Battery', body)],
                [Paragraph('The correct answer is <i>Ultrasonic sensor</i>, which is lettered <b>B</b>. So answer space B is shaded:', body), ''],
                [Bubbles('B'), '']], colWidths=[W / 2, W / 2])
    ex.setStyle(TableStyle([('SPAN', (0, 0), (1, 0)), ('SPAN', (0, 3), (1, 3)), ('SPAN', (0, 4), (1, 4)), ('LEFTPADDING', (0, 0), (-1, -1), 10)]))
    s += [Spacer(1, 10), ex, Spacer(1, 14), Paragraph('<b>Do not turn over this page until you are told to do so.</b>', centre), PageBreak()]

    s += [Paragraph('<b>Answer all the questions.</b>', centre), Paragraph('Each question is followed by four options lettered A to D. Choose the correct option for each question.', ParagraphStyle('i', parent=centre, fontName='Serif-Italic')), Spacer(1, 10)]
    for q in P1B:
        o = q['options']
        short = max(len(v) for v in o.values()) <= 26
        stem = Paragraph(f'<b>{q["n"]}.</b>&nbsp;&nbsp;&nbsp;{esc(q["question"])}', qstem)
        if short:
            t = Table([[Paragraph(f'A.&nbsp;&nbsp;{esc(o["A"])}', body), Paragraph(f'B.&nbsp;&nbsp;{esc(o["B"])}', body)],
                       [Paragraph(f'C.&nbsp;&nbsp;{esc(o["C"])}', body), Paragraph(f'D.&nbsp;&nbsp;{esc(o["D"])}', body)]], colWidths=[(W - 26) / 2] * 2)
            t.setStyle(TableStyle([('LEFTPADDING', (0, 0), (-1, -1), 0), ('TOPPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 1)]))
            outer = Table([['', t]], colWidths=[26, W - 26]); outer.setStyle(TableStyle([('LEFTPADDING', (0, 0), (-1, -1), 0), ('RIGHTPADDING', (0, 0), (-1, -1), 0)]))
            block = [stem, outer]
        else:
            block = [stem] + [Paragraph(f'{k}.&nbsp;&nbsp;{esc(o[k])}', opt) for k in L]
        s.append(KeepTogether(block + [Spacer(1, 9)]))
    s += [Spacer(1, 16), Paragraph('<b>END OF PAPER</b>', centre)]
    build(OUT / 'Robotics-Mock-Paper-1-Objective.pdf', s, 'Robotics Paper 1', 'Robotics Paper 1: Objective Test')


def answer_sheet():
    s = [Paragraph(HEADING, ctitle), Paragraph('ROBOTICS PAPER 1: OBJECTIVE TEST ANSWER SHEET', csub), Spacer(1, 10), candidate_block(), Spacer(1, 8),
         Paragraph('Use HB or 2B pencil. Shade <b>one</b> answer space for each question, like this:', body), Bubbles('C', r=6), Spacer(1, 4),
         Paragraph('Erase completely any answer you wish to change. Do not make any other marks on this sheet.', body), Spacer(1, 10)]
    cols = []
    for c in range(4):
        rows = []
        for n in range(c * 10 + 1, c * 10 + 11):
            rows.append([Paragraph(f'<b>{n}</b>', ParagraphStyle('n', parent=body, alignment=2)), Bubbles(r=6.5)])
        t = Table(rows, colWidths=[0.9 * cm, 3.0 * cm], rowHeights=[0.95 * cm] * 10)
        t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LEFTPADDING', (0, 0), (-1, -1), 2), ('RIGHTPADDING', (0, 0), (-1, -1), 2)]))
        cols.append(t)
    grid = Table([cols], colWidths=[W / 4] * 4)
    grid.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 1, black), ('INNERGRID', (0, 0), (-1, -1), 0.5, GREY), ('TOPPADDING', (0, 0), (-1, -1), 8), ('BOTTOMPADDING', (0, 0), (-1, -1), 8)]))
    s += [grid, Spacer(1, 16),
          Table([[Paragraph('<b>For the examiner only</b>', body), Paragraph('Score: ........ / 40', body), Paragraph('Initials: ..........', body)]], colWidths=[W / 3] * 3)]
    build(OUT / 'Robotics-Mock-Paper-1-Answer-Sheet.pdf', s, '', 'Robotics Paper 1: Answer Sheet')


# ---------------------------------------------------------------- Paper 2 figure and table
class LogicFigure(Flowable):
    """Fig. 1: X and NOT Y into AND gate 1, Y and Z into AND gate 2, both into an XOR gate with output F."""
    def wrap(self, aw, ah): self.w = aw; return aw, 5.6 * cm
    def draw(self):
        c = self.canv; c.setLineWidth(1.2); c.setFont('Serif-Italic', 13)
        x0 = 1.4 * cm; yX, yY, yZ = 4.6 * cm, 3.0 * cm, 1.0 * cm
        g1 = (6.2 * cm, 3.9 * cm); g2 = (6.2 * cm, 1.4 * cm); gx = (10.4 * cm, 2.65 * cm)
        gw, gh = 1.7 * cm, 1.3 * cm
        for lab, y in (('X', yX), ('Y', yY), ('Z', yZ)): c.drawRightString(x0 - 6, y - 4, lab)

        def and_gate(x, y):
            p = c.beginPath(); p.moveTo(x, y - gh / 2); p.lineTo(x + gw / 2, y - gh / 2)
            p.arcTo(x, y - gh / 2, x + gw, y + gh / 2, -90, 180); p.lineTo(x, y + gh / 2); p.close(); c.drawPath(p)

        def xor_gate(x, y):
            p = c.beginPath(); p.moveTo(x, y - gh / 2)
            p.curveTo(x + gw * 0.55, y - gh / 2, x + gw * 0.9, y - gh * 0.2, x + gw, y)
            p.curveTo(x + gw * 0.9, y + gh * 0.2, x + gw * 0.55, y + gh / 2, x, y + gh / 2)
            p.curveTo(x + gw * 0.25, y + gh * 0.2, x + gw * 0.25, y - gh * 0.2, x, y - gh / 2); c.drawPath(p)
            q = c.beginPath(); q.moveTo(x - 7, y - gh / 2); q.curveTo(x - 7 + gw * 0.25, y - gh * 0.2, x - 7 + gw * 0.25, y + gh * 0.2, x - 7, y + gh / 2); c.drawPath(q)

        # inputs
        c.line(x0, yX, g1[0], yX); c.line(g1[0], yX, g1[0], g1[1] + gh / 4)
        # Y splits: to NOT gate (gate 1) and to gate 2
        jy = 3.2 * cm
        c.line(x0, yY, jy, yY); c.circle(jy, yY, 2.2, fill=1)
        nx = 3.9 * cm; c.line(jy, yY, jy, g1[1] - gh / 4); c.line(jy, g1[1] - gh / 4, nx, g1[1] - gh / 4)
        p = c.beginPath(); tri = 0.9 * cm; p.moveTo(nx, g1[1] - gh / 4 - 0.35 * cm); p.lineTo(nx, g1[1] - gh / 4 + 0.35 * cm); p.lineTo(nx + tri, g1[1] - gh / 4); p.close(); c.drawPath(p)
        c.circle(nx + tri + 3.5, g1[1] - gh / 4, 3.5); c.line(nx + tri + 7, g1[1] - gh / 4, g1[0], g1[1] - gh / 4)
        c.line(jy, yY, jy, g2[1] + gh / 4); c.line(jy, g2[1] + gh / 4, g2[0], g2[1] + gh / 4)
        c.line(x0, yZ, g2[0] - 0.6 * cm, yZ); c.line(g2[0] - 0.6 * cm, yZ, g2[0] - 0.6 * cm, g2[1] - gh / 4); c.line(g2[0] - 0.6 * cm, g2[1] - gh / 4, g2[0], g2[1] - gh / 4)
        and_gate(*g1); and_gate(*g2)
        c.setFont('Serif', 10); c.drawCentredString(g1[0] + gw * 0.45, g1[1] - 4, 'AND 1'); c.drawCentredString(g2[0] + gw * 0.45, g2[1] - 4, 'AND 2')
        # to XOR
        mx = 9.2 * cm
        c.line(g1[0] + gw, g1[1], mx, g1[1]); c.line(mx, g1[1], mx, gx[1] + gh / 4); c.line(mx, gx[1] + gh / 4, gx[0] + 4, gx[1] + gh / 4)
        c.line(g2[0] + gw, g2[1], mx, g2[1]); c.line(mx, g2[1], mx, gx[1] - gh / 4); c.line(mx, gx[1] - gh / 4, gx[0] + 4, gx[1] - gh / 4)
        xor_gate(*gx); c.drawCentredString(gx[0] + gw * 0.5, gx[1] - 4, 'XOR')
        c.line(gx[0] + gw, gx[1], gx[0] + gw + 1.2 * cm, gx[1]); c.setFont('Serif-Italic', 13); c.drawString(gx[0] + gw + 1.3 * cm, gx[1] - 4, 'F')


def truth_rows(filled):
    rows = []
    for i in range(8):
        X, Y, Z = (i >> 2) & 1, (i >> 1) & 1, i & 1
        a, b = X & (1 - Y), Y & Z
        rows.append([str(X), str(Y), str(Z)] + ([str(a), str(b), str(a ^ b)] if filled else ['', '', '']))
    t = Table([['X', 'Y', 'Z', "XY'", 'YZ', 'F']] + rows, colWidths=[1.5 * cm] * 6, rowHeights=[0.75 * cm] * 9)
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.8, black), ('FONT', (0, 0), (-1, -1), 'Serif', 12), ('FONT', (0, 0), (-1, 0), 'Serif-Bold', 12),
                           ('ALIGN', (0, 0), (-1, -1), 'CENTER'), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE')]))
    return t


def split_label(label):
    """'(d)(ii)' -> ('(d)', '(ii)'); '(a)' -> ('(a)', '')."""
    i = label.find(')(')
    return (label[:i + 1], label[i + 1:]) if i >= 0 else (label, '')


def paper2_parts(q):
    out, last = [], None
    for x in q['parts']:
        letter, roman = split_label(x['label'])
        show = letter if letter != last else ''
        last = letter
        text = esc(x['text'])
        if q['id'] == 'Q4' and x['id'] == 'b':
            text = "Copy and complete the truth table in Table 1 for the circuit in Fig. 1."
        if q['id'] == 'Q4' and x['id'] == 'a':
            text = 'Write the Boolean expression for the output F of the circuit in Fig. 1.'
        mk = f"[{x['marks']} mark{'s' if x['marks'] != 1 else ''}]"
        out.append([Paragraph(show, body), Paragraph(f'{roman}&nbsp;&nbsp;{text}' if roman else text, body), Paragraph(mk, ParagraphStyle('m', parent=body, alignment=2))])
    t = Table(out, colWidths=[1.0 * cm, W - 3.6 * cm, 2.6 * cm])
    t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 6)]))
    return t


def paper2():
    total = sum(x['marks'] for x in P2['questions'][0]['parts']) + 3 * 10
    s = [candidate_block(), Spacer(1, 14), title_box('PAPER 2', 'ESSAY', '2 hours'), Spacer(1, 14),
         Paragraph('<b>Do not open this booklet until you are told to do so.</b>', body), Spacer(1, 8),
         instructions_box([
             '1. Write your <b>name</b>, <b>index number</b> and <b>class</b> in the spaces provided above and on your answer booklet.',
             '2. This paper consists of <b>two</b> parts: Part I and Part II.',
             '3. Answer <b>Question 1</b> in Part I, which is compulsory, and any <b>three</b> questions from Part II.',
             f'4. Question 1 carries 15 marks; each question in Part II carries 10 marks. Total: {total} marks.',
             '5. Write all your answers in the answer booklet provided. Begin each question on a fresh page.',
             '6. Show all working for calculations, with units. Non-programmable calculators may be used.',
             '7. Diagrams and flowcharts should be neat and clearly labelled.',
             '8. Credit will be given for clarity of expression and orderly presentation of material.',
         ]), Spacer(1, 18), Paragraph('<b>Do not turn over this page until you are told to do so.</b>', centre), PageBreak()]
    for i, q in enumerate(P2['questions']):
        n = i + 1
        if i == 0: s += [Paragraph('<b>PART I</b>', centre), Paragraph('<i>Answer this question. It is compulsory.</i>', centre), Spacer(1, 8)]
        if i == 1: s += [CondPageBreak(8 * cm), Spacer(1, 10), Paragraph('<b>PART II</b>', centre), Paragraph('<i>Answer any <b>three</b> questions from this part.</i>', centre), Spacer(1, 8)]
        block = [Paragraph(f'<b>{n}.</b>&nbsp;&nbsp;&nbsp;{esc(q["stem"])}', qstem)]
        if q['id'] == 'Q4':
            block += [Spacer(1, 4), LogicFigure(), Paragraph('<b>Fig. 1</b>', centre), Spacer(1, 6)]
        block += [Spacer(1, 2), paper2_parts(q)]
        if q['id'] == 'Q4':
            block += [Spacer(1, 4), Paragraph('<b>Table 1</b>', centre), Spacer(1, 3), truth_rows(False)]
        s += [KeepTogether(block), Spacer(1, 16)]
    s += [Spacer(1, 10), Paragraph('<b>END OF PAPER</b>', centre)]
    build(OUT / 'Robotics-Mock-Paper-2-Essay.pdf', s, 'Robotics Paper 2', 'Robotics Paper 2: Essay')


# ---------------------------------------------------------------- Marking scheme
def marking_scheme():
    s = [Paragraph(HEADING, ctitle), Paragraph('ROBOTICS: MARKING SCHEME', csub),
         Paragraph('<i>Confidential. For examiners only.</i>', centre), Spacer(1, 14),
         Paragraph('<b>PAPER 1: OBJECTIVE TEST</b> (40 marks, 1 mark each)', body), Spacer(1, 6)]
    rows = [[Paragraph(f'<b>{q["n"]}.</b>&nbsp;&nbsp;{q["answer"]}', body) for q in P1B[r::10]] for r in range(10)]
    t = Table(rows, colWidths=[W / 4] * 4)
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.6, GREY), ('LEFTPADDING', (0, 0), (-1, -1), 12), ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    counts = {k: sum(1 for q in P1B if q['answer'] == k) for k in L}
    s += [t, Spacer(1, 4), Paragraph('Answers: ' + ', '.join(f'{k} {v}' for k, v in counts.items()) + '.', small), Spacer(1, 10),
          Paragraph('<b>Reasons for the answers</b> (for going over the paper with the class)', body), Spacer(1, 4)]
    for q in P1B:
        s.append(Paragraph(f'<b>{q["n"]}. {q["answer"]}</b> ({esc(q["options"][q["answer"]])}). {esc(q.get("explanation", ""))}', ParagraphStyle('ex', parent=ans, spaceAfter=4)))
    s += [PageBreak(), Paragraph('<b>PAPER 2: ESSAY</b> (Question 1: 15 marks; any three of Questions 2 to 6: 10 marks each)', body),
          Paragraph('Award marks for any correct point in the candidate\'s own words. Accept other correct answers that are not listed.', small), Spacer(1, 8)]
    for i, q in enumerate(P2['questions']):
        block = [Paragraph(f'<b>Question {i + 1}: {esc(q["title"])}</b>', ParagraphStyle('h', parent=body, fontSize=13, spaceBefore=6, spaceAfter=4))]
        rows = [[Paragraph('<b>Part</b>', ans), Paragraph('<b>Expected answer and marking points</b>', ans), Paragraph('<b>Marks</b>', ans)]]
        for x in q['parts']:
            pts = ''.join(f'<br/>&bull; {esc(p["text"])} <b>[{p["marks"]}]</b>' for p in x.get('points', []))
            rows.append([Paragraph(x['label'], ans), Paragraph(esc(x['model']).replace('\n', '<br/>') + (f'<br/><i>Marking points:</i>{pts}' if pts else ''), ans), Paragraph(str(x['marks']), ParagraphStyle('mc', parent=ans, alignment=1))])
        rows.append([Paragraph('', ans), Paragraph('<b>Total</b>', ans), Paragraph(f'<b>{sum(x["marks"] for x in q["parts"])}</b>', ParagraphStyle('mt', parent=ans, alignment=1))])
        t = Table(rows, colWidths=[1.7 * cm, W - 3.4 * cm, 1.7 * cm], repeatRows=1)
        t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.6, GREY), ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('BACKGROUND', (0, 0), (-1, 0), HexColor('#EEEEEE'))]))
        block.append(t)
        if q['id'] == 'Q4':
            block += [Spacer(1, 6), Paragraph('Completed Table 1 (award the truth-table marks for correct XY\', YZ and F columns):', ans), Spacer(1, 3), truth_rows(True)]
        s += [KeepTogether(block[:2]) if len(block) == 2 else block[0], *(block[1:] if len(block) > 2 else []), Spacer(1, 10)]
    build(OUT / 'Robotics-Mock-Marking-Scheme.pdf', s, '', 'Robotics Mock: Marking Scheme')


paper1(); answer_sheet(); paper2(); marking_scheme()
for f in sorted(OUT.glob('*.pdf')): print('wrote', f.relative_to(ROOT))
