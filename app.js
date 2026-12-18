(() => {
  "use strict";
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => Array.from(root.querySelectorAll(q));
  const on = (selector, fun) => $$(selector).forEach((el) => el.addEventListener("click", (e) => fun(el, e)));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  let en = false;
  const t = (ar, english) => (en ? english : ar);
  const bar = $("#topbar"),
    menu = $(".hamburger"),
    language = $("#language");
  const links = $$(".main-links a"),
    anchors = links.map((el) => $(el.hash));
  function openMenu(open) {
    bar.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
  }
  menu.onclick = () => openMenu(!bar.classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".hamburger")) openMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bar.classList.contains("open")) {
      openMenu(false);
      menu.focus();
    }
  });
  function syncHeader() {
    bar.classList.toggle("solid", scrollY > 24);
    let current = 0;
    anchors.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= innerHeight * 0.34) current = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = links.length - 1;
    links.forEach((a, i) => {
      if (i === current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  let pending = false;
  addEventListener(
    "scroll",
    () => {
      if (!pending)
        requestAnimationFrame(() => {
          syncHeader();
          pending = false;
        });
      pending = true;
    },
    { passive: true },
  );
  addEventListener("resize", () => {
    if (innerWidth > 875) openMenu(false);
    syncHeader();
  });
  syncHeader();
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (items) =>
        items.forEach((item) => {
          if (item.isIntersecting) {
            item.target.classList.add("in-view");
            observer.unobserve(item.target);
          }
        }),
      { rootMargin: "0px 0px -5% 0px" },
    );
    $$(".appear").forEach((el) => observer.observe(el));
  }
  const slides = $$(".slide"),
    heroPics = $$(".scene > *"),
    navButtons = $$("[data-slide]");
  let current = 0;
  function chooseScene(n) {
    current = (n + slides.length) % slides.length;
    slides.forEach((el, i) => {
      el.hidden = i !== current;
      heroPics[i].classList.toggle("active", i === current);
      navButtons[i].setAttribute("aria-pressed", String(i === current));
    });
  }
  on("[data-slide]", (el) => chooseScene(Number(el.dataset.slide)));
  on("[data-move]", (el) => chooseScene(current + Number(el.dataset.move) * (en ? -1 : 1)));
  $("#home").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    chooseScene(current + (e.key === "ArrowLeft" ? 1 : -1) * (en ? -1 : 1));
    navButtons[current].focus({ preventScroll: true });
  });
  let start;
  $("#home").addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  $("#home").addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5)
        chooseScene(current + Math.sign(dx) * (en ? -1 : 1));
      start = null;
    },
    { passive: true },
  );

  // App availability is shared with visitors before directing them to the demo or WhatsApp.
  const apps = $("#apps");
  function setApp(k) {
    $$("[data-choice]").forEach((el, i) => el.setAttribute("aria-pressed", String(k === i)));
    $$("[data-choice-panel]").forEach((el) => {
      el.hidden = Number(el.dataset.choicePanel) !== k;
    });
  }
  on("[data-choice]", (el) => setApp(+el.dataset.choice));
  on("[data-app]", (el) => {
    setApp(+el.dataset.app);
    apps.showModal();
  });
  on("[data-dismiss]", (el) => el.closest("dialog").close());
  on("dialog", (el, e) => {
    if (e.target !== el) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) el.close();
  });

  // Drafts stay in this dialog until the visitor chooses an action.
  const feedback = $("#feedback"),
    form = $("#feedback-form");
  const topic = $("#topic"),
    message = $("#message"),
    reply = $("#reply");
  const status = $("#draft-status"),
    manual = $("#manual-copy");
  on("[data-info]", (button) => document.getElementById(button.dataset.info).showModal());
  function updateDraft() {
    $("#cause-hint").hidden = topic.value !== "cause";
    message.setCustomValidity("");
    status.textContent = "";
    manual.hidden = true;
    manual.value = "";
  }
  on("[data-feedback]", (button) => {
    topic.value = button.dataset.feedback;
    updateDraft();
    feedback.showModal();
  });
  feedback.addEventListener("close", () => {
    form.reset();
    updateDraft();
  });
  form.addEventListener("input", updateDraft);
  function draft() {
    if (!message.value.trim()) {
      message.setCustomValidity(t("اكتب تفاصيل رسالتك.", "Enter a message."));
      message.reportValidity();
      return null;
    }
    const subject = "AWN — " + topic.selectedOptions[0].textContent.trim();
    const body = [message.value.trim()];
    if (reply.value.trim()) body.push(t("للرد", "Reply to") + " — " + reply.value.trim());
    return { subject, body: body.join("\n\n") };
  }
  function offerCopy(text) {
    manual.value = text;
    manual.hidden = false;
    manual.focus();
    manual.select();
    status.textContent = t(
      "انسخ النص المحدد وأرسله لبريد عَون.",
      "Copy the selected text and email it to AWN.",
    );
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = draft();
    if (!data) return;
    const uri =
      "mailto:awntaxi@gmail.com?subject=" +
      encodeURIComponent(data.subject) +
      "&body=" +
      encodeURIComponent(data.body.replace(/\n/g, "\r\n"));
    // Avoid truncating long encoded drafts in mail clients.
    if (uri.length > 2000) {
      offerCopy(data.subject + "\n\n" + data.body);
      return;
    }
    status.textContent = t(
      "راجع الرسالة بتطبيق البريد واضغط إرسال.",
      "Review the draft and press Send in your email app.",
    );
    location.href = uri;
  });
  on("#copy-message", async () => {
    const data = draft();
    if (!data) return;
    const text = data.subject + "\n\n" + data.body;
    try {
      await navigator.clipboard.writeText(text);
      if (feedback.open)
        status.textContent = t("نسخنا الرسالة. بعدك تحتاج ترسلها.", "Copied. You still need to send it.");
    } catch {
      if (feedback.open) offerCopy(text);
    }
  });

  // AWN's rider walkthrough is local. It never initiates bookings, calls or payments.
  const phone = $("#ridePhone"),
    dst = $("#dest"),
    line = $("#route"),
    ink = $("#driven"),
    car = $("#miniCar"),
    pointer = $("#tripArrow"),
    aim = $("#tripPin");
  const demoPlay = $("#tourPlay"),
    demoReplay = $("#tourRestart");
  const tripSteps = $$("#ride .step"),
    pages = $$(".screenPage");
  const routes = [
    { path: "M132 177 L100 161 74 161 42 184", fare: "2,750", time: 9 },
    { path: "M132 177 L167 188 200 205 247 221 278 221", fare: "2,750", time: 13 },
    { path: "M132 177 L167 188 172 146 172 116 220 122 248 136", fare: "2,750", time: 15 },
    { path: "M132 177 L167 188 200 205", fare: "2,000", time: 6 },
    { path: "M132 177 L167 188 154 220 143 249 119 286", fare: "2,500", time: 8 },
  ];
  const pickupPath = "M265 192 L226 174 172 146 167 188 132 177";
  function showRoad(shape) {
    for (const el of [line, ink, $("#routeBase")]) el.setAttribute("d", shape);
    rideLength = line.getTotalLength();
    const end = line.getPointAtLength(rideLength);
    ink.setAttribute("stroke-dasharray", rideLength + " " + rideLength);
    aim.setAttribute("transform", "translate(" + end.x + " " + end.y + ")");
  }
  const scenes = ["home", "map", "map", "map", "map", "rate"];
  const schedule = [4900, 4800, 5400, 2400, 7800, 1800];
  const chapterAt = [0, 1, 2, 2, 3, 4],
    goTo = [0, 1, 2, 4, 5];
  let phase = 0,
    progressMs = 0,
    page = "home",
    isRunning = false,
    inView = false,
    started = false;
  let rideFrame = 0,
    timeStamp = 0,
    stars = 0,
    extra = "",
    toastId,
    seenTip = "",
    rideLength = 1,
    finished = false;
  const banner = $("#appToast");
  function toast(text) {
    clearTimeout(toastId);
    banner.textContent = text;
    banner.hidden = false;
    toastId = setTimeout(() => {
      banner.hidden = true;
    }, 2750);
  }
  function selectPage(name) {
    page = name;
    phone.setAttribute("data-view", name);
    banner.hidden = true;
    pages.forEach((p) => {
      p.hidden = p.dataset.page !== name;
    });
    $(".tabBar").hidden = !["home", "account", "offers"].includes(name);
    $$(".tabBar button").forEach((el) => el.setAttribute("aria-pressed", String(el.dataset.panel === name)));
  }
  function setStars(n) {
    stars = n;
    $$("[data-star]").forEach((el, i) => el.setAttribute("aria-pressed", String(i < n)));
  }
  function formatFare() {
    return routes[dst.selectedIndex].fare + t(" د.ع", " IQD");
  }
  function appLabel() {
    const destination = dst.selectedOptions[0].textContent;
    $("#locationLabel").textContent =
      phase === 4 ? destination : t("المنزل · الإدارة المحلية، البهو", "Home · Al-Idara, Al-Bahou");
    $("#price").textContent = formatFare();
    $("#movingTo").textContent = t("بالطريق إلى ", "On the way to ") + destination;
    $("#rateFare").textContent = formatFare() + t("  ·  كاش", "  ·  Cash");
    $("#review").placeholder = t("اكتب ملاحظتك (اختياري)", "Add a note (optional)");
    if (extra && page === "extra") showDetails(extra);
    updatePlayback();
  }
  function updatePlayback() {
    $("use", demoPlay).setAttribute("href", isRunning ? "#i-pause" : "#i-play");
    $("span", demoPlay).textContent = isRunning
      ? t("إيقاف مؤقت", "Pause demo")
      : t(finished ? "أعد العرض" : "شغّل العرض", finished ? "Play again" : "Play demo");
    demoPlay.setAttribute("aria-pressed", String(isRunning));
  }
  function prepareMap() {
    const trip = routes[dst.selectedIndex],
      meeting = phase === 2 || phase === 3;
    showRoad(meeting ? pickupPath : trip.path);
    car.setAttribute("visibility", meeting ? "visible" : "hidden");
    pointer.setAttribute("visibility", meeting ? "hidden" : "visible");
    const sheet = meeting ? "meet" : phase === 1 ? "choose" : "drive";
    $$("[data-info]").forEach((el) => {
      el.hidden = el.dataset.info !== sheet;
    });
    $("#rideLabel").setAttribute("data-mode", sheet);
  }
  let previousMinute = -1;
  function paintPhase() {
    const frac = Math.min(1, progressMs / schedule[phase]);
    const part = chapterAt[phase];
    const sectionProgress = phase === 2 ? frac * 0.7 : phase === 3 ? 0.7 + frac * 0.3 : frac;
    tripSteps.forEach((step, i) => {
      $(".trackLine", step).style.width = (i < part ? 100 : i === part ? sectionProgress * 100 : 0) + "%";
    });
    $(".taxiOrder").classList.toggle("demoTap", isRunning && phase === 0 && frac > 0.87);
    $(".submitRide").classList.toggle("demoTap", isRunning && phase === 1 && frac > 0.86);
    if (phase === 5 && isRunning) {
      const target = Math.min(5, Math.max(0, Math.floor((frac - 0.2) * 9)));
      if (stars !== target) setStars(target);
    }
    if (page !== "map") return;
    const at = phase === 1 ? 0 : phase === 3 ? 1 : frac * frac * (3 - 2 * frac);
    const here = line.getPointAtLength(rideLength * at);
    const next = line.getPointAtLength(Math.min(rideLength, rideLength * at + 2.4));
    const angle = 90 + (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
    const position = "translate(" + here.x + " " + here.y + ")";
    car.setAttribute("transform", position);
    pointer.setAttribute("transform", position + " rotate(" + angle + ")");
    ink.setAttribute("stroke-dashoffset", String(rideLength * (1 - at)));
    const trip = routes[dst.selectedIndex];
    const mins = Math.max(1, Math.ceil((phase === 2 ? 4 : trip.time) * (1 - at)));
    if (previousMinute === mins) return;
    previousMinute = mins;
    $("#rideLabel").textContent =
      phase === 1
        ? t("الرحلة التقريبية · ", "Travel time · ") + trip.time + t(" دقيقة", " min")
        : phase === 2
          ? t("الكابتن يوصلك خلال ", "Pickup in ") + mins + t(" د", " min")
          : phase === 3
            ? t("الكابتن وصل", "Your driver is here")
            : t("رحلة نشطة", "Ride in progress");
    $("#eta").textContent = t("توصل خلال ", "Arriving in ") + mins + t(" د", " min") + "  ·  " + formatFare();
  }
  function advanceRide(now) {
    rideFrame = 0;
    if (!isRunning || !inView || document.hidden) return;
    progressMs += Math.min(Math.max(0, now - timeStamp), 110);
    timeStamp = now;
    paintPhase();
    if (progressMs >= schedule[phase]) {
      if (phase === 5) {
        finished = true;
        setStars(5);
        run(false);
        return;
      }
      displayRide(phase + 1);
      return;
    }
    requestTick();
  }
  function requestTick() {
    if (!rideFrame && isRunning && inView && !document.hidden) rideFrame = requestAnimationFrame(advanceRide);
  }
  function run(value) {
    isRunning = value;
    timeStamp = performance.now();
    cancelAnimationFrame(rideFrame);
    rideFrame = 0;
    updatePlayback();
    requestTick();
  }
  function displayRide(n, autoplay = true) {
    started = true;
    extra = "";
    phase = n;
    progressMs = 0;
    previousMinute = -1;
    finished = false;
    selectPage(scenes[phase]);
    tripSteps.forEach((el, k) => el.setAttribute("aria-pressed", String(k === chapterAt[phase])));
    if (page === "map") prepareMap();
    if (phase === 0 || phase === 5) {
      setStars(0);
      seenTip = "";
      $("#review").value = "";
      $$("[data-tag]")
        .concat($$("[data-tip]"))
        .forEach((el) => el.setAttribute("aria-pressed", "false"));
    }
    appLabel();
    run(autoplay);
    paintPhase();
  }
  function moveToPhone() {
    if (innerWidth < 741)
      phone.scrollIntoView({ block: "center", behavior: reduce.matches ? "instant" : "smooth" });
  }
  on("[data-step]", (el) => {
    const n = goTo[Number(el.dataset.step)];
    displayRide(n, n !== 1 && (!reduce.matches || n === 2 || n === 4));
    moveToPhone();
  });
  on("[data-scene]", (el) => {
    const n = Number(el.dataset.scene);
    displayRide(n, n === 2 || n === 4);
    if (n === 1) {
      dst.focus({ preventScroll: true });
      try {
        dst.showPicker();
      } catch {}
    }
  });
  function replayRide() {
    dst.selectedIndex = 0;
    displayRide(0, true);
    moveToPhone();
  }
  demoReplay.onclick = replayRide;
  demoPlay.onclick = () => {
    if (finished || page !== scenes[phase]) {
      replayRide();
      return;
    }
    if (!isRunning) moveToPhone();
    started = true;
    run(!isRunning);
  };
  function visibilityChanged(visible) {
    inView = visible;
    if (!visible || document.hidden) {
      cancelAnimationFrame(rideFrame);
      rideFrame = 0;
      return;
    }
    if (!started && !reduce.matches) {
      displayRide(0, true);
      return;
    }
    timeStamp = performance.now();
    requestTick();
  }
  selectPage("home");
  appLabel();
  if ("IntersectionObserver" in window) {
    const viewer = new IntersectionObserver(
      (entries) => visibilityChanged(entries[0].isIntersecting && entries[0].intersectionRatio >= 0.38),
      { threshold: [0, 0.38, 0.6] },
    );
    viewer.observe(phone);
  } else inView = true;
  document.addEventListener("visibilitychange", () => visibilityChanged(inView));
  dst.addEventListener("pointerdown", () => run(false));
  dst.addEventListener("focus", () => run(false));
  dst.addEventListener("change", () => displayRide(1, false));
  on("[data-star]", (el) => {
    run(false);
    finished = true;
    setStars(+el.dataset.star);
    updatePlayback();
  });
  on("[data-tag]", (el) => {
    run(false);
    el.setAttribute("aria-pressed", String(el.getAttribute("aria-pressed") !== "true"));
  });
  on("[data-tip]", (el) => {
    run(false);
    seenTip = seenTip === el.dataset.tip ? "" : el.dataset.tip;
    $$("[data-tip]").forEach((v) => v.setAttribute("aria-pressed", String(seenTip === v.dataset.tip)));
  });
  $("#review").addEventListener("focus", () => run(false));
  $("#rateSubmit").onclick = () => {
    run(false);
    if (!stars) {
      toast(t("اختار عدد النجوم أولاً", "Choose a star rating first"));
      return;
    }
    finished = true;
    selectPage("done");
    updatePlayback();
    $("#rateSummary").textContent = "★".repeat(stars) + "☆".repeat(5 - stars);
    $("#review").value = "";
  };
  const moreInfo = {
    lines: [
      ["الخطوط", "Regular routes"],
      [
        "خطوط يومية للطلاب والموظفين، من البيت للجامعة أو الدوام.",
        "Regular routes from home to university or work.",
      ],
    ],
    trips: [
      ["رحلاتي", "My rides"],
      ["المنزل · الإدارة المحلية، البهو · جامعة ذي قار", "Home · Al-Idara, Al-Bahou · University of Dhi Qar"],
      ["المنزل · الجامعة الوطنية", "Home · National University"],
    ],
    family: [
      ["موقع العائلة", "Family location"],
      ["زينب · آخر تحديث قبل ٤ دقائق", "Zainab · Updated 4 min ago"],
      ["بابا · آخر تحديث قبل دقيقتين", "Dad · Updated 2 min ago"],
    ],
    places: [
      ["الأماكن المحفوظة", "Saved places"],
      ["المنزل · الإدارة المحلية، البهو", "Home · Al-Idara, Al-Bahou"],
      ["الشغل · شارع الحبوبي", "Work · Al-Haboubi Street"],
      ["جامعة ذي قار", "University of Dhi Qar"],
    ],
    funds: [
      ["المحفظة", "Wallet"],
      ["الرصيد المتاح · 15,000 د.ع", "Available balance · 15,000 IQD"],
      ["محفظة عون · افتراضي", "AWN wallet · Default"],
      ["كاش", "Cash"],
      ["زين كاش", "Zain Cash"],
    ],
    help: [
      ["الدعم الفني", "Support"],
      ["شلون نكدر نساعدك؟", "How can we help you?"],
      ["مشكلة برحلة", "Ride issues"],
      ["الأجرة والدفع", "Fare and payment"],
      ["الكابتن", "Driver"],
    ],
  };
  function showDetails(key) {
    extra = key;
    const [heading, ...rows] = moreInfo[key];
    $("#extraTitle").textContent = t(...heading);
    $("#extraBody").replaceChildren(
      ...rows.map((pair) => {
        const item = document.createElement("p");
        item.className = "shortRow";
        item.textContent = t(...pair);
        return item;
      }),
    );
  }
  on("[data-panel]", (el) => {
    started = true;
    run(false);
    const key = el.dataset.panel;
    if (key === "home") {
      displayRide(0, false);
      return;
    }
    if (key in moreInfo) {
      selectPage("extra");
      showDetails(key);
    } else {
      extra = "";
      selectPage(key);
    }
  });
  on("[data-return]", () => {
    if (page === "extra" && extra !== "lines") {
      extra = "";
      selectPage("account");
      return;
    }
    if (page === "map" && phase !== 1) displayRide(1, false);
    else displayRide(0, false);
  });
  on("[data-msg]", (el) => {
    const what = el.dataset.msg;
    if (what === "coupon") {
      const copied = () => toast(t("نسخت الكود التجريبي NAS30", "Demo code NAS30 copied"));
      const manual = () => toast(t("الكود التجريبي هو NAS30", "Demo code is NAS30"));
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText("NAS30").then(copied, manual);
      else manual();
    } else {
      toast(
        what === "sos"
          ? t(
              "هذا عرض توضيحي فقط. زر الطوارئ غير متصل.",
              "Demo only. This button cannot contact emergency services.",
            )
          : t(
              "هذا الزر للعرض فقط. ما تم اتصال أو إرسال أي بيانات.",
              "Preview only. No calls or messages were sent.",
            ),
      );
    }
  });
  function labelRoute() {
    previousMinute = -1;
    appLabel();
    paintPhase();
  }

  const textItems = $$("[data-en]").map((el) => [el, el.textContent, el.dataset.en]);
  const labelItems = $$("[data-label]").map((el) => [el, el.getAttribute("aria-label"), el.dataset.label]);
  const title = document.title;
  function translate(english) {
    en = english;
    root.lang = en ? "en" : "ar";
    root.dir = en ? "ltr" : "rtl";
    document.title = t(title, "AWN | Your ride. A little more good.");
    $("span", language).textContent = t("EN", "عربي");
    textItems.forEach(([el, ar, eng]) => {
      el.textContent = t(ar, eng);
    });
    labelItems.forEach(([el, ar, eng]) => el.setAttribute("aria-label", t(ar, eng)));
    labelRoute();
    syncHeader();
  }
  language.onclick = () => {
    translate(!en);
    try {
      localStorage.setItem("aoun-language", root.lang);
    } catch {}
  };
  try {
    if (localStorage.getItem("aoun-language") === "en") translate(true);
  } catch {}
})();
