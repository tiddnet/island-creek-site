import { PORTAL } from "./config.js";

export const $ = (s, el = document) => el.querySelector(s);

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Only http(s) links and inline JPEGs may reach src/href. */
export const safeUrl = (u) => (/^(https?:\/\/|data:image\/jpeg;base64,)/.test(u || "") ? esc(u) : "");

export const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

export const day = (iso, opts = { month: "short", day: "numeric" }) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-US", opts);

export const EVENT_WEEK = "2027-10-23";

export async function loadData() {
  const r = await fetch("data/houses.json");
  if (!r.ok) throw new Error("Could not load house data");
  return r.json();
}

export const stars = (n) => `<span class="stars" role="img" aria-label="${n} of 5 stars">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>`;

export function nav() {
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<nav class="nav" id="nav"><div class="wrap">
      <a class="brand" href="index.html">Island <b>Creek</b></a>
      <a class="hide-s" href="index.html#wind">Wind</a>
      <a class="hide-s" href="index.html#water">The water</a>
      <a href="index.html#houses">Houses</a>
      <a class="hide-s" href="index.html#event">OBX Wind</a>
      <a class="hide-s" href="${PORTAL}">HOA portal</a>
      <a class="btn" href="owners.html">Owners</a>
    </div></nav>`,
  );
  const el = $("#nav");
  const solid = () => el.classList.toggle("solid", scrollY > 40 || !$(".hero"));
  addEventListener("scroll", solid, { passive: true });
  solid();
}

export function footer(data) {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<footer><div class="wrap">
      <p><b>Island Creek</b>, Avon, Hatteras Island, North Carolina.</p>
      <p>Listing details, photos and rates come from each property manager via
      <a href="https://obx.deals">obx.deals</a>, last synced ${esc(day(data.synced, { month: "long", day: "numeric", year: "numeric" }))}.
      Confirm price and availability with the manager before booking.</p>
    </div></footer>`,
  );
}
