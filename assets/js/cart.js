/* ==========================================================================
   Demo Shopping Cart — Persistent Items, Persian Digits & Checkout Summary
   ========================================================================== */
(() => {
  const STORAGE_KEY = "psyDemoCart_v3";
  const { formatNumberFa, formatToman, toast } = window.psyUtils || {
    formatNumberFa: (n) => String(n),
    formatToman: (n) => `${n} تومان`,
    toast: (m) => alert(m),
  };

  let memoryCart = [];
  let useMemoryFallback = false;
  const MAX_QTY = 99;

  const checkoutForm = document.getElementById("checkoutForm");
  const checkoutSubmitBtn = checkoutForm?.querySelector('button[type="submit"]') || null;
  const checkoutFallbackNote = checkoutForm?.querySelector("[data-r12-fallback]") || null;
  const checkoutEmptyNotice = document.getElementById("checkoutEmptyNotice");
  let checkoutGuardReady = false;

  const sanitizeItem = (raw) => {
    if (!raw || typeof raw !== "object") return null;

    const id = typeof raw.id === "string" ? raw.id.trim() : "";
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    const category =
      typeof raw.category === "string" && raw.category.trim()
        ? raw.category.trim()
        : "کارگاه آموزشی";

    const price = Number(raw.price);
    const qty = Math.floor(Number(raw.qty));

    if (!id || !title) return null;
    if (!Number.isFinite(price) || price < 0) return null;
    if (!Number.isFinite(qty) || qty < 1) return null;

    return {
      id,
      title,
      category,
      price,
      qty: Math.min(qty, MAX_QTY),
    };
  };

  const sanitizeCart = (rawList) => {
    if (!Array.isArray(rawList)) return [];
    const byId = new Map();

    rawList.forEach((raw) => {
      const item = sanitizeItem(raw);
      if (!item) return;
      const existing = byId.get(item.id);
      if (existing) {
        existing.qty = Math.min(existing.qty + item.qty, MAX_QTY);
      } else {
        byId.set(item.id, item);
      }
    });

    return [...byId.values()];
  };

  const cloneCart = (items) => items.map((item) => ({ ...item }));

  const loadCart = () => {
    if (useMemoryFallback) return cloneCart(memoryCart);

    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      useMemoryFallback = true;
      return cloneCart(memoryCart);
    }

    if (!raw) {
      memoryCart = [];
      return [];
    }

    try {
      const parsed = JSON.parse(raw);
      const cleanItems = sanitizeCart(parsed);
      memoryCart = cleanItems;
      return cloneCart(cleanItems);
    } catch {
      memoryCart = [];
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        useMemoryFallback = true;
      }
      return [];
    }
  };

  const saveCart = (items) => {
    const cleanItems = sanitizeCart(items);
    memoryCart = cleanItems;
    let persisted = !useMemoryFallback;

    if (!useMemoryFallback) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanItems));
      } catch {
        useMemoryFallback = true;
        persisted = false;
      }
    }

    updateUI();
    return persisted;
  };

  const clearCart = () => {
    memoryCart = [];
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      useMemoryFallback = true;
    }
    updateUI();
  };

  const addItem = (item) => {
    const clean = sanitizeItem({ ...item, qty: 1 });
    if (!clean) {
      toast("اطلاعات محصول برای افزودن به سبد خرید معتبر نیست.");
      return;
    }

    const items = loadCart();
    const existing = items.find((x) => x.id === clean.id);
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, MAX_QTY);
    } else {
      items.push(clean);
    }

    const persisted = saveCart(items);
    toast(
      persisted
        ? `«${clean.title}» به سبد خرید اضافه شد.`
        : `«${clean.title}» به‌صورت موقت به سبد خرید اضافه شد (حافظه مرورگر در دسترس نیست).`
    );
  };

  const changeQty = (id, delta) => {
    if (!Number.isInteger(delta)) return;
    let items = loadCart();
    items = items
      .map((x) => (x.id === id ? { ...x, qty: Math.min(x.qty + delta, MAX_QTY) } : x))
      .filter((x) => x.qty > 0);
    saveCart(items);
  };

  const removeItem = (id) => {
    const items = loadCart().filter((x) => x.id !== id);
    saveCart(items);
    toast("آیتم از سبد خرید حذف شد.");
  };

  const renderCartPage = (items) => {
    const listContainer = document.getElementById("cartItemsContainer");
    const emptyState = document.getElementById("cartEmptyState");
    const summaryBox = document.getElementById("cartSummaryBox");
    const totalEl = document.getElementById("cartTotalAmount");
    if (!listContainer) return;

    listContainer.replaceChildren();

    if (items.length === 0) {
      if (emptyState) emptyState.hidden = false;
      if (summaryBox) summaryBox.hidden = true;
      return;
    }

    if (emptyState) emptyState.hidden = true;
    if (summaryBox) summaryBox.hidden = false;

    let subtotal = 0;
    const fragment = document.createDocumentFragment();

    items.forEach((item) => {
      const lineTotal = item.price * item.qty;
      subtotal += lineTotal;

      const row = document.createElement("div");
      row.className = "cart-item";

      const info = document.createElement("div");
      info.className = "cart-item-info";

      const titleEl = document.createElement("h3");
      titleEl.textContent = String(item.title ?? "");

      const metaEl = document.createElement("p");
      metaEl.textContent = `${String(item.category ?? "")} · ${formatToman(item.price)} × ${formatNumberFa(item.qty)}`;

      info.append(titleEl, metaEl);

      const controls = document.createElement("div");
      controls.className = "cart-item-controls";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "qty-btn";
      decBtn.setAttribute("aria-label", "کاهش تعداد");
      decBtn.textContent = "−";
      decBtn.addEventListener("click", () => changeQty(item.id, -1));

      const qtyEl = document.createElement("strong");
      qtyEl.textContent = formatNumberFa(item.qty);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "qty-btn";
      incBtn.setAttribute("aria-label", "افزایش تعداد");
      incBtn.textContent = "+";
      incBtn.addEventListener("click", () => changeQty(item.id, 1));

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "remove-btn";
      removeBtn.textContent = "حذف";
      removeBtn.addEventListener("click", () => removeItem(item.id));

      controls.append(decBtn, qtyEl, incBtn, removeBtn);
      row.append(info, controls);
      fragment.appendChild(row);
    });

    listContainer.appendChild(fragment);
    if (totalEl) totalEl.textContent = formatToman(subtotal);
  };

  const renderCheckoutSummary = (items) => {
    const summaryEl = document.getElementById("checkoutOrderSummary");
    if (!summaryEl) return;

    summaryEl.replaceChildren();

    if (items.length === 0) {
      const emptyMsg = document.createElement("p");
      const shopLink = document.createElement("a");
      shopLink.className = "link";
      shopLink.href = "shop.html";
      shopLink.textContent = "فروشگاه آموزشی";

      emptyMsg.append(
        "سبد خرید شما در حال حاضر خالی است. می‌توانید از ",
        shopLink,
        " کارگاه یا بسته موردنظر را اضافه کنید."
      );
      summaryEl.appendChild(emptyMsg);
      return;
    }

    let total = 0;
    const fragment = document.createDocumentFragment();

    items.forEach((item) => {
      const line = item.price * item.qty;
      total += line;

      const row = document.createElement("div");
      row.className = "row";

      const label = document.createElement("span");
      label.textContent = `${String(item.title ?? "")} (×${formatNumberFa(item.qty)})`;

      const amount = document.createElement("b");
      amount.textContent = formatToman(line);

      row.append(label, amount);
      fragment.appendChild(row);
    });

    const totalRow = document.createElement("div");
    totalRow.className = "row";

    const totalLabel = document.createElement("span");
    totalLabel.textContent = "جمع کل قابل پرداخت";

    const totalAmount = document.createElement("b");
    totalAmount.textContent = formatToman(total);

    totalRow.append(totalLabel, totalAmount);
    fragment.appendChild(totalRow);

    summaryEl.appendChild(fragment);
  };

  const syncCheckoutForm = (items) => {
    if (!checkoutForm || !checkoutGuardReady) return;
    const isEmpty = items.length === 0;
    if (checkoutSubmitBtn) checkoutSubmitBtn.disabled = isEmpty;
    if (checkoutEmptyNotice) checkoutEmptyNotice.hidden = !isEmpty;
  };

  const updateUI = () => {
    const items = loadCart();
    const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll(".cart-count").forEach((el) => {
      el.textContent = formatNumberFa(totalCount);
    });
    renderCartPage(items);
    renderCheckoutSummary(items);
    syncCheckoutForm(items);
  };

  document.querySelectorAll("[data-add-cart]").forEach((btn) => {
    btn.addEventListener("click", () => {
      addItem({
        id: btn.dataset.itemId || "workshop-comm",
        title: btn.dataset.itemTitle || "کارگاه مهارت‌های ارتباط مؤثر",
        price: Number(btn.dataset.itemPrice ?? 1200000),
        category: btn.dataset.itemCategory || "کارگاه آموزشی",
      });
    });
  });

  // R11 + R12: Checkout form is owned exclusively by cart.js.
  // Keep it inert until the submit guard is installed, and disable submission when cart is empty.
  if (checkoutForm && checkoutSubmitBtn) {
    checkoutForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const items = loadCart();
      if (items.length === 0) {
        updateUI();
        toast("سبد خرید شما خالی است؛ ابتدا محصولی از فروشگاه اضافه کنید.");
        return;
      }

      if (!checkoutForm.checkValidity()) {
        checkoutForm.reportValidity();
        return;
      }

      clearCart();
      checkoutForm.reset();
      toast(
        checkoutForm.dataset.success ||
          "سفارش نمایشی شما ثبت شد؛ پرداخت واقعی انجام نشده است."
      );
    });

    checkoutGuardReady = true;
    if (checkoutFallbackNote) checkoutFallbackNote.hidden = true;
  }

  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      updateUI();
    }
  });

  updateUI();
})();