/* Afrinet Carbon — motion
   Loaded deferred after GSAP, ScrollTrigger and Lenis.
   Adds .js-motion only once the libraries are present, so a failed script
   never leaves content hidden. */
(() => {
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const booted = document.documentElement.classList.contains("js-motion");
  const staticView = new URLSearchParams(window.location.search).has("static");

  if (staticView) {
    document.documentElement.classList.remove("js-motion");
    window.__motion = false;
    return;
  }

  if (reduceQuery.matches || !window.gsap || !window.ScrollTrigger) {
    document.documentElement.classList.remove("js-motion");
    window.__motion = false;
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  window.__motion = true;
  if (!booted) document.documentElement.classList.add("js-motion");

  /* Smooth scroll ------------------------------------------------------- */
  let lenis = null;
  let raf = null;
  if (window.Lenis) {
    lenis = new window.Lenis({
      duration: 1.05,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.2
    });
    lenis.on("scroll", ScrollTrigger.update);
    raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (lenis) lenis.stop();
      gsap.ticker.sleep();
    } else {
      if (lenis) lenis.start();
      gsap.ticker.wake();
    }
  });

  /* Hero ----------------------------------------------------------------- */
  const hero = document.querySelector(".hero");
  if (hero) {
    const revealables = hero.querySelectorAll("[data-reveal]:not([data-reveal='mask'])");
    const masks = hero.querySelectorAll("[data-reveal='mask']");

    gsap.set(revealables, { opacity: 1, y: 0 });

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(revealables, {
      opacity: 0,
      y: 26,
      duration: 0.95,
      stagger: 0.07
    });
    if (masks.length) {
      tl.fromTo(
        masks,
        { clipPath: "inset(0 0 100% 0)", opacity: 1 },
        { clipPath: "inset(0 0 0% 0)", duration: 1.15, ease: "power2.inOut", stagger: 0.08 },
        0.05
      );
    }
  }

  /* Scroll reveals ------------------------------------------------------ */
  const inView = (el) => el.getBoundingClientRect().top < window.innerHeight * 0.92;

  const revealSelector = (root) =>
    root.querySelectorAll("[data-reveal]:not([data-reveal='mask'])");

  document.querySelectorAll("main section:not(.hero)").forEach((section) => {
    const items = [...revealSelector(section)];
    if (!items.length) return;
    items.filter(inView).forEach((el) => gsap.set(el, { opacity: 1, y: 0 }));

    const pending = items.filter((el) => !inView(el));
    if (!pending.length) return;

    ScrollTrigger.batch(pending, {
      start: "top 90%",
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.06,
          ease: "power3.out",
          overwrite: true
        })
    });
  });

  const animateMask = (el) =>
    gsap.fromTo(
      el,
      { clipPath: "inset(0 0 100% 0)" },
      { clipPath: "inset(0 0 0% 0)", duration: 1.1, ease: "power2.inOut" }
    );

  document.querySelectorAll("[data-reveal='mask']").forEach((mask) => {
    if (hero && hero.contains(mask)) return;
    if (inView(mask)) {
      animateMask(mask);
      return;
    }
    ScrollTrigger.create({
      trigger: mask,
      start: "top 92%",
      once: true,
      onEnter: () => animateMask(mask)
    });
  });

  /* Pinned process sequence --------------------------------------------- */
  const pin = document.querySelector("[data-pin]");
  const rail = document.querySelector("[data-rail]");

  if (pin && window.matchMedia("(min-width: 901px)").matches) {
    const acts = [...pin.querySelectorAll(".act")];
    if (acts.length > 1) {
      try {
        gsap.set(acts.slice(1), { opacity: 0, y: 44 });
        gsap.set(acts[0], { opacity: 1, y: 0 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pin,
            start: "top 96px",
            end: "+=240%",
            pin: true,
            pinSpacing: true,
            scrub: 0.7,
            anticipatePin: 1,
            onUpdate: (self) => {
              if (rail) rail.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            }
          }
        });

        let cursor = 0;
        acts.slice(1).forEach((act, index) => {
          cursor += 0.9;
          tl.to(acts[index], { opacity: 0, y: -36, duration: 0.5, ease: "power1.in" }, cursor);
          cursor += 0.5;
          tl.to(act, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, cursor);
          cursor += 0.6;
        });
      } catch (error) {
        gsap.set(acts, { opacity: 1, y: 0 });
        if (rail) rail.style.transform = "scaleX(1)";
      }
    }
  }

  /* Measurement reflow -------------------------------------------------- */
  const refresh = () => ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener("load", refresh);
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(refresh, 180);
  });

  /* Re-run cleanly if someone flips reduced motion mid-session ---------- */
  reduceQuery.addEventListener("change", (event) => {
    if (event.matches) window.location.reload();
  });

  /* Teardown ------------------------------------------------------------ */
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    ScrollTrigger.getAll().forEach((t) => t.kill());
    if (raf) gsap.ticker.remove(raf);
    if (lenis) lenis.destroy();
  });
})();
