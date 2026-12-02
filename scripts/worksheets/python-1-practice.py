"""Python 1 practice workbook: variables, data types and operators (STEM 3, Section 5, Focal Area 1).
Usage: python3 scripts/worksheets/python-1-practice.py
  -> public/teaching/python-1/python-1-practice-workbook.pdf          (learners: questions and writing space)
  -> teaching/python-1/answers/python-1-practice-answers.pdf          (teacher only, never published)
Every "what is printed?" answer, every value and every type in the key is produced by running the code,
so the key always matches what Python really does."""
import contextlib, io, keyword, pathlib
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle,
                                PageBreak, KeepTogether, Flowable)

ROOT = pathlib.Path(__file__).resolve().parents[2]
F = '/usr/share/fonts/truetype/dejavu/'
pdfmetrics.registerFont(TTFont('Sans', F + 'DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('Sans-Bold', F + 'DejaVuSans-Bold.ttf'))
pdfmetrics.registerFont(TTFont('Mono', F + 'DejaVuSansMono.ttf'))
pdfmetrics.registerFont(TTFont('Mono-Bold', F + 'DejaVuSansMono-Bold.ttf'))
from reportlab.pdfbase.pdfmetrics import registerFontFamily
registerFontFamily('Sans', normal='Sans', bold='Sans-Bold', italic='Sans', boldItalic='Sans-Bold')

INK, GREEN, GREY, PALE, CODEBG, RULE, ANS = HexColor('#111111'), HexColor('#006B3F'), HexColor('#444444'), HexColor('#EEF3EC'), HexColor('#F2F2F2'), HexColor('#9AA39A'), HexColor('#B3261E')
W = A4[0] - 4 * cm  # text width

title = ParagraphStyle('t', fontName='Sans-Bold', fontSize=26, leading=32, textColor=INK, spaceAfter=8)
h1 = ParagraphStyle('h1', fontName='Sans-Bold', fontSize=20, leading=25, textColor=GREEN, spaceBefore=4, spaceAfter=6)
h2 = ParagraphStyle('h2', fontName='Sans-Bold', fontSize=15, leading=20, textColor=INK, spaceBefore=10, spaceAfter=4)
body = ParagraphStyle('b', fontName='Sans', fontSize=13, leading=19, textColor=INK, spaceAfter=6)
small = ParagraphStyle('s', parent=body, fontSize=11.5, leading=16, textColor=GREY)
qnum = ParagraphStyle('q', parent=body, fontName='Sans-Bold', spaceAfter=3)
cell = ParagraphStyle('c', parent=body, spaceAfter=0)
cellmono = ParagraphStyle('cm', parent=cell, fontName='Mono', fontSize=13.5, leading=18)
ansmono = ParagraphStyle('am', parent=cellmono, textColor=ANS, fontName='Mono-Bold')
anstext = ParagraphStyle('at', parent=cell, textColor=ANS, fontName='Sans-Bold')


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def run(code):
    """Run code; return what it prints, or the error Python shows."""
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(code, {})
        return out.getvalue().rstrip('\n')
    except Exception as e:  # noqa: BLE001
        before = out.getvalue().rstrip('\n')
        err = f'{type(e).__name__}: {e}'
        return (before + '\n' if before else '') + err


class Code(Flowable):
    """A code box: light grey, a green bar on the left, large monospace text."""
    def __init__(self, text, size=13.5, colour=INK, bg=CODEBG, label=None):
        super().__init__(); self.lines = text.split('\n'); self.size = size; self.colour = colour; self.bg = bg; self.label = label
        self.lead = size * 1.42
    def wrap(self, aw, ah):
        self.w = aw; self.h = len(self.lines) * self.lead + 14 + (14 if self.label else 0); return self.w, self.h
    def draw(self):
        c = self.canv; c.setFillColor(self.bg); c.setStrokeColor(self.bg); c.roundRect(0, 0, self.w, self.h, 4, fill=1, stroke=0)
        c.setFillColor(GREEN); c.rect(0, 0, 4, self.h, fill=1, stroke=0)
        y = self.h - 8
        if self.label:
            c.setFont('Sans', 9.5); c.setFillColor(GREY); c.drawString(14, y - 9, self.label); y -= 14
        c.setFont('Mono', self.size); c.setFillColor(self.colour)
        for ln in self.lines:
            y -= self.lead; c.drawString(14, y + self.lead * 0.28, ln)


class Lines(Flowable):
    """Writing space: n ruled lines, with an optional label on the first."""
    def __init__(self, n, label='', gap=0.95 * cm):
        super().__init__(); self.n = n; self.label = label; self.gap = gap
    def wrap(self, aw, ah):
        self.w = aw; return aw, self.n * self.gap + 4
    def draw(self):
        c = self.canv; c.setStrokeColor(RULE); c.setLineWidth(0.8)
        for i in range(self.n):
            y = (self.n - i - 1) * self.gap + 2
            c.line(0, y, self.w, y)
        if self.label:
            c.setFont('Sans-Bold', 12); c.setFillColor(GREY); c.drawString(0, (self.n - 1) * self.gap + 8, self.label)


def answer_box(text, width=22):
    """The answer in red; long lines (error messages) wrap to fit the narrow answer column."""
    import textwrap
    lines = [w for l in text.split('\n') for w in (textwrap.wrap(l, width, subsequent_indent='  ', drop_whitespace=False) or [''])]
    return Code('\n'.join(lines), size=13, colour=ANS, bg=HexColor('#FBEDEC'))


# ------------------------------------------------------------------ content

QUICK_REF = [
    ('Variable', 'a named box that stores a value', 'speed = 50'),
    ('int', 'whole numbers', '0   12   -5'),
    ('float', 'numbers with a decimal point', '3.5   100.0   -0.25'),
    ('str', 'text, inside quotation marks', '"Motor A"   "25"'),
    ('bool', 'only True or False', 'True   False'),
    ('type()', 'tells you the data type', 'type(3.5)  gives  float'),
    ('+  -  *', 'add, subtract, multiply', '7 + 2   gives  9'),
    ('/', 'divide: ALWAYS gives a float', '10 / 2   gives  5.0'),
    ('//', 'integer (floor) division: whole part only', '17 // 5  gives  3'),
    ('%', 'modulo: the remainder', '17 % 5   gives  2'),
    ('**', 'power', '2 ** 3   gives  8'),
    ('+ with text', 'joins strings', '"ab" + "cd"  gives  abcd'),
    ('* with text', 'repeats a string', '"Go" * 3  gives  GoGoGo'),
]

# Part 1: variables, predict the output
P1 = [
    'speed = 40\nprint(speed)',
    'robot = "AgriBot"\nprint(robot)',
    'battery = 80\nbattery = 65\nprint(battery)',
    'x = 4\nx = x * 3\nprint(x)',
    'steps = 10\nsteps = steps + 5\nprint(steps)',
    'a = 7\nb = a\na = 2\nprint(a, b)',
    'name = "Kofi"\nprint("name")\nprint(name)',
    'distance = 12\ntime = 4\nprint(distance / time)',
    'left = 30\nright = 45\ntotal = left + right\nprint("Total:", total)',
    'count = 0\ncount = count + 1\ncount = count + 1\ncount = count + 1\nprint(count)',
    'temp = 31.5\ntemp = temp - 1.5\nprint(temp)',
    'x = 5\ny = 3\nx = y\ny = x\nprint(x, y)',
    'x = 5\ny = 3\ntemp = x\nx = y\ny = temp\nprint(x, y)',
    'robot_id = "KS-07"\nlevel = 3\nprint(robot_id, "level", level)',
    'width = 20\nlength = 35\narea = width * length\nprint("Area:", area, "square cm")',
    'motor_on = True\nprint(motor_on)\nmotor_on = False\nprint(motor_on)',
]

# Part 2: naming rules
NAMES = ['speed', 'motor_speed', '2nd_motor', 'motor2', 'battery level', 'batteryLevel', '_count', 'robot-name',
         'for', 'For', 'print_count', 'distance_cm', 'total$', 'x', 'class', 'MAX_SPEED', 'sensor.value', 'TimeLeft',
         'if_obstacle', 'True', 'speed_of_robot_in_cm_per_second', '3', 'gripper_open?', 'ultrasonic_1']

def name_answer(n):
    if keyword.iskeyword(n): return 'Not valid: a Python keyword'
    if n.isidentifier(): return 'Valid'
    if n[0].isdigit(): return 'Not valid: starts with a number'
    if ' ' in n: return 'Not valid: has a space'
    bad = next(ch for ch in n if not (ch.isalnum() or ch == '_'))
    return f'Not valid: contains {bad}'

# Part 3a: what type is it?
VALUES = ['25', '25.0', '"25"', 'True', '"True"', '-8', '0.5', '"Motor A"', 'False', '100.0', '0', '"0"', '3.14', "'Kumasi'",
          '-12.75', '1000000', '""', '7 + 3', '7 / 7', '10 // 3', '2.0 * 3', '"7" + "3"', '5 > 2', '9 % 2']

# Part 3b: choose the best type for robot data  (description, type, example)
CHOOSE = [
    ('The robot\'s name, e.g. AccraBot', 'str', '"AccraBot"'),
    ('Number of wheels', 'int', '4'),
    ('Battery level as a percentage with decimals', 'float', '78.5'),
    ('Is the gripper closed?', 'bool', 'True'),
    ('Distance to a wall from the ultrasonic sensor, in cm', 'float', '23.6'),
    ('Number of crates delivered today', 'int', '14'),
    ('The current mode: "patrol", "charge" or "idle"', 'str', '"patrol"'),
    ('Has the bump sensor been pressed?', 'bool', 'False'),
    ('Temperature reading in degrees C', 'float', '29.4'),
    ('Number of times the robot has turned left', 'int', '6'),
    ('A serial number such as GH-2026-0045', 'str', '"GH-2026-0045"'),
    ('Is the robot connected to Wi-Fi?', 'bool', 'True'),
    ('Mission time in seconds, counted in whole seconds', 'int', '360'),
    ('A phone number to text alerts to', 'str', '"0244000000"'),
]

# Part 3c: predict type() output
P3 = [
    'print(type(42))',
    'print(type(4.2))',
    'print(type("42"))',
    'print(type(False))',
    'speed = 12.0\nprint(type(speed))',
    'answer = 10 / 2\nprint(answer)\nprint(type(answer))',
    'answer = 10 // 2\nprint(answer)\nprint(type(answer))',
    'label = "Battery: " + "80"\nprint(label)\nprint(type(label))',
]

# Part 4a: arithmetic, work out the value
ARITH = ['8 + 5', '20 - 7', '6 * 7', '12 / 4', '13 / 2', '13 // 2', '13 % 2', '2 ** 5', '20 // 6', '20 % 6',
         '9 / 3', '7 // 7', '3 % 5', '10 ** 2', '100 // 8', '100 % 8', '1 / 4', '5 * 0.5', '2.5 + 2.5', '15 // 4',
         '15 % 4', '-7 + 10', '4 ** 0.5', '0 % 3', '9 // 2 * 2', '50 - 0.5 * 10', '3 * 3 * 3', '18 / 3 / 2']

# Part 4b: order of operations
ORDER = ['2 + 3 * 4', '(2 + 3) * 4', '10 - 4 - 3', '10 - (4 - 3)', '2 * 3 ** 2', '(2 * 3) ** 2', '20 / 4 * 2',
         '20 / (4 * 2)', '7 + 8 // 3', '(7 + 8) // 3', '1 + 2 * 3 - 4', '100 - 3 ** 2 * 10', '9 % 4 + 9 // 4', '(5 + 5) % 3']

# Part 4c: word problems, each has a one-line answer (question, answer code)
WORDS = [
    ('A robot travels 15 cm every second. How far does it travel in 8 seconds?', 'print(15 * 8, "cm")'),
    ('A line follower must cover 250 cm at 20 cm per second. How many seconds does it take?', 'print(250 / 20, "seconds")'),
    ('200 seeds are shared equally into packets of 12. How many FULL packets are there?', 'print(200 // 12, "full packets")'),
    ('Using the same 200 seeds in packets of 12, how many seeds are left over?', 'print(200 % 12, "seeds left over")'),
    ('A mission lasts 135 minutes. Write it in hours and minutes using // and %.', 'print(135 // 60, "hours", 135 % 60, "minutes")'),
    ('The robot uses 0.5% of its battery each minute. How much battery does a 90-minute mission use?', 'print(90 * 0.5, "%")'),
    ('The battery has 62.5% left and uses 0.5% per minute. How many more minutes can the robot run?', 'print(62.5 / 0.5, "minutes")'),
    ('A wheel has a circumference of 22 cm. How far does the robot move in 15 full turns?', 'print(22 * 15, "cm")'),
    ('A drone flies 4 legs of 1.25 km each. What is the total distance?', 'print(4 * 1.25, "km")'),
    ('3725 seconds: how many whole hours, and how many seconds are left over?', 'print(3725 // 3600, "hour and", 3725 % 3600, "seconds")'),
    ('A robot arm has 3 joints; each can be in 4 positions. How many combinations are there? (4 to the power 3)', 'print(4 ** 3, "combinations")'),
    ('Is 2026 an even number? Use % to decide. (Even numbers have remainder 0 when divided by 2.)', 'print(2026 % 2)'),
]

# Part 5: text (strings)
P5 = [
    'print("Robo" + "tics")',
    'print("Robo" + " " + "tics")',
    'print("Go! " * 3)',
    'print("-" * 20)',
    'first = "Ama"\nlast = "Mensah"\nprint(first + " " + last)',
    'print("5" + "5")',
    'print(5 + 5)',
    'print("5" * 3)',
    'robot = "Zeta"\nprint("Hello, " + robot + "!")',
    'print("Speed:", 40, "cm/s")',
]

# Part 6: mixing types, and errors
P6 = [
    'print(7 + "ab")',
    'print(7, "ab")',
    'battery = 80\nprint("Battery: " + battery)',
    'battery = 80\nprint("Battery:", battery)',
    'print(Speed)',
    'speed = 30\nprint(speed + 2.5)',
    'print(True + True)',
    'print(10 / 0)',
    'print(10 // 4, 10 / 4)',
    'name = "Bot"\nprint(name * 2)',
]

# Part 7: stretch, conversions and shortcuts
STRETCH = ['int(7.9)', 'float(3)', 'str(45)', 'int("12") + 3', 'float("2.5") * 2', 'str(10) + str(5)', 'round(3.756, 1)',
           'round(7.5)', 'int(10 / 3)', 'bool(0)', 'bool(5)', 'abs(-12)']
P7 = [
    'speed = 10\nspeed += 5\nprint(speed)',
    'battery = 100\nbattery -= 30\nbattery -= 25\nprint(battery)',
    'power = 2\npower *= 4\nprint(power)',
    'level = "Battery: " + str(75) + "%"\nprint(level)',
    'distance = "120"\nprint(int(distance) + 30)',
    'reading = 23.456\nprint(round(reading, 2))',
]

# Part 8: find and fix (buggy code, fixed code, what was wrong)
FIX = [
    ('robot name = "Zeta"\nprint(robot name)', 'robot_name = "Zeta"\nprint(robot_name)', 'A variable name cannot have a space. Use _ instead.'),
    ('2speed = 40\nprint(2speed)', 'speed2 = 40\nprint(speed2)', 'A variable name cannot start with a number.'),
    ('battery = 80\nprint("Battery: " + battery)', 'battery = 80\nprint("Battery:", battery)', 'You cannot join text and a number with +. Use a comma (or str(battery)).'),
    ('motor = "Motor A\nprint(motor)', 'motor = "Motor A"\nprint(motor)', 'The closing quotation mark is missing.'),
    ('Speed = 30\nprint(speed)', 'speed = 30\nprint(speed)', 'Python is case sensitive: Speed and speed are different names.'),
    ('distance = 120\ntime = 6\nprint("Speed:", distance // time, "cm/s")\nprint("Average:", 7 // 2)', 'distance = 120\ntime = 6\nprint("Speed:", distance / time, "cm/s")\nprint("Average:", 7 / 2)', '// throws away the decimal part. Use / when you need the exact answer (3.5, not 3).'),
    ('print("Total: , 25)', 'print("Total:", 25)', 'The closing quotation mark is in the wrong place.'),
    ('class = "3 Sci A"\nprint(class)', 'class_name = "3 Sci A"\nprint(class_name)', 'class is a Python keyword and cannot be a variable name.'),
    ('is_on = true\nprint(is_on)', 'is_on = True\nprint(is_on)', 'True and False start with a capital letter.'),
    ('width = 20\nheight = 15\narea = width x height\nprint(area)', 'width = 20\nheight = 15\narea = width * height\nprint(area)', 'Python uses * for multiply, not x.'),
    ('print("Average:", 80 + 60 / 2)', 'print("Average:", (80 + 60) / 2)', 'Division happens before addition. Use brackets to add first.'),
    ('mission = 90\nprint(mission time)', 'mission = 90\nprint(mission)', 'Use the exact variable name that you created.'),
]

# Part 9: write the program (task, model answer)
WRITE = [
    ('Create a variable robot_name with your robot\'s name and print: My robot is called [name]', 'robot_name = "Kwame-1"\nprint("My robot is called", robot_name)'),
    ('Create variables for a robot\'s speed (25 cm per second) and travel time (12 seconds). Work out and print the distance travelled.', 'speed = 25\ntime = 12\ndistance = speed * time\nprint("Distance:", distance, "cm")'),
    ('Store the length (40 cm) and width (25 cm) of a robot base. Print the area and the perimeter.', 'length = 40\nwidth = 25\nprint("Area:", length * width, "square cm")\nprint("Perimeter:", 2 * (length + width), "cm")'),
    ('Store four temperature readings: 28.5, 30.0, 27.5 and 31.0. Print their total and their average.', 't1 = 28.5\nt2 = 30.0\nt3 = 27.5\nt4 = 31.0\ntotal = t1 + t2 + t3 + t4\nprint("Total:", total)\nprint("Average:", total / 4)'),
    ('Make one variable of each type (int, float, str, bool) about a drone, then print each value with its type().', 'propellers = 4\nheight_m = 12.5\nmodel = "SkyHawk"\nis_flying = True\nprint(propellers, type(propellers))\nprint(height_m, type(height_m))\nprint(model, type(model))\nprint(is_flying, type(is_flying))'),
    ('A robot runs for 250 minutes. Print this as hours and minutes using // and %.', 'minutes = 250\nprint(minutes // 60, "hours and", minutes % 60, "minutes")'),
    ('A farm robot plants a seed every 15 cm along a 500 cm row. How many seeds fit (whole number), and how many cm are left at the end?', 'row = 500\ngap = 15\nprint("Seeds:", row // gap)\nprint("Left over:", row % gap, "cm")'),
    ('The battery starts at 100%. Each delivery uses 12.5%. Store the number of deliveries as 6 and print the battery left.', 'battery = 100\ndeliveries = 6\nbattery = battery - deliveries * 12.5\nprint("Battery left:", battery, "%")'),
    ('Convert a temperature of 30 degrees C to Fahrenheit using  F = C * 9 / 5 + 32  and print it.', 'celsius = 30\nfahrenheit = celsius * 9 / 5 + 32\nprint(celsius, "C is", fahrenheit, "F")'),
    ('A wheel has a diameter of 7 cm. Using pi = 3.14, print the circumference (pi x diameter) and the distance moved in 20 turns.', 'pi = 3.14\ndiameter = 7\ncircumference = pi * diameter\nprint("Circumference:", circumference, "cm")\nprint("20 turns:", circumference * 20, "cm")'),
    ('Use * with text to print a line of 30 = signs, then the title ROBOT REPORT, then another line of 30 = signs.', 'print("=" * 30)\nprint("ROBOT REPORT")\nprint("=" * 30)'),
    ('Store your robot\'s first name and model number (e.g. "Ama" and "X2") and join them with a dash using + to make an ID like Ama-X2. Print it.', 'first = "Ama"\nmodel = "X2"\nrobot_id = first + "-" + model\nprint(robot_id)'),
]

# Part 10: challenge projects (task, model answer)
CHALLENGE = [
    ('Robot ID card. Store a robot\'s name, purpose, weight in kg, number of sensors and whether it is waterproof. Print a neat ID card with a line of dashes above and below, every value labelled.',
     'name = "AgriBot"\npurpose = "Weeding cocoa farms"\nweight_kg = 18.5\nsensors = 6\nwaterproof = True\nprint("-" * 32)\nprint("Name:", name)\nprint("Purpose:", purpose)\nprint("Weight:", weight_kg, "kg")\nprint("Sensors:", sensors)\nprint("Waterproof:", waterproof)\nprint("-" * 32)'),
    ('Mission planner. A delivery drone flies at 36 km per hour. The clinic is 27 km away. Work out the flight time in minutes for the trip there and back, and show it in hours and minutes.',
     'speed = 36\ndistance = 27\ntotal_km = distance * 2\nminutes = total_km / speed * 60\nprint("Total distance:", total_km, "km")\nprint("Flight time:", minutes, "minutes")\nhours = int(minutes) // 60\nmins = int(minutes) % 60\nprint(hours, "hour(s) and", mins, "minutes")'),
    ('Battery budget. A robot\'s battery holds 5000 mAh. Driving uses 450 mAh per hour and the sensors use 150 mAh per hour. How many whole hours can it work, and how many mAh are left after those hours?',
     'battery = 5000\nuse_per_hour = 450 + 150\nhours = battery // use_per_hour\nleft = battery % use_per_hour\nprint("Use per hour:", use_per_hour, "mAh")\nprint("Whole hours:", hours)\nprint("Left over:", left, "mAh")'),
]


# ------------------------------------------------------------------ building

def predict_items(codes, start, key):
    """Code on the left, the learner's output space (or the answer) on the right, one row per question."""
    items = []
    cw = W * 0.6
    for i, c in enumerate(codes):
        out = run(c)
        n = start + i
        longest = max(len(l) for l in c.split('\n'))
        size = max(11.5, min(13.5, (cw - 22) / (0.602 * longest)))
        left = [Paragraph(f'{n}.', qnum), Code(c, size=size)]
        right = [Spacer(1, 18), answer_box(out)] if key else [Spacer(1, 14), Lines(max(2, out.count('\n') + 2), 'Output:')]
        t = Table([[left, right]], colWidths=[cw, W - cw])
        t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0), ('RIGHTPADDING', (0, 0), (0, 0), 12), ('RIGHTPADDING', (1, 0), (1, 0), 0), ('BOTTOMPADDING', (0, 0), (-1, -1), 12)]))
        items.append(t)
    return items, start + len(codes)


def grid(rows, head, widths, key, answers, start, mono_cols=(1,), rowh=0.98 * cm):
    """A table of numbered items: the learner fills the last column."""
    data = [[Paragraph(f'<b>{h}</b>', cell) for h in head]]
    for i, r in enumerate(rows):
        line = [Paragraph(str(start + i), cell)] + [Paragraph(esc(x), cellmono if j + 1 in mono_cols else cell) for j, x in enumerate(r)]
        line.append(Paragraph(esc(answers[i]), ansmono if mono_cols and len(head) - 1 in mono_cols else anstext) if key else '')
        data.append(line)
    t = Table(data, colWidths=widths, rowHeights=[None] + [rowh] * len(rows), repeatRows=1)
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.7, RULE), ('BACKGROUND', (0, 0), (-1, 0), PALE),
                           ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LEFTPADDING', (0, 0), (-1, -1), 7)]))
    return t, start + len(rows)


def value_of(expr):
    try:
        return repr(eval(expr, {}))
    except Exception as e:  # noqa: BLE001
        return type(e).__name__


def build(key):
    s = []
    s += [Paragraph('Python practice workbook', title),
          Paragraph('Variables, data types and operators', ParagraphStyle('st', parent=h1, fontSize=18)),
          Paragraph('STEM 3 Robotics  |  Section 5: Robot Programming  |  Python 1', small), Spacer(1, 10)]
    if key:
        s += [Paragraph('<b>ANSWER KEY (teacher copy).</b> Every output, value and type below was produced by running the code in Python. Written answers show one correct way; accept others that work.', ParagraphStyle('k', parent=body, textColor=ANS))]
    else:
        s += [Lines(1, 'Name:'), Spacer(1, 6), Lines(1, 'Class:'), Spacer(1, 10)]
    s += [Paragraph('How to use this workbook', h2),
          Paragraph('1. Work out each answer on paper <b>first</b>, without a computer.', body),
          Paragraph('2. Then type the code in VS Code or in Python practice on the class site and check your answer.', body),
          Paragraph('3. If you were wrong, write down <b>why</b>. That is where the learning happens.', body),
          Paragraph('4. If the code gives an error, write <b>Error</b> and the name of the error if you know it (for example TypeError).', body),
          PageBreak(), Paragraph('Quick reference', h1), Paragraph('Keep this page open while you work.', body)]
    t = Table([[Paragraph(f'<b>{esc(a)}</b>', cellmono), Paragraph(esc(b), cell), Paragraph(esc(c), cellmono)] for a, b, c in QUICK_REF],
              colWidths=[3.4 * cm, 6.4 * cm, W - 9.8 * cm])
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.6, RULE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                           ('ROWBACKGROUNDS', (0, 0), (-1, -1), [white, PALE]), ('TOPPADDING', (0, 0), (-1, -1), 9), ('BOTTOMPADDING', (0, 0), (-1, -1), 9)]))
    s += [t, PageBreak()]

    n = 1
    s += [Paragraph('Part 1: Variables', h1), Paragraph('What does each program print? Remember: Python works out the right side of = first, then stores the answer in the variable on the left.', body)]
    items, n = predict_items(P1, n, key); s += items

    s += [PageBreak(), Paragraph('Part 2: Naming rules', h1),
          Paragraph('Rules: use only letters, numbers and _ ; never start with a number; no spaces; not a Python keyword (such as for, if, class, True). Write <b>Valid</b> or <b>Not valid</b>, and give the reason if it is not valid.', body)]
    t, n = grid([[x] for x in NAMES], ['#', 'Name', 'Valid? Why?'], [1.5 * cm, 6.4 * cm, W - 7.9 * cm], key, [name_answer(x) for x in NAMES], n, mono_cols=(1,))
    s += [t]

    s += [Paragraph('Part 3: Data types', h1), Paragraph('<b>A. What type is it?</b> Write int, float, str or bool. Quotation marks make text; a decimal point makes a float.', body)]
    t, n = grid([[x] for x in VALUES], ['#', 'Value', 'Type'], [1.5 * cm, 7.2 * cm, W - 8.7 * cm], key, [type(eval(x, {})).__name__ for x in VALUES], n, mono_cols=(1, 2))
    s += [t, Spacer(1, 12), Paragraph('<b>B. Choose the best type for each piece of robot data</b>, and write an example value.', body)]
    data = [[Paragraph('<b>#</b>', cell), Paragraph('<b>Robot data</b>', cell), Paragraph('<b>Type</b>', cell), Paragraph('<b>Example value</b>', cell)]]
    for i, (d, ty, ex) in enumerate(CHOOSE):
        data.append([Paragraph(str(n + i), cell), Paragraph(esc(d), cell), Paragraph(ty, ansmono) if key else '', Paragraph(esc(ex), ansmono) if key else ''])
    t = Table(data, colWidths=[1.5 * cm, 8.2 * cm, 2.6 * cm, W - 12.3 * cm], rowHeights=[None] + [1.25 * cm] * len(CHOOSE))
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.7, RULE), ('BACKGROUND', (0, 0), (-1, 0), PALE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE')]))
    n += len(CHOOSE)
    s += [t, Spacer(1, 12), Paragraph('<b>C. What does each program print?</b> type() shows the type like this: &lt;class \'int\'&gt;', body)]
    items, n = predict_items(P3, n, key); s += items

    s += [PageBreak(), Paragraph('Part 4: Arithmetic operators', h1),
          Paragraph('<b>A. Work out the value.</b> Remember: / always gives a float (12 / 4 is 3.0); // keeps the whole number part; % gives the remainder; ** is power.', body)]
    t, n = grid([[x] for x in ARITH], ['#', 'Expression', 'Value'], [1.5 * cm, 7.2 * cm, W - 8.7 * cm], key, [value_of(x) for x in ARITH], n, mono_cols=(1, 2))
    s += [t, Spacer(1, 12), Paragraph('<b>B. Order of operations.</b> Python works in this order: brackets ( ), then **, then * / // %, then + and -. Operators of the same level go from left to right.', body)]
    t, n = grid([[x] for x in ORDER], ['#', 'Expression', 'Value'], [1.5 * cm, 7.2 * cm, W - 8.7 * cm], key, [value_of(x) for x in ORDER], n, mono_cols=(1, 2))
    s += [t, Spacer(1, 12), Paragraph('<b>C. Robot word problems.</b> Write the Python expression you would use, then the answer.', body)]
    for i, (q, code) in enumerate(WORDS):
        parts = [Paragraph(f'<b>{n + i}.</b> {esc(q)}', body)]
        parts += [answer_box(code.replace('print(', '').rstrip(')') + '\n= ' + run(code), width=60)] if key else [Lines(2)]
        s.append(KeepTogether(parts + [Spacer(1, 8)]))
    n += len(WORDS)

    s += [PageBreak(), Paragraph('Part 5: Working with text (strings)', h1),
          Paragraph('+ joins strings together. * repeats a string. A comma in print() puts a space between the items.', body)]
    items, n = predict_items(P5, n, key); s += items

    s += [Spacer(1, 12), Paragraph('Part 6: Mixing types, and errors', h1),
          Paragraph('Some of these programs give an error. Write what is printed, or <b>Error</b> and the type of error: TypeError (wrong types together), NameError (a name Python does not know), ZeroDivisionError (dividing by zero).', body)]
    items, n = predict_items(P6, n, key); s += items

    s += [PageBreak(), Paragraph('Part 7: Stretch: converting types and shortcuts', h1),
          Paragraph('<b>A. Work out the value.</b> int() turns a value into a whole number (it cuts off the decimal part), float() into a decimal, str() into text. round(x, 1) rounds to 1 decimal place.', body)]
    t, n = grid([[x] for x in STRETCH], ['#', 'Expression', 'Value'], [1.5 * cm, 7.2 * cm, W - 8.7 * cm], key, [value_of(x) for x in STRETCH], n, mono_cols=(1, 2))
    s += [t, Spacer(1, 10), Paragraph('<b>B. What does each program print?</b>  speed += 5 is a short way of writing speed = speed + 5. The same works for -=, *= and /=.', body)]
    items, n = predict_items(P7, n, key); s += items

    s += [PageBreak(), Paragraph('Part 8: Find and fix the bug', h1),
          Paragraph('Each program has ONE mistake. Explain what is wrong, then write the corrected code.', body)]
    for i, (bad, good, why) in enumerate(FIX):
        parts = [Paragraph(f'{n + i}.', qnum), Code(bad)]
        if key:
            assert 'Error' not in run(good), good
            parts += [Spacer(1, 4), Paragraph(esc(why), ParagraphStyle('w', parent=body, textColor=ANS)), answer_box(good, width=60)]
        else:
            parts += [Spacer(1, 2), Lines(1, 'What is wrong:'), Lines(good.count('\n') + 2, 'Corrected code:')]
        s.append(KeepTogether(parts + [Spacer(1, 10)]))
    n += len(FIX)

    for part, heading, intro, tasks, lines in [
        ('Part 9', 'Write the program', 'Write each program in your exercise book or below, then type it and run it. Use clear variable names and label every value you print.', WRITE, 7),
        ('Part 10', 'Challenge projects', 'Bigger programs that use everything in this workbook. Plan your variables first.', CHALLENGE, 12),
    ]:
        s += [PageBreak(), Paragraph(f'{part}: {heading}', h1), Paragraph(intro, body)]
        for i, (task, model) in enumerate(tasks):
            out = run(model)
            assert 'Error' not in out, model
            parts = [Paragraph(f'<b>{n + i}.</b> {esc(task)}', body)]
            parts += [Code(model, size=12.5, colour=ANS, bg=HexColor('#FBEDEC'), label='One correct answer'), Spacer(1, 3), Code(out, size=12, colour=INK, label='Output')] if key else [Lines(lines)]
            s.append(KeepTogether(parts + [Spacer(1, 12)]))
        n += len(tasks)

    s += [Spacer(1, 16), Paragraph('Well done! Check every answer by running the code, and ask your teacher about anything that surprised you.', body)]
    return s, n - 1


def page(c, doc):
    c.saveState(); c.setFont('Sans', 10); c.setFillColor(GREY)
    c.drawString(2 * cm, 1.2 * cm, 'Python practice workbook: variables, data types and operators' + ('  |  ANSWER KEY' if doc.key else ''))
    c.drawRightString(A4[0] - 2 * cm, 1.2 * cm, f'Page {doc.page}')
    c.restoreState()


for key, out in [(False, ROOT / 'public/teaching/python-1/python-1-practice-workbook.pdf'), (True, ROOT / 'teaching/python-1/answers/python-1-practice-answers.pdf')]:
    doc = BaseDocTemplate(str(out), pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=1.8 * cm, bottomMargin=2 * cm,
                          title='Python practice workbook: variables, data types and operators' + (' (answer key)' if key else ''), author='Koase STEM SHS Robotics')
    doc.key = key
    doc.addPageTemplates([PageTemplate(frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='f')], onPage=page)])
    story, total = build(key)
    doc.build(story)
    print('wrote', out.relative_to(ROOT), total, 'questions')
