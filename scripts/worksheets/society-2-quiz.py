"""Class quiz bank for Robots and society 2: careers in robotics (STEM 2, Section 1, Week 2).
Usage: python3 scripts/worksheets/society-2-quiz.py
  -> teaching/society-2/society-2-class-quiz.pdf   (teacher copy with answers; not published on the site)
Questions to read aloud in class, in rounds, with the answer beside each. Facts follow the learner book
(Robotics Year 2, pages 14 to 23, Table 1.1) and the lesson on the class site."""
import pathlib
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.platypus import CondPageBreak, BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'teaching/society-2/society-2-class-quiz.pdf'
OUT.parent.mkdir(parents=True, exist_ok=True)
F = '/usr/share/fonts/truetype/dejavu/'
pdfmetrics.registerFont(TTFont('Sans', F + 'DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('Sans-Bold', F + 'DejaVuSans-Bold.ttf'))
registerFontFamily('Sans', normal='Sans', bold='Sans-Bold', italic='Sans', boldItalic='Sans-Bold')
INK, GREEN, GREY, PALE, RULE, ANS = HexColor('#111111'), HexColor('#006B3F'), HexColor('#444444'), HexColor('#EEF3EC'), HexColor('#9AA39A'), HexColor('#9E1B14')
W = A4[0] - 3.6 * cm

title = ParagraphStyle('t', fontName='Sans-Bold', fontSize=24, leading=30, textColor=INK, spaceAfter=6)
h1 = ParagraphStyle('h1', fontName='Sans-Bold', fontSize=19, leading=24, textColor=GREEN, spaceBefore=6, spaceAfter=4)
body = ParagraphStyle('b', fontName='Sans', fontSize=13, leading=18.5, textColor=INK, spaceAfter=5)
small = ParagraphStyle('s', parent=body, fontSize=11.5, leading=16, textColor=GREY)
q = ParagraphStyle('q', parent=body, spaceAfter=0)
a = ParagraphStyle('a', parent=q, textColor=ANS, fontName='Sans-Bold')

# Each round: (title, how to run it, [(question, answer), ...]). Use <br/> for options on new lines.
ROUNDS = [
    ('Round 1: True or false?', 'Learners stand up for TRUE and stay seated for FALSE, or show thumbs up / down. Ask a learner to correct each false statement.', [
        ('A Robotics Technician needs a bachelor\'s degree to start work.', 'FALSE. A diploma, associate\'s degree or technical training is enough.'),
        ('Robots only take jobs away; they do not create any.', 'FALSE. They create many jobs: to design, build, program, maintain, sell and protect robots.'),
        ('A Robot Programmer writes, tests and maintains robot control software.', 'TRUE.'),
        ('A Robotics Patent Attorney works mainly in factories.', 'FALSE. The sector is law firms.'),
        ('A Biomechanics Engineer needs a strong understanding of human anatomy and physiology.', 'TRUE.'),
        ('An AI Specialist works in only one sector.', 'FALSE. The book says "various sectors".'),
        ('A Field Service Robotics Engineer gives on-site support for robots that are already in use.', 'TRUE.'),
        ('When job hunting you should only look at the job title.', 'FALSE. Many automation and manufacturing jobs use robotics skills without "robotics" in the title.'),
        ('A cover letter should be the same for every job you apply for.', 'FALSE. Customise it for each job and company.'),
        ('CV is short for curriculum vitae.', 'TRUE.'),
        ('LinkedIn is an example of a professional social media platform.', 'TRUE.'),
        ('A job posting that has passed its deadline is useless for Activity 1.4.', 'FALSE. Past postings are fine for research if they are relevant.'),
        ('Robotics careers are only for engineers.', 'FALSE. Designers, lawyers, sales people, technicians and researchers work in robotics too.'),
        ('The Robotics Systems Engineer makes many robot parts work together as one system.', 'TRUE.'),
        ('You should put your real home address and phone number in a CV you share in class.', 'FALSE. Use fictional details when sharing.'),
        ('ROS stands for Robot Operating System.', 'TRUE.'),
        ('A Human-Computer Interaction Designer needs strong user experience (UX) design skills.', 'TRUE.'),
        ('Researching a company\'s culture and values can help you decide if you would be happy working there.', 'TRUE.'),
    ]),
    ('Round 2: Who am I?', 'Read the description; learners name the career. Give a point for the exact title, half a point for a close answer.', [
        ('I design, develop, test and implement robotic systems, and I select the components.', 'Robotics Engineer'),
        ('I translate engineering designs into robot actions and debug the code.', 'Robot Programmer'),
        ('I do routine maintenance and repair faults on robots in a mine.', 'Robotics Technician'),
        ('I use machine learning and data analysis to make robots smarter.', 'AI Specialist'),
        ('I make sure a robot\'s screen and voice are easy for an elderly person to use.', 'Human-Computer Interaction Designer'),
        ('I design the systems architecture and manage the communication protocols between robot parts.', 'Robotics Systems Engineer'),
        ('I travel to farms and building sites to repair robots that are already working there.', 'Field Service Robotics Engineer'),
        ('I design robotic prosthetics and robots that help patients learn to walk again.', 'Biomechanics Engineer'),
        ('I design the software architecture so the system still works with 100 robots, in real time.', 'Robotics Software Architect'),
        ('I draft and secure patents for robot inventions and advise on intellectual property rights.', 'Robotics Patent Attorney'),
        ('I demonstrate robots to customers and help them choose the right system.', 'Robotics Sales Engineer'),
        ('I assess risks and design guards and emergency stops so people are safe around robots.', 'Robotics Safety Engineer'),
        ('I test robots and the products they make against standards and record any faults.', 'Robotics Quality Control Inspector'),
        ('I design experiments and develop new methods, for example in robot vision.', 'Robotics Research Scientist'),
        ('I integrate robots into existing workflows at a factory.', 'Robotics Engineer'),
        ('I optimise robot performance in real-world environments at the customer\'s site.', 'Field Service Robotics Engineer'),
    ]),
    ('Round 3: Sectors, education and skills (Table 1.1)', 'Quick-fire. Accept any answer that matches the book.', [
        ('Name the three sectors for a Robotics Engineer.', 'Manufacturing, healthcare, logistics.'),
        ('Name the four sectors for a Robot Programmer.', 'Manufacturing, healthcare, agriculture, logistics.'),
        ('Name the four sectors for a Robotics Technician.', 'Manufacturing, mining, research, education.'),
        ('Which sector does a Robotics Patent Attorney work in?', 'Law firms.'),
        ('Name the two sectors for a Biomechanics Engineer.', 'Healthcare and research.'),
        ('Name the four sectors for a Robotics Systems Engineer.', 'Manufacturing, aerospace, defence, research.'),
        ('Name the three sectors for a Field Service Robotics Engineer.', 'Manufacturing, construction, agriculture.'),
        ('Name the two sectors for a Robotics Software Architect.', 'Manufacturing and logistics.'),
        ('What education does a Robotics Engineer need?', 'A bachelor\'s degree in engineering (mechanical, electrical, computer or robotics).'),
        ('What education does a Robot Programmer need?', 'A bachelor\'s degree in computer science, robotics or a related field.'),
        ('What education does a Robotics Technician need?', 'A diploma, associate\'s degree or technical training in robotics.'),
        ('What degree does the book give for a Robotics Patent Attorney?', 'A Juris Doctor (JD) with a specialisation in intellectual property law. (In Ghana: an LLB, then the professional law course.)'),
        ('What education does a Biomechanics Engineer need?', 'A bachelor\'s degree in mechanical, biomechanical or biomedical engineering.'),
        ('Which programming languages are listed for a Robot Programmer?', 'C++, Python and ROS.'),
        ('Which skills are listed for a Robotics Technician?', 'Mechanical aptitude and strong attention to detail.'),
        ('Which skills are listed for a Robotics Systems Engineer?', 'Strong systems engineering and project management skills.'),
        ('Which skills are listed for a Robotics Engineer?', 'Strong analytical, problem-solving and design skills.'),
        ('Which skills are listed for a Field Service Robotics Engineer?', 'Strong problem-solving and field service experience.'),
        ('Which skill must a Robotics Patent Attorney have besides law?', 'A strong understanding of robotics technology.'),
        ('Which of the ten careers is the closest to SHS level, needing the least time in further education?', 'Robotics Technician.'),
    ]),
    ('Round 4: Multiple choice', 'Read the question and the options. Learners write A, B, C or D on a slate or show it with fingers (1 to 4).', [
        ('What is the primary responsibility of a Robotics Engineer?<br/>A. Develop and implement AI algorithms<br/>B. Write, test and maintain robot control software<br/>C. Design, develop, test and implement robotic systems<br/>D. Operate, maintain and troubleshoot robots', 'C'),
        ('Which career mainly develops AI algorithms for robots?<br/>A. AI Specialist<br/>B. Robotics Technician<br/>C. Patent Attorney<br/>D. Field Service Engineer', 'A'),
        ('A robot system is "scalable". This means:<br/>A. It is cheap<br/>B. It still works well as it grows<br/>C. It never breaks<br/>D. It is very small', 'B'),
        ('"Real-time" means the robot must:<br/>A. Work only in the day<br/>B. React within a fixed time<br/>C. Tell the time<br/>D. Work slowly', 'B'),
        ('A patent:<br/>A. Is a robot part<br/>B. Is a job advert<br/>C. Protects an invention from being copied<br/>D. Is a programming language', 'C'),
        ('Which is NOT one of the six job search resources in the book?<br/>A. Online job boards<br/>B. Recruitment agencies<br/>C. Company websites<br/>D. Video games', 'D'),
        ('Which of these is an online job board named in the book?<br/>A. Glassdoor<br/>B. Tinkercad<br/>C. Gazebo<br/>D. Solidworks', 'A'),
        ('Gazebo is an example of:<br/>A. CAD software<br/>B. Simulation software<br/>C. A job board<br/>D. A robot company', 'B'),
        ('Solidworks is an example of:<br/>A. CAD software<br/>B. A programming language<br/>C. A recruitment agency<br/>D. A sensor', 'A'),
        ('Which document lists your education, experience, skills and achievements?<br/>A. Cover letter<br/>B. CV<br/>C. Job posting<br/>D. Patent', 'B'),
        ('In Activity 1.5, the closing paragraph of a cover letter should:<br/>A. List your hobbies<br/>B. Repeat your CV<br/>C. Express interest in an interview and thank the employer<br/>D. Give your salary', 'C'),
        ('In Activity 1.7, which is NOT one of the three things you give feedback on?<br/>A. Clarity<br/>B. Relevance<br/>C. Structure and flow<br/>D. The font colour', 'D'),
        ('Which career would MOST likely design the robot hand for someone who lost a limb?<br/>A. Biomechanics Engineer<br/>B. Software Architect<br/>C. Sales Engineer<br/>D. Patent Attorney', 'A'),
        ('Recruitment agencies:<br/>A. Build robots<br/>B. Find candidates and connect them with employers<br/>C. Write patents<br/>D. Sell robots', 'B'),
        ('"Deployed robots" are robots that are:<br/>A. Broken<br/>B. Being designed<br/>C. Already in use at a customer\'s site  D. In a museum', 'C'),
        ('Which word in Table 1.1 means "how easy and pleasant something is to use"?<br/>A. Scalability<br/>B. User experience (UX)<br/>C. Real-time<br/>D. Protocol', 'B'),
    ]),
    ('Round 5: Finish the sentence', 'Read the sentence up to the blank; learners say the missing words.', [
        ('A _____ degree is required for a Robotics Patent Attorney, according to the book.', 'Juris Doctor (JD)'),
        ('Many automation and manufacturing jobs use robotics skills even without "robotics" in the job _____.', 'title'),
        ('The two documents you send when applying for a job are a cover letter and a _____.', 'CV (resume)'),
        ('CV is short for _____.', 'curriculum vitae'),
        ('A _____ letter shows your passion for robotics and your understanding of the company\'s work.', 'cover'),
        ('A Robot Programmer translates engineering _____ into robot actions.', 'designs'),
        ('A Robotics Technician performs routine _____ tasks.', 'maintenance'),
        ('A Biomechanics Engineer designs robotic prosthetics, surgical robots and robots for _____.', 'rehabilitation'),
        ('A Robotics Systems Engineer manages _____ protocols between subsystems.', 'communication'),
        ('In a CV, each experience line should start with an action _____, such as designed or built.', 'verb'),
        ('When you share your CV in class, use _____ contact details.', 'fictional (made-up)'),
        ('In a cover letter, "quantify your impact" means use _____ to show your results.', 'numbers'),
        ('In Ghana, a letter that starts "Dear Sir/Madam" often ends "Yours _____".', 'faithfully'),
        ('Professional networking sites such as _____ help employers notice your skills.', 'LinkedIn'),
    ]),
    ('Round 6: Finding a job and applying', 'Short answers. Accept sensible answers in learners\' own words.', [
        ('Name the six job search resources in the book.', 'Online job boards; company websites; industry associations and networking events; recruitment agencies; social media platforms; local resources.'),
        ('Name three examples of local resources for finding jobs.', 'Local newspapers, job fairs, community colleges (also radio and notice boards).'),
        ('Which job search resources can you use without the internet?', 'Newspapers, radio, job fairs, notice boards, networking events, recruitment agencies in person.'),
        ('What three things should you look for in a job posting?', 'Required skills and qualifications; job responsibilities; company culture and values.'),
        ('Give two reasons to research a company\'s culture and values before applying.', 'To check that you would fit in and be happy; to show the employer in your letter and interview that you understand them.'),
        ('Name the three parts of a cover letter in Activity 1.5.', 'Introduction, body (1 to 2 paragraphs), closing.'),
        ('What goes in the introduction of a cover letter?', 'The job position, where you found the posting, and your enthusiasm for the role.'),
        ('What goes in the body of a cover letter?', 'Why you are a good fit: skills, experience and qualifications that match the job description.'),
        ('Name the six parts of a resume in Activity 1.6.', 'Contact information, objective statement, education, skills, experience, certifications and awards.'),
        ('In the sample letter, where was the Robotics Engineer job advertised?', 'In the Daily Graphic, on March 7, 2024.'),
        ('In the sample letter, what is XYZ Technologies known for using robots in?', 'Warehouse management.'),
        ('Name two skills from the sample CV that are soft skills, not technical.', 'Any two of: teamwork, adaptability, communication, problem-solving.'),
        ('Name two technical skills from the sample CV.', 'Any two of: robotics design, path planning, automation systems, CAD software, programming languages (C++, Python, ROS), simulation software, material handling systems, warehouse automation.'),
        ('What should the "Projects" part of an SHS learner\'s CV include?', 'Their real robotics projects: robots they built and programmed in class or clubs.'),
        ('What are the three areas of feedback in Activity 1.7?', 'Clarity of the content; relevance of skills and experiences; structure and flow.'),
        ('Name three companies the book suggests for finding job postings.', 'Boston Dynamics, iRobot, ABB.'),
        ('How many words should each Activity 1.3 career report be?', '300 to 500 words.'),
        ('How many words should each Activity 1.4 job posting summary be?', '200 to 300 words.'),
        ('Name the four careers suggested in Activity 1.3.', 'Robotics Sales Engineer, Robotics Safety Engineer, Robotics Quality Control Inspector, Robotics Research Scientist.'),
        ('Name the four aspects you research for each career in Activity 1.3.', 'Sectors; job description; educational requirements; skills and knowledge.'),
    ]),
    ('Round 7: Think about it (discussion)', 'Open questions for pairs or the whole class. There is no single right answer; reward good reasons and examples.', [
        ('Imagine a world filled with robots. What jobs would exist to create, maintain and use them?', 'Create: designers, engineers, programmers. Build: technicians, inspectors. Maintain: field service engineers. Use and sell: operators, sales engineers, trainers. Protect: safety engineers, patent attorneys.'),
        ('Which robotics career would you choose, and why?', 'Any career with a reason linked to the learner\'s interests and strengths.'),
        ('Which SHS subjects help you most for a career in robotics?', 'Robotics, Elective Mathematics, Physics, ICT; English for reports and letters.'),
        ('Why does robotics need lawyers and designers, not just engineers?', 'Inventions must be protected (patents); robots must be easy and safe to use (design); companies need sales, safety and quality people too.'),
        ('Medical delivery drones work in Ghana. Name three jobs they create.', 'Drone pilots/operators, technicians, logistics staff, software engineers, health workers who order and receive supplies.'),
        ('Why should a cover letter be customised for each job?', 'Each job needs different skills; a tailored letter shows you read the advert and match its requirements.'),
        ('How could you gain robotics experience while still in SHS?', 'Robotics club, competitions, building projects at home, online courses, helping a technician, school science fairs.'),
        ('What would you ask an employer at the end of an interview?', 'For example: "What would a normal day in this job look like?" or "What training do you offer?"'),
        ('Robots may take some jobs. How can workers prepare?', 'Learn new skills, retrain, move into jobs that work with robots (maintenance, programming, supervision).'),
        ('Why should you never share your real address and phone number in class documents?', 'To protect your privacy and safety.'),
        ('A friend says, "Robotics is only for people who are good at maths." How would you answer?', 'Maths helps, but robotics also needs design, communication, law, sales, safety and teamwork skills.'),
        ('Which career in Table 1.1 do you think will grow fastest in Ghana, and why?', 'Any reasoned answer, e.g. technicians and field service engineers as farms, mines and factories adopt robots.'),
    ]),
]

def page(c, doc):
    c.saveState(); c.setFont('Sans', 10); c.setFillColor(GREY)
    c.drawString(1.8 * cm, 1.1 * cm, 'Robots and society 2: careers in robotics  |  Class quiz  |  Teacher copy')
    c.drawRightString(A4[0] - 1.8 * cm, 1.1 * cm, f'Page {doc.page}'); c.restoreState()

total = sum(len(r[2]) for r in ROUNDS)
s = [Paragraph('Class quiz: careers in robotics', title),
     Paragraph('STEM 2 Robotics  |  Section 1: Robots and Society 2  |  Learner book pages 14 to 23', small), Spacer(1, 6),
     Paragraph(f'<b>{total} questions in {len(ROUNDS)} rounds</b>, with answers. Teacher copy: read the questions aloud.', body),
     Paragraph('<b>Ideas for running it</b>', ParagraphStyle('hb', parent=body, fontName='Sans-Bold', spaceBefore=6)),
     Paragraph('&bull; <b>Starter or exit check:</b> pick 5 to 10 questions from any round.', body),
     Paragraph('&bull; <b>Team quiz:</b> split the class into 4 to 6 teams with mixed abilities. One point per correct answer; a team that answers out of turn loses its next go.', body),
     Paragraph('&bull; <b>Pass it on:</b> if a team cannot answer, the next team can answer for a bonus point.', body),
     Paragraph('&bull; <b>Show me:</b> for rounds 1 and 4 everyone answers at once (stand or sit, fingers or slates), so you see who understood.', body),
     Paragraph('&bull; <b>Round 7</b> works well as think-pair-share, and as revision before the test.', body), Spacer(1, 6),
     Paragraph('Round summary', ParagraphStyle('hb2', parent=body, fontName='Sans-Bold'))]
summary = [[Paragraph('<b>Round</b>', q), Paragraph('<b>Questions</b>', q)]] + [[Paragraph(r[0], q), Paragraph(str(len(r[2])), q)] for r in ROUNDS]
t = Table(summary, colWidths=[W - 3.6 * cm, 3.6 * cm])
t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.6, RULE), ('BACKGROUND', (0, 0), (-1, 0), PALE), ('TOPPADDING', (0, 0), (-1, -1), 5), ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]))
s += [t]

n = 1
for name, how, items in ROUNDS:
    s += [Spacer(1, 14) if n > 1 else PageBreak(), CondPageBreak(7 * cm), Paragraph(name, h1), Paragraph(how, small)]
    data = [[Paragraph('<b>#</b>', q), Paragraph('<b>Question</b>', q), Paragraph('<b>Answer</b>', q)]]
    for qu, an in items:
        data.append([Paragraph(str(n), q), Paragraph(qu, q), Paragraph(an, a)]); n += 1
    t = Table(data, colWidths=[1.45 * cm, (W - 1.45 * cm) * 0.58, (W - 1.45 * cm) * 0.42], repeatRows=1)
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.6, RULE), ('BACKGROUND', (0, 0), (-1, 0), PALE), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                           ('ROWBACKGROUNDS', (0, 1), (-1, -1), [white, HexColor('#F7F9F6')]), ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 7)]))
    s.append(t)

doc = BaseDocTemplate(str(OUT), pagesize=A4, leftMargin=1.8 * cm, rightMargin=1.8 * cm, topMargin=1.6 * cm, bottomMargin=1.8 * cm,
                      title='Class quiz: careers in robotics (teacher copy)', author='Koase STEM SHS Robotics')
doc.addPageTemplates([PageTemplate(frames=[Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='f')], onPage=page)])
doc.build(s)
print('wrote', OUT.relative_to(ROOT), total, 'questions')
