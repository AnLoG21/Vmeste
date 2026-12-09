(() => {
  if (!document.querySelector(".article-page") || document.body.classList.contains("blog-index-body")) {
    return;
  }

  document.body.classList.add("article-body");

  const bar = document.createElement("div");
  bar.className = "article-progress";
  bar.setAttribute("aria-hidden", "true");
  const fill = document.createElement("span");
  bar.appendChild(fill);
  document.body.prepend(bar);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const onScroll = () => {
    const el = document.documentElement;
    const max = el.scrollHeight - el.clientHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
    fill.style.transform = `scaleX(${p})`;
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.12 }
    );
    document
      .querySelectorAll(".article-page h2, .article-page .article-figure, .article-page .article-cta")
      .forEach((node) => {
        node.classList.add("article-reveal");
        io.observe(node);
      });
  }

  const nav = document.querySelector(".article-topnav");
  if (nav && !nav.dataset.polished) {
    nav.dataset.polished = "1";
    nav.innerHTML = [
      ['/#demo', 'Демо'],
      ['/#pricing', 'Тарифы'],
      ['/businesses', 'Сферы'],
      ['/blog', 'Статьи'],
      ['/?register=1&from=blog-article', 'Создать организацию', true],
    ]
      .map(([href, label, cta]) =>
        cta
          ? `<a class="is-cta" href="${href}">${label}</a>`
          : `<a href="${href}"${href === "/blog" ? ' aria-current="page"' : ""}>${label}</a>`
      )
      .join("");
  }
})();
