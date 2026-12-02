# Activity 5.10 model answer
import time

for scan_number in range(1, 6):
    print("Performing scan operation...", scan_number)
    if scan_number % 2 == 0:
        print("Skipping detailed analysis for this scan.")
        continue
    print("Detailed analysis complete for scan", scan_number)
    time.sleep(1)    # challenge: a pause between scans
