"use strict";
(function (root) {
  function number(value, min, max, integer = false) {
    const text = String(value).trim();
    const result = Number(text);
    if (!text || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ||
        !Number.isFinite(result) || result < min || result > max ||
        (integer && !Number.isSafeInteger(result))) throw new Error("Check quantities and allowances. Use whole arrangement counts from 1 to 10,000.");
    return result;
  }
  function fraction(value) {
    const match = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(value.toString());
    const decimals = match[2] || "";
    const scale = decimals.length - Number(match[3] || 0);
    const numerator = BigInt(match[1] + decimals);
    return scale <= 0 ? [numerator * 10n ** BigInt(-scale), 1n] : [numerator, 10n ** BigInt(scale)];
  }
  function pull(quantity, arrangements, allowance) {
    const qValue = number(quantity, 0.001, 10000);
    const count = number(arrangements, 1, 10000, true);
    const wValue = number(allowance, 0, 1000);
    const [q, qd] = fraction(qValue);
    const [w, wd] = fraction(wValue);
    const numerator = q * BigInt(count) * (100n * wd + w);
    const denominator = qd * wd * 100n;
    return Number((numerator + denominator - 1n) / denominator);
  }
  function batch(lines) {
    if (!lines.length || lines.length > 30) throw new Error("Add between 1 and 30 material lines.");
    const groups = new Map();
    for (const line of lines) {
      const name = String(line.name).trim();
      const color = String(line.color).trim();
      if (!name || name.length > 100 || color.length > 100 || !["stems", "items"].includes(line.unit))
        throw new Error("Give every line a material name of up to 100 characters and choose stems or items.");
      const key = JSON.stringify([name.toLowerCase(), color.toLowerCase(), line.unit]);
      const previous = groups.get(key) || { name, color, unit: line.unit, quantity: 0 };
      previous.quantity += pull(line.quantity, line.arrangements, line.allowance);
      groups.set(key, previous);
    }
    return Array.from(groups.values());
  }
  function csv(groups) {
    const cell = value => {
      let text = String(value);
      if (/^[\s]*[=+\-@\t\r\n]/.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    };
    return ["Material,Color or variety,Unit,Pull quantity", ...groups.map(g =>
      [cell(g.name), cell(g.color), cell(g.unit), g.quantity].join(","))].join("\r\n") + "\r\n";
  }
  const api = { pull, batch, csv };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PetalPullMath = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
