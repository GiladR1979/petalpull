"use strict";
(() => {
  const form = document.getElementById("batch-form");
  const lines = document.getElementById("batch-lines");
  const status = document.getElementById("batch-status");
  const results = document.getElementById("batch-results");
  const body = document.getElementById("batch-totals");
  const download = document.getElementById("batch-download");
  const print = document.getElementById("batch-print");
  const add = document.getElementById("batch-add");
  let computed = null;
  let serial = 0;
  function invalidate() {
    computed = null;
    results.hidden = true;
    download.disabled = print.disabled = true;
    status.textContent = "Calculate to see the pull for your current lines.";
  }
  function addLine(data = {}) {
    if (lines.children.length >= 30) return;
    const fragment = document.getElementById("batch-line-template").content.cloneNode(true);
    const fieldset = fragment.querySelector("fieldset");
    const id = ++serial;
    fieldset.querySelector("legend").textContent = `Material line ${id}`;
    fieldset.querySelectorAll("input, select").forEach(input => {
      input.name = `${input.dataset.field}-${id}`;
      if (data[input.dataset.field] !== undefined) input.value = data[input.dataset.field];
    });
    fieldset.querySelector("button").addEventListener("click", () => {
      fieldset.remove(); add.disabled = false; invalidate(); add.focus();
    });
    lines.append(fragment);
    add.disabled = lines.children.length >= 30;
    return lines.lastElementChild;
  }
  const examples = [
    ["Rose", "White", 6, 12, 10], ["Carnation", "Blush", 4, 12, 10],
    ["Eucalyptus", "Silver dollar", 3, 12, 0], ["Rose", "White", 8, 5, 10],
    ["Carnation", "Blush", 3, 5, 10], ["Eucalyptus", "Silver dollar", 2, 5, 0]
  ];
  const intro = document.getElementById("batch-intro");
  const defaultText = intro.textContent;
  function loadExample() {
    intro.textContent = defaultText;
    lines.replaceChildren(); serial = 0;
    examples.forEach(([name, color, quantity, arrangements, allowance]) =>
      addLine({ name, color, quantity, arrangements, allowance, unit: "stems" }));
    invalidate();
  }
  form.addEventListener("input", invalidate);
  form.addEventListener("change", invalidate);
  add.addEventListener("click", () => { const row = addLine(); invalidate(); row?.querySelector("input").focus(); });
  document.getElementById("batch-reset").addEventListener("click", loadExample);
  form.addEventListener("submit", event => {
    event.preventDefault(); invalidate();
    if (!form.reportValidity()) return;
    try {
      const data = Array.from(lines.children, row => Object.fromEntries(
        Array.from(row.querySelectorAll("[data-field]"), input => [input.dataset.field, input.value])));
      computed = PetalPullMath.batch(data);
      body.replaceChildren();
      for (const group of computed) {
        const row = document.createElement("tr");
        [group.name, group.color || "—", group.unit, group.quantity.toLocaleString()].forEach(value => {
          const cell = document.createElement("td"); cell.textContent = value; row.append(cell);
        });
        row.lastElementChild.dataset.unit = group.unit;
        row.lastElementChild.setAttribute("aria-label", group.quantity.toLocaleString() + " " + group.unit);
        body.append(row);
      }
      results.hidden = false; download.disabled = print.disabled = false;
      status.textContent = `${data.length} material lines combined into ${computed.length} matching groups. Updated pull sheet ready below.`;
    } catch (error) { status.textContent = error.message; }
  });
  download.addEventListener("click", () => {
    if (!computed) return;
    const url = URL.createObjectURL(new Blob(["\ufeff" + PetalPullMath.csv(computed)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url;
    link.download = "petalpull-stem-pull.csv"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  print.addEventListener("click", () => {
    if (!computed) return;
    document.body.classList.add("print-batch"); window.print();
    document.body.classList.remove("print-batch");
  });
  const preset = window.PetalPullWedding?.readPreset(location.hash);
  if (preset) {
    const {tables, bouquets} = preset;
    intro.textContent = `Wedding example · ${tables} ${tables === 1 ? "centerpiece" : "centerpieces"} and ${bouquets} ${bouquets === 1 ? "bouquet" : "bouquets"}. Edit any line and recalculate below.`;
    PetalPullWedding.lines(tables, bouquets).forEach((line, i) => {
      const fieldset = addLine(line);
      fieldset.querySelector("legend").textContent = (i < 4 ? "Centerpiece" : "Bouquet") + " · Line " + (i + 1);
    });
    form.requestSubmit();
    document.querySelector(".batch-output-actions").scrollIntoView({block: "start"});
  } else {
    loadExample();
  }
})();
