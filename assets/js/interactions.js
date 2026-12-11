/* ==========================================================================
   Global UI Utilities, FAQ, Filters, Scroll Reveal, Counters & Video Preview
   ========================================================================== */
(() => {
  const faFormatter = new Intl.NumberFormat("fa-IR");

  const toFaDigits = (value) =>
    String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

  const toEnDigits = (value) =>
    String(value ?? "")
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

  const normalizeIranMobile = (value) => {
    let digits = toEnDigits(value).replace(/[\s\-()]/g, "");
    if (digits.startsWith("+98")) digits = `0${digits.slice(3)}`;
    else if (digits.startsWith("0098")) digits = `0${digits.slice(4)}`;
    return digits;
  };

  const isValidIranMobile = (value) => /^09\d{9}$/.test(normalizeIranMobile(value));

  const isValidEmail = (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(toEnDigits(value).trim());

  const formatNumberFa = (num) => faFormatter.format(Number(num || 0));

  const formatToman = (amount) => `${formatNumberFa(amount)} تومان`;

  let toastTimer = null;
  const toast = (message) => {
    let el = document.querySelector(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
  };

  window.psyUtils = {
    toFaDigits,
    toEnDigits,
    normalizeIranMobile,
    isValidIranMobile,
    isValidEmail,
    formatNumberFa,
    formatToman,
    toast,
  };

  // R15: Auto-convert Persian/Arabic digits & validate Iranian mobile / identifier fields
  const MOBILE_ERROR_MSG =
    "لطفاً شماره موبایل معتبر ایران وارد کنید (۱۱ رقم و شروع با 09، مثال: 09120000000).";
  const IDENTIFIER_ERROR_MSG =
    "لطفاً شماره موبایل معتبر ایران (مثال: 09120000000) یا ایمیل معتبر وارد کنید.";

  const convertInputDigits = (input) => {
    const converted = toEnDigits(input.value);
    if (converted === input.value) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = converted;
    if (typeof start === "number" && typeof end === "number") {
      try {
        input.setSelectionRange(start, end);
      } catch {
        // Ignore input types that do not support selection ranges
      }
    }
  };

  const validateMobileField = (input) => {
    convertInputDigits(input);
    const val = input.value.trim();
    if (!val) {
      input.setCustomValidity("");
      return;
    }
    input.setCustomValidity(isValidIranMobile(val) ? "" : MOBILE_ERROR_MSG);
  };

  const validateIdentifierField = (input) => {
    convertInputDigits(input);
    const val = input.value.trim();
    if (!val) {
      input.setCustomValidity("");
      return;
    }
    const valid = val.includes("@") ? isValidEmail(val) : isValidIranMobile(val);
    input.setCustomValidity(valid ? "" : IDENTIFIER_ERROR_MSG);
  };

  document.querySelectorAll('input[type="tel"]').forEach((input) => {
    const sync = () => validateMobileField(input);
    input.addEventListener("input", sync);
    input.addEventListener("change", sync);
    input.addEventListener("blur", () => {
      sync();
      if (isValidIranMobile(input.value)) {
        input.value = normalizeIranMobile(input.value);
      }
    });
    if (input.value) sync();
  });

  document.querySelectorAll('input[data-validate="mobile-or-email"]').forEach((input) => {
    const sync = () => validateIdentifierField(input);
    input.addEventListener("input", sync);
    input.addEventListener("change", sync);
    input.addEventListener("blur", () => {
      sync();
      const val = input.value.trim();
      if (val && !val.includes("@") && isValidIranMobile(val)) {
        input.value = normalizeIranMobile(val);
      }
    });
    if (input.value) sync();
  });

  document.querySelectorAll("form").forEach((form) => {
    form.addEventListener("reset", () => {
      form
        .querySelectorAll('input[type="tel"], input[data-validate="mobile-or-email"]')
        .forEach((input) => input.setCustomValidity(""));
    });
  });

  // FAQ Accordions with ARIA state
  document.querySelectorAll("[data-faq]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const parent = btn.closest(".faq");
      if (!parent) return;
      const isOpen = parent.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(isOpen));
    });
  });

  // R12: Demo forms stay inert until their local submit handler is installed.
  // Form controls intentionally have no name attributes, so even an unexpected
  // native submission cannot serialize personal data into a URL or request body.
  document.querySelectorAll("form[data-demo-submit]").forEach((form) => {
    const submitButton = form.querySelector('button[type="submit"]');
    const fallbackNote = form.querySelector("[data-r12-fallback]");
    if (!submitButton) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      toast(
        form.dataset.success ||
          "این فرم فقط در نسخه نمایشی پردازش می‌شود؛ اطلاعاتی ارسال نمی‌شود."
      );
      form.reset();
    });

    // Enable only after preventDefault is guaranteed to be registered.
    submitButton.disabled = false;
    if (fallbackNote) fallbackNote.hidden = true;
  });

  // Password Recovery Inline Toggle (Login page — Progressive Enhancement for F04/F09)
    const recoveryToggle = document.getElementById("recoveryToggle");
    const recoveryPanel = document.getElementById("recoveryPanel");
    if (recoveryToggle && recoveryPanel) {
      recoveryPanel.classList.add("is-collapsible");
      recoveryToggle.hidden = false;
      recoveryToggle.setAttribute("aria-expanded", "false");

      recoveryToggle.addEventListener("click", () => {
        const open = recoveryPanel.classList.toggle("open");
        recoveryToggle.setAttribute("aria-expanded", String(open));
      });
    }

  // Live Category & Search Filters (Blog, Workshops, Tests, Shop)
  document.querySelectorAll("[data-filter-root]").forEach((root) => {
    const items = [...root.querySelectorAll("[data-filter-item]")];
    const pills = [...root.querySelectorAll("[data-filter-cat]")];
    const searchInput = root.querySelector("[data-filter-search]");
    const emptyMsg = root.querySelector("[data-filter-empty]");

    let activeCat = "all";
    let query = "";

    const applyFilter = () => {
      let visibleCount = 0;
      const normalizedQuery = query.trim().toLowerCase();

      items.forEach((item) => {
        const itemCat = item.dataset.category || "";
        const itemText = item.textContent.toLowerCase();
        const catMatch = activeCat === "all" || itemCat === activeCat;
        const searchMatch = !normalizedQuery || itemText.includes(normalizedQuery);
        const show = catMatch && searchMatch;
        item.hidden = !show;
        if (show) visibleCount++;
      });

      if (emptyMsg) {
        emptyMsg.classList.toggle("visible", visibleCount === 0);
      }
    };

    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        pills.forEach((p) => {
          p.classList.remove("active");
          p.setAttribute("aria-pressed", "false");
        });
        pill.classList.add("active");
        pill.setAttribute("aria-pressed", "true");
        activeCat = pill.dataset.filterCat || "all";
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        query = searchInput.value;
        applyFilter();
      });
    }
  });

  // Demo Pagination Feedback
  document.querySelectorAll(".pagination .page-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const parent = btn.closest(".pagination");
      if (!parent) return;
      parent.querySelectorAll(".page-btn").forEach((b) => {
        b.classList.remove("active");
        b.removeAttribute("aria-current");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-current", "page");
      toast(`صفحه ${btn.textContent.trim()} در نسخه نمایشی انتخاب شد.`);
    });
  });

  // Scroll Reveal Animations
  const revealItems = document.querySelectorAll(
    ".home-redesign .reveal, .home-redesign .card, .home-redesign .section-head, .home-redesign .stat-card, .home-redesign .video-showcase"
  );
  revealItems.forEach((el, index) => {
    el.classList.add("reveal");
    el.style.transitionDelay = `${Math.min(index % 4, 3) * 80}ms`;
  });

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  // Animated Persian Stat Counters
  const counters = document.querySelectorAll(".counter[data-count]");
  const animateCounter = (el) => {
    if (el.dataset.counted === "true") return;
    el.dataset.counted = "true";
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || "";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      el.textContent = formatNumberFa(target) + suffix;
      return;
    }

    const duration = target > 1000 ? 1900 : 1400;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      el.textContent = formatNumberFa(Math.round(target * eased)) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.45 }
    );
    counters.forEach((el) => counterObserver.observe(el));
  } else {
    counters.forEach(animateCounter);
  }

  // Homepage Video Preview (Interactive Play Placeholder + Demo File Picker)
  const videoInput = document.getElementById("psychologistVideoInput");
  const videoEl = document.getElementById("psychologistIntroVideo");
  const videoPlaceholder = document.getElementById("psychologistVideoPlaceholder");
  const videoHint = document.getElementById("videoUploadHint");
  let activeVideoUrl = null;

  if (videoPlaceholder && videoInput) {
    videoPlaceholder.addEventListener("click", () => {
      videoInput.click();
    });
  }

  if (videoInput && videoEl && videoPlaceholder) {
    videoInput.addEventListener("change", () => {
      const file = videoInput.files && videoInput.files[0];
      if (!file) return;
      if (!file.type.startsWith("video/")) {
        if (videoHint) videoHint.textContent = "لطفاً یک فایل ویدئویی معتبر انتخاب کنید.";
        videoInput.value = "";
        return;
      }
      if (activeVideoUrl) URL.revokeObjectURL(activeVideoUrl);
      activeVideoUrl = URL.createObjectURL(file);
      videoEl.src = activeVideoUrl;
      videoEl.hidden = false;
      videoPlaceholder.hidden = true;
      videoEl.load();
      videoEl.play().catch(() => {});
      if (videoHint) {
        videoHint.textContent = `ویدئو برای پیش‌نمایش محلی بارگذاری شد: ${file.name}`;
      }
    });

    window.addEventListener("beforeunload", () => {
      if (activeVideoUrl) URL.revokeObjectURL(activeVideoUrl);
    });
  }

  // Dynamic Service Single View (matches ?service= query parameter safely)
  const serviceBookBtn = document.getElementById("serviceBookBtn");
  if (serviceBookBtn) {
    const servicesData = {
      individual: {
        title: "مشاوره فردی",
        lead: "جلساتی حضوری برای بررسی دغدغه‌های فردی، شناخت تجربه‌های درونی و روشن‌ترشدن اهداف.",
        audience:
          "افرادی که مایل‌اند درباره چالش‌های شخصی، روابط، هیجان‌ها، فشارهای شغلی یا تصمیم‌های مهم زندگی در فضایی حرفه‌ای و محرمانه گفت‌وگو کنند، می‌توانند از جلسات مشاوره فردی بهره ببرند.",
        process:
          "جلسه نخست با گفت‌وگو درباره دلیل مراجعه، پیشینه و انتظارات شما آغاز می‌شود. سپس با توافق درمانگر و مراجعه‌کننده، موضوعات اولویت‌دار و اهداف اولیه تدوین می‌شوند.",
        duration: "۴۵ تا ۵۰ دقیقه",
      },
      couples: {
        title: "مشاوره زوجین",
        lead: "گفت‌وگویی هدایت‌شده برای شناخت بهتر رابطه، کاهش تعارض‌ها و تقویت پیوند عاطفی.",
        audience:
          "زوج‌هایی که می‌خواهند کیفیت ارتباط عاطفی، گفت‌وگو، اعتماد متقابل و شیوه حل تعارض‌های روزمره خود را در فضایی بی‌طرف و حرفه‌ای بهبود دهند.",
        process:
          "در جلسه اول دیدگاه و نیازهای هر دو نفر با احترام شنیده می‌شود و الگوهای ارتباطی تکرارشونده شناسایی می‌گردند تا نقشه راه مشترک جلسات تنظیم شود.",
        duration: "۶۰ دقیقه",
      },
      premarital: {
        title: "مشاوره پیش از ازدواج",
        lead: "شناخت عمیق‌تر ارزش‌ها، انتظارات و معیارهای کلیدی پیش از تصمیم آگاهانه برای ازدواج.",
        audience:
          "افرادی که در آستانه تصمیم‌گیری برای ازدواج هستند و می‌خواهند میزان تناسب شخصیتی، سبک زندگی، ارزش‌های خانوادگی و مهارت‌های حل مسئله خود را بررسی کنند.",
        process:
          "جلسات شامل مصاحبه تخصصی فردی و مشترک و بررسی حوزه‌های کلیدی زندگی مشترک است تا نقاط قوت و چالش‌های احتمالی با شفافیت بررسی شوند.",
        duration: "۶۰ دقیقه",
      },
      family: {
        title: "خانواده و روابط",
        lead: "شناخت الگوهای ارتباطی میان اعضای خانواده و ایجاد گفت‌وگویی سالم‌تر و حمایتی‌تر.",
        audience:
          "خانواده‌هایی که در زمینه تعامل میان اعضا، تعیین مرزهای سالم، تغییرات دوره‌های زندگی یا مدیریت تنش‌های خانگی به همراهی تخصصی نیاز دارند.",
        process:
          "با بررسی پویایی روابط و نقش هر عضو، فضا برای شنیده‌شدن دیدگاه‌ها و تمرین شیوه‌های ارتباطی سازنده فراهم می‌شود.",
        duration: "۶۰ دقیقه",
      },
      stress: {
        title: "مدیریت استرس و اضطراب",
        lead: "شناسایی عوامل فشار روانی و تمرین راهکارهای علمی برای تنظیم هیجان و بازگشت به آرامش.",
        audience:
          "افرادی که در مواجهه با فشارهای شغلی، نگرانی‌های مداوم، بی‌قراری یا خستگی ذهنی به دنبال راهکارهای عملی و پایدار هستند.",
        process:
          "عوامل برانگیزاننده و الگوهای فکری-بدنی اضطراب ارزیابی می‌شوند و مهارت‌های کاربردی تنظیم هیجان متناسب با شرایط روزمره تمرین می‌گردد.",
        duration: "۴۵ تا ۵۰ دقیقه",
      },
      growth: {
        title: "رشد و توسعه فردی",
        lead: "تمرکز بر خودشناسی، کشف ارزش‌های شخصی و ساختن عادت‌ها و تصمیم‌های آگاهانه‌تر.",
        audience:
          "افرادی که به دنبال شناخت بهتر توانمندی‌ها، عبور از تردید در تصمیم‌گیری‌ها، تقویت عزت‌نفس و هدف‌گذاری واقع‌بینانه در مسیر زندگی هستند.",
        process:
          "اهداف شخصی و موانع درونی بررسی می‌شوند و گام‌های عملی و قابل پیگیری برای رشد تدریجی و پایدار طراحی می‌گردد.",
        duration: "۴۵ تا ۵۰ دقیقه",
      },
    };

    const params = new URLSearchParams(window.location.search);
    const key = params.get("service");
    const service = key && Object.prototype.hasOwnProperty.call(servicesData, key)
      ? servicesData[key]
      : null;

    if (service) {
      document.title = `${service.title} | شکوه فتحی`;
      const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      setText("serviceCrumb", service.title);
      setText("serviceTitle", service.title);
      setText("serviceLead", service.lead);
      setText("serviceAudience", service.audience);
      setText("serviceProcess", service.process);
      setText("serviceCardTitle", service.title);
      setText("serviceDuration", service.duration);

      serviceBookBtn.href = `appointment.html?service=${encodeURIComponent(key)}`;
      serviceBookBtn.textContent = `درخواست نوبت ${service.title} ←`;
    }
  }
})();