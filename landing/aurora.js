/* Decorative neon ribbons behind the page (dark theme only). Pauses when hidden, one still frame for reduced motion. */
(function () {
  var cv = document.getElementById("aurora");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var R = [
    { hue: 74, amp: 0.13, f: 1.6, s: 0.22, y: 0.62, w: 0.1, a: 0.34 },
    { hue: 96, amp: 0.1, f: 2.3, s: -0.17, y: 0.5, w: 0.07, a: 0.26 },
    { hue: 150, amp: 0.15, f: 1.2, s: 0.13, y: 0.72, w: 0.12, a: 0.2 },
    { hue: 190, amp: 0.09, f: 2.9, s: -0.25, y: 0.42, w: 0.06, a: 0.18 },
    { hue: 62, amp: 0.12, f: 1.9, s: 0.19, y: 0.34, w: 0.08, a: 0.2 }
  ];
  var STR = 26, STEPS = 70, W = 0, H = 0, dpr = 1, raf = 0, px = 0, py = 0, tx = 0, ty = 0, vis = true;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter"; ctx.lineWidth = 1.15;
    var sy = Math.min(window.scrollY, 1400) * 0.18, dim = 1 - Math.min(window.scrollY, 1000) / 1000 * 0.62;
    R.forEach(function (r, k) {
      for (var j = 0; j < STR; j++) {
        var o = j / (STR - 1) * 2 - 1;
        ctx.beginPath();
        for (var i = 0; i <= STEPS; i++) {
          var u = i / STEPS, x = u * (W + 160) - 80 + px * (10 + k * 5);
          var tw = 0.5 + 0.5 * Math.sin(u * 3.1 + t * 0.35 * r.s * 4 + k * 1.7);
          var y = H * r.y - sy * (0.6 + k * 0.12) + py * (8 + k * 4) + H * r.amp * Math.sin(u * r.f * 3 + t * r.s + k) + H * r.amp * 0.55 * Math.sin(u * r.f * 5.3 - t * r.s * 1.4 + k * 2.3) + o * H * r.w * (0.15 + tw);
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        var edge = 1 - Math.abs(o) * 0.75;
        ctx.strokeStyle = "hsla(" + (r.hue + o * 14) + ",92%," + (58 + edge * 10) + "%," + Math.min(1, r.a * edge * 1.5 * dim) + ")";
        ctx.stroke();
      }
    });
    ctx.globalCompositeOperation = "source-over";
  }
  size();
  if (reduce) draw(4);
  else {
    var t0 = performance.now();
    (function loop(now) {
      px += (tx - px) * 0.04; py += (ty - py) * 0.04;
      if (vis && document.documentElement.getAttribute("data-theme") !== "light") draw((now - t0) / 1000);
      raf = requestAnimationFrame(loop);
    })(t0);
  }
  window.addEventListener("resize", function () { size(); if (reduce) draw(4); });
  window.addEventListener("pointermove", function (e) { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  document.addEventListener("visibilitychange", function () { vis = !document.hidden; });
})();
