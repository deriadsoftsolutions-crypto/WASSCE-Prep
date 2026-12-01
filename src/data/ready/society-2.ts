/** STEM 2, unit 2.1.1 (Section 1, Week 2, Focal Area 1): Robots and society 2, exploring career opportunities in robotics. */
import { build, mcq, short, type ReadyAssignment, type ReadyLesson, type ReadyTest } from './types';

const T = '/teaching/society-2';
const DECK = `${T}/Robots-and-Society-2-Careers-in-Robotics.pptx`;
const HANDOUT = `${T}/careers-handout.pdf`;

export const lesson: ReadyLesson = {
  key: 'society-2',
  title: 'Robots and society 2: careers in robotics',
  summary: 'Explore ten robotics careers (sectors, tasks, education and skills), find and read job postings, and write a cover letter and CV for a robotics job. Activities 1.3 to 1.7. Double period (2 hours).',
  year: 2,
  unitId: 'u2-1-1',
  topicId: 1,
  materials: [
    { unitId: 'u2-1-1', year: 2, title: 'Robots and society 2 slides: careers in robotics', description: 'PowerPoint', kind: 'file', url: DECK, fileName: 'Robots-and-Society-2-Careers-in-Robotics.pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', audience: 'learners', published: true },
    { unitId: 'u2-1-1', year: 2, title: 'Careers handout: sample job postings, templates, peer review (printable)', description: 'PDF, Activities 1.3 to 1.7', kind: 'file', url: HANDOUT, fileName: 'careers-handout.pdf', mime: 'application/pdf', audience: 'learners', published: true },
  ],
  blocks: [
    { type: 'text', md: `# Today's mission
Last lesson you saw that robots can take away some jobs. Today you discover the many jobs robots **create**, and you practise applying for one.

By the end you will be able to:
- name ten robotics careers and say what each one does
- describe the sectors, education and skills a career needs
- find job postings and read them carefully
- write a cover letter and a CV (curriculum vitae) for a robotics job
- give and use feedback on application documents

**You need:** your notebook and the careers handout (sample job postings, templates and a peer review checklist). Book: Robotics Year 2, Section 1, pages 14 to 23.` },
    { type: 'link', label: 'View the slides', url: DECK },
    { type: 'link', label: 'Careers handout (print or read on your phone)', url: HANDOUT },

    { type: 'text', md: `## 1. Starter: imagine a world filled with robots (think, pair, share, 10 minutes)
**Think on your own for one minute:** what kind of jobs exist to **create**, **maintain** and **use** robots?
Then share with a partner, and build a class mind map.

| Branch of the mind map | Example jobs |
|---|---|
| Create | Designers, engineers, programmers, AI specialists |
| Build | Technicians, factory workers, quality inspectors |
| Maintain | Field service engineers, technicians |
| Use and sell | Operators, sales engineers, trainers |
| Protect | Safety engineers, patent attorneys, regulators |

**Your pathway starts in SHS.** Robotics, Elective Maths, Physics and ICT now; then a diploma or HND at a technical university, or a degree at a university (engineering, computer science, design or law); then a first job such as technician or junior programmer; later you can specialise.` },

    { type: 'text', md: `## 2. Ten robotics careers (Table 1.1)
| Job title | Sectors | Job description and responsibilities | Education | Skills, competencies and experience |
|---|---|---|---|---|
| **1. Robotics Engineer** | Manufacturing, Healthcare, Logistics | Designs, develops, tests and implements robotic systems. Defines robot requirements, selects components, oversees construction and integrates robots into existing workflows. | Bachelor's degree in Engineering (Mechanical, Electrical, Computer or Robotics Engineering) | Strong analytical, problem-solving and design skills |
| **2. Robot Programmer** | Manufacturing, Healthcare, Agriculture, Logistics | Writes, tests and maintains robot control software. Translates engineering designs into robot actions, debugs code and optimises robot performance. | Bachelor's degree in Computer Science, Robotics or a related field | Strong programming skills (C++, Python, ROS) |
| **3. Robotics Technician** | Manufacturing, Mining, Research, Education | Operates, maintains and troubleshoots robots. Performs routine maintenance, diagnoses and repairs malfunctions, and makes sure robots work safely and efficiently. | Diploma, associate's degree or technical training in robotics | Mechanical aptitude and strong attention to detail |
| **4. AI Specialist** | Various sectors | Develops and implements artificial intelligence algorithms for robots: machine learning, data analysis and adding AI functions to robotic systems. | Bachelor's degree in Computer Science, Computer Engineering, Artificial Intelligence or a related field | Strong analytical and problem-solving skills |
| **5. Human-Computer Interaction Designer** | Various sectors | Designs user interfaces and ways of interacting with robots. Understands user needs, designs intuitive interfaces, and makes interaction between humans and robots smooth. | Bachelor's degree in Design, Human-Computer Interaction, Computer Science, Computer Engineering or a related field | Strong user experience (UX) design skills |
| **6. Robotics Systems Engineer** | Manufacturing, Aerospace, Defence, Research | Integrates robotic components into complex systems: designs the system architecture, manages communication protocols, and makes subsystems work smoothly together. | Bachelor's degree in Engineering (electrical, computer, robotics) | Strong systems engineering and project management skills |
| **7. Field Service Robotics Engineer** | Manufacturing, Construction, Agriculture | Provides on-site support and maintenance for robots already in use: troubleshoots technical issues, performs repairs and optimises robots in real-world environments. | Bachelor's degree in Engineering or Robotics | Strong problem-solving and field service experience |
| **8. Biomechanics Engineer** | Healthcare, Research | Applies engineering principles to design robots for medicine: robotic prosthetics, surgical robots and rehabilitation robots. | Bachelor's degree in Mechanical, Biomechanical or Biomedical Engineering | Strong understanding of human anatomy and physiology |
| **9. Robotics Software Architect** | Manufacturing, Logistics | Designs the software architecture for complex robotic systems: defines software components, makes the system scalable, and optimises performance for real-time use. | Bachelor's degree in Computer Science or Computer Engineering | Strong software engineering and architecture design skills |
| **10. Robotics Patent Attorney** | Law firms | Specialises in intellectual property law for robotics inventions: drafts and secures patents, advises clients on intellectual property rights, and ensures legal compliance. | Juris Doctor (JD) degree with a specialisation in intellectual property law | Strong understanding of robotics technology |

**Words to know**
- **ROS:** the Robot Operating System, free software used by many robot makers.
- **UX (user experience):** how easy and pleasant something is to use.
- **Deployed robots:** robots already working at a customer's site.
- **Scalable:** still works well when there are 100 robots instead of 2.
- **Real-time:** the robot must react within a fixed time, for example stop before it hits someone.
- **Patent:** legal protection for an invention, so others cannot copy it without permission.

**In Ghana:** engineering degrees are offered at universities such as KNUST, the University of Ghana, UMaT and Ashesi; technical universities offer HND and diploma courses. The JD in the book is the American route for lawyers; in Ghana, lawyers usually study an LLB degree and then the professional law course.` },
    { type: 'check', question: 'Which career mainly operates, maintains and troubleshoots robots, and can start with a diploma or technical training?', options: ['Robotics Engineer', 'Robotics Technician', 'Robotics Software Architect', 'AI Specialist'], correct: 1, explanation: 'A Robotics Technician keeps robots running. A diploma, associate\'s degree or technical training is enough to start.' },
    { type: 'check', question: '"I travel to farms and building sites to repair robots that are already working there." Who am I?', options: ['Robotics Systems Engineer', 'Human-Computer Interaction Designer', 'Field Service Robotics Engineer', 'Robotics Patent Attorney'], correct: 2, explanation: 'Field service engineers give on-site support for deployed robots.' },
    { type: 'check', question: 'Which career designs robotic prosthetics and rehabilitation robots?', options: ['Biomechanics Engineer', 'Robot Programmer', 'Robotics Software Architect', 'Robotics Technician'], correct: 0, explanation: 'Biomechanics engineers apply engineering to medicine and need a strong understanding of human anatomy and physiology.' },

    { type: 'text', md: `## 3. Finding a job
**Job search resources: where to look**
1. **Online job boards:** websites with job listings you can filter by location, industry or job title, for example Indeed, LinkedIn and Glassdoor.
2. **Company websites:** robotics companies post open positions on their own websites, with information about the company and what they look for.
3. **Industry associations and networking events:** career fairs and events where you meet professionals and learn about openings.
4. **Recruitment agencies:** agencies that find candidates for robotics jobs and connect them with employers.
5. **Social media platforms:** professional sites like LinkedIn. A strong profile that shows your skills makes employers notice you.
6. **Local resources:** local newspapers, job fairs and community colleges post jobs and offer career support. Radio stations also read out vacancies.

**What to look for in a posting**
- **Required skills and qualifications.** Do not only look at the job title: many automation and manufacturing jobs use robotics skills even without "robotics" in the title.
- **Job responsibilities.** Make sure you understand the tasks and what is expected.
- **Company culture and values.** Research the company: do its values and way of working match yours? This helps you decide if you would be happy there, and lets you show the employer you understand them.

**The application process**
- **Cover letter:** a customised letter showing your passion for robotics, your understanding of the company's work, and the skills and experience that match the job.
- **CV (curriculum vitae) or resume:** a clear, short document with your education (coursework and certifications), work experience (projects and achievements) and technical skills.` },
    { type: 'check', question: 'Why should you NOT judge a job posting by its title alone?', options: ['Titles are always wrong', 'Many automation and manufacturing jobs need robotics skills without "robotics" in the title', 'Employers do not read titles', 'Only the closing date matters'], correct: 1, explanation: 'Read the required skills and responsibilities: robotics skills are used in many jobs with other titles.' },

    { type: 'text', md: `## 4. Activity 1.3: research career paths in robotics (groups, 20 minutes, finish at home)
Choose **at least two** of these careers (or any other robotics career):
- **Robotics Sales Engineer:** explains and demonstrates robots to customers and finds the right system for their needs.
- **Robotics Safety Engineer:** assesses risks, designs guards and emergency stops, checks robots meet safety standards.
- **Robotics Quality Control Inspector:** tests robots and the products they make against standards, and records faults.
- **Robotics Research Scientist:** designs experiments and develops new methods, for example in AI and robot vision.

For **each** career, research:
- **a. Sectors:** which industries hire this career (manufacturing, healthcare, education, technology)?
- **b. Job description:** the tasks the employee would perform.
- **c. Educational requirements:** qualifications, degrees and certifications, formal and additional.
- **d. Skills and knowledge:** technical skills, programming languages such as Python, platforms or quality systems.

Write a report of **300 to 500 words for each career** using word processing software, and share it with the class. Use the career research sheet in the handout to collect your notes.` },

    { type: 'text', md: `## 5. Activity 1.4: finding relevant job postings (groups, 15 minutes, finish at home)
Find current or past job postings like the careers you researched in Activity 1.3:
- online job boards (LinkedIn, Indeed, Glassdoor)
- company websites (for example Boston Dynamics, iRobot, ABB)
- newspapers and notice boards, or the three **fictional sample adverts** in the handout if you have no internet

For each posting, focus on:
- **a. Required skills and experience:** common technical skills, programming languages and experience
- **b. Responsibilities:** compare them with what you found in Activity 1.3
- **c. Educational background:** do the qualifications match your research?
- **d. Deadlines:** postings past their deadline are fine if they are relevant

Write a summary of **200 to 300 words for each posting**: the main tasks, required skills, qualifications and sector, and how it matches your Activity 1.3 research.` },

    { type: 'text', md: `## 6. The cover letter
A cover letter shows your passion for robotics and your understanding of the company's work, and answers the requirements in the job description. Keep it to one page.

**Sample cover letter (learner book page 18)**

> [Candidate's Name and Address]
> [Candidate's Phone Number]
> [Candidate's Email]
> [Date]
>
> The Head of Human Resource,
> XYZ Technologies
> P. O. Box 998877
> Kumasi, Ghana
>
> Dear Sir,
>
> **APPLICATION FOR ROBOTICS ENGINEER POSITION**
>
> I am writing to express my keen interest in the Robotics Engineer position advertised in the Daily Graphic on March 7, 2024. As a highly motivated and results-oriented Robotics Engineer with [Number] years of experience in designing, developing, and implementing robotic solutions, I am confident that my skills and experience align perfectly with the requirements outlined in the job advertisement.
>
> In my previous role at [Previous Company Name], I played a key role in [Briefly describe a relevant project or achievement that showcases your robotics engineering skills. Quantify your impact whenever possible]. My expertise lies in [List 2 to 3 of your most relevant technical skills, e.g., robot design, automation systems, programming languages (specify which ones)]. I am also proficient in [List any relevant software programs you use, e.g., CAD software, simulation software].
>
> I am particularly drawn to XYZ Technologies' innovative approach to utilising robotics in warehouse management. My strong understanding of [Mention specific areas of robotics relevant to the job posting, e.g., warehouse automation, material handling systems, path planning] would allow me to contribute significantly to your team's efforts in optimising efficiency and productivity within your facilities.
>
> My resume, attached herewith, provides further details regarding my qualifications and experience. I am eager to learn more about this exciting opportunity and discuss how my skills and experience can benefit XYZ Technologies. Thank you for your time and consideration.
>
> Sincerely,
> [Your Name]

**The parts:** your details and the date; the employer's address; salutation and heading; introduction (the job, where you saw it, why you fit); body (your project, skills and software, and why this company); closing (CV attached, keen to meet, thank you); sign off. Words in square brackets are replaced with your own details. In Ghana, a letter that starts "Dear Sir" or "Dear Sir/Madam" often ends "Yours faithfully".

**Activity 1.5: draft your cover letter** for the job posting you found. Use word processing software or the template in the handout.
1. **Introduction:** the job position, where you found the posting, and your enthusiasm for the role.
2. **Body (1 to 2 paragraphs):** why you are a good fit. Highlight skills, experience and qualifications that match the job description, for example: "I have developed proficiency in Python and MATLAB, both listed in the posting."
3. **Closing:** your interest in an interview, and thank the employer for their time.

Use a **fictional** name, address and phone number if you share your letter. Your experience may be fictional, but realistic.` },

    { type: 'text', md: `## 7. The CV (resume)
**Sample CV (learner book pages 19 to 20)**

**[Candidate's Name and Address] · [Candidate's Phone Number] · [Candidate's Email]**

**Summary:** A highly motivated and results-oriented Robotics Engineer with [Number] years of experience in designing, developing, and implementing robotic solutions for various applications. Proven ability to optimise warehouse operations through automation and proficient in robot design, automation systems, and programming languages like [List languages]. Skilled in utilising [List relevant software programs] to enhance efficiency and productivity.

**Skills**

| | | |
|---|---|---|
| Robotics Design | Path Planning | Teamwork |
| Automation Systems | CAD Software (e.g., Solidworks) | Adaptability |
| Programming Languages (e.g., C++, Python, ROS) | Simulation Software (e.g., Gazebo) | Material Handling Systems |
| Warehouse Automation | Communication | Problem-Solving |

**Experience**

*Robotics Engineer, [Previous Company Name], [Start Date] to Present*
- Designed and implemented a robotic arm solution for automated product picking in a warehouse, resulting in a [quantifiable improvement] increase in picking efficiency.
- Developed and maintained control software for a fleet of warehouse robots, ensuring smooth operation and minimal downtime.
- Collaborated with cross-functional teams (engineering, operations) to identify automation opportunities and implement effective robotic solutions.
- Performed regular maintenance and troubleshooting of robotic systems, ensuring optimal performance and reliability.
- Stayed up to date with the latest advancements in robotics technology and participated in relevant training programs.

*[Previous Job Title] (if applicable), [Previous Company Name], [Start Date] to [End Date]:* [responsibilities and achievements, highlighting relevant skills]

**Education:** [Degree Name] in [Field of Study], [University Name], [Graduation Year]. [Relevant coursework or certifications related to robotics]

**Projects (optional):** [Personal projects or contributions to open-source robotics projects that show your skills and interests.]

*Note: replace the bracketed information with your details and tailor the Experience and Projects sections to the job advertisement.*

**Activity 1.6: draft your CV**, tailored to the career path you are focusing on. Include:
- **a. Contact information:** full name, phone number, email address
- **b. Objective statement:** your career goals and interest in the job
- **c. Education:** degrees, certifications and coursework that match the posting
- **d. Skills:** technical and soft skills, for example Python, ROS or C++
- **e. Experience:** project work, internships or jobs in robotics
- **f. Certifications and awards:** showing your commitment to robotics

Use fictional contact details. Put your **real** SHS robotics projects in the Projects or Experience section: the robots you built and programmed.` },
    { type: 'check', question: 'In Activity 1.5, what belongs in the BODY of a cover letter?', options: ['Your home address and phone number', 'Why you are a good fit: skills, experience and qualifications that match the job', 'Thanking the employer and asking for an interview', 'A list of your hobbies'], correct: 1, explanation: 'The introduction names the job; the body shows how you match it; the closing asks for an interview and thanks the employer.' },

    { type: 'text', md: `## 8. Activity 1.7: peer review and feedback (pairs)
Swap your cover letter and CV with a partner. **Remove personal details first.** Give constructive feedback on:
- **a. Clarity of the content:** easy to read, short clear sentences, no mistakes
- **b. Relevance of skills and experiences:** do they match the job posting?
- **c. Structure and flow:** are all the parts there, in a sensible order, well formatted?

Give one strength and one improvement, kindly and specifically, for example: "Your skills list matches the advert; add a project with a result." Then **revise** your documents using the feedback. Use the peer review checklist in the handout.

**Mock interview (role play):** one learner is the interviewer with a job advert; the other is the candidate with their cover letter and CV. Questions to practise:
1. Tell us about yourself.
2. Why do you want this job?
3. Describe a robotics project you worked on.
4. How would you find the fault if a robot stopped moving?
5. How do you keep up with new technology?

The candidate greets politely, gives examples from their projects, links answers to the advert, and asks one question at the end.` },

    { type: 'text', md: `## Summary
- Robots create many kinds of jobs: to create, build, maintain, use, sell and protect them.
- Each career has its sectors, responsibilities, education and skills. Some start with a diploma; others need a degree or more.
- Look for jobs on job boards, company websites, associations and events, recruitment agencies, social media and local resources.
- Read postings beyond the job title: skills, responsibilities, and company culture and values.
- Apply with a cover letter and a CV tailored to the job, and improve them with feedback.

**Assignments (see Classwork):**
- Activity 1.3 and 1.4: career research reports and job posting summaries
- Activities 1.5 to 1.7: your cover letter and CV
- Research work: a robotics trend and its impact on future jobs (the Week 2 assessment)

**Portfolio:** start building your portfolio this week. Your final cover letter, CV and research go in it.` },
  ],
};

const check = build([
  mcq('What is the primary responsibility of a Robotics Engineer?', ['Develop and implement AI algorithms for robots', 'Write, test, and maintain robot control software', 'Design, develop, test, and implement robotic systems', 'Operate, maintain, and troubleshoot robots'], 2, 'Robotics Engineers design, develop, test and implement robotic systems. B is a Robot Programmer, A an AI Specialist, D a Robotics Technician.'),
  mcq('A _______ is required for the position of Robotics Patent Attorney (according to the learner book).', ['Diploma in robotics', 'Juris Doctor (JD) degree with a specialisation in intellectual property law', 'Bachelor\'s degree in Biomedical Engineering', 'Certificate in UX design'], 1, 'The book gives a Juris Doctor (JD) with an intellectual property specialisation. In Ghana lawyers study an LLB and then the professional law course.'),
  mcq('True or false: a Robotics Technician typically requires a bachelor\'s degree to be eligible for employment.', ['True', 'False'], 1, 'False. A diploma, associate\'s degree or technical training in robotics is typical.'),
  mcq('Which of these is a sector where a Robot Programmer might work?', ['Law firms only', 'Agriculture', 'Fashion design', 'Banking only'], 1, 'Robot Programmers work in manufacturing, healthcare, agriculture and logistics.'),
  mcq('"I make sure a robot\'s screen and voice are easy for an elderly person to use." Who am I?', ['Robotics Systems Engineer', 'Human-Computer Interaction Designer', 'Robotics Technician', 'Robotics Patent Attorney'], 1, 'HCI designers design intuitive interfaces and smooth interaction between humans and robots.'),
  mcq('Which career integrates many robotic components into one complex system and manages communication protocols?', ['Robotics Systems Engineer', 'Biomechanics Engineer', 'Field Service Robotics Engineer', 'Robot Programmer'], 0, 'Systems engineers design the system architecture and make subsystems work together.'),
  mcq('Which skill does the learner book list for a Biomechanics Engineer?', ['Strong user experience design skills', 'Strong understanding of human anatomy and physiology', 'Field service experience', 'Intellectual property law'], 1, 'Biomechanics engineers design prosthetics, surgical and rehabilitation robots, so they must understand the human body.'),
  mcq('A Robotics Software Architect makes the system "scalable". This means:', ['It only works with one robot', 'It still works well as the number of robots grows', 'It is cheap to buy', 'It never needs updates'], 1, 'Scalable systems keep working well when they grow, for example from 2 robots to 100.'),
  mcq('Which job search resource matches "career fairs and events where you meet professionals and learn about openings"?', ['Online job boards', 'Recruitment agencies', 'Industry associations and networking events', 'Company websites'], 2, 'Associations and networking events connect you with people working in robotics.'),
  mcq('Why should you read the skills in a job posting, not only the job title?', ['Titles are usually false', 'Many automation and manufacturing jobs need robotics skills without "robotics" in the title', 'The title is always at the bottom', 'Skills are not important'], 1, 'Robotics skills are useful in many jobs with other titles.'),
  mcq('Which part of a cover letter names the job, where you saw the advert, and your enthusiasm for the role?', ['Introduction', 'Body', 'Closing', 'Sign off'], 0, 'The introduction says which job and where you found it. The body shows why you fit; the closing asks for an interview.'),
  mcq('You are sharing your CV with classmates for peer review. What should you do?', ['Include your real home address and phone number', 'Remove personal details or use fictional ones', 'Copy a classmate\'s CV', 'Leave out your skills'], 1, 'Protect your privacy: never share real personal details in class documents.'),
  short('List TWO sectors where a Robot Programmer might work, and describe ONE primary responsibility of this role.',
    '1 mark for each correct sector, any two of: manufacturing, healthcare, agriculture, logistics (2 marks).\n2 marks for a responsibility clearly described: writes, tests and maintains robot control software; translates engineering designs into robot actions; debugs code; optimises robot performance. 1 mark if only named without explanation.', 4),
  short('Why is it important to research a company\'s culture and values before applying for a job in robotics? Give TWO reasons.',
    '2 marks per reason, explained (4 marks). For example:\n- To check that the company\'s values and way of working match yours, so you would be happy and fit in there.\n- To show in your cover letter and interview that you understand the company\'s work, which makes your application stronger and tailored.\n- To decide whether the job suits your career goals before spending time applying.\nAward 1 mark for a reason that is stated but not explained.', 4),
]);

export const test: ReadyTest = {
  key: 'society-2-check',
  lessonKey: 'society-2',
  year: 2,
  unitId: 'u2-1-1',
  title: 'Robots and society 2 check: careers in robotics',
  when: 'After the Robots and society 2 lesson. 12 auto-marked questions and 2 written answers you mark (20 marks, 25 minutes). Covers Review Questions 1.2 and key assessment level 1 (matching careers).',
  instructions: 'Answer every question on your own.\nQuestions 1 to 12 are marked automatically.\nQuestions 13 and 14 are written answers your teacher will mark.',
  timeLimitMin: 25,
  showResults: 'teacher',
  portfolioSection: 'tests',
  ...check,
};

export const research: ReadyAssignment = {
  key: 'society-2-research',
  lessonKey: 'society-2',
  year: 2,
  unitId: 'u2-1-1',
  title: 'Robots and society 2: Activity 1.3 and 1.4 career research',
  when: 'Started in class in groups, finished at home: Activity 1.3 career reports and Activity 1.4 job posting summaries (20 marks).',
  maxMarks: 20,
  allowText: true,
  allowFiles: true,
  portfolioSection: 'assignments',
  instructions: `Upload your group's documents (Word, PDF or clear photos), or paste them in the box. Write the names of everyone in your group at the top.

Part A, Activity 1.3: choose at least two robotics careers, for example Robotics Sales Engineer, Robotics Safety Engineer, Robotics Quality Control Inspector or Robotics Research Scientist. For each career, write a report of 300 to 500 words on:
a. the sectors that hire this career
b. the job description: the tasks the employee would perform
c. the educational requirements: degrees, diplomas and certifications
d. the skills and knowledge needed, such as programming languages and platforms

Part B, Activity 1.4: find a job posting for each career (online, in a newspaper, or use the fictional adverts in the careers handout). For each posting, write a summary of 200 to 300 words covering the required skills and experience, the responsibilities, the educational background and the deadline, and say how it compares with your Activity 1.3 research.

Careers handout: [Open the handout (PDF)](${HANDOUT})

Marking (20 marks)
- Two careers researched, all four aspects covered for each (8)
- Accurate, specific information with sources named (3)
- Two job postings summarised with skills, responsibilities, education and deadline (5)
- Clear comparison between the postings and the research (2)
- Word counts respected and neatly presented (2)`,
};

export const application: ReadyAssignment = {
  key: 'society-2-application',
  lessonKey: 'society-2',
  year: 2,
  unitId: 'u2-1-1',
  title: 'Robots and society 2: cover letter and CV',
  when: 'Drafted in class, finished at home: Activities 1.5 to 1.7. Each learner writes their own cover letter and CV for a robotics job, then revises them after peer review (20 marks).',
  maxMarks: 20,
  allowText: true,
  allowFiles: true,
  portfolioSection: 'assignments',
  instructions: `Write a cover letter and a CV for ONE robotics job posting (one you found, or a fictional advert from the careers handout). Use a FICTIONAL name, address and phone number. Your experience may be fictional but realistic; include your real SHS robotics projects.
Upload your two documents (Word, PDF or clear photos), or paste them in the box. At the top, write which job posting you chose and one change you made after peer review.

Cover letter (Activity 1.5):
1. Introduction: the job, where you found the posting, your enthusiasm for the role
2. Body (1 to 2 paragraphs): skills, experience and qualifications that match the job description
3. Closing: your interest in an interview, and thanks to the employer

CV (Activity 1.6): contact information, objective statement, education, skills, experience, certifications and awards.

Peer review (Activity 1.7): ask a classmate to check clarity, relevance and structure, then revise.

Templates and checklist: [Open the careers handout (PDF)](${HANDOUT})

Marking (20 marks)
- Cover letter layout: details, employer's address, salutation, heading, sign off (3)
- Introduction names the job and where it was advertised (2)
- Body matches skills and experience to the posting, with an example (4)
- Polite closing asking for an interview (1)
- CV has all six parts (4)
- CV is tailored to the job, with projects and action verbs (3)
- Clear, correct language; improvement after peer review shown (3)`,
};

export const trends: ReadyAssignment = {
  key: 'society-2-trends',
  lessonKey: 'society-2',
  year: 2,
  unitId: 'u2-1-1',
  title: 'Robots and society 2: robotics trends and future jobs',
  when: 'Research work, the recommended Week 2 key assessment (Teacher Manual key assessment, level 3). Individual, about one week (20 marks).',
  maxMarks: 20,
  allowText: true,
  allowFiles: true,
  portfolioSection: 'assignments',
  instructions: `Research a current trend or advance in robotics and write a short report (400 to 600 words) on its possible impact on future job opportunities. Use online articles, industry reports or technology news.

Example trends: robots that work beside people (cobots), AI and machine learning in robots, drones for delivery and farming, self-driving vehicles, robots in healthcare, warehouse automation.

Your report should:
1. Describe the trend: what it is, and where it is used, with at least one example
2. Explain the new jobs it creates and the skills those jobs need
3. Explain which jobs it changes or may replace, and what workers could do about it
4. Discuss the impact in Ghana or Africa
5. Give your own conclusion: what should an SHS learner do now to be ready?
6. List your sources (at least two)

Type your report in the box or upload it (Word, PDF or clear photos). Write it in your own words. It goes in your portfolio.

Marking (20 marks)
- Trend clearly described, with a real example (4)
- New jobs and the skills they need (4)
- Jobs changed or replaced, with a sensible response (3)
- Impact in Ghana or Africa discussed (3)
- Own conclusion with advice for learners (3)
- Sources listed, own words, clear structure (3)`,
};
