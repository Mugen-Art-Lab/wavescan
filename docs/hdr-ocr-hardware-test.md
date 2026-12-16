# Wavescan HDR + OCR hardware test (not a release)

This temporary branch combines HDR PR #119 (99dadee682a235364411e147149ebbff3260012e) and the independent OCR patch (6f5bf716b38eb868ddb2b29c42cf460f1bd1a532). It is not a PR or a release. No changes to either source branch. The test-specific config uses a distinct app identifier, title and portable data paths; the updater is disabled. Normal scanner data refresh is unchanged.

Extract the artifact into a new writable directory and run Wavescan-HDR-OCR-Test.exe. Do not overwrite any existing Wavescan or Companion installation. Check the build identifier against BUILD.txt. WebView2 Runtime is required. Use only manual selection / Watch mode for this test; no need to run as administrator or use Auto mode.

1. Select the same Leviathan in Bag > Echoes with Windows HDR enabled. Settings > Scanning: Automatic with Windows reference white (not Custom). Confirm HDR if prompted. Restart capture after changing settings.
2. Run Diagnostics, save the report, and verify all five substats: Resonance Liberation DMG Bonus 8.6%, ATK flat 40, Crit. DMG 15.0%, ATK 8.6%, Crit. Rate 7.5%. Repeat at custom 350 nits.
3. Disable HDR in Windows, restart capture, and repeat in native SDR. Check a few additional echoes.
4. Save the actual masked WGC capture frames via the existing debug/report UI if available. Preserve original full-size PNGs; do not substitute desktop screenshots or benchmark DXGI output. Check the UID mask and remove private player names before any public upload. Hand-check goldens. If the UI has no frame export, report that rather than bypassing safety checks.

Return diagnostics and masked captures privately for review. The previous DXGI replay PNGs are local exploratory fixtures, not WGC evidence. No game inputs are required beyond manually selecting echoes. Test build isolation and live hardware behavior still need manual verification.

## Live test results — 2026-12-16

Build 0e91ceb, Windows 1920×1080 at 100%, bundled data hash a05d769f4e46f3c65a505d278a96b7fc0ec888dddbe41f82125d5051d14fc299. Both CI runs passed (49712469154 and 49712469007), including macOS on the combined branch. Three user-supplied diagnostics at 12:12:57Z, 12:14:03Z, 12:16:10Z respectively: automatic HDR 280 (24 fps, total 488 ms), manual HDR 350 (24 fps, 257 ms), Windows HDR off / default SDR (29 fps, 263 ms, hdr_white_nits null). All three export all five known Leviathan substats correctly without flags; screen bag.echoes. At 280 the block still omits final Crit Rate, but both new columns are complete. Row fallback remains noisy in all modes; generic native name OCR warning persists independently of actual Tesseract success. No timing improvement inferred from single measurements. No other live echo corpus or auto mode validated yet.

## Test-only full-size frame export

In Diagnostics enable **Keep full-size masked OCR frame on next Run (test only)** before running. The app copies the exact pinned frame used for OCR, masks UID in Rust, keeps full-size RGB pixels (alpha made opaque), and retains the result in memory until the next run. Click **Save full-size PNG** (check Downloads); if the webview does not download, click **Copy full-size PNG**, paste into Paint and save PNG without resizing. Export is explicit; nothing is uploaded. Filename includes mode/white, resolution and frame sequence. This test-only copy adds time to the diagnostic read, so its total timing is not comparable. Review remaining private data before sharing. This feature is not intended for the OCR-only PR. No changes to HDR conversion, OCR profile, normal preview limit or capture safety.

### Test-only IPC permission

Live test of 4e39e96 reported `Command diagnostic_frame not allowed by ACL`; OCR itself remained correct in SDR (5/5). Register the command in build.rs and grant only allow-diagnostic-frame to the existing main-window capability. This is a test-branch-only permission for the already UID-masked pinned-frame export; no broad filesystem, shell or additional capture permissions. The generated permission is tracked like the other commands. Live export validation remains required.

## WGC fixture acquisition — 2026-12-16

Build 186f76f exported three full-size PNGs. Original PNGs received privately in a ZIP, verified 1920×1080 RGBA, no PNG metadata, UID region black and opaque. SDR seq291, HDR automatic 280 seq166, HDR manual 350 seq223. All five visible substats independently checked against the images and live reports; set name remains unscored until confirmed in game. Live capture reports again give 5/5 in each mode, without confidence flags. Reports' capture-status sequence precedes the pinned frame; the filename carries the actual export pin. No timing inference with export overhead.

The local replay (Wavescan-WGC-OCR-Replay artifact, run-wgc-comparison.cmd) verifies all three original SHA-256 hashes and the UID mask, then runs legacy 3x/1.5 and candidate B 2x/1.0 column preparation through identical upstream Tesseract, extraction, and export. It saves wgc-ocr-comparison.json beside the PNGs before assertions. CI smoke uses an existing repository fixture only; the three new private frames are not committed or uploaded to the public fork. No automatic promotion. Replay results pending.
