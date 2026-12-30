/**
 * Draws the still picture for every exercise: grey figure on white, working
 * muscles in the muscle colour. Run it again when a clip, a muscle share or
 * the colour changes. Nothing here ships to the browser.
 *
 *   git clone --depth 1 --branch v2.2.4 \
 *     https://github.com/cihataykas/talktofit-3d-exercises /tmp/talktofit
 *   npx tsx scripts/render-exercise-stills.mjs /tmp/talktofit/data
 *
 * Needs Playwright with Chromium (npm i -g playwright). It is not a project
 * dependency because only this script uses it.
 */
import { createReadStream, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { dirname, join, normalize } from "node:path";
import { build } from "esbuild";

import { MUSCLE_COLOR } from "../src/lib/train/muscle-color";
import { demoPosterUrl, mappedDemos } from "../src/lib/train/exercise-demos";

const dataDir = process.argv[2];
const only = process.argv[3]?.split(",");
if (!dataDir || !existsSync(join(dataDir, "clips"))) {
  console.error("Pass the path to the talktofit data folder.");
  process.exit(1);
}
const globalRoot = execSync("npm root -g").toString().trim();
const { chromium } = createRequire(join(globalRoot, "x.js"))("playwright");

const bundle = await build({
  entryPoints: ["src/vendor/talktofit-player/index.ts"],
  bundle: true,
  format: "iife",
  globalName: "TTF",
  write: false,
});

const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (path === "/") {
    res.setHeader("content-type", "text/html");
    res.end(`<body style="margin:0"><canvas id="c" style="width:640px;height:640px"></canvas><script src="/player.js"></script>`);
  } else if (path === "/player.js") {
    res.setHeader("content-type", "text/javascript");
    res.end(bundle.outputFiles[0].text);
  } else {
    const file = join(dataDir, path.replace(/^\/data/, ""));
    if (!path.startsWith("/data/") || !existsSync(file)) return void res.writeHead(404).end();
    createReadStream(file).pipe(res);
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 640, height: 640 } });
page.on("pageerror", (error) => console.error(error.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.evaluate((accent) => {
  window.player = new TTF.ExercisePlayer(document.getElementById("c"), {
    data: "/data",
    accent,
    background: null,
  });
  window.player.pause();
}, MUSCLE_COLOR);

/**
 * Picked by eye where the automatic choice read badly. `turn` is degrees from
 * the demo camera, `at` the point in the movement (0 to 1), `tilt` the camera height.
 */
const VIEWS = {
  "arnold-press": { turn: 0, at: 0.15 },
  "barbell-overhead-press": { turn: 0, at: 0.15 },
  "standing-dumbbell-overhead-press": { turn: 0, at: 0.15 },
  "barbell-bench-press": { turn: 80 },
  "barbell-hip-thrust": { turn: 0, at: 0.15 },
  "lying-leg-curl": { turn: 180 },
  "front-plank-on-elbows": { turn: 0, tilt: -0.35 },
  "kneeling-cable-crunch": { turn: 0, at: 0.15 },
};

for (const { clipId, muscles } of mappedDemos()) {
  if (only && !only.includes(clipId)) continue;
  // Both figures use the same angle.
  const view = VIEWS[clipId] ?? {};
  let turn = view.turn ?? null;
  for (const sex of ["male", "female"]) {
    const shot = await page.evaluate(drawStill, {
      clipId,
      sex,
      turn,
      at: view.at ?? 0.5,
      tilt: view.tilt ?? 0,
      shares: muscles.map((muscle) => muscle.share),
    });
    turn = shot.turn;
    const file = join("public", demoPosterUrl(clipId, sex));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(shot.url.split(",")[1], "base64"));
    console.log(clipId, sex, `turned ${shot.turn}°`, `muscle ${shot.lit}px`);
  }
}
await browser.close();
server.close();

/** Runs in the page. Turns the camera until the working muscles can be seen. */
async function drawStill({ clipId, sex, turn, at, tilt, shares }) {
  const SIZE = 224;
  const player = window.player;
  // Lift the main muscles and quiet the helpers, so a small circle reads at a glance.
  await player.load(clipId, sex, shares.map((share) => share ** 1.6));
  player.paint.most.value = 1;
  player.controls.autoRotate = false;
  player.pause();
  player.seek(Math.floor(player.frames * at));
  const home = player.home;
  const source = player.canvas;
  const flat = document.createElement("canvas");
  flat.width = source.width;
  flat.height = source.height;
  const ctx = flat.getContext("2d", { willReadFrequently: true });

  const look = (turn) => {
    const angle = (turn * Math.PI) / 180;
    const from = home.from.clone();
    const { x, z } = from;
    from.x = x * Math.cos(angle) + z * Math.sin(angle);
    from.z = z * Math.cos(angle) - x * Math.sin(angle);
    from.y += tilt;
    from.normalize();
    player.look({ target: home.target, from, distance: home.distance * 1.25 });
    player.renderer.render(player.scene, player.camera);
    ctx.clearRect(0, 0, flat.width, flat.height);
    ctx.drawImage(source, 0, 0);
    const { data } = ctx.getImageData(0, 0, flat.width, flat.height);
    let lit = 0;
    let [left, top, right, bottom] = [flat.width, flat.height, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      const x = (i / 4) % flat.width;
      const y = Math.floor(i / 4 / flat.width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      if (data[i] - data[i + 2] > 50) lit++;
    }
    return { turn, lit, box: [left, top, right, bottom] };
  };

  const turns = [0, 25, -25, 50, -50, 80, -80, 110, -110, 140, -140, 180];
  if (turn === null) {
    const views = turns.map(look);
    const best = Math.max(...views.map((view) => view.lit));
    // Keep the angle closest to the 3D demo that still shows most of the colour.
    turn = views.find((view) => view.lit >= best * 0.72).turn;
  }
  const pick = look(turn);

  // Frame the person, not the machine: big racks and cable towers may run off the edge.
  const body = [Infinity, Infinity, -Infinity, -Infinity];
  const point = home.target.clone();
  const { points } = player.loaded.skin;
  for (let i = 0; i < points.length; i += 3) {
    point.set(points[i], points[i + 1], points[i + 2]).project(player.camera);
    const x = ((point.x + 1) / 2) * flat.width;
    const y = ((1 - point.y) / 2) * flat.height;
    body[0] = Math.min(body[0], x);
    body[1] = Math.min(body[1], y);
    body[2] = Math.max(body[2], x);
    body[3] = Math.max(body[3], y);
  }
  const longest = (box) => Math.max(box[2] - box[0], box[3] - box[1]);
  const middle = (box, axis) => (box[axis] + box[axis + 2]) / 2;
  const full = longest(pick.box) * 1.14;
  const side = Math.min(full, longest(body) * 1.3);
  // Slide from the whole scene's centre to the person's as the crop gets tighter.
  const pull = Math.min(1, (full / side - 1) * 3);
  const centre = [0, 1].map(
    (axis) => middle(pick.box, axis) * (1 - pull) + middle(body, axis) * pull,
  );
  const out = document.createElement("canvas");
  out.width = out.height = SIZE;
  const pen = out.getContext("2d");
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, SIZE, SIZE);
  pen.imageSmoothingQuality = "high";
  const scale = SIZE / side;
  pen.drawImage(
    flat,
    SIZE / 2 - centre[0] * scale,
    SIZE / 2 - centre[1] * scale,
    flat.width * scale,
    flat.height * scale,
  );
  return { url: out.toDataURL("image/jpeg", 0.86), turn: pick.turn, lit: pick.lit };
}
