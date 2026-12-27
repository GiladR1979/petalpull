"use strict";
(function (root) {
  const math = typeof module !== "undefined" && module.exports ? require("./pull-math.js") : root.PetalPullMath;
  const DAYS = ["Fri, Feb 12", "Sat, Feb 13", "Sun, Feb 14"];
  // Sample figures only. The page says so next to the form.
  const sample = {
    materials: [
      { name: "Red rose", pack: 25, allowance: 10, have: 0 },
      { name: "Pink spray rose", pack: 10, allowance: 10, have: 0 },
      { name: "Red carnation", pack: 25, allowance: 10, have: 0 },
      { name: "White alstroemeria", pack: 10, allowance: 10, have: 0 },
      { name: "Waxflower", pack: 10, allowance: 5, have: 0 },
      { name: "Israeli ruscus", pack: 10, allowance: 5, have: 0 },
      { name: "Glass vase", pack: 12, allowance: 0, have: 18 }
    ],
    designs: [
      { name: "Dozen red roses in a vase", counts: [12, 20, 10], recipe: [12, 0, 0, 0, 3, 5, 1] },
      { name: "Half dozen in a vase", counts: [8, 14, 8], recipe: [6, 0, 0, 0, 2, 3, 1] },
      { name: "Mixed Valentine vase", counts: [6, 12, 6], recipe: [3, 2, 4, 2, 0, 3, 1] },
      { name: "Three-rose wrap", counts: [10, 20, 15], recipe: [3, 0, 0, 0, 1, 2, 0] }
    ]
  };
  function whole(value, min, max, label) {
    const text = String(value).trim();
    const result = Number(text || (min === 0 ? "0" : ""));
    if (!/^\d*$/.test(text) || (!text && min > 0) || !Number.isSafeInteger(result) || result < min || result > max)
      throw new Error(`${label}: use a whole number from ${min.toLocaleString("en-US")} to ${max.toLocaleString("en-US")}.`);
    return result;
  }
  function plan({ materials, designs }) {
    const counts = designs.map(design => DAYS.map((day, i) =>
      whole(design.counts[i], 0, 10000, `${design.name || "Unnamed design"}, ${day}`)));
    const lines = materials.map((material, m) => {
      const name = String(material.name).trim();
      if (!name) throw new Error("Give every flower or supply a name.");
      const pack = whole(material.pack, 1, 10000, `${name}, pack size`);
      const have = whole(material.have, 0, 1000000, `${name}, already in stock`);
      const daily = DAYS.map((_, day) => designs.reduce((sum, design, d) => {
        const quantity = String(design.recipe[m] ?? "").trim();
        if (!quantity || Number(quantity) === 0 || counts[d][day] === 0) return sum;
        try { return sum + math.pull(quantity, counts[d][day], material.allowance); }
        catch { throw new Error(`Check the ${name} quantity in ${design.name || "your unnamed design"} and its allowance.`); }
      }, 0));
      const need = daily.reduce((a, b) => a + b, 0);
      const packs = Math.ceil(Math.max(0, need - have) / pack);
      return { name, pack, have, daily, need, packs, order: packs * pack, spare: have + packs * pack - need };
    });
    return { lines, designs: designs.map((design, i) => ({ name: String(design.name).trim() || "Unnamed design",
      counts: counts[i], total: counts[i].reduce((a, b) => a + b, 0) })) };
  }
  function csv({ lines, designs }) {
    const cell = value => {
      if (typeof value === "number") return value;
      const text = /^[\s]*[=+\-@\t\r\n]/.test(value) ? "'" + value : value;
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const rows = [["Flower or supply", ...DAYS, "Total needed", "In stock", "Pack size", "Packs to order", "Spare"],
      ...lines.map(l => [l.name, ...l.daily, l.need, l.have, l.pack, l.packs, l.spare]), [],
      ["Design", ...DAYS, "Total"], ...designs.map(d => [d.name, ...d.counts, d.total])];
    return rows.map(row => row.map(cell).join(",")).join("\r\n") + "\r\n";
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { DAYS, sample, plan, csv }; return; }

  const byId = id => document.getElementById(id);
  const form = byId("order-form"), status = byId("order-status"), results = byId("order-results"), bar = byId("order-bar-text");
  const state = structuredClone(sample);
  let computed = null;

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }
  function field(label, value, set, props = {}) {
    const input = el("input", { value: value ?? "", autocomplete: "off", ...props });
    input.addEventListener("input", () => { set(input.value); update(); });
    return el("label", {}, label, input);
  }
  const number = { type: "number", inputMode: "numeric", min: "0", step: "1" };
  const recipeText = design => state.materials.map((m, i) => Number(design.recipe[i]) > 0 && `${m.name} × ${design.recipe[i]}`)
    .filter(Boolean).join(", ") || "no flowers yet";

  function render(openDesign = -1) {
    byId("order-designs").replaceChildren(...state.designs.map((design, d) => {
      const summary = el("summary", { textContent: "Recipe for one: " + recipeText(design) });
      const recipe = el("div", { className: "batch-fields" }, ...state.materials.map((m, i) =>
        field(m.name || "Unnamed", design.recipe[i] || "", value => { design.recipe[i] = value; summary.textContent = "Recipe for one: " + recipeText(design); },
          { ...number, step: "any", placeholder: "0" })));
      const remove = el("button", { type: "button", className: "remove-line", textContent: "Remove design" });
      remove.addEventListener("click", () => { state.designs.splice(d, 1); render(); byId("add-design").focus(); });
      return el("fieldset", { className: "batch-line" }, el("legend", { textContent: `Design ${d + 1}` }),
        field("Name", design.name, value => { design.name = value; }, { maxLength: 80 }),
        el("div", { className: "batch-fields days" }, ...DAYS.map((day, i) =>
          field(day, design.counts[i], value => { design.counts[i] = value; }, number))),
        el("details", { open: d === openDesign }, summary, recipe), remove);
    }));
    byId("order-materials").replaceChildren(...state.materials.map((m, i) => {
      const remove = el("button", { type: "button", className: "remove-line", textContent: "Remove", ariaLabel: `Remove ${m.name || "unnamed line"}` });
      remove.addEventListener("click", () => {
        state.materials.splice(i, 1); state.designs.forEach(design => design.recipe.splice(i, 1)); render(); byId("add-material").focus();
      });
      const name = field("Flower or supply", m.name, value => { m.name = value; }, { maxLength: 80 });
      name.querySelector("input").addEventListener("change", () => render());
      return el("fieldset", { className: "batch-line" }, el("legend", { textContent: `Line ${i + 1}` }),
        el("div", { className: "batch-fields pack" }, name,
          field("Pack size", m.pack, value => { m.pack = value; }, { ...number, min: "1" }),
          field("Allowance (%)", m.allowance, value => { m.allowance = value; }, { ...number, step: "any" }),
          field("In stock", m.have, value => { m.have = value; }, number)), remove);
    }));
    byId("add-design").disabled = state.designs.length >= 12;
    byId("add-material").disabled = state.materials.length >= 20;
    update();
  }
  const row = (name, ...values) => el("tr", {}, el("th", { scope: "row", textContent: name }),
    ...values.map(value => el("td", { textContent: typeof value === "number" ? value.toLocaleString("en-US") : value })));
  function update() {
    try {
      computed = plan(state);
      byId("order-totals").replaceChildren(...computed.lines.map(l =>
        row(l.name, l.need, l.packs ? `${l.packs.toLocaleString("en-US")} × ${l.pack}` : "None", l.spare)));
      byId("order-days").replaceChildren(...computed.lines.map(l => row(l.name, ...l.daily)));
      byId("order-menu").replaceChildren(...computed.designs.map(d => row(d.name, ...d.counts)));
      const total = computed.designs.reduce((sum, d) => sum + d.total, 0);
      status.textContent = `${total.toLocaleString("en-US")} arrangements over three days. Edit the designs and flowers under the tables.`;
      bar.textContent = `${total.toLocaleString("en-US")} arrangements planned.`;
      results.hidden = false;
    } catch (error) {
      // Keep the last order on screen so the form does not jump while a number is retyped.
      computed = null; bar.textContent = error.message;
    }
    results.classList.toggle("stale", !computed);
    byId("order-csv").disabled = byId("order-print").disabled = !computed;
  }
  form.addEventListener("submit", event => event.preventDefault());
  byId("add-design").addEventListener("click", () => {
    state.designs.push({ name: "", counts: [0, 0, 0], recipe: state.materials.map(() => 0) });
    render(state.designs.length - 1);
    byId("order-designs").lastElementChild.querySelector("input").focus();
  });
  byId("add-material").addEventListener("click", () => {
    state.materials.push({ name: "New flower", pack: 10, allowance: 10, have: 0 });
    state.designs.forEach(design => design.recipe.push(0)); render();
    byId("order-materials").lastElementChild.querySelector("input").select();
  });
  byId("order-csv").addEventListener("click", () => {
    if (!computed) return;
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv(computed)], { type: "text/csv;charset=utf-8" }));
    el("a", { href: url, download: "valentines-flower-order.csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  byId("order-print").addEventListener("click", () => { if (computed) window.print(); });
  form.hidden = false;
  render();
})(typeof globalThis !== "undefined" ? globalThis : this);
