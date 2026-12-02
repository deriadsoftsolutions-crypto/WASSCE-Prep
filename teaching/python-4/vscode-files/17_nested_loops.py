# Nested loops: a loop inside a loop  (Robotics for SHS Year 3, pages 100 to 102)

# Basic structure: the inner loop runs completely for each round of the outer loop.
for outer in range(3):
    print("Outer loop:", outer)
    for inner in range(2):
        print("  Inner loop:", inner)

# Example 1: scan a 3 x 3 grid. Outer loop = rows, inner loop = columns.
for row in range(3):
    for col in range(3):
        print(f"Scanning cell at Row {row}, Column {col}")

# Example 2: test every sensor threshold with every motor speed.
sensor_thresholds = [10, 20, 30]
motor_speeds = [50, 100]
for threshold in sensor_thresholds:
    for speed in motor_speeds:
        print(f"Testing with sensor {threshold} and motor speed {speed}")

# Example 3: nested while loops. Check every square; wait if there is an obstacle.
obstacles = [[True, False], [False, False]]   # a 2 x 2 grid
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
