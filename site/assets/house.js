import { $, esc, safeUrl, money, day, stars, nav, footer, loadData, EVENT_WEEK } from "./common.js";
import { ownerContent } from "./store.js";

nav();
const data = await loadData();
footer(data);
const h = data.houses.find((x) => x.lot === +new URLSearchParams(location.search).get("lot")) || data.houses[0];
const l = h.listing;
document.title = `${h.name}, Island Creek, Avon NC`;
$("#title").textContent = h.name;
$("#sub").textContent = `Lot ${h.lot} · ${h.address}, Avon, NC`;
$("#lead").innerHTML = l?.image ? `<img src="${safeUrl(l.image)}" alt="${esc(h.name)}">` : "";

const spec = (v, t) => (v ? `<div><strong>${esc(v)}</strong>${t}</div>` : "");
$("#side").innerHTML = `
  <h3>${l ? esc(l.title) : "No rental listing"}</h3>
  <p class="meta">${l ? `Listed by ${esc(l.manager)}` : "No current listing was found on obx.deals for this house."}</p>
  <div class="specs">
    ${spec(l?.beds ?? h.countyBeds, "bedrooms")}${spec(l?.baths ?? h.countyBaths, "baths")}
    ${spec(l?.sleeps, "sleeps")}${spec(l?.feetToSound && l.feetToSound + " ft", "to the sound")}
    ${spec(h.sqft.toLocaleString("en-US"), "square feet (county)")}${spec(h.built, "built")}
  </div>
  <div class="chips">${l ? [l.pool && "Pool", l.hotTub && "Hot tub", l.pets && "Pets welcome"].filter(Boolean).map((c) => `<span class="chip">${c}</span>`).join("") : ""}</div>
  ${l ? `<p class="actions"><a class="btn" href="${safeUrl(l.url)}" target="_blank" rel="noopener">Book with ${esc(l.manager)}</a></p>` : ""}`;

if (h.weeks.length) {
  const today = new Date().toLocaleDateString("en-CA");
  $("#weeks-section").hidden = false;
  $("#weeks-title").textContent = `${data.year} availability`;
  $("#weeks").innerHTML = h.weeks.filter((w) => w.week >= today).map((w) =>
    `<div class="week ${w.open ? "open" : ""} ${w.week === EVENT_WEEK ? "event-week" : ""}" title="${w.open ? (w.allIn ? "All-in estimate" : "Before fees") : "Not available"}"><b>${day(w.week)}</b>${w.open ? (w.rate ? money(w.rate) : "Ask") : "Booked"}</div>`).join("");
}

const review = (r) => `<article class="review"><header>${stars(Math.max(0, Math.min(5, r.rating || 0)))}<span class="meta">${esc(r.who)}${r.date ? " · " + esc(r.date) : ""}</span></header>
  ${r.text ? `<p>${esc(r.text)}</p>` : ""}<span class="meta">via ${esc(r.source)}</span></article>`;

// Only what the owner has published.
function showReviews(shared) {
  const list = [...shared].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  $("#reviews").innerHTML = list.length
    ? `<p class="meta">${list.length} shared by the owner, who chooses which to show.</p>` + list.map(review).join("")
    : `<p class="meta">No reviews shared yet. Own this house? <a href="owners.html">Bring yours in.</a></p>`;
}

showReviews([]);
try {
  const { photos, reviews: shared } = await ownerContent(h.address);
  showReviews(shared);
  if (photos.length) {
    $("#photos-section").hidden = false;
    $("#photos").innerHTML = photos.map((p) => `<figure><img src="${safeUrl(p.src)}" alt="${esc(p.caption || h.name)}" loading="lazy">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</figure>`).join("");
  }
} catch (e) {
  console.warn("Owner content unavailable", e); // the listing still works without it
}
