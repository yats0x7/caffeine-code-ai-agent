const REPO_URL = "https://github.com/yats0x7/caffeine-code-ai-agent";

// wake the app early, it sleeps on the free plan
fetch("https://office-hours-caffeine.onrender.com/api/config", { mode: "no-cors", keepalive: true }).catch(() => {});

document.querySelectorAll("[data-repo]").forEach((a) => (a.href = REPO_URL));
document.querySelectorAll("[data-repo-readme]").forEach((a) => (a.href = REPO_URL + "#run-it"));

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const desktop = matchMedia("(min-width: 901px)");

/* Prof. Mug's clip, and the raise-hand chip that pauses him */
const prof = document.getElementById("prof");
const hand = document.getElementById("chip-hand");
const handRead = document.getElementById("hand-read");
const line = document.getElementById("notice-line");
const lineText = line.textContent;
if (reduced) document.querySelectorAll("video").forEach((v) => v.pause());

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
hand.addEventListener("click", () => {
  const up = hand.getAttribute("aria-pressed") !== "true";
  hand.setAttribute("aria-pressed", String(up));
  if (up) {
    prof.pause();
    handRead.textContent = "Paused " + clock(prof.currentTime);
    line.textContent = "Yes? Go ahead, ask me.";
  } else {
    if (!reduced) prof.play().catch(() => {});
    handRead.textContent = "Teaching";
    line.textContent = "Back to the lesson.";
    setTimeout(() => {
      if (hand.getAttribute("aria-pressed") !== "true") line.textContent = lineText;
    }, 2600);
  }
});

/* captions */
const cc = document.getElementById("chip-cc");
const caption = document.getElementById("hero-caption");
cc.addEventListener("click", () => {
  const on = cc.getAttribute("aria-checked") !== "true";
  cc.setAttribute("aria-checked", String(on));
  caption.hidden = !on;
});

/* the door: opens as you scroll past it, or with its switch */
const door = document.getElementById("door");
const doorChip = document.getElementById("chip-door");
const doorRead = document.getElementById("door-read");
const hero = document.querySelector(".hero");
let forced = null;

function setOpen(v) {
  door.style.setProperty("--open", v.toFixed(3));
  const open = v > 0.5;
  doorChip.setAttribute("aria-checked", String(open));
  doorRead.textContent = open ? "Open" : "Closed";
}
function onScroll() {
  if (forced !== null || reduced || !desktop.matches) return;
  const run = hero.offsetHeight - innerHeight;
  const p = Math.min(1, Math.max(0, (scrollY - run * 0.08) / (run * 0.8)));
  setOpen(p);
}
doorChip.addEventListener("click", () => {
  const open = doorChip.getAttribute("aria-checked") !== "true";
  forced = open ? 1 : 0;
  door.classList.add("is-snapping");
  setOpen(forced);
  setTimeout(() => door.classList.remove("is-snapping"), 1150);
});
addEventListener("scroll", () => {
  if (forced !== null && Math.abs(scrollY - lastY) > 160) forced = null;
  requestAnimationFrame(onScroll);
}, { passive: true });
let lastY = scrollY;
doorChip.addEventListener("click", () => (lastY = scrollY));
desktop.addEventListener("change", () => setOpen(0));
document.querySelector(".room").addEventListener("click", () => {
  if (doorChip.getAttribute("aria-checked") === "true") doorChip.click();
});
onScroll();

/* one frame, three distances */
const zoom = document.querySelector(".zoom");
const marks = zoom.querySelectorAll("[data-stage]");
const zio = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) zoom.dataset.stage = e.target.dataset.stage;
}, { rootMargin: "-45% 0px -45% 0px" });
marks.forEach((m) => zio.observe(m));

/* the board: one kind lit at a time, with the real crop beside it */
const kinds = [...document.querySelectorAll(".board__runon [data-kind]")];
const shown = kinds.filter((k) => k.dataset.kind);
const imgs = document.querySelectorAll(".board__paper img");
const cap = document.getElementById("board-cap");
const names = { points: "points", formula: "a formula", graph: "a graph", flow: "a flow", table: "a table", quote: "a quote, with its page", example: "a worked example", check: "a check question, answered" };
let at = 2;
let held = false;
function light(i) {
  at = i;
  const k = shown[i].dataset.kind;
  kinds.forEach((el) => el.classList.toggle("is-lit", el === shown[i]));
  imgs.forEach((img) => img.classList.toggle("is-on", img.dataset.show === k));
  cap.textContent = "From the searching lesson: " + names[k] + ".";
}
shown.forEach((el, i) => {
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  const pick = () => { held = true; light(i); };
  el.addEventListener("click", pick);
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
});
light(at);
const board = document.querySelector(".board");
let timer = null;
new IntersectionObserver(([e]) => {
  clearInterval(timer);
  if (e.isIntersecting && !reduced) timer = setInterval(() => { if (!held) light((at + 1) % shown.length); }, 2000);
}).observe(board);

/* section parts arrive once */
const rio = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); rio.unobserve(e.target); }
}, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
document.querySelectorAll("[data-reveal]").forEach((el) => rio.observe(el));
