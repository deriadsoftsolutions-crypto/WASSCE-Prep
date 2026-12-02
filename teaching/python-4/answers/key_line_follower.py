# Key assessment (Teacher Manual Level 4): line-following search pattern, model answer.
# sensor_value: 0 = on the line, 1 = off the line.

def read_sensor():
    return int(input("Sensor (0 on line, 1 off line): "))

def move_forward(): print("Moving forward")
def turn_left(): print("Turning left")
def turn_right(): print("Turning right")
def report_line_lost(): print("Line lost!")
def halt_operation(): print("Halting.")

running = True
while running:
    if read_sensor() == 0:
        move_forward()
        continue
    found = False
    for attempt in range(1, 4):          # a fixed maximum: for loop
        print("Search attempt", attempt)
        turn_left()
        if read_sensor() == 0:
            found = True
            break                        # stop searching as soon as the line is back
        turn_right()
        if read_sensor() == 0:
            found = True
            break
    if not found:
        report_line_lost()
        halt_operation()
        running = False
