# 2027 planner

A daily planner that runs in the browser. Type your day in one sentence and it turns into a timed list. It also tracks habits, goals, focus time, workouts, sleep, books, spending and a journal.

Finishing things feeds a fire. Clear a whole day and you earn that date's stone for your mantel.

There is no server and no build step. `index.html` is the app, `style.css` holds the colors and layout, `motion.js` holds the animations and `art.js` draws the lake, the fire and the stones. Your data stays in your own browser.

To run it locally: `python3 -m http.server`, then open http://localhost:8000.

## Everyday shortcuts

- Swipe a task right to finish it, left to move it to tomorrow.
- Give a habit its own days, and other days won't break its streak.
- From 7 PM, Today offers to close the day: move what is left, note one good thing, plan tomorrow.

- Tap a day on Today to see it, add to it, reorder it, or drag a task to another day.
- Google Calendar: open Settings and choose Set it up. The planner reads events through a script in your own Google account.
- Grow has a monthly recap to share, and things for the cabin that unlock as you level up.

## On your phone

Open https://sohamsingh2.github.io/planner-2027/ and tap "Show me how" for the home screen steps. It works offline after the first visit.

- **Alerts:** give a task a time, then tap "Alert me" on Today. It makes a calendar file, and your phone's calendar does the alerting.
- **Moving data:** Setup makes a link or a backup file. In the iPhone home screen app, paste the link into Setup, because links open in Safari instead.
- **Android only:** share text to Planner from other apps, or hold the icon for shortcuts.
