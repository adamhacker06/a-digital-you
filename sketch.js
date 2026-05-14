// a digital you — pixelized imprint
// background subtraction + chunky cells + sparse color flecks

let video;
let bgFrame = null;
let needsBgCapture = true;

let cellSize = 18;
let autoCell = true;       // automatic cell-size mode (default). Toggle with 'a'.
let autoCellMin = 1;       // smallest auto cell size
let autoCellMax = 32;      // largest auto cell size
let autoCellSpeed = 0.012; // how fast the size drifts (Perlin noise step per frame)
let autoCellNoiseT = 0;    // Perlin noise time
let threshold = 60;        // color-distance threshold for foreground
let colorChance = 0.03;    // ~3% of foreground cells render as live color (boosted)
let dropChance = 0.015;    // ~1.5% of foreground cells skipped (broken edge)
let bgWhiteChance = 0.005; // fraction of cells held as pure white at any time
let bgWhiteRefreshFrames = 90; // how often (in frames) to swap one white cell for another
let whiteCells = new Set();    // persistent set of "white" cell indices (gx + gy * cols)
let lastCols = 0, lastRows = 0;
let bgFadeAmount = 0.88;   // 0..1: how much we lift background cells toward white (higher = fainter feed)
let hudVisible = true;

const VIDEO_W = 320;
const VIDEO_H = 240;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noStroke();

  video = createCapture(VIDEO, () => {
    // ready
  });
  video.size(VIDEO_W, VIDEO_H);
  video.hide();

  background(255);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function captureBackground() {
  if (!video || video.width === 0) return;
  video.loadPixels();
  if (video.pixels.length === 0) return;
  bgFrame = new Uint8ClampedArray(video.pixels);
  needsBgCapture = false;
}

function draw() {
  background(255);

  if (!video || video.width === 0 || video.height === 0) {
    drawWaiting("starting camera…");
    return;
  }

  video.loadPixels();
  if (video.pixels.length === 0) {
    drawWaiting("waiting for video…");
    return;
  }

  // Auto-grab a first background once video is producing frames.
  if (needsBgCapture) {
    captureBackground();
  }

  if (!bgFrame) {
    drawWaiting("press b with no one in frame to set background");
    return;
  }

  // Aspect-fit the video into the canvas (cover) so the imprint fills the screen.
  const canvasAspect = width / height;
  const videoAspect = VIDEO_W / VIDEO_H;
  let sampleW, sampleH, sampleX, sampleY;
  if (canvasAspect > videoAspect) {
    // canvas is wider — match width, crop video height
    sampleW = VIDEO_W;
    sampleH = VIDEO_W / canvasAspect;
    sampleX = 0;
    sampleY = (VIDEO_H - sampleH) / 2;
  } else {
    sampleH = VIDEO_H;
    sampleW = VIDEO_H * canvasAspect;
    sampleX = (VIDEO_W - sampleW) / 2;
    sampleY = 0;
  }

  // Automatic cell-size mode: smoothly drift size with Perlin noise, with
  // small additive jitter so it doesn't feel too regular.
  if (autoCell) {
    autoCellNoiseT += autoCellSpeed;
    const n = noise(autoCellNoiseT);
    const base = autoCellMin + (autoCellMax - autoCellMin) * n;
    cellSize = Math.max(autoCellMin, Math.round(base));
  }

  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);
  const thresholdSq = threshold * threshold * 3; // squared distance across 3 channels

  // Maintain a stable set of "white" background cells. Reseed if the grid
  // changed; otherwise just swap one out every bgWhiteRefreshFrames frames.
  const totalCells = cols * rows;
  const targetWhite = Math.max(1, Math.floor(totalCells * bgWhiteChance));
  if (cols !== lastCols || rows !== lastRows) {
    whiteCells = new Set();
    while (whiteCells.size < targetWhite) {
      whiteCells.add(Math.floor(Math.random() * totalCells));
    }
    lastCols = cols;
    lastRows = rows;
  } else if (frameCount % bgWhiteRefreshFrames === 0 && whiteCells.size > 0) {
    // remove one random member, add one fresh one — slow drift
    const arr = Array.from(whiteCells);
    whiteCells.delete(arr[Math.floor(Math.random() * arr.length)]);
    while (whiteCells.size < targetWhite) {
      whiteCells.add(Math.floor(Math.random() * totalCells));
    }
  }

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      // Map this cell to a video pixel. Mirror horizontally.
      const u = (gx + 0.5) / cols;
      const v = (gy + 0.5) / rows;
      const vx = Math.floor(sampleX + (1 - u) * sampleW); // mirror
      const vy = Math.floor(sampleY + v * sampleH);

      const idx = (vy * VIDEO_W + vx) * 4;
      if (idx < 0 || idx + 2 >= video.pixels.length) continue;

      const r = video.pixels[idx];
      const g = video.pixels[idx + 1];
      const b = video.pixels[idx + 2];

      const br = bgFrame[idx];
      const bg = bgFrame[idx + 1];
      const bb = bgFrame[idx + 2];

      const dr = r - br;
      const dg = g - bg;
      const db = b - bb;
      const distSq = dr * dr + dg * dg + db * db;

      const px = gx * cellSize;
      const py = gy * cellSize;

      if (distSq < thresholdSq) {
        // Background cell — barely visible live feed, with rare white punch-outs.
        const cellIndex = gy * cols + gx;
        if (whiteCells.has(cellIndex)) {
          fill(255);
        } else {
          // lerp toward white by bgFadeAmount
          const fr = r + (255 - r) * bgFadeAmount;
          const fg = g + (255 - g) * bgFadeAmount;
          const fb = b + (255 - b) * bgFadeAmount;
          fill(fr, fg, fb);
        }
        rect(px, py, cellSize, cellSize);
        continue;
      }

      // Foreground cell.
      if (Math.random() < dropChance) continue;

      if (Math.random() < colorChance) {
        // Use the live pixel's own color, but punch up saturation/contrast so
        // it survives the diffusion paper.
        const boosted = boostColor(r, g, b);
        fill(boosted[0], boosted[1], boosted[2]);
      } else {
        fill(0);
      }
      rect(px, py, cellSize, cellSize);
    }
  }

  if (hudVisible) drawHud();
}

// Boost a sampled RGB toward the nearest pure-hue corner so it punches
// through diffusion paper. Pull each channel away from the mid-gray of the
// pixel: channels above the average get pushed up, ones below get pushed down.
function boostColor(r, g, b) {
  const avg = (r + g + b) / 3;
  const amt = 1.6; // >1 = more saturated; tune for taste
  const br = Math.max(0, Math.min(255, avg + (r - avg) * amt));
  const bg = Math.max(0, Math.min(255, avg + (g - avg) * amt));
  const bb = Math.max(0, Math.min(255, avg + (b - avg) * amt));
  // Also lift overall brightness a bit so dim live pixels still read.
  const lift = 30;
  return [
    Math.min(255, br + lift),
    Math.min(255, bg + lift),
    Math.min(255, bb + lift),
  ];
}

function drawWaiting(msg) {
  fill(120);
  textFont("system-ui");
  textSize(14);
  textAlign(CENTER, CENTER);
  text(msg, width / 2, height / 2);
}

function drawHud() {
  fill(180);
  textFont("system-ui");
  textSize(11);
  textAlign(LEFT, TOP);
  text(`cell ${cellSize}${autoCell ? " (auto)" : ""}  thr ${threshold}`, 8, 8);
}

function keyPressed() {
  if (key === "b" || key === "B") {
    captureBackground();
  } else if (key === "a" || key === "A") {
    autoCell = !autoCell;
  } else if (key === "+" || key === "=") {
    autoCell = false;
    cellSize = Math.min(60, cellSize + 2);
  } else if (key === "-" || key === "_") {
    autoCell = false;
    cellSize = Math.max(4, cellSize - 2);
  } else if (key === "]") {
    threshold = Math.min(200, threshold + 5);
  } else if (key === "[") {
    threshold = Math.max(5, threshold - 5);
  } else if (key === "f" || key === "F") {
    const fs = fullscreen();
    fullscreen(!fs);
  } else if (key === "h" || key === "H") {
    hudVisible = !hudVisible;
    const hint = document.getElementById("hint");
    if (hint) hint.style.display = hudVisible ? "" : "none";
  }
}
