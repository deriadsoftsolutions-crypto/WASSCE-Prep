// Robots and society 2: careers in robotics (STEM 2, unit 2.1.1, Section 1 Week 2, Focal Area 1).
// Learner book Robotics Year 2 pages 14 to 23 and 26 (Review Questions 1.2); Teacher Manual Year 2 pages 18 to 26.

const JOBS = [
  {
    title: 'Robotics Engineer', icon: 'robot',
    sectors: 'Manufacturing, Healthcare, Logistics',
    job: 'Designs, develops, tests and implements robotic systems. Responsibilities include defining robot requirements, selecting components, overseeing construction, and integrating robots into existing workflows.',
    edu: "Bachelor's degree in Engineering (Mechanical, Electrical, Computer or Robotics Engineering)",
    skills: 'Strong analytical, problem-solving and design skills.',
    notes: "In Ghana: engineering degrees are offered at universities such as KNUST, the University of Ghana, UMaT and Ashesi. Example: an engineer at a drinks factory who designs a robot arm that packs bottles into crates. Ask: which subjects in SHS lead to this job? (Elective Maths, Physics, Robotics.)",
  },
  {
    title: 'Robot Programmer', icon: 'code',
    sectors: 'Manufacturing, Healthcare, Agriculture, Logistics',
    job: 'Writes, tests and maintains robot control software. Responsibilities involve translating engineering designs into robot actions, debugging code, and optimising robot performance.',
    edu: "Bachelor's degree in Computer Science, Robotics, or a related field",
    skills: 'Strong programming skills (C++, Python, ROS).',
    notes: 'Link to Year 3 Python and the block coding learners did in Year 1. ROS is the Robot Operating System, free software used by many robot makers. Example: programming a warehouse robot to pick the right shelf.',
  },
  {
    title: 'Robotics Technician', icon: 'wrench',
    sectors: 'Manufacturing, Mining, Research, Education',
    job: 'Operates, maintains and troubleshoots robots. Responsibilities include performing routine maintenance tasks, diagnosing and repairing malfunctions, and ensuring robots function safely and efficiently.',
    edu: "Diploma, associate's degree or technical training in robotics",
    skills: 'Mechanical aptitude and strong attention to detail.',
    notes: "This is the job closest to SHS. In Ghana, technical universities (for example in Accra, Kumasi and Takoradi) offer HND and diploma courses in electrical and mechanical engineering. Example: a technician who keeps the robots in a mine's processing plant running.",
  },
  {
    title: 'AI Specialist', icon: 'chip',
    sectors: 'Various sectors',
    job: 'Develops and implements artificial intelligence algorithms for robots. Responsibilities involve machine learning, data analysis, and integrating AI functionalities into robotic systems.',
    edu: "Bachelor's degree in Computer Science, Computer Engineering, Artificial Intelligence, or a related field",
    skills: 'Strong analytical and problem-solving skills.',
    notes: 'Example: teaching a farm robot to recognise weeds from photos (AgriBot from last lesson). Machine learning means the robot improves from examples instead of following only fixed rules.',
  },
  {
    title: 'Human-Computer Interaction Designer', icon: 'hand',
    sectors: 'Various sectors',
    job: 'Designs user interfaces and interaction methods for robots. Responsibilities involve understanding user needs, designing intuitive interfaces, and ensuring seamless interaction between humans and robots.',
    edu: "Bachelor's degree in Design, Human-Computer Interaction, Computer Science, Computer Engineering, or a related field",
    skills: 'Strong user experience (UX) design skills.',
    notes: "Example: designing the screen and voice of Elli Q (last lesson) so an elderly person can use it easily. UX means 'user experience': how easy and pleasant something is to use.",
  },
  {
    title: 'Robotics Systems Engineer', icon: 'layers',
    sectors: 'Manufacturing, Aerospace, Defence, Research',
    job: 'Integrates various robotic components into complex systems. Responsibilities involve designing robot systems architecture, managing communication protocols, and ensuring smooth interaction between different robotic subsystems.',
    edu: "Bachelor's degree in Engineering (electrical, computer, robotics)",
    skills: 'Strong systems engineering and project management skills.',
    notes: 'Systems engineers make many parts work as one: sensors, motors, controllers and software. A communication protocol is the agreed way the parts send messages to each other.',
  },
  {
    title: 'Field Service Robotics Engineer', icon: 'truck',
    sectors: 'Manufacturing, Construction, Agriculture',
    job: 'Provides on-site support and maintenance for deployed robots. Responsibilities include troubleshooting technical issues, performing repairs, and optimising robot performance in real-world environments.',
    edu: "Bachelor's degree in Engineering or Robotics",
    skills: 'Strong problem-solving and field service experience.',
    notes: '"Deployed" means already in use at a customer\'s site. This engineer travels to farms, factories or building sites to fix robots where they work.',
  },
  {
    title: 'Biomechanics Engineer', icon: 'medkit',
    sectors: 'Healthcare, Research',
    job: 'Applies engineering principles to design robots for medical applications. Responsibilities involve designing robotic prosthetics, surgical robots, or robots for rehabilitation purposes.',
    edu: "Bachelor's degree in Mechanical, Biomechanical or Biomedical Engineering",
    skills: 'Strong understanding of human anatomy and physiology.',
    notes: 'Examples: robotic artificial hands and legs (prosthetics), the surgical robot from last lesson, robots that help patients learn to walk again after a stroke. Biomedical engineering is offered at the University of Ghana.',
  },
  {
    title: 'Robotics Software Architect', icon: 'database',
    sectors: 'Manufacturing, Logistics',
    job: 'Designs the software architecture for complex robotic systems. Responsibilities involve defining software components, ensuring system scalability, and optimising software performance for real-time applications.',
    edu: "Bachelor's degree in Computer Science or Computer Engineering",
    skills: 'Strong software engineering and architecture design skills.',
    notes: 'An architect plans how all the software parts fit together, like a building plan. Scalability: the system still works well when there are 100 robots instead of 2. Real-time: the robot must react within a fixed time, for example stop before hitting someone.',
  },
  {
    title: 'Robotics Patent Attorney', icon: 'key',
    sectors: 'Law firms',
    job: 'Specialises in intellectual property law related to robotics inventions. Responsibilities involve drafting and securing patents for robotic technologies, advising clients on intellectual property rights, and ensuring legal compliance in the robotics domain.',
    edu: 'Juris Doctor (JD) degree with a specialisation in intellectual property law',
    skills: 'Strong understanding of robotics technology.',
    notes: "A patent protects an invention so others cannot copy it without permission. The JD in the book is the American route; in Ghana, lawyers usually study an LLB degree and then the professional law course to be called to the Bar. Point: robotics needs people from law, business and design too, not only engineers.",
  },
];

module.exports = {
  file: 'Robots-and-Society-2-Careers-in-Robotics.pptx',
  title: 'Robots and society 2 slides: careers in robotics',
  footer: 'STEM 2 Robotics  |  Robots and society 2: careers in robotics',
  build({ L }) {
    L.title({
      title: 'Robots and society 2: careers in robotics',
      subtitle: 'STEM 2 Robotics  |  Section 1: Robots and Society 2  |  Double period (2 hours)',
      iconName: 'school',
      notes: 'Section 1, Week 2, Focal Area 1: exploring career opportunities in robotics. Learner book Robotics Year 2, pages 14 to 23 (and Review Questions 1.2 on page 26). Teacher Manual Year 2, pages 18 to 26. Learning indicator: identify related job postings (online, newspapers, radio and others) and prepare sample responses. Recommended assessment mode for Week 2: Research Work (Key Assessment question 6). Remind learners to start building their portfolios this week (Teacher Manual Appendix B). Before the lesson: print the sample job posting and the cover letter and CV templates (Careers handout PDF on the class site), one per group; arrange mixed-ability groups of 3 to 5.',
    });
    L.plan({
      objectives: ['Name ten robotics careers and what each one does', 'Describe the sectors, education and skills a career needs', 'Find job postings and read them carefully', 'Write a cover letter and a CV for a robotics job', 'Give and use feedback on application documents'],
      plan: [['0:00', 'Starter: jobs in a world of robots', '10 min'], ['0:10', 'Ten robotics careers (Table 1.1)', '25 min'], ['0:35', 'Finding a job: where and what to look for', '10 min'], ['0:45', 'Activity 1.3: research two careers', '20 min'], ['1:05', 'Activity 1.4: job postings', '15 min'], ['1:20', 'Cover letters and CVs (Activities 1.5, 1.6)', '25 min'], ['1:45', 'Activity 1.7 peer review, mock interview', '10 min'], ['1:55', 'Exit check and homework', '5 min']],
      notes: 'Read the objectives aloud. This lesson has five activities (1.3 to 1.7). In two hours learners START the cover letter and CV in class and finish them for homework (assignment on the class site). The research work (trends in robotics) is the Week 2 key assessment.',
    });

    /* ---------------- Starter ---------------- */
    L.divider({ title: 'Robots need people', sub: 'Starter: think, pair, share  |  10 minutes', notes: 'Transition from last lesson: we saw robots can take some jobs away. Today: the many jobs robots CREATE.' });
    L.activity({
      title: 'Starter: imagine a world filled with robots',
      intro: 'Think, pair, share:',
      tasks: ['Think on your own for 1 minute', 'What jobs exist to CREATE robots?', 'What jobs exist to MAINTAIN and fix them?', 'What jobs exist to USE, sell or protect them?', 'Pair up and build on each other\'s ideas', 'Share: we build a mind map on the board'],
      timer: '10 minutes',
      sheet: {
        heading: 'Mind map on the board: "Jobs around robots"',
        items: [['Create', 'Designers, engineers, programmers, AI specialists'], ['Build', 'Technicians, factory workers, quality inspectors'], ['Maintain', 'Field service engineers, technicians'], ['Use and sell', 'Operators, sales engineers, trainers'], ['Protect', 'Safety engineers, patent attorneys, regulators']],
      },
      notes: 'Teacher Manual pedagogical exemplar steps 1 to 5. Introduce briefly how robots are used across industries (factories, hospitals, mines, farms, warehouses, homes). Pose the question exactly: "Imagine a world filled with robots. What kind of jobs do you think exist to create, maintain, and use these robots?" One minute alone, two minutes in pairs, then take answers from several pairs and write them on a mind map. The right-hand panel shows a possible finished mind map; build it from learners\' answers, do not show it first. Accept jobs that are not in the book (drone pilot, robot teacher, robotics journalist).',
    });
    L.rows({
      title: 'Your pathway starts in SHS',
      rows: [
        { icon: 'school', head: 'Now: SHS Robotics', text: 'Year 1 to 3: design, build and program robots; Elective Maths, Physics and ICT help a lot.' },
        { icon: 'book', head: 'Next: training after SHS', text: 'A diploma or HND at a technical university, or a degree at a university (engineering, computer science, design, law).', color: 'gold' },
        { icon: 'tools', head: 'Then: first job', text: 'Technician, junior programmer, field service engineer, sales or safety roles.' },
        { icon: 'star', head: 'Later: specialise', text: 'Systems engineer, AI specialist, software architect, research scientist, patent attorney.', color: 'gold' },
      ],
      notes: "Learner book page 14: 'Remember you are at the start of your career pathway if you choose robotics.' Emphasise that some routes start with a diploma (technician) and others need a degree or more. Ask learners which step they think they will take after SHS.",
    });

    /* ---------------- Ten careers ---------------- */
    L.divider({ title: 'Ten robotics careers', sub: 'Table 1.1, in full  |  25 minutes', notes: 'Teacher Manual exemplar steps 6 and 7: present the ten careers. Ask learners to note one fact for each in their exercise books.' });
    L.table({
      title: 'Table 1.1: ten common jobs in robotics',
      head: ['Job title', 'In one line'], colW: [4.2, 7.9],
      rows: JOBS.map((j) => [`${JOBS.indexOf(j) + 1}. ${j.title}`, j.job.split('. ')[0] + '.']),
      notes: 'Overview first, then one slide per career with every detail from the book: sectors of operation, job description and responsibilities, educational requirements, and required skills, technical competencies and experiences. Differentiation (Teacher Manual exemplar step 7): approaching-proficiency learners note the one-line summary; highly proficient learners note the education and skills too.',
    });
    JOBS.forEach((j, i) => L.rows({
      title: `${i + 1}. ${j.title}`,
      rows: [
        { icon: 'industry', head: 'Sectors of operation', text: j.sectors },
        { icon: 'clipboard', head: 'Job description and responsibilities', text: j.job, color: 'gold' },
        { icon: 'school', head: 'Educational requirements', text: j.edu },
        { icon: 'star', head: 'Required skills, competencies and experience', text: j.skills, color: 'gold' },
      ],
      notes: `Learner book Table 1.1. ${j.notes}`,
    }));
    L.table({
      title: 'Quick check: who am I?',
      head: ['', 'Description (match it to a job title)'], colW: [0.7, 11.4],
      rows: [
        ['A', 'I travel to farms and building sites to repair robots that are already working there.'],
        ['B', 'I protect new robot inventions so others cannot copy them.'],
        ['C', 'I design robot hands and legs for people who have lost a limb.'],
        ['D', 'I make sure the robot\'s screen and voice are easy for an elderly person to use.'],
        ['E', 'I write and debug the code that turns an engineer\'s design into robot actions.'],
        ['F', 'I do routine maintenance and repair faults on robots in a mine. A diploma is enough to start.'],
      ],
      notes: 'Key Assessment Level 1 (matching titles to descriptions that do not name the job). Answers: A Field Service Robotics Engineer; B Robotics Patent Attorney; C Biomechanics Engineer; D Human-Computer Interaction Designer; E Robot Programmer; F Robotics Technician. Learners write the letters 1 to 6 in their books first, then compare with a partner.',
    });

    /* ---------------- Finding a job ---------------- */
    L.divider({ title: 'Finding a job', sub: 'Where to look, what to look for, how to apply  |  10 minutes', notes: 'Learner book pages 17 to 18: "After developing robotics skills and competencies".' });
    L.rows({
      title: 'Job search resources: where to look',
      rows: [
        { icon: 'laptop', head: '1. Online job boards', text: 'Websites with job listings you can filter by location, industry or job title (for example Indeed, LinkedIn, Glassdoor).' },
        { icon: 'globe', head: '2. Company websites', text: 'Robotics companies post open positions on their own websites, with information about the company and what they look for.', color: 'gold' },
        { icon: 'users', head: '3. Industry associations and networking events', text: 'Career fairs and events where you meet professionals and learn about openings.' },
        { icon: 'handshake', head: '4. Recruitment agencies', text: 'Agencies that find candidates for robotics jobs and connect them with employers.', color: 'gold' },
        { icon: 'bullhorn', head: '5. Social media platforms', text: 'Professional sites like LinkedIn: a strong profile that shows your skills makes employers notice you.' },
        { icon: 'file', head: '6. Local resources', text: 'Local newspapers, job fairs and community colleges also post jobs and offer career support.', color: 'gold' },
      ],
      notes: 'Learner book page 17. In Ghana, national newspapers carry job adverts in their recruitment pages, and radio stations read out vacancies. Ask: which of these can you use without internet? (Newspapers, radio, job fairs, community notice boards.)',
    });
    L.rows({
      title: 'What to look for, and how to apply',
      rows: [
        { icon: 'search', head: 'Required skills and qualifications', text: 'Do not just look at the job title. Many automation and manufacturing jobs use robotics skills, even without "robotics" in the title.' },
        { icon: 'clipboard', head: 'Job responsibilities', text: 'Make sure you understand the tasks and expectations of the role.', color: 'gold' },
        { icon: 'users', head: 'Company culture and values', text: 'Research the company: do its values and way of working match yours?' },
        { icon: 'pen', head: 'Apply with a cover letter', text: 'A customised letter showing your interest and the skills and experience that match the job.', color: 'gold' },
        { icon: 'file', head: 'And a CV (curriculum vitae) or resume', text: 'A clear, short document with your education, work experience, technical skills and achievements.' },
      ],
      notes: 'Learner book pages 17 to 18. Review Question 1.2 number 5 asks why researching a company\'s culture and values matters: (1) to know if you will be happy and fit in; (2) to show in your cover letter and interview that you understand the company, which makes your application stronger.',
    });

    /* ---------------- Activity 1.3 ---------------- */
    L.divider({ title: 'Activity 1.3', sub: 'Research career paths in robotics  |  20 minutes', notes: 'Teacher Manual Learning Task 1 and exemplar steps 8 and 9.' });
    L.cards({
      title: 'Activity 1.3: choose at least two careers',
      cards: [
        { icon: 'bullhorn', head: 'Robotics Sales Engineer', sub: 'Sells robots by understanding them deeply', text: 'Explains and demonstrates robots to customers, finds the right system for their needs, supports installation and training.' },
        { icon: 'warning', head: 'Robotics Safety Engineer', sub: 'Keeps people safe around robots', text: 'Assesses risks, designs guards and emergency stops, checks robots meet safety standards, trains workers.', color: 'C8102E' },
        { icon: 'eye', head: 'Robotics Quality Control Inspector', sub: 'Checks robots and their work', text: 'Tests robots and the products they make against standards, measures, records faults and reports them.' },
        { icon: 'lightbulb', head: 'Robotics Research Scientist', sub: 'Invents what comes next', text: 'Designs experiments, develops new methods (for example AI and vision), publishes and presents findings.' },
      ],
      notes: 'Learner book page 20 to 21. Learners may also choose any other robotics career, including those in Table 1.1. Model answers for checking reports. Sales Engineer: sectors manufacturing, logistics, healthcare, agriculture; education BSc in engineering, often with sales experience; skills technical knowledge, communication, presentation, negotiation. Safety Engineer: sectors manufacturing, mining, oil and gas, construction; education BSc in engineering plus safety certification; knowledge of safety standards for industrial robots (ISO 10218) and robots working beside people (ISO/TS 15066); skills risk assessment, attention to detail, communication. Quality Control Inspector: sectors manufacturing, electronics, automotive; education diploma or HND, sometimes BSc, with quality certification; skills measuring tools, test procedures, record keeping, attention to detail. Research Scientist: sectors universities, research institutes, technology companies; education MSc or PhD; skills mathematics, programming (Python, C++, ROS), research methods, writing.',
    });
    L.activity({
      title: 'Activity 1.3: research two career paths',
      intro: 'In your group:',
      tasks: ['Choose at least two careers (previous slide, or your own)', 'Research the four aspects for BOTH careers', 'Use the book, the internet, adverts and people you know', 'Write a report of 300 to 500 words for each career', 'Use word processing software', 'Share your report with the class'],
      timer: '20 minutes in class, finish at home',
      sheet: {
        heading: 'Research the four aspects for each career',
        items: [['a. Sectors', 'Which industries: manufacturing, healthcare, education, technology?'], ['b. Job description', 'A detailed list of the tasks the employee would perform'], ['c. Educational requirements', 'Qualifications, degrees and certifications, formal and additional'], ['d. Skills and knowledge', 'Technical skills, programming languages (e.g. Python), platforms, quality systems']],
      },
      footnote: 'Groups: learners who picked at least one similar career work together.',
      notes: 'Learner book Activity 1.3 (pages 20 to 21). Group learners with similar interests and a mix of research, communication and presentation skills (Teacher Manual exemplar step 9a). Offer tiered prompts: approaching-proficiency groups answer the four aspects in bullet points; highly proficient groups add a Ghanaian example employer and the pathway from SHS. Reports are 300 to 500 words per career; they are finished at home and shared with the class next lesson.',
    });

    /* ---------------- Activity 1.4 ---------------- */
    L.divider({ title: 'Activity 1.4', sub: 'Finding relevant job postings  |  15 minutes', notes: 'Learner book Activity 1.4 (pages 21 to 22).' });
    L.doc({
      title: 'A sample job posting (fictional, for practice)',
      label: 'Sample advert for class practice. The company is made up.',
      fontSize: 12.5,
      paper: [
        { t: 'VACANCY: ROBOTICS TECHNICIAN (Agricultural drones and field robots)', b: true, size: 15, gap: 6 },
        { t: 'Asante Agro-Robotics Ltd, Kumasi, builds and services drones and field robots for cocoa and vegetable farmers across Ghana.', gap: 6 },
        { t: 'Responsibilities', b: true },
        '•  Carry out routine maintenance on spraying drones and weeding robots',
        '•  Diagnose and repair mechanical and electrical faults on farms',
        '•  Update robot software and record every repair in the service log',
        { t: '•  Train farmers to operate the robots safely', gap: 6 },
        { t: 'Requirements', b: true },
        "•  Diploma or HND in Electrical, Mechanical or Mechatronics Engineering, or robotics training",
        '•  Good attention to detail; able to read wiring diagrams',
        '•  Basic programming (Python is an advantage)',
        { t: '•  Willing to travel to farms; good communication in English and Twi', gap: 6 },
        { t: 'How to apply', b: true },
        'Send a cover letter and CV to: The Human Resource Manager, Asante Agro-Robotics Ltd, P. O. Box 1234, Kumasi.',
        { t: 'Closing date: 31 March 2027. Only shortlisted applicants will be contacted.', i: true },
      ],
      side: { heading: 'Read it like an applicant', parts: [['Job title and company', 'What and who'], ['Responsibilities', 'Compare with Activity 1.3'], ['Requirements', 'Skills, experience, education'], ['How to apply', 'Cover letter and CV, address'], ['Closing date', 'Past deadlines are fine for practice']] },
      notes: 'Teacher Manual exemplar step 9b(i): "online or simulated example provided". This advert is fictional (the company is made up) so learners without internet can still do Activity 1.4. Learners with internet look for real postings on online job boards, company websites (for example Boston Dynamics, iRobot, ABB) or newspapers; postings past their deadline are fine. Ask learners to circle the required skills and underline the responsibilities.',
    });
    L.activity({
      title: 'Activity 1.4: find and summarise job postings',
      intro: 'In your group:',
      tasks: ['Find current or past job postings like your Activity 1.3 careers', 'Look on job boards (LinkedIn, Indeed, Glassdoor)', 'Or company websites (Boston Dynamics, iRobot, ABB)', 'Or newspapers and notice boards (or the sample advert)', 'Write a summary of 200 to 300 words for each posting'],
      timer: '15 minutes',
      sheet: {
        heading: 'Focus on these four things',
        items: [['a. Required skills and experience', 'Common technical skills, programming languages, experience'], ['b. Responsibilities', 'Compare with what you found in Activity 1.3'], ['c. Educational background', 'Do the qualifications match your research?'], ['d. Deadline considerations', 'Postings past their deadline are fine if relevant']],
      },
      footnote: 'Your summary: main tasks, required skills, qualifications, sector, and how they match Activity 1.3.',
      notes: 'Learner book Activity 1.4. The summary (200 to 300 words per posting, word processing software) is finished at home. Check that learners compare the posting with their Activity 1.3 research rather than copying the advert.',
    });

    /* ---------------- Cover letter ---------------- */
    L.divider({ title: 'Applying: the cover letter', sub: 'Structure, the sample letter, Activity 1.5  |  15 minutes', notes: 'Learner book pages 18 to 19.' });
    L.rows({
      title: 'What a cover letter does',
      rows: [
        { icon: 'flag', head: 'Shows your passion for robotics', text: 'Most job applications ask for one; it is often the first thing the employer reads.' },
        { icon: 'globe', head: "Shows you understand the company's work", text: 'Mention what the company does and why it interests you.', color: 'gold' },
        { icon: 'clipboard', head: 'Answers the job description', text: 'Address the specific requirements and challenges in the advert.' },
        { icon: 'star', head: 'Proves you are a good fit', text: 'Highlight the skills and experience that match the role. Keep it to one page.', color: 'gold' },
      ],
      notes: 'Learner book page 18: "This letter briefly shows your passion for robotics and explains your understanding of the company\'s work. It should address specific requirements and challenges mentioned in the job description."',
    });
    L.doc({
      title: 'Sample cover letter (page 1 of 2)',
      label: 'Learner book, Robotics Year 2, page 18',
      fontSize: 11.5,
      paper: [
        { t: "[Candidate's Name and Address]" }, { t: "[Candidate's Phone Number]" }, { t: "[Candidate's Email]" }, { t: '[Date]', gap: 8 },
        'The Head of Human Resource,', 'XYZ Technologies', 'P. O. Box 998877', { t: 'Kumasi, Ghana', gap: 8 },
        { t: 'Dear Sir,', gap: 6 },
        { t: 'APPLICATION FOR ROBOTICS ENGINEER POSITION', b: true, gap: 6 },
        { t: 'I am writing to express my keen interest in the Robotics Engineer position advertised in the Daily Graphic on March 7, 2024. As a highly motivated and results-oriented Robotics Engineer with [Number] years of experience in designing, developing, and implementing robotic solutions, I am confident that my skills and experience align perfectly with the requirements outlined in the job advertisement.', gap: 6 },
        'In my previous role at [Previous Company Name], I played a key role in [Briefly describe a relevant project or achievement that showcases your robotics engineering skills. Quantify your impact whenever possible]. My expertise lies in [List 2 to 3 of your most relevant technical skills, e.g., robot design, automation systems, programming languages (specify which ones)]. I am also proficient in [List any relevant software programs you use, e.g., CAD software, simulation software].',
      ],
      side: { heading: 'The parts of the letter', parts: [['Your details', 'Name, address, phone, email, date (top)'], ['Employer\'s address', 'Who you are writing to'], ['Salutation and heading', 'Dear Sir/Madam; the job in capitals'], ['Introduction', 'The job, where you saw it, why you fit'], ['Body', 'Your project, skills and software']] },
      notes: 'Read the letter aloud with the class. Point out each part using the numbers on the right. Square brackets [ ] show what the applicant replaces with their own details. "Quantify your impact" means use numbers: for example "reduced packing time by 20%".',
    });
    L.doc({
      title: 'Sample cover letter (page 2 of 2)',
      label: 'Learner book, Robotics Year 2, page 19',
      fontSize: 15,
      paper: [
        { t: "I am particularly drawn to XYZ Technologies' innovative approach to utilising robotics in warehouse management. My strong understanding of [Mention specific areas of robotics relevant to the job posting, e.g., warehouse automation, material handling systems, path planning] would allow me to contribute significantly to your team's efforts in optimising efficiency and productivity within your facilities.", gap: 10 },
        { t: 'My resume, attached herewith, provides further details regarding my qualifications and experience. I am eager to learn more about this exciting opportunity and discuss how my skills and experience can benefit XYZ Technologies. Thank you for your time and consideration.', gap: 12 },
        'Sincerely,', { t: '' }, '[Your Name]',
      ],
      side: { heading: 'The parts of the letter', parts: [['Why this company', 'Show you know what they do'], ['What you bring', 'Your relevant knowledge, linked to the advert'], ['Closing', 'CV attached, keen to meet, thank you'], ['Sign off', 'Sincerely (or Yours faithfully), your name']] },
      notes: 'In Ghana letters that begin "Dear Sir" or "Dear Sir/Madam" usually end "Yours faithfully"; the book uses "Sincerely". Either is acceptable in class. Emphasise thanking the employer and asking for an interview.',
    });
    L.activity({
      title: 'Activity 1.5: draft your cover letter',
      intro: 'For the job posting you found:',
      tasks: ['Use word processing software (or the template handout)', 'Highlight skills that match the posting', 'Example: "I have developed proficiency in Python and MATLAB, both listed in the posting."', 'Use a FICTIONAL name, address and phone number if you share it', 'Your experience may be fictional, but realistic'],
      timer: '10 minutes in class, finish at home',
      sheet: {
        heading: 'Three parts',
        items: [['1. Introduction', 'The job position, where you found the posting, your enthusiasm for the role'], ['2. Body (1 to 2 paragraphs)', 'Why you are a good fit: skills, experience and qualifications that match the job description'], ['3. Closing', 'Your interest in an interview, and thank the employer for their time']],
      },
      notes: 'Learner book Activity 1.5 (page 22). Provide the template handout for learners who struggle with writing (Teacher Manual exemplar step 9c). Challenge for highly proficient learners (step 9d): tailor every paragraph to a specific requirement in the posting. Privacy: no real home addresses or phone numbers in shared documents.',
    });

    /* ---------------- CV ---------------- */
    L.divider({ title: 'Applying: the CV', sub: 'Structure, the sample CV, Activity 1.6  |  10 minutes', notes: 'Learner book pages 19 to 20. CV is short for curriculum vitae; in many countries it is called a resume.' });
    L.doc({
      title: 'Sample CV (page 1 of 2): summary, skills',
      label: 'Learner book, Robotics Year 2, page 19',
      fontSize: 13.5,
      paper: [
        { t: "[Candidate's Name and Address]" }, { t: "[Candidate's Phone Number]" }, { t: "[Candidate's Email]", gap: 8 },
        { t: 'Summary', b: true, size: 14 },
        { t: 'A highly motivated and results-oriented Robotics Engineer with [Number] years of experience in designing, developing, and implementing robotic solutions for various applications. Proven ability to optimise warehouse operations through automation and proficient in robot design, automation systems, and programming languages like [List languages]. Skilled in utilising [List relevant software programs] to enhance efficiency and productivity.', gap: 8 },
        { t: 'Skills', b: true, size: 14 },
        '•  Robotics Design       •  Path Planning              •  Teamwork',
        '•  Automation Systems    •  CAD Software (e.g., Solidworks)    •  Adaptability',
        '•  Programming Languages (e.g., C++, Python, ROS)    •  Simulation Software (e.g., Gazebo)',
        '•  Material Handling Systems    •  Warehouse Automation    •  Communication    •  Problem-Solving',
      ],
      side: { heading: 'A good CV', parts: [['Contact details', 'At the top, clear'], ['Summary', 'Who you are in 3 to 4 lines'], ['Skills', 'Technical skills AND soft skills (teamwork, communication)'], ['Proofread', 'No spelling mistakes']] },
      notes: 'Learner book page 19: the CV must clearly outline educational background (relevant coursework and certifications), work experience (past projects and achievements) and technical skills. CAD: computer-aided design (Solidworks, Tinkercad). Gazebo is free robot simulation software. Point out the mix of technical skills (robotics design, programming) and soft skills (teamwork, adaptability, communication).',
    });
    L.doc({
      title: 'Sample CV (page 2 of 2): experience',
      label: 'Learner book, Robotics Year 2, page 20',
      fontSize: 12.5,
      paper: [
        { t: 'Experience', b: true, size: 14 },
        { t: 'Robotics Engineer  |  [Previous Company Name]  |  [Start Date] to Present', b: true },
        '•  Designed and implemented a robotic arm solution for automated product picking in a warehouse, resulting in a [quantifiable improvement] increase in picking efficiency.',
        '•  Developed and maintained control software for a fleet of warehouse robots, ensuring smooth operation and minimal downtime.',
        '•  Collaborated with cross-functional teams (engineering, operations) to identify automation opportunities and implement effective robotic solutions.',
        '•  Performed regular maintenance and troubleshooting of robotic systems, ensuring optimal performance and reliability.',
        '•  Stayed up to date with the latest advancements in robotics technology and participated in relevant training programs.',
        { t: '[Previous Job Title] (if applicable)  |  [Previous Company Name]  |  [Start Date] to [End Date]: [responsibilities and achievements, highlighting relevant skills]', gap: 6 },
        { t: 'Education', b: true, size: 14 },
        { t: '[Degree Name] in [Field of Study]  |  [University Name]  |  [Graduation Year]. [Relevant coursework or certifications related to robotics]', gap: 6 },
        { t: 'Projects (optional)', b: true, size: 14 },
        { t: '[Personal projects or contributions to open-source robotics projects that show your skills and interests.]', gap: 6 },
        { t: 'Note: replace the bracketed information with your details and tailor Experience and Projects to the job advertisement.', i: true },
      ],
      notes: 'Learner book page 20. Each experience line starts with an action verb (designed, developed, collaborated, performed) and, where possible, a result. For SHS learners, "Projects" is where their real robotics work goes: the line follower they built, the robot arm in Year 1, the Python status reporter.',
    });
    L.activity({
      title: 'Activity 1.6: draft your CV (resume)',
      intro: 'Tailored to your job posting:',
      tasks: ['Use word processing software (or the template handout)', 'Tailor it to the career path you are focusing on', 'Use a FICTIONAL name, address and phone number if you share it', 'Experience and certificates may be fictional', 'Include your real SHS robotics projects'],
      timer: '10 minutes in class, finish at home',
      sheet: {
        heading: 'Structure: six parts',
        items: [['a. Contact information', 'Full name, phone number, email address'], ['b. Objective statement', 'Your career goals and interest in the job'], ['c. Education', 'Degrees, certifications, coursework that match the posting'], ['d. Skills', 'Technical and soft skills, e.g. Python, ROS or C++'], ['e. Experience', 'Project work, internships or jobs in robotics'], ['f. Certifications and awards', 'Show your commitment to robotics']],
      },
      notes: 'Learner book Activity 1.6 (pages 22 to 23). Scaffold with the CV template. The cover letter and CV together are the assignment "Robots and society 2: cover letter and CV" on the class site (20 marks).',
    });

    /* ---------------- Peer review and interview ---------------- */
    L.divider({ title: 'Feedback and interviews', sub: 'Activity 1.7 and a mock interview  |  10 minutes', notes: 'Learner book Activity 1.7 (page 23); Teacher Manual Key Assessment question 4.' });
    L.activity({
      title: 'Activity 1.7: peer review and feedback',
      intro: 'With a partner or small group:',
      tasks: ['Swap your cover letter and CV', 'Remove personal details (address, phone) first', 'Review using the three areas', 'Give feedback: one strength, one improvement', 'Revise your documents using the feedback'],
      timer: '5 minutes now, finish at home',
      sheet: {
        heading: 'Constructive feedback on',
        items: [['a. Clarity of the content', 'Is it easy to read? Short, clear sentences?'], ['b. Relevance of skills and experiences', 'Do they match the job posting?'], ['c. Structure and flow', 'Are all the parts there, in a sensible order, well formatted?']],
      },
      footnote: 'Kind, specific and helpful: "Your skills list matches the advert; add a project with a result."',
      notes: 'Learner book Activity 1.7. Model one piece of constructive feedback first. Teacher Manual exemplar step 9f: classmates give feedback on clarity and effectiveness. Final versions go in the portfolio (start building portfolios this week: Teacher Manual Appendix B).',
    });
    L.rows({
      title: 'Mock interview: role play',
      rows: [
        { icon: 'users', head: 'Roles', text: 'One learner is the interviewer (using a job advert); one is the candidate (using their cover letter and CV). The class observes.' },
        { icon: 'question', head: 'Interviewer: ask 4 or 5 questions', text: 'Tell us about yourself. Why do you want this job? Describe a robotics project you worked on. How would you find the fault if a robot stopped moving? How do you keep up with new technology?', color: 'gold' },
        { icon: 'hand', head: 'Candidate', text: 'Greet politely, give examples from your projects, link answers to the advert, ask one question at the end.' },
        { icon: 'check', head: 'Class feedback', text: 'Two things that went well and one thing to improve: confidence, clear examples, links to the job.', color: 'gold' },
      ],
      notes: 'Teacher Manual Key Assessment Level 3, question 4. Choose one pair to demonstrate in front of the class (3 to 4 minutes). Other pairs can practise at home. A useful closing question from the candidate: "What would a normal day in this job look like?"',
    });
    L.rows({
      title: 'Research work: robotics trends',
      rows: [
        { icon: 'search', head: 'Research', text: 'Read online articles, industry reports or technology news about current trends and advances in robotics.' },
        { icon: 'flag', head: 'Choose one trend', text: 'Examples: robots that work beside people (cobots), AI and machine learning in robots, drones for delivery and farming, self-driving vehicles, robots in healthcare.', color: 'gold' },
        { icon: 'chart', head: 'Analyse its impact on jobs', text: 'Which new jobs does it create? Which jobs change? Which may disappear? What skills will people need?' },
        { icon: 'file', head: 'Write it up', text: 'A short report with your sources; it goes in your portfolio.', color: 'gold' },
      ],
      notes: 'Teacher Manual Key Assessment Level 3, question 6, the recommended assessment mode for Week 2 (Research Work). It is the assignment "Robots and society 2: robotics trends and future jobs" on the class site (20 marks). Ghana example: medical delivery drones have served health facilities in Ghana since 2019, creating jobs for drone operators, technicians and logistics staff.',
    });

    /* ---------------- Wrap up ---------------- */
    L.divider({ title: 'Wrap up', sub: 'Exit check and homework  |  5 minutes' });
    L.quiz({
      questions: [
        'What is the primary responsibility of a Robotics Engineer?',
        'Which degree is required for a Robotics Patent Attorney (in the book)?',
        'True or false: a Robotics Technician needs a bachelor\'s degree to start work.',
        'Name two sectors where a Robot Programmer might work, and one responsibility.',
        'Give two reasons to research a company\'s culture and values before applying.',
      ],
      notes: "Review Questions 1.2 (learner book page 26). Answers: 1) Design, develop, test and implement robotic systems. 2) A Juris Doctor (JD) degree with a specialisation in intellectual property law (in Ghana: LLB and the professional law course). 3) False: a diploma, associate's degree or technical training is enough. 4) Any two of manufacturing, healthcare, agriculture, logistics; writes, tests and maintains robot control software (translating designs into robot actions, debugging code, optimising performance). 5) To check you would fit in and be happy there; to show you understand the company in your letter and interview. Ready-made test on the class site: \"Robots and society 2 check: careers in robotics\".",
    });
    L.summary({
      points: ['Robots create many kinds of jobs', 'Each career has sectors, tasks, education and skills', 'Read postings beyond the job title', 'Cover letter + CV, tailored to the job'],
      homework: 'finish your Activity 1.3 reports, your cover letter and CV (Activities 1.5 to 1.7), and the research work on a robotics trend. Start your portfolio.',
      notes: 'Three assignments on the class site: "Activity 1.3 career research report", "Cover letter and CV" and "Robotics trends and future jobs" (research work, the Week 2 key assessment). Next lesson: Section 2, Robot control principles.',
    });
  },
};
