# Weir

**Internet speed in your menu bar.** Test download, upload and latency in one click from the macOS menu bar or the Windows system tray, and see what the numbers mean for video, calls and games.

[![CI](https://github.com/Abulkosim/weir/actions/workflows/ci.yml/badge.svg)](https://github.com/Abulkosim/weir/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Abulkosim/weir)](https://github.com/Abulkosim/weir/releases/latest)
[![Platforms](https://img.shields.io/badge/platform-macOS%2012%2B%20%C2%B7%20Windows%2010%2F11-747a87)](docs/install.md)
[![MIT license](https://img.shields.io/badge/license-MIT-747a87)](LICENSE)

[Download](https://github.com/Abulkosim/weir/releases/latest) · [Install](#install) · [How it measures](docs/method.md) · [Privacy](PRIVACY.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

<p>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/overview-dark.png" /><img src="docs/images/overview-light.png" alt="Weir popover with sample results: 312 Mbps down, 41 up, 14 ms latency, Good for 4K video and calls" width="300" /></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/testing-dark.png" /><img src="docs/images/testing-light.png" alt="Weir measuring download, with a live line of the rate" width="300" /></picture>
</p>

Interface preview with sample data.

- **One click, about 20 seconds.** Download, upload, latency at rest and under load, and jitter, against Cloudflare. Results show the server and time. If upload fails, you still see the download and why upload failed.
- **What it means.** "Good for 4K video and calls", or the problem: "Calls may stutter: latency jumps to 180 ms under load".
- **Is it you or the internet?** One check reads your Wi-Fi, router, DNS and Cloudflare and answers in a sentence: "Your Wi-Fi is fine. The problem is past your router."
- **Careful with your data.** The popover shows an estimate before you start, up to about 1 GB. Weir asks first if it detects a hotspot or metered connection. No accounts, ads or tracking; history stays on your computer.

## Install

Download the [latest release](https://github.com/Abulkosim/weir/releases/latest). On a Mac you can also run `brew install --cask abulkosim/tap/weir`. See [Install and uninstall](docs/install.md).

| Platform | File under Assets |
| --- | --- |
| macOS 12+ · Apple Silicon and Intel | `Weir_<version>_universal.dmg` |
| Windows x64 | `Weir_<version>_x64-setup.exe` or `Weir_<version>_x64_en-US.msi` |

Builds are not signed with an Apple Developer ID or a Windows publisher certificate, so the first launch shows a warning. Updates are signed and verified in the app.

**macOS.** Drag Weir to Applications and open it. On macOS 15 and later, when **“Weir” Not Opened** appears, click **Done**, then **System Settings → Privacy & Security → Open Anyway**. Weir lives in the menu bar, with no Dock icon. [Details](docs/install.md#macos).

**Windows.** Run the `-setup.exe` (or `.msi`). On **Windows protected your PC**, click **More info → Run anyway**. Smart App Control may block Weir without a **Run anyway** option. [Details](docs/install.md#windows).

**Updates.** Weir checks once a day and installs only when you choose; turn it off in **Settings → Updates**.

## What it shows

<p>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/meaning-dark.png" /><img src="docs/images/meaning-light.png" alt="Verdict expanded into video, calls, games and under-load lines" width="300" /></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/check-dark.png" /><img src="docs/images/check-light.png" alt="Connection check: Wi-Fi and router fine, DNS and Cloudflare failing, with the sentence Your Wi-Fi is fine. The problem is past your router." width="300" /></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/history-dark.png" /><img src="docs/images/history-light.png" alt="History with this month's download, upload, latency and outage time, the recent median, download by hour of day" width="300" /></picture>
</p>

- **Result.** Download in large type; upload; idle latency and latency under load; the server, for example "Tested 12 min ago · Cloudflare, Frankfurt".
- **Your plan.** Enter the speeds you pay for in Settings → Your plan, and each result says "62% of your 500 Mbps plan". History compares your recent median download with your plan. [How it's judged](docs/method.md#your-plan).
- **Plain meaning.** Video (Netflix bands), calls (upload, latency under load, jitter), games, and how the line holds up when busy. Thresholds in [docs/method.md](docs/method.md#plain-meaning).
- **Honest labels.** "Varied 52–118 Mbps" when the rate swings, "Stopped at the data limit, speed may be higher", "Over a day old", and a named reason when a test fails.
- **Tray icon.** A small gauge that fills while testing, then shows the last result: full, two thirds or one third for good, fair or poor; crossed out when offline. Hover it for the last numbers; right-click to run a test or open the connection check.
- **Keyboard.** Record a shortcut in Settings → Tray & startup → Shortcut to open Weir from any app. In the popover, ⌘T (Ctrl+T) runs a test, ⌘K (Ctrl+K) checks the connection, ⌘, (Ctrl+,) opens Settings, Esc goes back. **Copy summary** in the result details puts the numbers on the clipboard for a chat with your provider.
- **Check connection.** Wi-Fi signal, router round trip, DNS lookup time and whether Cloudflare answers, each in plain words, about 10 kB, no speed test. Weir never reads your Wi-Fi name.
- **Scheduled tests, if you want them.** Settings → Scheduled tests (off by default) runs a full test every 6 or 12 hours or once a day, estimates monthly data use, and waits if it detects a hotspot, a metered connection, Low Data Mode, Low Power Mode or Battery Saver. Scheduled results are marked with a clock in History.
- **Outages, if you want them.** Settings → Outages → Watch for outages (off by default) sends one tiny request a minute, records "No internet until 14:09 · 7 min" in History with where it broke ("Your router was reachable throughout. The break was past it."), and can notify you when the connection drops and returns.
- **This month.** The top of History shows the month's median download, upload and latency, how long you were offline, failed tests, and last month's download to compare.
- **History.** Weir keeps up to 5,000 tests and outages for up to a year. History shows the latest 500 entries, the median and range of the last 30 downloads, and the slowest hours. **Export CSV** in History or Settings saves all entries.
- **Report for your provider.** **Report** in History saves a PDF of the last 30 days: medians against your plan, how often it fell under half, slow hours, outages, a chart and every test. [What's in it](docs/method.md#provider-report).

## Why Weir

|  | Weir | [fast.com](https://fast.com) | [Speedtest by Ookla](https://www.speedtest.net/apps) | [speed.cloudflare.com](https://speed.cloudflare.com) | macOS `networkQuality` |
| --- | :-: | :-: | :-: | :-: | :-: |
| In the menu bar / tray | ✓ | – | ✓ | – | – |
| macOS and Windows | ✓ | browser | ✓ | browser | macOS |
| Latency under load | ✓ | ✓ | ✓ | ✓ | ✓ (RPM) |
| Says what the result is good for | ✓ | – | – | partly | – |
| Asks before testing on metered links | ✓ | – | – | – | – |
| Is it me or the internet? check | ✓ | – | – | – | – |
| Outage record | opt-in | – | – | – | – |
| Local history and CSV export | ✓ | – | account | – | – |
| No ads, no account, no tracking | ✓ | ✓ | – | ✓ | ✓ |
| Free, open source | MIT | – | – | engine MIT | – |

Numbers differ between tests because servers, stream counts and statistics differ. Weir uses parallel connections and the sustained rate after warm-up, never the peak. [How Weir measures](docs/method.md).

Weir's numbers are checked against iperf3 and Cloudflare's own test on shaped links whenever the engine changes: [accuracy results](docs/accuracy.md).

## Privacy

Weir contacts `speed.cloudflare.com` for manual and scheduled tests, connection checks and optional outage checks about once a minute. Connection checks also probe your router and DNS server. If an outage check fails, Weir may probe your router and, if it stays silent, your DNS server. It may check the router again when service returns. Weir contacts GitHub for updates. It sends no telemetry and stores no IP address, location or Wi-Fi name: history keeps the Cloudflare data-centre code and the numbers. Cloudflare sees your IP address, as with any website. Full list: [PRIVACY.md](PRIVACY.md).

## Export

CSV columns: `tested_at` (local time with UTC offset), `result` (`ok`, `failed` or `outage`), `server`, `download_mbps`, `upload_mbps`, `latency_ms`, `latency_under_load_ms`, `jitter_ms`, `download_low_mbps`, `download_high_mbps`, `data_used_mb`, `notes` (for example "stopped at data limit", the failure reason, or for an outage "no internet until … (7 min); checks: 2 at your router, 5 past your router").

## Command line

The app binary answers in JSON for scripts. With Homebrew it is on your `PATH` as `weir`; otherwise use `/Applications/Weir.app/Contents/MacOS/weir` (Windows: `Weir.exe` in the install folder).

```sh
weir --json            # latest saved result, or null (same as weir last)
weir history           # every test and outage, oldest first
weir test              # runs a full test now and prints it
weir test --allow-metered
```

`weir --json` skips failures and outages. Results use the CSV fields plus `health` (`good`, `fair` or `poor`), `verdict` and `scheduled`. In JSON, `notes` is a list. Failed tests in `weir history` have `tested_at`, `result`, `error` and `message`.

Outages in `weir history` have `until`, `minutes`, `cause` (`router`, `past_router`, `no_network`, `mixed`, or `null` when no cause is known or only one location appears in at most half the checks), `checks` (the counts: `no_network`, `router`, `past_router`, `unknown`; `null` for outages recorded before 0.8.0) and `message` (the sentence History shows, or `null`). `weir test` refuses a detected hotspot or metered connection unless you pass `--allow-metered` (exit code 3), prints `{"error": …, "message": …}` and exits 1 if the test fails, and does not add the result to History. These commands leave History and settings unchanged.

## Develop

See [CONTRIBUTING.md](CONTRIBUTING.md). Releases: [docs/releasing.md](docs/releasing.md). What was verified: [docs/verification.md](docs/verification.md).

Weir is not affiliated with Cloudflare. MIT licensed.
