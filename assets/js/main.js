/* Afrinet Carbon — prototype runtime (no dependencies) */
(() => {
  const doc = document.documentElement;
  doc.classList.remove("no-js");
  doc.classList.add("js");

  /* Year ---------------------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* Mobile navigation --------------------------------------------------- */
  const toggle = document.querySelector("[data-menu-toggle]");
  const panel = document.querySelector("[data-mobile-nav]");
  const mainEl = document.querySelector("main");
  const footerEl = document.querySelector(".site-footer");

  if (toggle && panel) {
    const focusables = () =>
      [toggle, ...panel.querySelectorAll("a, button, input, select, textarea")].filter(
        (el) => el.offsetParent !== null || el === toggle
      );

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      panel.dataset.open = String(open);
      document.body.dataset.menuOpen = String(open);
      if (mainEl) mainEl.inert = open;
      if (footerEl) footerEl.inert = open;

      if (open) {
        const first = panel.querySelector("a");
        if (first) first.focus({ preventScroll: true });
      } else if (document.activeElement && panel.contains(document.activeElement)) {
        toggle.focus({ preventScroll: true });
      }
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    panel.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (toggle.getAttribute("aria-expanded") !== "true") return;

      if (event.key === "Escape") {
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1080 && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
      }
    });
  }

  /* Metrics ------------------------------------------------------------- */
  const metrics = window.AFRINET_METRICS;
  if (metrics && Array.isArray(metrics.rows)) {
    metrics.rows.forEach((row) => {
      if (row.value === null || row.value === undefined) return;
      const host = document.querySelector(`[data-metric="${row.key}"]`);
      if (!host) return;
      const value = host.querySelector(".ledger__value");
      if (!value) return;
      const formatted = new Intl.NumberFormat("en-GB").format(row.value);
      value.classList.remove("ledger__value--pending");
      value.textContent = formatted;
      if (row.unit) {
        const unit = document.createElement("small");
        unit.textContent = row.unit;
        value.appendChild(unit);
      }
    });
  }

  /* Forms --------------------------------------------------------------- */
  const NOT_SENT =
    "Prototype form — nothing was sent. Email info@afrinetcarbon.com to reach the team.";

  document.querySelectorAll("[data-newsletter]").forEach((form) => {
    form.noValidate = true;
    const input = form.querySelector('input[type="email"]');
    const note = form.querySelector("[data-newsletter-note]");
    const defaultNote = note ? note.textContent : "";

    const reset = () => {
      if (!input) return;
      input.style.borderColor = "";
      input.removeAttribute("aria-invalid");
      if (note) {
        note.textContent = defaultNote;
        note.style.color = "";
      }
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!input) return;

      if (!input.checkValidity() || !input.value.trim()) {
        input.style.borderColor = "var(--clay)";
        input.setAttribute("aria-invalid", "true");
        if (note) {
          note.textContent = "Enter a valid email address.";
          note.style.color = "var(--clay)";
        }
        input.focus();
        return;
      }

      if (note) {
        note.textContent = NOT_SENT;
        note.style.color = "var(--leaf)";
      }
      input.value = "";
      input.removeAttribute("aria-invalid");
    });

    input?.addEventListener("input", reset);
  });

  /* Contact form -------------------------------------------------------- */
  const contact = document.querySelector("[data-contact-form]");
  if (contact) {
    contact.noValidate = true;
    const status = contact.querySelector("[data-form-status]");
    const statusText = contact.querySelector("[data-form-status-text]");
    const consent = contact.querySelector('input[name="consent"]');
    const consentError = contact.querySelector("[data-consent-error]");
    const required = [
      ...contact.querySelectorAll("input[required], select[required], textarea[required]")
    ].filter((field) => field.type !== "checkbox");

    const setState = (field, ok) => {
      const wrap = field.closest(".field");
      if (wrap) wrap.classList.toggle("field--invalid", !ok);
      field.setAttribute("aria-invalid", String(!ok));
      return ok;
    };

    const validate = (field) => {
      let ok = field.checkValidity();
      if (field.tagName === "TEXTAREA") ok = ok && field.value.trim().length >= 10;
      if (field.type === "email") {
        ok =
          ok &&
          /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(field.value.trim());
      }
      return setState(field, ok);
    };

    const validateConsent = () => {
      const ok = consent ? consent.checked : true;
      if (consentError) consentError.style.display = ok ? "none" : "block";
      if (consent) consent.setAttribute("aria-invalid", String(!ok));
      return ok;
    };

    consent?.addEventListener("change", () => {
      if (consent.checked && consentError) consentError.style.display = "none";
    });

    required.forEach((field) => {
      field.addEventListener("blur", () => {
        if (field.dataset.touched === "true" || field.closest(".field--invalid")) validate(field);
      });
      field.addEventListener("input", () => {
        field.dataset.touched = "true";
        validate(field);
      });
      field.addEventListener("change", () => validate(field));
    });

    contact.addEventListener("submit", (event) => {
      event.preventDefault();
      const results = required.map(validate);
      const consentOk = validateConsent();
      const firstBad = required[results.indexOf(false)];

      if (!consentOk || firstBad) {
        (firstBad || consent)?.focus();
        if (status) status.dataset.visible = "false";
        return;
      }

      if (status && statusText) {
        statusText.textContent = NOT_SENT;
        status.dataset.visible = "true";
        status.classList.remove("form-status--error");
      }
      contact.querySelectorAll("input, textarea, select, button").forEach((el) => {
        el.disabled = true;
      });
      status?.focus({ preventScroll: false });
    });
  }

  /* Insights index ------------------------------------------------------ */
  const insightsRoot = document.querySelector("[data-insights]");
  if (insightsRoot) {
    const rows = [...insightsRoot.querySelectorAll("[data-category]")];
    const chips = [...document.querySelectorAll("[data-filter]")];
    const search = document.querySelector("[data-insight-search]");
    const status = document.querySelector("[data-filter-status]");
    const empty = document.querySelector("[data-empty]");
    let category = "all";

    const applyFilter = () => {
      const query = (search?.value || "").trim().toLowerCase();
      let shown = 0;
      rows.forEach((row) => {
        const matchesCategory = category === "all" || row.dataset.category === category;
        const matchesQuery = !query || row.dataset.title.toLowerCase().includes(query);
        const visible = matchesCategory && matchesQuery;
        row.hidden = !visible;
        if (visible) shown++;
      });
      if (status) status.textContent = shown === 1 ? "1 note" : `${shown} notes`;
      if (empty) empty.hidden = shown > 0;
    };

    const selectChip = (chip) => {
      category = chip.dataset.filter;
      chips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-pressed", String(active));
      });
      applyFilter();
    };

    chips.forEach((chip) => chip.addEventListener("click", () => selectChip(chip)));

    search?.addEventListener("input", applyFilter);

    document.querySelector("[data-reset]")?.addEventListener("click", () => {
      if (search) search.value = "";
      const all = chips.find((c) => c.dataset.filter === "all");
      if (all) selectChip(all);
      else applyFilter();
      search?.focus();
    });

    const hash = window.location.hash.replace("#", "");
    if (["markets", "technical", "fundamentals"].includes(hash)) {
      const chip = chips.find((c) => c.dataset.filter === hash);
      if (chip) selectChip(chip);
    }
  }

  /* Contact intent ------------------------------------------------------ */
  const params = new URLSearchParams(window.location.search);
  const intent = params.get("intent");
  if (intent && contact) {
    const map = {
      dossier: "credits",
      buyer: "credits",
      miller: "project",
      cooperative: "agriculture",
      training: "other",
      partnership: "partnership",
    };
    const wanted = map[intent];
    if (wanted) {
      const radio = contact.querySelector(`input[name="enquiry"][value="${wanted}"]`);
      if (radio) radio.checked = true;
    }
    const note = document.querySelector("[data-intent-note]");
    if (note && intent === "dossier") {
      note.hidden = false;
    }
  }
})();
