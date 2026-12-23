const $ = id => document.getElementById(id);
const sea = $("sea");
const NS = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}) => {
  const e = document.createElementNS(NS, name);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
  return e;
};

// If pulotong.jpg is missing, hide the broken image so the pirate flag shows.
const probe = new Image();
probe.onerror = () => $("captainPhoto").remove();
probe.src = "pulotong.png";

// ---------- Speech bubble ----------
const shouts = [
  "Hoy! Sino kumuha ng ulam ko?!",
  "Sa wakas, may handa na!",
  "Limang minuto na lang, Kapitan!",
  "Kanino ang plato na yan? Hindi akin!",
  "Ayoko maghugas, maglalayag na ako!",
  "Isang barko, isang ulam, isang pangarap.",
  "Pak! Ganern!"
];
let shoutIndex = 0;
const say = text => { $("bubbleText").textContent = text; };
function nextShout() {
  shoutIndex = (shoutIndex + 1) % shouts.length;
  say(shouts[shoutIndex]);
}
$("speech").addEventListener("click", nextShout);
$("speech").addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); nextShout(); }
});
$("captain").addEventListener("click", nextShout);

// ---------- Aiming game: hit the gift with the cannon ----------
const MUZZLE = { x: 514, y: 338 };   // where the barrel is mounted (scene units)
const BARREL = 29;                    // barrel length in scene units
const WATER_Y = 423;                  // ball splashes when it falls to here
const G = 400;                        // gravity
const SPEED = 4;                      // launch speed per power point
const HIT_RADIUS = 38;
const fx = $("fx"), dots = $("aimDots");
let gift = { x: 680, y: 393 };        // centre of the gift
let shots = 0, flying = false, won = false;

const angle = () => 45;   // fixed angle, only the power changes
const power = () => Number($("power").value);

function startVelocity() {
  const a = angle() * Math.PI / 180;
  return { vx: power() * SPEED * Math.cos(a), vy: power() * SPEED * Math.sin(a), a };
}
function tip() {
  const { a } = startVelocity();
  return { x: MUZZLE.x + BARREL * Math.cos(a), y: MUZZLE.y - BARREL * Math.sin(a) };
}
function pointAt(t) {
  const { vx, vy } = startVelocity(), s = tip();
  return { x: s.x + vx * t, y: s.y - vy * t + 0.5 * G * t * t };
}
function landingTime() {
  const { vy } = startVelocity(), s = tip();
  const c = s.y - WATER_Y;                 // negative: muzzle is above water
  return (vy + Math.sqrt(vy * vy - 2 * G * c)) / G;
}

// Barrel direction and a short dotted preview of the first part of the shot
function updateAim() {
  $("powerOut").textContent = power();
  $("barrel").setAttribute("transform", `rotate(${-angle()})`);
  dots.innerHTML = "";
  const T = landingTime() * 0.4;
  for (let t = 0.08; t < T; t += 0.08) {
    const p = pointAt(t);
    dots.appendChild(el("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 3.5, fill: "#fff", opacity: .85 }));
  }
}
$("power").addEventListener("input", updateAim);

// The gift glides to a new spot every 5 to 10 seconds
const GIFT_MIN = 620, GIFT_MAX = 760;
let giftTarget = 690, moveTimer = null, lastFrame = performance.now();
function setGiftX(x) {
  gift.x = x;
  $("gift").setAttribute("transform", `translate(${x.toFixed(1)} 408)`);
}
function randomGiftX() {
  let x;
  do { x = GIFT_MIN + Math.random() * (GIFT_MAX - GIFT_MIN); } while (Math.abs(x - gift.x) < 50);
  return x;
}
function scheduleMove() {
  clearTimeout(moveTimer);
  moveTimer = setTimeout(() => {
    if (!won) {
      giftTarget = randomGiftX();
      if (!flying) say("Lumipat ang regalo! Puntiryahin ulit 🎁");
    }
    scheduleMove();
  }, 5000 + Math.random() * 5000);
}
(function glide(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  const d = giftTarget - gift.x;
  if (!won && Math.abs(d) > 0.5) setGiftX(gift.x + Math.sign(d) * Math.min(Math.abs(d), 140 * dt));
  requestAnimationFrame(glide);
})(performance.now());
function placeGift() {
  giftTarget = randomGiftX();
  setGiftX(giftTarget);
  scheduleMove();
}

function splash(x, y) {
  const g = el("g", { transform: `translate(${x} ${y})` });
  const ring = el("ellipse", { rx: 10, ry: 4, fill: "none", stroke: "#fff", "stroke-width": 3 });
  g.appendChild(ring);
  fx.appendChild(g);
  ring.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(4)" }], { duration: 600 }).onfinish = () => g.remove();
}

function burst(x, y) {
  for (let i = 0; i < 14; i++) {
    const g = el("g", { transform: `translate(${x} ${y})` });
    const c = el("circle", { r: 4, fill: ["#F6B55A", "#B3261E", "#F2F6F7", "#1F9D6B"][i % 4] });
    g.appendChild(c);
    fx.appendChild(g);
    const ang = (i / 14) * Math.PI * 2, d = 50 + Math.random() * 40;
    c.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d}px)`, opacity: 0 }], { duration: 700 }).onfinish = () => g.remove();
  }
}

function fire() {
  if (flying || won) return;
  flying = true;
  $("fire").disabled = true;
  shots += 1;
  $("shots").textContent = shots;

  const s = tip();
  const muzzleFx = el("g", { transform: `translate(${s.x} ${s.y})` });
  const flash = el("circle", { r: 14, fill: "#FFD36B" });
  const boom = el("text", { y: -16, "font-size": 28, "text-anchor": "middle", fill: "#fff", stroke: "#2B1D1A", "stroke-width": 1.5, "font-family": "Rye, serif" });
  boom.textContent = "BOOM!";
  muzzleFx.append(flash, boom);
  fx.appendChild(muzzleFx);
  flash.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(2.6)" }], { duration: 350 });
  boom.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-30px)" }], { duration: 800 }).onfinish = () => muzzleFx.remove();

  const ball = el("circle", { r: 7, fill: "#14100F", cx: s.x, cy: s.y });
  fx.appendChild(ball);
  say("Puntirya... PUTOK!");

  const t0 = performance.now();
  (function step(now) {
    const t = (now - t0) / 1000, p = pointAt(t);
    ball.setAttribute("cx", p.x);
    ball.setAttribute("cy", p.y);

    if (Math.hypot(p.x - gift.x, p.y - gift.y) < HIT_RADIUS) {
      ball.remove();
      burst(gift.x, gift.y);
      win();
      return;
    }
    if (p.y >= WATER_Y && t > 0.1) {
      ball.remove();
      splash(p.x, WATER_Y);
      say(p.x < gift.x ? "Kulang! Dagdagan ang lakas." : "Sobra! Bawasan ang lakas.");
      flying = false;
      $("fire").disabled = false;
      return;
    }
    requestAnimationFrame(step);
  })(t0);
}
$("fire").addEventListener("click", fire);

function makeSnow() {
  const snow = $("snow");
  snow.innerHTML = "";
  for (let i = 0; i < 36; i++) {
    const s = document.createElement("span");
    s.textContent = ["❄", "❅", "✨", "🎄"][i % 4];
    s.style.left = Math.random() * 100 + "%";
    s.style.fontSize = (0.9 + Math.random() * 1.2) + "rem";
    s.style.animationDuration = (3 + Math.random() * 4) + "s";
    s.style.animationDelay = (-Math.random() * 6) + "s";
    snow.appendChild(s);
  }
}

function win() {
  won = true;
  flying = false;
  $("gift").style.display = "none";
  say("Tama! Merry Christmas!");
  setTimeout(() => {
    makeSnow();
    $("panelText").textContent = `Tama sa ${shots} tira! Nabuksan ang regalo. Maligayang Pasko mula sa buong pamilya!`;
    $("panel").hidden = false;
  }, 700);
}

$("again").addEventListener("click", () => {
  won = false;
  shots = 0;
  $("shots").textContent = 0;
  $("panel").hidden = true;
  $("snow").innerHTML = "";
  $("gift").style.display = "";
  $("fire").disabled = false;
  placeGift();
  say("Isa pa! Puntiryahin ang regalo 🎁");
});

placeGift();
updateAim();
say("Puntiryahin ang regalo 🎁! Ayusin ang lakas, tapos pumutok.");

// ---------- Speed, night, fish, flag ----------
$("speed").addEventListener("click", e => {
  const on = sea.classList.toggle("fast");
  e.currentTarget.setAttribute("aria-pressed", on);
  e.currentTarget.textContent = on ? "🐢 Bagal" : "💨 Bilis";
  say(on ? "Bilisan natin! Hinahabol tayo ng hugasin!" : "Dahan-dahan lang, busog pa ako.");
});

function toggleNight() {
  const on = sea.classList.toggle("night");
  const btn = $("night");
  btn.setAttribute("aria-pressed", on);
  btn.textContent = on ? "☀️ Araw" : "🌙 Gabi";
  say(on ? "Gabi na. Oras ng midnight snack!" : "Umaga na! Almusal na!");
}
$("night").addEventListener("click", toggleNight);
$("sun").addEventListener("click", toggleNight);

$("fishBtn").addEventListener("click", () => {
  $("fish").animate([
    { transform: "translate(0px,35px) rotate(-55deg)", opacity: 1 },
    { transform: "translate(45px,-70px) rotate(0deg)", opacity: 1, offset: .5 },
    { transform: "translate(90px,35px) rotate(55deg)", opacity: 1 }
  ], { duration: 1000, easing: "ease-in-out" });
  say("Isda! Pwede nang ulam!");
});

const flagColors = ["#B3261E", "#1F6F78", "#D9A441", "#F2F6F7", "#7A3E8F"];
let flagIndex = 0;
$("flag").addEventListener("click", () => {
  flagIndex = (flagIndex + 1) % flagColors.length;
  $("flag").setAttribute("fill", flagColors[flagIndex]);
  say("Bagong watawat! Bagong kapitan!");
});

// ---------- Keep the scene above the control dock on phones ----------
const controls = document.querySelector(".controls");
function setDock() {
  document.documentElement.style.setProperty("--dock", controls.offsetHeight + "px");
}
setDock();
window.addEventListener("resize", setDock);
window.addEventListener("orientationchange", setDock);