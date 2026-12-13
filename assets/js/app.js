(() => {
  "use strict";

  const content = window.TUTORIAL_CONTENT;
  const languageButtons = document.querySelectorAll("[data-language]");
  const chapterNav = document.querySelector("[data-chapter-nav]");
  const chapterContent = document.querySelector("[data-chapter-content]");

  if (!content || !chapterNav || !chapterContent) {
    throw new Error("Tutorial content registry or required page containers are missing.");
  }

  function renderCards(container, cards, className) {
    container.innerHTML = cards.map((card) => `
      <article class="${className}">
        <span class="card-icon" aria-hidden="true">${card.icon}</span>
        <h3>${card.title}</h3>
        <p>${card.body}</p>
      </article>
    `).join("");
  }

  function renderChapters(language) {
    const chapters = content[language].chapters;
    chapterNav.innerHTML = chapters.map((chapter) => `
      <a class="doc-nav-item" href="#${chapter.id}">
        <span>${chapter.number}</span><span>${chapter.title}</span>
      </a>
    `).join("");

    chapterContent.innerHTML = chapters.map((chapter) => `
      <article class="chapter-card" id="${chapter.id}">
        <div class="chapter-number">${chapter.number}</div>
        <div class="chapter-main">
          <h3>${chapter.title}</h3>
          <p>${chapter.summary}</p>
          <ul>${chapter.points.map((point) => `<li>${point}</li>`).join("")}</ul>
        </div>
      </article>
    `).join("");
  }

  function applyLanguage(language) {
    if (!Object.prototype.hasOwnProperty.call(content, language)) {
      throw new Error(`Unsupported tutorial language: ${language}`);
    }

    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.dataset.i18n;
      if (typeof content[language][key] === "string") {
        element.textContent = content[language][key];
      }
    });
    document.querySelectorAll("[data-i18n-alt]").forEach((element) => {
      const key = element.dataset.i18nAlt;
      if (typeof content[language][key] === "string") {
        element.alt = content[language][key];
      }
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
      const key = element.dataset.i18nAriaLabel;
      if (typeof content[language][key] === "string") {
        element.setAttribute("aria-label", content[language][key]);
      }
    });
    document.querySelectorAll("[data-i18n-cards]").forEach((container) => {
      const key = container.dataset.i18nCards;
      if (Array.isArray(content[language][key])) {
        renderCards(container, content[language][key], "feature-card");
      }
    });
    renderCards(document.querySelector(".roadmap-grid"), content[language].roadmapCards, "roadmap-card");
    renderChapters(language);
    document.querySelectorAll(".copy-btn").forEach((button) => {
      const state = button.dataset.copyState || "idle";
      const textKey = state === "copied" ? "copiedButton" : state === "error" ? "copyFailed" : "copyButton";
      const labelKey = state === "copied" ? "copiedAriaLabel" : state === "error" ? "copyFailedAriaLabel" : "copyAriaLabel";
      button.textContent = content[language][textKey];
      button.setAttribute("aria-label", content[language][labelKey]);
    });
    languageButtons.forEach((button) => {
      const active = button.dataset.language === language;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  languageButtons.forEach((button) => {
    button.addEventListener("click", () => applyLanguage(button.dataset.language));
  });

  applyLanguage("en");
})();
