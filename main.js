import {
  FilesetResolver,
  HandLandmarker,
  ImageSegmenter,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
import { detectGesture, GestureTracker } from "./gestures.js";
import { Rain, Hearts, Disco } from "./effects.js";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const HAND_MODEL = "./hand_landmarker.task";
const SEGMENT_MODEL = "./selfie_segmenter_landscape.tflite";
const TAU = Math.PI * 2;

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const LABELS = {
  none: "Tunjukkan gestur: jempol bawah / love / rock",
  thumbs_down: "Jempol ke bawah -> HUJAN",
  love: "Love -> LOVE",
  rock: "Rock -> DISKO",
};

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("start");
const statusEl = document.getElementById("status");

const tracker = new GestureTracker();
let handLandmarker = null;
let segmenter = null;
let rain = null;
let hearts = null;
let disco = null;
let stream = null;
let running = false;
let lastVideoTime = -1;
let lastTs = 0;
let lastResult = null;
let prevT = 0;

function setStatus(text) {
  statusEl.textContent = text;
}

function showOverlay(show) {
  overlay.classList.toggle("hidden", !show);
}

async function createHandLandmarker(vision) {
  const options = {
    baseOptions: { modelAssetPath: HAND_MODEL, delegate: "GPU" },
    runningMode: "VIDEO",
    numHands: 2,
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.6,
    minTrackingConfidence: 0.5,
  };
  try {
    return await HandLandmarker.createFromOptions(vision, options);
  } catch (err) {
    options.baseOptions.delegate = "CPU";
    return HandLandmarker.createFromOptions(vision, options);
  }
}

async function createSegmenter(vision) {
  const options = {
    baseOptions: { modelAssetPath: SEGMENT_MODEL, delegate: "GPU" },
    runningMode: "VIDEO",
    outputCategoryMask: true,
    outputConfidenceMasks: false,
  };
  try {
    return await ImageSegmenter.createFromOptions(vision, options);
  } catch (err) {
    options.baseOptions.delegate = "CPU";
    return ImageSegmenter.createFromOptions(vision, options);
  }
}

function cameraErrorText(err) {
  if (!navigator.mediaDevices) {
    return "Kamera butuh alamat http://localhost. Jalankan dulu server lokal (lihat README).";
  }
  switch (err.name) {
    case "NotAllowedError":
      return "Izin kamera ditolak. Klik ikon kamera di address bar lalu pilih Allow, kemudian muat ulang.";
    case "NotFoundError":
      return "Kamera tidak ditemukan di perangkat ini.";
    case "NotReadableError":
      return "Kamera sedang dipakai aplikasi lain (Zoom, Teams, Chrome tab lain). Tutup dulu.";
    default:
      return `Kamera gagal dibuka: ${err.message}`;
  }
}

async function start() {
  if (running) return;
  startBtn.disabled = true;
  setStatus("Meminta izin kamera…");
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 960, height: 540 },
      audio: false,
    });
  } catch (err) {
    setStatus(cameraErrorText(err));
    startBtn.disabled = false;
    return;
  }

  video.srcObject = stream;
  await new Promise((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Video kamera gagal dimuat."));
  });
  await video.play();

  canvas.width = video.videoWidth || 960;
  canvas.height = video.videoHeight || 540;
  rain = new Rain(canvas.width, canvas.height);
  hearts = new Hearts(canvas.width, canvas.height);
  disco = new Disco(canvas.width, canvas.height);

  setStatus("Memuat model AI… (butuh internet saat pertama kali)");
  try {
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    handLandmarker = await createHandLandmarker(vision);
    segmenter = await createSegmenter(vision);
  } catch (err) {
    setStatus(`Gagal memuat model: ${err.message}. Pastikan internet aktif dan file model ada di folder induk.`);
    startBtn.disabled = false;
    return;
  }

  showOverlay(false);
  prevT = performance.now();
  running = true;
  requestAnimationFrame(frame);
}

function drawVideoFrame() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, w, h);
  ctx.restore();
}

function drawHand(lm) {
  const w = canvas.width;
  const h = canvas.height;
  const pts = lm.map((p) => [(1 - p.x) * w, p.y * h]);
  ctx.strokeStyle = "rgba(0, 220, 0, 0.9)";
  ctx.lineWidth = Math.max(2, w * 0.002);
  ctx.beginPath();
  for (const [a, b] of HAND_CONNECTIONS) {
    ctx.moveTo(pts[a][0], pts[a][1]);
    ctx.lineTo(pts[b][0], pts[b][1]);
  }
  ctx.stroke();
  ctx.fillStyle = "rgb(255, 60, 40)";
  for (const [x, y] of pts) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(3, w * 0.004), 0, TAU);
    ctx.fill();
  }
}

function drawLabel(text) {
  const w = canvas.width;
  const h = canvas.height;
  const size = Math.max(16, w * 0.023);
  ctx.font = `600 ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, size * 0.22);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
  ctx.fillStyle = "#fff";
  ctx.strokeText(text, w * 0.02, h - size * 0.9);
  ctx.fillText(text, w * 0.02, h - size * 0.9);
}

function loveOriginFrom(hands) {
  const w = canvas.width;
  const h = canvas.height;
  const avg = (index) => {
    let x = 0;
    let y = 0;
    for (const lm of hands) {
      x += lm[index].x;
      y += lm[index].y;
    }
    return [x / hands.length, y / hands.length];
  };
  const [tx, ty] = avg(4);
  const [ix, iy] = avg(8);
  return { x: (1 - (tx + ix) / 2) * w, y: ((ty + iy) / 2) * h };
}

function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  if (video.readyState < 2) return;

  const dt = Math.min((now - prevT) / 1000, 0.1);
  prevT = now;
  const ts = Math.max(Math.floor(now), lastTs + 1);
  lastTs = ts;

  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    lastResult = handLandmarker.detectForVideo(video, ts);
  }
  const hands = lastResult ? lastResult.landmarks : [];
  const gesture = tracker.update(detectGesture(hands, canvas.width, canvas.height));

  drawVideoFrame();
  rain.update(gesture === "thumbs_down", dt);
  rain.draw(ctx);
  const loveOrigin = gesture === "love" && hands.length >= 2 ? loveOriginFrom(hands) : null;
  hearts.update(gesture === "love", dt, loveOrigin);
  hearts.draw(ctx);

  disco.update(gesture === "rock", dt);
  let segResult = null;
  let mask = null;
  if (disco.level > 0.01) {
    try {
      segResult = segmenter.segmentForVideo(video, ts);
      mask = segResult.categoryMask;
    } catch (err) {
      console.warn("Segmentasi gagal:", err);
    }
  }
  disco.draw(ctx, mask);
  try {
    segResult?.close?.();
  } catch (err) {
    // mask sudah selesai dipakai
  }

  for (const lm of hands) drawHand(lm);
  drawLabel(LABELS[gesture ?? "none"]);
}

startBtn.addEventListener("click", start);
