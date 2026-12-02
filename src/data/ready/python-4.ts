/** STEM 3, unit 3.3.2 (Section 5, Focal Area 2): Python 4, repeating actions with while and for loops. */
import { build, mcq, num, short, type ReadyAssignment, type ReadyLesson, type ReadyTest } from './types';

const T = '/teaching/python-4';
const DECK = `${T}/Python-4-Loops.pptx`;
const ZIP = `${T}/python-4-starter-files.zip`;

export const lesson: ReadyLesson = {
  key: 'python-4',
  title: 'Python for robots 4: repeating actions with loops',
  summary: 'Repeat actions with while and for loops, control them with break and continue, avoid infinite loops, use nested loops, then build and test a lab monitoring robot (Activities 5.10 to 5.12). Double period (2 hours) in VS Code.',
  year: 3,
  unitId: 'u3-3-2',
  topicId: 6,
  materials: [
    { unitId: 'u3-3-2', year: 3, title: 'Python 4 slides: repeating actions with loops', description: 'PowerPoint', kind: 'file', url: DECK, fileName: 'Python-4-Loops.pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', audience: 'learners', published: true },
    { unitId: 'u3-3-2', year: 3, title: 'Python 4 starter files for VS Code', description: 'Unzip, then File > Open Folder in VS Code', kind: 'file', url: ZIP, fileName: 'python-4-starter-files.zip', mime: 'application/zip', audience: 'learners', published: true },
  ],
  blocks: [
    { type: 'text', md: `# Today's mission
Last lesson your robot learned to **decide**. But it decided only once, then the program ended. A real robot checks its sensors again and again, follows a line all the way, and keeps going until it is told to stop. Today you make it **repeat**.

By the end you will be able to:
- repeat code with a \`while\` loop
- repeat code a set number of times with \`for\` and \`range()\`
- stop a loop with \`break\` and skip a round with \`continue\`
- spot and avoid infinite loops
- use nested loops to scan a grid or test every combination
- test a full robot program with a checklist

**You need:** VS Code (or Python practice on this site). Book: Robotics for SHS Year 3, Section 5, pages 98 to 105.` },
    { type: 'link', label: 'View the slides', url: DECK },
    { type: 'link', label: 'Download the VS Code starter files (.zip)', url: ZIP },
    { type: 'link', label: 'No VS Code? Open Python practice', url: '/python?example=while-loops' },

    { type: 'text', md: `## 1. You have used loops before
In Year 1 you used loop blocks such as **forever**, **repeat until** and **wait until**.` },
    { type: 'image', url: `${T}/fig510.jpg`, caption: 'Figure 5.10: looping constructs in block programming (Robotics for SHS Year 3, page 99)', alt: 'Three Scratch-style loop blocks: forever, repeat until, and wait until' },
    { type: 'text', md: `Python has two main kinds of loop: **while** and **for**. They follow the same rules as \`if\`: the first line ends with a colon, and the lines that repeat are indented.

| Year 1 block | Python | Robot example |
|---|---|---|
| forever | \`while True:\` | Keep following the line for ever |
| repeat 10 | \`for i in range(10):\` | Move forward 10 steps |
| repeat until obstacle | \`while not obstacle:\` | Drive until something is in the way |
| wait until button pressed | \`while not button_pressed:\` | Do nothing until the start button |
| (no block) | \`break\` / \`continue\` | Stop the loop early / skip one round |` },

    { type: 'text', md: `## 2. while loops: repeat WHILE a condition is True
Use a while loop when you want the robot to keep repeating an action until something changes, for example until a sensor detects something.
\`\`\`
count = 1
while count <= 5:
    print(count)
    count += 1
\`\`\`
Output: **1 2 3 4 5**, one per line.

What is happening?
1. The program starts with \`count = 1\`.
2. It prints the number and then adds 1 (\`count += 1\` means \`count = count + 1\`).
3. This continues until count is more than 5.
4. The loop then stops.

**Trace table:** programmers check a loop by hand like this.

| Round | count at the start | count <= 5 ? | Printed | count after += 1 |
|---|---|---|---|---|
| 1 | 1 | True | 1 | 2 |
| 2 | 2 | True | 2 | 3 |
| 3 | 3 | True | 3 | 4 |
| 4 | 4 | True | 4 | 5 |
| 5 | 5 | True | 5 | 6 |
| (end) | 6 | False: loop stops | nothing | |

**A robot example:** drive until the wall is close. We do not say how many steps; the sensor decides.
\`\`\`
distance = 50           # cm to the wall
while distance > 10:
    print("Moving forward:", distance, "cm")
    distance -= 10      # 10 cm closer
print("Obstacle close. Stop!")
\`\`\`` },
    { type: 'link', label: 'Try while loops in Python practice', url: '/python?example=while-loops' },
    { type: 'check', question: 'n = 3\nwhile n > 0:\n    print(n)\n    n -= 1\nHow many numbers are printed?', options: ['2', '3', '4', 'It never stops'], correct: 1, explanation: 'It prints 3, 2 and 1. Then n is 0, so n > 0 is False and the loop stops.' },

    { type: 'text', md: `## 3. for loops: repeat a SET number of times
Use a for loop when you already know how many times to repeat something, such as moving forward 5 steps.
\`\`\`
for number in range(1, 6):
    print(number)
\`\`\`
What is happening?
1. This loop runs five times, from 1 to 5.
2. \`range(1, 6)\` creates the numbers 1, 2, 3, 4, 5. It stops **before** 6.
3. Each number is printed one at a time.

No \`count += 1\` is needed: the for loop moves on by itself.

| You write | Numbers you get | Robot use |
|---|---|---|
| \`range(5)\` | 0, 1, 2, 3, 4 | Repeat 5 times (counting from 0) |
| \`range(1, 6)\` | 1, 2, 3, 4, 5 | Scans numbered 1 to 5 |
| \`range(0, 10, 2)\` | 0, 2, 4, 6, 8 | Every second position |
| \`range(5, 0, -1)\` | 5, 4, 3, 2, 1 | Countdown before launch |

A for loop can also go through a **list** (Python 2):
\`\`\`
readings = [22, 25, 31, 19]
for temperature in readings:
    print("Temperature reading:", temperature)
\`\`\`

**while or for?**
- **while:** you do NOT know how many times. Keep going until a sensor or the user says stop.
- **for:** you DO know how many times, or you want every item in a list.` },
    { type: 'link', label: 'Try for loops in Python practice', url: '/python?example=for-loops' },
    { type: 'check', question: 'Which numbers does range(1, 6) give?', options: ['1, 2, 3, 4, 5, 6', '1, 2, 3, 4, 5', '0, 1, 2, 3, 4, 5', '2, 3, 4, 5, 6'], correct: 1, explanation: 'range(start, stop) starts at start and stops BEFORE stop.' },
    { type: 'check', question: 'A robot must keep moving until its bump sensor is pressed. Which loop fits best?', options: ['for step in range(10):', 'while not bumped:', 'for reading in readings:', 'No loop is needed'], correct: 1, explanation: 'We do not know how many steps it will take, so a while loop that checks the sensor is best.' },

    { type: 'text', md: `## 4. Loop control: break and continue
**break: stop the loop immediately.** Used when a condition is met and you want to leave the loop early.
\`\`\`
while True:
    command = input("Enter command: ")
    if command == "stop":
        break
    print("Doing:", command)
print("Loop ended by break.")
\`\`\`
The loop continues for ever until the user types **stop**. In Python practice, type the commands in the **Input** box, one per line, ending with stop.

**continue: skip to the next round.** Used when you want to skip the rest of this round and move on to the next one.
\`\`\`
for num in range(10):
    if num % 2 == 0:
        continue
    print(num)
\`\`\`
This only prints odd numbers (1, 3, 5, 7, 9), because even numbers are skipped. \`%\` gives the remainder: an even number has remainder 0 when divided by 2.

**break leaves the loop. continue only skips the rest of THIS round.**

## 5. Avoiding infinite loops
An infinite loop happens when the condition never becomes False, so the loop runs for ever.
\`\`\`
counter = 0
while counter < 5:
    print("Counting:", counter)
    # counter is never increased, so the loop never ends
\`\`\`
- **Avoid it:** make sure something inside the loop changes the condition (\`counter += 1\`), or that a \`break\` will be reached.
- **Stop it:** in VS Code press **Ctrl+C** in the terminal. In Python practice press **Stop** (it also stops by itself after 2000 lines of output).
- **Why it matters:** a robot stuck in a loop cannot react to anything else. Always make sure your loop has a way to stop, especially when working with robots.` },
    { type: 'link', label: 'Try break and continue in Python practice', url: '/python?example=break-continue' },
    { type: 'check', question: 'for i in range(1, 6):\n    if i == 3:\n        break\n    print(i)\nWhat is printed?', options: ['1 2', '1 2 3', '1 2 4 5', '1 2 3 4 5'], correct: 0, explanation: 'When i is 3, break leaves the loop before the print, so only 1 and 2 are printed.' },
    { type: 'check', question: 'for i in range(1, 6):\n    if i == 3:\n        continue\n    print(i)\nWhat is printed?', options: ['1 2', '1 2 3', '1 2 4 5', '3'], correct: 2, explanation: 'continue skips the print for 3 only, then the loop carries on with 4 and 5.' },

    { type: 'text', md: `## 6. Nested loops: a loop inside a loop
A nested loop is useful when a robot needs to repeat actions inside another repeating task, like scanning every square in a grid or testing different motor speeds.
\`\`\`
for outer in range(3):
    print("Outer loop:", outer)
    for inner in range(2):
        print("  Inner loop:", inner)
\`\`\`
The outer loop runs first, and inside it, **the inner loop runs completely** before the next outer round begins: 3 x 2 = 6 inner rounds.

| Scenario | What nested loops do |
|---|---|
| Scanning a 2D grid | Outer loop = rows, inner loop = columns |
| Testing multiple sensor-motor combinations | Outer = sensors, inner = motor speeds |
| Line-following with pattern detection | Outer = lines, inner = pattern on each line |

**Example 1: a 3 x 3 grid scan**
\`\`\`
for row in range(3):
    for col in range(3):
        print(f"Scanning cell at Row {row}, Column {col}")
\`\`\`
The \`f\` before the quotes makes an f-string: values in curly brackets are put into the text.

**Example 2: sensor threshold + motor speed test.** This lets the robot test every combination.
\`\`\`
sensor_thresholds = [10, 20, 30]
motor_speeds = [50, 100]
for threshold in sensor_thresholds:
    for speed in motor_speeds:
        print(f"Testing with sensor {threshold} and motor speed {speed}")
\`\`\`

**Example 3: nested while loops, wait until the path is clear.** The robot checks every square and waits if it finds an obstacle.
\`\`\`
obstacles = [[True, False], [False, False]]   # 2 x 2 grid
row = 0
while row < len(obstacles):
    col = 0
    while col < len(obstacles[row]):
        if obstacles[row][col]:
            print(f"Obstacle at ({row},{col})! Waiting...")
        else:
            print(f"Path clear at ({row},{col}). Proceed.")
        col += 1
    row += 1
\`\`\`

**Tips when using nested loops**
1. Keep loops short and simple (no more than 2 to 3 layers deep).
2. Use clear variable names, like row, col and speed.
3. Use functions if things get too long or messy (next lesson).
4. \`break\` and \`continue\` only affect the **current** loop, not both loops.` },
    { type: 'link', label: 'Try nested loops in Python practice', url: '/python?example=nested-loops' },
    { type: 'check', question: 'An outer loop runs 3 times and the inner loop runs 4 times each time. How many times does the code inside the inner loop run?', options: ['7', '4', '12', '3'], correct: 2, explanation: 'The inner loop runs completely in every outer round: 3 x 4 = 12.' },

    { type: 'text', md: `## 7. Why decisions and loops matter in robotics
How a robot makes decisions and repeats actions is called **control flow**. It lets the robot behave on its own without being told what to do every second.
- Use **if** statements to decide from sensors: "If the robot sees an obstacle, stop." "If the line is on the left, turn left."
- Use **loops** to do things over and over: checking sensors continuously, following a line on the ground, moving forward five times.
- Use **break** to stop a loop at the right time and **continue** to skip a step. These skills make robot programs smart, clear and efficient, and easier to debug.` },

    { type: 'text', md: `## 8. Activity 5.10: repetitive scanning routine (pairs, 10 minutes)
1. Use a **for** loop to repeat the scan five times.
2. For each scan, print: **Performing scan operation... [scan number]**
3. Use **continue** to skip the detailed analysis if the scan number is even. Hint:
\`\`\`
if scan_number % 2 == 0:
    continue
\`\`\`
**Challenge:** add a short pause between scans to make it more realistic: \`import time\` at the top, then \`time.sleep(1)\` inside the loop.` },
    { type: 'link', label: 'Activity 5.10 in Python practice', url: '/python?example=scanning' },

    { type: 'text', md: `## 9. Activity 5.11: emergency stop feature (pairs, 10 minutes)
1. Create a loop that keeps asking: **Enter command:**
2. If the user types **stop**, print: **Emergency stop initiated. Robot shutting down.** and break the loop.
3. For any other command, print: **Command received: [command]. Robot continues operation.**

Check that your loop does not run for ever: break at the right time.

**Challenge:** count how many commands the robot receives before stopping.

**Bonus (optional):** add a final message, \`print("Robot routine completed. Awaiting next mission.")\`, or save a log of commands to a text file:
\`\`\`
with open("robot_log.txt", "w") as file:
    file.write("Log goes here...")
\`\`\`` },
    { type: 'link', label: 'Activity 5.11 in Python practice (commands already in the Input box)', url: '/python?example=emergency-stop' },

    { type: 'text', md: `## 10. Activity 5.12: the lab monitoring robot (test and troubleshoot)
**Scenario:** you are programming a robot to monitor environmental conditions in a lab. The robot performs a series of temperature scans and responds to each reading. To conserve energy it skips some scans, and it must shut down instantly if an emergency is detected.

Your program must have:
1. **Temperature message:** after each scan, display a message based on the reading, for example "Temperature is safe" or "Warning: High temperature".
2. **Scan loop:** 5 scans in total. Skip the even-numbered scans (2 and 4). Use a loop and conditional logic.
3. **Emergency stop:** a condition that simulates an emergency (a button press or a specific sensor value). If triggered, the robot exits the loop immediately and stops scanning.
4. **Loop control:** all loops stop when expected, after the scan sequence or after an emergency stop.

The starter file 20_lab_monitor.py has a skeleton: fill in the three ___ gaps. Confident? Start from a blank file instead.

**Test it.** Copy this checklist into your notebook and fill in the last two columns:

| Feature | Did it work? | Notes / comments |
|---|---|---|
| Temperature message appears correctly | | |
| 5 scans run, even scans are skipped | | |
| Emergency stop ends the loop | | |
| All loops stop when expected | | |

Test inputs to try: 28, 35, 24 (no emergency); 31 then E (emergency on scan 3); E (emergency on scan 1); 30 (exactly the limit).

Then ask a partner to test your code too, and help each other fix bugs.

**Show how it works:** run the code live and talk through it, record a video with your voice explaining, or write a short paragraph on how your code makes decisions and repeats tasks. Mention what happens with different temperatures, what the robot does in each scan, and how the emergency stop works.

**Reflection (answer one in your group):** Which part was easiest for you, and why? Which part challenged you most, and how did you overcome it? How do real robots use similar logic?` },
    { type: 'link', label: 'Activity 5.12 in Python practice', url: '/python?example=lab-monitor' },

    { type: 'text', md: `## Errors you will meet today
- **The program never ends:** an infinite loop. Something must change the condition, or a break must be reached.
- **One repeat too few (off by one):** \`range(1, 5)\` gives only 4 numbers. Use \`range(1, 6)\` for 1 to 5.
- **IndentationError, or the wrong lines repeat:** lines inside the loop are indented 4 spaces; the line after the loop is not.
- **EOFError in Python practice:** the program asked for more input than you typed. Add more lines in the Input box.

## Summary
- \`while\` repeats while a condition is True; use it when you do not know how many times.
- \`for\` repeats a set number of times: \`range(start, stop)\` stops before stop.
- \`break\` stops a loop; \`continue\` skips the rest of one round.
- Every loop needs a way to stop.
- In nested loops, the inner loop runs completely for every round of the outer loop.

**Homework:** finish Activity 5.12 and its checklist, and be ready to demonstrate it. Do the practical: the warehouse patrol robot (see Classwork). Read pages 106 to 110 (functions) for next lesson.` },
  ],
};

const check = build([
  mcq('When is a while loop a better choice than a for loop?', ['When you know exactly how many times to repeat', 'When you do not know how many times, e.g. until a sensor detects something', 'When you want to go through every item in a list', 'Never: they are the same'], 1, 'A while loop keeps going until its condition becomes False, so it suits "repeat until something happens".'),
  mcq('Which numbers does range(2, 6) give?', ['2, 3, 4, 5, 6', '2, 3, 4, 5', '3, 4, 5, 6', '0, 1, 2, 3, 4, 5'], 1, 'range(start, stop) starts at start and stops BEFORE stop.'),
  num('count = 1\nwhile count <= 5:\n    count += 1\nWhat is the value of count after the loop?', 6, 'The loop stops the first time count <= 5 is False, which is when count is 6.'),
  num('total = 0\nfor n in range(1, 5):\n    total += n\nWhat is total at the end?', 10, 'range(1, 5) gives 1, 2, 3, 4. 1 + 2 + 3 + 4 = 10.'),
  mcq('for i in range(1, 6):\n    if i == 4:\n        break\n    print(i)\nWhat is printed?', ['1 2 3', '1 2 3 4', '1 2 3 5', '4'], 0, 'When i is 4, break leaves the loop before the print.'),
  mcq('for i in range(1, 6):\n    if i % 2 == 0:\n        continue\n    print(i)\nWhat is printed?', ['2 4', '1 3 5', '1 2 3 4 5', '1'], 1, 'Even numbers have remainder 0, so continue skips their print. Only 1, 3 and 5 are printed.'),
  mcq('counter = 0\nwhile counter < 5:\n    print("Counting:", counter)\nWhat is wrong with this code?', ['range() is missing', 'counter never changes, so the loop never ends', 'while loops cannot print', 'Nothing: it prints 0 to 4'], 1, 'Nothing inside the loop changes counter, so counter < 5 stays True for ever: an infinite loop. Add counter += 1.'),
  num('for row in range(3):\n    for col in range(4):\n        print(row, col)\nHow many lines are printed?', 12, 'The inner loop runs 4 times for each of the 3 outer rounds: 3 x 4 = 12.'),
  mcq('A break inside the INNER loop of a nested loop:', ['Stops both loops', 'Stops only the inner loop; the outer loop carries on', 'Stops only the outer loop', 'Causes an error'], 1, 'break and continue only affect the loop they are in.'),
  mcq('Which loop is best for "flash the LED exactly 3 times"?', ['while True:', 'for i in range(3):', 'while not done:', 'if i < 3:'], 1, 'You know the number of repeats, so use for with range(3). An if does not repeat.'),
  short('Write a Python program for a robot that asks "Enter command: " again and again. If the user types stop, it prints "Robot stopped." and ends the loop. For any other command it prints "Doing: " followed by the command.',
    '1 mark each (5 marks): a loop that repeats (while True: or similar); input("Enter command: ") inside the loop; if command == "stop": with print("Robot stopped."); break inside that if; else (or after the if) print("Doing:", command). Accept equivalent correct code.\nwhile True:\n    command = input("Enter command: ")\n    if command == "stop":\n        print("Robot stopped.")\n        break\n    print("Doing:", command)', 5),
  short('A cleaning robot must clean a room that is 4 rows by 5 columns of floor tiles. Explain how nested loops would control it: what each loop does, how many tiles are cleaned in total, and how you would make it skip tiles marked as "wet".',
    'Up to 5 marks: outer loop goes through the rows (1); inner loop goes through the columns / tiles in each row (1); 4 x 5 = 20 tiles in total (1); use an if inside the inner loop to check whether a tile is wet (1) and continue to skip it (1). Accept a code answer: for row in range(4): for col in range(5): if wet: continue; clean.', 5),
]);

export const test: ReadyTest = {
  key: 'python-4-check',
  lessonKey: 'python-4',
  year: 3,
  unitId: 'u3-3-2',
  title: 'Python 4 check: loops',
  when: 'Straight after the Python 4 lesson. 10 auto-marked questions and 2 written answers you mark (20 marks, 30 minutes).',
  instructions: 'Answer every question on your own.\nQuestions 1 to 10 are marked automatically.\nQuestions 11 and 12 are written answers your teacher will mark.\nYou may not use VS Code or the Python practice page during this test.',
  timeLimitMin: 30,
  showResults: 'teacher',
  portfolioSection: 'tests',
  ...check,
};

export const practical: ReadyAssignment = {
  key: 'python-4-patrol',
  lessonKey: 'python-4',
  year: 3,
  unitId: 'u3-3-2',
  title: 'Python 4 practical: the warehouse patrol robot',
  when: 'After the Python 4 lesson. Uses nested loops, break, continue and a while loop (20 marks).',
  maxMarks: 20,
  allowText: true,
  allowFiles: true,
  portfolioSection: 'assignments',
  instructions: `Write patrol_robot.py for a robot that checks the shelves in a warehouse. Work on your own.
Write it in Python practice and press Hand in (type your test answers in the Input box, one per line), or upload your .py file from VS Code with screenshots of two different runs.

1. The patrol
- The warehouse has 3 rows with 4 shelves in each row: use nested for loops
- At each shelf, ask what the sensor sees: ok, empty, smoke or skip
- Each shelf check uses 5% of the battery (start at 100)

2. Decisions inside the loops
- skip: print that the shelf was skipped and use continue
- empty: print a restock message and count it as an alert
- ok: print that the shelf is fine
- smoke: print an emergency message and stop the WHOLE patrol at once. Remember that break only leaves the inner loop: use a variable such as emergency = True and break again in the outer loop

3. After each row
- If the battery is below 50, print a low battery message and stop the patrol

4. After the patrol
- Print the battery level and the number of restock alerts
- Use a while loop to charge the battery back to 100 in steps of 10, printing each step

5. Test it
- Run it at least twice: once with no smoke, once with smoke in row 2

Marking (20 marks)
- Nested for loops cover 3 rows and 4 shelves with correct range() values (4)
- continue skips a shelf correctly (2)
- Restock alerts counted and battery reduced each check (3)
- Smoke stops BOTH loops straight away (4)
- Low battery check after each row (2)
- while loop charges to 100 and stops (3)
- Clear messages; runs without errors; two test runs shown (2)

Extra challenge (not marked): add time.sleep(0.5) between shelves, or save a log of the patrol to patrol_log.txt.`,
};

const caseQs = build([
  short(`Enhancing robot line-following resilience (case study)
A basic line-following robot uses a single sensor. read_sensor() returns 0 for "on the line" and 1 for "off the line". Its current code is:

while True:
    if read_sensor() == 0:
        move_forward()
    else:
        halt_operation()
        break

New requirement: if the robot goes off the line it should not give up immediately. It should start a search pattern:
1. turn_left() and check the sensor.
2. If still off the line, turn_right() and check the sensor.
3. Repeat this turn_left, turn_right sequence (one full search attempt) a maximum of 3 times.
4. If after 3 full attempts the line is still not found, report_line_lost() and halt_operation().

(a) Code modification proposal. Write a detailed proposal for how you would modify the code to meet the new requirement. Include the Python code for the search pattern and for reporting a lost line and halting. Clearly show where you use if-elif-else, while loops, for loops, break and continue.`,
    `Rubric (Teacher Manual, 10 marks):
- Outer while loop keeps the robot following the line; on the line it moves forward (continue may be used to go to the next round) (2)
- A loop that allows at most 3 search attempts, e.g. for attempt in range(3): (2)
- turn_left() then check; turn_right() then check, inside the attempt loop (2)
- break as soon as the line is found, with a found flag (or for-else) (2)
- After 3 failed attempts: report_line_lost() and halt_operation(), and the outer loop ends (2)
Model answer:
running = True
while running:
    if read_sensor() == 0:
        move_forward()
        continue
    found = False
    for attempt in range(3):
        turn_left()
        if read_sensor() == 0:
            found = True
            break
        turn_right()
        if read_sensor() == 0:
            found = True
            break
    if not found:
        report_line_lost()
        halt_operation()
        running = False`, 10),
  short('(b) Justification of control structures. Justify your choice of each control structure in your proposal: for example, why a for loop (or a while loop) for the search attempts, why break at certain points, and why continue or if-else where you used them. Explain how these choices make the robot efficient and robust.',
    `Rubric (Teacher Manual, 10 marks): award up to 2 marks for each well-justified choice, up to 10.
- for attempt in range(3): the maximum number of attempts is known, so a for loop cannot run for ever; a while loop with a counter also works but needs care to update the counter.
- The outer while loop: the robot must keep following for an unknown time, so a while loop is right.
- break when the line is found: stops searching straight away, saving time and battery, and returns to line following.
- if-else / if on the sensor value: the robot decides between following and searching from the sensor reading.
- continue after move_forward: skips the search code when the robot is on the line, keeping the loop simple.
- A flag (found / running) or for-else: break only leaves the inner loop, so a flag is needed to decide whether to halt.
Robustness: the robot recovers from brief losses of the line instead of stopping; efficiency: it never searches more than needed and always ends safely.`, 10),
  short('(c) Testing strategy. Outline how you would test your modified code to make sure that: (i) the robot successfully re-acquires the line after being briefly off it; (ii) it carries out all 3 search attempts if the line is not found; (iii) it calls report_line_lost() and halt_operation() if the line is not re-acquired after 3 attempts.',
    `Rubric (Teacher Manual, 5 marks):
- (i) Test case: sensor readings such as 0, 1, then 0 on the first left turn; expect search to stop after one turn and following to continue (1-2)
- (ii) Test case: readings 1 for every check; count/print the attempts and confirm exactly 3 left-right pairs (1-2)
- (iii) Same test: confirm report_line_lost() and halt_operation() are each called once and the loop ends (1)
Credit simulating the sensor (input() or a list of readings), printing each step, and testing on a real track.`, 5),
]);

export const keyCase: ReadyTest = {
  key: 'python-4-key-case',
  lessonKey: 'python-4',
  year: 3,
  unitId: 'u3-3-2',
  title: 'Key assessment (Teacher Manual): line-following case study',
  when: 'Teacher Manual, Section 5, Focal Area 2, key assessment level 4 (suggested mode: case study). 25 marks, written answers you mark with the rubric. Set after the Python 4 lesson.',
  instructions: 'Teacher Manual key assessment, Section 5, Focal Area 2 (level 4: short answer and extended response).\nWrite full answers in your own words. Include Python code in part (a).\nMarks: (a) 10, (b) 10, (c) 5.',
  timeLimitMin: 0,
  showResults: 'teacher',
  portfolioSection: 'tests',
  ...caseQs,
};
