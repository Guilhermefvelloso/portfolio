const root = document.documentElement;
const theme = document.querySelector("#theme");
const system = matchMedia("(prefers-color-scheme: dark)");
function syncTheme() {
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : system.matches;
  theme.dataset.dark = dark;
  theme.setAttribute(
    "aria-label",
    dark ? "Ativar tema claro" : "Ativar tema escuro",
  );
}
syncTheme();
system.addEventListener("change", syncTheme);
theme.addEventListener("click", () => {
  root.dataset.theme = theme.dataset.dark === "true" ? "light" : "dark";
  try {
    localStorage.setItem("gv-theme", root.dataset.theme);
  } catch {}
  syncTheme();
});
const nav = document.querySelector("#nav");
const menu = document.querySelector("#hamb");
function setMenu(open) {
  menu.setAttribute("aria-expanded", open);
  menu.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () =>
  setMenu(menu.getAttribute("aria-expanded") !== "true"),
);
nav.addEventListener("click", (e) => {
  const link = e.target.closest("a");
  if (!link) return;
  setMenu(false);
  const heading = document.querySelector(link.hash).querySelector("h1,h2");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("header")) setMenu(false);
});
const links = [...nav.querySelectorAll("a")];
const sections = links.map((link) => document.querySelector(link.hash));
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const hero = document.querySelector(".hero");
const model = document.querySelector(".model");
let scheduled = false;
function markSection() {
  if (!motion.matches && scrollY <= hero.offsetHeight + innerHeight) {
    model.style.setProperty("--shift", Math.min(24, scrollY * 0.07) + "px");
  }
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= innerHeight * 0.4) index = i;
  });
  if (
    Math.ceil(scrollY + innerHeight) >=
    document.documentElement.scrollHeight - 2
  )
    index = sections.length - 1;
  links.forEach((link, i) => {
    if (i === index) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  scheduled = false;
}
function scheduleMark() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(markSection);
  }
}
addEventListener("scroll", scheduleMark, { passive: true });
addEventListener("resize", scheduleMark);
markSection();
document.querySelectorAll(".preview").forEach((button) => {
  button.addEventListener("click", () => {
    const end = button.getAttribute("aria-pressed") !== "true";
    button.dataset.pan = end ? "end" : "start";
    button.setAttribute("aria-pressed", end);
  });
  function reset() {
    delete button.dataset.pan;
    button.setAttribute("aria-pressed", "false");
  }
  button.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") reset();
  });
  button.addEventListener("blur", reset);
});
document.querySelector("#copy").addEventListener("click", async () => {
  const email = "guilhermefrvelloso@gmail.com";
  const feedback = document.querySelector("#feedback");
  try {
    await navigator.clipboard.writeText(email);
    feedback.textContent = "E-mail copiado";
    document.querySelector("#copy").classList.add("copied");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector(".email a"));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent =
      "E-mail selecionado. Use o comando Copiar do dispositivo.";
  }
});
const gallery = document.querySelector(".gallery");
const frames = gallery.querySelectorAll("[data-frame]");
const preview = gallery.querySelector(".preview");
const capture = preview.querySelector("img");
let requestedFrame = 0;
frames.forEach((button) => {
  button.addEventListener("click", async () => {
    const request = ++requestedFrame;
    if (button.getAttribute("aria-pressed") === "true") return;
    const next = new Image();
    next.src = "assets/" + button.dataset.frame + ".webp";
    try {
      await next.decode();
    } catch {
      return;
    }
    if (request !== requestedFrame) return;
    const controls = Array.from(frames);
    const forward = controls.indexOf(button) > controls.findIndex(item => item.getAttribute("aria-pressed") === "true");
    preview.querySelector(".previous-frame")?.remove();
    if (!motion.matches) {
      const previous = capture.cloneNode();
      previous.className = "previous-frame";
      previous.alt = "";
      previous.style.objectPosition = getComputedStyle(capture).objectPosition;
      capture.after(previous);
      const fade = previous.animate([
        {clipPath:"inset(0)", transform:"scale(1)"},
        {clipPath:forward ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)",
          transform:"scale(1.045)",opacity:.72}
      ], {duration:460,easing:"cubic-bezier(.32,.02,.18,1)",fill:"forwards"});
      fade.onfinish = () => previous.remove();
    }
    capture.src = next.src;
    capture.alt = button.dataset.alt;
    if (!motion.matches) {
      capture.animate([{ opacity:.6, transform:forward ? "translateX(4%)" : "translateX(-4%)" }, { opacity:1, transform:"none" }], {
        duration: 260,
        easing: "ease-out",
      });
    }
    const label = button.textContent.trim().replace(/^\d+\s*/, "");
    gallery.querySelector("#frame-name").textContent = label;
    preview.setAttribute("aria-label", "Percorrer captura: " + label);
    preview.dataset.pan = "start";
    preview.setAttribute("aria-pressed", "false");
    frames.forEach((item) =>
      item.setAttribute("aria-pressed", item === button),
    );
  });
});
gallery.querySelector(".frames").addEventListener("keydown", event => {
  const direction = {ArrowLeft:-1, ArrowRight:1}[event.key];
  if (!direction || !event.target.matches("[data-frame]")) return;
  event.preventDefault();
  const index = Array.from(frames).indexOf(event.target);
  const next = frames[(index + direction + frames.length) % frames.length];
  next.focus(); next.click();
});
preview.addEventListener("pointerenter", () => delete preview.dataset.pan);
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("entered");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.08 },
  );
  document
    .querySelectorAll(
      ".block h2,.statement,.group,.project-text,.gallery,.contact-links",
    )
    .forEach((el) => observer.observe(el));
}
root.classList.add("js");

const plate = model.parentElement;
const spotlight = document.createElement("div");
spotlight.className = "cursor-light";
spotlight.setAttribute("aria-hidden", "true");
document.body.append(spotlight);

const surfaces = ".plate,.group li,.preview,.btn,.social a,.text-link,nav a,#theme,#copy,.frames button";
let activeSurface, drag, pointerFrame, pointer;
const clampAxis = value => Math.max(-1, Math.min(1, value));

function releaseSurface() {
  if (!activeSurface) return;
  for (const key of ["--px", "--py"]) activeSurface.style.removeProperty(key);
  activeSurface = null;
}
let litCards = new Set(), litSection;
function updateField(target, x, y) {
  const section = target?.closest(".hero, .contact");
  if (litSection !== section && litSection) {
    litSection.style.removeProperty("--field-x");
    litSection.style.removeProperty("--field-y");
  }
  litSection = section;
  if (section) {
    const box = section.getBoundingClientRect();
    section.style.setProperty("--field-x", ((x-box.left)/box.width-.5).toFixed(3));
    section.style.setProperty("--field-y", ((y-box.top)/box.height-.5).toFixed(3));
  }
  const row = target?.closest(".group ul");
  const next = new Set();
  // Only measure the current category, before writing styles.
  const field = Array.from(row?.children || [], card => {
    const box = card.getBoundingClientRect();
    const distance = Math.hypot(x-box.left-box.width/2, y-box.top-box.height/2);
    return [card, Math.max(0,1-distance/(box.width*1.85))];
  });
  for (const [card, intensity] of field) {
    if (!intensity) continue;
    next.add(card);
    card.style.setProperty("--near", intensity.toFixed(3));
  }
  for (const card of litCards) if (!next.has(card)) card.style.removeProperty("--near");
  litCards = next;
}
function drawPointer() {
  pointerFrame = 0;
  if (!pointer || motion.matches) return;
  const {clientX, clientY, target, pointerType} = pointer;
  if (pointerType === "mouse") {
    updateField(target, clientX, clientY);
    spotlight.style.transform = `translate3d(${clientX}px,${clientY}px,0)`;
    spotlight.classList.add("lit");
  }
  const surface = drag ? plate : target.closest(surfaces);
  if (surface !== activeSurface) releaseSurface();
  if (!surface) return;
  activeSurface = surface;
  const rect = surface.getBoundingClientRect();
  const x = drag ? (clientX - drag.x) / (rect.width * .32) : (clientX - rect.left) * 2 / rect.width - 1;
  const y = drag ? (clientY - drag.y) / (rect.height * .32) : (clientY - rect.top) * 2 / rect.height - 1;
  surface.style.setProperty("--px", clampAxis(x).toFixed(3));
  surface.style.setProperty("--py", clampAxis(y).toFixed(3));
}
function trackPointer(event) {
  if (motion.matches || (drag && drag.id !== event.pointerId) || (event.pointerType !== "mouse" && !drag)) return;
  pointer = event;
  if (!pointerFrame) pointerFrame = requestAnimationFrame(drawPointer);
}
function clearPointer() {
  pointer = null;
  updateField(null,0,0);
  spotlight.classList.remove("lit");
  releaseSurface();
}
document.addEventListener("pointermove", trackPointer, {passive:true});
document.documentElement.addEventListener("pointerleave", () => { if (!drag) clearPointer(); });
plate.addEventListener("dragstart", event => event.preventDefault());
plate.addEventListener("pointerdown", event => {
  if (motion.matches || !event.isPrimary || event.button !== 0) return;
  drag = {id:event.pointerId, x:event.clientX, y:event.clientY};
  plate.setPointerCapture(event.pointerId);
  plate.classList.add("dragging");
  trackPointer(event);
});
function finishDrag() {
  if (drag && plate.hasPointerCapture(drag.id)) plate.releasePointerCapture(drag.id);
  drag = null;
  plate.classList.remove("dragging");
  clearPointer();
}
plate.addEventListener("lostpointercapture", finishDrag);
window.addEventListener("blur", finishDrag);
motion.addEventListener("change", finishDrag);
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    model.querySelector("img").style.animationPlayState = entry.isIntersecting ? "running" : "paused";
  }).observe(plate);
  new IntersectionObserver(([entry]) => entry.target.classList.toggle("in-view",entry.isIntersecting)).observe(document.querySelector(".contact"));
}

for (const control of document.querySelectorAll("nav a,.btn,.text-link")) {
  for (const node of [...control.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
    const label = document.createElement("span");
    label.className = "magnetic-label";
    node.replaceWith(label);
    label.append(node);
  }
}
