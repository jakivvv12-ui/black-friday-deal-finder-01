// Price formatting, discount math, and the DealSift deal score.

export function formatMoney(value) {
  const hasCents = Math.round(value * 100) % 100 !== 0;
  return "$" + value.toLocaleString("en-US", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function discountPercent(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

export function savingAmount(deal) {
  return deal.usual - deal.sale;
}

const VERDICT_BONUS = {
  "New low": 24,
  "Strong price": 10,
  "Routine sale": 0,
  "Inflated MSRP — caution": -28,
};

// Score out of 100: discount depth carries most weight, dollars saved add a
// capped bonus, and the verdict shifts the result so honest lows rise.
export function dealScore(deal) {
  const depth = discountPercent(deal) * 0.85;
  const dollars = Math.min(savingAmount(deal) / 18, 22);
  const verdict = VERDICT_BONUS[deal.verdict] ?? 0;
  const raw = depth + dollars + verdict;
  return Math.max(1, Math.min(99, Math.round(raw)));
}

export function verdictClass(verdict) {
  if (verdict === "New low") return "verdict-new-low";
  if (verdict === "Strong price") return "verdict-strong";
  if (verdict === "Inflated MSRP — caution") return "verdict-inflated";
  return "verdict-routine";
}
