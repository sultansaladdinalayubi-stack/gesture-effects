// Efek visual di canvas 2D (port dari effects.py).

const TAU = Math.PI * 2;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

export class Effect {
  constructor() {
    this.level = 0;
    this.fadeIn = 4.0;
    this.fadeOut = 2.5;
  }

  fade(active, dt) {
    if (active) this.level = Math.min(1, this.level + this.fadeIn * dt);
    else this.level = Math.max(0, this.level - this.fadeOut * dt);
  }
}

export class Rain extends Effect {
  constructor(w, h, count = 260) {
    super();
    this.w = w;
    this.h = h;
    this.count = count;
    this.x = Array.from({ length: count }, () => rand(0, w));
    this.y = Array.from({ length: count }, () => rand(0, h));
    this.speed = Array.from({ length: count }, () => rand(600, 1100));
    this.length = Array.from({ length: count }, () => rand(15, 40));
  }

  update(active, dt) {
    this.fade(active, dt);
    for (let i = 0; i < this.count; i += 1) {
      this.y[i] += this.speed[i] * dt;
      this.x[i] -= 60 * dt;
      if (this.y[i] - this.length[i] > this.h || this.x[i] < -20) {
        this.y[i] = rand(-60, 0);
        this.x[i] = rand(0, this.w + 100);
      }
    }
  }

  draw(ctx) {
    if (this.level <= 0.01) return;
    ctx.fillStyle = `rgba(20, 50, 90, ${0.35 * this.level})`;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.strokeStyle = "rgb(220, 235, 255)";
    ctx.lineWidth = 1;
    const visible = Math.floor(this.count * this.level);
    ctx.beginPath();
    for (let i = 0; i < visible; i += 1) {
      const x = this.x[i];
      const y = this.y[i];
      const len = this.length[i];
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * 0.12, y - len);
    }
    ctx.stroke();
  }
}

function heartPoints(n = 40) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const t = (i / (n - 1)) * TAU;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([x / 17, y / 17]);
  }
  return pts;
}

const HEART = heartPoints();

export class Hearts extends Effect {
  constructor(w, h) {
    super();
    this.w = w;
    this.h = h;
    this.items = [];
    this.acc = 0;
    this.clock = 0;
    this.origin = null;
  }

  setOrigin(origin) {
    if (!origin) {
      this.origin = null;
      return;
    }
    if (!this.origin) {
      this.origin = { x: origin.x, y: origin.y };
    } else {
      this.origin.x += (origin.x - this.origin.x) * 0.35;
      this.origin.y += (origin.y - this.origin.y) * 0.35;
    }
  }

  update(active, dt, origin = null) {
    this.fade(active, dt);
    this.clock += dt;
    this.setOrigin(origin);
    if (active) {
      this.acc += dt * 28;
      while (this.acc >= 1) {
        this.acc -= 1;
        const size = rand(16, 48);
        if (this.origin) {
          const angle = rand(0, Math.PI);
          const speed = rand(70, 210);
          this.items.push({
            x: this.origin.x + rand(-18, 18),
            y: this.origin.y + rand(-12, 12),
            size,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            phase: rand(0, TAU),
          });
        } else {
          this.items.push({
            x: rand(0, this.w),
            y: this.h + size,
            size,
            vx: 0,
            vy: rand(90, 260),
            phase: rand(0, TAU),
          });
        }
      }
    }
    for (const it of this.items) {
      it.y -= it.vy * dt;
      it.x += it.vx * dt;
      it.vx *= 0.995;
    }
    this.items = this.items.filter((it) => it.y > -it.size * 2);
  }

  draw(ctx) {
    ctx.fillStyle = `rgba(255, 150, 203, ${0.15 * this.level})`;
    ctx.fillRect(0, 0, this.w, this.h);
    if (!this.items.length) return;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "rgb(255, 0, 0)";
    for (const it of this.items) {
      const sway = Math.sin(this.clock * 2 + it.phase) * 14;
      ctx.save();
      ctx.translate(it.x + sway, it.y);
      ctx.scale(it.size, it.size);
      ctx.beginPath();
      ctx.moveTo(HEART[0][0], HEART[0][1]);
      for (let i = 1; i < HEART.length; i += 1) ctx.lineTo(HEART[i][0], HEART[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

export class Disco extends Effect {
  static GOLD = [[255, 175, 70], [255, 200, 95], [255, 215, 120]];
  static PINK = [[255, 70, 150], [245, 85, 185]];

  constructor(w, h, beams = 18, sparkles = 45) {
    super();
    this.w = w;
    this.h = h;
    this.beams = beams;
    this.clock = 0;
    this.speed = Array.from({ length: beams }, () => rand(0.6, 1.4));
    this.phase = Array.from({ length: beams }, () => rand(0, TAU));
    this.sparkles = Array.from({ length: sparkles }, () => [rand(0, w), rand(0, h), rand(0, TAU)]);
    this.rays = document.createElement("canvas");
    this.maskCanvas = document.createElement("canvas");
    this.person = document.createElement("canvas");
    this.center = null;
    this.velX = 0;
    this.lean = 0;
    this.dt = 1 / 60;
  }

  update(active, dt) {
    this.fade(active, dt);
    this.clock += dt;
    this.dt = Math.min(dt, 0.1);
  }

  _ensureSize(w, h) {
    if (this.rays.width !== w || this.rays.height !== h) {
      this.rays.width = w;
      this.rays.height = h;
      this.person.width = w;
      this.person.height = h;
    }
  }

  // Kembalikan titik asal sinar dari mask + siapkan maskCanvas, atau null
  // kalau tidak ada orang. Model ini menandai orang dengan nilai 0.
  _prepareMask(mask, w, h) {
    const mw = mask.width;
    const mh = mask.height;
    if (this.maskCanvas.width !== mw || this.maskCanvas.height !== mh) {
      this.maskCanvas.width = mw;
      this.maskCanvas.height = mh;
      this.maskImage = this.maskCanvas.getContext("2d").createImageData(mw, mh);
    }
    const data = this.maskImage.data;
    const raw = mask.getAsUint8Array();
    const hist = new Uint32Array(64);
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    for (let i = 0; i < raw.length; i += 1) {
      const person = raw[i] === 0;
      const p = i * 4;
      data[p + 3] = person ? 255 : 0;
      if (person) {
        const x = i % mw;
        const y = (i / mw) | 0;
        sumX += x;
        sumY += y;
        count += 1;
        hist[Math.min(63, ((y * 64) / mh) | 0)] += 1;
      }
    }
    this.maskCanvas.getContext("2d").putImageData(this.maskImage, 0, 0);
    if (!count) return null;
    let acc = 0;
    let bin = 0;
    for (; bin < 64; bin += 1) {
      acc += hist[bin];
      if (acc >= count * 0.35) break;
    }
    const cy = ((bin + 0.5) / 64) * mh;
    const cx = sumX / count;
    // Kanvas menampilkan video versi cermin, jadi x dibalik.
    return { x: (1 - cx / mw) * w, y: (cy / mh) * h };
  }

  _capturePerson(ctx, w, h) {
    const p = this.person.getContext("2d");
    p.clearRect(0, 0, w, h);
    p.drawImage(ctx.canvas, 0, 0, w, h);
    p.globalCompositeOperation = "destination-in";
    p.filter = `blur(${Math.max(1, w * 0.004)}px)`;
    // Mask berasal dari video asli, sedangkan kanvas menampilkan versi cermin.
    p.save();
    p.translate(w, 0);
    p.scale(-1, 1);
    p.drawImage(this.maskCanvas, 0, 0, w, h);
    p.restore();
    p.filter = "none";
    p.globalCompositeOperation = "source-over";
    return this.person;
  }

  draw(ctx, mask = null) {
    if (this.level <= 0.01) return;
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    this._ensureSize(w, h);

    let origin = null;
    let personCanvas = null;
    if (mask) {
      origin = this._prepareMask(mask, w, h);
      if (origin) personCanvas = this._capturePerson(ctx, w, h);
    }
    // Pusat sinar mengikuti badan: dikejar cepat (~50 ms) supaya responsif,
    // dengan kecepatan horizontal untuk memiringkan sinar sesuai arah gerak.
    if (origin) {
      if (!this.center || this.level < 0.05) {
        this.center = { x: origin.x, y: origin.y };
        this.velX = 0;
      } else {
        const k = 1 - Math.exp(-this.dt / 0.05);
        const prevX = this.center.x;
        this.center.x += (origin.x - this.center.x) * k;
        this.center.y += (origin.y - this.center.y) * k;
        const rawVx = Math.max(-900, Math.min(900, (this.center.x - prevX) / Math.max(this.dt, 1e-3)));
        this.velX += (rawVx - this.velX) * (1 - Math.exp(-this.dt / 0.08));
      }
    }
    const cx = this.center ? this.center.x : w / 2;
    const cy = this.center ? this.center.y : h * 0.55;
    const targetLean = Math.max(-0.45, Math.min(0.45, -this.velX * 0.0007));
    this.lean += (targetLean - this.lean) * (1 - Math.exp(-this.dt / 0.1));

    ctx.fillStyle = `rgba(30, 12, 25, ${0.45 * this.level})`;
    ctx.fillRect(0, 0, w, h);

    const rctx = this.rays.getContext("2d");
    rctx.clearRect(0, 0, w, h);
    const reach = Math.max(w, h) * 1.3;
    const step = TAU / this.beams;
    for (let i = 0; i < this.beams; i += 1) {
      const angle = i * step + this.clock * 0.35 + this.lean;
      const pulse = Math.sin(this.clock * this.speed[i] + this.phase[i]);
      const half = step * 0.3;
      const r = reach * (0.75 + 0.25 * pulse);
      const palette = i % 5 === 2 ? Disco.PINK : Disco.GOLD;
      const c = palette[i % palette.length];
      rctx.beginPath();
      rctx.moveTo(cx, cy);
      rctx.lineTo(cx + Math.cos(angle - half) * r, cy + Math.sin(angle - half) * r);
      rctx.lineTo(cx + Math.cos(angle + half) * r, cy + Math.sin(angle + half) * r);
      rctx.closePath();
      rctx.fillStyle = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
      rctx.fill();
    }

    ctx.save();
    ctx.filter = `blur(${Math.max(2, w * 0.015)}px)`;
    ctx.globalAlpha = 0.6 * this.level;
    ctx.drawImage(this.rays, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.35 * this.level;
    ctx.drawImage(this.rays, 0, 0);
    ctx.restore();

    ctx.fillStyle = "rgb(255, 245, 225)";
    for (const [x, y, ph] of this.sparkles) {
      const tw = (Math.sin(this.clock * 6 + ph) + 1) / 2;
      if (tw > 0.55) {
        ctx.beginPath();
        ctx.arc(x, y, 1 + tw * 2, 0, TAU);
        ctx.fill();
      }
    }

    if (personCanvas) ctx.drawImage(personCanvas, 0, 0);
  }
}
