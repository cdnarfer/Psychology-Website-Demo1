/* ==========================================================================
   Interactive Self-Awareness Quiz — Back Navigation, Persian Digits & Results
   ========================================================================== */
(() => {
  const quiz = document.getElementById("quiz");
  if (!quiz) return;

  const { toFaDigits } = window.psyUtils || { toFaDigits: (s) => String(s) };

  const questions = [
    {
      title: "در هفته گذشته چقدر برای انجام فعالیت‌های روزمره تمرکز و آرامش ذهنی داشته‌اید؟",
      options: ["به‌سختی و با آشفتگی زیاد", "کمتر از معمول", "تقریباً مثل همیشه", "به‌خوبی و با تمرکز بالا"],
    },
    {
      title: "هنگام مواجهه با یک موقعیت دشوار یا تنش‌زا معمولاً چه واکنشی دارید؟",
      options: ["سردرگم یا بسیار مضطرب می‌شوم", "به زمان طولانی برای آرام‌شدن نیاز دارم", "از چند راهکار ساده کمک می‌گیرم", "معمولاً می‌توانم هیجانم را مدیریت کنم"],
    },
    {
      title: "در برنامه روزانه چقدر برای استراحت و نیازهای عاطفی خود وقت می‌گذارید؟",
      options: ["تقریباً هیچ‌وقت", "به‌ندرت", "گاهی اوقات", "به‌صورت منظم و آگاهانه"],
    },
    {
      title: "در مجموع، کیفیت ارتباط و تعادل فعلی زندگی خود را چگونه ارزیابی می‌کنید؟",
      options: ["دشوار و فرساینده", "کمی نامتعادل", "نسبتاً متعادل", "پایدار و رضایت‌بخش"],
    },
  ];

  let current = 0;
  const answers = new Array(questions.length).fill(undefined);

  const stepEl = document.getElementById("qstep");
  const barEl = document.getElementById("qbar");
  const titleEl = document.getElementById("qtitle");
  const optsEl = document.getElementById("qopts");
  const prevBtn = document.getElementById("qprev");
  const nextBtn = document.getElementById("qnext");

  const getInterpretation = (score) => {
    if (score <= 4) {
      return {
        level: "نیاز بالا به توجه و خودمراقبتی",
        summary:
          "پاسخ‌های شما نشان می‌دهد در این بازه زمانی ممکن است فشار روانی یا خستگی عاطفی بیشتری را تجربه کنید. اختصاص زمان برای گفت‌وگو با یک متخصص می‌تواند به شفاف‌تر شدن مسیر کمک کند.",
        links: [
          { text: "مطالعه مقاله: شناخت هیجان‌ها از کجا آغاز می‌شود؟", href: "article.html" },
          { text: "مشاهده خدمت مشاوره فردی", href: "service-single.html" },
          { text: "رزرو نوبت مشاوره حضوری", href: "appointment.html?service=individual" },
        ],
      };
    }
    if (score <= 8) {
      return {
        level: "تعادل نسبی با ظرفیت بهبود",
        summary:
          "شما در بسیاری از موقعیت‌ها توان مدیریت شرایط را دارید، اما تقویت مهارت‌های تنظیم هیجان و تعیین مرزهای سالم می‌تواند آرامش روزمره شما را به‌شکل محسوسی افزایش دهد.",
        links: [
          { text: "مطالعه مقاله: اهمیت مرزهای شخصی در روابط", href: "article.html" },
          { text: "آشنایی با کارگاه خودشناسی و تنظیم هیجان", href: "workshop-single.html" },
          { text: "رزرو جلسه ارزیابی حضوری", href: "appointment.html?service=stress" },
        ],
      };
    }
    return {
      level: "پایداری و آگاهی مناسب",
      summary:
        "پاسخ‌های شما بیانگر توجه خوب به نیازهای درونی و مهارت‌های سازنده در مدیریت چالش‌هاست. استمرار در مطالعه و کارگاه‌های رشد فردی می‌تواند این روند مثبت را حفظ کند.",
      links: [
        { text: "مطالعه مجله روانشناسی", href: "blog.html" },
        { text: "مشاهده کارگاه‌های رشد فردی", href: "workshops.html" },
      ],
    };
  };

  const renderQuestion = () => {
    const q = questions[current];
    const total = questions.length;

    stepEl.textContent = `پرسش ${toFaDigits(current + 1)} از ${toFaDigits(total)}`;
    titleEl.textContent = q.title;
    barEl.style.width = `${((current + 1) / total) * 100}%`;

    optsEl.innerHTML = "";
    q.options.forEach((label, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option";
      if (answers[current] === idx) btn.classList.add("chosen");
      btn.textContent = label;
      btn.setAttribute("aria-pressed", String(answers[current] === idx));
      btn.addEventListener("click", () => {
        answers[current] = idx;
        renderQuestion();
      });
      optsEl.appendChild(btn);
    });

    if (prevBtn) {
      prevBtn.disabled = current === 0;
    }

    if (nextBtn) {
      nextBtn.disabled = answers[current] === undefined;
      nextBtn.textContent = current === total - 1 ? "مشاهده نتیجه ←" : "پرسش بعدی ←";
    }
  };

  const renderResult = () => {
    const score = answers.reduce((sum, val) => sum + Number(val || 0), 0);
    const maxScore = questions.length * 3;
    const interp = getInterpretation(score);

    const recList = interp.links
      .map((item) => `<li><a href="${item.href}">${item.text}</a></li>`)
      .join("");

    quiz.innerHTML = `
      <div class="quiz-result-card">
        <span class="quiz-score-badge">امتیاز نمونه: ${toFaDigits(score)} از ${toFaDigits(maxScore)}</span>
        <h2>${interp.level}</h2>
        <p>${interp.summary}</p>
        <div class="quiz-recommendations">
          <h3>منابع و گام‌های پیشنهادی</h3>
          <ul>${recList}</ul>
        </div>
        <div class="notice">
          این پرسش‌نامه صرفاً یک ابزار آموزشی و خودشناسی در نسخه دمو است و به‌هیچ‌وجه جایگزین ارزیابی بالینی یا تشخیص تخصصی نیست. پاسخ‌های شما ذخیره نمی‌شوند.
        </div>
        <div class="quiz-nav">
          <button class="btn outline" type="button" id="qrestart">انجام دوباره آزمون</button>
          <a class="btn primary" href="appointment.html">رزرو نوبت حضوری ←</a>
        </div>
      </div>
    `;

    const restartBtn = document.getElementById("qrestart");
    if (restartBtn) {
      restartBtn.addEventListener("click", () => window.location.reload());
    }
  };

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (current > 0) {
        current--;
        renderQuestion();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (answers[current] === undefined) return;
      if (current < questions.length - 1) {
        current++;
        renderQuestion();
      } else {
        renderResult();
      }
    });
  }

  renderQuestion();
})();
