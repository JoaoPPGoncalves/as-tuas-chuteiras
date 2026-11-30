(() => {
  "use strict";

  const IG = "https://www.instagram.com/as_tuas_chuteiras/";
  const IG_DM = "https://ig.me/m/as_tuas_chuteiras";
  const PAGE = 48; // first batch — works with 1, 2, 3, 4 and 6 per row
  const MORE = 96; // each "Ver mais produtos" click
  const HIDDEN_BRANDS = new Set(["Louis Vuitton", "Outras"]);

  const C = window.CATALOG || { items: [], surfaces: {} };
  // only football boots (no socks, bags, spikes…) and not the hidden brands
  const ITEMS = C.items.filter((i) => i.kind === "Chuteiras" && !HIDDEN_BRANDS.has(i.brand));
  const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
  const SURF = C.surfaces;
  const SURF_ORDER = ["FG", "SG", "AG", "MG", "TF", "IC"].filter((s) => SURF[s]);
  // FG is shown as "natural e sintético": a lot of customers buy FG to play on synthetic grass
  const SURF_SHORT = { FG: "Natural e sintético", SG: "Relva molhada", AG: "Relva artificial", MG: "Multi‑terreno", TF: "Turf / pelado", IC: "Futsal" };
  const SURF_LABEL = {
    FG: "Relva natural e sintética",
    SG: "Relva natural molhada",
    AG: "Relva artificial",
    MG: "Multi-terreno",
    TF: "Sintético / turf",
    IC: "Futsal / pavilhão",
  };
  const SURF_WHERE = {
    FG: "relva natural e relva sintética",
    SG: "relva natural macia ou molhada",
    AG: "relva artificial de pelo comprido",
    MG: "relva natural e relva artificial",
    TF: "relva sintética curta, pelado e piso duro",
    IC: "pavilhão e futsal",
  };
  const PISO_TEXT = {
    FG: "Pitons firmes que funcionam em relva natural e em relva sintética. São as chuteiras mais procuradas, também por quem joga sobretudo em sintético.",
    SG: "Pitons de alumínio, mais compridos, para relva natural macia ou molhada.",
    AG: "Pitons mais curtos e numerosos, feitos para relva artificial de pelo comprido.",
    MG: "Pitons curtos que funcionam bem tanto em relva natural como em sintético.",
    TF: "Pequenos pitons de borracha para relva sintética curta, pelado e superfícies duras.",
    IC: "Sola lisa de borracha para futsal e pavilhão.",
  };
  // what each line is made for, in a few words (used in the description)
  const LINE_SHORT = {
    Mercurial: "velocidade e arranques rápidos",
    Phantom: "precisão no passe e no remate",
    Tiempo: "toque de bola e conforto",
    T90: "remates potentes",
    Hypervenom: "agilidade e finalização",
    Magista: "criatividade e toque de bola",
    Gato: "controlo de bola no futsal",
    Predator: "controlo de bola e remate",
    F50: "velocidade, com um corte muito leve",
    Copa: "toque de bola e conforto",
    X: "velocidade",
    "Top Sala": "controlo de bola no futsal",
    Future: "agilidade e criatividade",
    Ultra: "velocidade, com um corte muito leve",
    King: "toque de bola e conforto",
    Morelia: "toque suave e conforto",
    Alpha: "velocidade",
    Furon: "velocidade",
    Tekela: "controlo e agilidade",
    "Top Flex": "conforto e flexibilidade no futsal",
  };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const img = (i, n) => `assets/img/${i.id}/${n}.webp`;
  const sizeRange = (i) => !i.sizes.length ? "—" : i.limited ? i.sizes.join(", ") : `${i.sizes[0]}–${i.sizes[i.sizes.length - 1]}`;
  // shown name is just the model (clean, without the generation)
  const fullName = (i) => i.model;
  // model without the brand in front ("New Balance Furon V8" → "Furon V8")
  const shortName = (i) => {
    const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const full = i.model.replace(new RegExp(`^${reEsc(i.brand)}\\s+`, "i"), "");
    return full !== i.model ? full : i.model.replace(new RegExp(`^${reEsc(i.brand.split(" ")[0])}\\s+`, "i"), "");
  };
  const surfLabel = (code) => SURF_LABEL[code] || (SURF[code] ? SURF[code].label : code);
  const joinPt = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} e ${a[a.length - 1]}`);
  const fmt = (n) => n.toLocaleString("pt-PT");
  const lcFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

  // ------------------------------------------------ brand marks (top-right of cards)
  const MARKS = window.BRAND_MARKS || {};
  const markOf = (b) => MARKS[b === "Supreme x Nike" ? "Nike" : b];
  function brandMark(b, cls) {
    const p = markOf(b);
    return p
      ? `<span class="${cls}" title="${esc(b)}"><svg viewBox="0 0 24 24" role="img" aria-label="${esc(b)}"><path d="${p}"/></svg></span>`
      : `<span class="${cls} ${cls}--word" title="${esc(b)}">${esc(b)}</span>`;
  }

  // ------------------------------------------------ features → filter groups
  const MATERIALS = ["Malha integral (knit)", "Malha (knit)", "Microfibra", "Cabedal KPU", "Tecido entrançado"];
  const EDITIONS = ["Edição Mundial", "Edição Mundial Feminino", "Edição Ronaldo R9", "Edição Mbappé", "Edição Neymar", "Edição Euro", "Edição limitada", "Reedição / retro", "Bonded Pack", "Lucent Pack", "Impulse Pack"];
  const NOT_TECH = new Set([...MATERIALS, ...EDITIONS, "Retro", "Cano alto", "Cano baixo", "Com atacadores", "Sem atacadores", "Criança", "Tamanho grande (escolher um número abaixo)"]);
  const heightOf = (i) => (i.features.includes("Cano alto") ? "alto" : "baixo");
  const lacesOf = (i) => (i.features.includes("Sem atacadores") ? "sem" : "com");
  const editionsOf = (i) => [...new Set(i.features.map((f) => (f === "Retro" ? "Reedição / retro" : f)).filter((f) => EDITIONS.includes(f)))];

  // level ("Nível") from the model tier, and what each line is made for ("Potenciam")
  function levelOf(i) {
    const m = i.model;
    if (/\bClub\b/i.test(m)) return "Iniciação";
    if (/\b(Academy|League)\b/i.test(m)) return "Intermédio";
    if (/\bPro\b/i.test(m) && !/\bElite\b/i.test(m)) return "Avançado";
    if (/\b(Elite|Ultimate|Neo|Japan)\b|\+/i.test(m) || i.features.includes("Made in Japan")) return "Profissional";
    return null;
  }
  const BOOSTS = {
    Mercurial: "A tua velocidade", F50: "A tua velocidade", Ultra: "A tua velocidade", X: "A tua velocidade", Alpha: "A tua velocidade", Furon: "A tua velocidade",
    Phantom: "A tua precisão", Hypervenom: "A tua agilidade", Magista: "A tua criatividade", T90: "O teu remate",
    Predator: "O teu controlo", Future: "A tua criatividade", Tekela: "O teu controlo",
    Tiempo: "O teu toque", Copa: "O teu toque", Morelia: "O teu toque", King: "O teu toque",
    Gato: "O teu controlo", "Top Flex": "O teu controlo", "Top Sala": "O teu controlo",
  };
  const boostOf = (i) => BOOSTS[i.line] || null;

  ITEMS.forEach((i) => {
    i._q = norm([i.model, i.brand, i.line, i.description, i.id, i.surfaces.join(" "), i.features.join(" "), i.generation ? `${i.generation} geracao` : ""].join(" "));
    i._f = {
      surfaces: i.surfaces,
      brands: [i.brand],
      lines: i.line ? [i.line] : [],
      sizes: i.sizes.map(String),
      height: [heightOf(i)],
      laces: [lacesOf(i)],
      material: i.features.filter((f) => MATERIALS.includes(f)),
      tech: i.features.filter((f) => !NOT_TECH.has(f)),
      edition: editionsOf(i),
      age: [i.features.includes("Criança") ? "Criança" : "Adulto"],
    };
  });

  // ------------------------------------------------ theme (dark by default, light optional)
  const root = document.documentElement;
  const syncThemeColor = () => { const m = $('meta[name="theme-color"]'); if (m) m.content = root.dataset.theme === "light" ? "#ffffff" : "#0c0f0d"; };
  $("#themeToggle").addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    syncThemeColor();
    try { localStorage.setItem("atc-theme", next); } catch (_) { /* private mode */ }
  });
  syncThemeColor();

  // ------------------------------------------------ facets & state
  const countBy = (list, key) => list.reduce((m, i) => {
    const ks = Array.isArray(key(i)) ? key(i) : [key(i)];
    ks.forEach((k) => { if (k != null) m.set(k, (m.get(k) || 0) + 1); });
    return m;
  }, new Map());
  const byCount = (key) => [...countBy(ITEMS, (i) => i._f[key]).entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
  const ALL_BRANDS = byCount("brands");
  const LINE_BRAND = new Map(ITEMS.filter((i) => i.line).map((i) => [i.line, i.brand === "Supreme x Nike" ? "Nike" : i.brand]));

  const FACETS = [
    { key: "surfaces", title: "Tipo de piso", kind: "ptile", open: true, values: () => SURF_ORDER, chip: (v) => `${v} · ${SURF_SHORT[v] || surfLabel(v)}` },
    { key: "brands", title: "Marca", kind: "opt", open: true, limit: 6, values: () => ALL_BRANDS },
    { key: "lines", title: "Modelo", kind: "opt", open: true, limit: 8, dynamic: true, sub: (v) => LINE_BRAND.get(v) },
    { key: "sizes", title: "Tamanho (EU)", kind: "size", open: true, values: () => byCount("sizes").sort((a, b) => a - b), chip: (v) => `Tamanho ${v}` },
    { key: "height", title: "Cano", kind: "opt", values: () => ["baixo", "alto"], label: (v) => (v === "alto" ? "Cano alto" : "Cano baixo") },
    { key: "laces", title: "Atacadores", kind: "opt", values: () => ["com", "sem"], label: (v) => (v === "sem" ? "Sem atacadores" : "Com atacadores") },
    { key: "material", title: "Material", kind: "opt", values: () => byCount("material") },
    { key: "tech", title: "Características", kind: "opt", limit: 6, values: () => byCount("tech") },
    { key: "edition", title: "Edições especiais", kind: "opt", limit: 6, values: () => byCount("edition") },
    { key: "age", title: "Idade", kind: "opt", values: () => ["Adulto", "Criança"] },
  ];
  const FACET = Object.fromEntries(FACETS.map((f) => [f.key, f]));
  const labelOf = (f, v) => (f.label ? f.label(v) : v);
  const chipOf = (f, v) => (f.chip ? f.chip(v) : labelOf(f, v));

  const state = { q: "", sort: "rec", f: Object.fromEntries(FACETS.map((f) => [f.key, new Set()])) };
  const expanded = new Set();
  const nActive = () => FACETS.reduce((n, f) => n + state.f[f.key].size, 0);
  const hasFilters = () => !!(state.q || nActive());
  let filtered = [];
  let shown = 0;
  let spotlight = false; // "Novidades" first

  function matches(i, skip) {
    for (const f of FACETS) {
      if (f.key === skip) continue;
      const sel = state.f[f.key];
      if (sel.size && !i._f[f.key].some((v) => sel.has(v))) return false;
    }
    if (state.q) {
      const words = norm(state.q).split(/\s+/).filter(Boolean);
      if (!words.every((w) => i._q.includes(w))) return false;
    }
    return true;
  }

  // ------------------------------------------------ filter drawer UI
  const CHECK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.5-1.4z"/></svg>`;
  $("#facets").innerHTML = FACETS.map((f) => `
    <details class="acc" data-key="${f.key}" ${f.open ? "open" : ""}>
      <summary><span>${f.title}</span><em class="acc__n"></em></summary>
      <div class="acc__body acc__body--${f.kind}"></div>
    </details>`).join("");

  function soleSvg(code, animated) {
    return `<svg class="sole-svg${animated ? "" : " sole-svg--static"}" viewBox="0 0 240 96" aria-hidden="true">${soleInner(code)}</svg>`;
  }

  function renderFacet(f) {
    const sel = state.f[f.key];
    const counts = countBy(ITEMS.filter((i) => matches(i, f.key)), (i) => i._f[f.key]);
    let values = f.dynamic
      ? [...counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0])
      : f.values();
    sel.forEach((v) => { if (!values.includes(v)) values.push(v); });
    const total = values.length;
    if (f.limit && !expanded.has(f.key) && total > f.limit) values = values.filter((v, k) => k < f.limit || sel.has(v));
    const body = $(`.acc[data-key="${f.key}"] .acc__body`);
    let html;
    if (f.kind === "ptile") {
      html = values.map((v) => {
        const n = counts.get(v) || 0, on = sel.has(v);
        return `<button type="button" class="ptile" data-facet="${f.key}" data-value="${v}" aria-pressed="${on}" ${!n && !on ? "disabled" : ""} style="--c:var(--s-${v})">
          ${soleSvg(v)}<span class="ptile__txt"><b>${v}</b><span>${SURF_SHORT[v] || esc(surfLabel(v))}</span></span><span class="ptile__n">${n}</span></button>`;
      }).join("");
    } else if (f.kind === "size") {
      html = values.map((v) => {
        const n = counts.get(v) || 0, on = sel.has(v);
        return `<button type="button" class="size" data-facet="${f.key}" data-value="${v}" aria-pressed="${on}" ${!n && !on ? "disabled" : ""}>${v}</button>`;
      }).join("");
    } else {
      html = values.map((v) => {
        const n = counts.get(v) || 0, on = sel.has(v);
        const sub = f.sub && !state.f.brands.size ? f.sub(v) : "";
        return `<button type="button" class="opt" data-facet="${f.key}" data-value="${esc(v)}" aria-pressed="${on}" ${!n && !on ? "disabled" : ""}>
          <span class="opt__box">${CHECK}</span><span class="opt__label">${esc(labelOf(f, v))}${sub ? ` <small>${esc(sub)}</small>` : ""}</span><span class="opt__n">${n}</span></button>`;
      }).join("") || `<p class="hint">Sem opções para esta seleção.</p>`;
    }
    if (f.limit && total > f.limit) {
      html += `<button type="button" class="more" data-more="${f.key}">${expanded.has(f.key) ? "Ver menos" : `Ver mais (${total - values.length})`}</button>`;
    }
    body.innerHTML = html;
    $(`.acc[data-key="${f.key}"] .acc__n`).textContent = sel.size ? sel.size : "";
  }

  function renderFilters() {
    FACETS.forEach(renderFacet);

    // sole tiles under the title mirror the "Tipo de piso" filter
    const sc = countBy(ITEMS.filter((i) => matches(i, "surfaces")), (i) => i.surfaces);
    $("#soles").innerHTML = `<button type="button" class="stile stile--all" data-all aria-pressed="${!state.f.surfaces.size}">
        <span class="stile__ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg></span><span class="stile__txt"><b>Todos</b><span>os pisos</span></span></button>`
      + SURF_ORDER.map((s) => `<button type="button" class="stile" data-value="${s}" aria-pressed="${state.f.surfaces.has(s)}" ${!sc.get(s) && !state.f.surfaces.has(s) ? "disabled" : ""} style="--c:var(--s-${s})">
        ${soleSvg(s)}<span class="stile__txt"><b>${s}</b><span>${SURF_SHORT[s]}</span></span></button>`).join("")
      + `<button type="button" class="stile stile--help" data-piso><span class="stile__ico">?</span><span class="stile__txt"><b>Ajuda</b><span>Que piso escolher?</span></span></button>`;

    const pills = [];
    FACETS.forEach((f) => state.f[f.key].forEach((v) => pills.push(`<button type="button" class="chip" data-facet="${f.key}" data-value="${esc(v)}">${esc(chipOf(f, v))}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.4L17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button>`)));
    if (state.q) pills.unshift(`<button type="button" class="chip" data-q>“${esc(state.q)}”<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.4L17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg></button>`);
    $("#active").innerHTML = pills.join("") + (pills.length > 1 ? `<button type="button" class="chip chip--clear" data-clear>Limpar tudo</button>` : "");
    const n = nActive();
    $("#filterBadge").textContent = n;
    $("#filterBadge").hidden = !n;
  }

  function toggle(key, v) {
    const s = state.f[key];
    s.has(v) ? s.delete(v) : s.add(v);
    if (key === "brands" && s.size) {
      // keep only models that belong to the chosen brands
      state.f.lines.forEach((l) => { if (!ITEMS.some((i) => i.line === l && s.has(i.brand))) state.f.lines.delete(l); });
    }
  }
  $("#facets").addEventListener("click", (e) => {
    const m = e.target.closest("[data-more]");
    if (m) { const k = m.dataset.more; expanded.has(k) ? expanded.delete(k) : expanded.add(k); renderFacet(FACET[k]); return; }
    const b = e.target.closest("[data-facet]");
    if (b) { toggle(b.dataset.facet, b.dataset.value); update(); }
  });
  $("#soles").addEventListener("click", (e) => {
    const b = e.target.closest(".stile");
    if (!b || b.hasAttribute("data-piso")) return;
    if (b.hasAttribute("data-all")) state.f.surfaces.clear();
    else toggle("surfaces", b.dataset.value);
    update();
  });
  $("#active").addEventListener("click", (e) => {
    if (e.target.closest("[data-clear]")) return clearAll();
    if (e.target.closest("[data-q]")) { state.q = ""; $("#q").value = ""; return update(); }
    const b = e.target.closest("[data-facet]");
    if (b) { state.f[b.dataset.facet].delete(b.dataset.value); update(); }
  });
  let qTimer;
  $("#q").addEventListener("input", (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => { state.q = e.target.value.trim(); update(); }, 160); });
  $("#q").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.target.blur(); scrollToResults(); } });

  function clearAll() {
    FACETS.forEach((f) => state.f[f.key].clear());
    state.q = ""; $("#q").value = "";
    update();
  }
  $("#clearFilters").addEventListener("click", clearAll);
  $("#emptyClear").addEventListener("click", clearAll);

  // drawer from the left
  const drawer = $("#filters"), scrim = $("#scrim");
  let lastFocus = null;
  function openDrawer() {
    lastFocus = document.activeElement;
    drawer.classList.add("open"); scrim.classList.add("on");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("lock");
    setTimeout(() => $("#closeFilters").focus({ preventScroll: true }), 50);
  }
  function closeDrawer() {
    if (!drawer.classList.contains("open")) return;
    drawer.classList.remove("open"); scrim.classList.remove("on");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("lock");
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $("#openFilters").addEventListener("click", openDrawer);
  $("#closeFilters").addEventListener("click", closeDrawer);
  $("#applyFilters").addEventListener("click", () => { closeDrawer(); scrollToResults(); });
  scrim.addEventListener("click", closeDrawer);

  function scrollToResults() {
    // natural position of the (sticky) toolbar: just above the results
    const y = $("#results").getBoundingClientRect().top + window.scrollY - $("#toolbar").offsetHeight - $(".topbar").offsetHeight;
    if (window.scrollY > y + 2) window.scrollTo({ top: y, behavior: "smooth" });
    else if (window.scrollY < y - 400) window.scrollTo({ top: y, behavior: "smooth" });
  }

  // ------------------------------------------------ sort menu
  const byName = (a, b) => a.model.localeCompare(b.model, "pt") || a.order - b.order;
  const SORTS = {
    rec: ["Recomendado", (a, b) => a.order - b.order],
    recent: ["Data: recentes primeiro", (a, b) => a.order - b.order],
    az: ["Nome: a - z", byName],
    za: ["Nome: z - a", (a, b) => byName(b, a)],
    brand: ["Marca: a - z", (a, b) => a.brand.localeCompare(b.brand) || byName(a, b)],
    sizes: ["Tamanhos: mais disponíveis", (a, b) => b.sizes.length - a.sizes.length || a.order - b.order],
  };
  function renderSortMenu() {
    $("#sortMenu").innerHTML = Object.entries(SORTS).map(([k, [l]]) =>
      `<button type="button" role="option" data-sort="${k}" aria-selected="${state.sort === k}"><span>${l}</span>${state.sort === k ? CHECK : ""}</button>`).join("");
  }
  function setSortMenu(open) {
    $("#sortMenu").hidden = !open;
    $("#sortBtn").setAttribute("aria-expanded", open);
    $("#sortm").classList.toggle("open", open);
  }
  $("#sortBtn").addEventListener("click", () => setSortMenu($("#sortMenu").hidden));
  $("#sortMenu").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sort]"); if (!b) return;
    state.sort = b.dataset.sort; renderSortMenu(); setSortMenu(false); update(); scrollToResults();
  });
  document.addEventListener("click", (e) => { if (!$("#sortMenu").hidden && !e.target.closest("#sortm")) setSortMenu(false); });

  // ------------------------------------------------ results
  function update() {
    stopVideo();
    filtered = ITEMS.filter((i) => matches(i)).sort(SORTS[state.sort][1]);
    // no filters/search + "Recomendado" → "Novidades" first
    spotlight = !hasFilters() && state.sort === "rec" && filtered.some((i) => i.new);
    if (spotlight) filtered = [...filtered.filter((i) => i.new), ...filtered.filter((i) => !i.new)];
    shown = 0;
    $("#grid").innerHTML = "";
    renderMore();
    renderFilters();
    const n = filtered.length;
    const word = n === 1 ? "chuteira" : "chuteiras";
    $("#count").innerHTML = `<b>${fmt(n)}</b> ${word}`;
    $("#filterCount").textContent = `${fmt(n)} ${word}`;
    $("#applyCount").textContent = fmt(n);
    $("#empty").hidden = n > 0;
  }

  function card(i) {
    const badges = (i.new ? `<span class="pill pill--new">Novo</span>` : "")
      + (i.limited ? `<span class="pill pill--last">Últimos pares</span>` : "");
    const surf = i.surfaces.map((s) => `<span class="scode" style="--c:var(--s-${s})">${s}</span>`).join("");
    return `<button type="button" class="card" data-id="${i.id}" aria-label="${esc(fullName(i))}">
      <div class="card__media">
        <div class="card__img"><img src="${img(i, "t")}" alt="" loading="lazy" decoding="async" width="480" height="320"></div>
        ${brandMark(i.brand, "card__mark")}
        ${i.video ? `<span class="card__video"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>Vídeo</span>` : ""}
        ${badges ? `<div class="card__badges">${badges}</div>` : ""}
      </div>
      <div class="card__body">
        <h3 class="card__title">${esc(i.model)}</h3>
        <p class="card__surf">${surf}<span>${esc(i.surfaces.map((s) => SURF_SHORT[s] || surfLabel(s)).join(" · "))}</span></p>
        <p class="card__sizes">Tamanhos <b>${sizeRange(i)}</b></p>
      </div>
    </button>`;
  }

  const newCount = () => filtered.filter((i) => i.new).length;
  const section = (title, sub) => `<div class="grid__head"><h2>${title}</h2>${sub ? `<span>${sub}</span>` : ""}</div>`;
  function renderMore(count = PAGE) {
    const next = filtered.slice(shown, shown + count);
    if (!next.length) { renderPager(); return; }
    let html = "";
    next.forEach((i, k) => {
      const idx = shown + k;
      if (spotlight && idx === 0) html += section("Novidades", `${newCount()} acabadas de chegar`);
      if (spotlight && !i.new && (idx === 0 || filtered[idx - 1].new)) html += section("Todo o catálogo", "");
      html += card(i);
    });
    $("#grid").insertAdjacentHTML("beforeend", html);
    shown += next.length;
    renderPager();
  }

  // "Ver mais produtos" (no infinite scroll): progress + button that loads the next batch
  function renderPager() {
    const n = filtered.length;
    if (n <= PAGE) { $("#pager").innerHTML = ""; return; } // everything already fits on screen
    const pct = Math.round((shown / n) * 100);
    $("#pager").innerHTML = `
      <p class="pager__txt">Viste <b>${fmt(shown)}</b> de <b>${fmt(n)}</b> ${n === 1 ? "chuteira" : "chuteiras"}</p>
      <div class="pager__bar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${shown}"><span style="width:${pct}%"></span></div>
      ${shown < n
        ? `<button type="button" class="morebtn" id="moreBtn">Ver mais produtos <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg></button>`
        : `<button type="button" class="link pager__top" id="topBtn">Voltar ao início ↑</button>`}`;
  }
  $("#pager").addEventListener("click", (e) => {
    if (e.target.closest("#moreBtn")) {
      const first = shown;
      renderMore(MORE);
      // move keyboard focus to the first new boot (screen readers / keyboard users)
      const c = $$("#grid .card")[first];
      if (c) c.focus({ preventScroll: true });
    }
    if (e.target.closest("#topBtn")) scrollToResults();
  });
  $("#grid").addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) openProduct(c.dataset.id); });

  // card video: photo first; the video plays only while the mouse is over the card
  // (or the finger touches it on mobile), one at a time
  let activeVid = null;
  const vidObs = new IntersectionObserver((entries) => entries.forEach((e) => { if (!e.isIntersecting && e.target === activeVid) stopVideo(); }), { threshold: 0.3 });
  function playVideo(cardEl) {
    const i = BY_ID.get(cardEl.dataset.id);
    if (!i || !i.video) return;
    let v = cardEl.querySelector("video");
    if (!v) {
      v = document.createElement("video");
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", src: i.video });
      v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.disablePictureInPicture = true;
      v.addEventListener("playing", () => { if (v === activeVid) v.classList.add("on"); });
      cardEl.querySelector(".card__img").appendChild(v);
      vidObs.observe(v);
    }
    if (activeVid && activeVid !== v) stopVideo();
    activeVid = v;
    v.muted = true;
    v.play().catch(() => {});
    if (v.readyState >= 3) v.classList.add("on");
  }
  function stopVideo() {
    if (!activeVid) return;
    activeVid.pause();
    activeVid.classList.remove("on");
    activeVid = null;
  }
  $("#grid").addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest(".card");
    if (c && !c.contains(e.relatedTarget)) playVideo(c);
  });
  $("#grid").addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest(".card");
    if (c && !c.contains(e.relatedTarget) && activeVid && c.contains(activeVid)) stopVideo();
  });
  $("#grid").addEventListener("touchstart", (e) => { const c = e.target.closest(".card"); if (c) playVideo(c); }, { passive: true });

  // ------------------------------------------------ product modal
  const modal = $("#modal");
  let current = null, pickedSize = null;

  const ICONS = {
    terrain: `<svg viewBox="0 0 32 32" aria-hidden="true" class="ico"><circle cx="9" cy="8" r="3"/><path d="M9 2.5v1.5M9 12v1.5M3.5 8H5M13 8h1.5M5.1 4.1l1 1M11.9 10.9l1 1M5.1 11.9l1-1M11.9 5.1l1-1"/><path d="M5 30c1-6 3.5-10 8-13M11 30c0-5 1.5-9 5-12.5M17 30c0-6-1.2-10-3.5-13M21 30c0-6.5 2.5-11.5 7-14.5M26 30c-.8-4.5-3-7.5-6.5-9.5M3 30h27"/></svg>`,
    level: `<svg viewBox="0 0 32 32" aria-hidden="true" class="ico"><path d="M16 3l11 4v8.5C27 22.5 22 27.5 16 29.5 10 27.5 5 22.5 5 15.5V7z"/><path d="M16 9.5l1.4 2.9 3.2.4-2.3 2.2.6 3.1-2.9-1.5-2.9 1.5.6-3.1-2.3-2.2 3.2-.4zM10.5 19l.7 1.4 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2zM21.5 19l.7 1.4 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2z"/></svg>`,
    boost: `<svg viewBox="0 0 32 32" aria-hidden="true" class="ico"><path d="M2 13h7M1 17.5h8M4 22h6"/><path d="M12 22.5V12l3.5-3 3.5 3.5 4 3 5.5 1.5c1.8.5 2.5 1.7 2.5 3.2v2.3z"/><path d="M12 25.5h19M15 25.5v2M19 25.5v2M23 25.5v2M27 25.5v2M17 13.5l2.5-1.5M19 16l2.5-1.5"/></svg>`,
  };
  const PERK = {
    ig: `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-ig"/></svg>`,
    ruler: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8h20v8H2zm2 2v4h16v-4h-1v2h-2v-2h-2v2h-2v-2h-2v2H9v-2H7v2H5v-2z"/></svg>`,
    play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 110 20 10 10 0 010-20zm0 2a8 8 0 100 16 8 8 0 000-16zm-2 4.5l6 3.5-6 3.5z"/></svg>`,
  };

  function openProduct(id, push = true) {
    const i = BY_ID.get(id);
    if (!i) return;
    stopVideo();
    closeDrawer();
    current = i;
    pickedSize = (() => { const z = [...state.f.sizes].map(Number).find((s) => i.sizes.includes(s)); return z || null; })();

    // in the detail the video always comes first
    const slides = [], thumbs = [];
    if (i.video) {
      slides.push(`<div class="slide"><video src="${esc(i.video)}" poster="${img(i, 0)}" muted autoplay loop playsinline webkit-playsinline preload="auto" disablepictureinpicture disableremoteplayback></video></div>`);
      thumbs.push(`<img src="${img(i, 0)}" alt=""><span class="thumbs__play">${PERK.play}</span>`);
    }
    for (let n = 0; n < i.photos; n++) {
      slides.push(`<div class="slide" style="--bg:url('${img(i, n)}')"><img src="${img(i, n)}" alt="${esc(i.model)} — foto ${n + 1}" draggable="false" ${n ? 'loading="lazy"' : ""}></div>`);
      thumbs.push(`<img src="${img(i, n)}" alt="" loading="lazy">`);
    }
    $("#mSlides").innerHTML = slides.join("");
    $("#mSlides").scrollLeft = 0;
    $("#mDots").innerHTML = slides.map((_, n) => `<button type="button" aria-label="Ir para ${n + 1}" class="${n === 0 ? "on" : ""}" data-n="${n}"></button>`).join("");
    $("#mThumbs").innerHTML = thumbs.map((t, n) => `<button type="button" data-n="${n}" class="${n === 0 ? "on" : ""}" aria-label="Ver ${n + 1}">${t}</button>`).join("");
    const multi = slides.length > 1;
    $("#mPrev").hidden = $("#mNext").hidden = $("#mDots").hidden = $("#mThumbs").hidden = !multi;
    const v = $("#mSlides video");
    if (v) { v.muted = true; v.volume = 0; v.play().catch(() => {}); }
    $("#mMark").innerHTML = brandMark(i.brand, "gmark");

    $("#mBrand").textContent = [i.brand, i.line].filter(Boolean).join(" · ");
    $("#mTitle").textContent = fullName(i);
    $("#mRef").innerHTML = `Ref. ${esc(i.id)}${i.surfaces.length ? ` · ${i.surfaces.join(" / ")}` : ""}`;
    $("#mBadges").innerHTML = (i.new ? `<span class="pill pill--new">Novidade</span>` : "")
      + (i.limited ? `<span class="pill pill--last">Últimos pares</span>` : "")
      + i.surfaces.map((s) => `<span class="scode scode--lg" style="--c:var(--s-${s})">${s}</span>`).join("");

    $("#mPerks").innerHTML = [
      [PERK.ig, "Encomenda por mensagem no Instagram"],
      [PERK.ruler, "Ajudamos-te a escolher o tamanho certo"],
      i.video ? [PERK.play, "Vídeo real desta chuteira"] : null,
    ].filter(Boolean).map(([ic, t]) => `<li>${ic}<span>${t}</span></li>`).join("");

    renderDetails(i);
    renderRelated(i);
    renderSizePick();
    setSizeList(false);

    if (!modal.open) { modal.showModal(); document.body.classList.add("lock"); }
    $("#mBox").scrollTop = 0;
    if (push) history.pushState({ id }, "", `#/c/${id}`);
    document.title = `${fullName(i)} — As Tuas Chuteiras`;
  }

  function renderDetails(i) {
    const lvl = levelOf(i), boost = boostOf(i);
    const terrain = i.surfaces.map((s) => surfLabel(s)).join(" / ");
    $("#mSpecs").innerHTML = [
      terrain ? [ICONS.terrain, "Terreno", terrain] : null,
      lvl ? [ICONS.level, "Nível", lvl] : null,
      boost ? [ICONS.boost, "Potenciam", boost] : null,
    ].filter(Boolean).map(([ic, k, v]) => `<div class="spec">${ic}<div><span>${k}:</span><b>${esc(v)}</b></div></div>`).join("");

    // short and scannable: two short sentences + a small fact sheet
    const has = (f) => i.features.includes(f);
    const mat = i.features.find((f) => MATERIALS.includes(f));
    const where = i.surfaces.map((s) => SURF_WHERE[s]).filter(Boolean);
    const editions = editionsOf(i);
    const lead = [
      where.length ? `Ideal para ${joinPt(where)}.` : "",
      LINE_SHORT[i.line] ? `Pensada para ${LINE_SHORT[i.line]}.` : "",
    ].filter(Boolean).join(" ");

    const facts = [
      ["Piso", i.surfaces.map((s) => `${s} · ${surfLabel(s)}`).join(" / ")],
      mat ? ["Material", mat] : null,
      has("Cano alto") ? ["Cano", "Alto"] : has("Cano baixo") ? ["Cano", "Baixo"] : null,
      has("Sem atacadores") ? ["Atacadores", "Sem atacadores"] : has("Com atacadores") ? ["Atacadores", "Com atacadores"] : null,
      has("Criança") ? ["Para", "Criança"] : null,
      editions.length ? ["Edição", joinPt(editions)] : null,
      i.limited ? ["Últimos pares", i.sizes.join(", ")] : null,
    ].filter((f) => f && f[1]);

    $("#mDesc").innerHTML = `
      <p class="m-desc__ref">${esc(i.model)} · ref. ${esc(i.id)}</p>
      ${lead ? `<p class="m-desc__lead">${esc(lead)}</p>` : ""}
      <dl class="facts">${facts.map(([k, val]) => `<dt>${k}</dt><dd>${esc(val)}</dd>`).join("")}</dl>
      <div class="m-desc__tags">${i.surfaces.map((s) => `<button type="button" class="tagbtn" data-surface="${s}">${s}: ${esc(surfLabel(s))}</button>`).join("")}${i.line ? `<button type="button" class="tagbtn" data-line="${esc(i.line)}" data-brand="${esc(i.brand)}">${esc(i.brand)} ${esc(i.line)}</button>` : ""}</div>`;
  }
  $("#mDesc").addEventListener("click", (e) => {
    const b = e.target.closest(".tagbtn"); if (!b) return;
    FACETS.forEach((f) => state.f[f.key].clear());
    state.q = ""; $("#q").value = "";
    if (b.dataset.surface) state.f.surfaces.add(b.dataset.surface);
    if (b.dataset.line) { state.f.brands.add(b.dataset.brand); state.f.lines.add(b.dataset.line); }
    closeProduct();
    update();
    setTimeout(scrollToResults, 60);
  });

  function renderRelated(i) {
    const same = (x) => x.id !== i.id && x.brand === i.brand && (i.line ? x.line === i.line : true);
    const rel = ITEMS.filter(same)
      .map((x) => [x, x.surfaces.some((s) => i.surfaces.includes(s)) ? 0 : 1])
      .sort((a, b) => a[1] - b[1] || Math.abs(a[0].order - i.order) - Math.abs(b[0].order - i.order))
      .slice(0, 12).map((e) => e[0]);
    $("#mRelWrap").hidden = !rel.length;
    $("#mRel").innerHTML = rel.map((x) => `<button type="button" class="rcard" data-id="${x.id}">
      <span class="rcard__img"><img src="${img(x, "t")}" alt="" loading="lazy"></span>
      <span class="rcard__t">${esc(shortName(x))}</span>
      <span class="rcard__s">${x.surfaces.join(" / ")} · ${sizeRange(x)}</span></button>`).join("");
    $("#mRel").scrollLeft = 0;
  }
  $("#mRel").addEventListener("click", (e) => {
    const b = e.target.closest(".rcard"); if (!b) return;
    openProduct(b.dataset.id, false);
    history.replaceState({ id: b.dataset.id }, "", `#/c/${b.dataset.id}`);
  });

  // size picker: a dropdown with a scrollable list (EU size + foot length in cm when the guide has it)
  function cmFor(brand, z) {
    const G = (window.SIZE_GUIDE || {})[brand === "Supreme x Nike" ? "Nike" : brand];
    if (!G) return null;
    for (const g of Object.values(G.groups)) {
      const k = g.head.indexOf("CM");
      if (k < 0) continue;
      const row = g.rows.find((r) => !/[⅓⅔]/.test(r[0]) && parseFloat(r[0]) === z);
      if (row) return row[k];
    }
    return null;
  }
  function setSizeList(open) {
    $("#mSizes").hidden = !open;
    $("#mSizeBtn").setAttribute("aria-expanded", open);
    $("#mSizePick").classList.toggle("open", open);
    // scroll only inside the list (scrollIntoView would also move the dialog sideways)
    if (open) {
      const list = $("#mSizes"), sel = $("#mSizes [aria-selected='true']");
      list.scrollTop = sel ? sel.offsetTop - (list.clientHeight - sel.offsetHeight) / 2 : 0;
    }
  }
  function renderSizePick() {
    const i = current;
    $("#mSizePick").hidden = !i.sizes.length;
    $("#mSizes").innerHTML = i.sizes.map((z) => {
      const cm = cmFor(i.brand, z);
      return `<button type="button" class="sizepick__opt" role="option" data-value="${z}" aria-selected="${pickedSize === z}"><b>${z}</b>${cm ? `<span>${cm} cm</span>` : ""}</button>`;
    }).join("");
    $("#mSizeVal").innerHTML = pickedSize ? `Tamanho <b>${pickedSize}</b>` : "Escolhe o tamanho";
    $("#mSizePick").classList.toggle("has-value", !!pickedSize);
    $("#mOrderLabel").textContent = pickedSize ? `Pedir tamanho ${pickedSize}` : "Pedir tamanho";
  }
  $("#mSizeBtn").addEventListener("click", () => setSizeList($("#mSizes").hidden));
  $("#mSizes").addEventListener("click", (e) => {
    const b = e.target.closest(".sizepick__opt"); if (!b) return;
    pickedSize = +b.dataset.value; renderSizePick(); setSizeList(false);
  });
  document.addEventListener("click", (e) => { if (!$("#mSizes").hidden && !e.target.closest("#mSizePick")) setSizeList(false); });

  function closeProduct(fromHistory = false) {
    if (!modal.open) return;
    $("#mSlides").innerHTML = "";
    modal.close();
    document.body.classList.remove("lock");
    document.title = "As Tuas Chuteiras — Catálogo";
    if (!fromHistory && location.hash.startsWith("#/c/")) history.back();
  }
  $("#mClose").addEventListener("click", () => closeProduct());
  modal.addEventListener("cancel", (e) => { e.preventDefault(); closeProduct(); });
  modal.addEventListener("click", (e) => { if (e.target === modal) closeProduct(); });

  const slidesEl = $("#mSlides");
  const go = (d) => slidesEl.scrollBy({ left: d * slidesEl.clientWidth, behavior: "smooth" });
  const goTo = (n) => slidesEl.scrollTo({ left: n * slidesEl.clientWidth, behavior: "smooth" });
  $("#mPrev").addEventListener("click", () => go(-1));
  $("#mNext").addEventListener("click", () => go(1));
  $("#mDots").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) goTo(+b.dataset.n); });
  $("#mThumbs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) goTo(+b.dataset.n); });
  slidesEl.addEventListener("scroll", () => {
    const n = Math.round(slidesEl.scrollLeft / slidesEl.clientWidth);
    $$("#mDots button").forEach((d, k) => d.classList.toggle("on", k === n));
    $$("#mThumbs button").forEach((d, k) => d.classList.toggle("on", k === n));
  }, { passive: true });

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* fallback */ }
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
    ta.remove(); return ok;
  }
  // greeting by the customer's local time
  function greeting(d = new Date()) {
    const h = d.getHours();
    return h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 20 ? "Boa tarde" : "Boa noite";
  }
  // text of the request (copied silently, ready to paste in the Instagram chat)
  function orderMessage(i) {
    const gen = i.generation ? ` (${i.generation}.ª geração)` : "";
    const surf = i.surfaces.length ? `, piso ${i.surfaces.map((s) => `${s} (${surfLabel(s).toLowerCase()})`).join(" / ")}` : "";
    const size = pickedSize ? `, no tamanho ${pickedSize}` : "";
    const link = /^https?:$/.test(location.protocol) ? `${location.origin}${location.pathname}#/c/${i.id}` : "";
    return [`${greeting()}! Tem disponível a chuteira ${i.model}${gen}${surf}${size}?`, "", `Ref.: ${i.id}`, link, "", "Obrigado!"]
      .filter((l, k, a) => l !== "" || (a[k - 1] !== "" && k < a.length - 1)).join("\n").replace(/\n{3,}/g, "\n\n");
  }
  // "Pedir": copy the request (no message on screen) and open the Instagram chat
  $("#mOrder").addEventListener("click", () => {
    if (!current) return;
    copy(orderMessage(current));
    window.open(IG_DM, "_blank", "noopener");
  });
  $("#mShare").addEventListener("click", async () => {
    if (!current) return;
    const url = `${location.origin}${location.pathname}#/c/${current.id}`;
    if (navigator.share) { try { await navigator.share({ title: `${fullName(current)} — As Tuas Chuteiras`, url }); } catch (_) { /* cancelled */ } return; }
    copy(url); toast("Link copiado!");
  });

  // ------------------------------------------------ size guide (EU-based)
  const sg = $("#sg");
  const SG = window.SIZE_GUIDE || {};
  const SG_TABS = ["Nike", "Adidas", "Puma", "Mizuno", "New Balance", "Asics", "Medidas"].filter((k) => SG[k]);
  const sgBrandFor = (b) => (b === "Supreme x Nike" ? "Nike" : SG[b] ? b : "Medidas");
  let sgBrand = "Nike", sgGroup = null, sgPick = null;
  function renderSG() {
    const data = SG[sgBrand];
    const groups = Object.keys(data.groups);
    if (!groups.includes(sgGroup)) sgGroup = groups[0];
    $("#sgTabs").innerHTML = SG_TABS.map((k) => `<button type="button" data-v="${k}" aria-pressed="${k === sgBrand}">${k === "Medidas" ? "Outras marcas" : k}</button>`).join("");
    // always show the group row (e.g. "Adulto") so the popup keeps the same layout for every brand
    $("#sgGroups").innerHTML = groups.map((g) => `<button type="button" data-v="${g}" aria-pressed="${g === sgGroup}">${g}</button>`).join("");
    const tb = data.groups[sgGroup];
    $("#sgBody").innerHTML = `<table><thead><tr>${tb.head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>
      <tbody>${tb.rows.map((r) => `<tr class="${sgPick && parseFloat(r[0]) === sgPick && !/[⅓⅔]/.test(r[0]) ? "is-pick" : ""}">${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    $("#sgNote").innerHTML = data.note
      ? esc(data.note)
      : "<b>Como medir:</b> mede o pé do calcanhar à ponta do dedo maior e escolhe o tamanho cujo valor em CM é igual ou ligeiramente maior.";
    const row = $("#sgBody tr.is-pick");
    if (row) { const body = $("#sgBody"); body.scrollTop = row.offsetTop - body.clientHeight / 2; }
  }
  function openSG(brand) {
    if (brand) sgBrand = sgBrandFor(brand);
    sgGroup = null;
    sgPick = modal.open ? pickedSize : null;
    renderSG();
    sg.showModal();
    document.body.classList.add("lock");
  }
  $("#sgTabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { sgBrand = b.dataset.v; sgGroup = null; renderSG(); } });
  $("#sgGroups").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { sgGroup = b.dataset.v; renderSG(); } });
  $("#sgClose").addEventListener("click", () => sg.close());
  sg.addEventListener("click", (e) => { if (e.target === sg) sg.close(); });
  sg.addEventListener("close", () => { if (!modal.open) document.body.classList.remove("lock"); if (location.hash === "#/tamanhos") history.replaceState(null, "", location.pathname); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-size-guide]")) openSG(modal.open && current ? current.brand : null); });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!$("#sortMenu").hidden) setSortMenu(false); if (drawer.classList.contains("open")) closeDrawer(); }
    if (!modal.open || sg.open) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  // ------------------------------------------------ cards per row (2×2 squares = bigger, 3×3 dots = more)
  const VIEWS = [
    { max: 639, opts: [1, 2], def: 2 },
    { max: 999, opts: [2, 3], def: 3 },
    { max: 1399, opts: [3, 4], def: 4 },
    { max: Infinity, opts: [4, 6], def: 4 },
  ];
  const ICON_BIG = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>`;
  const ICON_MANY = `<svg viewBox="0 0 24 24" aria-hidden="true">${[4.5, 12, 19.5].flatMap((y) => [4.5, 12, 19.5].map((x) => `<circle cx="${x}" cy="${y}" r="2.3"/>`)).join("")}</svg>`;
  let viewMode = null;
  const storeKey = (m) => `atc-cols-${m.max}`;
  function applyView() {
    const m = VIEWS.find((v) => window.innerWidth <= v.max);
    let cols = m.def;
    try { const saved = +localStorage.getItem(storeKey(m)); if (m.opts.includes(saved)) cols = saved; } catch (_) { /* no storage */ }
    $("#grid").style.setProperty("--cols", cols);
    $("#grid").dataset.cols = cols;
    if (viewMode !== m) {
      viewMode = m;
      $("#view").innerHTML = m.opts.map((n, k) => `<button type="button" data-cols="${n}" title="${n} por linha" aria-label="${n} por linha">${k === 0 ? ICON_BIG : ICON_MANY}</button>`).join("");
    }
    $$("#view button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.cols === cols));
  }
  $("#view").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.getAttribute("aria-pressed") === "true") return;
    try { localStorage.setItem(storeKey(viewMode), b.dataset.cols); } catch (_) { /* no storage */ }
    flipGrid(applyView);
  });

  // FLIP animation: cards glide/resize from their old spot to the new one,
  // and the page stays on the same boot instead of jumping
  function flipGrid(change) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = $$("#grid > .card, #grid > .grid__head");
    const vh = window.innerHeight;
    const before = new Map();
    items.forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom > -100 && r.top < vh + 100) before.set(el, r); });
    const barH = $(".topbar").offsetHeight + $("#toolbar").offsetHeight;
    const anchor = [...before.keys()].find((el) => el.classList.contains("card") && before.get(el).top >= barH - 40);

    change();
    if (anchor) {
      const dy = anchor.getBoundingClientRect().top - before.get(anchor).top;
      if (Math.abs(dy) > 1) window.scrollTo({ top: window.scrollY + dy, behavior: "instant" });
    }
    if (reduce) return;

    const ease = "cubic-bezier(.2, .8, .2, 1)";
    let fresh = 0;
    items.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      el.getAnimations().forEach((a) => a.cancel());
      const old = before.get(el);
      if (old) {
        const s = old.width / r.width;
        el.animate([
          { transformOrigin: "0 0", transform: `translate(${old.left - r.left}px, ${old.top - r.top}px) scale(${s})` },
          { transformOrigin: "0 0", transform: "none" },
        ], { duration: 520, easing: ease });
      } else {
        el.animate([{ opacity: 0, transform: "translateY(14px) scale(.96)" }, { opacity: 1, transform: "none" }],
          { duration: 420, delay: 120 + Math.min(fresh++ * 25, 300), easing: ease, fill: "backwards" });
      }
    });
  }
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(applyView, 120); });

  // ------------------------------------------------ soles (tiles + "Que piso escolher?" animation)
  // Sole seen from below (heel on the left, toe on the right), viewBox 0 0 240 96.
  // Each surface gets its own stud type, like real soleplates:
  // FG conical + bladed · SG aluminium screw-in + small blades · AG hollow tubes
  // MG many short cones · TF small rubber nubs all over · IC flat herringbone with pivot.
  const SOLE = "M20,48 C20,31 32,22 50,22 C66,22 78,26 92,29 C108,32 120,27 138,22 C162,15 200,15 220,26 C234,34 234,62 220,70 C200,81 166,80 144,74 C124,69 108,68 92,69 C78,70 66,74 50,74 C32,74 20,65 20,48 Z";
  const fore = (x, y) => ((x - 182) / 48) ** 2 + ((y - 48) / 30) ** 2;
  const heel = (x, y) => ((x - 50) / 28) ** 2 + ((y - 48) / 25) ** 2;
  const mid = (x, y) => x > 78 && x < 140 && y > 34 && y < 63;
  const grid = (step, test) => {
    const p = [];
    for (let row = 0, y = 18; y < 80; y += step * 0.87, row++) {
      for (let x = 18 + (row % 2 ? step / 2 : 0); x < 232; x += step) if (test(x, y)) p.push([x, y]);
    }
    return p;
  };
  const f1 = (n) => +n.toFixed(2);
  const stud = (body, k, n) => `<g class="stud" style="animation-delay:${Math.min(k * (0.55 / n), 0.55).toFixed(3)}s">${body}</g>`;
  const shadow = (x, y, r) => `<circle cx="${f1(x + r * 0.18)}" cy="${f1(y + r * 0.28)}" r="${f1(r)}" fill="rgba(0,0,0,.2)"/>`;
  const shine = (x, y, r) => `<circle cx="${f1(x - r * 0.32)}" cy="${f1(y - r * 0.32)}" r="${f1(r * 0.36)}" fill="#fff" opacity=".6"/>`;
  const cone = (x, y, r) => shadow(x, y, r) + `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--c)" stroke="rgba(0,0,0,.28)" stroke-width=".8"/>` + `<circle cx="${x}" cy="${y}" r="${f1(r * 0.5)}" fill="rgba(255,255,255,.18)"/>` + shine(x, y, r);
  const blade = (x, y, w, h, a) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${f1(x - w / 2 + 0.8)}" y="${f1(y - h / 2 + 1.2)}" width="${w}" height="${h}" rx="${h / 2}" fill="rgba(0,0,0,.2)"/><rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${w}" height="${h}" rx="${h / 2}" style="fill:var(--c)" stroke="rgba(0,0,0,.28)" stroke-width=".8"/><rect x="${f1(x - w / 2 + 2)}" y="${f1(y - h / 2 + 0.9)}" width="${f1(w * 0.45)}" height="${f1(h * 0.3)}" rx="${f1(h * 0.15)}" fill="#fff" opacity=".55"/></g>`;
  const hollow = (x, y, r) => shadow(x, y, r) + `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--c)" stroke="rgba(0,0,0,.3)" stroke-width=".7"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.5)}" fill="#f3f3f4" stroke="rgba(0,0,0,.35)" stroke-width=".7"/>`;
  const metal = (x, y, r) => shadow(x, y, r) + `<circle cx="${x}" cy="${y}" r="${r}" fill="#dedfe1" stroke="#86898d" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.62)}" fill="#b9bcc0" stroke="#9a9da1" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.2)}" fill="#7c7f83"/>` + shine(x, y, r) + `<circle cx="${x}" cy="${y}" r="${f1(r + 1.6)}" fill="none" style="stroke:var(--c)" stroke-width="1.4"/>`;
  const nub = (x, y, r) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" style="fill:var(--c)" stroke="rgba(0,0,0,.22)" stroke-width=".5"/>`;

  const SOLE_FILL = { TF: ["#e6e7ea", "#c3c5ca"], IC: ["#efe4d2", "#cdb795"] };
  function soleInner(code) {
    const [fill, stroke] = SOLE_FILL[code] || ["#f3f3f4", "#c6c7cb"];
    let s = `<path d="${SOLE}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
      + `<path d="${SOLE}" fill="none" stroke="rgba(0,0,0,.1)" stroke-width="1" stroke-dasharray="3 3" transform="translate(7.5 2.88) scale(.94)"/>`;
    const studs = [];
    if (!["TF", "IC"].includes(code)) {
      // midfoot chassis between heel and forefoot plates
      s += `<path d="M84,36 C100,33 118,32 136,30 L136,66 C118,64 100,63 84,61 Z" fill="rgba(0,0,0,.07)" stroke="rgba(0,0,0,.12)" stroke-width="1"/>`
        + `<path d="M98,35 L98,62 M110,34 L110,63 M122,33 L122,64" stroke="rgba(0,0,0,.1)" stroke-width="1.4" stroke-linecap="round"/>`;
    }
    if (code === "FG") {
      studs.push(cone(35, 38, 5.6), cone(35, 58, 5.6), cone(63, 31, 5.2), cone(63, 65, 5.2),
        blade(147, 29, 15, 6.4, -12), cone(172, 25, 5.8), blade(199, 25, 15, 6.4, 12), cone(219, 48, 5.6),
        blade(149, 68, 15, 6.4, 10), cone(173, 71, 5.8), blade(200, 69, 15, 6.4, -12), blade(186, 48, 11, 5.4, 90));
    } else if (code === "SG") {
      studs.push(metal(36, 38, 6), metal(36, 58, 6), blade(64, 48, 11, 4.6, 90),
        metal(150, 30, 6.2), metal(150, 66, 6.2), metal(197, 26, 6.2), metal(198, 69, 6.2),
        blade(173, 48, 11, 4.6, 90), cone(219, 48, 3.6), cone(174, 30, 3), cone(175, 67, 3));
    } else if (code === "AG") {
      grid(13, (x, y) => fore(x, y) < 0.62 || heel(x, y) < 0.55).forEach(([x, y]) => studs.push(hollow(x, y, 4.2)));
    } else if (code === "MG") {
      grid(11, (x, y) => fore(x, y) < 0.68 || heel(x, y) < 0.6).forEach(([x, y]) => studs.push(cone(x, y, 3.2)));
    } else if (code === "TF") {
      grid(6.6, (x, y) => fore(x, y) < 0.72 || heel(x, y) < 0.68 || (mid(x, y) && y > 37 && y < 60)).forEach(([x, y]) => studs.push(nub(x, y, 2.1)));
    } else if (code === "IC") {
      // herringbone tread + pivot circle under the ball of the foot
      let path = "";
      for (let y = 26; y < 74; y += 6) {
        for (let x = 24; x < 230; x += 8) {
          const inside = fore(x, y) < 0.74 || heel(x, y) < 0.7 || (mid(x, y) && y > 37 && y < 60);
          if (inside && Math.hypot(x - 184, y - 48) > 17) path += `M${x - 3},${y + 2}L${x},${y - 1.5}L${x + 3},${y + 2}`;
        }
      }
      studs.push(`<path d="${path}" fill="none" style="stroke:var(--c)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`,
        `<circle cx="184" cy="48" r="13" fill="none" style="stroke:var(--c)" stroke-width="1.6"/>`,
        `<circle cx="184" cy="48" r="7.5" fill="none" style="stroke:var(--c)" stroke-width="1.6"/>`,
        `<circle cx="184" cy="48" r="2.4" style="fill:var(--c)"/>`);
    }
    return s + studs.map((b, k) => stud(b, k, studs.length)).join("");
  }
  let pisoIdx = 0, pisoTimer;
  const PISO_MS = 5000;
  const pisoDlg = $("#pisoDlg");
  function showPiso(k) {
    pisoIdx = (k + SURF_ORDER.length) % SURF_ORDER.length;
    const code = SURF_ORDER[pisoIdx];
    $("#piso").style.setProperty("--c", `var(--s-${code})`);
    $("#pisoSole").innerHTML = soleInner(code);
    $("#pisoCode").textContent = code;
    $("#pisoLabel").textContent = surfLabel(code);
    $("#pisoHelp").textContent = PISO_TEXT[code];
    $("#pisoGo").textContent = `Ver chuteiras ${code} →`;
    $("#pisoGo").dataset.code = code;
    $$(".piso__text p").forEach((p) => { p.style.animation = "none"; void p.offsetWidth; p.style.animation = ""; });
    $("#pisoDots").innerHTML = SURF_ORDER.map((c, i) => `<button type="button" data-k="${i}" aria-pressed="${i === pisoIdx}" aria-label="${c}" style="--c:var(--s-${c})">${c}</button>`).join("");
    const bar = $("#pisoBar");
    bar.classList.remove("run"); void bar.offsetWidth; bar.style.setProperty("--dur", `${PISO_MS}ms`); bar.classList.add("run");
  }
  function startPiso() {
    clearInterval(pisoTimer);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pisoTimer = setInterval(() => { if (!$("#piso").matches(":hover")) showPiso(pisoIdx + 1); }, PISO_MS);
  }
  function openPiso() {
    const first = state.f.surfaces.size ? SURF_ORDER.indexOf([...state.f.surfaces][0]) : 0;
    showPiso(Math.max(0, first));
    pisoDlg.showModal();
    document.body.classList.add("lock");
    startPiso();
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-piso]")) openPiso(); });
  $("#pisoClose").addEventListener("click", () => pisoDlg.close());
  pisoDlg.addEventListener("click", (e) => { if (e.target === pisoDlg) pisoDlg.close(); });
  pisoDlg.addEventListener("close", () => { clearInterval(pisoTimer); if (!modal.open) document.body.classList.remove("lock"); });
  $("#pisoDots").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { showPiso(+b.dataset.k); startPiso(); } });
  $("#pisoGo").addEventListener("click", (e) => {
    state.f.surfaces.clear(); state.f.surfaces.add(e.currentTarget.dataset.code);
    pisoDlg.close();
    update();
    scrollToResults();
  });

  // ------------------------------------------------ toast
  let tTimer;
  function toast(msg, ms = 2600) {
    const t = $("#toast");
    // an open <dialog> sits in the top layer, so the toast has to live inside it to be seen
    const host = $$("dialog[open]").pop() || document.body;
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg; t.hidden = false;
    clearTimeout(tTimer); tTimer = setTimeout(() => { t.hidden = true; }, ms);
  }

  // ------------------------------------------------ routing (#/c/<id>, #/tamanhos)
  function route() {
    if (location.hash === "#/tamanhos") { if (!sg.open) openSG(null); return; }
    const m = location.hash.match(/^#\/c\/(\d+)/);
    if (m) openProduct(m[1], false);
    else closeProduct(true);
  }
  window.addEventListener("popstate", route);

  // ------------------------------------------------ top ticker, stats, footer
  const NEW_N = ITEMS.filter((i) => i.new).length;
  // topics of the top strip (marcas = symbols only, pisos = acronyms only, to keep it short)
  const BRANDS_SHOWN_TICKER = ALL_BRANDS.filter((b) => b !== "Supreme x Nike");
  const TICKER = [
    NEW_N ? { act: "new", label: `${NEW_N} novidades`, html: `<b>Novidades</b><span>${NEW_N} chuteiras novas acabadas de chegar</span>` } : null,
    { act: "filters", label: `Marcas: ${BRANDS_SHOWN_TICKER.join(", ")}`, html: BRANDS_SHOWN_TICKER.map((b) => brandMark(b, "tmark")).join("") },
    { act: "ig", label: "Encomendas por mensagem no Instagram", html: `<b>Encomendas</b><span>por mensagem no Instagram @as_tuas_chuteiras</span>` },
    { act: "size", label: "Guia de tamanhos", html: `<b>Guia de tamanhos</b><span>não sabes o teu número?</span>` },
  ].filter(Boolean);
  // one topic at a time, repeated along the strip; the topic changes every few seconds
  const TICKER_MS = 10000;
  let tickIdx = 0;
  function renderTicker() {
    const x = TICKER[tickIdx];
    const one = (hidden) => `<button type="button" class="ticker__item" data-k="${tickIdx}" ${hidden ? 'tabindex="-1"' : `aria-label="${esc(x.label)}"`}>${x.html}</button>`;
    const track = $("#tickerTrack");
    // enough copies to cover the screen, in two identical halves → translateX(-50%) loops without a jump
    track.innerHTML = `<div class="ticker__half">${one(false)}</div>`;
    const reps = Math.max(2, Math.ceil(window.innerWidth / Math.max($(".ticker__half", track).offsetWidth, 1)) + 1);
    const half = (hidden) => Array.from({ length: reps }, (_, r) => one(hidden || r > 0)).join("");
    track.innerHTML = `<div class="ticker__half">${half(false)}</div><div class="ticker__half" aria-hidden="true">${half(true)}</div>`;
    const w = $(".ticker__half", track).offsetWidth;
    track.style.animationDuration = `${Math.max(w / 55, 14)}s`; // ~55px per second
  }
  function nextTicker() {
    const track = $("#tickerTrack");
    track.classList.add("out");
    setTimeout(() => { tickIdx = (tickIdx + 1) % TICKER.length; renderTicker(); track.classList.remove("out"); }, 350);
  }
  renderTicker();
  if (TICKER.length > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => { if (!$("#ticker").matches(":hover")) nextTicker(); }, TICKER_MS);
  }
  $("#ticker").addEventListener("click", (e) => {
    const b = e.target.closest(".ticker__item"); if (!b) return;
    const act = TICKER[+b.dataset.k].act;
    if (act === "new") { clearAll(); state.sort = "rec"; renderSortMenu(); update(); scrollToResults(); }
    if (act === "ig") window.open(IG_DM, "_blank", "noopener");
    if (act === "filters") openDrawer();
    if (act === "size") openSG(null);
    if (act === "piso") openPiso();
  });

  $("#stats").innerHTML = `<b>${fmt(ITEMS.length)}</b> chuteiras · <b>${ALL_BRANDS.length}</b> marcas${NEW_N ? ` · <b>${NEW_N}</b> novidades` : ""}`;
  $("#footBrands").innerHTML = ALL_BRANDS.filter((b) => b !== "Supreme x Nike").map((b) =>
    `<li><button type="button" data-fbrand="${esc(b)}">${markOf(b) ? `<svg class="fmark" viewBox="0 0 24 24" aria-hidden="true"><path d="${markOf(b)}"/></svg>` : ""}<span>${esc(b)}</span></button></li>`).join("");
  $("#footSurfaces").innerHTML = SURF_ORDER.map((s) => `<li><button type="button" data-fsurface="${s}"><span class="scode" style="--c:var(--s-${s})">${s}</span>${esc(SURF_SHORT[s])}</button></li>`).join("");
  $(".footer").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fbrand],[data-fsurface]"); if (!b) return;
    FACETS.forEach((f) => state.f[f.key].clear());
    state.q = ""; $("#q").value = "";
    if (b.dataset.fbrand) state.f.brands.add(b.dataset.fbrand);
    if (b.dataset.fsurface) state.f.surfaces.add(b.dataset.fsurface);
    update();
    scrollToResults();
  });
  // customer feedback: only real messages from data/feedback.js (empty list → just the Instagram button)
  const FEEDBACK = (window.FEEDBACK || []).filter((r) => r && r.nome && r.texto);
  $("#reviews").innerHTML = FEEDBACK.map((r) => {
    const stars = Math.max(0, Math.min(5, Math.round(+r.estrelas || 0)));
    return `<figure class="review">
      ${stars ? `<div class="review__stars" aria-label="${stars} de 5 estrelas">${"★".repeat(stars)}<span>${"★".repeat(5 - stars)}</span></div>` : ""}
      <blockquote>“${esc(r.texto)}”</blockquote>
      <figcaption><b>${esc(r.nome)}</b>${r.cidade ? ` · ${esc(r.cidade)}` : ""}${r.chuteira ? `<span>${esc(r.chuteira)}</span>` : ""}</figcaption>
    </figure>`;
  }).join("");
  $("#reviews").hidden = !FEEDBACK.length;
  $("#year").textContent = new Date().getFullYear();
  if (C.updated) $("#updated").textContent = `Catálogo atualizado em ${C.updated.split(" ")[0].split("-").reverse().join("/")}`;

  // ------------------------------------------------ small API for the virtual assistant (js/assistant.js)
  window.ATC = {
    ITEMS, ALL_BRANDS, LINE_BRAND, LINE_SHORT, SURF_SHORT, SURF_WHERE, PISO_TEXT, IG_DM,
    esc, norm, fmt, img, sizeRange, shortName, surfLabel, brandMark,
    openSG, openPiso, toast,
    // open a boot, with the size already chosen when it exists
    openProduct(id, size) {
      openProduct(id);
      if (size && current && current.sizes.includes(size)) { pickedSize = size; renderSizePick(); }
    },
    // show the catalogue with these filters (e.g. { surfaces: ["FG"], sizes: [42] })
    applyFilters(f) {
      FACETS.forEach((x) => state.f[x.key].clear());
      state.q = f.q || ""; $("#q").value = state.q;
      Object.entries(f).forEach(([k, vals]) => k !== "q" && (vals || []).forEach((v) => state.f[k] && state.f[k].add(String(v))));
      update();
      scrollToResults();
    },
  };

  renderSortMenu();
  applyView();
  update();
  route();
})();
