import { $, esc, safeUrl, money, day, nav, footer, loadData, EVENT_WEEK } from "./common.js";

nav();
const data = await loadData();
footer(data);
const today = new Date().toLocaleDateString("en-CA");
const openWeeks = (h) => h.weeks.filter((w) => w.open && w.week >= today);
const weekOf = (h, iso) => h.weeks.find((w) => w.week === iso);

const listed = data.houses.filter((h) => h.listing);
$("#stats").innerHTML = [
  [data.houses.length, "houses on the creek"],
  [listed.length, "with a current listing"],
  [listed.reduce((n, h) => n + openWeeks(h).length, 0), `open house-weeks in ${data.year}`],
  [data.houses.filter((h) => weekOf(h, EVENT_WEEK)?.open).length, "open for OBX-WIND week"],
].map(([n, t]) => `<div><strong>${n}</strong><span>${t}</span></div>`).join("");

const weekSelect = $("#f-week");
const allWeeks = [...new Set(data.houses.flatMap((h) => h.weeks.map((w) => w.week)))].sort().filter((w) => w >= today);
weekSelect.insertAdjacentHTML("beforeend", allWeeks.map((w) => `<option value="${w}">${day(w)}</option>`).join(""));

function card(h, week) {
  const l = h.listing;
  const w = week && weekOf(h, week);
  const open = openWeeks(h);
  const rates = open.map((x) => x.rate).filter(Boolean);
  let price;
  if (w?.open && w.rate) price = `${money(w.rate)} <span>${w.allIn ? "all-in estimate" : "before fees"}, week of ${day(week)}</span>`;
  else if (rates.length) price = `from ${money(Math.min(...rates))} <span>a week · ${open.length} open weeks</span>`;
  else price = `<span>${l ? `No open ${data.year} weeks listed` : "No rental listing found"}</span>`;
  const chips = l ? [l.pool && "Pool", l.hotTub && "Hot tub", l.pets && "Pets", l.feetToSound && `${l.feetToSound} ft to sound`].filter(Boolean) : [];
  return `<a class="card" href="house.html?lot=${h.lot}">
    <div class="photo">${l?.image ? `<img src="${safeUrl(l.image)}" alt="${esc(h.name)}" loading="lazy">` : ""}<span class="tag">Lot ${h.lot}</span></div>
    <div class="card-body">
      <h3>${esc(h.name)}</h3>
      <div class="meta">${l?.beds ?? h.countyBeds} bedrooms · ${l?.baths ?? h.countyBaths} baths${l?.sleeps ? ` · sleeps ${l.sleeps}` : ""}${l ? ` · ${esc(l.manager)}` : ""}</div>
      <div class="chips">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div>
      <div class="price">${price}</div>
    </div></a>`;
}

function drawMap(week, shown) {
  const lats = data.houses.map((h) => h.lat), lons = data.houses.map((h) => h.lon);
  const [a, b, c, d] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const x = (lon) => 130 + ((lon - a) / (b - a)) * 800;
  const y = (lat) => 400 - ((lat - c) / (d - c)) * 340;
  $("#map").innerHTML =
    `<rect width="92" height="460" rx="12" fill="#cfe8ee"/><text transform="translate(50 300) rotate(-90)">PAMLICO SOUND</text>` +
    data.houses.map((h, i) => {
      const closed = week ? !weekOf(h, week)?.open : !shown.includes(h);
      return `<a href="house.html?lot=${h.lot}" class="${closed ? "closed" : ""}" aria-label="Lot ${h.lot}, ${esc(h.name)}">
        <circle cx="${x(h.lon)}" cy="${y(h.lat)}" r="15"/>
        <text class="num" x="${x(h.lon)}" y="${y(h.lat) + 4}" text-anchor="middle">${h.lot}</text>
        <text x="${x(h.lon)}" y="${y(h.lat) + (h.lot === 14 ? 31 : h.lot === 15 ? -22 : i % 2 ? -22 : 31)}" text-anchor="middle">${esc(h.name.replace("Island ", ""))}</text></a>`;
    }).join("");
}

function render() {
  const week = weekSelect.value, beds = +$("#f-beds").value;
  const need = ["pool", "hotTub", "pets"].filter((k) => $("#f-" + k).checked);
  const shown = data.houses.filter((h) =>
    (!week || weekOf(h, week)?.open) &&
    (!beds || (h.listing?.beds ?? h.countyBeds) === beds) &&
    need.every((k) => h.listing?.[k]));
  $("#count").textContent = `${shown.length} of ${data.houses.length} houses${week ? ` open the week of ${day(week)}` : ""}`;
  $("#grid").innerHTML = shown.map((h) => card(h, week)).join("") || `<p>No house matches. Try another week or clear a filter.</p>`;
  drawMap(week, shown);
}

document.querySelector(".filters").addEventListener("change", render);
const pickEvent = () => { weekSelect.value = EVENT_WEEK; render(); };
$("#f-event").addEventListener("click", pickEvent);
$("#event-houses").addEventListener("click", pickEvent);
const eventOpen = data.houses.filter((h) => weekOf(h, EVENT_WEEK)?.open).length;
$("#event-open").textContent = `${eventOpen} Island Creek houses showed as open for that week at the last sync.`;
render();
// Cards are built after load, so a #houses link needs a second jump.
if (location.hash) $(location.hash)?.scrollIntoView();

// ---- wind ----
const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
const sail = (mph) => mph < 10 ? "Light day: big board or foil" : mph < 15 ? "Foil, or a 7.5 to 9.5 m sail" : mph < 20 ? "About a 6.5 to 7.5 m sail"
  : mph < 25 ? "About a 5.2 to 6.2 m sail" : mph < 31 ? "About a 4.5 to 5.2 m sail" : "Small gear, experienced riders only";
// The sound lies west of Island Creek, so easterly wind blows you away from home.
const shore = (deg) => deg >= 45 && deg <= 135 ? "⚠ Offshore from the east: it blows you out into the sound."
  : deg >= 225 && deg <= 315 ? "Onshore off the sound." : "Cross-shore along the sound side.";

try {
  const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=35.369&longitude=-75.502&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m,temperature_2m&hourly=wind_speed_10m&forecast_hours=48&wind_speed_unit=mph&temperature_unit=fahrenheit&timezone=America%2FNew_York");
  if (!r.ok) throw new Error(r.status);
  const { current: c, hourly } = await r.json();
  const dir = COMPASS[Math.round(c.wind_direction_10m / 22.5) % 16];
  $("#now").innerHTML = `<div class="now">${Math.round(c.wind_speed_10m)} <small>mph ${dir} <span class="arrow" style="transform:rotate(${c.wind_direction_10m + 180}deg)">↑</span></small></div>
    <p>Gusts ${Math.round(c.wind_gusts_10m)} mph · air ${Math.round(c.temperature_2m)}°F</p>
    <h3>${sail(c.wind_speed_10m)}</h3><p class="meta">Rough guide for a 165 lb rider.</p><p>${shore(c.wind_direction_10m)}</p>`;
  const max = Math.max(30, ...hourly.wind_speed_10m);
  $("#bars").innerHTML = hourly.wind_speed_10m.map((v, i) =>
    `<i class="${v >= 25 ? "big" : v >= 15 ? "go" : ""}" style="height:${(v / max) * 100}%" title="${new Date(hourly.time[i]).toLocaleString("en-US", { weekday: "short", hour: "numeric" })}: ${Math.round(v)} mph"></i>`).join("");
  $("#axis").innerHTML = [0, 12, 24, 36, 47].map((i) => `<span>${new Date(hourly.time[i]).toLocaleString("en-US", { weekday: "short", hour: "numeric" })}</span>`).join("");
} catch {
  $("#now").innerHTML = `<p>Wind is unavailable right now. Check the <a style="color:#fff" href="https://forecast.weather.gov/MapClick.php?lat=35.369&lon=-75.502">National Weather Service forecast</a>.</p>`;
}
