/*
 * chart.js — a tiny dependency-free line chart drawn on a <canvas>.
 * Renders weight (kg) over time. Handles high-DPI screens and resizing.
 */
(function (global) {
  "use strict";

  var TOD_HOUR = { morning: 8, afternoon: 14, evening: 20 };

  // Convert an entry to a millisecond timestamp for x-axis positioning.
  function entryTime(e) {
    var parts = e.date.split("-");
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setHours(TOD_HOUR[e.timeOfDay] || 12, 0, 0, 0);
    return d.getTime();
  }

  function niceDate(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }

  function draw(canvas, entries) {
    var ctx = canvas.getContext("2d");
    var dpr = global.devicePixelRatio || 1;
    var cssW = canvas.clientWidth || 320;
    var cssH = canvas.clientHeight || 220;

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    if (!entries.length) return;

    var padL = 38, padR = 12, padT = 14, padB = 26;
    var plotW = cssW - padL - padR;
    var plotH = cssH - padT - padB;

    var pts = entries.map(function (e) {
      return { t: entryTime(e), w: e.weight };
    });

    var minT = pts[0].t, maxT = pts[pts.length - 1].t;
    var minW = Infinity, maxW = -Infinity;
    pts.forEach(function (p) { minW = Math.min(minW, p.w); maxW = Math.max(maxW, p.w); });

    // Pad the weight range a little so the line isn't glued to the edges.
    var wRange = maxW - minW || 1;
    minW -= wRange * 0.15;
    maxW += wRange * 0.15;
    var tRange = maxT - minT || 1;

    function x(t) { return padL + (pts.length === 1 ? plotW / 2 : ((t - minT) / tRange) * plotW); }
    function y(w) { return padT + (1 - (w - minW) / (maxW - minW)) * plotH; }

    // Y gridlines + labels (4 steps).
    ctx.font = "11px -apple-system, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#94a3b8";
    ctx.strokeStyle = "#eef2f6";
    ctx.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
      var wv = minW + (maxW - minW) * (i / 4);
      var yy = y(wv);
      ctx.beginPath();
      ctx.moveTo(padL, yy);
      ctx.lineTo(cssW - padR, yy);
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(wv.toFixed(1), padL - 6, yy);
    }

    // X labels: first, middle, last.
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    var xLabels = pts.length === 1 ? [pts[0]] : [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]];
    xLabels.forEach(function (p) {
      ctx.fillText(niceDate(p.t), x(p.t), cssH - padB + 8);
    });

    // Area fill under the line.
    var grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, "rgba(20,184,166,0.25)");
    grad.addColorStop(1, "rgba(20,184,166,0)");
    ctx.beginPath();
    pts.forEach(function (p, idx) {
      var px = x(p.t), py = y(p.w);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.lineTo(x(pts[pts.length - 1].t), padT + plotH);
    ctx.lineTo(x(pts[0].t), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // The line.
    ctx.beginPath();
    pts.forEach(function (p, idx) {
      var px = x(p.t), py = y(p.w);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = "#0f766e";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Points.
    ctx.fillStyle = "#0f766e";
    pts.forEach(function (p) {
      ctx.beginPath();
      ctx.arc(x(p.t), y(p.w), 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  global.WeightChart = { draw: draw };
})(window);
