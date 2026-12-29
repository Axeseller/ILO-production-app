# Testing the iPhone prototype

The simulator cannot test Bluetooth or Screen Time. Everything here needs a real iPhone, a paid
Apple Developer account and a Focus Device in `hid` mode with firmware from `feature/focus-device-gatt`.

## Install on the iPhone (once)

1. On the Mac, open Xcode, then Settings, then Accounts (or Apple Accounts). Add your Apple account.
2. Connect the iPhone with a cable and tap Trust.
3. On the iPhone: Settings, Privacy & Security, Developer Mode, on. It restarts.
4. On the iPhone: Settings, Bluetooth. Plug in the Focus Device and pair it (hold BOOT 3 s to open pairing).
5. In Terminal: `open ~/Projects/ILO-production-app/ios/ProjectNow.xcworkspace`
6. In Xcode click the blue ProjectNow icon at the top left. Under Targets pick ProjectNow, open
   Signing & Capabilities, choose your Team. Do the same for the target ProjectNowMonitor.
7. Menu Product, Scheme, Edit Scheme, Run: set Build Configuration to Release. The app then works
   without the Mac.
8. Choose your iPhone at the top of the window and press the play button.

## First connection

1. Open the app. Tap Allow Screen Time and accept.
2. Tap Choose apps, pick one app, tap the check mark.
3. Tap Connect Focus Device and allow Bluetooth.
4. Expect "Link: connected" and a distance. In the log, note the line "Focus Device found: ...".

After each test below, open the app, tap Share log and send it to yourself. Note what you saw.

## 1. Block and unblock while locked

1. Start far from the device (another room). Press Home, lock the iPhone.
2. Walk to the device, wait 20 s, unlock and open the chosen app. Expect Apple's block screen.
3. Lock the iPhone, walk away, wait 1 minute, open the chosen app. Expect it to open.

## 2. Locked for a long time

1. Near the device, lock the iPhone and leave it for 2 hours.
2. Unplug nothing. Walk away with it, wait 1 minute, open the chosen app. Expect it to open.
3. Come back, wait 20 s, open the app. Expect the block screen.

## 3. Device unplugged and plugged back

1. Near the device with the app blocked, lock the iPhone.
2. Unplug the device. Wait 2 minutes, open the chosen app. Expect it to open.
3. Plug it in again. Do not open ProjectNow. Wait 1 minute, open the chosen app. Expect the block screen.

## 4. Bluetooth off and on

1. Near the device with the app blocked, turn Bluetooth off in Control Center. Wait 2 minutes, try the app.
2. Turn it on. Wait 1 minute, try the app without opening ProjectNow.
3. Repeat both steps with the switch in Settings, Bluetooth.

Apple says iOS will not restart an ended app for either switch. If ProjectNow was only suspended,
it may still react. If apps stay blocked, note after how many minutes they open (up to 16 expected).

## 5. iPhone restarted

1. Near the device with the app blocked, restart the iPhone. Unlock it. Do not open ProjectNow.
2. Wait 2 minutes, try the chosen app. Expect the block screen.
3. Walk away, wait 1 minute, try it again. Expect it to open.

## 6. App force-quit, then leaving

1. Near the device with the app blocked, swipe up in the app switcher and close ProjectNow.
2. Walk away. Try the chosen app after 1 minute and again after 17 minutes.

Expected: iOS does not restart a force-quit app, so it stays blocked until the safety net lifts it,
at most 16 minutes. The log should then say "Safety net: the app was not running, unblocked".

## 7. App force-quit while near

1. Force-quit ProjectNow while near the device, and stay near for 17 minutes.
2. Try the chosen app. Expected: it opens. This is a way around the block, and worth knowing.
