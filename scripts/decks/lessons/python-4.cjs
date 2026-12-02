// Python 4: repeating actions with loops (STEM 3, unit 3.3.2, Section 5 Focal Area 2). Book pages 98 to 105.
// Teacher Manual Year 3, Section 5, Focal Area 2: learning tasks, pedagogical exemplars, key assessment level 4.
const path = require('path');

module.exports = {
  file: 'Python-4-Loops.pptx',
  title: 'Python 4 slides: repeating actions with loops',
  footer: 'STEM 3 Robotics  |  Python 4: loops',
  build({ L }, { images }) {
    const img = (f) => path.join(images, f);

    L.title({
      title: 'Python for robots 4: repeating actions with loops',
      subtitle: 'STEM 3 Robotics  |  Section 5: Robot Programming  |  Double period (2 hours)',
      iconName: 'loop',
      notes: 'Focal Area 2 continues: last lesson was decisions (if, elif, else); today is loops. Book: Robotics for SHS Year 3, Section 5, pages 98 to 105 (Understanding loops in Python, loop control statements, nested loops, Activities 5.10, 5.11 and 5.12). Teacher Manual Year 3, Section 5, Focal Area 2: the "Robotic Control Logic Challenge" learning task and Key Assessment Level 4 (line-following case study). Before the lesson: put the Python 4 starter files on every computer (or the class site link), and test that Stop works in VS Code (the square button, or Ctrl+C in the terminal).',
    });
    L.plan({
      objectives: ['Repeat code with a while loop', 'Repeat code a set number of times with for and range()', 'Stop a loop with break; skip a round with continue', 'Spot and avoid infinite loops', 'Use nested loops for grids and test combinations', 'Test a full robot program with a checklist'],
      plan: [['0:00', 'Recap and loops in blocks', '10 min'], ['0:10', 'while loops', '20 min'], ['0:30', 'for loops and range()', '20 min'], ['0:50', 'break, continue, infinite loops', '15 min'], ['1:05', 'Nested loops', '15 min'], ['1:20', 'Activities 5.10 and 5.11', '20 min'], ['1:40', 'Activity 5.12: test and troubleshoot', '15 min'], ['1:55', 'Exit check', '5 min']],
      notes: 'Read the objectives aloud. Activities from the book: 5.10 (repetitive scanning routine, for and continue), 5.11 (emergency stop, while and break), 5.12 (lab monitoring scenario with a test checklist). Activity 5.12 is finished for homework and demonstrated next lesson. The practical assignment (patrol robot) and the key assessment case study (line-following search pattern) are on the class site.',
    });

    /* ---------------- Recap ---------------- */
    L.code({
      title: 'Recap: Activity 5.9 decides once',
      label: '13_temperature.py', fontSize: 17,
      code: 'temperature = float(input("Temperature: "))\n\nif temperature > 25:\n    print("Move to cooler area")\nelif temperature >= 18:\n    print("Stay in place")\nelse:\n    print("Seek warmer area")',
      output: 'Temperature: 30\nMove to cooler area',
      steps: [['It checks ONE reading', 'then the program ends'], ['A real robot checks again and again', 'every second, all day'], ['Today: loops', 'repeat the check without copying code']],
      notes: 'Quick recap of Python 3 (2 to 3 minutes). Ask a learner to read the output for 30, 20 and 10. Then ask: a greenhouse robot must check the temperature every minute for a whole day. Should we copy this code 1,440 times? (No: we use a loop.) Book page 98: "loops are used to repeat a block of code... like checking a sensor, moving forward several times, or waiting for an event."',
    });
    L.figure({
      title: 'You have used loops before: Year 1 blocks',
      image: img('fig510.jpg'), imageSize: [1182, 240], alt: 'Figure 5.10 forever, repeat until and wait until blocks',
      caption: 'Figure 5.10: Looping constructs in block programming (Robotics for SHS Year 3, page 99)',
      heading: 'Two kinds of loop in Python',
      points: ['while: repeat WHILE a condition is True', 'for: repeat a SET number of times', 'Same colon and indentation rules as if'],
      tagline: 'Blocks hugged the code inside; Python uses indentation.',
      prompt: 'Which block repeats for ever? Which one stops when something happens?',
      notes: 'Book pages 98 to 99. Answers: "forever" repeats for ever; "repeat until" and "wait until" stop when their condition becomes true. In Python: forever is while True:, repeat until X is while not X:, wait until X is while not X: with nothing to do inside, repeat 10 is for i in range(10):. The next slide shows the matching table.',
    });
    L.table({
      title: 'Blocks and Python side by side',
      head: ['Year 1 block', 'Python', 'Robot example'], colW: [2.6, 4.4, 5.1], mono: [1],
      rows: [
        ['forever', 'while True:', 'Keep following the line for ever'],
        ['repeat 10', 'for i in range(10):', 'Move forward 10 steps'],
        ['repeat until obstacle', 'while not obstacle:', 'Drive until something is in the way'],
        ['wait until button pressed', 'while not button_pressed:', 'Do nothing until the start button'],
        ['(no block)', 'break / continue', 'Stop the loop early / skip one round'],
      ],
      notes: 'Teacher Manual pedagogical exemplar Step 1: connect the Python constructs to the block programming learners used in Year 1. Point out "while not": the block says repeat UNTIL something is true; Python says repeat WHILE it is not true. Same meaning.',
    });

    /* ---------------- while ---------------- */
    L.divider({ title: 'while loops', sub: 'Repeat WHILE a condition is True  |  20 minutes', notes: 'Book page 99: "Use a while loop when you want your robot to keep repeating an action until something changes, for example, until a sensor detects something."' });
    L.code({
      title: 'while: the counting example',
      label: '14_while_loops.py', fontSize: 22,
      code: 'count = 1\nwhile count <= 5:\n    print(count)\n    count += 1',
      output: '1\n2\n3\n4\n5',
      steps: [['The program starts with count = 1', 'before the loop'], ['Prints the number, then adds 1', 'count += 1 means count = count + 1'], ['Checks the condition each time', 'stops when count is more than 5']],
      tip: 'The line that changes count is what lets the loop end. Remove it and the loop runs for ever.',
      notes: 'Book page 99, "What is happening?": 1) The program starts with count = 1. 2) It prints the number and then adds 1. 3) This continues until count is more than 5. 4) The loop then stops. Live code in VS Code. Ask: what is count after the loop? (6, the first value that made count <= 5 False; the starter file prints it.) Shorthand to teach: += adds, -= subtracts.',
    });
    L.table({
      title: 'Trace the loop: what does Python check?',
      head: ['Round', 'count at the start', 'count <= 5 ?', 'Printed', 'count after += 1'], colW: [1.4, 2.7, 2.6, 2.0, 3.4], mono: [],
      rows: [['1', '1', 'True', '1', '2'], ['2', '2', 'True', '2', '3'], ['3', '3', 'True', '3', '4'], ['4', '4', 'True', '4', '5'], ['5', '5', 'True', '5', '6'], ['(end)', '6', 'False: loop stops', 'nothing', '']],
      notes: 'A trace table is how programmers check a loop by hand. Do the first two rows together, then let learners fill in the rest in their books. Useful for the exit check and the test. Differentiation: learners who are confident trace while count < 5 (one fewer round) and explain the difference.',
    });
    L.code({
      title: 'A robot example: drive until the wall is close',
      label: '14_while_loops.py (part 2)', fontSize: 18,
      code: 'distance = 50           # cm to the wall\nwhile distance > 10:\n    print("Moving forward:", distance, "cm")\n    distance -= 10      # 10 cm closer\nprint("Obstacle close. Stop!")',
      output: 'Moving forward: 50 cm\nMoving forward: 40 cm\nMoving forward: 30 cm\nMoving forward: 20 cm\nObstacle close. Stop!',
      points: ['We do not say HOW MANY steps: the sensor decides', 'That is the job of a while loop', 'On a real robot, distance comes from the ultrasonic sensor each round'],
      notes: 'Book page 99: "while loops are useful when you do not know how many times to repeat, like checking a sensor continuously until a value is detected." Ask: how many times does the loop run if distance starts at 15? (Once.) At 5? (Zero times: the condition is False straight away.)',
    });

    /* ---------------- for ---------------- */
    L.divider({ title: 'for loops', sub: 'Repeat a SET number of times  |  20 minutes', notes: 'Book page 99: "Use a for loop when you already know how many times you want to repeat something."' });
    L.code({
      title: 'for with range()',
      label: '15_for_loops.py', fontSize: 22,
      code: 'for number in range(1, 6):\n    print(number)',
      output: '1\n2\n3\n4\n5',
      steps: [['The loop runs five times', 'from 1 to 5'], ['range(1, 6) gives 1, 2, 3, 4, 5', 'it stops BEFORE 6'], ['Each number is printed', 'one at a time']],
      tip: 'No count += 1 needed: the for loop moves number on by itself.',
      notes: 'Book pages 99 to 100, "What is happening?": 1) This loop runs five times, from 1 to 5. 2) range(1, 6) creates the list [1, 2, 3, 4, 5]. 3) Each number is printed one at a time. Compare with the while version: same output, fewer lines, and it cannot become an infinite loop by forgetting count += 1. "for loops are perfect for repeating a task a known number of times, such as moving forward 5 steps."',
    });
    L.table({
      title: 'range() in more detail',
      head: ['You write', 'Numbers you get', 'Robot use'], colW: [3.4, 3.6, 5.1], mono: [0, 1],
      rows: [
        ['range(5)', '0, 1, 2, 3, 4', 'Repeat 5 times (counting from 0)'],
        ['range(1, 6)', '1, 2, 3, 4, 5', 'Scans numbered 1 to 5'],
        ['range(0, 10, 2)', '0, 2, 4, 6, 8', 'Every second position'],
        ['range(5, 0, -1)', '5, 4, 3, 2, 1', 'Countdown before launch'],
      ],
      notes: 'range(start, stop, step): it starts at start, stops BEFORE stop, and moves by step. The most common mistake is off by one: range(1, 5) only gives 4 numbers. Ask: which range gives the scan numbers 1 to 10? (range(1, 11).) Optional: list(range(5)) shows the numbers.',
    });
    L.code({
      title: 'for can also go through a list',
      label: '15_for_loops.py (part 2)', fontSize: 19,
      code: 'readings = [22, 25, 31, 19]\nfor temperature in readings:\n    print("Temperature reading:", temperature)',
      output: 'Temperature reading: 22\nTemperature reading: 25\nTemperature reading: 31\nTemperature reading: 19',
      points: ['Link to Python 2: lists', 'temperature takes each value in turn', 'Add an if inside the loop to decide about each reading'],
      notes: 'The Teacher Manual says for loops iterate over sequences: lists, ranges and strings. Challenge: add an if inside the loop to print "Too hot!" for readings above 30. This combines Python 2, 3 and 4.',
    });
    L.cards({
      title: 'while or for? Choosing the right loop',
      cards: [
        { icon: 'loop', head: 'while', mono: true, sub: 'You do NOT know how many times', example: 'while distance > 10:', text: 'Keep going until a sensor or the user says stop. Checking a sensor continuously, waiting for an event.' },
        { icon: 'listOl', head: 'for', mono: true, sub: 'You DO know how many times', example: 'for step in range(5):', text: 'A fixed number of repeats, or every item in a list. Moving forward 5 steps, 5 scans, every reading.' },
      ],
      notes: 'Quick sort game: learners say "while" or "for" for each: follow a line until the end mark (while); take 10 photos (for); keep asking for commands until stop (while); check every shelf in a list (for); flash the LED 3 times (for); wait until the button is pressed (while).',
    });

    /* ---------------- Loop control ---------------- */
    L.divider({ title: 'Loop control', sub: 'break, continue, and infinite loops  |  15 minutes', notes: 'Book page 100: "Sometimes, you may want to change what happens inside a loop. Python gives you special tools for this."' });
    L.code({
      title: 'break: stop the loop immediately',
      label: '16_break_continue.py', fontSize: 19,
      code: 'while True:\n    command = input("Enter command: ")\n    if command == "stop":\n        break\n    print("Doing:", command)\nprint("Loop ended by break.")',
      output: 'Enter command: forward\nDoing: forward\nEnter command: stop\nLoop ended by break.',
      steps: [['while True repeats for ever', 'like the forever block'], ['break leaves the loop at once', 'when the condition is met'], ['The program carries on after the loop', 'with the next unindented line']],
      tip: 'In Python practice, type the commands in the Input box, one per line, ending with stop.',
      notes: 'Book page 100: "break: stop the loop immediately. Used when a condition is met and you want to exit the loop early." The loop continues for ever until the user types "stop". This is the pattern for Activity 5.11 (emergency stop). Note: in VS Code the user types each command in the terminal.',
    });
    L.code({
      title: 'continue: skip to the next round',
      label: '16_break_continue.py (part 2)', fontSize: 20,
      code: 'for num in range(10):\n    if num % 2 == 0:\n        continue\n    print(num)',
      output: '1\n3\n5\n7\n9',
      steps: [['% gives the remainder', '7 % 2 is 1; 8 % 2 is 0'], ['Even numbers: continue', 'the print is skipped'], ['The loop does not stop', 'it moves on to the next number']],
      tip: 'break leaves the loop. continue only skips the rest of THIS round.',
      notes: 'Book page 100: "continue: skip to the next loop step. Used when you want to skip the rest of the current loop and move to the next round. This will only print odd numbers, because even numbers are skipped." Remind learners of % (modulus) from Python 1 operators. Robot use: skip a faulty sensor reading, skip a shelf that is closed.',
    });
    L.rows({
      title: 'Avoiding infinite loops',
      rows: [
        { icon: 'warning', head: 'What it is', text: 'The condition never becomes False, so the loop runs for ever and the program never ends.', color: 'red' },
        { icon: 'bug', head: 'The book\'s problem example', text: 'counter = 0, then while counter < 5: print("Counting:", counter). counter is never increased.', color: 'red', mono: false },
        { icon: 'wrench', head: 'How to avoid it', text: 'Make sure something inside the loop changes the condition (counter += 1), or a break will be reached.' },
        { icon: 'stop', head: 'How to stop one', text: 'VS Code: Ctrl+C in the terminal. Python practice: press Stop (it also stops after 2000 lines of output).', color: 'gold' },
        { icon: 'robot', head: 'Why it matters on a robot', text: 'A robot stuck in a loop cannot react to anything else: it may never stop its motors.' },
      ],
      notes: 'Book page 100: "An infinite loop happens when the condition is never false, so the loop runs forever. Always make sure your loop has a way to stop, especially when working with robots." Demonstrate safely: uncomment the infinite loop at the bottom of 16_break_continue.py, run it, and stop it with Ctrl+C. Ask learners to fix it (add counter += 1 inside the loop). Teacher Manual Step 3 differentiation: "Suggest common pitfalls, such as infinite loops, and prompt learners to think about how to avoid them."',
    });

    /* ---------------- Nested loops ---------------- */
    L.divider({ title: 'Nested loops', sub: 'A loop inside a loop  |  15 minutes', notes: 'Book page 100: "A nested loop means placing one loop inside another. This is useful when a robot needs to repeat actions inside another repeating task, like scanning every square in a grid or testing different motor speeds."' });
    L.code({
      title: 'The basic structure',
      label: '17_nested_loops.py', fontSize: 19,
      code: 'for outer in range(3):\n    print("Outer loop:", outer)\n    for inner in range(2):\n        print("  Inner loop:", inner)',
      output: 'Outer loop: 0\n  Inner loop: 0\n  Inner loop: 1\nOuter loop: 1\n  Inner loop: 0\n  Inner loop: 1\nOuter loop: 2\n  Inner loop: 0\n  Inner loop: 1',
      steps: [['The outer loop runs first', '3 rounds'], ['The inner loop runs COMPLETELY', 'in every outer round'], ['Total inner rounds', '3 x 2 = 6']],
      notes: 'Book page 101: "The outer loop runs first, and inside it, the inner loop runs completely before the next outer loop begins." Like a clock: the minute hand goes all the way round for each step of the hour hand. Ask: how many lines does range(4) outer and range(3) inner print in the inner loop? (12.)',
    });
    L.table({
      title: 'Use cases in robotics',
      head: ['Scenario', 'What nested loops do'], colW: [5.2, 6.9],
      rows: [
        ['Scanning a 2D grid', 'Outer loop = rows, inner loop = columns'],
        ['Testing multiple sensor-motor combinations', 'Outer = sensors, inner = motor speeds'],
        ['Line-following with pattern detection', 'Outer = lines, inner = pattern on each line'],
      ],
      notes: 'Book page 101 table. Other examples learners might suggest: a cleaning robot covering a room in rows; a warehouse robot checking every shelf in every aisle; a 3D printer printing layer by layer, line by line.',
    });
    L.code({
      title: 'Example 1: a 3 x 3 grid scan',
      label: '17_nested_loops.py (Example 1)', fontSize: 19,
      code: 'for row in range(3):\n    for col in range(3):\n        print(f"Scanning cell at Row {row}, Column {col}")',
      output: 'Scanning cell at Row 0, Column 0\nScanning cell at Row 0, Column 1\nScanning cell at Row 0, Column 2\nScanning cell at Row 1, Column 0\n...\nScanning cell at Row 2, Column 2',
      points: ['9 cells: 3 rows x 3 columns', 'f-strings put values inside text: {row}', 'Row changes slowly; column changes fast'],
      notes: 'Book page 101, Example 1. The f before the quotes makes an f-string: anything in curly brackets is replaced by its value. Draw a 3 x 3 grid on the board and let a learner walk the order with a pointer.',
    });
    L.code({
      title: 'Example 2: sensor threshold + motor speed test',
      label: '17_nested_loops.py (Example 2)', fontSize: 14,
      code: 'sensor_thresholds = [10, 20, 30]\nmotor_speeds = [50, 100]\n\nfor threshold in sensor_thresholds:\n    for speed in motor_speeds:\n        print(f"Testing with sensor {threshold}",\n              f"and motor speed {speed}")',
      output: 'Testing with sensor 10 and motor speed 50\nTesting with sensor 10 and motor speed 100\nTesting with sensor 20 and motor speed 50\nTesting with sensor 20 and motor speed 100\nTesting with sensor 30 and motor speed 50\nTesting with sensor 30 and motor speed 100',
      points: ['Every combination: 3 x 2 = 6 tests', 'Loops over lists, not range()', 'Engineers test robots exactly like this'],
      notes: 'Book page 101, Example 2: "This lets the robot test every combination of sensor and motor setting." Link to engineering: tuning a line follower means trying combinations of sensor threshold and speed to find the best one.',
    });
    L.code({
      title: 'Example 3: nested while, wait until the path is clear',
      label: '17_nested_loops.py (Example 3)', fontSize: 15,
      code: 'obstacles = [[True, False], [False, False]]   # 2 x 2 grid\nrow = 0\nwhile row < len(obstacles):\n    col = 0\n    while col < len(obstacles[row]):\n        if obstacles[row][col]:\n            print(f"Obstacle at ({row},{col})! Waiting...")\n        else:\n            print(f"Path clear at ({row},{col}). Proceed.")\n        col += 1\n    row += 1',
      output: 'Obstacle at (0,0)! Waiting...\nPath clear at (0,1). Proceed.\nPath clear at (1,0). Proceed.\nPath clear at (1,1). Proceed.',
      points: ['A list of lists: obstacles[row][col]', 'col = 0 must reset inside the outer loop', 'Two += 1 lines: one for each loop'],
      notes: 'Book page 102, Example 3: "This program simulates a robot checking every square and waiting if it finds an obstacle." Note: the book\'s printed indentation is broken (a typesetting error); the version on the slide and in the starter file is correct. Ask: what happens if col = 0 is moved above the outer loop? (Only row 0 is checked, because col stays at 2.)',
    });
    L.rows({
      title: 'Tips when using nested loops',
      rows: [
        { icon: 'layers', head: 'Keep loops short and simple', text: 'No more than 2 to 3 layers deep.' },
        { icon: 'tag', head: 'Use clear variable names', text: 'row, col, speed, threshold: not i, j, k.', color: 'gold' },
        { icon: 'puzzle', head: 'Use functions if things get long or messy', text: 'Functions are next: Focal Area 3.' },
        { icon: 'stop', head: 'break and continue only affect the CURRENT loop', text: 'A break in the inner loop does not stop the outer loop. Use a flag (emergency = True) and break again outside.', color: 'red' },
      ],
      notes: 'Book page 102 tips. The fourth tip ("If you use break or continue, remember they only affect the current loop, not both loops") matters for the practical assignment: the patrol robot must stop BOTH loops on smoke. Teacher Manual note: "Be careful with break or continue: they only affect the current loop unless clearly managed."',
    });
    L.rows({
      title: 'Why decisions and loops matter in robotics',
      rows: [
        { icon: 'branch', head: 'Control flow', text: 'How a robot makes decisions and repeats actions. It lets the robot behave on its own without being told what to do every second.' },
        { icon: 'eye', head: 'if statements: decide from sensors', text: '"If the robot sees an obstacle, stop."  "If the line is on the left, turn left."', color: 'gold' },
        { icon: 'loop', head: 'Loops: do things over and over', text: 'Checking sensors continuously; following a line on the ground; repeating movements like moving forward five times.' },
        { icon: 'bug', head: 'break, continue and debugging', text: 'Stop loops at the right time, skip a step, and find and fix errors when something goes wrong.', color: 'gold' },
      ],
      notes: 'Book page 103, "Why conditional statements and loops matter in robotics". Teacher Manual practical relevance: "Control flow is the backbone of autonomous behaviour." Ask learners to describe a line-following robot program in words using "repeat" and "if".',
    });

    /* ---------------- Activities ---------------- */
    L.divider({ title: 'The Robotic Control Logic Challenge', sub: 'Activities 5.10, 5.11 and 5.12  |  35 minutes', notes: 'Teacher Manual learning task: "Develop a Python script that guides a simulated robot through a series of actions based on environmental conditions and repetitive routines." Sub-tasks: temperature-based movement (done in Python 3 as Activity 5.9), repetitive scanning routine (5.10), emergency stop sequence (5.11). Activity 5.12 puts it all together.' });
    L.activity({
      title: 'Activity 5.10: repetitive scanning routine',
      intro: 'Open 18_scanning_routine.py',
      tasks: ['Use a for loop to repeat the scan five times', 'Each scan prints: Performing scan operation... [scan number]', 'If the scan number is even, use continue to skip the detailed analysis', 'Challenge: add a short pause between scans with time.sleep(1)'],
      timer: '10 minutes, in pairs',
      code: 'import time\n\nfor scan_number in range(1, 6):\n    print("Performing scan operation...", scan_number)\n    if scan_number % 2 == 0:\n        print("Skipping detailed analysis for this scan.")\n        continue\n    print("Detailed analysis complete for scan", scan_number)\n    time.sleep(1)',
      label: 'one answer (show after 7 minutes)', codeSize: 14,
      output: 'Performing scan operation... 1\nDetailed analysis complete for scan 1\nPerforming scan operation... 2\nSkipping detailed analysis for this scan.\n...',
      notes: 'Book page 103, Activity 5.10; Teacher Manual sub-task 2 (the TM wording prints "Skipping detailed analysis for this scan." on even scans). Hint from the book: if scan_number % 2 == 0: continue. Challenge: import time at the top, then time.sleep(1). Common errors: range(5) gives scans 0 to 4, so scan 0 counts as even; use range(1, 6). Teacher Manual Step 3 differentiation: provide working examples of simple loops for reference; challenge advanced learners with the time delay.',
    });
    L.activity({
      title: 'Activity 5.11: emergency stop feature',
      intro: 'Open 19_emergency_stop.py',
      tasks: ['Create a loop that keeps asking: Enter command:', 'If the user types stop, print: Emergency stop initiated. Robot shutting down. and break', 'Any other command: Command received: [command]. Robot continues operation.', 'Challenge: count the commands before stopping', 'Bonus: a final message, or save a log file'],
      timer: '10 minutes, in pairs',
      code: 'count = 0\nwhile True:\n    command = input("Enter command: ")\n    if command == "stop":\n        print("Emergency stop initiated.",\n              "Robot shutting down.")\n        break\n    count += 1\n    print(f"Command received: {command}.",\n          "Robot continues operation.")\nprint("Commands before stopping:", count)',
      label: 'one answer with the challenge', codeSize: 13,
      footnote: 'Bonus: with open("robot_log.txt", "w") as file:  file.write("Log goes here...")',
      notes: 'Book page 104, Activity 5.11; Teacher Manual sub-task 3. Support: "Check that your loop does not run forever by using a break at the right time." Challenge (TM Step 3): implement a counter within the while loop. Bonus: save the commands to robot_log.txt; the model answer in the answers folder collects them in a list and writes them with "\\n".join(log). In Python practice, the Input box needs one command per line, ending with stop; if stop is missing, Python reports that the program asked for more input.',
    });
    L.rows({
      title: 'Activity 5.12: the lab monitoring robot (scenario)',
      rows: [
        { icon: 'thermometer', head: 'The scenario', text: 'A robot monitors environmental conditions in a lab. It performs a series of temperature scans and responds to each reading.' },
        { icon: 'clipboard', head: '1. Temperature message', text: 'After each scan, display a message based on the reading, e.g. "Temperature is safe" or "Warning: High temperature".', color: 'gold' },
        { icon: 'loop', head: '2. Scan loop', text: '5 scans in total. Skip the even-numbered scans (2 and 4) to conserve energy. Use a loop and conditional logic.' },
        { icon: 'stop', head: '3. Emergency stop', text: 'A condition that simulates an emergency (a button press or a specific sensor value) exits the loop immediately.', color: 'red' },
        { icon: 'check', head: '4. Loop control', text: 'All loops stop when expected: after the scan sequence or after an emergency stop.', color: 'gold' },
      ],
      notes: 'Book pages 104 to 105, Activity 5.12 "Writing a code for a scenario: test and troubleshoot". Read the scenario aloud. Ask learners to name which Python tool each requirement needs: 1) if-else; 2) for with range(1, 6) and continue; 3) if with break; 4) the for loop ends by itself, break ends it early.',
    });
    L.activity({
      title: 'Activity 5.12: write and test the program',
      intro: 'Open 20_lab_monitor.py and fill in the ___ parts',
      tasks: ['5 scans: for scan in range(1, 6)', 'Even scan? print a message and continue', 'Ask for the reading; E means emergency: break', 'Above 30: Warning: High temperature', 'Otherwise: Temperature is safe', 'Test it with the checklist (next slide)'],
      timer: '15 minutes, finish at home',
      code: 'SAFE_LIMIT = 30\n\nfor scan in range(1, ___):\n    if ___:\n        print(f"Scan {scan} skipped to save energy")\n        continue\n    reading = input(f"Scan {scan} temperature (E = emergency): ")\n    if reading == "E":\n        print("EMERGENCY STOP! Scanning stopped.")\n        ___\n    temperature = float(reading)\n    if temperature > SAFE_LIMIT:\n        print(f"{temperature} C: Warning: High temperature")\n    else:\n        print(f"{temperature} C: Temperature is safe")\nprint("Lab monitoring finished.")',
      label: '20_lab_monitor.py (skeleton)', codeSize: 12,
      notes: 'Teacher Manual Step 2 differentiation: "Offer a skeleton code structure with placeholders for learners requiring additional support." Confident learners start from a blank file instead. Answers: 6; scan % 2 == 0; break. Extension for confident learners: a third message for readings below 15 ("Too cold"), or count how many warnings there were. Model answer: teaching/python-4/answers/20_lab_monitor.py (teacher only).',
    });
    L.table({
      title: 'Activity 5.12: test it with a checklist',
      head: ['Feature', 'Did it work?', 'Notes / comments'], colW: [4.0, 1.6, 1.7],
      rows: [['Temperature message appears correctly', '', ''], ['5 scans run, even scans are skipped', '', ''], ['Emergency stop ends the loop', '', ''], ['All loops stop when expected', '', '']],
      side: { heading: 'Then', text: 'Ask a partner to test your code too. Help each other fix bugs.\n\nTest inputs to try:\n28, 35, 24 (no emergency)\n31, E (emergency on scan 3)\nE (emergency on scan 1)\n30 (exactly the limit)' },
      notes: 'Book page 105, task 1: "Copy the table on to paper or in your notebook, adding the detail in the second and third columns." Teacher Manual Step 4: run the script many times with varied inputs so that every path is tested; provide a simple checklist of test cases; encourage peer review; offer resources for common Python error messages. Boundary case: 30 should be "safe" with > 30; ask learners whether it should be.',
    });
    L.rows({
      title: 'Activity 5.12: show how it works, then reflect',
      rows: [
        { icon: 'play', head: 'Show your teacher or group', text: 'a. Run the code live and talk through it;  b. record a video with your voice explaining;  or c. write a short paragraph on how your code decides and repeats.' },
        { icon: 'lightbulb', head: 'Be sure to mention', text: 'What happens when different temperatures are entered; what the robot does in each scan; how the emergency stop works.', color: 'gold' },
        { icon: 'users', head: 'Reflection: answer ONE in your group', text: 'Which part was easiest for you, and why?  Which part challenged you most, and how did you overcome it?  How do real robots use similar logic?' },
      ],
      notes: 'Book page 105. Teacher Manual Step 5: "Allow for various modes of demonstration, such as live execution with verbal explanation, or a pre-recorded video with voice-over commentary. For learners who may experience communication difficulties, offer the option of a written explanation." Demonstrations can happen at the start of next lesson.',
    });
    L.rows({
      title: 'Errors you will meet today',
      rows: [
        { icon: 'bug', head: 'The program never ends', text: 'An infinite loop: nothing changes the condition. Add count += 1, or a break. Stop it with Ctrl+C or the Stop button.', color: 'red' },
        { icon: 'bug', head: 'One repeat too few (off by one)', text: 'range(1, 5) gives only 4 numbers. The stop value is NOT included: use range(1, 6) for 1 to 5.', color: 'red' },
        { icon: 'bug', head: 'IndentationError, or the wrong lines repeat', text: 'Lines inside the loop are indented 4 spaces; the line after the loop is not.', color: 'red' },
        { icon: 'bug', head: 'EOFError in Python practice', text: 'The program asked for more input than you typed. Add more lines in the Input box, ending with stop.', color: 'red' },
      ],
      notes: 'Keep this slide up while learners work. Habit from Python 3: read the last line of the error, go to the line number, fix one thing, run again.',
    });

    /* ---------------- Key assessment ---------------- */
    L.rows({
      title: 'Case study: a line follower that does not give up',
      rows: [
        { icon: 'route', head: 'The robot', text: 'One sensor: sensor_value 0 = on the line, 1 = off the line. Today it stops as soon as it loses the line.' },
        { icon: 'search', head: 'New requirement: a search pattern', text: 'Off the line: turn_left() and check; still off: turn_right() and check. One left-right pair is one search attempt.', color: 'gold' },
        { icon: 'loop', head: 'At most 3 attempts', text: 'Repeat the search attempt up to 3 times. Stop searching as soon as the line is found.' },
        { icon: 'stop', head: 'Give up safely', text: 'After 3 failed attempts: report_line_lost() and halt_operation().', color: 'red' },
      ],
      notes: 'Teacher Manual Key Assessment Level 4 (suggested mode: case study), "Enhancing robot line-following resilience", 25 marks: code modification proposal (10), justification of control structures (10: why a for loop with a maximum of 3, why break when the line is found), testing strategy (5). It is the assignment "Python 4 key assessment: line-following case study" on the class site. Discuss the plan briefly in class: which loop for the attempts? (for attempt in range(3), because the maximum is known.) Where is break? (When the sensor reads 0.) Learners write it up at home.',
    });

    /* ---------------- Wrap up ---------------- */
    L.divider({ title: 'Wrap up', sub: 'Exit check and summary  |  5 minutes' });
    L.quiz({
      questions: [
        'When should you use a while loop instead of a for loop?',
        'Which numbers does range(1, 6) give?',
        'What is the difference between break and continue?',
        'count = 0; while count < 5: print(count). What goes wrong, and how do you fix it?',
        'An outer loop runs 3 times and the inner loop runs 4 times. How many times does the inner code run?',
      ],
      notes: 'Answers: 1) When you do not know how many times to repeat, e.g. until a sensor detects something. 2) 1, 2, 3, 4, 5. 3) break leaves the loop completely; continue skips the rest of the current round and goes on to the next. 4) count never changes, so it is an infinite loop; add count += 1 inside the loop. 5) 12. Ready-made test on the class site: "Python 4 check: loops".',
    });
    L.summary({
      points: ['while repeats while a condition is True', 'for repeats a set number of times: range(start, stop)', 'break stops a loop; continue skips one round', 'Every loop needs a way to stop', 'Nested loops: the inner loop runs fully each time'],
      homework: 'finish Activity 5.12 and its test checklist, and be ready to demonstrate it. Practical: the patrol robot. Read pages 106 to 110 (functions).',
      notes: 'Assignments on the class site: "Python 4 practical: the warehouse patrol robot" (20 marks) and "Python 4 key assessment: line-following case study" (25 marks). Next lesson: Focal Area 3, functions and their role in robotics programming (Activity 5.13).',
    });
  },
};
