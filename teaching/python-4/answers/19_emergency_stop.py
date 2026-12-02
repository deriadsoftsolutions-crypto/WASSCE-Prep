# Activity 5.11 model answer (with the challenge and bonus)
count = 0
log = []
while True:
    command = input("Enter command: ")
    if command == "stop":
        print("Emergency stop initiated. Robot shutting down.")
        break
    count += 1
    log.append(command)
    print(f"Command received: {command}. Robot continues operation.")

print("Commands received before stopping:", count)
with open("robot_log.txt", "w") as file:
    file.write("\n".join(log))
print("Robot routine completed. Awaiting next mission.")
