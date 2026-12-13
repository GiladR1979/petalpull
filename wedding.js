"use strict";
(() => {
  // The two wedding recipes shipped with PetalPull. Only the preset counts can
  // cross pages, via a URL fragment. Custom calculator lines stay in the tab.
  function lines(tables, bouquets) {
    return [
      ["Garden rose", "Blush", 6, tables, 10], ["Ranunculus", "Clooney Blush", 5, tables, 10],
      ["Silver-dollar eucalyptus", "Green", 4, tables, 5], ["Chicken wire pillow", '6" grid', 1, tables, 0],
      ["Garden rose", "Blush", 8, bouquets, 10], ["Ranunculus", "Clooney Blush", 7, bouquets, 10],
      ["Sweet pea", "Ivory", 6, bouquets, 15], ["Silver-dollar eucalyptus", "Green", 5, bouquets, 5]
    ].map(([name, color, quantity, arrangements, allowance]) => ({
      name, color, quantity, arrangements, allowance, unit: name === "Chicken wire pillow" ? "items" : "stems"
    }));
  }
  function readPreset(hash) {
    const match = /^#wedding-([1-9]\d?)-([1-9]\d?)$/.exec(hash);
    return match ? {tables: Number(match[1]), bouquets: Number(match[2])} : null;
  }
  window.PetalPullWedding = {lines, readPreset};
  const demo = document.querySelector("#wedding");
  if (!demo || !window.PetalPullMath) return;
  const values = {tables: 12, bouquets: 1};
  const edit = demo.querySelector("#edit-example");
  const steps = demo.querySelectorAll("[data-step]");
  function render() {
    const {tables, bouquets} = values;
    const groups = PetalPullMath.batch(lines(tables, bouquets));
    const byName = new Map(groups.map(group => [group.name, group.quantity]));
    for (const target of demo.querySelectorAll("[data-material]"))
      target.textContent = byName.get(target.dataset.material).toLocaleString();
    for (const field of demo.querySelectorAll("[data-count]"))
      field.textContent = values[field.dataset.count];
    for (const step of steps) {
      const next = values[step.dataset.field] + Number(step.dataset.step);
      step.disabled = next < 1 || next > 99;
    }
    edit.href = "stem-pull-sheet.html#wedding-" + tables + "-" + bouquets;
  }
  for (const step of steps) step.addEventListener("click", () => {
    values[step.dataset.field] += Number(step.dataset.step);
    render();
  });
  render();
  edit.firstChild.textContent = "Edit the recipes & export CSV ";
  demo.classList.add("interactive");
})();
