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
    capture.src = next.src;
    capture.alt = button.dataset.alt;
    if (!motion.matches) {
      capture.animate([{ opacity: 0.3 }, { opacity: 1 }], {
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
