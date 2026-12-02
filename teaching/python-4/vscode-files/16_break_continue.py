# Loop control: break and continue  (Robotics for SHS Year 3, page 100)

# 1. break: stop the loop immediately.
#    In Python practice, type commands in the Input box, one per line, ending with: stop
while True:
    command = input("Enter command: ")
    if command == "stop":
        break
    print("Doing:", command)
print("Loop ended by break.")

# 2. continue: skip the rest of this round and go to the next one.
#    % gives the remainder: an even number has remainder 0 when divided by 2.
for num in range(10):
    if num % 2 == 0:
        continue
    print(num)          # only odd numbers are printed

# 3. An infinite loop: the condition never becomes False.
#    Do NOT remove the # signs below. If you do, press Stop (or Ctrl+C in VS Code).
# counter = 0
# while counter < 5:
#     print("Counting:", counter)
#     # counter is never increased, so the loop never ends
