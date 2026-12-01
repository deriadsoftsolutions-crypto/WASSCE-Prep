"""Printable careers handout for Robots and society 2 (STEM 2, Section 1, Week 2).
Usage: python3 scripts/worksheets/society-2-careers.py
  -> public/teaching/society-2/careers-handout.pdf
     Page 1: three FICTIONAL sample job postings (Activity 1.4 for classes without internet)
     Page 2: career research sheet (Activity 1.3)
     Page 3: cover letter template (Activity 1.5)
     Page 4: CV template (Activity 1.6)
     Page 5: peer review checklist (Activity 1.7)
All companies, names and addresses are made up for class practice."""
import pathlib
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether

DIR = pathlib.Path(__file__).resolve().parents[2] / 'public/teaching/society-2'
DIR.mkdir(parents=True, exist_ok=True)
GREEN, NAVY, GREY, PALE, LINE = HexColor('#006B3F'), HexColor('#14213D'), HexColor('#5A6270'), HexColor('#F2F4EF'), HexColor('#B8C0B0')

h1 = ParagraphStyle('h1', fontName='Helvetica-Bold', fontSize=17, leading=21, textColor=NAVY, spaceAfter=2)
sub = ParagraphStyle('sub', fontName='Helvetica', fontSize=9.5, leading=12, textColor=GREY, spaceAfter=8)
h2 = ParagraphStyle('h2', fontName='Helvetica-Bold', fontSize=12, leading=15, textColor=GREEN, spaceBefore=6, spaceAfter=3)
body = ParagraphStyle('body', fontName='Helvetica', fontSize=10, leading=13.5, textColor=NAVY, spaceAfter=3)
small = ParagraphStyle('small', parent=body, fontSize=9, leading=12, textColor=GREY)
cell = ParagraphStyle('cell', parent=body, spaceAfter=0)
SRC = 'STEM 2 Robotics  |  Robots and society 2: careers in robotics'


def blank(label, hint='', lines=2):
    """A labelled box with writing lines."""
    rows = [[Paragraph(f'<b>{label}</b>' + (f'  <font color="#5A6270" size="8.5">{hint}</font>' if hint else ''), cell)]] + [['']] * lines
    t = Table(rows, colWidths=[17.4 * 28.35], rowHeights=[None] + [20] * lines)
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.8, LINE), ('LINEBELOW', (0, 1), (-1, -2), 0.4, LINE),
                           ('BACKGROUND', (0, 0), (-1, 0), PALE), ('VALIGN', (0, 0), (-1, -1), 'TOP')]))
    return KeepTogether([t, Spacer(1, 5)])


def advert(title, company, intro, resp, req, apply, closing):
    parts = [Paragraph(f'<b>VACANCY: {title}</b>', ParagraphStyle('a', parent=body, fontSize=11.5, leading=14)),
             Paragraph(f'<b>{company}</b>. {intro}', body),
             Paragraph('<b>Responsibilities:</b> ' + '; '.join(resp) + '.', body),
             Paragraph('<b>Requirements:</b> ' + '; '.join(req) + '.', body),
             Paragraph(f'<b>How to apply:</b> {apply} <i>Closing date: {closing}.</i>', body)]
    t = Table([[parts]], colWidths=[17.4 * 28.35])
    t.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 1, LINE), ('LEFTPADDING', (0, 0), (-1, -1), 10), ('RIGHTPADDING', (0, 0), (-1, -1), 10),
                           ('TOPPADDING', (0, 0), (-1, -1), 8), ('BOTTOMPADDING', (0, 0), (-1, -1), 6)]))
    return KeepTogether([t, Spacer(1, 8)])


story = [
    Paragraph('Sample robotics job postings', h1),
    Paragraph(SRC + '  |  Activity 1.4. These adverts are FICTIONAL, made up for class practice. The companies do not exist.', sub),
    advert('ROBOTICS TECHNICIAN (Agricultural drones and field robots)', 'Asante Agro-Robotics Ltd, Kumasi',
           'We build and service drones and field robots for cocoa and vegetable farmers across Ghana.',
           ['carry out routine maintenance on spraying drones and weeding robots', 'diagnose and repair mechanical and electrical faults on farms',
            'update robot software and record every repair in the service log', 'train farmers to operate the robots safely'],
           ['Diploma or HND in Electrical, Mechanical or Mechatronics Engineering, or robotics training', 'good attention to detail; able to read wiring diagrams',
            'basic programming (Python is an advantage)', 'willing to travel to farms; good communication in English and Twi'],
           'Send a cover letter and CV to The Human Resource Manager, Asante Agro-Robotics Ltd, P. O. Box 1234, Kumasi.', '31 March 2027'),
    advert('ROBOT PROGRAMMER (Warehouse automation)', 'Volta Logistics Systems, Tema',
           'Our robots move goods in warehouses at the port and in large supermarkets.',
           ['write, test and maintain control software for a fleet of warehouse robots', 'turn engineers\' designs into robot actions such as picking and route planning',
            'debug code and improve robot speed and safety', 'work with engineers and warehouse staff to solve problems'],
           ['BSc in Computer Science, Robotics or a related field', 'strong programming skills in Python and C++; ROS is an advantage',
            'experience with simulation software (for example Gazebo) is a plus', 'teamwork and clear written communication'],
           'Apply with a cover letter and CV to The Recruitment Officer, Volta Logistics Systems, Community 1, Tema.', '15 April 2027'),
    advert('JUNIOR BIOMEDICAL ENGINEER (Rehabilitation robots)', 'Korle Health Robotics, Accra',
           'We design low-cost robotic devices that help patients walk and use their hands again after a stroke or injury.',
           ['help design and test robotic prosthetics and rehabilitation devices', 'work with physiotherapists and patients to understand their needs',
            'keep accurate test records and write short reports', 'make sure every device is safe and comfortable to use'],
           ['BSc in Biomedical, Mechanical or Biomechanical Engineering', 'good understanding of human anatomy and physiology',
            'CAD skills (for example Solidworks or Tinkercad)', 'patience, empathy and attention to detail'],
           'Send a cover letter and CV to The Head of Human Resource, Korle Health Robotics, P. O. Box 4321, Accra.', '30 April 2027'),
    Paragraph('<b>Read each advert like an applicant:</b> circle the required skills, underline the responsibilities, and note the education needed and the closing date.', small),
    PageBreak(),

    Paragraph('Career research sheet', h1),
    Paragraph(SRC + '  |  Activity 1.3. Use one sheet per career, then write a 300 to 500 word report.', sub),
    blank('Career chosen', 'for example Robotics Sales Engineer, Safety Engineer, Quality Control Inspector, Research Scientist', 1),
    blank('a. Sectors', 'Which industries hire this career? Manufacturing, healthcare, education, technology...', 3),
    blank('b. Job description', 'The tasks the employee would perform day to day', 5),
    blank('c. Educational requirements', 'Degrees, diplomas, certifications; formal and additional', 4),
    blank('d. Skills and knowledge', 'Technical skills, programming languages (e.g. Python), platforms, soft skills', 4),
    blank('Where I found this information', 'Books, websites, adverts, people (write the source)', 2),
    blank('A Ghanaian example', 'An employer or place in Ghana where someone could do this job (stretch)', 2),
    PageBreak(),

    Paragraph('Cover letter template', h1),
    Paragraph(SRC + '  |  Activity 1.5. Use a FICTIONAL name, address and phone number. Keep the letter to one page.', sub),
    blank('Your details (top)', 'Fictional name, address, phone, email, and the date', 3),
    blank('Employer\'s address', 'Job title of the person, company name, address (from the advert)', 3),
    blank('Salutation and heading', 'Dear Sir/Madam,   APPLICATION FOR THE POST OF ...', 1),
    blank('1. Introduction', 'The job, where you saw the advert and when, and why you are interested', 3),
    blank('2. Body (1 to 2 paragraphs)', 'Skills, projects and qualifications that MATCH the advert. Give an example with a result.', 6),
    blank('3. Closing', 'Your CV is attached; you would welcome an interview; thank the employer', 2),
    blank('Sign off', 'Yours faithfully (or Sincerely), your fictional name', 1),
    PageBreak(),

    Paragraph('CV (resume) template', h1),
    Paragraph(SRC + '  |  Activity 1.6. Tailor it to your job advert. Experience and certificates may be fictional, but realistic.', sub),
    blank('a. Contact information', 'Full (fictional) name, phone number, email address', 2),
    blank('b. Objective statement', 'Your career goal and your interest in this job, in 2 to 3 lines', 3),
    blank('c. Education', 'School or university, programme, years; coursework that matches the posting', 3),
    blank('d. Skills', 'Technical skills (e.g. Python, ROS, C++, CAD) and soft skills (teamwork, communication)', 3),
    blank('e. Experience and projects', 'Projects, internships or jobs. Start with an action verb: built, designed, programmed...', 4),
    blank('f. Certifications and awards', 'Competitions, clubs, short courses', 2),
    PageBreak(),

    Paragraph('Peer review checklist', h1),
    Paragraph(SRC + '  |  Activity 1.7. Remove personal details before you swap. Be kind, specific and helpful.', sub),
]

checks = [
    ('a. Clarity of the content', ['Short, clear sentences that are easy to read', 'No spelling or grammar mistakes', 'Every part has a heading or a clear purpose']),
    ('b. Relevance of skills and experience', ['Names the job and where the advert was found', 'Skills match the requirements in the advert', 'At least one project or example with a result']),
    ('c. Structure and flow', ['Cover letter: introduction, body, closing, sign off', 'CV: contact, objective, education, skills, experience, awards', 'Neat layout; one page for the letter']),
]
rows = [[Paragraph('<b>Check</b>', cell), Paragraph('<b>Yes</b>', cell), Paragraph('<b>Not yet</b>', cell)]]
style = [('BOX', (0, 0), (-1, -1), 0.8, LINE), ('INNERGRID', (0, 0), (-1, -1), 0.4, LINE), ('BACKGROUND', (0, 0), (-1, 0), PALE)]
for head, items in checks:
    style.append(('BACKGROUND', (0, len(rows)), (-1, len(rows)), HexColor('#E3EEE7')))
    style.append(('SPAN', (0, len(rows)), (-1, len(rows))))
    rows.append([Paragraph(f'<b>{head}</b>', cell), '', ''])
    rows += [[Paragraph(i, cell), '', ''] for i in items]
t = Table(rows, colWidths=[13.2 * 28.35, 2.1 * 28.35, 2.1 * 28.35])
t.setStyle(TableStyle(style))
story += [t, Spacer(1, 10),
          blank('One strength', 'What works well? Be specific.', 2),
          blank('One improvement', 'What would make it stronger? Suggest how.', 3),
          blank('Reviewed by', 'Your name and the date', 1)]

doc = SimpleDocTemplate(str(DIR / 'careers-handout.pdf'), pagesize=A4, leftMargin=36, rightMargin=36, topMargin=32, bottomMargin=30,
                        title='Robots and society 2: careers handout', author='Koase STEM SHS Robotics')
doc.build(story)
print('wrote', DIR / 'careers-handout.pdf')
