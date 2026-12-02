# Activity 5.12: lab monitoring robot, test and troubleshoot  (Robotics for SHS Year 3, pages 104 to 105)
# The robot does 5 temperature scans in a lab.
#  - After each scan, print a message: "Temperature is safe" or "Warning: High temperature"
#  - Skip the even-numbered scans (2 and 4) to save energy        -> continue
#  - If an emergency is detected, stop scanning at once            -> break
#  - All loops must stop when expected
# Fill in the parts marked ___ and then test with the checklist on the slide.

SAFE_LIMIT = 30                      # degrees C

for scan in range(1, ___):           # scans 1 to 5
    if ___:                          # even scan?
        print(f"Scan {scan} skipped to save energy")
        continue

    reading = input(f"Scan {scan} temperature (E = emergency): ")
    if reading == "E":
        print("EMERGENCY STOP! Scanning stopped.")
        ___

    temperature = float(reading)
    if temperature > SAFE_LIMIT:
        print(f"{temperature} C: Warning: High temperature")
    else:
        print(f"{temperature} C: Temperature is safe")

print("Lab monitoring finished.")
