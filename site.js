// Boston grocery prices site.
// Teammates edit content/*.md and data/prices.csv. This file turns them into the page.

(function () {
  const DATA_URL = "data/prices.csv";
  // One row per store with its common-basket total. Feeds the neighborhood receipt by the headline.
  const STORES_URL = "data/stores.csv";
  const SOURCE_LINE = "Source: in-person price checks at Boston-area supermarkets";

  // ---------- helpers ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + Number(n).toFixed(2);
  const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

  // ---------- CSV ----------
  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') inQuotes = false;
        else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.some((f) => f.trim() !== "")) rows.push(row);
        row = [];
      } else field += c;
    }
    row.push(field);
    if (row.some((f) => f.trim() !== "")) rows.push(row);
    const header = rows.shift().map((h) => h.trim().toLowerCase());
    return rows.map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? "").trim()])));
  }

  // Average price per item and store (handles repeat visits).
  function summarize(rows) {
    const byItem = new Map();
    rows.forEach((r) => {
      const price = parseFloat(String(r.price).replace(/[$,]/g, ""));
      if (!r.item || !r.store || isNaN(price)) return;
      const key = r.item.toLowerCase();
      if (!byItem.has(key)) byItem.set(key, { item: r.item, unit: r.unit, stores: new Map() });
      const it = byItem.get(key);
      if (!it.stores.has(r.store)) it.stores.set(r.store, { store: r.store, neighborhood: r.neighborhood, prices: [] });
      it.stores.get(r.store).prices.push(price);
    });
    byItem.forEach((it) => it.stores.forEach((s) => (s.price = mean(s.prices))));
    return byItem;
  }

  // ---------- Markdown (small, on purpose) ----------
  function inline(text) {
    let s = esc(text);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
      const safe = /^(https?:|mailto:|[./#a-z0-9])/i.test(url) && !/^javascript:/i.test(url) ? url : "#";
      const ext = /^https?:/i.test(safe) ? ' target="_blank" rel="noopener"' : "";
      return `<a href="${safe}"${ext}>${label}</a>`;
    });
    return s;
  }

  // Lines above --- are settings (title: …). A {{block}} up there is shown before the headline.
  function splitFrontMatter(md) {
    const meta = {}, lead = [];
    const parts = md.split(/^---\s*$/m);
    if (parts.length > 1) {
      parts[0].split("\n").forEach((line) => {
        if (/^\s*\{\{.*\}\}\s*$/.test(line)) { lead.push(line.trim()); return; }
        const m = line.match(/^\s*([a-z]+)\s*:\s*(.*)$/i);
        if (m) meta[m[1].toLowerCase()] = m[2].trim();
      });
      return { meta, lead, body: parts.slice(1).join("---") };
    }
    return { meta, lead, body: md };
  }

  function parseAttrs(str) {
    const attrs = {};
    str.replace(/([a-z]+)\s*=\s*"([^"]*)"/gi, (m, k, v) => (attrs[k.toLowerCase()] = v));
    return attrs;
  }

  function renderBlocks(body, data) {
    const blocks = body.replace(/\r/g, "").split(/\n\s*\n/);
    return blocks.map((block) => {
      const b = block.trim();
      if (!b) return "";
      const sc = b.match(/^\{\{\s*([a-z]+)(.*?)\}\}$/is);
      if (sc) return shortcode(sc[1].toLowerCase(), parseAttrs(sc[2]), data);
      if (/^#{2,3}\s/.test(b)) {
        const level = b.startsWith("###") ? 3 : 2;
        return `<h${level}>${inline(b.replace(/^#+\s*/, ""))}</h${level}>`;
      }
      if (/^#\s/.test(b)) return `<h2>${inline(b.replace(/^#\s*/, ""))}</h2>`;
      if (/^(-{3,}|\*{3,})$/.test(b)) return "<hr>";
      if (/^>/.test(b)) return `<blockquote><p>${inline(b.replace(/^>\s?/gm, "").replace(/\n/g, " "))}</p></blockquote>`;
      const img = b.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
      if (img) {
        const cap = img[3] ? `<figcaption>${inline(img[3])}</figcaption>` : "";
        return `<figure><img src="${esc(img[2])}" alt="${esc(img[1])}" loading="lazy">${cap}</figure>`;
      }
      if (/^[-*]\s/.test(b)) return `<ul>${b.split(/\n(?=[-*]\s)/).map((li) => `<li>${inline(li.replace(/^[-*]\s+/, ""))}</li>`).join("")}</ul>`;
      if (/^\d+\.\s/.test(b)) return `<ol>${b.split(/\n(?=\d+\.\s)/).map((li) => `<li>${inline(li.replace(/^\d+\.\s+/, ""))}</li>`).join("")}</ol>`;
      return `<p>${inline(b.replace(/\n/g, " "))}</p>`;
    }).join("\n");
  }

  // ---------- components ----------
  function missing(msg) { return `<p class="missing">${esc(msg)}</p>`; }

  function findItem(data, name) {
    return name ? data.items.get(name.trim().toLowerCase()) : null;
  }

  function barChart({ title, note, rows }) {
    const max = Math.max(...rows.map((r) => r.value));
    const hi = rows.reduce((a, b) => (b.value > a.value ? b : a));
    const list = rows.map((r) => `
      <li class="${r === hi ? "high" : ""}">
        <span class="label">${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</span>
        <span class="track" aria-hidden="true"><span class="bar" style="display:block;width:${(r.value / max) * 100}%"></span></span>
        <span class="value">${money(r.value)}</span>
      </li>`).join("");
    return `<figure class="chart">
      ${title ? `<h3>${esc(title)}</h3>` : ""}
      ${note ? `<p class="note">${esc(note)}</p>` : ""}
      <ol class="bars">${list}</ol>
      <p class="source">${esc(SOURCE_LINE)}</p>
    </figure>`;
  }

  function itemRows(it) {
    return [...it.stores.values()]
      .map((s) => ({ label: s.store, sub: s.neighborhood, value: s.price }))
      .sort((a, b) => a.value - b.value);
  }

  // Items priced at every store, so totals compare like with like.
  function basketTotals(data) {
    const allStores = new Set();
    data.items.forEach((it) => it.stores.forEach((s, name) => allStores.add(name)));
    const shared = [...data.items.values()].filter((it) => [...allStores].every((st) => it.stores.has(st)));
    const totals = [...allStores].map((st) => {
      const any = shared[0] && shared[0].stores.get(st);
      return {
        label: st,
        sub: any ? any.neighborhood : "",
        value: shared.reduce((sum, it) => sum + it.stores.get(st).price, 0),
      };
    }).sort((a, b) => a.value - b.value);
    return { totals, count: shared.length };
  }

  function receipt({ heading, sub, lines, totalLabel, total, foot }) {
    const lo = Math.min(...lines.map((l) => l.value));
    const hi = Math.max(...lines.map((l) => l.value));
    const items = lines.map((l) => `
      <li class="${l.value === hi && hi !== lo ? "high" : l.value === lo && hi !== lo ? "low" : ""}">
        <span>${esc(l.label)}</span><span class="dots" aria-hidden="true"></span><span>${money(l.value)}</span>
      </li>`).join("");
    return `<div class="receipt">
      <p class="receipt-head"><strong>${esc(heading)}</strong>${sub ? `<span>${esc(sub)}</span>` : ""}</p>
      <ol>${items}</ol>
      <p class="receipt-total"><span>${esc(totalLabel)}</span><span>${money(total)}</span></p>
      ${foot ? `<p class="receipt-foot">${esc(foot)}</p>` : ""}
    </div>`;
  }

  function shortcode(name, a, data) {
    if (name === "chart") {
      const it = findItem(data, a.item);
      if (!it) return missing(`No item called "${a.item || ""}" in data/prices.csv. Check the spelling.`);
      return barChart({ title: a.title || it.item, note: a.note || (it.unit ? `Price per ${it.unit}` : ""), rows: itemRows(it) });
    }
    if (name === "receipt") {
      const it = findItem(data, a.item);
      if (!it) return missing(`No item called "${a.item || ""}" in data/prices.csv. Check the spelling.`);
      const rows = itemRows(it);
      return `<div class="figure-receipt">${receipt({
        heading: a.title || it.item,
        sub: it.unit ? `Price per ${it.unit}` : "",
        lines: rows,
        totalLabel: "Spread",
        total: rows[rows.length - 1].value - rows[0].value,
        foot: a.note || "Highest price minus lowest price",
      })}</div>`;
    }
    if (name === "basket") {
      const { totals, count } = basketTotals(data);
      if (!count) return missing("No item was priced at every store yet, so there's no basket to compare.");
      return barChart({ title: a.title || "What the same basket costs", note: a.note || `Total for ${count} items priced at every store.`, rows: totals });
    }
    // {{table source="stores"}}: each store's basket total, cheapest first (data/stores.csv).
    if (name === "table" && a.source === "stores") {
      const st = (data.stores || []).map((s) => ({ ...s, v: parseFloat(String(s.basket_corrected || "").replace(/[$,]/g, "")) }))
        .filter((s) => isFinite(s.v)).sort((x, y) => x.v - y.v);
      const head = ["Rank", "Store", "Chain", "Neighborhood", "Address", "19-item basket"];
      const body = st.map((s, i) => `<tr><td class="num">${i + 1}</td><td>${esc(s.store)}</td><td>${esc(s.chain)}</td><td>${esc(s.neighborhood)}</td><td>${esc(s.address)}</td><td class="num">${money(s.v)}</td></tr>`).join("");
      return `<div class="table-wrap"><table><thead><tr>${head.map((h, i) => `<th class="${i === 0 || i === 5 ? "num" : ""}">${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
    }
    if (name === "table") {
      const head = ["Item", "Store", "Neighborhood", "Price", "Unit", "Date"];
      const body = data.rows.map((r) => `<tr><td>${esc(r.item)}</td><td>${esc(r.store)}</td><td>${esc(r.neighborhood)}</td><td class="num">${esc(r.price ? money(parseFloat(r.price.replace(/[$,]/g, ""))) : "")}</td><td>${esc(r.unit)}</td><td>${esc(r.date_collected)}</td></tr>`).join("");
      return `<div class="table-wrap"><table><thead><tr>${head.map((h) => `<th class="${h === "Price" ? "num" : ""}">${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
    }
    // {{embed file="map.html" title="..."}} works the same way for other self-contained pages.
    if (name === "game" || name === "embed") {
      const src = a.file || "game.html";
      const title = a.title || "Boston Aisle Gauntlet, a grocery price game";
      const inline = bundled && bundled[src];
      const attr = inline ? `srcdoc="${esc(inline)}"` : `src="${esc(src)}"`;
      return `<section class="game-embed" aria-label="${esc(title)}"><iframe class="game-frame" ${attr} title="${esc(title)}" allow="geolocation" loading="eager"></iframe></section>`;
    }
    // Datawrapper chart or map: {{datawrapper id="oQCTH" title="..." height="500"}}. Shows the latest published version.
    if (name === "datawrapper") {
      const id = (a.id || "").replace(/[^A-Za-z0-9]/g, "");
      if (!id) return missing('Add the chart ID: {{datawrapper id="oQCTH"}}. It is the code in the chart\u2019s link.');
      const h = Math.max(200, parseInt(a.height, 10) || 500);
      const link = `https://datawrapper.dwcdn.net/${id}/`;
      const head = a.title ? `<h3 class="fl-title">${esc(a.title)}</h3>` : "";
      const body = bundled
        ? `<div class="fl-standin" style="min-height:${Math.min(h, 320)}px"><p>Datawrapper chart ${esc(id)}</p><p>It appears here on the live site.</p><p><a href="${link}" target="_blank" rel="noopener">Open the chart in Datawrapper</a></p></div>`
        : `<iframe class="fl-frame dw-frame" src="${link}" title="${esc(a.title || "Chart")}" style="height:${h}px" scrolling="no" loading="lazy"></iframe>`;
      return `<figure class="fl-card">${head}${body}</figure>`;
    }
    // Flourish chart: {{flourish id="12345678" title="..." note="..." source="..." height="600"}}
    // Only id is required. Title, note and source are optional and set in the site's type.
    if (name === "flourish") {
      // Several charts side by side: {{flourish ids="111, 222, 333" title="..."}}
      const many = (a.ids || "").split(/[\s,]+/).map((x) => x.replace(/\D/g, "")).filter(Boolean);
      if (many.length) {
        const hh = Math.max(200, parseInt(a.height, 10) || 520);
        const cells = many.map((id) => bundled
          ? `<div class="fl-standin" style="min-height:${Math.min(hh, 280)}px"><p>Flourish chart ${id}</p><p>Appears on the live site.</p><p><a href="https://public.flourish.studio/visualisation/${id}/" target="_blank" rel="noopener">Open in Flourish</a></p></div>`
          : `<iframe class="fl-frame" src="https://flo.uri.sh/visualisation/${id}/embed" title="Chart ${id}" style="height:${hh}px" scrolling="no" loading="lazy"></iframe>`).join("");
        const head = (a.title ? `<h3 class="fl-title">${esc(a.title)}</h3>` : "") + (a.note ? `<p class="fl-note">${esc(a.note)}</p>` : "");
        const foot = a.source ? `<p class="fl-source">Source: ${esc(a.source)}</p>` : "";
        return `<figure class="fl-card fl-group">${head}<div class="fl-row" style="--cols:${Math.min(many.length, 3)}">${cells}</div>${foot}</figure>`;
      }
      const id = (a.id || "").replace(/\D/g, "");
      if (!id) return missing('Add the chart number: {{flourish id="12345678"}}. It is the number in the chart\u2019s Flourish link.');
      const h = Math.max(200, parseInt(a.height, 10) || 600);
      const link = `https://public.flourish.studio/visualisation/${id}/`;
      const head = (a.title ? `<h3 class="fl-title">${esc(a.title)}</h3>` : "") + (a.note ? `<p class="fl-note">${esc(a.note)}</p>` : "");
      const foot = a.source ? `<p class="fl-source">Source: ${esc(a.source)}</p>` : "";
      // The chat preview can't load outside pages, so it shows a stand-in. The live site shows the chart.
      const body = bundled
        ? `<div class="fl-standin" style="min-height:${Math.min(h, 320)}px"><p>Flourish chart ${id}</p><p>It appears here on the live site.</p><p><a href="${link}" target="_blank" rel="noopener">Open the chart in Flourish</a></p></div>`
        : `<iframe class="fl-frame" src="https://flo.uri.sh/visualisation/${id}/embed" title="${esc(a.title || "Chart")}" style="height:${h}px" scrolling="no" loading="lazy"></iframe>`;
      return `<figure class="fl-card">${head}${body}${foot}</figure>`;
    }
    // {{download file="data/x.xlsx" label="..."}}: defaults to the prices CSV.
    if (name === "download") {
      return `<p><a class="download" href="${esc(a.file || DATA_URL)}" download>${esc(a.label || "Download the data (CSV)")}</a></p>`;
    }
    return missing(`Unknown block {{${name}}}.`);
  }

  // ---------- page ----------
  function hero(meta, data, isStory) {
    const byline = meta.byline || meta.date
      ? `<p class="byline">${esc(meta.byline || "")}${meta.byline && meta.date ? " " : ""}${meta.date ? `<span>${esc(meta.date)}</span>` : ""}</p>` : "";
    const text = `<div class="hero-text">
      <h1>${esc(meta.title || "")}</h1>
      ${meta.dek ? `<p class="dek">${inline(meta.dek)}</p>` : ""}
      ${byline}
    </div>`;
    if (!isStory) return `<header class="hero hero-plain">${text}</header>`;
    // Neighborhood receipt: the cheapest common basket we found in each neighborhood (data/stores.csv).
    const hoods = new Map();
    (data.stores || []).forEach((s) => {
      const v = parseFloat(String(s.basket_corrected || "").replace(/[$,]/g, ""));
      if (!s.neighborhood || !isFinite(v)) return;
      const cur = hoods.get(s.neighborhood);
      if (!cur || v < cur.value) hoods.set(s.neighborhood, { label: s.neighborhood, value: v, short: Number(s.items_in_basket) < 19 });
    });
    if (hoods.size > 1) {
      const lines = [...hoods.values()].sort((a, b) => a.value - b.value);
      const shortOnes = lines.filter((l) => l.short).map((l) => l.label);
      return `<header class="hero">${text}${receipt({
        heading: "Where you stand matters",
        sub: "Cheapest 19-item basket we found in each neighborhood",
        lines,
        totalLabel: "Difference",
        total: lines[lines.length - 1].value - lines[0].value,
        foot: "Priciest neighborhood minus cheapest" + (shortOnes.length ? `. ${shortOnes.join(", ")}: cheapest basket has 18 items (no milk size recorded).` : ""),
      })}</header>`;
    }
    const { totals, count } = basketTotals(data);
    const side = count ? receipt({
      heading: `Same basket, ${totals.length} stores`,
      sub: `${count} everyday items`,
      lines: totals,
      totalLabel: "Difference",
      total: totals[totals.length - 1].value - totals[0].value,
      foot: "Priciest store minus cheapest store",
    }) : "";
    return `<header class="hero">${text}${side}</header>`;
  }

  // In the chat preview, files are bundled into the page (window.SITE_FILES)
  // and the two pages switch with #story and #methods.
  const bundled = window.SITE_FILES || null;
  const getFile = (url) => bundled
    ? Promise.resolve(bundled[url] ?? Promise.reject(new Error(url)))
    : fetch(url, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(url); return r.text(); });

  function currentContent() {
    if (!bundled) return document.body.dataset.content;
    const page = location.hash === "#methods" ? "methods" : location.hash === "#snap" ? "snap" : location.hash === "#pricing" ? "pricing" : "story";
    document.querySelectorAll(".site-header nav a, .site-header .site-name").forEach((a) => {
      if (a.getAttribute("href") === "#" + page) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    return `content/${page}.md`;
  }

  async function load() {
    const main = document.getElementById("main");
    const contentUrl = currentContent();
    try {
      const [md, csv] = await Promise.all([getFile(contentUrl), getFile(DATA_URL)]);
      const rows = parseCSV(csv);
      const storesCsv = await getFile(STORES_URL).catch(() => null);
      const data = { rows, items: summarize(rows), stores: storesCsv ? parseCSV(storesCsv) : [] };
      const { meta, lead, body } = splitFrontMatter(md);
      const isStory = /story\.md$/.test(contentUrl);
      if (meta.title) document.title = isStory ? meta.title : `${meta.title} | Boston grocery prices`;
      const leadHtml = lead.length ? `<div class="lead-blocks">${renderBlocks(lead.join("\n\n"), data)}</div>` : "";
      // Keep the game running while someone edits the text below it.
      const oldGame = main.querySelector(".lead-blocks");
      if (oldGame && oldGame.dataset.src === lead.join("\n")) {
        [...main.children].forEach((c) => { if (c !== oldGame) c.remove(); });
        main.insertAdjacentHTML("beforeend", hero(meta, data, isStory) + `<article class="prose">${renderBlocks(body, data)}</article>`);
      } else {
        main.innerHTML = leadHtml + hero(meta, data, isStory) + `<article class="prose">${renderBlocks(body, data)}</article>`;
        const lb = main.querySelector(".lead-blocks");
        if (lb) lb.dataset.src = lead.join("\n");
      }
    } catch (err) {
      main.innerHTML = `<p class="error">Couldn't load ${esc(err.message)}. If you opened this file directly on your computer, view it on the live site or run a local server instead.</p>`;
    }
  }

  if (bundled) {
    window.addEventListener("hashchange", () => { load(); window.scrollTo(0, 0); });
    window.renderSite = load;
  }

  // Datawrapper charts report their height so each frame fits its chart.
  window.addEventListener("message", (e) => {
    const h = e.data && e.data["datawrapper-height"];
    if (!h) return;
    document.querySelectorAll(".dw-frame").forEach((f) => {
      for (const k in h) if (f.src.includes("/" + k + "/")) f.style.height = h[k] + "px";
    });
  });

  // The game reports its height so the page can size the frame, and asks to be scrolled into view.
  window.addEventListener("message", (e) => {
    const frame = [...document.querySelectorAll(".game-frame")].find((f) => f.contentWindow === e.source);
    if (!frame || !e.data || typeof e.data !== "object") return;
    if (e.data.type === "aisle-height" && e.data.h > 0) frame.style.height = Math.min(e.data.h, 6000) + "px";
    if (e.data.type === "aisle-top" && frame.getBoundingClientRect().top < 0) frame.scrollIntoView({ block: "start" });
  });
  // On the live site each page is its own file, so #snap style links go to snap.html.
  if (!bundled) {
    const PAGES = { story: "index.html", snap: "snap.html", pricing: "pricing.html", methods: "methods.html" };
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      const dest = PAGES[a.getAttribute("href").slice(1)];
      if (dest) { e.preventDefault(); location.href = dest; }
    });
  }
  load();
})();
