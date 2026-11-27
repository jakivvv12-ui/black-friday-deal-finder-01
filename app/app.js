// DealSift rendering: search, category/store/discount filters, sorting,
// deal cards, and a detail dialog. Filter state can arrive in the URL
// (?q=&cat=&store=&min=&sort=&deal=) so a filtered view can be shared.

import { DEALS, CHECKED_AT } from "./data.js";
import { formatMoney, discountPercent, savingAmount, dealScore, verdictClass } from "./format.js";

const searchInput = document.getElementById("search-input");
const categorySelect = document.getElementById("category-select");
const storeSelect = document.getElementById("store-select");
const discountSelect = document.getElementById("discount-select");
const sortSelect = document.getElementById("sort-select");
const grid = document.getElementById("deal-grid");
const emptyState = document.getElementById("empty-state");
const resultsTitle = document.getElementById("results-title");
const resultsCount = document.getElementById("results-count");
const headerStats = document.getElementById("header-stats");
const dialog = document.getElementById("deal-dialog");
const dialogBody = document.getElementById("dialog-body");

function uniqueValues(key) {
  return [...new Set(DEALS.map((deal) => deal[key]))].sort();
}

function fillSelect(select, allLabel, values) {
  select.innerHTML = "";
  const all = document.createElement("option");
  all.value = "all";
  all.textContent = allLabel;
  select.appendChild(all);
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  }
}

function renderStats() {
  const stores = uniqueValues("store").length;
  const best = Math.max(...DEALS.map(discountPercent));
  const newLows = DEALS.filter((deal) => deal.verdict === "New low").length;
  headerStats.innerHTML =
    '<span class="stat-chip"><strong>' + DEALS.length + "</strong>deals checked</span>" +
    '<span class="stat-chip"><strong>' + stores + "</strong>stores</span>" +
    '<span class="stat-chip"><strong>' + best + "%</strong>deepest cut</span>" +
    '<span class="stat-chip"><strong>' + newLows + "</strong>new lows</span>";
}

function currentFilters() {
  return {
    query: searchInput.value.trim().toLowerCase(),
    category: categorySelect.value,
    store: storeSelect.value,
    minDiscount: Number(discountSelect.value),
    sort: sortSelect.value,
  };
}

function applyFilters(deals, filters) {
  return deals.filter((deal) => {
    if (filters.category !== "all" && deal.category !== filters.category) return false;
    if (filters.store !== "all" && deal.store !== filters.store) return false;
    if (discountPercent(deal) < filters.minDiscount) return false;
    if (filters.query) {
      const haystack = (deal.product + " " + deal.store + " " + deal.category).toLowerCase();
      if (!haystack.includes(filters.query)) return false;
    }
    return true;
  });
}

function sortDeals(deals, sort) {
  const sorted = [...deals];
  if (sort === "discount") sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
  else if (sort === "price") sorted.sort((a, b) => a.sale - b.sale);
  else if (sort === "saving") sorted.sort((a, b) => savingAmount(b) - savingAmount(a));
  else sorted.sort((a, b) => dealScore(b) - dealScore(a));
  return sorted;
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function cardHtml(deal) {
  const pct = discountPercent(deal);
  const score = dealScore(deal);
  return (
    '<article class="deal-card">' +
    '<div class="card-top"><span class="category-tag">' + escapeHtml(deal.category) + '</span>' +
    '<span class="discount-badge">-' + pct + "%</span></div>" +
    "<h3>" + escapeHtml(deal.product) + "</h3>" +
    '<p class="store-line">at ' + escapeHtml(deal.store) + "</p>" +
    '<div class="price-row"><span class="sale-price">' + formatMoney(deal.sale) + "</span>" +
    '<span class="usual-price">' + formatMoney(deal.usual) + "</span>" +
    '<span class="saving">Save ' + formatMoney(savingAmount(deal)) + "</span></div>" +
    '<div class="verdict ' + verdictClass(deal.verdict) + '"><strong>' + escapeHtml(deal.verdict) + "</strong>" +
    escapeHtml(deal.evidence) + "</div>" +
    '<div class="score-row"><span>Deal score</span><span class="score-bar"><span class="score-fill" style="width:' + score + '%"></span></span><span>' + score + "/100</span></div>" +
    '<p class="checked-line">Price checked ' + CHECKED_AT + " · Source: " + escapeHtml(deal.source) + "</p>" +
    '<div class="card-actions"><a class="store-link" href="' + escapeHtml(deal.url) + '" target="_blank" rel="noopener">View at ' + escapeHtml(deal.store) + "</a>" +
    '<button class="detail-btn" type="button" data-deal="' + deal.id + '">Details</button></div>' +
    "</article>"
  );
}

function render() {
  const filters = currentFilters();
  const visible = sortDeals(applyFilters(DEALS, filters), filters.sort);
  grid.innerHTML = visible.map(cardHtml).join("");
  emptyState.hidden = visible.length > 0;
  const sortTitles = {
    score: "Best deals first",
    discount: "Biggest discounts first",
    price: "Lowest prices first",
    saving: "Biggest dollar savings first",
  };
  resultsTitle.textContent = sortTitles[filters.sort] || "Best deals first";
  resultsCount.textContent =
    "Showing " + visible.length + " of " + DEALS.length + " deals · prices checked " + CHECKED_AT;
  for (const button of grid.querySelectorAll("[data-deal]")) {
    button.addEventListener("click", () => openDetail(button.dataset.deal));
  }
}

function openDetail(id) {
  const deal = DEALS.find((item) => item.id === id);
  if (!deal) return;
  const pct = discountPercent(deal);
  dialogBody.innerHTML =
    '<div class="dialog-inner"><button class="dialog-close" type="button" id="dialog-close">Close</button>' +
    '<span class="category-tag">' + escapeHtml(deal.category) + "</span>" +
    "<h3>" + escapeHtml(deal.product) + "</h3>" +
    '<p class="store-line">at ' + escapeHtml(deal.store) + "</p>" +
    '<div class="price-math"><p>Sale price: <strong>' + formatMoney(deal.sale) + "</strong></p>" +
    "<p>Usual price: " + formatMoney(deal.usual) + "</p>" +
    "<p>You save " + formatMoney(savingAmount(deal)) + " (" + pct + "% off the usual price)</p>" +
    "<p>Deal score: " + dealScore(deal) + "/100</p></div>" +
    '<div class="verdict ' + verdictClass(deal.verdict) + '"><strong>' + escapeHtml(deal.verdict) + "</strong>" +
    escapeHtml(deal.evidence) + "</div>" +
    '<p class="checked-line">Price checked ' + CHECKED_AT + " · Source: " + escapeHtml(deal.source) + "</p>" +
    '<div class="card-actions"><a class="store-link" href="' + escapeHtml(deal.url) + '" target="_blank" rel="noopener">View at ' + escapeHtml(deal.store) + "</a></div>" +
    "</div>";
  document.getElementById("dialog-close").addEventListener("click", () => dialog.close());
  if (!dialog.open) dialog.showModal();
}

function applyUrlParams() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("q")) searchInput.value = params.get("q");
  if (params.get("cat")) categorySelect.value = params.get("cat");
  if (params.get("store")) storeSelect.value = params.get("store");
  if (params.get("min")) discountSelect.value = params.get("min");
  if (params.get("sort")) sortSelect.value = params.get("sort");
  render();
  if (params.get("deal")) openDetail(params.get("deal"));
}

fillSelect(categorySelect, "All categories", uniqueValues("category"));
fillSelect(storeSelect, "All stores", uniqueValues("store"));
renderStats();
for (const control of [searchInput, categorySelect, storeSelect, discountSelect, sortSelect]) {
  control.addEventListener("input", render);
  control.addEventListener("change", render);
}
applyUrlParams();
