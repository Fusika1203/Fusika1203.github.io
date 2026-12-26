/* Project page: card language, scroll-driven story, and the tour of the app.
   Without this file the story is a list of pictures and all text stays readable. */
(function () {
  "use strict";

  /* ---------- Example card: English or Vietnamese ---------- */
  var langButtons = document.querySelectorAll(".lang-switch button");
  langButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      langButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      document.querySelectorAll("[data-card]").forEach(function (c) { c.hidden = c.dataset.card !== btn.dataset.lang; });
    });
  });

  /* ---------- Tour: tabs choose the page of the app, the items move the frame on its screenshot ---------- */
  var phone = window.matchMedia("(max-width: 639px)");
  var tours = document.querySelectorAll(".tour"), tabs = Array.prototype.slice.call(document.querySelectorAll(".tour-tabs button"));

  tours.forEach(function (tour) {
    var spot = tour.querySelector(".spot"), zoom = tour.querySelector(".tour-zoom"), img = tour.querySelector("img");
    var items = tour.querySelectorAll(".tour-list button"), current = items[0];
    var srcset = function (name) { return name + "-975.webp 975w, " + name + "-1950.webp 1950w"; };
    var select = function (btn) {
      var s = btn.dataset.spot.split(" ").map(Number), name = btn.dataset.img;
      current = btn;
      ["left", "top", "width", "height"].forEach(function (k, i) { spot.style[k] = s[i] + "%"; });
      items.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      if (name && img.getAttribute("srcset") !== srcset(name)) {
        img.srcset = srcset(name); img.src = name + "-1950.webp"; img.alt = btn.dataset.alt;
      }
      /* On a phone the screenshot is small, so it zooms in on the item. */
      var k = phone.matches ? Math.max(1, Math.min(2.6, 94 / s[2], 94 / s[3])) : 1;
      var shift = function (start, size) { return Math.min(0, Math.max(100 - 100 * k, 50 - (start + size / 2) * k)); };
      zoom.style.setProperty("--k", k);
      zoom.style.transform = k > 1 ? "translate(" + shift(s[0], s[2]) + "%," + shift(s[1], s[3]) + "%) scale(" + k + ")" : "";
    };
    items.forEach(function (btn) {
      btn.addEventListener("click", function () { select(btn); });
      btn.addEventListener("focus", function () { select(btn); });
      btn.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") select(btn); });
    });
    phone.addEventListener("change", function () { select(current); });
    select(current);
    tour.preload = function () {                     /* the other pictures of this page */
      items.forEach(function (b) { if (b.dataset.img) { var i = new Image(); i.sizes = img.sizes; i.srcset = srcset(b.dataset.img); } });
      tour.preload = function () {};
    };
  });

  function openTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab, panel = document.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      if (on && focus !== undefined) panel.preload();
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { openTab(tab, false); });
    tab.addEventListener("keydown", function (e) {
      var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); openTab(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });
  if (tabs.length) openTab(tabs[0]);

  /* ---------- Demo video: jump to a part ---------- */
  var video = document.querySelector(".demo-video");
  document.querySelectorAll(".chapters button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var go = function () { video.currentTime = Number(btn.dataset.t); };
      if (video.readyState) go(); else video.addEventListener("loadedmetadata", go, { once: true });
      video.play();
      video.scrollIntoView({ block: "center" });
    });
  });

  /* ---------- Story: the scroll position chooses the frame ---------- */
  var FRAMES = 36, HOLD = 0.75;                  /* the last part of each scene rests on its final frame */
  var story = document.getElementById("story"), track = document.getElementById("story-track");
  var canvas = document.getElementById("story-canvas");
  if (!story || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  var stage = story.querySelector(".story-stage"), scenes = Array.prototype.slice.call(story.querySelectorAll(".scene"));
  var dots = story.querySelector(".story-dots"), frames = scenes.map(function () { return []; });

  /* A phone held sideways is too low for the stage: it gets the plain list of pictures. */
  var tall = window.matchMedia("(min-height: 480px)");
  function setLive() {
    story.classList.toggle("is-live", tall.matches);
    canvas.hidden = dots.hidden = !tall.matches;
  }
  setLive();
  tall.addEventListener("change", setLive);
  new ResizeObserver(function () { story.style.setProperty("--stage-h", stage.offsetHeight + "px"); }).observe(stage);

  function load(scene) {
    if (!frames[scene] || frames[scene].length) return;
    for (var step = 6, i; step; step = step === 6 ? 1 : 0) {      /* every sixth frame first, then the rest */
      for (i = 0; i < FRAMES; i += step) {
        if (frames[scene][i]) continue;
        var img = new Image();
        img.decoding = "async";
        img.onload = function () { shown = ""; };       /* redraw when a better frame arrives */
        img.src = "../assets/genai/story/" + (scene + 1) + "/" + (i < 10 ? "0" : "") + i + ".webp";
        frames[scene][i] = img;
      }
    }
  }
  /* The nearest frame that has loaded, so a slow connection shows an earlier picture, not a gap. */
  function ready(scene, i) {
    var list = frames[scene] || [];
    for (var d = 0; d < FRAMES; d++) {
      var a = list[i - d], b = list[i + d];
      if (a && a.complete && a.naturalWidth) return a;
      if (b && b.complete && b.naturalWidth) return b;
    }
    return null;
  }

  /* The play starts when the section reaches the header, and ends when the stage is released. */
  var header = parseFloat(getComputedStyle(story).scrollMarginTop);
  function length() { return track.offsetHeight - stage.offsetHeight - (parseFloat(getComputedStyle(stage).top) - header); }
  function start() { return track.getBoundingClientRect().top - header; }
  function target() { return Math.max(0, Math.min(0.9999, -start() / length())) * scenes.length; }

  scenes.forEach(function (li, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Scene " + (i + 1) + ": " + li.querySelector("h3").textContent);
    b.addEventListener("click", function () {
      window.scrollTo(0, window.scrollY + start() + length() * (i + HOLD) / scenes.length);
    });
    dots.appendChild(b);
  });

  var pos = 0, shown = "", active = 0, running = false, before = 0;
  function draw() {
    var scene = Math.floor(pos), f = pos - scene;
    var img = ready(scene, Math.min(FRAMES - 1, Math.floor(f / HOLD * FRAMES)));
    var key = scene + ":" + f.toFixed(3);
    if (img && key !== shown) {
      ctx.globalAlpha = 1;
      var last = f < 0.07 && scene > 0 ? ready(scene - 1, FRAMES - 1) : null;    /* short cross-fade */
      if (last) { ctx.drawImage(last, 0, 0, W, H); ctx.globalAlpha = f / 0.07; }
      ctx.drawImage(img, 0, 0, W, H);
      ctx.globalAlpha = 1;
      shown = key;
    }
    if (scene !== active) {
      scenes[active].classList.remove("is-on"); scenes[scene].classList.add("is-on");
      active = scene; load(scene); load(scene + 1); load(scene + 2); load(scene - 1);
    }
    Array.prototype.forEach.call(dots.children, function (b, i) {
      b.style.setProperty("--p", i < scene ? 1 : i > scene ? 0 : Math.min(1, f / HOLD).toFixed(3));
      if (i === scene) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }
  function tick(now) {
    if (!running) return;
    if (tall.matches) {
      var goal = target(), gap = goal - pos;
      /* Follow the scroll closely (about 0.1 s behind); a jump to another place is shown at once. */
      pos = Math.abs(gap) > 1.2 || Math.abs(gap) < 0.002 ? goal : pos + gap * (1 - Math.exp((before - now) / 40));
      draw();
    }
    before = now;
    requestAnimationFrame(tick);
  }
  /* A jump back to the story shows the right scene from the first moment. */
  window.addEventListener("scroll", function () {
    var box = track.getBoundingClientRect();
    if (!running && tall.matches && box.top < window.innerHeight && box.bottom > 0) { pos = target(); draw(); }
  }, { passive: true });
  new IntersectionObserver(function (entries) {
    var on = entries[entries.length - 1].isIntersecting;
    if (on && !running) {
      running = true; before = performance.now(); pos = target();
      var scene = Math.floor(pos); load(scene); load(scene + 1); load(scene + 2);
      requestAnimationFrame(tick);
    }
    running = on;
  }, { rootMargin: "60% 0px" }).observe(track);
})();
