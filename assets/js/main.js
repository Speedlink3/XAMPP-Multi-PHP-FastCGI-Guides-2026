document.addEventListener("DOMContentLoaded", () => {
  const initIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  };

  initIcons();

  document.querySelectorAll(".offcanvas").forEach((element) => {
    element.addEventListener("shown.bs.offcanvas", initIcons);
  });

  document.querySelectorAll(".cgs3-offcanvas .cgs3-drawer-link").forEach((link) => {
    link.addEventListener("click", () => {
      const drawer = link.closest(".offcanvas");
      if (drawer && window.bootstrap && window.bootstrap.Offcanvas) {
        const instance = window.bootstrap.Offcanvas.getInstance(drawer);
        if (instance) {
          instance.hide();
        }
      }
    });
  });

  const navbar = document.querySelector(".cgs3-navbar");
  if (navbar) {
    const updateNavbar = () => {
      navbar.classList.toggle("navbar-scrolled", window.scrollY > 20);
    };
    window.addEventListener("scroll", updateNavbar, { passive: true });
    updateNavbar();
  }

  const fallbackLabels = {
    en: {
      copyButton: "Copy",
      copiedButton: "Copied!",
      copyFailed: "Copy failed",
      copyAriaLabel: "Copy code to clipboard",
      copiedAriaLabel: "Code copied",
      copyFailedAriaLabel: "Could not copy code"
    },
    bn: {
      copyButton: "কপি",
      copiedButton: "কপি হয়েছে",
      copyFailed: "কপি ব্যর্থ",
      copyAriaLabel: "কোড কপি করুন",
      copiedAriaLabel: "কোড কপি হয়েছে",
      copyFailedAriaLabel: "কোড কপি করা যায়নি"
    }
  };

  const labelsForCurrentLanguage = () => {
    const language = document.documentElement.lang === "bn" ? "bn" : "en";
    const registry = window.TUTORIAL_CONTENT;
    return registry && registry[language] ? registry[language] : fallbackLabels[language];
  };

  const setCopyState = (button, state) => {
    button.dataset.copyState = state;
    const labels = labelsForCurrentLanguage();
    const stateKeys = {
      idle: ["copyButton", "copyAriaLabel"],
      copied: ["copiedButton", "copiedAriaLabel"],
      error: ["copyFailed", "copyFailedAriaLabel"]
    };
    const keys = stateKeys[state];
    button.textContent = labels[keys[0]];
    button.setAttribute("aria-label", labels[keys[1]]);
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const temporaryField = document.createElement("textarea");
    temporaryField.value = text;
    temporaryField.setAttribute("readonly", "");
    temporaryField.style.position = "fixed";
    temporaryField.style.opacity = "0";
    document.body.appendChild(temporaryField);
    temporaryField.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      temporaryField.remove();
    }
    if (!copied) {
      throw new Error("The browser could not copy the code to the clipboard.");
    }
  };

  document.querySelectorAll(".cgs3-code-snippet, .code-card").forEach((snippet) => {
    const code = snippet.querySelector("code");
    if (!code) {
      return;
    }

    let button = snippet.querySelector(".copy-btn");
    const buttonHost = snippet.classList.contains("code-card")
      ? snippet.querySelector(".code-card-heading") || snippet
      : snippet;
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "copy-btn";
      buttonHost.appendChild(button);
    }
    setCopyState(button, "idle");

    button.addEventListener("click", async () => {
      try {
        await copyText(code.innerText);
        setCopyState(button, "copied");
      } catch (error) {
        console.error("Could not copy the code snippet.", error);
        setCopyState(button, "error");
      }
      window.setTimeout(() => setCopyState(button, "idle"), 2000);
    });
  });
});
