/* ==========================================================================
   In-Person Appointment Booking — Jalali Calendar, Slot Validation & Prefill
   ========================================================================== */
(() => {
  const form = document.getElementById("bookingForm");
  if (!form) return;

  const { toFaDigits, toast } = window.psyUtils || {
    toFaDigits: (s) => String(s),
    toast: (m) => alert(m),
  };

  const toEnDigits = (value) =>
    String(value || "")
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

  // --- Accurate Gregorian <-> Jalali Conversion ---
  // Julian day number of 1970-01-01. Civil dates use UTC, never host-local time.
  const epochJdn = 2440588;
  const dayMs = 86400000;
  const div = (a, b) => Math.trunc(a / b);
  const g2d = (gy, gm, gd) => {
    if (![gy, gm, gd].every(Number.isInteger)) throw new RangeError("Invalid Gregorian date");
    const date = new Date(0);
    date.setUTCFullYear(gy, gm - 1, gd);
    if (date.getUTCFullYear() !== gy || date.getUTCMonth() + 1 !== gm || date.getUTCDate() !== gd) {
      throw new RangeError("Invalid Gregorian date");
    }
    return epochJdn + date.getTime() / dayMs;
  };

  const d2g = (jdn) => {
    const date = new Date((jdn - epochJdn) * dayMs);
    if (!Number.isInteger(jdn) || !Number.isFinite(date.getTime())) throw new RangeError("Invalid day");
    return { gy: date.getUTCFullYear(), gm: date.getUTCMonth() + 1, gd: date.getUTCDate() };
  };

  const minYear = -61;
  const maxYear = 3177;
  const jalCal = (jy) => {
    if (!Number.isInteger(jy) || jy < minYear || jy > maxYear) throw new RangeError("Unsupported Jalali year");
    const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
    const gy = jy + 621;
    let leapJ = -14;
    let jp = breaks[0];
    let jump = 0;
    for (let i = 1; i < breaks.length; i++) {
      const jm = breaks[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(jump % 33, 4);
      jp = jm;
    }
    let n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div((n % 33) + 3, 4);
    if (jump % 33 === 4 && jump - n === 4) leapJ += 1;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = (((n + 1) % 33) - 1) % 4;
    if (leap === -1) leap = 4;
    return { leap, gy, march };
  };

  const isJalaliLeap = (jy) => jalCal(jy).leap === 0;
  const jalaliMonthLength = (jy, jm) => {
    if (!Number.isInteger(jm) || jm < 1 || jm > 12) throw new RangeError("Invalid Jalali month");
    const leap = isJalaliLeap(jy);
    return jm <= 6 ? 31 : jm <= 11 ? 30 : leap ? 30 : 29;
  };

  const newYearJdn = (jy) => {
    const { gy, march } = jalCal(jy);
    return g2d(gy, 3, march);
  };

  const j2d = (jy, jm, jd) => {
    if (!Number.isInteger(jd) || jd < 1 || jd > jalaliMonthLength(jy, jm)) {
      throw new RangeError("Invalid Jalali day");
    }
    const offset = jm <= 6 ? (jm - 1) * 31 : 186 + (jm - 7) * 30;
    return newYearJdn(jy) + offset + jd - 1;
  };

  const d2j = (jdn) => {
    let jy = Math.min(d2g(jdn).gy - 621, maxYear);
    if (jdn < newYearJdn(jy)) jy--;
    const offset = jdn - newYearJdn(jy);
    if (offset < 0 || offset >= (isJalaliLeap(jy) ? 366 : 365)) {
      throw new RangeError("Unsupported Jalali date");
    }
    if (offset < 186) return { jy, jm: 1 + div(offset, 31), jd: (offset % 31) + 1 };
    const rest = offset - 186;
    return { jy, jm: 7 + div(rest, 30), jd: (rest % 30) + 1 };
  };

  const tehranDate = new Intl.DateTimeFormat("en-GB-u-ca-gregory-nu-latn", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });

  const tehranClock = new Intl.DateTimeFormat("en-GB-u-nu-latn", {
    timeZone: "Asia/Tehran",
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const tehranJdn = (now) => {
    const parts = Object.fromEntries(tehranDate.formatToParts(now).map(({ type, value }) => [type, value]));
    return g2d(Number(parts.year), Number(parts.month), Number(parts.day));
  };

  const tehranTimeParts = (now = new Date()) => {
    const parts = Object.fromEntries(tehranClock.formatToParts(now).map(({ type, value }) => [type, value]));
    return {
      hour: Number(parts.hour),
      minute: Number(parts.minute),
      second: Number(parts.second),
    };
  };

  const parseSlotMinutes = (slotText) => {
    const clean = toEnDigits(slotText).trim();
    const match = clean.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return hours * 60 + minutes;
  };

  const monthNames = [
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
  ];

  // Today in Jalali
  let todayJdn = tehranJdn(new Date());
  let todayJ = d2j(todayJdn);

  let viewYear = todayJ.jy;
  let viewMonth = todayJ.jm;
  let selectedJdn = null;

  const monthLabel = document.getElementById("jalaliMonthLabel");
  const daysGrid = document.getElementById("jalaliDays");
  const prevBtn = document.getElementById("jalaliPrev");
  const nextBtn = document.getElementById("jalaliNext");
  const dateInput = document.getElementById("booking-date");
  const dateSummary = document.getElementById("jalaliSelectedSummary");
  const dateError = document.getElementById("dateError");
  const slotInput = document.getElementById("selected-slot");
  const slotError = document.getElementById("slotError");
  const slotButtons = [...form.querySelectorAll(".slot")];
  const serviceSelect = document.getElementById("booking-service");
  const nameInput = document.getElementById("booking-name");
  const phoneInput = document.getElementById("booking-phone");
  const nameError = document.getElementById("nameError");
  const phoneError = document.getElementById("phoneError");
  const serviceError = document.getElementById("serviceError");

  const defaultSlotErrorText =
    slotError?.textContent.trim() || "انتخاب یکی از ساعت‌های مراجعه الزامی است.";
  const noTodaySlotsText =
    "برای امروز دیگر ساعت آزادی باقی نمانده است؛ لطفاً روز دیگری را از تقویم انتخاب کنید.";

  const slotMinutesList = [...new Set(
    slotButtons
      .map((btn) => parseSlotMinutes(btn.dataset.slot || btn.textContent))
      .filter((m) => m !== null)
  )].sort((a, b) => a - b);

  // Prefill service from URL (?service=individual|couples|premarital|family|stress|growth)
  if (serviceSelect) {
    const params = new URLSearchParams(window.location.search);
    const svc = params.get("service");
    if (svc) {
      const option = [...serviceSelect.options].find((o) => o.value === svc);
      if (option) serviceSelect.value = svc;
    }
  }

  const canSelectDay = (jdn) =>
    Number.isInteger(jdn) && jdn >= todayJdn && (jdn + 2) % 7 !== 6;

  const WORK_START_MINUTES = 13 * 60; // 13:00
  const WORK_END_MINUTES = 19 * 60;   // 19:00

  const isWithinWorkingHours = (slotMin) =>
    slotMin !== null && slotMin >= WORK_START_MINUTES && slotMin <= WORK_END_MINUTES;

  const isSlotAvailable = (slotValue, jdn = selectedJdn, now = new Date()) => {
    const slotMin = parseSlotMinutes(slotValue);
    if (!isWithinWorkingHours(slotMin)) return false;
    if (jdn !== todayJdn) return true;
    const { hour, minute } = tehranTimeParts(now);
    return slotMin > hour * 60 + minute;
  };

  const clearSelectedSlot = () => {
    if (slotInput) slotInput.value = "";
    slotButtons.forEach((b) => {
      b.classList.remove("selected");
      b.setAttribute("aria-pressed", "false");
    });
  };

  // R16: Disable out-of-hours and past time slots when today is selected (based on Asia/Tehran clock).
  const syncSlots = (now = new Date()) => {
    let availableCount = 0;

    slotButtons.forEach((btn) => {
      const value = btn.dataset.slot || btn.textContent || "";
      const slotMin = parseSlotMinutes(value);
      const inHours = isWithinWorkingHours(slotMin);
      const available = isSlotAvailable(value, selectedJdn, now);
      btn.disabled = !available;

      if (!available) {
        btn.title = inHours
          ? "این ساعت برای امروز گذشته است"
          : "خارج از ساعات کاری مطب (۱۳:۰۰ تا ۱۹:۰۰)";
        if (btn.classList.contains("selected")) {
          btn.classList.remove("selected");
          btn.setAttribute("aria-pressed", "false");
          if (slotInput && slotInput.value === value) slotInput.value = "";
        }
      } else {
        btn.removeAttribute("title");
        availableCount++;
      }
    });

    if (slotError) {
      if (selectedJdn === todayJdn && availableCount === 0) {
        slotError.textContent = noTodaySlotsText;
        slotError.classList.add("visible");
      } else {
        if (slotError.textContent === noTodaySlotsText) {
          slotError.textContent = defaultSlotErrorText;
          slotError.classList.remove("visible");
        }
      }
    }
  };

  const dateValue = (jdn) => {
    const { jy, jm, jd } = d2j(jdn);
    return toFaDigits(`${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`);
  };

  const clearDate = () => {
    selectedJdn = null;
    if (dateInput) dateInput.value = "";
    if (dateSummary) dateSummary.textContent = "هنوز تاریخی انتخاب نشده است.";
  };

  const syncToday = (now) => {
    const day = tehranJdn(now);
    if (day === todayJdn) return;
    todayJdn = day;
    todayJ = d2j(day);
    if (viewYear < todayJ.jy || (viewYear === todayJ.jy && viewMonth < todayJ.jm)) {
      viewYear = todayJ.jy;
      viewMonth = todayJ.jm;
    }
    if (selectedJdn !== null && !canSelectDay(selectedJdn)) {
      clearDate();
      if (dateError) dateError.classList.add("visible");
    }
    renderCalendar();
  };

  const renderCalendar = () => {
    if (!daysGrid || !monthLabel) return;
    monthLabel.textContent = `${monthNames[viewMonth - 1]} ${toFaDigits(viewYear)}`;
    daysGrid.innerHTML = "";

    // Disable navigating to past months
    if (prevBtn) {
      prevBtn.disabled = viewYear < todayJ.jy || (viewYear === todayJ.jy && viewMonth <= todayJ.jm);
    }

    if (nextBtn) nextBtn.disabled = viewYear === maxYear && viewMonth === 12;
    const firstJdn = j2d(viewYear, viewMonth, 1);
    // Persian week starts on Saturday (شنبه = 0 ... جمعه = 6)
    const firstWeekday = (firstJdn + 2) % 7;
    const totalDays = jalaliMonthLength(viewYear, viewMonth);

    for (let empty = 0; empty < firstWeekday; empty++) {
      const spacer = document.createElement("span");
      spacer.setAttribute("aria-hidden", "true");
      daysGrid.appendChild(spacer);
    }

    for (let day = 1; day <= totalDays; day++) {
      const currentJdn = j2d(viewYear, viewMonth, day);
      const weekday = (currentJdn + 2) % 7;
      const isFriday = weekday === 6;
      const isToday = currentJdn === todayJdn;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "jalali-day";
      if (isToday) btn.classList.add("today");
      if (isFriday) btn.classList.add("friday");
      if (selectedJdn === currentJdn) btn.classList.add("selected");

      btn.textContent = toFaDigits(day);
      btn.disabled = !canSelectDay(currentJdn);
      btn.setAttribute(
        "aria-label",
        `${toFaDigits(day)} ${monthNames[viewMonth - 1]} ${toFaDigits(viewYear)}${isFriday ? " (تعطیل)" : ""}`
      );

      btn.addEventListener("click", () => {
        const now = new Date();
        syncToday(now);
        if (!canSelectDay(currentJdn)) return;
        selectedJdn = currentJdn;
        if (dateInput) dateInput.value = dateValue(currentJdn);
        if (dateSummary) {
          dateSummary.textContent = `تاریخ انتخاب‌شده: ${toFaDigits(day)} ${monthNames[viewMonth - 1]} ${toFaDigits(viewYear)}`;
        }
        if (dateError) dateError.classList.remove("visible");
        if (dateInput) dateInput.setAttribute("aria-invalid", "false");
        renderCalendar();
        syncSlots(now);
      });

      daysGrid.appendChild(btn);
    }
  };

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      viewMonth--;
      if (viewMonth < 1) {
        viewMonth = 12;
        viewYear--;
      }
      renderCalendar();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      viewMonth++;
      if (viewMonth > 12) {
        viewMonth = 1;
        viewYear++;
      }
      renderCalendar();
    });
  }

  renderCalendar();

  let clockTimer;
  const refreshClock = () => {
    const now = new Date();
    syncToday(now);
    syncSlots(now);

    const { hour, minute, second } = tehranTimeParts(now);
    const nowSeconds = hour * 3600 + minute * 60 + second;
    const msOffset = now.getUTCMilliseconds();
    const untilMidnight = dayMs - nowSeconds * 1000 - msOffset + 50;

    const nextSlotMin = slotMinutesList.find((m) => m * 60 > nowSeconds);
    const untilNextSlot =
      nextSlotMin !== undefined ? (nextSlotMin * 60 - nowSeconds) * 1000 - msOffset + 50 : untilMidnight;

    window.clearTimeout(clockTimer);
    clockTimer = window.setTimeout(refreshClock, Math.max(1000, Math.min(untilMidnight, untilNextSlot)));
  };

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshClock();
  });
  window.addEventListener("pageshow", refreshClock);
  window.addEventListener("focus", refreshClock);
  refreshClock();

  // Time Slot Selection
  slotButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const now = new Date();
      syncToday(now);
      syncSlots(now);
      const value = btn.dataset.slot || "";
      if (btn.disabled || !isSlotAvailable(value, selectedJdn, now)) return;

      slotButtons.forEach((b) => {
        b.classList.remove("selected");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("selected");
      btn.setAttribute("aria-pressed", "true");
      if (slotInput) slotInput.value = value;
      if (slotError) {
        slotError.textContent = defaultSlotErrorText;
        slotError.classList.remove("visible");
      }
    });
  });

  // Field Validation Helpers (R03 + R15 aligned with interactions.js)
  const isValidIranMobile = (value) => {
    if (window.psyUtils?.isValidIranMobile) {
      return window.psyUtils.isValidIranMobile(value);
    }
    let digits = toEnDigits(value).replace(/[\s\-()]/g, "");
    if (digits.startsWith("+98")) digits = `0${digits.slice(3)}`;
    else if (digits.startsWith("0098")) digits = `0${digits.slice(4)}`;
    return /^09\d{9}$/.test(digits);
  };

  const setFieldError = (inputEl, errorEl, show) => {
    if (inputEl) inputEl.setAttribute("aria-invalid", show ? "true" : "false");
    if (errorEl) errorEl.classList.toggle("visible", show);
  };

  if (nameInput) {
    nameInput.addEventListener("input", () => {
      if (nameInput.value.trim().length >= 3) setFieldError(nameInput, nameError, false);
    });
  }

  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      if (isValidIranMobile(phoneInput.value)) setFieldError(phoneInput, phoneError, false);
    });
  }

  if (serviceSelect) {
    serviceSelect.addEventListener("change", () => {
      if (serviceSelect.value) setFieldError(serviceSelect, serviceError, false);
    });
  }

  // Strict Validation on Submit (R03 + R16)
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const now = new Date();
    let firstInvalid = null;

    const nameValid = Boolean(nameInput && nameInput.value.trim().length >= 3);
    setFieldError(nameInput, nameError, !nameValid);
    if (!nameValid && !firstInvalid) firstInvalid = nameInput;

    const phoneValid = Boolean(phoneInput && isValidIranMobile(phoneInput.value));
    setFieldError(phoneInput, phoneError, !phoneValid);
    if (!phoneValid && !firstInvalid) firstInvalid = phoneInput;

    const serviceValid = Boolean(serviceSelect && serviceSelect.value.trim());
    setFieldError(serviceSelect, serviceError, !serviceValid);
    if (!serviceValid && !firstInvalid) firstInvalid = serviceSelect;

    syncToday(now);
    syncSlots(now);

    const dateValid = Boolean(
      canSelectDay(selectedJdn) && dateInput && dateInput.value === dateValue(selectedJdn)
    );
    setFieldError(dateInput, dateError, !dateValid);
    if (!dateValid && !firstInvalid) firstInvalid = dateInput;

    const chosenSlotValue = slotInput ? slotInput.value.trim() : "";
    const hasMatchingButton = slotButtons.some(
      (b) => !b.disabled && (b.dataset.slot || "") === chosenSlotValue
    );
    const slotValid = Boolean(
      chosenSlotValue && hasMatchingButton && isSlotAvailable(chosenSlotValue, selectedJdn, now)
    );

    if (!slotValid) {
      if (slotError) {
        const hasAnyEnabledSlot = slotButtons.some((b) => !b.disabled);
        slotError.textContent =
          selectedJdn === todayJdn && !hasAnyEnabledSlot
            ? noTodaySlotsText
            : defaultSlotErrorText;
        slotError.classList.add("visible");
      }
      if (!firstInvalid) firstInvalid = slotButtons.find((b) => !b.disabled) || dateInput;
    } else if (slotError) {
      slotError.textContent = defaultSlotErrorText;
      slotError.classList.remove("visible");
    }

    if (firstInvalid) {
      toast("لطفاً تمام فیلدهای الزامی (نام، موبایل، خدمت، تاریخ و ساعت معتبر) را تکمیل کنید.");
      firstInvalid.focus();
      return;
    }

    const chosenDate = dateInput.value;
    const chosenSlot = slotInput.value;
    toast(`درخواست نمایشی برای تاریخ ${chosenDate} ساعت ${chosenSlot} ثبت شد.`);

    // Clean full reset including errors, date & selected slot buttons
    form.reset();
    [nameInput, phoneInput, serviceSelect, dateInput].forEach((el) => {
      if (el) el.removeAttribute("aria-invalid");
    });
    [nameError, phoneError, serviceError, dateError, slotError].forEach((el) => {
      if (el) el.classList.remove("visible");
    });
    if (slotError) slotError.textContent = defaultSlotErrorText;
    clearDate();
    clearSelectedSlot();
    renderCalendar();
    syncSlots(new Date());
  });

  // R12: Keep the booking form disabled until its local submit guard is ready.
  const submitButton = form.querySelector('button[type="submit"]');
  const fallbackNote = form.querySelector("[data-r12-fallback]");
  if (submitButton) submitButton.disabled = false;
  if (fallbackNote) fallbackNote.hidden = true;
})();