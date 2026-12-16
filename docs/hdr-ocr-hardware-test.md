# Wavescan HDR + OCR hardware test (not a release)

This temporary branch combines HDR PR #119 (99dadee682a235364411e147149ebbff3260012e) and the independent OCR patch (6f5bf716b38eb868ddb2b29c42cf460f1bd1a532). It is not a PR or a release. No changes to either source branch. The test-specific config uses a distinct app identifier, title and portable data paths; the updater is disabled. Normal scanner data refresh is unchanged.

Extract the artifact into a new writable directory and run Wavescan-HDR-OCR-Test.exe. Do not overwrite any existing Wavescan or Companion installation. Check the build identifier against BUILD.txt. WebView2 Runtime is required. Use only manual selection / Watch mode for this test; no need to run as administrator or use Auto mode.

1. Select the same Leviathan in Bag > Echoes with Windows HDR enabled. Settings > Scanning: Automatic with Windows reference white (not Custom). Confirm HDR if prompted. Restart capture after changing settings.
2. Run Diagnostics, save the report, and verify all five substats: Resonance Liberation DMG Bonus 8.6%, ATK flat 40, Crit. DMG 15.0%, ATK 8.6%, Crit. Rate 7.5%. Repeat at custom 350 nits.
3. Disable HDR in Windows, restart capture, and repeat in native SDR. Check a few additional echoes.
4. Save the actual masked WGC capture frames via the existing debug/report UI if available. Preserve original full-size PNGs; do not substitute desktop screenshots or benchmark DXGI output. Check the UID mask and remove private player names before any public upload. Hand-check goldens. If the UI has no frame export, report that rather than bypassing safety checks.

Return diagnostics and masked captures privately for review. The previous DXGI replay PNGs are local exploratory fixtures, not WGC evidence. No game inputs are required beyond manually selecting echoes. Test build isolation and live hardware behavior still need manual verification.
