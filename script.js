const root = document.documentElement;
const theme = document.querySelector("#theme");
const system = matchMedia("(prefers-color-scheme: dark)");
function localText(portuguese, english) {
  return root.lang.startsWith("en") ? english : portuguese;
}
function syncTheme() {
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : system.matches;
  theme.dataset.dark = dark;
  theme.setAttribute(
    "aria-label",
    dark ? localText("Ativar tema claro", "Switch to light theme") : localText("Ativar tema escuro", "Switch to dark theme"),
  );
}
syncTheme();
system.addEventListener("change", syncTheme);
function toggleTheme() {
  root.dataset.theme = theme.dataset.dark === "true" ? "light" : "dark";
  try {
    localStorage.setItem("gv-theme", root.dataset.theme);
  } catch {}
  syncTheme();
}
let changingTheme = false;
theme.addEventListener("click", () => {
  if (changingTheme) return;
  if (motion.matches || !document.startViewTransition) {
    toggleTheme();
    return;
  }
  const rect = theme.getBoundingClientRect();
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y));
  root.style.setProperty("--theme-origin", x+"px "+y+"px");
  root.style.setProperty("--theme-radius", Math.ceil(radius)+"px");
  root.classList.add("switching-theme");
  changingTheme = true;
  const transition = document.startViewTransition(toggleTheme);
  transition.finished.finally(() => {
    changingTheme = false;
    root.classList.remove("switching-theme");
  });
});
const nav = document.querySelector("#nav");
const menu = document.querySelector("#hamb");
function setMenu(open) {
  menu.setAttribute("aria-expanded", open);
  menu.setAttribute("aria-label", open ? localText("Fechar menu", "Close menu") : localText("Abrir menu", "Open menu"));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () =>
  setMenu(menu.getAttribute("aria-expanded") !== "true"),
);
nav.addEventListener("click", (e) => {
  const link = e.target.closest("a");
  if (!link) return;
  setMenu(false);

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
const topLink = document.querySelector("#back-top");
let scheduled = false;
function markSection() {
  topLink.hidden = scrollY < innerHeight * .8;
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
    feedback.textContent = localText("E-mail copiado", "Email copied");
    document.querySelector("#copy").classList.add("copied");
  } catch {
    document.querySelector("#copy").classList.remove("copied");
    const range = document.createRange();
    range.selectNodeContents(document.querySelector(".email a"));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent =
      localText("E-mail selecionado. Use o comando Copiar do dispositivo.", "Email selected. Use your device’s Copy command.");
  }
});
function frameLabel(button) {
  return button.textContent.trim().replace(/^\d+\s*/, "");
}
document.addEventListener("portfolio:languagechange", () => {
  syncTheme();
  setMenu(menu.getAttribute("aria-expanded") === "true");
  const feedback = document.querySelector("#feedback");
  if (feedback.textContent) {
    feedback.textContent = document.querySelector("#copy").classList.contains("copied")
      ? localText("E-mail copiado", "Email copied")
      : localText("E-mail selecionado. Use o comando Copiar do dispositivo.", "Email selected. Use your device’s Copy command.");
  }
  scheduleMark();
});
const viewer = document.querySelector("#capture-viewer");
for (const gallery of document.querySelectorAll(".gallery")) {
  const frames = [...gallery.querySelectorAll("[data-frame]")];
  const preview = gallery.querySelector(".preview");
  const capture = preview.querySelector("img");
  function syncCaptureLabel(button) {
    const label = frameLabel(button);
    capture.alt = button.dataset.alt;
    gallery.querySelector(".frame-name").textContent = label;
    preview.setAttribute("aria-label", localText("Percorrer captura: ", "Pan screenshot: ") + label);
  }

  function refreshLabel() {
    syncCaptureLabel(frames.find(button => button.getAttribute("aria-pressed") === "true"));
  }
  document.addEventListener("portfolio:languagechange", refreshLabel);
  refreshLabel();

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
      const forward = frames.indexOf(button) > frames.findIndex(item => item.getAttribute("aria-pressed") === "true");
      preview.querySelector(".previous-frame")?.remove();
      if (!motion.matches) {
        const previous = capture.cloneNode();
        previous.className = "previous-frame";
        previous.removeAttribute("data-copy");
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
      if (!motion.matches) {
        capture.animate([{ opacity:.6, transform:forward ? "translateX(4%)" : "translateX(-4%)" }, { opacity:1, transform:"none" }], {
          duration: 260,
          easing: "ease-out",
        });
      }
      syncCaptureLabel(button);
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
    const index = frames.indexOf(event.target);
    const next = frames[(index + direction + frames.length) % frames.length];
    next.focus(); next.click();
  });
  preview.addEventListener("pointerenter", () => delete preview.dataset.pan);

  const expand = gallery.querySelector(".expand-gallery");
  if (typeof viewer.showModal === "function") {
    expand.hidden = false;
    expand.addEventListener("click", () => openViewer(gallery, frames, expand));
  }
}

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


// Bind the shared dialog to the selected gallery for the duration of this visit.
function openViewer(gallery, frames, expand) {
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  viewer.querySelector("#viewer-title").textContent = gallery.querySelector(".framebar span").textContent;
  const pane = viewer.querySelector(".viewer-image");
  const fullImage = pane.querySelector("img");
  const zoom = viewer.querySelector("#viewer-zoom");
  let current = 0;

  function showFrame(index) {
    current = (index + frames.length) % frames.length;
    const button = frames[current];
    fullImage.src = "assets/" + button.dataset.frame + ".webp";
    fullImage.alt = button.dataset.alt;
    const label = frameLabel(button);
    viewer.querySelector("#viewer-status").textContent = (current+1)+" / "+frames.length+" · "+label;
    pane.classList.remove("zoomed");
    zoom.setAttribute("aria-pressed","false");
    pane.scrollTop = pane.scrollLeft = 0;
  }
  document.addEventListener("portfolio:languagechange", () => showFrame(current), options);
  showFrame(frames.findIndex(button => button.getAttribute("aria-pressed") === "true"));
  viewer.showModal();
  zoom.addEventListener("click", () => zoom.setAttribute("aria-pressed",pane.classList.toggle("zoomed")), options);
  viewer.querySelector("#viewer-close").addEventListener("click", () => viewer.close(), options);
  viewer.querySelector("#viewer-prev").addEventListener("click", () => showFrame(current-1), options);
  viewer.querySelector("#viewer-next").addEventListener("click", () => showFrame(current+1), options);
  viewer.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    showFrame(current + (event.key === "ArrowRight" ? 1 : -1));
  }, options);
  viewer.addEventListener("close", () => {
    listeners.abort();
    frames[current].click();
    expand.focus({preventScroll:true});
  }, options);
}
