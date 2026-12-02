# for loops: repeat a SET number of times  (Robotics for SHS Year 3, page 99)
# range(1, 6) gives 1, 2, 3, 4, 5  (it stops BEFORE 6)

for number in range(1, 6):
    print(number)

# range(5) on its own gives 0, 1, 2, 3, 4
for step in range(5):
    print("Move forward, step", step + 1)

# A for loop can also go through a list (Python 2):
readings = [22, 25, 31, 19]
for temperature in readings:
    print("Temperature reading:", temperature)
