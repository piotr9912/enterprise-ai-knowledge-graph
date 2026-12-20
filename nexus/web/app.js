const el = (id) => document.getElementById(id);
let dataset = null,
  name = "Demo · dane fikcyjne",
  last = null,
  mode = "shared",
  busy = false;
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function svg(tag, attrs = {}, text = "") {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.textContent = text;
  return n;
}
const kinds = ["person", "company", "invoice", "payment", "account"];
function draw(g, facts) {
  const canvas = el("graph");
  canvas.replaceChildren();
  const columns = kinds.map((k) => g.nodes.filter((d) => d.type === k));
  const H = Math.max(2, ...columns.map((c) => c.length)) * 88 + 34;
  canvas.setAttribute("viewBox", "0 0 1120 " + H);
  const points = new Map(),
    refs = new Set(facts.map((f) => f.ref)),
    active = new Set();
  for (const [i, col] of columns.entries()) {
    const x = 112 + 224 * i;
    canvas.append(
      svg(
        "text",
        { x, y: 22, class: "caption" },
        ["OSOBA", "FIRMA", "FAKTURA", "PŁATNOŚĆ", "RACHUNEK"][i],
      ),
    );
    col.forEach((v, j) =>
      points.set(v.id, [x, 34 + ((j + 0.5) * (H - 34)) / col.length]),
    );
  }
  for (const [id, color] of [
    ["base", "#658198"],
    ["light", "#62e1c6"],
  ]) {
    const marker = svg("marker", {
      id,
      viewBox: "0 0 10 10",
      refX: 9,
      refY: 5,
      markerWidth: 5,
      markerHeight: 5,
      orient: "auto",
    });
    marker.append(svg("path", { d: "M0 0 L10 5 L0 10Z", fill: color }));
    canvas.append(marker);
  }
  for (const e of g.edges) {
    const [x, y] = points.get(e.src),
      [u, v] = points.get(e.dst),
      lit = refs.has(e.ref);
    if (lit) {
      active.add(e.src);
      active.add(e.dst);
    }
    const p = svg("path", {
      id: e.ref,
      d:
        "M" +
        (x + 82) +
        " " +
        y +
        " C" +
        (x + 117) +
        " " +
        y +
        " " +
        (u - 117) +
        " " +
        v +
        " " +
        (u - 85) +
        " " +
        v,
      class: lit ? "edge lit" : "edge",
      "marker-end": lit ? "url(#light)" : "url(#base)",
    });
    p.append(
      svg("title", {}, e.ref + " · " + g.kinds[e.kind] + " · " + e.source),
    );
    canvas.append(p);
  }
  for (const v of g.nodes) {
    const [x, y] = points.get(v.id);
    const sub = v.currency
      ? (v.cents / 100).toLocaleString("pl-PL", { minimumFractionDigits: 2 }) +
        " " +
        v.currency
      : v.type === "account"
        ? g.shared.some((a) => a.id === v.id)
          ? "Wspólny rachunek"
          : "Rachunek"
        : v.id;
    const group = svg("g", {
      transform: "translate(" + x + " " + y + ")",
      tabindex: 0,
      role: "button",
      "aria-label": v.name,
      class: "vertex" + (active.has(v.id) ? " active" : ""),
      id: "v-" + v.id,
    });
    group.append(
      svg("title", {}, v.name + " · " + sub),
      svg("rect", { x: -82, y: -28, width: 164, height: 56, rx: 11 }),
      svg(
        "text",
        { y: -3 },
        v.name.length > 17 ? v.name.slice(0, 16) + "…" : v.name,
      ),
      svg("text", { y: 15, class: "sub" }, sub),
    );
    group.onclick = () => run("trace", v.id);
    group.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        group.onclick();
      }
    };
    canvas.append(group);
  }
}
function render(data) {
  const g = data.graph,
    r = data.result;
  el("dataset").textContent = name;
  el("counts").textContent =
    g.nodes.length + " węzłów · " + g.edges.length + " relacji";
  el("notes").replaceChildren(...r.notes.map((s) => node("p", s)));
  el("draft").textContent = data.draft
    ? "AI · sprawdź ze źródłami — " + data.draft
    : "";
  el("qty").textContent = r.evidence.length + " rel.";
  el("evidence").replaceChildren();
  draw(g, r.evidence);
  for (const f of r.evidence) {
    const box = node("div", "");
    box.className = "fact";
    box.tabIndex = 0;
    const info = node("div", f.fact);
    info.append(node("small", f.source));
    box.append(node("b", f.ref), info);
    const e = g.edges.find((e) => e.ref === f.ref);
    function light(on) {
      for (const id of [f.ref, "v-" + e.src, "v-" + e.dst])
        el(id)?.classList.toggle("focus", on);
    }
    box.onmouseenter = box.onfocus = () => light(true);
    box.onmouseleave = box.onblur = () => light(false);
    el("evidence").append(box);
  }
  if (!r.evidence.length)
    el("evidence").textContent = "Brak relacji dla tego zapytania.";
}
function setMode(m) {
  mode = m;
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.classList.toggle("current", b.dataset.mode === mode));
  el("pair").hidden = m !== "path";
  el("q").hidden = m !== "question";
  el("go").textContent = m === "question" ? "Zapytaj" : "Analizuj";
}
async function run(m, start = "", next = dataset, filename = name) {
  if (busy) return;
  busy = true;
  const changed = next !== dataset || !last;
  const opts = {
    case: next,
    mode: m,
    start: m === "path" ? el("start").value : start,
    end: m === "path" ? el("end").value : "",
    question: m === "question" ? el("q").value.trim() : "",
    ai: el("ai").checked,
  };
  if (m === "trace" && !start) opts.start = last?.query.start;
  if (m === "question" && !opts.question) opts.question = el("q").placeholder;
  document
    .querySelectorAll("button,input,select")
    .forEach((n) => (n.disabled = true));
  el("status").textContent = "Analizuję…";
  try {
    const res = await fetch("/query", {
      method: "POST",
      headers: { "X-Nexus": "1", "Content-Type": "application/json" },
      body: JSON.stringify(opts),
    });
    const data = await res.json();
    if (!res.ok)
      throw Error(
        typeof data.detail === "string" ? data.detail : "Sprawdź dane.",
      );
    dataset = next;
    name = filename;
    setMode(m);
    if (changed) {
      for (const id of ["start", "end"])
        el(id).replaceChildren(
          ...data.graph.nodes.map(
            (v) => new Option(v.name + " · " + v.id, v.id),
          ),
        );
      const firms = data.graph.nodes.filter((v) => v.type === "company");
      el("start").value = (firms[0] || data.graph.nodes[0]).id;
      el("end").value = (firms[1] || data.graph.nodes.at(-1)).id;
      el("q").value = "";
    }
    last = { filename, query: opts, ...data };
    render(data);
    el("status").textContent = m === "question" ? opts.question : "";
  } catch (e) {
    el("status").textContent =
      e.message +
      (last ? " Widoczne wyniki dotyczą ostatniej udanej analizy." : "");
  } finally {
    busy = false;
    document
      .querySelectorAll("button,input,select")
      .forEach((n) => (n.disabled = false));
  }
}
document.querySelectorAll("[data-mode]").forEach(
  (b) =>
    (b.onclick = () => {
      const m = b.dataset.mode;
      if (m === "question") {
        setMode(m);
        el("q").focus();
        el("status").textContent =
          "Wpisz pytanie i kliknij Zapytaj. Widoczne są ostatnie wyniki.";
        return;
      }
      run(m);
    }),
);
document.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  run(mode);
};
el("ai").onchange = () =>
  (el("status").textContent = el("ai").checked
    ? "Kliknij Analizuj lub Zapytaj. Do lokalnej Ollamy trafi pytanie, wynik i wybrane dowody."
    : "Ponów analizę bez modelu.");
el("reset").onclick = () => run("shared", "", null, "Demo · dane fikcyjne");
el("open").onclick = () => el("file").click();
el("file").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    if (f.size > 150000) throw Error();
    const input = JSON.parse(await f.text());
    if (!input || Array.isArray(input) || typeof input !== "object")
      throw Error();
    await run("shared", "", input, f.name);
  } catch {
    el("status").textContent = "Wybierz prawidłowy plik JSON do 150 KB.";
  }
};
el("save").onclick = () => {
  if (!last) return;
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(last, null, 2)], { type: "application/json" }),
  );
  const a = node("a", "");
  a.href = url;
  a.download = "Nexus-raport.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};
setMode(mode);
run(mode);
