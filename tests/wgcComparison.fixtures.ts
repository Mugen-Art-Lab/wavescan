import { expect, it } from "vitest";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import process from "node:process";
import sharp from "sharp";
import { loadBundledScannerData } from "@/data/scannerData";
import type { FracRect, RegionText } from "@/ipc/types";
import { READER_OPTIONS, createTesseractReader, startTesseractWorkers, type Crop, type TesseractReader } from "@/ocr/tesseract";
import { echoReadRegions } from "@/session/echoRegions";
import { mainStatLabelRegion } from "@/session/hpLabel";
import { setIconSearchRegion } from "@/session/setIcon";
import { extractEcho } from "@/session/echoExtract";
import { toScanEcho } from "@/session/exportScan";
import { classifyScreen, checkScreenForAuto } from "@/session/classifyScreen";
import { compareEcho, summarize, type GoldenEcho } from "./support/fixtureCompare";
import type { EchoFixture } from "./support/echoReplay";
import { samplePng } from "./support/pngSample";

/** Same as a scan's sample width (src/session/echoSession.ts). */
const SAMPLE_WIDTH = 128;
const MODEL_DIR = resolve("public/tesseract");

/** `safety::USER_ID_REGION` in Rust. */
const USER_ID_REGION: FracRect = { x: 0.86, y: 0.975, width: 0.14, height: 0.025 };

/** Pixel bounds of `region`, rounded like Rust's `FracRect::to_pixels`. */
function toPixels(region: FracRect, width: number, height: number) {
  return {
    left: Math.max(0, Math.floor(region.x * width)),
    top: Math.max(0, Math.floor(region.y * height)),
    right: Math.min(width, Math.ceil((region.x + region.width) * width)),
    bottom: Math.min(height, Math.ceil((region.y + region.height) * height)),
  };
}

/** Crops `region` of an RGBA image like Rust's `Frame::crop`. */
function crop(rgba: Buffer, width: number, height: number, region: FracRect): Crop {
  const { left, top, right, bottom } = toPixels(region, width, height);
  const out = new Uint8Array((right - left) * (bottom - top) * 4);
  for (let y = top; y < bottom; y++) {
    out.set(rgba.subarray((y * width + left) * 4, (y * width + right) * 4), (y - top) * (right - left) * 4);
  }
  return { width: right - left, height: bottom - top, rgba: out };
}

/** Whether the User ID area is solid black, as `npm run fixtures:mask` leaves it. */
function userIdMasked(rgba: Buffer, width: number, height: number): boolean {
  const { left, top, right, bottom } = toPixels(USER_ID_REGION, width, height);
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const o = (y * width + x) * 4;
      if (rgba[o] !== 0 || rgba[o + 1] !== 0 || rgba[o + 2] !== 0) return false;
    }
  }
  return true;
}

/** Reads the fixture's scan regions. Refuses a screenshot whose User ID isn't masked. */
async function readFixture(reader: TesseractReader, fixture: EchoFixture): Promise<RegionText[]> {
  const { data, info } = await sharp(fixture.image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (!userIdMasked(data, info.width, info.height)) {
    throw new Error(`${fixture.name}: the User ID isn't masked. Run \`npm run fixtures:mask\` (docs/fixtures.md)`);
  }
  return reader.read(
    echoReadRegions(fixture.frame).map(({ id, region }) => ({ id, crop: crop(data, info.width, info.height, region) })),
  );
}


const inputs = [
  { mode: "SDR", file: "wavescan-sdr-1920x1080-seq291.png", sha256: "f28513e9de1b883a5d39e98bb92373e2881de9ff8d4f7c69cdfef36acf8c43fc" },
  { mode: "HDR auto 280", file: "wavescan-hdr-280nits-1920x1080-seq166.png", sha256: "6d0e7b3cc1f8effb5209cb72e301fafe7e9994aead9ae9fb538b3e79e1ed71b3" },
  { mode: "HDR manual 350", file: "wavescan-hdr-350nits-1920x1080-seq223.png", sha256: "54629e408d618ca1a9322b87ac1abcb5b88f233e06122466b518073483d3dd0e" },
] as const;
// Hand-checked from the visible panel. Set icon has not been independently
// verified against the set name in game, so leave it unscored.
const golden: GoldenEcho = {
  echo: "ReminiscenceThrenodianLeviathan", echoSet: null, cost: 4, rank: 5, level: 25, stat: "CritRate",
  equippedBy: "Chisa",
  substats: [
    { type: "ResonanceLiberationDMGBonus", value: 8.6 },
    { type: "ATK_FLAT", value: 40 },
    { type: "CritDMG", value: 15 },
    { type: "ATK", value: 8.6 },
    { type: "CritRate", value: 7.5 },
  ],
};
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const profiles = [
  { name: "legacy", options: { ...READER_OPTIONS, preparation: {} } },
  { name: "candidate-b", options: READER_OPTIONS },
];
async function evaluate(reader: TesseractReader, fixture: EchoFixture, profile: string) {
  const regions = await readFixture(reader, fixture);
  const samples = {
    setIcon: await samplePng(fixture.image, setIconSearchRegion(fixture.frame), SAMPLE_WIDTH),
    mainStatLabel: await samplePng(fixture.image, mainStatLabelRegion(fixture.frame), SAMPLE_WIDTH),
  };
  const extracted = extractEcho(regions, samples);
  const echo = toScanEcho({ ...extracted, id: "echo-1", index: 1 }, 1);
  const fields = compareEcho(fixture.golden, echo);
  const raw = Object.fromEntries(regions.map(r => [r.id, r.lines.map(l => l.text)]));
  return { fixture: fixture.name, profile, summary: summarize(fields), fields,
    flags: echo?.lowConfidence ?? [], echo, raw, setScores: extracted.setScores,
    screen: classifyScreen(regions), autoCheck: checkScreenForAuto(regions) };
}
it("compares legacy and candidate B on identical masked WGC captures", async () => {
  loadBundledScannerData();
  const folder = process.env.WAVESCAN_WGC_FIXTURES;
  const fixtures: EchoFixture[] = [];
  const hashes: { name: string; sha256: string }[] = [];
  if (folder) {
    for (const input of inputs) {
      const image = join(folder, input.file);
      const bytes = await readFile(image);
      expect(sha(bytes), input.file + " differs from original PNG").toBe(input.sha256);
      const metadata = await sharp(bytes).metadata();
      expect([metadata.format, metadata.width, metadata.height]).toEqual(["png", 1920, 1080]);
      fixtures.push({ name: input.mode, image, golden, frame: { width: 1920, height: 1080 } });
      hashes.push({ name: input.mode, sha256: input.sha256 });
    }
  } else {
    const stem = resolve("fixtures/screens/echoes/1920x1080/dreamless-crit-rate-plus25");
    fixtures.push({ name: "existing fixture smoke", image: stem + ".png",
      golden: JSON.parse(await readFile(stem + ".json", "utf8")) as GoldenEcho,
      frame: { width: 1920, height: 1080 } });
  }
  const rows: Awaited<ReturnType<typeof evaluate>>[] = [];
  for (const profile of profiles) {
    const reader = createTesseractReader(await startTesseractWorkers({ langPath: MODEL_DIR }), profile.options);
    try {
      for (const fixture of fixtures) {
        const row = await evaluate(reader, fixture, profile.name);
        rows.push(row);
        console.log(`${row.fixture}: ${row.profile} ${row.summary.correct}/${row.summary.compared}, flags=${row.flags.join(",")}, values=${JSON.stringify(row.raw.substatValues)}`);
      }
    } finally { await reader.terminate(); }
  }
  const numericTruth = { main: "Crit. Rate 22.0%", secondary: "ATK 150" };
  const report = { schema: 1, source: "Wavescan WGC pinned-frame PNG export", originalCaptureBuild: "186f76f",
    replayBuild: (await readFile(resolve("benchmark-build.txt"), "utf8").catch(() => "local")).trim(),
    runtime: process.version, modelSha256: sha(await readFile(join(MODEL_DIR, "eng.traineddata.gz"))),
    inputs: hashes, golden, numericTruth, rows,
    notes: "Set unscored; main and secondary displayed numeric texts reported separately in raw. Three captures of one echo; not a broad hardware or scene corpus. Node replay, not WebView2 timing." };
  if (folder) await writeFile(join(folder, "wgc-ocr-comparison.json"), JSON.stringify(report, null, 2));
  expect(rows).toHaveLength(fixtures.length * 2);
  for (const row of rows.filter(r => r.profile === "candidate-b")) {
    expect(row.screen).toBe("bag.echoes");
    expect(row.autoCheck).toBe("ok");
    expect(row.summary.correct).toBe(row.summary.compared);
    expect(row.flags).toEqual([]);
    if (folder) {
      expect(row.raw.mainStat).toEqual([numericTruth.main]);
      expect(row.raw.secondaryStat).toEqual([numericTruth.secondary]);
    }
  }
}, 180_000);
