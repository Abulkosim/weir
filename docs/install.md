# Install Weir

Downloads: [GitHub Releases](https://github.com/Abulkosim/weir/releases/latest).

Weir is free and open source. Builds are not yet signed with an Apple Developer ID or a Windows publisher certificate, so macOS and Windows warn on first launch. Updates are signed separately and verified in the app. On macOS you can also install with Homebrew; there is no winget package yet.

| Platform | File |
| --- | --- |
| macOS 12+ · Apple Silicon and Intel | `Weir_<version>_universal.dmg` |
| Windows x64 | `Weir_<version>_x64-setup.exe` (recommended) or `Weir_<version>_x64_en-US.msi` |

## Homebrew

```sh
brew install --cask abulkosim/tap/weir
```

The cask installs the same universal DMG from GitHub Releases and checks its SHA-256. macOS still blocks the first launch, as below. Weir updates itself, so `brew upgrade` leaves it alone; `brew uninstall --cask weir` removes the app and `brew uninstall --zap --cask weir` also removes settings and history.

## macOS

These steps match macOS 15 Sequoia and macOS 26 Tahoe. Control-click → **Open** no longer skips the warning on these versions.

1. Download `Weir_<version>_universal.dmg`.
2. Open the DMG and drag **Weir** to **Applications**. `~/Applications` also works.
3. Open Weir from Applications.
4. macOS shows **“Weir” Not Opened**, saying Apple could not verify it is free of malware. Click **Done**. Do not click Move to Trash.
5. Open **System Settings → Privacy & Security**.
6. Scroll to **Security**. Next to **“Weir” was blocked to protect your Mac**, click **Open Anyway**.
7. Confirm with **Open** and enter your password or use Touch ID.

macOS remembers this choice; later launches open normally. Managed Macs may not allow exceptions. See [Apple: Safely open apps on your Mac](https://support.apple.com/en-us/102445).

On macOS 12–14, Control-click Weir in Applications → **Open** also works.

Fallback only if **Open Anyway** does not appear:

```sh
xattr -d com.apple.quarantine /Applications/Weir.app
```

This removes the download flag macOS uses to trigger the check. Use it only for a file you downloaded from this repository's releases and [verified](#verify-a-download).

Weir has no Dock icon or app window; look for its gauge icon in the menu bar. If the menu bar is full, the icon may be hidden behind the notch or by a menu bar manager.

## Windows

1. Download `Weir_<version>_x64-setup.exe` (or the `.msi`).
2. Run it. If **Windows protected your PC** appears, click **More info → Run anyway**.
3. The `-setup.exe` installs Weir for the current user. If WebView2 is missing, it [downloads Microsoft's setup program](https://v2.tauri.app/distribute/windows-installer/#downloaded-bootstrapper), so first installation may need internet access.
4. Weir appears in the system tray. Windows may put new icons in the overflow menu (**^**); drag it onto the taskbar to keep it visible.

A managed device may hide **Run anyway**. See [Microsoft Defender SmartScreen](https://learn.microsoft.com/en-us/windows/security/operating-system-security/virus-and-threat-protection/microsoft-defender-smartscreen/).

**Smart App Control.** On Windows 11, Smart App Control checks the app's reputation. If it can't tell whether an unsigned app is safe, it blocks it without a **Run anyway** option. Microsoft offers [no per-app exception](https://support.microsoft.com/en-us/topic/what-is-smart-app-control-285ea03d-fa88-4d56-882e-6698afdb7003). You can turn Smart App Control off in **Windows Security → App & browser control**, or wait for a signed build. On older Windows 11 builds, turning it back on requires reinstalling Windows.

**Antivirus warnings.** New unsigned files have no reputation yet, so Microsoft Defender or another antivirus may flag one by mistake. Check the file against `SHA256SUMS.txt` and its attestation below. If it matches, report the false positive to [Microsoft's file submission page](https://www.microsoft.com/en-us/wdsi/filesubmission) (choose **Incorrectly detected as malware/malicious**) and [open an issue](https://github.com/Abulkosim/weir/issues/new/choose).

## Verify a download

Each release includes `SHA256SUMS.txt`. Run the command for your download in the same folder. Replace `<version>` with the version in the filename and compare the result with the matching line in `SHA256SUMS.txt`.

```sh
shasum -a 256 "Weir_<version>_universal.dmg"
```

```powershell
Get-FileHash "Weir_<version>_x64-setup.exe" -Algorithm SHA256
```

Releases also carry GitHub build attestations and an SPDX SBOM (`weir-<version>.sbom.spdx.json`). With the [GitHub CLI](https://cli.github.com), check that a file was built by this repository's release workflow:

```sh
gh attestation verify "Weir_<version>_universal.dmg" --repo Abulkosim/weir
gh attestation verify "Weir_<version>_x64-setup.exe" --repo Abulkosim/weir
```

## Updates

Weir checks GitHub Releases for a new version once a day. Turn this off with **Check for updates daily** in **Settings → Updates**, or check by hand there. Installing is always your choice; Weir downloads, verifies, and restarts only when you click install.

Each update is signed with the project's update key, and Weir verifies the signature and version before installing. An altered or mismatched download is rejected and nothing is installed. Update signatures do not replace OS publisher signing, so a fresh manual install still shows the warnings above.

Update checks send no test results or history. Weir has no telemetry. See [PRIVACY.md](../PRIVACY.md).

## Uninstall

First turn off **Launch at login** in Weir's Settings, then right-click the Weir icon and choose **Quit Weir**.

**macOS.** Delete `Weir.app` from Applications. To remove settings and test history, delete:

```
~/Library/Application Support/com.abulkosim.weir/
```

If Launch at login was left on, also delete `~/Library/LaunchAgents/Weir.plist`.

**Windows.** Open **Settings → Apps → Installed apps**, choose **Weir → Uninstall**. To remove settings and test history, delete:

```
%APPDATA%\com.abulkosim.weir\
```

`%LOCALAPPDATA%\com.abulkosim.weir\` holds the WebView cache and can be deleted too. If Launch at login was left on, remove **Weir** from **Settings → Apps → Startup** or Task Manager's **Startup apps**.

<!--
TODO screenshots (sample data only, no IP, SSID, or location):
- macOS: "Weir" Not Opened dialog
- macOS: Privacy & Security → Open Anyway
- macOS: Weir gauge in the menu bar, light and dark
- Windows: SmartScreen "Windows protected your PC" → More info → Run anyway
- Windows: tray overflow (^) with Weir, and dragging it onto the taskbar
-->
