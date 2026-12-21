document.getElementById("year").textContent = new Date().getFullYear();

// Zvuková vlna v záhlaví: tvar je odvozený ze jména, reaguje na myš.
(() => {
  const c = document.querySelector(".wave");
  if (!c) return;
  const ctx = c.getContext("2d");
  const name = "Pavel Černoch";
  let seed = [...name].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const N = 96;
  const amp = Array.from({ length: N }, (_, i) => {
    const env = Math.sin((Math.PI * i) / (N - 1)) ** 0.6;
    return 0.12 + 0.88 * env * (0.35 + 0.65 * rnd());
  });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const color = getComputedStyle(document.documentElement)
    .getPropertyValue("--accent").trim();
  let mx = -1;
  let t = 0;
  let glow = 0; // 0 = zelená, 1 = plná duha (plynule se mění)
  const cham = document.querySelector(".chameleon");
  const CHAM_POS = 1; // kde na vlně chameleon stojí (0 = úplně vlevo, 1 = úplně vpravo)
  const CHAM_LIFT = 4; // o kolik pixelů je větev nad vrcholem sloupce
  // větev je v kresbě zhruba v 53 % výšky obrázku (271 z 512), ocas visí pod ní
  const BRANCH = 271 / 512;

  function draw() {
    const target = mx >= 0 ? 1 : 0;
    glow = reduce ? target : glow + (target - glow) * 0.08;
    const dpr = devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== w * dpr || c.height !== h * dpr) {
      c.width = w * dpr;
      c.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const step = w / N;
    const bw = Math.max(1.5, step * 0.45);
    // chameleon nepřečnívá přes okraje; sloupec pod ním je ten pod jeho středem
    const cw = cham ? cham.clientWidth : 0;
    const chamLeft = CHAM_POS * (w - cw);
    const ci = Math.min(N - 1, Math.max(0, Math.floor((chamLeft + cw / 2) / step)));
    let chamBh = 0;
    for (let i = 0; i < N; i++) {
      const x = i * step + step / 2;
      const near = mx < 0 ? 0 : Math.max(0, 1 - Math.abs(x - mx) / 80);
      const wob = reduce ? 1 : 1 + 0.08 * Math.sin(t / 600 + i * 0.4);
      const bh = Math.min(h, Math.max(2, amp[i] * wob * (1 + 0.35 * near) * h * 0.8));
      const alpha = 0.3 + 0.7 * Math.max(near, amp[i] * 0.55);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - bw / 2, (h - bh) / 2, bw, bh, bw / 2);
      else ctx.rect(x - bw / 2, (h - bh) / 2, bw, bh);
      // základní zelený sloupec
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fill();
      // duhový sloupec přes něj, když je myš nad vlnou
      if (glow > 0.01) {
        ctx.globalAlpha = alpha * glow;
        ctx.fillStyle = `hsl(${(i / N) * 360 + t / 20}, 85%, 55%)`;
        ctx.fill();
      }
      if (i === ci) chamBh = bh;
    }

    // větev chameleona leží na vrcholu sloupce pod ním a chameleon bere jeho barvu
    if (cham) {
      cham.style.left = `${chamLeft}px`;
      const ch = cham.clientHeight;
      cham.style.bottom = `${(h + chamBh) / 2 - ch * (1 - BRANCH) + CHAM_LIFT}px`;
      const hue = (ci / N) * 360 + t / 20;
      cham.style.color =
        `color-mix(in srgb, hsl(${hue}, 85%, 55%) ${Math.round(glow * 100)}%, ${color})`;
    }
  }

  c.addEventListener("pointermove", (e) => {
    mx = e.clientX - c.getBoundingClientRect().left;
    if (reduce) draw();
  });
  c.addEventListener("pointerleave", () => {
    mx = -1;
    if (reduce) draw();
  });

  if (reduce) {
    draw();
    addEventListener("resize", draw);
  } else {
    const loop = (ts) => {
      t = ts;
      draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
