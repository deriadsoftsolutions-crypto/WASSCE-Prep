# Activity 5.12 model answer
SAFE_LIMIT = 30

for scan in range(1, 6):
    if scan % 2 == 0:
        print(f"Scan {scan} skipped to save energy")
        continue

    reading = input(f"Scan {scan} temperature (E = emergency): ")
    if reading == "E":
        print("EMERGENCY STOP! Scanning stopped.")
        break

    temperature = float(reading)
    if temperature > SAFE_LIMIT:
        print(f"{temperature} C: Warning: High temperature")
    else:
        print(f"{temperature} C: Temperature is safe")

print("Lab monitoring finished.")
