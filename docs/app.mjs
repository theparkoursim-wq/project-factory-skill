import { tools, round } from "./tools.mjs";

const $ = s => document.querySelector(s);
const world = await (await fetch("world.json")).json();
const byId = new Map(world.map(c => [c.id, c]));
const priceLevel = c => (c.ppp / c.fx) * 100;
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
let tool, input;

// The address bar holds the whole question, so any answer can be shared.
function read() {
  const [id, query] = location.hash.slice(1).split("?");
  const q = new URLSearchParams(query);
  tool = tools.find(t => t.id === id) ?? tools[0];
  const country = k => (byId.has(q.get(k)) ? q.get(k) : tool[k].start);
  const amount = Number(q.get("amount"));
  input = { a: country("a"), b: country("b"), amount: amount > 0 && amount <= 1e12 ? amount : tool.amount?.start };
}

function build() {
  $("#tools").innerHTML = tools.map(t => `<a href="#${t.id}" ${t === tool ? 'aria-current="page"' : ""}>${t.name}</a>`).join("");
  $("#question").textContent = tool.question;
  const list = k => `<label>${tool[k].label}<select name="${k}">${world.map(c => `<option value="${c.id}" ${c.id === input[k] ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>`;
  const amount = tool.amount ? `<label class="wide"><span id="amount-label"></span><input name="amount" type="number" inputmode="decimal" min="0.01" max="1000000000000" step="any" required value="${input.amount}"></label>` : "";
  $("#form").innerHTML = amount + list("a") + list("b");
  answer();
}

function answer() {
  const a = byId.get(input.a), b = byId.get(input.b);
  if (tool.amount) $("#amount-label").textContent = `${tool.amount.label}, in ${a.cur}`;
  const valid = $("#form").checkValidity();
  const r = valid && tool.run(input.amount, a, b);
  $("#say").textContent = valid ? r.say : "Enter an amount above zero.";
  $("#steps").innerHTML = valid ? r.steps.map(s => `<li>${esc(s)}</li>`).join("") : "";
  const years = a.year === b.year ? `${a.year}` : `${a.year} for ${a.name} and ${b.year} for ${b.name}`;
  $("#out").textContent = valid ? `Yearly figures for ${years}. Leaves out: ${r.leavesOut}` : "";
  draw(a, b);
}

$("#form").addEventListener("input", e => {
  input[e.target.name] = e.target.name === "amount" ? +e.target.value : e.target.value;
  answer();
  if ($("#form").checkValidity()) {
    const q = new URLSearchParams({ ...(tool.amount && { amount: input.amount }), a: input.a, b: input.b });
    history.replaceState(null, "", `#${tool.id}?${q}`);
  }
});
$("#form").addEventListener("submit", e => e.preventDefault());
addEventListener("hashchange", () => { read(); build(); });

// Chart: income against price level, both on log scales, with density contours.
const X = [150, 200000], Y = [9, 160];
const unit = (v, [lo, hi]) => Math.log(v / lo) / Math.log(hi / lo);
const NX = 70, NY = 50;
const density = (() => {
  const pts = world.map(c => [unit(c.perHead, X), unit(priceLevel(c), Y)]);
  const g = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    let s = 0;
    for (const [x, y] of pts) s += Math.exp(-((i / NX - x) ** 2 + (j / NY - y) ** 2) / (2 * 0.055 ** 2));
    g.push(s);
  }
  return g;
})();

/** Marching squares: line segments where the density crosses `level`. */
function contour(level, px, py) {
  let path = "";
  const at = (i, j) => density[j * (NX + 1) + i];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const corner = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], cuts = [];
    for (let k = 0; k < 4; k++) {
      const [p, q] = [corner[k], corner[(k + 1) % 4]], u = at(...p), v = at(...q);
      if (u < level === v < level) continue;
      const t = (level - u) / (v - u);
      cuts.push(`${px((p[0] + t * (q[0] - p[0])) / NX).toFixed(1)} ${py((p[1] + t * (q[1] - p[1])) / NY).toFixed(1)}`);
    }
    for (let k = 0; k + 1 < cuts.length; k += 2) path += `M${cuts[k]}L${cuts[k + 1]}`;
  }
  return path;
}

let dots = [];
function draw(a, b) {
  const svg = $("#chart"), { width: w, height: h } = svg.getBoundingClientRect();
  if (!w) return;
  const pad = { l: 44, r: 16, t: 12, b: 48 };
  const px = u => pad.l + u * (w - pad.l - pad.r), py = u => h - pad.b - u * (h - pad.t - pad.b);
  const pos = c => [px(unit(c.perHead, X)), py(unit(priceLevel(c), Y))];
  const top = Math.max(...density);
  const isobars = [.08, .2, .35, .5, .65, .8, .93].map(f => `<path class="iso" d="${contour(top * f, px, py)}"/>`).join("");
  const xt = [300, 1000, 3000, 10000, 30000, 100000].map(v => { const x = px(unit(v, X)); return `<line class="grid" x1="${x}" x2="${x}" y1="${pad.t}" y2="${h - pad.b}"/><text x="${x}" y="${h - pad.b + 18}" text-anchor="middle">${w < 460 && v >= 1000 ? v / 1000 + "k" : v.toLocaleString("en-US")}</text>`; }).join("");
  const yt = [10, 20, 40, 70, 100, 150].map(v => { const y = py(unit(v, Y)); return `<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}"/><text x="${pad.l - 8}" y="${y + 5}" text-anchor="end">${v}</text>`; }).join("");
  dots = world.map(c => [...pos(c), c]);
  const [A, B] = [pos(a), pos(b)];
  // Names go on the outer side of the pair, and away from the chart's edge.
  const pin = (c, [x, y], other) => {
    const end = x > w * .7 || (x < other[0] && x > w * .3);
    const dy = Math.abs(y - other[1]) < 20 && Math.abs(x - other[0]) < 160 ? (y <= other[1] ? -10 : 22) : 6;
    return `<g class="pin"><circle cx="${x}" cy="${y}" r="7"/><text x="${x + (end ? -13 : 13)}" y="${y + dy}" ${end ? 'text-anchor="end"' : ""}>${esc(c.name)}</text></g>`;
  };
  svg.innerHTML = `${xt}${yt}<text x="${w - pad.r}" y="${h - 8}" text-anchor="end">GDP per person, US$</text><text x="${pad.l + 6}" y="${pad.t + 12}">Price level, United States = 100</text>
    ${isobars}${dots.map(([x, y]) => `<circle class="dot" cx="${x}" cy="${y}" r="3.5"/>`).join("")}
    <line class="link" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>${pin(b, B, A)}${a === b ? "" : pin(a, A, B)}`;
}
const tip = $("#tip");
$("#chart").addEventListener("pointermove", e => {
  const box = $("#chart").getBoundingClientRect(), field = $(".field").getBoundingClientRect();
  const x = e.clientX - box.left, y = e.clientY - box.top;
  const near = dots.map(d => [Math.hypot(d[0] - x, d[1] - y), d]).sort((p, q) => p[0] - q[0])[0];
  tip.hidden = near[0] > 24;
  if (tip.hidden) return;
  const c = near[1][2];
  tip.textContent = `${c.name}: prices ${round(priceLevel(c))}, US$ ${round(c.perHead)} per person (${c.year})`;
  tip.style.left = Math.min(near[1][0] + box.left - field.left + 12, field.width - 250) + "px";
  tip.style.top = near[1][1] + box.top - field.top + 12 + "px";
});
$("#chart").addEventListener("pointerleave", () => (tip.hidden = true));

$("#table").innerHTML = world.map(c => `<tr><td>${esc(c.name)}</td><td>${c.year}</td><td>${c.cur}</td><td>${round(c.fx)}</td><td>${round(c.ppp)}</td><td>${round(priceLevel(c))}</td><td>${round(c.perHead)}</td></tr>`).join("");
read();
build();
new ResizeObserver(() => draw(byId.get(input.a), byId.get(input.b))).observe($("#chart"));
