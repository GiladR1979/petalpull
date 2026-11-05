"use strict";
const form = document.getElementById("pull-calculator");
const result = document.getElementById("pull-result");
form.addEventListener("input", () => { result.textContent = "Inputs changed. Calculate to update the pull quantity."; });
form.addEventListener("submit", event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const { quantity, arrangements, allowance } = form.elements;
  try {
    const total = PetalPullMath.pull(quantity.value, arrangements.value, allowance.value);
    result.textContent = `${total.toLocaleString()} units — ${quantity.value} × ${arrangements.value} with a ${allowance.value}% allowance, rounded up.`;
  } catch (error) { result.textContent = error.message; }
});
