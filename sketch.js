// a digital you — pixelized imprint
// background subtraction + chunky cells + sparse color flecks

let video;
let bgFrame = null;
let needsBgCapture = true;

let cellSize = 18;
let threshold = 60;        // color-distance threshold for foreground
let colorChance = 0.03;    // ~3% of foreground cells render as color
let dropChance = 0.015;    // ~1.5% of foreground cells skipped (broken edge)
let hudVisible = true;

// curated saturated palette — reads well through diffusion paper
const palette = [
  [230, 30, 50],     // red
  [255, 200, 0],     // yellow
  [0, 180, 220],     // cyan
  [220, 40, 180],    // magenta
  [40, 200, 90],     // green
];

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

  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);
  const thresholdSq = threshold * threshold * 3; // squared distance across 3 channels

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

      if (distSq < thresholdSq) continue; // background, leave white

      // Foreground cell.
      if (Math.random() < dropChance) continue;

      const px = gx * cellSize;
      const py = gy * cellSize;

      if (Math.random() < colorChance) {
        const c = palette[Math.floor(Math.random() * palette.length)];
        fill(c[0], c[1], c[2]);
      } else {
        fill(0);
      }
      rect(px, py, cellSize, cellSize);
    }
  }

  if (hudVisible) drawHud();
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
  text(`cell ${cellSize}  thr ${threshold}`, 8, 8);
}

function keyPressed() {
  if (key === "b" || key === "B") {
    captureBackground();
  } else if (key === "+" || key === "=") {
    cellSize = Math.min(60, cellSize + 2);
  } else if (key === "-" || key === "_") {
    cellSize = Math.max(4, cellSize - 2);
  } else if (key === "]") {
    threshold = Math.min(200, threshold + 5);
  } else if (key === "[") {
    threshold = Math.max(5, threshold - 5);
  } else if (key === "h" || key === "H") {
    hudVisible = !hudVisible;
    const hint = document.getElementById("hint");
    if (hint) hint.style.display = hudVisible ? "" : "none";
  }
}
