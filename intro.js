(() => {
  const root = document.getElementById("aounEntry"),
    get = (x) => root.querySelector(x),
    svg = get("svg"),
    btn = get("button"),
    ball = get("#openingBall"),
    paper = get("#openingPaper"),
    mark = get("#openingMark");
  let raf,
    timeout,
    finished = false,
    start;
  const pens = [
    ["W", 1400, 1290],
    ["N", 2670, 1130],
    ["A", 2580, 1260],
    ["Leaf", 4250, 650],
  ].map(([id, delay, dur]) => {
    const path = get("#opening" + id + " path"),
      length = { W: 204, N: 203, A: 268, Leaf: 87 }[id];
    path.setAttribute("stroke-dasharray", length + " " + length);
    path.setAttribute("stroke-dashoffset", length);
    return { path, length, delay, dur };
  });
  function close() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    clearTimeout(timeout);
    root.remove();
    document.removeEventListener("keydown", key, true);
  }
  function key(e) {
    if (e.key === "Escape" || e.key === "Tab") close();
  }
  if (location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    close();
    return;
  }
  try {
    const key = "awn:intro-seen";
    if (sessionStorage.getItem(key)) {
      close();
      return;
    }
    sessionStorage.setItem(key, "1");
  } catch {
    // A blocked storage API should never prevent access to the site.
  }
  root.hidden = false;
  btn.onclick = close;
  document.addEventListener("keydown", key, true);
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => {
      x = clamp(x);
      return x * x * (3 - 2 * x);
    };
  function loop(now) {
    if (finished) return;
    if (start === undefined) start = now;
    const ms = now - start,
      z = clamp((ms - 5400) / 950);
    if (z === 1) {
      close();
      return;
    }
    const w = Math.max(1, root.clientWidth),
      h = Math.max(1, root.clientHeight);
    const base = Math.min(w / 382, h / 370),
      zoom = ease(z),
      k = base * Math.pow(Math.hypot(w, h) / (20.6 * base), zoom);
    const cx = 219 + 14 * zoom,
      cy = 426 + 1.5 * zoom;
    svg.setAttribute("viewBox", [cx - w / (2 * k), cy - h / (2 * k), w / k, h / k].join(" "));
    const radius = Math.hypot(w, h) / (2 * base) + 3;
    let x = 219,
      y = 426,
      r = 12;
    if (ms < 390) {
      r = 12 + (radius - 12) * Math.pow(1 - ms / 390, 4);
    } else if (ms < 1350) {
      const u = (ms - 390) / 960;
      x = 219 - 56 * Math.sin(Math.PI * u) + 14 * ease(u);
      y = 426 - 48 * ease(u) + 42 * Math.sin(2 * Math.PI * u);
    } else {
      const q = ease((ms - 2670) / 530);
      x = 233 - 65.5 * q;
      y = 378 + 15 * q - 12 * Math.sin(q * Math.PI);
      if (ms > 3200 && ms < 3650) y -= 3.5 * Math.sin((Math.PI * (ms - 3200)) / 450);
      r = 12 + 3.6 * q;
    }
    ball.setAttribute("cx", x);
    ball.setAttribute("cy", y);
    ball.setAttribute("r", r);
    if (ms >= 1400) mark.setAttribute("visibility", "visible");
    for (const pen of pens) {
      if (pen.done) continue;
      const p = ease((ms - pen.delay) / pen.dur);
      pen.path.setAttribute("stroke-dashoffset", pen.length * (1 - p));
      if (p >= 1) {
        get('[mask="url(#' + pen.path.parentNode.id + ')"]').removeAttribute("mask");
        pen.done = true;
      }
    }
    if (z > 0) {
      btn.hidden = true;
      const a = 11.1 * ease(z / 0.19);
      paper.setAttribute(
        "d",
        "M-5000 -5000H5000V5000H-5000Z M" +
          (233 - a) +
          " 427.5a" +
          a +
          " " +
          a +
          " 0 1 0 " +
          2 * a +
          " 0a" +
          a +
          " " +
          a +
          " 0 1 0 " +
          -2 * a +
          " 0Z",
      );
    }
    raf = requestAnimationFrame(loop);
  }
  timeout = setTimeout(close, 8500);
  raf = requestAnimationFrame(loop);
})();
