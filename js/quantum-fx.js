/* Quantum-themed effects: a moving quantum circuit behind the header, and a small
   atom that follows the pointer. Plain canvas, no dependencies. Decorative only:
   nothing runs when the visitor prefers reduced motion, and the atom needs a mouse. */
(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  if (!header) return;

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var TAU = Math.PI * 2;

  /* ---------- Colours come from the CSS tokens, so both themes work ---------- */
  var color = {};
  function hexToRgb(hex) {
    var n = parseInt(hex.trim().slice(1), 16);
    return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255);
  }
  function readColors() {
    var css = getComputedStyle(root);
    color.main = hexToRgb(css.getPropertyValue("--primary"));
    color.sky = hexToRgb(css.getPropertyValue("--sky-strong"));
    color.text = hexToRgb(css.getPropertyValue("--heading"));
    color.onMain = hexToRgb(css.getPropertyValue("--on-primary"));
    color.box = hexToRgb(css.getPropertyValue("--chip"));
  }
  function rgba(c, alpha) { return "rgba(" + c + "," + Math.max(0, Math.min(1, alpha)) + ")"; }

  function makeCanvas(className, parent, first) {
    var c = document.createElement("canvas");
    c.className = className;
    c.setAttribute("aria-hidden", "true");
    parent.insertBefore(c, first ? parent.firstChild : null);
    return c;
  }
  function fit(canvas, w, h) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    return ctx;
  }

  /* ---------- Header circuit ---------- */
  var hCanvas = makeCanvas("fx-header", header, true);
  var hc, W = 0, H = 0, wires = [];
  var hover = { x: 0, on: 0, target: 0 };

  /* One entry per column. "H0" is a Hadamard gate on wire 0; CX, CZ, SW (swap) and
     CCX list their wires in order, with the target last; M is a measurement. */
  var COLUMNS = [
    ["H0", "X2"], ["CX01"], ["S1"], ["RY0", "T2"], ["CZ12"], ["Z0"], ["H1"], ["SW02"], ["Y1"],
    ["RX0", "H2"], ["CX21"], ["T0"], ["RZ1"], ["CCX012"], ["X0", "S2"], ["H1"], ["CX10"], ["M0", "RY2"], ["M1"], ["M2"]
  ];
  var GAP = 58;

  function gateBox(x, y, label, near) {
    var tall = 8 + near, wide = label.length > 1 ? 11 + near : tall, solid = label === "H";
    hc.beginPath();
    if (hc.roundRect) hc.roundRect(x - wide, y - tall, wide * 2, tall * 2, 3);
    else hc.rect(x - wide, y - tall, wide * 2, tall * 2);
    hc.fillStyle = solid ? rgba(color.main, 1) : rgba(color.box, 1);
    hc.fill();
    hc.strokeStyle = rgba(color.main, solid ? 1 : 0.6 + 0.4 * near); hc.lineWidth = 1.2; hc.stroke();
    hc.fillStyle = rgba(solid ? color.onMain : color.text, 1);
    if (label === "M") {
      hc.strokeStyle = rgba(color.text, 0.9);
      hc.beginPath(); hc.arc(x, y + 3.5, 5, Math.PI, TAU); hc.moveTo(x, y + 3.5); hc.lineTo(x + 3.6, y - 3.6); hc.stroke();
      return;
    }
    if (label.length > 1) {
      hc.font = "700 10px Figtree, sans-serif"; hc.fillText("R", x - 3.2, y + 0.5);
      hc.font = "700 8px Figtree, sans-serif"; hc.fillText(label[1].toLowerCase(), x + 4.2, y + 2.6);
    } else {
      hc.font = "700 11px Figtree, sans-serif"; hc.fillText(label, x, y + 0.5);
    }
  }

  function drawGate(code, x, near) {
    var parts = /^([A-Z]+)(\d+)$/.exec(code), name = parts[1];
    var ys = parts[2].split("").map(function (q) { return wires[+q]; });
    if (ys.length === 1) { gateBox(x, ys[0], name, near); return; }

    var target = ys[ys.length - 1], r = 6.5 + near;
    hc.strokeStyle = rgba(color.main, 0.75 + 0.25 * near); hc.lineWidth = 1.4;
    hc.fillStyle = rgba(color.main, 0.85 + 0.15 * near);
    hc.beginPath(); hc.moveTo(x, Math.min.apply(null, ys)); hc.lineTo(x, Math.max.apply(null, ys)); hc.stroke();
    if (name === "SW") {
      ys.forEach(function (y) {
        hc.beginPath(); hc.moveTo(x - 4, y - 4); hc.lineTo(x + 4, y + 4); hc.moveTo(x + 4, y - 4); hc.lineTo(x - 4, y + 4); hc.stroke();
      });
      return;
    }
    (name === "CZ" ? ys : ys.slice(0, -1)).forEach(function (y) {
      hc.beginPath(); hc.arc(x, y, 3 + near * 0.6, 0, TAU); hc.fill();
    });
    if (name === "CZ") return;
    hc.beginPath(); hc.arc(x, target, r, 0, TAU); hc.fillStyle = rgba(color.box, 1); hc.fill(); hc.stroke();
    hc.beginPath(); hc.moveTo(x - r, target); hc.lineTo(x + r, target); hc.moveTo(x, target - r); hc.lineTo(x, target + r); hc.stroke();
  }

  function drawCircuit(t) {
    wires.forEach(function (y, q) {
      hc.beginPath(); hc.moveTo(0, y); hc.lineTo(W, y);
      hc.strokeStyle = rgba(color.sky, 0.42); hc.lineWidth = 1; hc.stroke();
      for (var k = 0; k < 3; k++) {                       /* pulses running along the wire */
        var span = W + 240, x = (t * (70 + 22 * q) + k * span / 3 + q * 130) % span - 60;
        var glow = hc.createLinearGradient(x - 90, 0, x, 0);
        glow.addColorStop(0, rgba(color.main, 0)); glow.addColorStop(1, rgba(color.main, 0.95));
        hc.beginPath(); hc.moveTo(x - 90, y); hc.lineTo(x, y);
        hc.strokeStyle = glow; hc.lineWidth = 2; hc.stroke();
      }
    });
    hc.textAlign = "center"; hc.textBaseline = "middle";
    var shift = (t * 9) % (GAP * COLUMNS.length), first = Math.floor(shift / GAP), count = Math.ceil(W / GAP) + 2;
    for (var i = 0; i < count; i++) {
      var gx = (first + i) * GAP - shift;
      var near = Math.max(0, 1 - Math.abs(gx - hover.x) / 110) * hover.on;
      COLUMNS[(first + i) % COLUMNS.length].forEach(function (code) { drawGate(code, gx, near); });
    }
  }

  /* Nothing is drawn behind the name or the menu: their text always sits on a plain surface. */
  var textZones = [], logo = null;
  function findText() {
    var bar = header.getBoundingClientRect();
    textZones = [[".brand-text", 22], [".site-nav", 40]].map(function (z) {
      var el = header.querySelector(z[0]), r = el && el.getBoundingClientRect();
      return r && r.width && r.top < bar.bottom ? { l: r.left - bar.left - z[1], w: r.width + 2 * z[1], fade: z[1] } : null;
    }).filter(Boolean);
    var brand = header.querySelector(".brand").getBoundingClientRect();
    logo = { l: brand.left - bar.left, w: brand.width };
  }
  function clearText() {
    hc.clearRect(logo.l, 0, logo.w, H);
    hc.globalCompositeOperation = "destination-out";
    textZones.forEach(function (z) {
      var e = z.fade / z.w, g = hc.createLinearGradient(z.l, 0, z.l + z.w, 0);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(e, "#000");
      g.addColorStop(1 - e, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      hc.fillStyle = g; hc.fillRect(z.l, 0, z.w, H);
    });
    hc.globalCompositeOperation = "source-over";
  }

  function sizeHeader() {
    W = header.clientWidth;
    H = parseFloat(getComputedStyle(header.querySelector(".header-inner")).height);
    hCanvas.style.height = H + "px";
    hc = fit(hCanvas, W, H);
    wires = [H * 0.24, H * 0.5, H * 0.76];
    findText();
  }

  /* ---------- Pointer atom: three electrons on tilted orbits ---------- */
  var pCanvas = makeCanvas("fx-pointer", document.body, false);
  var pc, VW = 0, VH = 0, dirty = false, clicks = [];
  var ptr = { x: 0, y: 0, sx: 0, sy: 0, speed: 0, seen: false, alpha: 0, moved: 0, link: 0, overLink: false };

  function sizePointer() { VW = window.innerWidth; VH = window.innerHeight; pc = fit(pCanvas, VW, VH); }

  function drawAtom(t, g) {
    var R = 19 + 8 * ptr.link + Math.min(8, ptr.speed * 0.25);
    for (var e = 0; e < 3; e++) {
      pc.save(); pc.translate(ptr.sx, ptr.sy); pc.rotate(e * Math.PI / 3 + t * 0.25);
      pc.beginPath(); pc.ellipse(0, 0, R, R * 0.38, 0, 0, TAU);
      pc.strokeStyle = rgba(color.sky, 0.38 * g); pc.lineWidth = 1; pc.stroke();
      for (var i = 9; i >= 0; i--) {                      /* the electron and its short tail */
        var a = t * (3.4 + e * 0.5) + e * 2.1 - i * 0.09;
        pc.beginPath(); pc.arc(Math.cos(a) * R, Math.sin(a) * R * 0.38, i ? 1.7 - i * 0.12 : 2.6, 0, TAU);
        pc.fillStyle = rgba(color.main, (i ? 0.34 * (1 - i / 10) : 0.95) * g); pc.fill();
      }
      pc.restore();
    }
  }
  function drawClicks(t, g) {
    clicks = clicks.filter(function (c) { return t - c.t < 0.7; });
    clicks.forEach(function (c) {
      var a = (t - c.t) / 0.7;
      pc.beginPath(); pc.arc(c.x, c.y, a * 44, 0, TAU);
      pc.strokeStyle = rgba(color.main, 0.55 * (1 - a) * g); pc.lineWidth = 1.5; pc.stroke();
    });
  }

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    if (!ptr.seen) { ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.seen = true; }
    else ptr.speed += Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) * 0.12;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.moved = performance.now() / 1000;
    ptr.overLink = !!(e.target.closest && e.target.closest("a, button, summary, video"));
    var bar = header.getBoundingClientRect();
    hover.target = e.clientY >= bar.top && e.clientY < bar.bottom ? 1 : 0;
    if (hover.target) hover.x = e.clientX - bar.left;
  }, { passive: true });
  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "touch") clicks.push({ x: e.clientX, y: e.clientY, t: performance.now() / 1000 });
  }, { passive: true });
  root.addEventListener("pointerleave", function () { ptr.moved = -9; hover.target = 0; });

  /* ---------- Loop ---------- */
  var raf = 0, before = 0;
  function near(from, to, rate, dt) { return from + (to - from) * (1 - Math.exp(-dt * rate)); }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var t = now / 1000, dt = Math.min(0.05, Math.max(0, t - before)); before = t;
    hover.on = near(hover.on, hover.target, 6, dt);
    hc.clearRect(0, 0, W, H);
    drawCircuit(t);
    clearText();

    var show = finePointer.matches && ptr.seen && t - ptr.moved < 2.5 ? 1 : 0;   /* fades out at rest */
    ptr.alpha = near(ptr.alpha, show, show ? 10 : 3, dt);
    ptr.link = near(ptr.link, ptr.overLink ? 1 : 0, 10, dt);
    ptr.speed *= Math.exp(-dt * 6);
    ptr.sx = near(ptr.sx, ptr.x, 22, dt); ptr.sy = near(ptr.sy, ptr.y, 22, dt);
    if (dirty) { pc.clearRect(0, 0, VW, VH); dirty = false; }
    if (ptr.alpha > 0.01) {
      drawAtom(t, ptr.alpha * (1 - 0.6 * ptr.link));      /* steps back over links */
      drawClicks(t, ptr.alpha);
      dirty = true;
    }
  }
  function start() {
    cancelAnimationFrame(raf);
    hc.clearRect(0, 0, W, H); pc.clearRect(0, 0, VW, VH);
    if (document.hidden) return;
    if (reduceMotion.matches) { drawCircuit(0); clearText(); return; }          /* one still picture */
    before = performance.now() / 1000;
    raf = requestAnimationFrame(frame);
  }
  function refresh() { readColors(); sizeHeader(); sizePointer(); start(); }

  refresh();
  window.addEventListener("resize", refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  document.addEventListener("visibilitychange", start);
  reduceMotion.addEventListener("change", start);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", refresh);
  new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
})();
