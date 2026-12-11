/* ==========================================================================
   Navigation Drawer & Accessibility Controls
   ========================================================================== */
(() => {
  const menuBtn = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  const backdrop = document.querySelector(".nav-backdrop");
  const header = document.querySelector(".site-header");
  const panel = header?.querySelector(".head");

  if (!menuBtn || !nav || !header || !panel) return;

  const root = document.documentElement;
  const mobile = window.matchMedia("(max-width: 992px)");
  const navLinks = [...nav.querySelectorAll("a[href]")];
  const headerLinks = [...panel.querySelectorAll("a[href]")];
  const desktopActions = [...panel.querySelectorAll(".desktop-only")];
  const mobileActions = nav.querySelector(".nav-mobile-actions");
  const firstLink = navLinks[0];
  const background = new Set();
  let wasMobile = mobile.matches;
  let lastFocus = document.activeElement;

  const isOpen = () => nav.classList.contains("open");

  const updateDrawerHeight = () => {
    const bottom = Math.max(0, header.getBoundingClientRect().bottom);
    nav.style.setProperty("--menu-header-bottom", `${bottom}px`);
  };

  // The backdrop and scroll lock make the open mobile header a modal panel.
  // Keep its existing navigation landmark and all visible header actions usable.
  const setModal = (open) => {
    if (open) {
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-label", nav.getAttribute("aria-label") || "منوی اصلی");
      for (const element of document.body.children) {
        if (element === header || element === backdrop ||
            element.matches("script, style") || element.inert) continue;
        element.inert = true;
        background.add(element);
      }
    } else {
      panel.removeAttribute("role");
      panel.removeAttribute("aria-modal");
      panel.removeAttribute("aria-label");
      for (const element of background) element.inert = false;
      background.clear();
    }
  };

  const setOpen = (open, restoreFocus = true) => {
    open = open && mobile.matches;
    const previouslyOpen = isOpen();

    root.classList.toggle("mobile-menu-open", open);
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "بستن منو" : "باز کردن منو");
    if (backdrop) backdrop.classList.toggle("open", open);

    if (open) {
      nav.inert = false;
      updateDrawerHeight();
      setModal(true);
      if (!previouslyOpen) {
        nav.scrollTop = 0;
        (firstLink || menuBtn).focus({ preventScroll: true });
      }
    } else {
      nav.style.removeProperty("--menu-header-bottom");
      setModal(false);
      if (previouslyOpen && mobile.matches && restoreFocus) menuBtn.focus({ preventScroll: true });
      nav.inert = mobile.matches;
    }
  };

  menuBtn.addEventListener("click", () => setOpen(!isOpen()));
  if (backdrop) backdrop.addEventListener("click", () => setOpen(false));

  headerLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (isOpen()) setOpen(false);
    });
  });

  document.addEventListener("focusin", (event) => {
    if (event.target !== document.body) lastFocus = event.target;
    if (isOpen() && mobile.matches && !panel.contains(event.target)) {
      (firstLink || menuBtn).focus();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!isOpen() || !mobile.matches) return;

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (event.key !== "Tab") return;
    const controls = [...headerLinks, menuBtn].filter((element) =>
      element.getClientRects().length > 0 && !element.closest("[inert]")
    );
    if (!controls.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;

    // Let the browser handle ordinary Tab order; wrap only at modal boundaries.
    if (!controls.includes(active) || (event.shiftKey ? active === first : active === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });

  const handleResize = () => {
    if (mobile.matches === wasMobile) {
      if (!mobile.matches) setOpen(false, false);
      else if (isOpen()) updateDrawerHeight();
      return;
    }

    // CSS can hide the focused control before the media-query event runs.
    const active = document.activeElement === document.body ? lastFocus : document.activeElement;
    const previouslyOpen = isOpen();
    wasMobile = mobile.matches;
    setOpen(false, false);

    if (mobile.matches) {
      if (nav.contains(active) || desktopActions.includes(active)) menuBtn.focus({ preventScroll: true });
    } else if (mobileActions?.contains(active)) {
      const target = desktopActions.find((link) => link.getAttribute("href") === active.getAttribute("href"));
      (target || firstLink || headerLinks[0]).focus({ preventScroll: true });
    } else if (active === menuBtn || (previouslyOpen && document.activeElement === document.body)) {
      (navLinks.includes(active) ? active : firstLink || headerLinks[0]).focus({ preventScroll: true });
    }
  };

  setOpen(false, false);
  window.addEventListener("resize", handleResize);
  mobile.addEventListener("change", handleResize);
})();
