var U = window.__ui,
  el = U.el,
  btn = U.btn,
  run = U.run,
  confirma = U.confirma,
  actions = U.actions,
  UI = window.UI,
  NS = "http://www.w3.org/2000/svg";
function S(tag, a, p) {
  var e = document.createElementNS(NS, tag);
  for (var k in a || {}) e.setAttribute(k, a[k]);
  if (p) p.appendChild(e);
  return e;
}
var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function short(v) {
  v = Number(v) || 0;
  return v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(".", ",") + " mil" : String(Math.round(v));
}
function niceMax(m) {
  if (m <= 0) return 4;
  var p = Math.pow(10, Math.floor(Math.log10(m))),
    f = m / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 5 ? 5 : 10) * p;
}

/* ---------- dica flutuante ---------- */
function tipBox(wrap) {
  var t = el("div", "tip");
  t.hidden = true;
  wrap.appendChild(t);
  return t;
}
function showTip(wrap, tip, x, y, head, rows) {
  tip.textContent = "";
  tip.appendChild(el("b", "", head));
  rows.forEach(function (r) {
    var d = el("div", "tr");
    var i = el("i");
    i.style.background = r[0];
    d.append(i, document.createTextNode(r[1] + ": "), el("strong", "", r[2]));
    tip.appendChild(d);
  });
  tip.hidden = false;
  var w = tip.offsetWidth,
    W = wrap.clientWidth;
  tip.style.left = Math.max(4, Math.min(x - w / 2, W - w - 4)) + "px";
  tip.style.top = Math.max(0, y - tip.offsetHeight - 12) + "px";
}

/* ---------- gráfico de linhas/área ---------- */
function iline(o) {
  var wrap = el("div", "ch"),
    leg = el("div", "chart-legend2"),
    host = el("div", "chs"),
    tip = tipBox(wrap),
    off = {},
    n = o.labels.length;
  wrap.append(leg, host);
  function draw() {
    host.textContent = "";
    var W = 640,
      H = o.h || 220,
      pl = 46,
      pr = 12,
      pt = 12,
      pb = 26,
      w = W - pl - pr,
      h = H - pt - pb;
    var vis = o.series.filter(function (s) {
        return !off[s.name];
      }),
      mx = niceMax(
        Math.max.apply(
          null,
          [0].concat(
            vis.map(function (s) {
              return Math.max.apply(null, s.data.concat([0]));
            })
          )
        )
      );
    var svg = S(
      "svg",
      { viewBox: "0 0 " + W + " " + H, class: "chsvg", role: "img", "aria-label": o.title || "Gráfico" },
      host
    );
    var X = function (i) {
        return pl + (n > 1 ? i / (n - 1) : 0.5) * w;
      },
      Y = function (v) {
        return pt + h - (v / mx) * h;
      };
    for (var g = 0; g <= 4; g++) {
      var yy = pt + h - (g * h) / 4;
      S("line", { x1: pl, x2: W - pr, y1: yy, y2: yy, class: "gl" }, svg);
      var tx = S("text", { x: pl - 8, y: yy + 4, "text-anchor": "end", class: "ax" }, svg);
      tx.textContent = (o.money ? "R$ " : "") + short((mx * g) / 4);
    }
    var step = Math.max(1, Math.ceil(n / 7));
    o.labels.forEach(function (l, i) {
      if (i % step === 0 || i === n - 1) {
        var t = S(
          "text",
          { x: X(i), y: H - 6, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle", class: "ax" },
          svg
        );
        t.textContent = l;
      }
    });
    var gid = "gr" + Math.random().toString(36).slice(2, 7),
      df = S("defs", {}, svg);
    vis.forEach(function (s, si) {
      var pts = s.data.map(function (v, i) {
        return X(i).toFixed(1) + "," + Y(v).toFixed(1);
      });
      if (si === 0 && n > 1) {
        var lg = S("linearGradient", { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 }, df);
        S("stop", { offset: "0%", "stop-color": s.color, "stop-opacity": ".28" }, lg);
        S("stop", { offset: "100%", "stop-color": s.color, "stop-opacity": "0" }, lg);
        S(
          "polygon",
          {
            points: X(0) + "," + (pt + h) + " " + pts.join(" ") + " " + X(n - 1) + "," + (pt + h),
            fill: "url(#" + gid + ")"
          },
          svg
        );
      }
      S(
        "polyline",
        {
          points: pts.join(" "),
          fill: "none",
          stroke: s.color,
          "stroke-width": 2.6,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        },
        svg
      );
    });
    var guide = S("line", { y1: pt, y2: pt + h, class: "guide" }, svg);
    guide.style.display = "none";
    var dots = vis.map(function (s) {
      var c = S("circle", { r: 4.5, fill: s.color, stroke: "#fff", "stroke-width": 2 }, svg);
      c.style.display = "none";
      return c;
    });
    var ov = S("rect", { x: pl, y: pt, width: w, height: h, fill: "transparent", class: "ov" }, svg);
    function move(ev) {
      var r = svg.getBoundingClientRect(),
        px = ((ev.clientX - r.left) / r.width) * W,
        i = n > 1 ? Math.round(((px - pl) / w) * (n - 1)) : 0;
      i = Math.max(0, Math.min(n - 1, i));
      guide.setAttribute("x1", X(i));
      guide.setAttribute("x2", X(i));
      guide.style.display = "";
      vis.forEach(function (s, k) {
        dots[k].setAttribute("cx", X(i));
        dots[k].setAttribute("cy", Y(s.data[i]));
        dots[k].style.display = "";
      });
      var wr = wrap.getBoundingClientRect();
      showTip(
        wrap,
        tip,
        r.left - wr.left + (X(i) / W) * r.width,
        r.top -
          wr.top +
          (Y(
            Math.max.apply(
              null,
              vis
                .map(function (s) {
                  return s.data[i];
                })
                .concat([0])
            )
          ) /
            H) *
            r.height,
        o.full ? o.full[i] : o.labels[i],
        vis.map(function (s) {
          return [s.color, s.name, s.fmt ? s.fmt(s.data[i]) : String(s.data[i])];
        })
      );
    }
    function out() {
      guide.style.display = "none";
      dots.forEach(function (d) {
        d.style.display = "none";
      });
      tip.hidden = true;
    }
    ov.addEventListener("pointermove", move);
    ov.addEventListener("pointerdown", move);
    ov.addEventListener("pointerleave", out);
  }
  leg.textContent = "";
  o.series.forEach(function (s) {
    var tot =
        s.total != null
          ? s.total
          : s.data.reduce(function (a, b) {
              return a + b;
            }, 0),
      b = el("button", "lgd");
    b.type = "button";
    b.setAttribute("aria-pressed", "true");
    var i = el("i");
    i.style.background = s.color;
    b.append(i, document.createTextNode(s.name + " "), el("strong", "", s.fmt ? s.fmt(tot) : String(tot)));
    b.onclick = function () {
      off[s.name] = !off[s.name];
      b.classList.toggle("off", !!off[s.name]);
      b.setAttribute("aria-pressed", String(!off[s.name]));
      draw();
    };
    leg.appendChild(b);
  });
  draw();
  return wrap;
}

/* ---------- barras empilhadas (meses) ---------- */
function ibar(o) {
  var wrap = el("div", "ch"),
    leg = el("div", "chart-legend2"),
    host = el("div", "chs"),
    tip = tipBox(wrap),
    n = o.labels.length;
  wrap.append(leg, host);
  o.series.forEach(function (s) {
    var b = el("span", "lgd static"),
      i = el("i");
    i.style.background = s.color;
    b.append(i, document.createTextNode(s.name));
    leg.appendChild(b);
  });
  var W = 640,
    H = o.h || 230,
    pl = 52,
    pr = 8,
    pt = 12,
    pb = 26,
    w = W - pl - pr,
    h = H - pt - pb,
    tot = o.labels.map(function (_, i) {
      return o.series.reduce(function (a, s) {
        return a + s.data[i];
      }, 0);
    }),
    mx = niceMax(Math.max.apply(null, tot.concat([0])));
  var svg = S(
      "svg",
      { viewBox: "0 0 " + W + " " + H, class: "chsvg", role: "img", "aria-label": o.title || "Gráfico" },
      host
    ),
    bw = w / n;
  for (var g = 0; g <= 4; g++) {
    var yy = pt + h - (g * h) / 4;
    S("line", { x1: pl, x2: W - pr, y1: yy, y2: yy, class: "gl" }, svg);
    var tx = S("text", { x: pl - 8, y: yy + 4, "text-anchor": "end", class: "ax" }, svg);
    tx.textContent = "R$ " + short((mx * g) / 4);
  }
  o.labels.forEach(function (l, i) {
    var x = pl + i * bw + bw * 0.2,
      bwid = bw * 0.6,
      y0 = pt + h,
      grp = S("g", { class: "bar" }, svg);
    S("rect", { x: pl + i * bw, y: pt, width: bw, height: h, fill: "transparent" }, grp);
    o.series.forEach(function (s) {
      var hh = (s.data[i] / mx) * h;
      if (hh > 0) {
        S("rect", { x: x, y: y0 - hh, width: bwid, height: hh, rx: 3, fill: s.color }, grp);
        y0 -= hh;
      }
    });
    var t = S("text", { x: pl + i * bw + bw / 2, y: H - 6, "text-anchor": "middle", class: "ax" }, svg);
    t.textContent = l;
    function show() {
      var r = svg.getBoundingClientRect(),
        wr = wrap.getBoundingClientRect();
      [].forEach.call(svg.querySelectorAll(".bar"), function (b) {
        b.classList.remove("hot");
      });
      grp.classList.add("hot");
      showTip(
        wrap,
        tip,
        r.left - wr.left + ((pl + i * bw + bw / 2) / W) * r.width,
        r.top - wr.top + ((pt + h - (tot[i] / mx) * h) / H) * r.height,
        o.full ? o.full[i] : l,
        o.series
          .map(function (s) {
            return [s.color, s.name, brl(s.data[i])];
          })
          .concat([["#8a8f80", "Total", brl(tot[i])]])
      );
    }
    grp.addEventListener("pointermove", show);
    grp.addEventListener("pointerdown", show);
    grp.addEventListener("pointerleave", function () {
      grp.classList.remove("hot");
      tip.hidden = true;
    });
  });
  return wrap;
}

/* ---------- rosca ---------- */
function idonut(o) {
  var wrap = el("div", "ch donut"),
    host = el("div", "dsv"),
    lg = el("div", "dleg"),
    tip = tipBox(wrap),
    total = o.items.reduce(function (a, b) {
      return a + b.value;
    }, 0);
  wrap.append(host, lg);
  if (!total) {
    wrap.appendChild(el("p", "muted pad", o.empty || "Sem dados no período."));
    host.remove();
    lg.remove();
    return wrap;
  }
  var R = 70,
    r0 = 44,
    cx = 90,
    cy = 90,
    svg = S("svg", { viewBox: "0 0 180 180", class: "dsvg", role: "img", "aria-label": o.title || "Gráfico" }, host),
    ang = -Math.PI / 2,
    ctr = S("text", { x: cx, y: cy - 2, "text-anchor": "middle", class: "dnum" }, svg),
    cl = S("text", { x: cx, y: cy + 16, "text-anchor": "middle", class: "dlab" }, svg);
  function rest() {
    ctr.textContent = o.center(total);
    cl.textContent = o.centerLabel || "total";
  }
  rest();
  o.items.forEach(function (it) {
    var a1 = ang,
      a2 = ang + (it.value / total) * Math.PI * 2;
    ang = a2;
    if (!it.value) return;
    var big = a2 - a1 > Math.PI ? 1 : 0,
      P = function (r, a) {
        return (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2);
      };
    var d =
      it.value === total
        ? "M" +
          P(R, 0) +
          " A" +
          R +
          " " +
          R +
          " 0 1 1 " +
          P(R, Math.PI) +
          " A" +
          R +
          " " +
          R +
          " 0 1 1 " +
          P(R, 0) +
          " L" +
          P(r0, 0) +
          " A" +
          r0 +
          " " +
          r0 +
          " 0 1 0 " +
          P(r0, Math.PI) +
          " A" +
          r0 +
          " " +
          r0 +
          " 0 1 0 " +
          P(r0, 0) +
          "Z"
        : "M" +
          P(R, a1) +
          " A" +
          R +
          " " +
          R +
          " 0 " +
          big +
          " 1 " +
          P(R, a2) +
          " L" +
          P(r0, a2) +
          " A" +
          r0 +
          " " +
          r0 +
          " 0 " +
          big +
          " 0 " +
          P(r0, a1) +
          "Z";
    var seg = S("path", { d: d, fill: it.color, class: "seg" }, svg);
    function on() {
      [].forEach.call(svg.querySelectorAll(".seg"), function (s) {
        s.classList.remove("hot");
      });
      seg.classList.add("hot");
      ctr.textContent = Math.round((it.value / total) * 100) + "%";
      cl.textContent = it.label;
    }
    function offf() {
      seg.classList.remove("hot");
      rest();
    }
    seg.addEventListener("pointerenter", on);
    seg.addEventListener("pointerdown", on);
    seg.addEventListener("pointerleave", offf);
  });
  o.items.forEach(function (it) {
    var r = el("div", "dl"),
      i = el("i");
    i.style.background = it.color;
    r.append(
      i,
      el("span", "", it.label),
      el("strong", "", o.fmt ? o.fmt(it.value) : String(it.value)),
      el("small", "", total ? Math.round((it.value / total) * 100) + "%" : "")
    );
    lg.appendChild(r);
  });
  return wrap;
}
