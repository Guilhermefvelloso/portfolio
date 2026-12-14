// ScrollTrigger uses the native scroll position. Media contexts revert all
// inline transforms when the visitor changes their motion preference.
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const html = document.documentElement;
    html.classList.add("choreographed");
    const intro = gsap.timeline({defaults:{ease:"power3.out"}});
    intro.from("h1 .wordmask > span",{yPercent:115,rotation:4,transformOrigin:"left bottom",duration:.78,stagger:.12})
      .from(".plate",{scale:.84,rotation:-8,duration:.9},.04)
      .from(".byline, .lead, .intro .actions, .intro .social",{y:15,opacity:0,duration:.45,stagger:.065},.25);

    const passage = gsap.timeline({scrollTrigger:{trigger:".hero",start:"top top",end:"bottom top",scrub:.38}});
    passage.to(".plate",{yPercent:18,rotation:4,ease:"none"},0)
      .to("h1",{yPercent:-15,ease:"none"},0)
      .to(".hero .rail",{y:22,opacity:.28,ease:"none"},0);

    const about = document.querySelector(".about");
    gsap.from(about.querySelectorAll("p"),{y:29,clipPath:"inset(0 0 90% 0)",stagger:.13,
      duration:.85,ease:"power3.out",scrollTrigger:{trigger:about,start:"top 91%",once:true}});
    for (const rail of document.querySelectorAll(".block .rail")) {
      gsap.fromTo(rail,{"--rule":"0%"},{"--rule":"100%",ease:"none",
        scrollTrigger:{trigger:rail,start:"top 100%",end:"top 65%",scrub:true}});
    }
    for (const group of document.querySelectorAll(".group")) {
      gsap.from(group.querySelectorAll("li"),{y:38,rotationX:-37,scale:.89,opacity:.22,stagger:{each:.07,from:"start"},duration:.7,ease:"back.out(1.12)",
        clearProps:"transform,opacity",scrollTrigger:{trigger:group,start:"top 94%",once:true}});
    }
    for (const project of document.querySelectorAll(".featured")) {
      const text = project.querySelector(".project-text");
      const stage = project.querySelector(".gallery-stage");
      gsap.from(text.children, {
        y:22, stagger:.08, duration:.68, clipPath:"inset(0 0 70% 0)",
        scrollTrigger:{trigger:text, start:"top 91%", once:true}
      });
      // Measure the stationary stage so the projection never moves its own trigger.
      gsap.fromTo(stage.querySelector(".gallery"), {
        transformPerspective:2200, transformOrigin:"50% 50%",
        rotationX:7, rotationY:-3, scale:.94
      }, {
        rotationX:0, rotationY:0, scale:1, ease:"none",
        scrollTrigger:{trigger:stage, start:"top bottom", end:"top 45%", scrub:true}
      });
    }
    gsap.fromTo(".contact",{"--wash":"0%"},{"--wash":"100%",ease:"none",
      scrollTrigger:{trigger:".contact",start:"top 99%",end:"clamp(top 52%)",scrub:.3}});
    gsap.from(".contact-links a",{y:12,stagger:.1,duration:.5,
      scrollTrigger:{trigger:".contact-links",start:"top 99%",once:true}});
    gsap.from(".contact .email",{xPercent:-5,clipPath:"inset(0 45% 0 0)",duration:.85,
      scrollTrigger:{trigger:".contact .email",start:"top 99%",once:true}});
    document.fonts.ready.then(()=>ScrollTrigger.refresh());
    return () => html.classList.remove("choreographed");
  });
  // Translation replaces words inside the titles. Rebuild only those tweens.
  const revealedTitles = new WeakSet();
  let titles;
  function bindTitles(reveal = true) {
    titles = gsap.matchMedia();
    titles.add("(prefers-reduced-motion: no-preference)", () => {
      const split = [];
      const titleEvents = new AbortController();
      for (const heading of document.querySelectorAll(".block h2, .featured .project-text h3")) {
        const line = heading.querySelector(".wordmask > span") || heading;
        const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        const words = [];
        for (const node of nodes) {
          const parts = node.data.split(/(\s+)/).filter(Boolean).map(part => {
            if (!part.trim()) return document.createTextNode(part);
            const word = document.createElement("span");
            word.className = "reveal-word";
            const ink = document.createElement("span");
            ink.className = "title-ink";
            ink.textContent = part;
            word.append(ink);
            words.push(word); return word;
          });
          if (!parts.length) continue;
          node.replaceWith(...parts);
          split.push(() => parts[0].replaceWith(node));
          split.push(() => parts.slice(1).forEach(part=>part.remove()));
        }
        // Use the same opposing horizontal layers as the two lines in the hero.
        // CSS translate composes with the reveal tween's transform.
        words.forEach((word, i) => word.style.setProperty("--depth", i % 2 ? "12px" : "-8px"));
        function follow(event) {
          if (event.pointerType !== "mouse") return;
          const box = heading.getBoundingClientRect();
          const x = gsap.utils.clamp(-.5, .5, (event.clientX-box.left)/box.width-.5);
          heading.style.setProperty("--title-x", x.toFixed(3));
        }
        function rest() { heading.style.removeProperty("--title-x"); }
        const options = {passive:true, signal:titleEvents.signal};
        heading.addEventListener("pointermove", follow, options);
        heading.addEventListener("pointerleave", rest, options);
        heading.addEventListener("pointercancel", rest, options);
        window.addEventListener("blur", rest, options);
        split.push(rest);
        if (line === heading || revealedTitles.has(heading)) continue;
        if (!reveal && heading.getBoundingClientRect().top < innerHeight) {
          revealedTitles.add(heading);
          continue;
        }
        const closing = heading.closest(".contact");
        gsap.from(words,{yPercent:closing ? 130 : 105,rotation:closing ? -11 : 7,
          scale:closing ? .88 : 1,transformOrigin:"left bottom",stagger:closing ? .19 : .12,duration:closing ? 1 : .85,ease:"power3.out",
          scrollTrigger:{trigger:heading,start:"top 94%",once:true,onEnter:() => revealedTitles.add(heading)}});
      }
      return () => {
        titleEvents.abort();
        split.forEach(restore => restore());
      };
    });
  }
  bindTitles();
  document.addEventListener("portfolio:beforelanguagechange", () => titles.revert());
  document.addEventListener("portfolio:languagechange", () => {
    bindTitles(false);
    ScrollTrigger.refresh();
  });
}
