# Roadmap

Work planned for after V1.

## Website blocking in more browsers

V1 blocks websites in Vanadium and Firefox. Test other browsers and add the ones that work.

- [ ] Chrome (most customers will have it, so first)
- [ ] Samsung Internet
- [ ] Brave
- [ ] Edge
- [ ] Opera
- [ ] DuckDuckGo

To add one:

1. Find its address bar and toolbar view ids on a phone (`adb shell uiautomator dump`): with a page open, while
   typing, and in the tab switcher. Browsers built on Chromium may work with `readChromium` as it is; check each one.
2. Add its package to `READERS` in `modules/blocker/android/src/main/java/com/projectnow/blocker/BrowserWatch.kt`.
3. Name it wherever the app lists the browsers: `i18n/{en,es}.json` and `blocker_service_description` in both
   `strings.xml` files. This is what users are told we read, so it must be complete.
4. Test on a phone: open a blocked site, go home and reopen the browser, half swipe up, switch tabs, full screen
   video, the 15-minute pass, and leaving the Focus Device. The toolbar must stay free.
