# while loops: repeat WHILE a condition is True  (Robotics for SHS Year 3, page 99)
# Use a while loop when you do not know how many times to repeat,
# for example: keep checking a sensor until it detects something.

count = 1
while count <= 5:
    print(count)
    count += 1          # count = count + 1. Without this line the loop never ends!

print("Loop finished. count is now", count)

# A robot example: drive forward until the obstacle is close.
distance = 50           # cm to the wall
while distance > 10:
    print("Moving forward... distance", distance, "cm")
    distance -= 10      # each step brings the robot 10 cm closer
print("Obstacle close. Stop!")
