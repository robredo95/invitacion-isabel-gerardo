window.ANIM = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const num = (v, f) => { const n = parseFloat(v); return Number.isFinite(n) ? n : f; };

  const onFrame = [];
  let looping = false;
  const loop = t => { for (const fn of onFrame) fn(t); requestAnimationFrame(loop); };
  const run = fn => { onFrame.push(fn); if (!looping) { looping = true; requestAnimationFrame(loop); } };

  function smooth() {
    if (reduced || !window.Lenis) return null;
    const lenis = new window.Lenis({ lerp: 0.08, anchors: true });
    lenis.stop();
    run(t => lenis.raf(t));
    return lenis;
  }

  function letters(el, { stagger = 0.05, from = "28px" } = {}) {
    const text = el.textContent.trim();
    if (reduced || !text || el.closest(".in")) return;
    el.style.setProperty("--st", stagger + "s");
    el.style.setProperty("--from", from);
    el.textContent = "";
    const sr = document.createElement("span");
    sr.className = "sr"; sr.textContent = text;
    el.append(sr);
    let i = 0;
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { el.append(" "); continue; }
      const w = document.createElement("span");
      w.className = "w"; w.setAttribute("aria-hidden", "true");
      for (const ch of part) {
        const s = document.createElement("span");
        s.className = "ch"; s.style.setProperty("--ci", i++); s.textContent = ch;
        w.append(s);
      }
      el.append(w);
    }
  }

  function scrollTied() {
    if (reduced) return;
    const manual = [];
    for (const el of document.querySelectorAll("[data-scroll]")) {
      const keyframes = el.dataset.scroll.split(";").filter(s => s.trim()).map(step => {
        const cut = step.indexOf(":");
        return { offset: num(step.slice(0, cut), 0), transform: step.slice(cut + 1).trim() };
      });
      if ("ViewTimeline" in window) {
        el.animate(keyframes, { fill: "both", timeline: new ViewTimeline({ subject: el, axis: "block" }) });
      } else {
        const animation = el.animate(keyframes, { fill: "both", duration: 1000 });
        animation.pause();
        manual.push({ el, animation });
      }
    }
    if (!manual.length) return;
    run(() => {
      for (const { el, animation } of manual) {
        const r = el.getBoundingClientRect();
        const progress = (innerHeight - r.top) / (innerHeight + r.height);
        animation.currentTime = Math.min(1, Math.max(0, progress)) * 1000;
      }
    });
  }

  function marquee(box, text) {
    if (!box._track) {
      box._track = document.createElement("div");
      box._track.className = "mq-track";
      box.replaceChildren(box._track);
      new ResizeObserver(() => buildMarquee(box)).observe(box);
      document.fonts?.ready.then(() => buildMarquee(box));
    }
    box._text = text;
    buildMarquee(box);
  }
  function buildMarquee(box) {
    const track = box._track, speed = num(box.dataset.marquee, 35);
    const item = document.createElement("span");
    item.className = "mq-item"; item.textContent = box._text || "";
    track.replaceChildren(item);
    const width = item.getBoundingClientRect().width;
    box._anim?.cancel();
    if (!width) return;
    for (let i = 0, n = Math.ceil(box.clientWidth / width); i < n; i++) track.append(item.cloneNode(true));
    if (reduced) return;
    box._anim = track.animate(
      [{ transform: "translateX(0)" }, { transform: `translateX(${-width}px)` }],
      { duration: (width / speed) * 1000, iterations: Infinity }
    );
  }

  return { smooth, letters, scrollTied, marquee };
})();
