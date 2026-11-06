# Browser Automation Notes for Live Scenarios

Lessons from running scenarios live against real apps. They are written for browser-automation tools in general; where a tip names a specific tool (Claude in Chrome, Playwright, DevTools MCP), it says so. Use what applies to your tool.

## Setup

- **Use one tab you own** and close it at the end. Do not drive the user's other tabs.
- **The first navigation in a fresh tab is often not registered** (the tab still shows the new-tab page). Repeat the navigation, wait a few seconds, and only then read the page.
- If a script-evaluation call reports a "browser-internal URL", read the page once first so the tab is attached, then retry.
- **Check whose session you have** by reading the visible page text before the first action. Never guess the account. Never type a password — use the existing session; if you must switch accounts, ask.

## Recording

- **Start network and console recording before the action.** Recorders typically begin at their first call: clear and start → act → read. Filtering the network log by an API path prefix keeps the output small. Filter the console by pattern (for example `Maximum update depth|Hydration|Uncaught`) instead of reading everything.
- Reload the page after starting console capture if you need errors from page load.

## Interacting

- **Find elements by accessibility reference or role/text, not by pixel coordinates.** Layouts shift when a banner appears or a font loads.
- Fill inputs through the tool's form-input action rather than simulated typing when the field is controlled by a framework.
- **A first submit click in a freshly opened tab is sometimes not delivered.** Submit the form programmatically (`form.requestSubmit()`) through script evaluation if the click did nothing.
- Screenshots at half scale (0.5–0.6) are enough for evidence and keep the transcript small.
- **After moving or adding elements, look at a screenshot**, not just the DOM. A completed-run panel pinned over every tab passes every DOM and network check and is only visible on screen.

## Long-running operations

- Do **not** wait with repeated screenshots. Poll the status endpoint in a foreground loop (`until` / retry with a delay), so the session stays active and the transcript stays short.
- A status field in the database can legitimately stay `queued` or `running` until the very end. Poll the API's own status, and define "done" from the response, not from a stale row.
- Expect AI-backed steps to take minutes. Mark them `[AI]` in the scenario and total the time.

## Hidden and frozen tabs

- **Browsers freeze background tabs.** Symptoms: script evaluation times out (around 45 seconds), the tab id changes by itself, even navigation stops responding. This is not an application bug.
- Close the frozen tab, open a new one, and make it the only or selected tab (`document.hidden === false`) before waiting on a long run.
- To prove your own code does not freeze the page, install a heartbeat (`setInterval` every 500 ms recording timestamps) and read the maximum gap after the run.

## Zombie and stale-run tests

- Reconnect hooks may adopt a young run, and hot-module reload remounts the page. When testing stale or zombie runs, close the project's page while the run ages and do not edit front-end files in the meantime.

## Things to avoid

- Buttons that open native `alert` / `confirm` / `prompt` dialogs: they block every further automation event. Warn the user before touching them.
- Starting, stopping, or restarting servers you did not start. A stale server is a finding to report, with evidence: compare the process start time with the modified time of the file you expect it to have loaded.
- Using the user's real projects or documents as test data.
- Reading a screenshot as proof of a network or data fact. Use the screenshot for what is visible, and the request log or API for everything else.

## Two-origin runs

If the feature uses relative URLs, cookies, server-sent events, or WebSockets to an API, run it with the page and the API on different origins and local proxy rewrites off:

- `app.localtest.me` and `api.localtest.me` both resolve to loopback and are *same-site*, so cookies behave as in production.
- `*.localhost` names are treated by browsers as different sites; cookie behavior differs.
- A bundler with symlinked `node_modules` may need its non-default compiler mode (for example `next dev --webpack`) for this setup.

A relative address that works behind a dev proxy can silently point at the wrong origin in a real deployment. Local-only runs do not catch it.
