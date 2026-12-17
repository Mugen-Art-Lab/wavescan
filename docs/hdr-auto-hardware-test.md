# HDR Auto Mode hardware verification (test only)

Source: Wavescan PR #119 head 386e63d53674a86badf2d8858fc97646d911cb73. No OCR change, no test-only diagnostic IPC, no extra game input or safety changes. This branch adds only isolated packaging, disabled app updater and this test plan. Separate portable ./data and app identifier. Never overwrite existing installation or data.

Windows HDR enabled, game window 1920x1080 (or record actual resolution). Read Auto mode's own risk notice; automatic clicking is optional and subject to game rules. Run only if comfortable. Keep game foreground and stop with F8 or mouse movement if necessary. Never bypass built-in safety checks. Use the same small naturally bounded +25 inventory range for both runs, record threshold/count and stop reason. A completed scan should reach its natural end/level boundary, not be reported as completed if interrupted.

1. Launch the isolated EXE from an extracted writable folder as required by Auto Mode; set Capture colour to Automatic (Windows), reference Windows (not custom), confirm HDR before arming. Select Auto Mode, follow built-in preparation, confirm and start. Record actual detected HDR/reference, result count, flagged/unknown entries, stop reason, errors and any unexpected input. Check exported values against visible game values, especially the known Leviathan echo if present. Preserve a screenshot of final summary and diagnostics, and export or report if available; redact UID and any personal data before sharing.
2. After scan has stopped, select HDR (manual), reference 350 nits, repeat the same range and observations. Use a fresh scan/session or preserve first export before clearing. Record exact settings for each test.
3. Report differences and any failure, without claiming all fields correct from no flags alone. Do not substitute combined HDR+OCR build. No auto game input in CI.

Original OCR is known to flag two wrong fields at automatic 280 nits in one exact-frame replay. The independent OCR change is not part of this test. Test results pending. No production release or public PR modification.
