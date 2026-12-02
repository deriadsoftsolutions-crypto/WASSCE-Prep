# Python 4 practical model answer: the warehouse patrol robot
import time

print("=== Patrol robot PR-1 ===")
battery = 100
alerts = 0
emergency = False

for row in range(1, 4):                      # 3 rows
    print(f"-- Row {row} --")
    for shelf in range(1, 5):                # 4 shelves in each row
        reading = input(f"Row {row} shelf {shelf} (ok, empty, smoke or skip): ")
        battery -= 5
        if reading == "skip":
            print("  Shelf skipped.")
            continue
        if reading == "smoke":
            print("  SMOKE DETECTED! Emergency stop, alarm sounding.")
            emergency = True
            break
        if reading == "empty":
            print("  Shelf empty: restock needed.")
            alerts += 1
        else:
            print("  Shelf OK.")
        time.sleep(0.2)
    if emergency:
        break                                # break only leaves the inner loop, so leave the outer one too
    if battery < 50:
        print("Battery low. Returning to base.")
        break

print(f"Patrol finished. Battery {battery}%. Restock alerts: {alerts}.")
while battery < 100:                         # charge in steps of 10
    battery += 10
    print("Charging...", battery, "%")
