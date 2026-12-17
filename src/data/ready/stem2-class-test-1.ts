/**
 * STEM 2 class test 1: Robots and society 1 and 2 (impacts, coexistence, roboethics, careers, applying for jobs).
 * 40 minutes, 30 marks: 20 auto-marked objective questions (1 mark each) and 2 written answers (5 marks each).
 * The questions are new: none repeats the two lesson checks, so learners who took those still meet fresh items.
 */
import type { ReadyTest } from './types';
import { build, mcq, short } from './types';

const paper = build([
  // ---- Robots and society 1: impacts, coexistence, safety and roboethics ----
  mcq('Which of these is a POSITIVE impact of Elli Q, the companion robot for elderly people?',
    ['It records conversations and health data', 'Users may rely on it and exercise less', 'It reduces loneliness through video calls and conversation', 'Its activities may not suit every culture'], 2,
    'Calls with family and friends and emotional support reduce loneliness. The other three are negative impacts from the Elli Q analysis.'),
  mcq('A designer asks: "Will people need training to use this robot? Could it raise privacy issues?" Which step of the societal impact analysis is this?',
    ['Step 1: define the scenario and the robot\'s role', 'Step 2: identify potential impacts', 'Step 3: reduce the negative impacts', 'Step 4: think about the long term'], 1,
    'Training needs, jobs, privacy, safety and fairness are all questions asked when identifying potential impacts (step 2).'),
  mcq('What does robot-human coexistence mean?',
    ['Robots replace people in homes and workplaces', 'Robots and people must never work in the same place', 'Robots decide the rules for people', 'Robots and people share homes, workplaces and communities safely, with rules robots cannot change themselves'], 3,
    'Coexistence is sharing spaces safely, under rules the robots cannot change.'),
  mcq('"Safety in robotics" refers to:',
    ['Standards and procedures that prevent accidents when robots work near people or other machines', 'Making robots as fast as possible', 'Locking robots away at night', 'Insurance for expensive robots'], 0,
    'Safety in robotics means the standards and procedures that prevent accidents around robots.'),
  mcq('Elli Q is given a simple interface, clear instructions and training for its users. Which way of reducing harm is this?',
    ['Digital accessibility', 'Balanced support', 'Ethical programming', 'Inclusive design'], 0,
    'Digital accessibility helps people who struggle with technology to use the robot.'),
  mcq('Since 2019, drones in Ghana have been used mainly to:',
    ['Spray pesticides on cocoa farms', 'Deliver blood and vaccines to health centres', 'Direct traffic in Accra', 'Carry passengers between cities'], 1,
    'Medical delivery drones bring blood and vaccines to health centres, especially in remote areas.'),
  mcq('A robot collects empty cups and plates in a busy airport lounge. Why might the lounge staff be unhappy with their robot colleague?',
    ['The robot is too slow to be useful', 'The robot needs a driving licence', 'The robot makes the lounge dirty', 'They may fear losing their jobs or working hours'], 3,
    'Robots that take over routine tasks can make workers worry about their jobs, one of the negative impacts on employment.'),
  mcq('Elli Q is not a medical device. When its health monitoring notices a problem, what should it do?',
    ['Diagnose the illness and prescribe medicine', 'Ignore it, because it is not a doctor', 'Suggest that the user sees a doctor', 'Phone the police'], 2,
    'Elli Q tracks heart rate and sleep and suggests seeing a doctor; diagnosis stays with health workers.'),
  mcq('Which action best reduces the long-term problem of electronic waste from old robots?',
    ['Recycling or refurbishing old models', 'Making robots heavier', 'Collecting more user data', 'Buying a new robot every year'], 0,
    'Recycling and refurbishing old models (and software upgrades) reduce e-waste: step 4, the long term.'),
  mcq('In robot-assisted surgery, the surgeon and the robot work as partners. What is the main benefit for the patient?',
    ['The surgeon no longer needs training', 'Smaller cuts, less pain and faster recovery', 'The operation needs no doctors or nurses', 'The robot chooses the best treatment'], 1,
    'The robot\'s steady, tiny movements through small cuts, guided by the surgeon, mean less pain and faster recovery.'),

  // ---- Robots and society 2: careers and applying for a job ----
  mcq('Which skills does a Robot Programmer most need?',
    ['Strong understanding of human anatomy', 'Strong user experience (UX) design skills', 'Knowledge of intellectual property law', 'Strong programming skills such as C++, Python and ROS'], 3,
    'Robot Programmers write, test and maintain robot control software, so they need C++, Python and ROS.'),
  mcq('In robotics, what does ROS stand for?',
    ['Robot Operating System', 'Remote Order Service', 'Robotic Output Sensor', 'Real Operation Speed'], 0,
    'ROS is the Robot Operating System, free software used by many robot makers.'),
  mcq('A company has invented a new robot gripper and wants to stop others from copying it. Which professional should it consult?',
    ['Robotics Technician', 'Field Service Robotics Engineer', 'Robotics Patent Attorney', 'Human-Computer Interaction Designer'], 2,
    'A patent attorney drafts and secures patents and advises on intellectual property rights.'),
  mcq('A robot is described as working in "real-time". This means:',
    ['It only works during the day', 'It records everything it does', 'It is connected to the internet', 'It must react within a fixed time, for example stop before it hits someone'], 3,
    'Real-time systems must respond within a fixed time, which matters for safety.'),
  mcq('"I develop machine learning algorithms that help a robot recognise ripe fruit." Who am I?',
    ['Robotics Technician', 'AI Specialist', 'Robotics Patent Attorney', 'Robotics Sales Engineer'], 1,
    'AI Specialists develop and implement artificial intelligence algorithms, such as machine learning, for robots.'),
  mcq('Which job search resource finds candidates for robotics jobs and connects them with employers?',
    ['Recruitment agencies', 'Company websites', 'Local newspapers', 'Online job boards'], 0,
    'Recruitment agencies match candidates with employers.'),
  mcq('In which section of a CV would you list Python, ROS and CAD software?',
    ['Summary', 'Contact information', 'Education', 'Skills'], 3,
    'Technical tools and programming languages go in the Skills section.'),
  mcq('When you write your CV in SHS, what should you put in the Projects or Experience section?',
    ['Nothing, until you get your first job', 'Your real SHS robotics projects: the robots you built and programmed', 'Your home address', 'Copied projects from a classmate'], 1,
    'Your real school robotics projects show employers what you can do.'),
  mcq('What belongs in the CLOSING paragraph of a cover letter?',
    ['Your home address and email', 'Where you saw the job advert', 'Your interest in an interview, and thanks to the employer for their time', 'A list of every subject you studied'], 2,
    'The closing says your CV is attached, asks for an interview and thanks the employer.'),
  mcq('Which is the most helpful peer review comment on a classmate\'s CV?',
    ['"It is bad."', '"Your skills list matches the advert; add a project with a result."', '"Copy mine instead."', '"Looks fine."'], 1,
    'Good feedback is kind and specific: one strength and one clear improvement.'),

  // ---- Written answers (marked by the teacher) ----
  short('A company plans to use drones to deliver medicine to health centres in rural Ghana. Use the four steps of a societal impact analysis to analyse the drones:\n(a) Define the scenario and the drones\' role.\n(b) Give ONE positive and ONE negative impact.\n(c) Suggest ONE way to reduce the negative impact.\n(d) Give ONE long-term consideration.',
    '5 marks in all, 1 mark per point.\n(a) 1 mark: a clear scenario, for example the drones fly medicine, blood or vaccines from a central store to rural health centres that are hard to reach by road.\n(b) 1 mark for a valid positive impact, for example patients get medicine faster, lives saved in emergencies, less spoiled medicine. 1 mark for a valid negative impact, for example fewer jobs for delivery drivers, noise or privacy worries from cameras, crashes that could injure people, high cost.\n(c) 1 mark: a reduction that matches the negative impact given, for example retraining drivers to operate and maintain drones, flight paths away from homes, safety checks and parachutes, clear rules about camera use.\n(d) 1 mark: a long-term point, for example upgrading software so drones do not become outdated, recycling old drones and batteries (e-waste), training local technicians, regulations for airspace.', 5),
  short('Ama has just finished SHS. She wants a career keeping robots working in a mining company: doing routine maintenance and repairing robots when they break down.\n(a) Name the robotics career that best matches this work.\n(b) State the education she would need to start.\n(c) Give TWO responsibilities of this career.\n(d) Name ONE place where she could look for job postings.',
    '5 marks in all.\n(a) 1 mark: Robotics Technician (accept Field Service Robotics Engineer only if the learner explains on-site repair of deployed robots; Robotics Engineer does not get the mark).\n(b) 1 mark: a diploma, associate\'s degree or technical training in robotics (for example an HND or diploma at a technical university).\n(c) 2 marks, 1 each: operating robots; routine maintenance; diagnosing and repairing malfunctions; troubleshooting; making sure robots work safely and efficiently.\n(d) 1 mark: any one of online job boards (LinkedIn, Indeed, Glassdoor), company websites, industry associations and networking events or career fairs, recruitment agencies, social media, local newspapers, job fairs or radio.', 5),
]);

export const stem2ClassTest1: ReadyTest = {
  key: 'stem2-class-test-1',
  year: 2,
  unitId: 'u2-1-1',
  title: 'STEM 2 class test 1: Robots and society',
  when: 'Class test after both Robots and society lessons. 20 auto-marked questions and 2 written answers you mark (30 marks, no timer, closes 2 January 2027 at 11:59 pm). Covers impacts and the four-step analysis, coexistence, safety, roboethics, robotics careers, job searching, cover letters and CVs. All questions are new (none repeats the lesson checks).',
  instructions: 'This is a class test. Work on your own, without notes, books or other websites.\nThe test is 30 marks. There is no timer, but it closes on 2 January 2027 at 11:59 pm. Submit before then.\nQuestions 1 to 20 are objective questions, 1 mark each, marked automatically.\nQuestions 21 and 22 are written answers, 5 marks each, marked by your teacher. Answer every part (a), (b), (c) and (d).\nWhen you finish, check your answers, then submit.',
  timeLimitMin: 0,
  closesAt: '2027-01-02T23:59:00Z',
  showResults: 'teacher',
  portfolioSection: 'tests',
  ...paper,
};
