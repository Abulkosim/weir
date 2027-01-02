# Weir — plan

Written 2026-10-23 from [research.md](research.md), [method.md](method.md) and the owner's answers. This file is the work queue. One task per iteration, smallest shippable slice. Tick when the **Verify** line passes; write findings under the task. Owner-only items are marked 👤: prepared, left unchecked, never done on the owner's behalf. Release boundaries are marked ⛳.

## Owner decisions (2026-10-23)

- Name **Weir**, repo `Abulkosim/weir`, MIT.
- Backend: Cloudflare only in v0.1. fast.com and Ookla: no. M-Lab and macOS `networkQuality`: not planned (owner didn't pick them).
- Background monitoring: **off** in v0.1. Full tests are manual. The OS network-path monitor (no traffic) is still used for offline and metered state.
- Tray: **health ring**. Fills while testing; at rest shows the last result's health, dims when stale, breaks when offline. Speed text beside it on mac, off by default.
- Look: Margin's structure and quality bar, new palette: **Tide** (cool slate neutrals, teal accent, Geist).
- 2027-01-02: the design system shared with Margin and Wick ([design.md](design.md)) replaces Tide.
- Repo public from day one.
- History: every test, kept 1 year, CSV export in v0.1. PDF provider report later.
- Commits: Conventional Commits with a body. No trailers, no AI attribution. Author `abulkosim <abulkasimkattaev@gmail.com>`.

## Rules for the loop

- Before every commit, all green: `pnpm typecheck && pnpm test && pnpm test:e2e`, then in `src-tauri`: `cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test`.
- UI change → Playwright screenshots light + dark to the test output path; look at them; refresh `docs/images` when visible copy changes.
- No real network in tests. Measurement math is pure and tested on recorded fixtures; backends are tested against a local mock server.
- Real-network checks only on the owner's Mac, sparingly, never on a metered link. Results in `docs/verification.md` without IPs, cities or SSIDs.
- Never store or log `cf-meta-ip`, city, ASN, coordinates, SSID or BSSID.
- Copy: short, plain, units always. No exclamation marks, no "boost".

## Phase 0 — Direction and skeleton

- [x] **0.1 Three visual directions.** Static HTML prototypes of the popover (result state, testing state) in light and dark: new palette, accent, display type. Screenshot via Playwright into `design/directions/`.
  Verify: 3 × 2 × 2 screenshots exist and are shown to the owner 👤 who picks one.
  Done 2026-10-23: owner picked **Tide** (cool slate, teal accent, Geist). `design/directions/index.html` is the reference.
- [x] **0.2 Scaffold.** Tauri 2 + Vue 3 + TS + Vite + pnpm, ported from Margin: `package.json`, `tsconfig`, `vite.config`, Playwright config, `src-tauri` with tray, single-instance, positioner, autostart, updater (inert until keys exist). App id `com.abulkosim.weir`. LICENSE, `.gitignore`, `deny.toml`.
  Verify: `pnpm tauri dev` shows a tray icon and an empty popover on mac; all checks green.
  Done 2026-10-23: app id `com.abulkosim.weir`, dev port 1430 (1420 is taken by another local project). Popover geometry split into `core/popover.rs` with Margin's placement tests re-derived for 380×600. Dev run: popover window 380 wide placed under the tray, hides on blur. Updater plugin left out until the key exists (3.3); tray ring is Margin's renderer until 1.5.
- [x] **0.3 Design tokens.** Chosen direction as `src/styles.css` tokens (light + dark), `src/design/controls.css`, `components/ui/*` ported from Margin and restyled. Inter + chosen display face, tabular numbers.
  Verify: a demo page renders every control in both themes; screenshots looked at.
  Done 2026-10-23: Tide tokens in `src/styles.css` (light + dark), Geist Variable bundled via `@fontsource-variable/geist` (no runtime font fetch), Margin's switch/select/tooltip ported, Weir icon set. `?demo=1&state=design` gallery; `tests/unit/contrast.test.ts` asserts AA for every text token on surface and card in both themes.
- [x] **0.4 Repo on GitHub.** Create `Abulkosim/weir`, push `main`, CI skeleton (frontend job only).
  Verify: CI green on `main`.
  Done 2026-10-23: public repo, `ci.yml` runs frontend + Playwright on Ubuntu and Rust fmt/clippy/test on macOS and Windows; Dependabot on.

## Phase 1 — M1 Alive: a real test from the tray

- [x] **1.1 Measurement math.** `core/stats.rs`: median, percentiles, mean |Δ| jitter, warm-up detection, stop rule, steady-window mean, upload per-request rate, validity rules, data estimate. Pure functions. (Plain-meaning rules are 2.3.)
  Verify: unit tests on recorded sample fixtures (steady, slow ramp, stall, cap hit, spiky, too short) — each gives the expected number or the expected failure.
  Done 2026-10-23: 18 tests. Fixtures are synthetic shapes (`scripts/make-throughput-fixtures.py`) until real recordings exist (1.6). Steady 300 Mbps converges at ~5.3 s within 1 %; spiky link reports its mean, not the peak, and is marked varied; stall fails at ~5.5 s; gigabit hits the 380 MB cap at ~3.6 s. Caps became 380/190 MB so the shown ceiling, with header overhead, is honestly 600 MB.
- [x] **1.2 Backend trait + Cloudflare client.** `core/backends/{mod,cloudflare}.rs`: trace/colo, latency probe with `Server-Timing` subtraction, download and upload streams, HTTP/1.1, caps, cancel. Base URL injectable.
  Verify: wiremock tests for success, slow, stalled, cut-off mid-body, 403, 429 with `Retry-After`, 5xx; no response header besides `colo` reaches the result struct.
  Done 2026-10-23: `Backend`/`Connection` traits (one HTTP/1.1 client per stream), `Cloudflare` with injectable base. 9 tests incl. a raw TCP server that cuts the body at 40 of 100 kB. Upload sends a fixed Content-Length (no chunked encoding) and counts chunks as hyper pulls them.
- [x] **1.3 Test runner.** `core/speedtest.rs`: sequence pre-flight → idle → download (+ loaded probes) → upload, progress events at 10 Hz, cancel, network-change abort, result or typed failure.
  Verify: runner test against the mock gives a full result; a mock stall gives "Connection stalled" and no numbers; cancel leaves no result.
  Done 2026-10-23: `core/speedtest.rs`, tested with a fake backend on tokio's paused clock (a full 15 s test runs in ~40 ms). 7 tests: full result (300/40 Mbps, 15 ms idle, 60 ms loaded), stall, cancel, network change, offline, refused upload keeps the download, distant server gets 8+6 streams. Upload requests target 0.5 s (download 1 s) so each stream finishes ≥ 3 requests inside the steady window.
- [x] **1.4 IPC + popover.** Commands `start_test`, `cancel_test`, `last_result`; progress events; Zod schemas for every payload. Popover: result card (download, upload, latency · under load, jitter, server, time), Test button, live gauge while running, numbers counting up. `fit_popover` + ResizeObserver from Margin.
  Verify: e2e in demo bridge for never-tested, testing, result; light + dark screenshots looked at.
  Done 2026-10-23: `runtime.rs` holds the view (testing progress, last report, failure, data estimate) and emits `state_changed`; Zod `viewSchema` validates every payload. Views: never tested, testing (latency/download/upload with steps, live chart, counting hero), result, failed. Demo bridge simulates a full run (`?demo=1&state=never`, press Test). 34 e2e on Chromium + WebKit. Not yet exercised against the real network (metered link here; see 1.6).
- [x] **1.5 Tray ring.** Template ring on mac (alpha only), themed on Windows by taskbar setting; fills with progress while testing; health at rest. Rendered in Rust like Margin's `ring.rs`.
  Verify: contact sheet at 16/22/32 px light + dark in `docs/images/tray/`; contrast ≥ 3:1 asserted in a test.
  Done 2026-10-23: 270° gauge open at the bottom (matches the app icon). Never tested = thin track; testing = fills through latency → download → upload; result = full/⅔/⅓ for good/fair/poor (`core/meaning.rs`), poor and failed add a centre dot, stale (> 24 h) dims. Min contrast 3.8:1. Tray refreshes every 10 min so age shows; macOS holds a user-initiated activity during a test so App Nap can't slow its timers.
- [ ] **1.6 Real check 👤.** One test on the owner's Mac on an unmetered link, compared with speed.cloudflare.com back to back, 3 runs each.
  Verify: results in `docs/verification.md` (numbers and colo only); within ~10 % at ≤ 300 Mbps, or the gap explained.

## Phase 2 — M2 Real: everything v0.1 needs

- [x] **2.1 Metered guard.** `core/metered.rs`: macOS `nw_path_monitor` (expensive, constrained, satisfied) via a small `extern "C"` binding; Windows `GetInternetConnectionProfile().GetConnectionCost()` (Unknown = metered). Test button asks first with the data estimate.
  Verify: unit tests on the decision table; e2e for the metered confirm state; manual check on this Mac's hotspot (no test run) 👤-free.
  Done 2026-10-23: `core/network.rs` decision table (hotspot, Low Data Mode, metered/unknown cost, roaming, over limit), `platform/macos.rs` via Network.framework `nw_path_monitor` (~60 lines, no crate), `platform/windows.rs` via `ConnectionProfile.GetConnectionCost` + `NetworkStatusChanged` (compiles in CI only). Rust refuses `start_test` on a metered link without `confirmed`. On this Mac the watcher reports `metered=Hotspot` (no test run). A change of interface or online state mid-test aborts it.
- [x] **2.2 Offline state.** Path unsatisfied → "No internet since 14:02", Test disabled, tray ring broken. Network change during a test aborts it.
  Verify: unit test on transitions; e2e for offline.
  Done 2026-10-23: `Network::next` keeps the first offline time until the path is back; popover shows "No internet since 14:02" (locale clock) above a disabled Test button and keeps the last result; tray shows the gauge crossed by a slash.
- [x] **2.3 Plain meaning.** Headline sentence and per-topic lines from method.md rules under the result.
  Verify: unit tests per threshold boundary; e2e for good, calls-stutter and slow results.
  Done 2026-10-23: rules in Rust (`core/meaning.rs`, next to health so tray and popover agree), sent as `view.meaning`. Headline picks the worst activity problem (video, calls, games) before the technical "under load" line. Popover: coloured verdict that expands into Video / Calls / Games / Under load lines.
- [x] **2.4 Every failure state designed.** Failed (each validity message), cancelled, stale result (> 24 h: "Tested 2 days ago"), cap hit, "varied" range, latency not measured.
  Verify: one demo state each; e2e + screenshots light + dark.
  Done 2026-10-23: demo states `stale`, `capped`, `varied`, `partial`, `failed&error=<each>`; meta line now reads "Tested 12 min ago · Cloudflare, Frankfurt" and greys out after a day. 76 e2e.
- [x] **2.5 History.** `core/history.rs`: own bounded JSON file, 1 year retention, atomic writes, tolerant load. Popover list (date, down, up, latency, server), small download sparkline.
  Verify: unit tests for pruning, corrupt-file recovery, size bound; e2e history state.
  Done 2026-10-23: `core/history.rs` stores results and failures (`history.json`, versioned, temp-file + rename, 366 days, 5,000 entries), skips unreadable entries with a count, moves an unreadable file aside as `history.unreadable-<ms>.json`. Last result, last failure and the data estimate now survive restarts. Popover: History page (median, range, sparkline of the last 30, rows grouped by day, failures in red), reachable from the meta line once a test exists.
- [x] **2.6 CSV export.** Save dialog, columns documented in README; no IP, city or SSID.
  Verify: unit test on CSV output for a fixture history; manual save once.
  Done 2026-10-23: `core/export.rs`, 12 columns, local time with the UTC offset written out, failed tests as rows with the reason. Native save dialog from Rust (`tauri-plugin-dialog`, no JS permission); the popover stays open while it shows. Manual save from the real app still pending (needs a real test first, see 1.6).
- [x] **2.7 Settings.** Versioned JSON, tolerant per-field loading, recovery note, back up before reset. Sections: Appearance (System/Light/Dark), Tray (speed text on mac), Data (show estimate before each test), Launch at login, History (export, clear), Updates, About.
  Verify: unit tests for migration and one bad field; e2e for settings in both themes.
  Done 2026-10-23: `core/settings.rs` (`settings.json`, version 1, per-field recovery with a note per reset field, unreadable file moved aside, newer-version file never overwritten). Sections: Appearance, Tray & startup (speed text on mac uses monospaced digits; launch at login synced with the OS on start), History (count, export, clear with confirmation), About. ⌘/Ctrl+, opens Settings. "Show estimate" and Updates dropped for now: the estimate is always shown; Updates arrive with the updater key (3.3).
- [x] **2.8 Windows popover.** Mica on Win11 else solid, 8 px radius, tray anchoring, DPI 125/150/200 %.
  Verify: CI Windows build green; manual VM check 👤.
  Done 2026-10-23 (CI part): Mica/Acrylic window effects, 8 px radius, no arrow, 6 px frame with a matching height cap, tray placement scaled per monitor (placement tests at 100/125/150/200 %). Windows Rust jobs green. Real Windows look and DPI check in a VM still 👤.
- [x] **2.9 Accessibility pass.** Full keyboard path, focus ring, screen-reader labels on numbers ("Download 312 megabits per second"), `prefers-reduced-motion`.
  Verify: e2e keyboard walk; axe check has no serious issues.
  Done 2026-10-23: `tests/e2e/accessibility.spec.ts` runs axe on 8 views × 2 themes × 2 engines (no serious/critical), a keyboard walk of the result view and a focus-ring check. Fixed: preview ribbon contrast, `aria-label` on non-interactive text (now visually hidden text), History list roles. The result details now show data used ("Used 238 MB").

## Phase 3 — M3 Ship v0.1.0 ⛳

- [x] **3.1 CI full.** Port Margin's `ci.yml` (Ubuntu frontend + Playwright 45 min, macOS universal DMG + `.app.tar.gz`, Windows NSIS + MSI), `security.yml`, `scorecard.yml`, Dependabot. Actions pinned by SHA, least privilege, concurrency.
  Verify: all jobs green on `main`.
  Done 2026-10-23: Margin's `ci.yml` (frontend 45 min, macOS universal DMG + `.app.tar.gz`, Windows NSIS + MSI, tag release job), `security.yml`, `scorecard.yml`, Dependabot. Package-manager jobs left out until wanted.
- [x] **3.2 Release tooling.** Port `scripts/` (check-release, checksums, collect-artifacts, updater-manifest, updater-signature) and `docs/releasing.md`; tag job: sign updater artifacts, `latest.json`, `SHA256SUMS.txt`, SBOM, provenance, draft release.
  Verify: script tests pass; dry-run on a test tag in a fork-free way (workflow_dispatch) produces a draft.
  Done 2026-10-23: scripts ported with 14 tests, `docs/releasing.md`, ignored `tests/updater_install.rs`. First real run is the v0.1.0 tag.
- [x] **3.3 Updater key 👤.** `pnpm tauri signer generate`, stored outside the repo with a backup, `TAURI_SIGNING_PRIVATE_KEY` secret. Prepared command and steps in `docs/releasing.md`.
  Done 2026-10-23 at the owner's request: key + password in `~/.tauri/weir/` (600), Actions secrets set, public key in `tauri.conf.json`, in-app updater ported. 👤 back up `~/.tauri/weir/`.
- [x] **3.4 README + docs.** Hero screenshots, 3-bullet value, Install in the first screen, comparison table vs fast.com, Ookla, speed.cloudflare.com, `networkQuality`. `docs/install.md` (Open Anyway, SmartScreen), PRIVACY.md (hosts contacted, what is stored), SECURITY.md, CONTRIBUTING.md.
  Verify: links checked; screenshots current.
  Done 2026-10-23: README, docs/install.md, PRIVACY.md, SECURITY.md, CONTRIBUTING.md, issue forms. Screenshots are demo-bridge previews; real menu-bar and Windows shots 👤.
- [x] **3.5 Pages site.** `site/` from Margin's template, new palette.
  Verify: `pages.yml` deploys; 👤 enable Pages source "GitHub Actions".
  Done 2026-10-23: `site/` + `pages.yml`. 👤 Settings → Pages → Source "GitHub Actions", then set the repo homepage to https://abulkosim.github.io/weir/.
- [x] **3.6 Release v0.1.0.** Changelog, tag, draft, checksums, updater install test (tampered bytes and wrong version rejected), `docs/verification.md`, report; 👤 owner says "publish".
  Done 2026-10-24 00:11 UTC: published after the owner said "publish". Evidence in `docs/verification.md`. Still 👤: real DMG launch, Windows VM, speed.cloudflare.com comparison (1.6).

## Phase 4 — Is it me or the internet? (v0.2.0) ⛳

- [x] **4.1 Diagnosis core.** `core/diagnose.rs`: pure verdict from four step results (Wi-Fi signal, router round trip, DNS lookup, internet reach) into one plain sentence plus per-step lines. Thresholds: Wi-Fi good ≥ −64 dBm, weak ≤ −75 dBm (Teams bands); router slow ≥ 50 ms or ≥ 2 of 5 probes lost; DNS slow ≥ 300 ms; internet down when no answer in 3 s.
  Verify: unit tests per verdict ("Your Wi-Fi is fine. The problem is past your router.", router down, weak Wi-Fi, slow DNS, all fine, offline).
  Done 2026-10-24: `core/diagnose.rs`, 7 tests. Priority: offline → router silent (blames weak Wi-Fi if both) → internet down ("past your router") → DNS failing/slow → weak Wi-Fi → slow router → fair Wi-Fi → fine. Unknown pieces are skipped, never failed.
- [x] **4.2 Probes.** Gateway and DNS servers from the OS (`netdev`), router ping (macOS unprivileged ICMP datagram socket, Windows `IcmpSendEcho2`, TCP connect fallback), DNS timing (one A query over UDP to the configured server), internet reach (`speed.cloudflare.com/__down?bytes=0`), Wi-Fi signal (macOS CoreWLAN RSSI/noise/rate, never SSID; Windows signal bars). Under 20 kB per check, no other hosts.
  Verify: unit tests for packet building/parsing and fallbacks against local sockets; manual run on this Mac prints a verdict (no IPs recorded).
  Done 2026-10-24: `core/probe.rs` (DNS query/parse, UDP timing, TCP fallback, Cloudflare reach on a fresh connection, second probe so TLS is excluded), `platform::ping` (macOS datagram ICMP, Windows `IcmpSendEcho`), `platform::wifi` (CoreWLAN RSSI/noise/rate inside an autorelease pool; Windows signal bars). On this Mac: ICMP 3 of 3 unprivileged; live verdict "Everything looks fine from here." with Wi-Fi, router, DNS and Cloudflare all good. Windows paths compile in CI only.
- [x] **4.3 Check connection view.** "Check connection" from the result, failed and offline states; each step a row with status and value, headline sentence first; designed states for Wi-Fi weak, router unreachable, DNS slow, internet down, all fine, checking.
  Verify: demo states + e2e + axe in both themes; screenshots looked at.
  Done 2026-10-24: `check_connection` command; Connection page with headline and four rows (icon, label, value, status), checking state, empty state. Opens from the meta row on every state, from a failed test and from the offline pill; reuses a check under a minute old. Demo states `check-fine|isp|router|wifi|dns`, `checking`. 170 e2e incl. axe.
- [x] **4.4 Watch for outages (opt-in).** Settings switch, off by default. A tiny check every 60 s ±10 % on a kept-alive connection (< 2 kB/min), plus OS path changes. Two failed checks start an outage; the first success ends it. Outages go into history ("No internet 14:02–14:09"); optional notification "Connection lost" / "Connection back", on by default when watching.
  Verify: unit tests on the outage state machine (flaps, sleep gaps, path offline); e2e for outage rows; manual toggle on this Mac.
  Done 2026-10-24: `core/outage.rs` (7 tests: single failure ignored, two start an outage dated from the first, OS offline starts at once, sleep gaps close at the last observation, flaps count once), `monitor.rs` loop (60 s ± 6 s, kept-alive Cloudflare connection, skips while a test runs, wakes on toggle and when the path returns), outages in history and CSV, notifications "Connection lost" / "Connection back", tray crossed out during a watched outage. Manual run on the Mac still pending: the installed release holds the single-instance lock.
- [x] **4.5 Slow hours.** History shows median download by hour of day once there are ≥ 10 tests across ≥ 3 hours; the slowest hours are named ("Slowest around 20:00–22:00").
  Verify: unit tests on bucketing; e2e with demo history.
  Done 2026-10-24: `src/lib/hours.ts` (median per local hour; slowest contiguous run below 80 % of the usual median; shown from 10 tests across 3 hours), 24-bar chart in History with the slow hours in amber and a sentence. 3 unit tests, 1 e2e.
- [x] **4.6 Release v0.2.0.** Changelog, tag, verify draft, publish (standing approval), record.
  Done 2026-10-24 01:06 UTC. Evidence in `docs/verification.md`.

## Comfort and efficiency (v0.3.0) ⛳

- [x] **C.1 Tray menu.** Run speed test, Check connection, History, Settings from a right-click; a test from the menu runs without the popover unless it needs to ask (metered) or say something (offline, already running).
  Verify: Rust tests green; menu items compile on macOS and Windows in CI.
- [x] **C.2 Tray tooltip** with the last download, upload, latency and test time.
  Verify: unit test on the tooltip text.
- [x] **C.3 Shortcuts and tooltips.** ⌘/Ctrl+T test, ⌘/Ctrl+K check connection; icon buttons and Test show their shortcut on hover.
  Verify: e2e for both shortcuts and the tooltip.
- [x] **C.4 Copy summary** of a result as plain text for a provider chat.
  Verify: unit tests on the text; e2e reads the clipboard on Chromium.
- [x] **C.5 Tray redraws only on change** (glyph cache), instead of rasterising 36×36×64 samples on every 100 ms progress event.
  Verify: Rust tests green.
- [x] **C.6 Release v0.3.0.** Published 2026-10-25 02:31 UTC; evidence in `docs/verification.md`.

## Plan, report, schedule (v0.4.0) ⛳

Built as three branches, each its own pull request, merged into `main`: #10 plan, #13 report (replaces #11, closed when its base merged), #12 schedule.

- [x] **P.1 Speed you pay for.** Settings → Your plan; share under the result, in Upload, History, tray tooltip and Copy summary. Bands 80 / 50 %, "At least" when capped.
  Verify: Rust and TS tests on bands and validation; e2e edits the plan and sees the share change.
- [x] **P.2 PDF provider report.** 30 days, medians against the plan, findings, chart, every test; Helvetica via pdf-writer, nothing embedded.
  Verify: Rust tests on summary, findings, pagination and text encoding; sample rendered and looked at (2 A4 pages for 45 entries).
- [x] **P.3 Scheduled tests.** Off / 6 h / 12 h / daily; 2 min settle, never metered, Low Power Mode or Battery Saver, never confirms; monthly data shown.
  Verify: scheduler state-machine tests (settle, sleep, by-hand tests, cancel); Windows build compiles `GetSystemPowerStatus` in CI.
  Findings: the popover's fit height could wobble a pixel (rounded offsetHeight sums); now measured with fractional rects, 96/96 repeated fit runs pass.
- [x] **P.4 Release v0.4.0.** Published 2026-10-26 04:19 UTC; evidence in `docs/verification.md`.

## Shortcut and Homebrew (v0.5.0) ⛳

Two branches, two pull requests: #14 shortcut, #15 Homebrew.

- [x] **S.1 Global shortcut.** Settings → Tray & startup → Shortcut records a combination that opens or closes the popover from any app; ported from Wick.
  Verify: Rust parse and recovery tests; TS record/format tests (Mac symbols, Windows names); e2e records, rejects Shift-only, removes; axe clean.
  Findings: axe flagged the recorder's name not containing its visible key; it now labels itself with both.
- [x] **S.2 Homebrew cask** in `Abulkosim/homebrew-tap`; update script tested in CI; tap-bump workflow ported from Wick, skipped until its deploy key is set.
  Verify: `brew style` clean; script tests; first cask pushed by hand after the v0.5.0 publish and installed with `brew`.
  Findings: creating the tap deploy key was left to the owner (new write access); 👤 steps in `docs/releasing.md`.
- [x] **S.3 Release v0.5.0.** Published 2026-10-28 18:21 UTC; evidence in `docs/verification.md`.

## Command line (v0.6.0) ⛳

The last planned release. One pull request: #16.

- [x] **J.1 `weir --json`, `weir history`, `weir test`.** The app binary prints JSON with the CSV fields plus health, verdict and notes; reads History without changing it; `test` refuses metered links without `--allow-metered` (exit 3) and never saves. Cask links `weir` onto `PATH`.
  Verify: Rust tests on parsing, fields, rounding, last/history; on the owner's Mac `weir --json` and `weir history` read the real History, `weir test` refused the hotspot.
  Findings: after a burst of size probes Cloudflare refused downloads of 15 MB and up from this address (403); `weir test` reported it as `refused`. Not caused by this change; no workaround that imitates a browser.
- [x] **J.2 Release v0.6.0.** Published 2026-10-29 12:29 UTC; evidence in `docs/verification.md`.

## This month (v0.7.0) ⛳

One pull request: #20.

- [x] **M.1 This month in History.** First card: calendar month medians (download, upload, latency), offline time clipped to the month, failed tests, last month's download; last month by name until the new month has a test.
  Verify: unit tests on bounds, clipping, fallback and January; e2e mid-month and on the 1st (Chromium + WebKit); screenshots light + dark looked at; README image refreshed.
- [x] **M.2 Release v0.7.0.** Published 2026-11-01 10:21 UTC; evidence in `docs/verification.md`.

## Dependencies (v0.7.1) ⛳

Patch. Pull requests #18, #21, #22, #23 (Dependabot) and #24.

- [x] **D.1 Unblock and merge Dependabot.** Yanked `async-executor` 1.14.0 failed `cargo deny` on every pull request; updated to 1.14.1 (#24), then merged the actions, frontend, Tauri plugin and `netdev` 0.47 updates.
  Verify: each pull request green in CI after rebasing; locally typecheck, unit, 200 browser cases, fmt, strict Clippy, 118 Rust tests, also on main with every update combined.
- [x] **D.2 Updater test on a macOS runner.** `updater-test.yml` (manual) runs the real updater install test against the tag build's exact Mac archive, so a release can be verified without the owner's Mac.
  Verify: run against the v0.7.1 tag build; the archive checksum it prints matches `SHA256SUMS.txt`.
  Findings: passed on the first run; installed 0.7.1 for x86_64 and arm64.
- [x] **D.3 Release v0.7.1.** Published 2026-11-07 15:00 UTC; evidence in `docs/verification.md`.

## Hardening (v0.7.2) ⛳

Patch for the two fixes the fuzzing found. Pull requests #27, #28, #29, #30 and #31 (Dependabot).

- [x] **H.1 Updater test in every tag build.** `updater-test.yml` is reusable; the tag build runs it after the native jobs and creates the draft only if it passes. The manual run stays for retests.
  Verify: manual run on the branch against the v0.7.1 build, and a throwaway branch calling it as the tag build does (artifact from the same run); both rejected tampering and installed 0.7.1 for x86_64 and arm64.
- [x] **H.2 CodeQL.** Rust, TypeScript and workflows, security-extended queries, on pull requests, `main` and weekly.
  Verify: all three languages analysed on the pull request with 0 findings.
- [x] **H.3 Fuzz the parsers.** `cargo fuzz` targets for settings, History, Cloudflare's trace, `Server-Timing` and CLI arguments, each with a round-trip or range check; `fuzz.yml` runs them on pull requests that touch them and weekly.
  Verify: each target 3 min locally after the fixes (2.4M–19M runs, no failures); regression tests for both findings; `fuzz.yml` green on the pull request.
  Findings: History speeds could change in their last bit after a save and load (serde_json's default float parsing is not exact); now `float_roundtrip`. A `Server-Timing` header whose `cfSpeed*` durations add up past the largest float gave an infinite server time; now ignored. Found while writing the target, not by the fuzzer in 2 min; it is a seed now.
- [x] **H.4 Release v0.7.2.** Published 2026-11-10 16:28 UTC; evidence in `docs/verification.md`.

## Sweep (v0.7.3) ⛳

Patch. A read-only audit of the Rust core and the frontend, then one pull request per finding: #34–#49.

- [x] **S.1 Fix what the audit found.** Deadlock between the view lock and the tray on Windows (#36); settings or History that couldn't be opened, or came from a newer Weir, were overwritten (#37); data estimate on metered links (#43); per-date UTC offsets in exports and the PDF (#39); outage-watch jitter (#39); update checks after a failure (#41); shortcut that fails at launch (#41); router check up to 15 s (#46); schedule stalled by a future-dated test (#47); History summary and slow hours across midnight (#35); live chart, History reload and settings races (#38); focus and toast announcements (#44); copy and rounding (#45, #48).
  Verify: each pull request green in CI; locally on main with all of them: types, 46 unit and 14 script tests, fmt, strict Clippy, 131 Rust tests, 202 browser cases (Chromium + WebKit).
- [x] **S.2 Pay down debt.** Release job runner pinned (#34); dead props, icons and error text removed; one platform check, one median, one clock, one `unix_ms` (#35, #39, #40, #42); IPC contract test between Rust and the Zod schemas (#49).
  Verify: the contract test fails when a Rust field is added without a schema change.
  Not done, on purpose: ESLint and a split tsconfig (vue-tsc strict covers the risk), splitting `report.rs` and `tray.rs` (churn without a fix), sending phase lengths from Rust (cosmetic), honouring `Retry-After` (scheduled tests are hours apart), pruning History around clock jumps (a real year away and a wrong clock look the same).
- [x] **S.3 Release v0.7.3.** Published 2026-11-10 20:34 UTC; evidence in `docs/verification.md`.

## Accuracy and outage causes (v0.8.0) ⛳

Pull requests #52–#64.

- [x] **A.1 Accuracy lab.** Shaped links on the CI runner (netns + tc), a local server for Cloudflare's protocol, the real engine judged against the wire, iperf3 and Cloudflare's own speedtest library; results in `docs/accuracy.md`, regressions gated by `lab.yml`.
  Verify: `lab.yml` green on the pull request with every profile at ≥ 3 repeats, baseline ≥ 1500 Mbps both ways with zero softnet drops, docs regenerated from the run's JSON by the unit test, every failure either passing or an expected-fail backed by a finding with numbers and file:line.
  Review fixes: an expected-fail holds only within its recorded bound (failure kind, or per-repeat error range) and a finding that passes in two published runs in a row fails the gate; one unjudged link warns, two fail; a finished run missing a number fails the check; idle is judged against the ping of the same run; a loaded-latency bias check (F-8, closed-loop probes); data counted until the wire settles after Weir exits; CPU guard on the busiest second; same ping rate for iperf3 and Weir; per-shard runners; validated dispatch inputs; stale lab processes killed; the published run is the one that passed on the final lab code.
  Done in #56. After six runs the loaded-latency bias check moved by more than its limit between runs and changed sign; owner decision: report only until the lab records ping losses (#62).
- [x] **A.2 Fix what the lab found.** Upload summed per-stream rates and read above the link (F-5); slow uploads failed as stalled and 4–5 Mbps ones fell back to the rough counter mean (F-2) (#62). A gigabit upload hit its cap before a steady second (F-1) and tests overshot their 600 MB promise (F-3); owner decision: ceiling raised to 1 GB, streams stop exactly at the caps (#63). Far links waited a round trip between half-second requests and read about 20 % low (F-6); requests now last 16 round trips up to 2 s, and the exact upload result needs a 1 s window instead of three requests per stream (#64).
  Verify: each pull request's lab run passed its gate and is published in `docs/accuracy.md`; fiber-300-far upload −21 % → −6 %, geo-250 −21 % → −8 %, gig-5 upload gives a result, a gigabit test uses about 970 MB on the wire.
  Still open, each with a bound and file:line in `lab/findings.json`: F-4 (far gigabit still ramping, −14 % down, −24 % up), F-7 and F-9 (small download edge readings), F-8 (loaded latency against a ping that drops at a full queue), F-10 (spreading upload bytes over a far request's span), F-11 (lossy links: iperf3 is as noisy as the reading). A loaded-probe schedule was tried for F-8 and reverted: no change.
- [x] **B.1 Record where an outage broke.** Each failed watch check is classified (no network, router, past router, unclear) with 2 router probes and DNS only if the router is silent; router blame needs the router to answer once the internet is back; outages store counts only; History, the notification, the PDF, CSV and `weir history` say where it broke.
  Verify: unit tests on classify, tally (pre-outage failure, path-burst dedupe, sleep gap, network change, re-check, reset, clamp), verdict and copy; 0.7.3 reader test; ipc and outage-copy fixtures; CSV column count; e2e outage rows light + dark; CI green. 👤 On the Mac: router WAN cable out → "past your router"; Wi-Fi off → "no network"; router powered off with Wi-Fi to a second AP or Ethernet switch → "at your router"; VPN on with WAN out → nothing claimed; Check connection pressed mid-outage → counts unaffected; bytes per failed check with tcpdump (no addresses in docs).
  Review fixes: a Wi-Fi drop after one failed check now counts as no network; a DNS server on the home network no longer vouches for the router; public gateways and VPN adapters named like TAP or Wintun aren't asked; a check that straddles a network change is unclear; a watch probe waits for a running connection check and a cut-short ping keeps the lock; "partly" outages are no verdict in the report and `weir history` (`cause: null`); pre-0.8.0 outages print `checks: null`. 👤 Windows VM with OpenVPN TAP: WAN out → nothing claimed.
  Second review (#57, a stale duplicate of #54, reset onto main): Windows LocalAccess no longer reads as offline, so a provider outage there isn't put down as no network; an internet answer from before a Wi-Fi drop no longer closes the outage. 👤 Windows VM: WAN out → "past your router", not "no network".
  Done in #54 and #58; unit, fixture and browser checks green in CI. The real-outage checks are B.2.
- [ ] 👤 **B.2 Real outages on the owner's Mac and a Windows VM.** The 👤 checks listed under B.1.
- [x] **R.1 Release v0.8.0.** **Verify:** the release flow in [releasing.md](releasing.md).
  Published 2026-11-21 on the owner's go-ahead; see [verification.md](verification.md). The lab failed twice on the version-only release PR, each time on different checks just past their limits; #71 retests a failing link once, and the release PR then passed with no retests.

## One design system (v0.9.0) ⛳

Weir moves to the design system Margin and Wick share ([design.md](design.md)). Tide (teal, Geist) is retired.

- [x] **D.1 Port the shared system.** `src/design/*`, `AppIcon`, `AppSelect`, `AppSwitch`, `AppTooltip` and `docs/design.md` are the same files as in Margin and Wick; Weir's icons join the shared set; Inter replaces Geist; Weir's own styling moves to `src/styles/`.
  Verify: `tests/unit/design.test.ts` passes and `src/design/CHECKSUM` is the same in all three repositories; the contrast test reads the shared tokens.
- [x] **D.2 Rebuild every screen.** Result, testing, connection check, History, Settings, metered confirmation, failed, offline, never tested and the design gallery on shared headers, groups of rows, status dots, banners and one primary button per view. Copy and behaviour unchanged except tooltips, which show shortcuts as keys.
  Verify: every demo state looked at in light and dark; browser tests and axe on every view in both themes.
- [x] **D.3 Tray, report, images, site.** Windows tray colours and the PDF report use the shared green, amber and red; `scripts/screenshots.mjs` retakes the README images in both themes; the landing page follows the shared look.
  Verify: tray contrast test and contact sheet; README and site looked at in light and dark.
- [ ] **R.2 Release v0.9.0.** **Verify:** the release flow in [releasing.md](releasing.md).
- [ ] 👤 **D.4 Look at it on the Mac and a Windows VM.** Vibrancy and Mica behind the new surfaces, the popover at 125/150/200 %, the coloured tray icon on light and dark taskbars.

## Phase 5 — Later

- [ ] Per-network history keyed by a salted hash of the gateway MAC, user-named.
- [x] Scheduled full tests (opt-in, never metered). Shipped in v0.4.0.
- [x] `weir --json`. Shipped in v0.6.0.
- [ ] winget, gated off (Margin's `packaging/winget`).

## Not doing

- fast.com (unofficial API, Netflix ToS), Ookla CLI (EULA), packet loss via TURN (needs a paid server), reading SSID (Location prompt), any telemetry or analytics, paid signing.
