/* PHOTOS
   Put them in the "assets" folder with exactly these names. Missing ones are skipped.
     chalet.jpg                             replaces the painting on the card
     photo-1.jpg, photo-2.jpg, photo-3.jpg  appear under the letter            */
const CARD_PHOTO = "assets/chalet.jpg";
const PHOTOS = ["assets/photo-1.jpg", "assets/photo-2.jpg", "assets/photo-3.jpg"];

const $ = (id) => document.getElementById(id);
const stage = $("stage"), envelope = $("envelope"), inside = $("inside"), card = $("card");
const music = $("music"), sound = $("sound"), photos = $("photos");
const slot = envelope.querySelector(".slot");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((done) => setTimeout(done, calm ? Math.min(ms, 60) : ms));

/* ---------- Photographs ---------- */
function load(src) {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}
load(CARD_PHOTO).then((img) => {
  if (!img) return;
  const picture = $("cardPicture");
  card.classList.add("has-photo"); // shows the whole photograph instead of the painting
  picture.width = img.naturalWidth;
  picture.height = img.naturalHeight;
  picture.src = img.src;
  picture.hidden = false;
  picture.alt = "Our Christmas photograph";
});
Promise.all(PHOTOS.map(load)).then((found) => {
  found.filter(Boolean).forEach((img) => {
    img.alt = "Family photograph";
    photos.append(img);
    photos.hidden = false;
  });
});

/* ---------- Music ---------- */
function showSound() {
  sound.setAttribute("aria-pressed", String(!music.paused));
}
music.volume = 0.8;
music.addEventListener("play", showSound);
music.addEventListener("pause", showSound);
sound.addEventListener("click", () => (music.paused ? music.play().catch(showSound) : music.pause()));

// Pause when the reader leaves the page, and carry on when they come back
let resume = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { resume = !music.paused; music.pause(); }
  else if (resume) music.play().catch(showSound);
});

/* ---------- Opening the envelope ---------- */
let opened = false;
envelope.addEventListener("click", async () => {
  if (opened) return;
  opened = true;

  // Phones only allow sound that starts directly from a tap
  music.play().catch(showSound);
  sound.hidden = false;

  const copy = card.cloneNode(true);
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  copy.setAttribute("aria-hidden", "true");
  slot.replaceChildren(copy);

  stage.classList.add("untied");
  await wait(850);
  stage.classList.add("flap-open");
  await wait(950);

  // Lift the card until its lower edge clears the envelope
  const box = envelope.getBoundingClientRect();
  const cardBox = copy.getBoundingClientRect();
  stage.style.setProperty("--rise", `${box.top + box.height * 0.04 - cardBox.bottom}px`);
  stage.style.setProperty("--drop", `${Math.max(0, innerHeight * 0.66 - box.top)}px`);
  stage.classList.add("rising");
  await wait(1700);

  // Hand over from the copy in the envelope to the real card, starting in the same place
  const from = copy.getBoundingClientRect();
  inside.hidden = false;
  scrollTo(0, 0);
  const to = card.getBoundingClientRect();
  slot.replaceChildren();
  stage.classList.add("leaving");
  if (!calm) {
    card.animate(
      [
        { transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` },
        { transformOrigin: "0 0", transform: "none" },
      ],
      { duration: 1100, easing: "cubic-bezier(.3, 0, .2, 1)" }
    );
  }
  await wait(900);
  document.querySelectorAll(".reveal").forEach((el) => watcher.observe(el));
  stage.hidden = true;
});

const watcher = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("shown");
    watcher.unobserve(e.target);
  });
}, { threshold: 0.05 });

$("replay").addEventListener("click", () => {
  music.pause();
  music.currentTime = 0;
  sound.hidden = true;
  inside.hidden = true;
  document.querySelectorAll(".reveal").forEach((el) => el.classList.remove("shown"));
  stage.className = "";
  stage.hidden = false;
  scrollTo(0, 0);
  opened = false;
  envelope.focus({ preventScroll: true });
});

/* ---------- Snow ---------- */
if (!calm) {
  const canvas = $("snow"), ctx = canvas.getContext("2d");
  let w, h, flakes = [];
  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * ratio; canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(170, Math.round((w * h) / 3800));
    while (flakes.length < count) {
      const depth = Math.random();
      flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 0.7 + depth * depth * 2.6, v: 14 + depth * 30, a: 0.6 + depth * 0.4, p: Math.random() * 6.3 });
    }
    flakes.length = count;
  };
  size();
  addEventListener("resize", size);
  let last = performance.now();
  const draw = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    for (const f of flakes) {
      f.y += f.v * dt;
      f.x += Math.sin(now / 1900 + f.p) * 9 * dt;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
