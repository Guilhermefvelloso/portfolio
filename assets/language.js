(() => {
  const switcher = document.querySelector(".language-switch");
  const choices = [...switcher.querySelectorAll("[data-language]")];
  const pages = new Map();
  const storageKey = "gv-language";
  const translatedAttributes = ["aria-label", "alt", "title", "data-alt"];
  const metaSelector = 'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]';
  let latestRequest = 0;

  function currentLanguage() {
    return document.documentElement.lang === "en" ? "en" : "pt";
  }

  function copyNodes(element) {
    // Magnetic links wrap their original text node during initialization.
    return [...element.childNodes]
      .map(node => node.classList?.contains("magnetic-label") ? node.firstChild : node)
      .filter(node => node?.nodeType === Node.TEXT_NODE && node.data.trim());
  }

  function readPage(page) {
    const labels = new Map();
    for (const element of page.querySelectorAll("[data-copy]")) {
      const attributes = translatedAttributes
        .filter(name => element.hasAttribute(name))
        .map(name => [name, element.getAttribute(name)]);
      labels.set(element.dataset.copy, {
        attributes,
        text: copyNodes(element).map(node => node.data)
      });
    }
    const metadata = new Map([...page.querySelectorAll(metaSelector)].map(meta =>
      [meta.getAttribute("property") || meta.name, meta.content]
    ));
    return {
      labels, metadata, title: page.title, lang: page.documentElement.lang,
      canonical: page.querySelector('[rel="canonical"]').getAttribute("href"),
      schema: page.querySelector('script[type="application/ld+json"]').textContent
    };
  }
  pages.set(currentLanguage(), readPage(document));

  async function getPage(link) {
    const language = link.dataset.language;
    if (!pages.has(language)) {
      const response = await fetch(link.pathname, {mode: "same-origin"});
      if (!response.ok) throw new Error("Language page unavailable");
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      if (page.documentElement.lang !== link.hreflang) throw new Error("Unexpected language");
      pages.set(language, readPage(page));
    }
    return pages.get(language);
  }

  function applyPage(page) {
    document.dispatchEvent(new Event("portfolio:beforelanguagechange"));
    for (const element of document.querySelectorAll("[data-copy]")) {
      const copy = page.labels.get(element.dataset.copy);
      if (!copy) continue;
      for (const [name, value] of copy.attributes) element.setAttribute(name, value);
      copyNodes(element).forEach((node, index) => {
        if (copy.text[index] !== undefined) node.data = copy.text[index];
      });
    }
    document.documentElement.lang = page.lang;
    document.title = page.title;
    for (const meta of document.querySelectorAll(metaSelector)) {
      meta.content = page.metadata.get(meta.getAttribute("property") || meta.name);
    }
    document.querySelector('[rel="canonical"]').href = page.canonical;
    document.querySelector('script[type="application/ld+json"]').textContent = page.schema;
    for (const link of choices) {
      if (link.hreflang === page.lang) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    document.dispatchEvent(new Event("portfolio:languagechange"));
  }

  async function select(link, navigation) {
    const request = ++latestRequest;
    const language = link.dataset.language;
    const destination = new URL(location.href);
    destination.pathname = link.pathname;
    if (language !== currentLanguage()) {
      let page;
      try {
        page = await getPage(link);
      } catch {
        if (request === latestRequest && navigation === "push") location.assign(destination);
        if (request === latestRequest && navigation === "pop") location.reload();
        return;
      }
      if (request !== latestRequest) return;
      applyPage(page);
    }
    if (navigation === "push" && location.href !== destination.href) history.pushState(null, "", destination);
    if (navigation === "restore") history.replaceState(history.state, "", destination);
    try { localStorage.setItem(storageKey, language); } catch {}
  }

  switcher.addEventListener("click", event => {
    const link = event.target.closest("[data-language]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(link, "push");
  });
  addEventListener("popstate", () => {
    const link = choices.find(choice => choice.pathname === location.pathname) || choices[0];
    select(link, "pop");
  });

  // The English URL always opens in English. The home URL honors a returning visitor’s choice.
  // A history traversal should keep its own URL even if a later page changed the preference.
  try {
    const traversal = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
    if (!traversal && currentLanguage() === "pt" && localStorage.getItem(storageKey) === "en") {
      select(choices.find(link => link.dataset.language === "en"), "restore");
    }
  } catch {}
})();
