/* Virtual assistant — helps customers pick a boot.
   Free conversation first (like big football stores): understands positions, surfaces, sizes,
   brands, models, features, typos, negations ("não quero Nike") and follow-ups ("e em 44?").
   Also answers size conversions between brands, comparisons (FG vs AG, Superfly vs Vapor),
   ranges (Elite vs Academy) and common questions. The brand the customer asks for always wins,
   and new arrivals come first. Runs fully in the browser: no server, no AI service —
   every recommendation comes from the catalogue. */
(() => {
  "use strict";
  const A = window.ATC;
  if (!A) return;
  const { ITEMS, esc, norm, img, sizeRange, shortName, surfLabel, IG_DM, LINE_SHORT, SURF_WHERE, PISO_TEXT } = A;
  const $ = (s, el = document) => el.querySelector(s);
  const SG = window.SIZE_GUIDE || {};

  // ------------------------------------------------ knowledge
  const POSITIONS = {
    gr: { label: "Guarda-redes", name: "guarda-redes", lines: ["Predator", "Tiempo", "Copa", "Future", "Morelia", "Phantom"],
      tip: "Na baliza conta o conforto e a aderência para os apoios e as saídas rápidas: escolhe uma chuteira estável e confortável." },
    def: { label: "Defesa", name: "defesa", lines: ["Tiempo", "Copa", "Predator", "Morelia", "King", "Phantom"],
      tip: "Para defender, procura estabilidade e conforto: chuteiras resistentes, com bom apoio e boa aderência nos cortes." },
    medio: { label: "Médio", name: "médio", lines: ["Phantom", "Tiempo", "Predator", "Copa", "Future", "Magista"],
      tip: "No meio-campo, o passe e o toque fazem a diferença: procura um corte com boa sensação de bola." },
    extremo: { label: "Extremo", name: "extremo", lines: ["Mercurial", "F50", "Ultra", "X", "Alpha", "Furon"],
      tip: "Para jogar a extremo, procura chuteiras leves e com boa tração para arranques e mudanças de direção." },
    avancado: { label: "Avançado", name: "avançado", lines: ["Predator", "Phantom", "Mercurial", "Hypervenom", "T90", "F50"],
      tip: "Para finalizar, procura chuteiras com bom contacto na bola, para rematar com potência e colocação." },
  };
  const STYLES = {
    speed: { label: "Velocidade", lines: ["Mercurial", "F50", "Ultra", "X", "Alpha", "Furon"],
      tip: "Para quem vive da velocidade: chuteiras leves, com corte justo ao pé, para arranques rápidos." },
    control: { label: "Controlo e remate", lines: ["Predator", "Phantom", "T90", "Hypervenom", "Tekela"],
      tip: "Para dominar e rematar: zonas de aderência no corte ajudam a controlar a bola e a dar efeito." },
    touch: { label: "Toque e conforto", lines: ["Tiempo", "Copa", "Morelia", "King", "Top Flex", "Gato", "Top Sala"],
      tip: "Para quem privilegia o toque: cortes macios e confortáveis, com sensação de bola no pé." },
    creative: { label: "Criatividade", lines: ["Future", "Magista", "Phantom", "Hypervenom"],
      tip: "Para os criativos: chuteiras ágeis, que acompanham o pé nos dribles e nas mudanças de ritmo." },
  };
  const WHERE = {
    natural: { label: "Relva natural", short: "relva natural", surfaces: ["FG"] },
    sintetica: { label: "Relva sintética", short: "sintético", surfaces: ["FG", "AG", "MG"] },
    pelado: { label: "Pelado / piso duro", short: "pelado / piso duro", surfaces: ["TF"] },
    futsal: { label: "Futsal / pavilhão", short: "futsal", surfaces: ["IC"] },
    molhada: { label: "Relva molhada", short: "relva molhada", surfaces: ["SG"] },
  };
  const FEATS = {
    sem: { label: "sem atacadores", test: (i) => i.features.includes("Sem atacadores") },
    com: { label: "com atacadores", test: (i) => !i.features.includes("Sem atacadores") },
    alto: { label: "cano alto", test: (i) => i.features.includes("Cano alto") },
    baixo: { label: "cano baixo", test: (i) => !i.features.includes("Cano alto") },
    knit: { label: "em malha (knit)", test: (i) => i.features.some((f) => /Malha/.test(f)) },
    agua: { label: "impermeáveis", test: (i) => i.features.includes("Impermeável") },
    japan: { label: "made in Japan", test: (i) => i.features.includes("Made in Japan") },
  };
  const EDITIONS = {
    r9: "Edição Ronaldo R9", mbappe: "Edição Mbappé", neymar: "Edição Neymar", mundial: "Edição Mundial",
    retro: "Reedição / retro", euro: "Edição Euro", limitada: "Edição limitada",
  };
  // words from model names people use ("Superfly", "Vapor", "Laceless"…) → extra filter on the name
  const MODEL_TERMS = ["superfly", "vapor", "laceless", "tongue", "legend", "accuracy", "ultimate", "elite", "academy",
    "league", "club", "lunar", "neo", "speedportal", "crazyfast", "freak", "accelerator", "magistax", "finale", "orden", "ligera", "pure", "streetgato"];
  const BRANDS = A.ALL_BRANDS.filter((b) => b !== "Supreme x Nike");
  const LINES = Object.keys(LINE_SHORT);
  const brandKey = (i) => (i.brand === "Supreme x Nike" ? "Nike" : i.brand);
  const SIZES = [...new Set(ITEMS.flatMap((i) => i.sizes))].sort((a, b) => a - b).filter((z) => z >= 35 && z <= 46);
  const count = (fn) => ITEMS.filter(fn).length;

  // ------------------------------------------------ text helpers (typos tolerated)
  // common Portuguese words that look like model names and must never be "corrected"
  const STOP = new Set(["valor", "favor", "calor", "lugar", "joga", "jogo", "jogar", "jogos", "cota", "capa", "gajo", "gata", "pura",
    "nice", "como", "cada", "pode", "copo", "mole", "tipo", "puxa", "nada", "mais", "menos", "elas", "este", "esta", "nova", "novo",
    "tempo", "tempos", "temos", "receber", "recebo", "demoro", "demora", "pronto", "praia", "parte", "fica", "fico", "caro", "cara", "pena", "pois"]);
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: b.length + 1 }, (_, k) => k);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = d[j];
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return d[b.length];
  }
  const tokensOf = (t) => t.split(/[^a-z0-9+]+/).filter(Boolean);
  function mentions(t, tk, word) {
    const w = norm(word);
    if (/[^a-z0-9+]/.test(w)) return t.includes(w); // multi-word ("new balance", "top flex")
    const tol = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0;
    return tk.some((x) => x === w || (tol && !STOP.has(x) && x[0] === w[0] && x.length >= 3 && lev(x, w) <= tol));
  }

  // ------------------------------------------------ size guide helpers
  const euNum = (s) => parseFloat(String(s).replace(" ⅓", ".33").replace(" ⅔", ".67"));
  function sizeRows(brand) {
    const G = SG[brand];
    if (!G) return [];
    const out = [];
    Object.entries(G.groups).forEach(([gname, g]) => {
      const ci = g.head.indexOf("CM");
      if (ci < 0 || /Crian/.test(gname)) return;
      g.rows.forEach((r) => { const cm = parseFloat(r[ci]); if (!isNaN(cm)) out.push({ label: r[0], eu: euNum(r[0]), cm }); });
    });
    return out.sort((a, b) => a.cm - b.cm || a.eu - b.eu);
  }
  const cmOf = (brand, eu) => { const r = sizeRows(brand).find((x) => Math.abs(x.eu - eu) < 0.2); return r ? r.cm : null; };
  const euFor = (brand, cm) => sizeRows(brand).find((x) => x.cm >= cm - 0.001) || null;
  const fmtCm = (cm) => String(cm).replace(".", ",");
  const sizeLi = (b, r) => `<li><b>${b}:</b> ${esc(r.label)}${/[⅓⅔]/.test(r.label) ? ` (escolhe o ${Math.ceil(r.eu)})` : ""}</li>`;

  // ------------------------------------------------ UI
  const root = document.createElement("div");
  root.className = "ast-root";
  root.innerHTML = `
    <div class="ast-teaser" id="astTeaser" hidden>
      <button type="button" class="ast-teaser__x" aria-label="Fechar">×</button>
      <button type="button" class="ast-teaser__txt">Precisas de ajuda a escolher a chuteira?</button>
    </div>
    <button type="button" class="ast-fab" id="astFab" aria-label="Abrir assistente virtual" aria-expanded="false" aria-controls="astPanel">
      <svg class="ast-fab__chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a2 2 0 012 2v11a2 2 0 01-2 2H9l-5 4v-4a2 2 0 01-2-2V5a2 2 0 012-2zm3 6.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm5 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm5 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"/></svg>
      <svg class="ast-fab__x" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.4L17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>
    </button>
    <section class="ast" id="astPanel" role="dialog" aria-label="Assistente virtual" aria-hidden="true">
      <header class="ast__head">
        <img class="ast__avatar" src="assets/logo.jpg" alt="" onerror="this.onerror=null;this.src='assets/logo.svg'">
        <div class="ast__who"><b>Assistente virtual</b><span><i></i>Online · ajudo-te a escolher</span></div>
        <button type="button" class="ast__icon" id="astRestart" aria-label="Recomeçar conversa" title="Recomeçar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a5 5 0 11-5 5H5a7 7 0 107-7z"/></svg>
        </button>
        <button type="button" class="ast__icon" id="astClose" aria-label="Minimizar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg>
        </button>
      </header>
      <div class="ast__log" id="astLog" aria-live="polite"></div>
      <form class="ast__form" id="astForm" autocomplete="off">
        <input id="astInput" type="text" placeholder="Precisas de ajuda?" aria-label="Mensagem" enterkeyhint="send">
        <button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20.5V14l9-2-9-2V3.5L22 12z"/></svg></button>
      </form>
    </section>`;
  document.body.appendChild(root);

  const panel = $("#astPanel"), log = $("#astLog"), fab = $("#astFab"), input = $("#astInput");
  const time = () => new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  const scrollDown = () => requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function addMsg(who, html) {
    const el = document.createElement("div");
    el.className = `msg msg--${who}`;
    el.innerHTML = `<div class="msg__b">${html}<time>${time()}</time></div>`;
    log.appendChild(el);
    scrollDown();
    return el;
  }
  let busy = Promise.resolve();
  let gen = 0; // bumped on restart so queued messages from the old conversation are dropped
  const queue = (fn) => { const g = gen; busy = busy.then(() => (g === gen ? fn() : undefined)); return busy; };
  // bot messages are queued, each one preceded by a short "a escrever…" indicator
  function bot(html, ms = 550) {
    return queue(async () => {
      const t = document.createElement("div");
      t.className = "msg msg--bot";
      t.innerHTML = `<div class="msg__b typing"><span></span><span></span><span></span></div>`;
      log.appendChild(t); scrollDown();
      await wait(ms);
      t.remove();
      addMsg("bot", html);
    });
  }
  function chips(options) {
    return queue(() => {
      const box = document.createElement("div");
      box.className = "ast-chips";
      box.innerHTML = options.map((o, k) => `<button type="button" data-k="${k}">${esc(o.label)}</button>`).join("");
      box.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const o = options[+b.dataset.k];
        box.remove();
        if (!o.silent) addMsg("user", esc(o.label));
        o.cb();
      });
      log.appendChild(box); scrollDown();
    });
  }
  const clearChips = () => log.querySelectorAll(".ast-chips").forEach((c) => c.remove());
  const say = (text) => ({ label: text, silent: true, cb: () => onText(text) }); // chip that "types" a message
  const igChip = { label: "Falar no Instagram", silent: true, cb: () => window.open(IG_DM, "_blank", "noopener") };

  // ------------------------------------------------ conversation state
  let p;
  function reset() {
    p = {
      pos: null, style: null, where: null, size: null, line: null, edition: null, kid: false, onlyNew: false,
      brands: new Set(), notBrands: new Set(), notLines: new Set(), terms: new Set(), feats: new Set(),
      skip: new Set(), page: 0, last: null,
    };
  }
  reset();

  // ------------------------------------------------ understanding a message
  function parse(raw) {
    // drop punctuation but keep decimals like "26,5"
    let t = ` ${norm(raw).replace(/[?!;:]+/g, " ").replace(/(\d)[.,](\d)/g, "$1#$2").replace(/[.,]+/g, " ").replace(/#/g, ",")} `;
    const f = { brands: [], notBrands: [], notLines: [], terms: [], feats: [] };

    // negations first ("não quero nike", "sem adidas", "nada de puma"), then remove them from the text
    t = t.replace(/\b(?:nao|sem|nada de|menos|exceto|excepto|tirando)\s+(?:quero\s+|gosto\s+(?:de|da|das)\s+|da\s+|de\s+|das\s+|a\s+|o\s+|as\s+)?(new balance|[a-z0-9+]+)/g, (m, w) => {
      const b = BRANDS.find((x) => mentions(` ${w} `, [w], x));
      if (b) { f.notBrands.push(b); return " "; }
      const l = LINES.find((x) => norm(x) === w);
      if (l) { f.notLines.push(l); return " "; }
      return m;
    });
    const tk = tokensOf(t);
    const has = (re) => re.test(t);

    // foot length in cm, and EU sizes
    const cm = t.match(/\b(1[5-9]|2\d|3[0-2])(?:[.,](\d))?\s*(?:cm|centimetros|centimetro)\b/);
    if (cm) f.cm = parseFloat(`${cm[1]}.${cm[2] || 0}`);
    const t2 = cm ? t.replace(cm[0], " ") : t;
    const z = t2.match(/\b(3[0-9]|4[0-8])(?:[.,]5)?\b/);
    if (z) f.size = +z[1];

    // position / style
    if (has(/extremo|\bala\b|winger|lateral ofensiv/)) f.pos = "extremo";
    else if (has(/avancad|ponta de lanca|ponta-de-lanca|\bpl\b|finaliza|goleador/)) f.pos = "avancado";
    else if (has(/\bmedio|meio campo|meio-campo|centrocampista|trinco|\bmed\b|numero 10|organizador/)) f.pos = "medio";
    else if (has(/defesa|central|lateral|defensor|zagueiro|\bdc\b/)) f.pos = "def";
    else if (has(/guarda[- ]?redes|\bgr\b|baliza|keeper|goleiro/)) f.pos = "gr";
    if (has(/veloc|rapid|veloz|sprint|explosiv|\bleves?\b/)) f.style = "speed";
    else if (has(/control|remat|domin|potencia/)) f.style = "control";
    else if (has(/toque|confort|macia|macio/)) f.style = "touch";
    else if (has(/criativ|agil|drible|finta|tecnic/)) f.style = "creative";

    // where they play
    if (has(/sintetic|artificial|\bag\b|\bmg\b/)) f.where = "sintetica";
    else if (has(/pelado|turf|\btf\b|piso duro|cimento|alcatr|\bterra\b|\brua\b|street/)) f.where = "pelado";
    else if (has(/futsal|pavilhao|indoor|\bic\b|salao|ginasio/)) f.where = "futsal";
    else if (has(/molhad|\blama\b|lamacent|\bsg\b|aluminio|pitons de metal|enlamead/)) f.where = "molhada";
    else if (has(/natural|\bfg\b|\brelva\b|relvado/)) f.where = "natural";

    // brands, lines and model words (typos tolerated)
    BRANDS.forEach((b) => { if (!f.notBrands.includes(b) && mentions(t, tk, b)) f.brands.push(b); });
    if (has(/supreme/) && !f.brands.includes("Nike")) f.brands.push("Nike");
    let line = LINES.find((l) => !f.notLines.includes(l) && l.length > 2 && mentions(t, tk, l));
    if (!line && has(/\badidas x\b|\bx speed|\blinha x\b/)) line = "X";
    if (has(/\bpredador/)) line = "Predator";
    if (line) f.line = line;
    MODEL_TERMS.forEach((w) => { if (mentions(t, tk, w)) f.terms.push(w); });

    // features, editions, kids, news
    if (has(/sem atacador|sem cordo|laceless|sem atilhos/)) f.feats.push("sem");
    else if (has(/com atacador|com cordo/)) f.feats.push("com");
    if (has(/cano alto|\bbota\b|com meia|tornozel|botinha/)) f.feats.push("alto");
    else if (has(/cano baixo|sem meia/)) f.feats.push("baixo");
    if (has(/\bknit\b|malha/)) f.feats.push("knit");
    if (has(/impermeav|nao deixa entrar agua/)) f.feats.push("agua");
    if (has(/japao|japan|japones/)) f.feats.push("japan");
    if (has(/\br9\b|ronaldo nazario|fenomeno|\bronaldo\b/)) f.edition = "r9";
    else if (has(/mbappe/)) f.edition = "mbappe";
    else if (has(/neymar/)) f.edition = "neymar";
    else if (has(/mundial|world cup|campeonato do mundo/)) f.edition = "mundial";
    else if (has(/\bretro|classic|reedica|antigas?\b|vintage/)) f.edition = "retro";
    else if (has(/\beuro\b/)) f.edition = "euro";
    else if (has(/limitad/)) f.edition = "limitada";
    if (has(/crianca|miudo|miuda|filho|filha|junior|infantil|menino|menina/)) f.kid = true;
    if (has(/novidade|\bnovas\b|\bnovos\b|recente|acabad|lancamento|ultimas chegad/)) f.onlyNew = true;

    // intents
    f.t = t;
    f.restart = has(/recomec|reinici|do inicio|comecar de novo/);
    f.more = has(/mais opco|mostra mais|mostrar mais|outras opco|mais chuteiras|\bver mais\b|outras\b|mais modelos/);
    f.question = /\?/.test(raw) || has(/^ (o que|qual|quais|como|porque|posso|da para|serve|servem|funciona|diferenca|vale a pena)\b/);
    return f;
  }
  const isCriteria = (f) => !!(f.pos || f.style || f.where || f.size || f.line || f.edition || f.kid || f.onlyNew
    || f.brands.length || f.notBrands.length || f.notLines.length || f.terms.length || f.feats.length);

  // ------------------------------------------------ answers to questions
  const SURF_CODES = ["FG", "SG", "AG", "MG", "TF", "IC"];
  const codesIn = (t) => SURF_CODES.filter((c) => new RegExp(`\\b${c.toLowerCase()}\\b`).test(t));
  const surfCount = (c) => count((i) => i.surfaces.includes(c));
  const lineCount = (l) => count((i) => i.line === l);

  function answerSizes(f) {
    const t = f.t;
    if (f.cm) {
      const rows = ["Nike", "Adidas", "Puma", "Mizuno", "New Balance"].map((b) => { const r = euFor(b, f.cm); return r ? sizeLi(b, r) : ""; }).join("");
      bot(`Para um pé com <b>${fmtCm(f.cm)} cm</b>, o número indicado é:<ul class="msg__list">${rows}</ul><p>Se estiveres entre dois números, escolhe o maior. Mede o pé ao fim do dia, do calcanhar à ponta do dedo maior.</p>`);
      const r = euFor("Nike", f.cm);
      chips([r ? say(`Mostra chuteiras no ${Math.ceil(r.eu)}`) : null, { label: "Abrir guia de tamanhos", silent: true, cb: () => A.openSG(null) }].filter(Boolean));
      return true;
    }
    const asks = /que numero|qual numero|que tamanho|qual tamanho|equival|correspond|convert|que n\b/.test(t);
    if (!f.size || (!asks && f.brands.length < 2)) return false;
    const src = f.brands[0] || "Nike";
    const targets = f.brands.length > 1 ? f.brands.slice(1) : ["Nike", "Adidas", "Puma", "Mizuno", "New Balance"].filter((b) => b !== src);
    const cm = cmOf(src, f.size);
    if (!cm) {
      bot(`Não tenho a medida do ${f.size} na tabela da ${esc(src)}. Vê o <button type="button" class="ast-link" data-act="sizes">guia de tamanhos</button> ou diz-me quantos cm mede o teu pé.`);
      return true;
    }
    const rows = targets.map((b) => { const r = euFor(b, cm); return r ? sizeLi(b, r) : ""; }).join("");
    bot(`Na <b>${esc(src)}</b>, o ${f.size} corresponde a <b>${fmtCm(cm)} cm</b> de pé. Para a mesma medida:<ul class="msg__list">${rows}</ul><p>Os nossos tamanhos são números inteiros: se a conversão der meio número, escolhe o de cima.</p>`);
    chips([say(`Mostra chuteiras no ${f.size}`), { label: "Abrir guia de tamanhos", silent: true, cb: () => A.openSG(src) }]);
    return true;
  }

  function answerKnowledge(f) {
    const t = f.t;
    const codes = codesIn(t);
    const asking = f.question || /diferenca|o que e|o que sao|significa|explica|fala-me|fala me|conta-me|para que serve|vale a pena|qual e melhor|qual a melhor|\bvs\b|versus|comparar/.test(t);
    if (!asking) return false;

    // "can I use X on Y?"
    if (/posso|da para|serve|servem|funciona|aguenta|usar|jogar com/.test(t) && (codes.length || f.where)) {
      const c = codes[0], w = f.where;
      let a = null;
      if (c === "FG" && w === "sintetica") a = "Sim! As FG funcionam muito bem em relva sintética e são as que a maioria dos nossos clientes usa para isso. Só para pelado ou piso duro é que as TF são melhores.";
      else if (c === "FG" && w === "pelado") a = "Em pelado ou piso duro não é o ideal: os pitons FG desgastam-se e dão menos estabilidade. Aí as TF são a melhor escolha.";
      else if (c === "FG" && w === "futsal") a = "Não. Em pavilhão precisas de sola lisa: as IC (futsal).";
      else if (c === "SG" && w && w !== "molhada") a = "As SG têm pitons de alumínio: são só para relva natural macia ou molhada. Em sintético ou piso duro não se devem usar.";
      else if (c === "AG" && w === "natural") a = "Em relva natural seca até dá, mas as FG agarram melhor. As AG estão feitas para sintético de pelo comprido.";
      else if (c === "TF" && (w === "sintetica" || w === "natural")) a = "Dá, sobretudo em sintético de relva curta. Em sintético de pelo comprido ou relva natural, as FG (ou AG) agarram muito melhor.";
      else if (c === "IC" && w && w !== "futsal") a = "Não é o ideal: a sola lisa das IC é para pavilhão. Ao ar livre escorregam.";
      else if (c === "MG") a = "As MG são multi-terreno: funcionam bem tanto em relva natural como em sintético.";
      if (a) {
        bot(a);
        chips([c === "FG" && w === "sintetica" ? say("Mostra FG para sintético") : w ? say(`Mostra chuteiras para ${WHERE[w].short}`) : say(`Mostra chuteiras ${c}`),
          { label: "Que piso escolher?", silent: true, cb: () => A.openPiso() }]);
        return true;
      }
    }

    // surfaces compared / explained
    if (codes.length >= 2 || (codes.length === 1 && /o que e|o que sao|significa|explica|quer dizer/.test(t))) {
      const list = codes.map((c) => `<li><b>${c} · ${esc(surfLabel(c))}:</b> ${esc(PISO_TEXT[c] || "")} <span class="msg__muted">(${surfCount(c)} no catálogo)</span></li>`).join("");
      bot(`<ul class="msg__list">${list}</ul>${codes.includes("FG") && codes.includes("AG") ? "<p>Resumindo: se jogas em relva natural e sintético, FG. Se é só sintético de pelo comprido, AG.</p>" : ""}`);
      chips(codes.map((c) => say(`Mostra chuteiras ${c}`)));
      return true;
    }

    if (/superfly|vapor/.test(t) && /diferenca|\bvs\b|\bou\b|qual|o que/.test(t)) {
      bot("São ambas <b>Mercurial</b>, feitas para a velocidade. A diferença está no cano: a <b>Superfly</b> tem cano alto (com meia, mais ajuste ao tornozelo) e a <b>Vapor</b> tem cano baixo (mais liberdade de movimentos). É uma questão de gosto.");
      chips([say("Mostra Mercurial Superfly"), say("Mostra Mercurial Vapor")]);
      return true;
    }

    if (/elite|academy|\bclub\b|league|\bpro\b|gama/.test(t) && /diferenca|qual|o que|melhor|vale|gama/.test(t)) {
      bot("As gamas, do topo para a entrada: <b>Elite / Ultimate / +</b> é a versão dos profissionais, mais leve e com os melhores materiais. <b>Pro</b> é gama alta. <b>Academy / League</b> é gama média, resistente e mais acessível. <b>Club</b> é de entrada. No nosso catálogo, a grande maioria é Elite.");
      chips([say("Mostra as Elite")]);
      return true;
    }

    const tk = tokensOf(t);
    const lines = LINES.filter((l) => l.length > 2 && mentions(t, tk, l));
    if (lines.length >= 2) {
      const list = lines.slice(0, 3).map((l) => `<li><b>${esc(l)}</b> (${esc(A.LINE_BRAND.get(l) || "")}): pensada para ${esc(LINE_SHORT[l])} <span class="msg__muted">(${lineCount(l)} no catálogo)</span></li>`).join("");
      bot(`<ul class="msg__list">${list}</ul><p>A melhor depende do teu jogo: diz-me a tua posição e eu escolho por ti.</p>`);
      chips(lines.slice(0, 3).map((l) => say(`Mostra ${l}`)));
      return true;
    }
    if (lines.length === 1 && /o que e|fala|conta|como e|como sao|para que|serve|vale a pena|e boa|sao boas/.test(t)) {
      const l = lines[0];
      const surf = SURF_CODES.filter((c) => count((i) => i.line === l && i.surfaces.includes(c)));
      bot(`A <b>${esc(l)}</b> é uma linha da ${esc(A.LINE_BRAND.get(l) || "")} pensada para ${esc(LINE_SHORT[l])}. Temos ${lineCount(l)} modelos, nos pisos ${surf.join(", ")}.`);
      chips([say(`Mostra ${l}`), say(`${l} para sintético`)]);
      return true;
    }

    if (/que piso|qual piso|que sola|qual sola|pitons/.test(t)) {
      bot(`FG = relva natural e sintética · SG = relva molhada · AG/MG = sintético · TF = pelado e piso duro · IC = futsal. Vê o <button type="button" class="ast-link" data-act="piso">guia dos pisos</button>.`);
      chips(Object.entries(WHERE).map(([k, v]) => ({ label: v.label, cb: () => { p.where = k; showResults(); } })));
      return true;
    }
    return false;
  }

  // service questions (delivery time, price, exchanges, how to order) are answered before any search
  function answerService(f) {
    const t = f.t;
    const ig = `<a href="${IG_DM}" target="_blank" rel="noopener">Instagram</a>`;
    if (/envio|enviam|portes|entrega|receb|chega|prazo|demor|tempo de espera|quanto tempo|quando (e que )?(chega|recebo|vem)|\bdias\b|correio|morada|\bctt\b|transportadora/.test(t)) {
      bot(`O tempo de espera depende do modelo e do stock de cada momento, por isso só em contacto connosco pela página do ${ig} te conseguimos dizer o prazo certo. Envia-nos mensagem com a chuteira e o número que queres e respondemos com a data.`);
      return true;
    }
    if (/preco|custa|quanto e\b|quanto fica|quanto sao|valor|barat|\bcaro|desconto|promoc|euros|€/.test(t)) {
      bot(`Os preços e a disponibilidade são confirmados por mensagem no ${ig}. Abre a chuteira que gostares, escolhe o tamanho e carrega em “Pedir tamanho”: a mensagem fica pronta, é só enviar.`);
      return true;
    }
    if (/troca|devolu|nao serve|ficar pequen|ficar grand|ficou pequen|ficou grand/.test(t)) {
      bot(`Para trocas de tamanho, fala connosco no ${ig}. Para evitar trocas, confirma o número no <button type="button" class="ast-link" data-act="sizes">guia de tamanhos</button>.`);
      return true;
    }
    if (/encomend|comprar|compro|como faco|como funciona|como peco|pagamento|pagar|mbway|multibanco/.test(t)) {
      bot(`É simples: 1) escolhe a chuteira, 2) escolhe o tamanho, 3) carrega em “Pedir tamanho”. A mensagem fica copiada e abre o ${ig}, é só colar e enviar. Pagamento e envio são combinados por mensagem.`);
      return true;
    }
    if (/originai|original|autentic|contrafe|replica/.test(t)) {
      bot(`Para qualquer dúvida sobre os modelos, fala connosco no ${ig}: respondemos a tudo.`);
      return true;
    }
    return false;
  }

  function answerSmallTalk(f) {
    const t = f.t;
    if (/que marcas|quais marcas|marcas tens|marcas tem|marcas ha/.test(t)) {
      bot(`Temos: ${BRANDS.map((b) => `<b>${esc(b)}</b> (${count((i) => brandKey(i) === b)})`).join(", ")}.`);
      chips(BRANDS.slice(0, 4).map((b) => say(`Mostra ${b}`)));
      return true;
    }
    if (/(tamanho|numero|medida|calco|calcar)/.test(t) && !f.size && !f.cm) {
      bot(`Diz-me quantos cm mede o teu pé (do calcanhar à ponta do dedo maior) e eu digo-te o número em cada marca. Também podes ver o <button type="button" class="ast-link" data-act="sizes">guia de tamanhos</button>.`);
      return true;
    }
    if (/obrigad|valeu|thanks|perfeito|fixe/.test(t)) { bot("De nada! Se precisares de mais alguma coisa, estou aqui."); return true; }
    if (/^ (ola|oi|bom dia|boa tarde|boa noite|hey|hello|boas)\b/.test(t)) { bot("Olá! Como posso ajudar? Podes dizer-me a tua posição, onde jogas e o teu número."); return true; }
    return false;
  }

  // ------------------------------------------------ recommendation
  const linesWanted = () => (p.line ? null : p.pos ? POSITIONS[p.pos].lines : p.style ? STYLES[p.style].lines : null);
  function hardOk(i, { size = true } = {}) {
    const surf = p.where ? WHERE[p.where].surfaces : null;
    if (surf && !i.surfaces.some((s) => surf.includes(s))) return false;
    if (size && p.size && !i.sizes.includes(p.size)) return false;
    if (p.notBrands.has(brandKey(i)) || p.notLines.has(i.line)) return false;
    if (p.line && i.line !== p.line) return false;
    const name = norm(i.model);
    for (const w of p.terms) if (!name.includes(w)) return false;
    for (const k of p.feats) if (!FEATS[k].test(i)) return false;
    if (p.edition && !i.features.includes(EDITIONS[p.edition]) && !(p.edition === "retro" && i.features.includes("Retro"))) return false;
    if (p.kid && !i.features.includes("Criança")) return false;
    // kids' boots only when asked for (or for small sizes), and never boots without a known surface
    if (!p.kid && i.features.includes("Criança") && !(p.size && p.size <= 35)) return false;
    if (!i.surfaces.length && !(p.kid && !p.where)) return false;
    return true;
  }
  // relaxing order: the brand the customer asked for is the last thing we give up;
  // "novidades" is a strong preference (tried first) but never blocks a result
  function search() {
    const lines = linesWanted();
    const brandOk = (i) => !p.brands.size || p.brands.has(brandKey(i));
    const lineOk = (i) => !lines || lines.includes(i.line);
    const tries = [
      [(i) => hardOk(i) && brandOk(i) && lineOk(i), []],
      [(i) => hardOk(i) && brandOk(i), lines ? ["modelo"] : []],
      [(i) => hardOk(i) && lineOk(i), p.brands.size ? ["marca"] : []],
      [(i) => hardOk(i), ["marca", "modelo"]],
      [(i) => hardOk(i, { size: false }) && brandOk(i), ["tamanho"]],
      [(i) => hardOk(i, { size: false }), ["tamanho", "marca"]],
    ];
    const run = (extra) => {
      for (const [fn, relaxed] of tries) {
        const list = ITEMS.filter((i) => extra(i) && fn(i));
        if (list.length) return { list: rank(list, relaxed.includes("modelo") ? null : lines), relaxed, lines: relaxed.includes("modelo") ? null : lines };
      }
      return null;
    };
    if (p.onlyNew) {
      const res = run((i) => i.new);
      if (res) return res;
      const any = run(() => true);
      if (any) { any.relaxed = ["novidades", ...any.relaxed]; return any; }
    }
    return run(() => true) || { list: [], relaxed: [], lines };
  }
  // new arrivals first, then the best fit for the position/style, then boots with video
  function rank(list, lines) {
    const li = (i) => (lines ? Math.max(0, lines.indexOf(i.line)) : 0);
    const sorted = [...list].sort((a, b) => (b.new - a.new) || (li(a) - li(b)) || (!!b.video - !!a.video) || a.order - b.order);
    const seen = new Set(), first = [], rest = []; // one of each model first, then the rest
    sorted.forEach((i) => (seen.has(i.model) ? rest : (seen.add(i.model), first)).push(i));
    return [...first, ...rest];
  }
  const codes = (i) => (i.surfaces.length ? ` ${i.surfaces.join("/")}` : "");
  const surfWhere = (i) => i.surfaces.map((c) => SURF_WHERE[c] || surfLabel(c).toLowerCase()).join(" ou ");
  function why(i) {
    const bits = i.surfaces.length ? [`ideal para ${surfWhere(i)}`] : [];
    if (LINE_SHORT[i.line]) bits.push(`pensada para ${LINE_SHORT[i.line]}`);
    const extra = [i.new && "novidade", i.features.includes("Sem atacadores") && "sem atacadores", i.features.includes("Cano alto") && "cano alto"].filter(Boolean);
    return bits.join("; ") + (extra.length ? ` (${extra.join(", ")})` : "");
  }
  function summary() {
    return [
      p.pos && POSITIONS[p.pos].label, p.style && STYLES[p.style].label, p.where && WHERE[p.where].short,
      p.size && `tamanho ${p.size}`, ...[...p.brands], ...[...p.notBrands].map((b) => `sem ${b}`),
      p.line, ...[...p.notLines].map((l) => `sem ${l}`), ...[...p.terms].map((w) => w.charAt(0).toUpperCase() + w.slice(1)),
      ...[...p.feats].map((k) => FEATS[k].label), p.edition && EDITIONS[p.edition], p.kid && "criança", p.onlyNew && "novidades",
    ].filter(Boolean).join(" · ");
  }
  // explain honestly what had to change to find something
  function relaxNote(relaxed) {
    const brand = [...p.brands].join(" / ");
    const who = p.pos ? `para ${POSITIONS[p.pos].name}` : p.style ? `para ${STYLES[p.style].label.toLowerCase()}` : "";
    const notes = [];
    if (relaxed.includes("novidades")) notes.push("Não há novidades disso neste momento, por isso mostro-te as mais recentes.");
    const rest = relaxNoteMain(relaxed, brand, who);
    if (rest) notes.push(rest);
    return notes.join(" ");
  }
  function relaxNoteMain(relaxed, brand, who) {
    if (relaxed.includes("tamanho")) return `Não há nada disso no tamanho ${p.size} neste momento, mas estas existem noutros números (pergunta-nos pelo teu no Instagram).`;
    if (relaxed.includes("marca") && brand) return `Não encontrei ${brand}${p.where ? ` para ${WHERE[p.where].short}` : ""}${p.size ? ` no ${p.size}` : ""}, por isso mostro-te as melhores de outras marcas.`;
    if (relaxed.includes("modelo") && brand) return `A ${brand} não tem os modelos mais típicos ${who}, mas estas são as melhores opções da marca para ti:`;
    if (relaxed.includes("modelo")) return `Não encontrei os modelos mais típicos ${who}${p.where ? ` em ${WHERE[p.where].short}` : ""}, mas estas também servem:`;
    return "";
  }
  function catalogFilters(relaxed, lines) {
    const f = {
      surfaces: p.where ? WHERE[p.where].surfaces : [],
      sizes: p.size && !relaxed.includes("tamanho") ? [p.size] : [],
      brands: relaxed.includes("marca") ? [] : p.brands.size ? [...p.brands] : p.notBrands.size ? BRANDS.filter((b) => !p.notBrands.has(b)) : [],
      lines: p.line ? [p.line] : lines || [],
      laces: p.feats.has("sem") ? ["sem"] : p.feats.has("com") ? ["com"] : [],
      height: p.feats.has("alto") ? ["alto"] : p.feats.has("baixo") ? ["baixo"] : [],
      material: p.feats.has("knit") ? ["Malha integral (knit)", "Malha (knit)"] : [],
      tech: [p.feats.has("agua") && "Impermeável", p.feats.has("japan") && "Made in Japan"].filter(Boolean),
      edition: p.edition ? [EDITIONS[p.edition]] : [],
      age: p.kid ? ["Criança"] : [],
      q: [...p.terms].join(" "),
    };
    if (f.brands.includes("Nike")) f.brands.push("Supreme x Nike");
    return f;
  }

  function showResults(opts = {}) {
    const { list, relaxed, lines } = search();
    p.page = 0;
    p.last = { list, relaxed, lines };
    if (!list.length) {
      bot(`Não encontrei chuteiras com ${esc(summary()) || "esses critérios"}. Experimenta outro piso ou outra marca, ou fala connosco: às vezes há stock que ainda não está no site.`);
      chips([{ label: "Recomeçar", cb: restart }, igChip]);
      return;
    }
    const n = list.length;
    const tip = p.pos ? POSITIONS[p.pos].tip : p.style ? STYLES[p.style].tip : "";
    const unique = [];
    list.forEach((i) => { if (unique.length < 3 && !unique.some((u) => u.model === i.model)) unique.push(i); });
    const best = unique[0];
    // an alternative that is meaningfully different (other surface first, then other line)
    const alt = list.find((i) => i.model !== best.model && i.surfaces.length && best.surfaces.length && i.surfaces.join() !== best.surfaces.join())
      || list.find((i) => i.line && i.line !== best.line);

    // always start by answering, then advise
    const sum = summary();
    let html = `<p>${sum ? `Para ${esc(sum)} tenho <b>${n}</b> ${n === 1 ? "chuteira" : "chuteiras"}.` : `Tenho <b>${n}</b> chuteiras para ti.`} ${n > 1 ? "Estas são as que eu escolhia:" : ""}</p>`;
    if (tip) html += `<p>${tip}</p>`;
    if (opts.fresh) html += `<p class="msg__note">Para esta pesquisa comecei de novo, sem os filtros anteriores.</p>`;
    const note = relaxNote(relaxed);
    if (note) html += `<p class="msg__note">${esc(note)}</p>`;
    html += `<ul class="msg__list">${unique.map((i) => `<li><b>${esc(shortName(i))}</b>${codes(i)} — ${esc(why(i))}. <button type="button" class="ast-link" data-open="${i.id}">Ver produto</button></li>`).join("")}</ul>`;
    let pick = `<b>A minha escolha:</b> ${esc(shortName(best))}${codes(best)}${LINE_SHORT[best.line] ? `, para ${esc(LINE_SHORT[best.line])}` : ""}${best.new ? " (acabada de chegar)" : ""}`;
    if (alt) {
      const altWhy = alt.surfaces.join() !== best.surfaces.join()
        ? `se jogas sobretudo em ${surfWhere(alt)}, escolhe a ${shortName(alt)}${codes(alt)}`
        : `se preferires ${LINE_SHORT[alt.line] || "outra opção"}, vai pela ${shortName(alt)}`;
      pick += `; ${esc(altWhy)}`;
    }
    html += `<p>${pick}.</p>`;
    if (summary()) html += `<p class="msg__note">A procurar: ${esc(summary())} · ${n} ${n === 1 ? "resultado" : "resultados"}</p>`;
    bot(html, 900);
    cards(list.slice(0, 10));

    // refinement chips: ask for what is still missing, then useful shortcuts
    const ch = [];
    if (!p.where) Object.entries(WHERE).slice(0, 4).forEach(([k, v]) => ch.push({ label: v.label, cb: () => { p.where = k; showResults(); } }));
    else if (!p.size) ch.push({ label: "Dizer o meu número", cb: askSizeQuick });
    if (n > 10) ch.push({ label: "Mais opções", cb: showMore });
    ch.push({ label: `Ver as ${n} no catálogo`, cb: () => toCatalog(relaxed, lines) });
    ch.push({ label: "Recomeçar", cb: restart });
    chips(ch);
  }
  function cards(items) {
    queue(() => {
      const el = document.createElement("div");
      el.className = "ast-cards";
      el.innerHTML = items.map((i) => `
        <button type="button" class="ast-card" data-open="${i.id}">
          <span class="ast-card__img"><img src="${img(i, "t")}" alt="" loading="lazy">${i.new ? '<span class="ast-card__new">Novo</span>' : ""}</span>
          <span class="ast-card__t">${esc(shortName(i))}</span>
          <span class="ast-card__s">${[brandKey(i), i.surfaces.join(" / "), sizeRange(i)].filter(Boolean).map(esc).join(" · ")}</span>
          <span class="ast-card__go">Ver o produto</span>
        </button>`).join("");
      log.appendChild(el); scrollDown();
    });
  }
  function showMore() {
    if (!p.last) return showResults();
    p.page++;
    const from = p.page * 10, items = p.last.list.slice(from, from + 10);
    if (!items.length) {
      bot("Já te mostrei todas as opções para esta pesquisa. Queres afinar? Diz-me outro piso, marca ou número.");
      chips([{ label: "Recomeçar", cb: restart }, igChip]);
      return;
    }
    bot(`Mais ${items.length} opções:`, 400);
    cards(items);
    const ch = [];
    if (p.last.list.length > from + 10) ch.push({ label: "Mais opções", cb: showMore });
    ch.push({ label: `Ver as ${p.last.list.length} no catálogo`, cb: () => toCatalog(p.last.relaxed, p.last.lines) });
    chips(ch);
  }
  function toCatalog(relaxed, lines) {
    A.applyFilters(catalogFilters(relaxed, lines));
    bot("Pronto, filtrei o catálogo para ti. Quando gostares de uma, escolhe o tamanho e carrega em “Pedir tamanho”.");
    if (window.innerWidth < 640) setTimeout(() => open(false), 900);
  }
  function askSizeQuick() {
    bot("Qual é o teu número (EU)?");
    chips([...SIZES.map((z) => ({ label: String(z), cb: () => { p.size = z; showResults(); } })),
      { label: "Não sei o meu número", cb: () => bot("Diz-me quantos cm mede o teu pé e eu digo-te o número em cada marca.") }]);
  }

  // ------------------------------------------------ guided mode ("Ajuda-me passo a passo")
  function next() {
    if (!p.pos && !p.style && !p.line && !p.skip.has("pos")) return askPos();
    if (!p.where && !p.skip.has("where")) return askWhere();
    if (!p.size && !p.skip.has("size")) return askSize();
    if (!p.brands.size && !p.line && !p.skip.has("brand")) return askBrand();
    return showResults();
  }
  function askPos() {
    bot("Em que posição jogas?");
    chips([
      ...Object.entries(POSITIONS).map(([k, v]) => ({ label: v.label, cb: () => { p.pos = k; next(); } })),
      { label: "Prefiro escolher pelo estilo", cb: askStyle },
      { label: "Tanto faz", cb: () => { p.skip.add("pos"); next(); } },
    ]);
  }
  function askStyle() {
    bot("Qual é o teu estilo de jogo?");
    chips([
      ...Object.entries(STYLES).map(([k, v]) => ({ label: v.label, cb: () => { p.style = k; next(); } })),
      { label: "Tanto faz", cb: () => { p.skip.add("pos"); next(); } },
    ]);
  }
  function askWhere() {
    bot("Onde costumas jogar?");
    chips([
      ...Object.entries(WHERE).map(([k, v]) => ({ label: v.label, cb: () => {
        p.where = k;
        if (k === "sintetica") bot("Boa escolha. Para sintético servem as FG (as mais procuradas), as AG e as MG.");
        next();
      } })),
      { label: "Não sei", cb: () => { p.where = "natural"; bot("Sem problema. A sola FG é a mais versátil: dá para relva natural e sintética. Vou mostrar-te as FG."); next(); } },
    ]);
  }
  function askSize() {
    bot("Qual é o teu número (EU)?");
    chips([
      ...SIZES.map((z) => ({ label: String(z), cb: () => { p.size = z; next(); } })),
      { label: "Não sei o meu número", cb: () => {
        p.skip.add("size");
        bot(`Diz-me depois quantos cm mede o teu pé e eu digo-te o número certo, ou vê o <button type="button" class="ast-link" data-act="sizes">guia de tamanhos</button>. Por agora mostro-te todos os tamanhos.`);
        next();
      } },
    ]);
  }
  function askBrand() {
    bot("Tens alguma marca preferida?");
    chips([
      ...BRANDS.map((b) => ({ label: b, cb: () => { p.brands = new Set([b]); next(); } })),
      { label: "Tanto faz", cb: () => { p.skip.add("brand"); next(); } },
    ]);
  }

  // ------------------------------------------------ main entry for typed messages
  function onText(raw) {
    const text = raw.trim();
    if (!text) return;
    clearChips();
    addMsg("user", esc(text));
    const f = parse(text);

    if (f.restart && !isCriteria(f)) return restart();
    if (f.more && p.last && !isCriteria(f)) return showMore();
    if (answerService(f)) {
      chips([{ label: "Perguntar no Instagram", silent: true, cb: igChip.cb }, { label: "Ajuda-me a escolher", cb: next }]);
      return;
    }
    if (answerSizes(f)) return;
    if (answerKnowledge(f)) return;

    if (/outra marca|outras marcas/.test(f.t) && p.last && p.last.list[0]) {
      p.notBrands.add(brandKey(p.last.list[0])); p.brands.clear();
      if (!isCriteria(f)) return showResults();
    }
    // a concrete model ("tens a F50 Elite no 43?"), or "tens Nike no 47?": answer that first
    const availQ = /\btens\b|\btem\b|\bha\b|existe|disponiv|stock|\bainda\b|arranja|consegue/.test(f.t);
    if (!f.pos && !f.style && ((f.line || f.terms.length) || (availQ && (f.brands.length || f.size || f.edition)))) {
      return answerAvailability(f);
    }
    if (isCriteria(f)) {
      const before = JSON.stringify(snapshot());
      merge(f);
      if (f.pos) bot(`Boa, ${POSITIONS[f.pos].name}!`, 350);
      const countFirst = /quant|\btem\b|\btens\b|\bha\b|existe|disponiv|stock/.test(f.t);
      // a new request that clashes with the old context (e.g. "Mercurial Superfly" after "F50 para pelado"):
      // start a fresh search with only what was just said (keeping the size), and say so
      if (!search().list.length && before !== JSON.stringify(snapshot({ empty: true }))) {
        const size = f.size || p.size;
        reset();
        merge(f);
        if (!p.size && size) p.size = size;
        return showResults({ countFirst, fresh: true });
      }
      return showResults({ countFirst });
    }
    if (answerSmallTalk(f)) {
      chips([{ label: "Ajuda-me a escolher", cb: next }, igChip]);
      return;
    }
    if (/ajuda|escolher|recomend|aconselh|sugest|qual compro|qual devo|melhor chuteira|que chuteira/.test(f.t)) return next();
    bot("Não percebi bem. Podes dizer-me, por exemplo: <i>“sou extremo e jogo em sintético, calço 42”</i>, <i>“Predator sem atacadores”</i> ou <i>“que número na Adidas se calço 42 na Nike?”</i>.");
    chips([{ label: "Ajuda-me passo a passo", cb: next }, igChip]);
  }

  // ------------------------------------------------ direct availability answers ("tens a F50 Elite no 43?")
  const capW = (w) => (w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1));
  function sizesText(sizes) {
    const s = [...new Set(sizes)].sort((a, b) => a - b);
    const parts = [];
    for (let k = 0; k < s.length; k++) {
      let j = k;
      while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
      parts.push(j > k + 1 ? `${s[k]}–${s[j]}` : j === k + 1 ? `${s[k]}, ${s[j]}` : `${s[k]}`);
      k = j;
    }
    return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}` : parts[0] || "";
  }
  function answerAvailability(f) {
    // only what this message asks for (an earlier "extremo" must not change the answer); keep the size if not repeated
    const prevSize = p.size;
    reset();
    merge(f);
    if (!p.size && prevSize) p.size = prevSize;
    const brandOk = (i) => !p.brands.size || p.brands.has(brandKey(i));
    const name = [!p.line && p.brands.size ? [...p.brands].join(" / ") : "", p.line || "", ...[...p.terms].map(capW), p.edition ? EDITIONS[p.edition] : ""]
      .filter(Boolean).join(" ") || summary();
    const anySize = rank(ITEMS.filter((i) => hardOk(i, { size: false }) && brandOk(i)), null);
    const exact = p.size ? anySize.filter((i) => i.sizes.includes(p.size)) : anySize;
    const surfs = (list) => SURF_CODES.filter((c) => list.some((i) => i.surfaces.includes(c))).join(", ");
    const vers = (n) => `${n} ${n === 1 ? "versão" : "versões"}`;
    // similar boots in the same size: same line first, then same brand, then same purpose
    const ids = new Set(anySize.map((i) => i.id));
    const sizeOk = (i) => !p.size || i.sizes.includes(p.size);
    const base = (i) => !ids.has(i.id) && i.surfaces.length && !i.features.includes("Criança") && sizeOk(i) && !p.notBrands.has(brandKey(i));
    const lineStyle = p.line && LINE_SHORT[p.line];
    const similar = rank(ITEMS.filter((i) => base(i) && (
      (p.line && i.line === p.line) || (!p.line && p.brands.size && p.brands.has(brandKey(i))) || (lineStyle && LINE_SHORT[i.line] === lineStyle)
    )), null);
    p.last = { list: exact.length ? exact : similar.length ? similar : anySize, relaxed: [], lines: null };
    p.page = 0;

    if (!anySize.length) {
      bot(`Neste momento não temos <b>${esc(name)}</b> no catálogo.${similar.length ? " Mas tenho estas parecidas:" : ""}`);
      if (similar.length) cards(similar.slice(0, 10));
      chips([igChip, { label: "Recomeçar", cb: restart }]);
      return;
    }
    if (p.size && !exact.length) {
      const avail = anySize.flatMap((i) => i.sizes);
      bot(`Neste momento não temos a <b>${esc(name)}</b> no <b>${p.size}</b>. Existe nos tamanhos ${sizesText(avail)}. Fala connosco no Instagram: às vezes conseguimos arranjar o teu número.`);
      if (similar.length) {
        bot(`No ${p.size}, estas são as mais parecidas:`, 400);
        cards(similar.slice(0, 10));
      }
      chips([
        { label: `Ver a ${name} noutros tamanhos`, cb: () => { bot(`A ${esc(name)} noutros tamanhos:`, 300); cards(anySize.slice(0, 10)); } },
        igChip,
      ]);
      return;
    }
    if (p.size) bot(`Sim! Temos a <b>${esc(name)}</b> no <b>${p.size}</b>, em ${vers(exact.length)} (${surfs(exact)}).`);
    else bot(`Temos a <b>${esc(name)}</b> em ${vers(exact.length)} (${surfs(exact)}), nos tamanhos ${sizesText(exact.flatMap((i) => i.sizes))}.`);
    cards(exact.slice(0, 10));
    if (similar.length) {
      bot(`Se quiseres comparar, também tenho estas parecidas${p.size ? ` no ${p.size}` : ""}:`, 450);
      cards(similar.slice(0, 6));
    }
    const ch = [];
    if (!p.size) ch.push({ label: "Dizer o meu número", cb: askSizeQuick });
    if (exact.length > 10) ch.push({ label: "Mais opções", cb: showMore });
    ch.push({ label: `Ver as ${exact.length} no catálogo`, cb: () => toCatalog([], null) });
    ch.push(igChip);
    chips(ch);
  }

  // current search as plain data (to detect whether there was an earlier context)
  function snapshot({ empty = false } = {}) {
    if (empty) return { pos: null, style: null, where: null, size: null, line: null, edition: null, kid: false, onlyNew: false, brands: [], notBrands: [], notLines: [], terms: [], feats: [] };
    return { pos: p.pos, style: p.style, where: p.where, size: p.size, line: p.line, edition: p.edition, kid: p.kid, onlyNew: p.onlyNew,
      brands: [...p.brands], notBrands: [...p.notBrands], notLines: [...p.notLines], terms: [...p.terms], feats: [...p.feats] };
  }
  // follow-ups keep the context ("e em 44?", "só Nike", "sem atacadores")
  function merge(f) {
    if (f.pos) { p.pos = f.pos; p.style = null; }
    if (f.style && !f.pos) p.style = f.style;
    if (f.where) p.where = f.where;
    if (f.size) p.size = f.size;
    if (f.brands.length) { p.brands = new Set(f.brands); f.brands.forEach((b) => p.notBrands.delete(b)); }
    f.notBrands.forEach((b) => { p.notBrands.add(b); p.brands.delete(b); });
    f.notLines.forEach((l) => { p.notLines.add(l); if (p.line === l) p.line = null; });
    if (f.line) {
      // a new model: forget the model words of the previous one ("Superfly" etc.)
      if (f.line !== p.line && !f.terms.length) p.terms.clear();
      p.line = f.line; p.notLines.delete(f.line);
      if (f.brands.length === 0) p.brands.clear();
    }
    if (f.terms.length) p.terms = new Set(f.terms);
    f.feats.forEach((k) => {
      const opposite = { sem: "com", com: "sem", alto: "baixo", baixo: "alto" }[k];
      if (opposite) p.feats.delete(opposite);
      p.feats.add(k);
    });
    if (f.edition) p.edition = f.edition;
    if (f.kid) p.kid = true;
    if (f.onlyNew) p.onlyNew = true;
  }

  // ------------------------------------------------ actions inside messages
  log.addEventListener("click", (e) => {
    const o = e.target.closest("[data-open]");
    if (o) { A.openProduct(o.dataset.open, p.size); return; }
    const a = e.target.closest("[data-act]");
    if (a && a.dataset.act === "sizes") A.openSG([...p.brands][0] || null);
    if (a && a.dataset.act === "piso") A.openPiso();
  });
  $("#astForm").addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; onText(v); });

  // ------------------------------------------------ open / close / restart
  let started = false;
  function open(on) {
    panel.classList.toggle("open", on);
    panel.setAttribute("aria-hidden", String(!on));
    fab.classList.toggle("open", on);
    fab.setAttribute("aria-expanded", String(on));
    fab.setAttribute("aria-label", on ? "Fechar assistente virtual" : "Abrir assistente virtual");
    document.body.classList.toggle("ast-open", on);
    $("#astTeaser").hidden = true;
    if (on && !started) { started = true; greet(); }
    if (on && window.innerWidth >= 640) setTimeout(() => input.focus({ preventScroll: true }), 250);
  }
  function greet() {
    bot("Olá! Sou o assistente d'<b>As Tuas Chuteiras</b>. Como posso ajudar?", 400);
    bot("Podes escrever à vontade (a tua posição, onde jogas, o teu número, a marca que preferes) ou escolher uma opção:", 500);
    chips([
      say("Sou extremo, que chuteiras devo escolher?"),
      say("Jogo em sintético e calço 42"),
      say("Que número na Adidas se calço 42 na Nike?"),
      say("Qual a diferença entre FG e AG?"),
      { label: "Ajuda-me passo a passo", cb: next },
    ]);
  }
  function restart() {
    reset();
    gen++;
    busy = Promise.resolve();
    log.innerHTML = "";
    greet();
  }
  fab.addEventListener("click", () => open(!panel.classList.contains("open")));
  $("#astClose").addEventListener("click", () => open(false));
  $("#astRestart").addEventListener("click", restart);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && panel.classList.contains("open") && !document.querySelector("dialog[open]")) open(false); });

  // small invitation bubble after a few seconds (once per visit)
  let seen = false;
  try { seen = sessionStorage.getItem("atc-ast-teaser") === "1"; } catch (_) { /* no storage */ }
  if (!seen) {
    setTimeout(() => {
      if (started || panel.classList.contains("open")) return;
      $("#astTeaser").hidden = false;
      try { sessionStorage.setItem("atc-ast-teaser", "1"); } catch (_) { /* no storage */ }
    }, 6000);
  }
  $("#astTeaser .ast-teaser__txt").addEventListener("click", () => open(true));
  $("#astTeaser .ast-teaser__x").addEventListener("click", () => { $("#astTeaser").hidden = true; });
})();
