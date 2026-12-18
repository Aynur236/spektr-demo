(() => {
  const S = window.SITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const get = (path) => path.split(".").reduce((o, k) => (o ? o[k] : undefined), S);
  const rub = (n) => n.toLocaleString("ru-RU").replace(/,/g, " ") + " ₽";
  const wa = (text) => S.telegram ? `https://t.me/${S.telegram}?text=${encodeURIComponent(text)}` : `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- привязка текстов и ссылок ---------- */
  $$("[data-bind]").forEach((el) => { const v = get(el.dataset.bind); if (v != null) el.textContent = v; });
  if (S.logoHtml) $(".logo").innerHTML = S.logoHtml;
  const hrefs = {
    ig: `https://www.instagram.com/${S.instagram}/`,
    realSite: S.realSite,
    route: `https://yandex.ru/maps/?text=${encodeURIComponent(S.city + ", " + S.address)}`,
  };
  $$("[data-href]").forEach((el) => { el.href = hrefs[el.dataset.href]; });

  /* ---------- главный экран: фары → надпись ---------- */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.remove("intro");
  $("#hero").classList.add("lit");

  /* ---------- волна при нажатии на кнопки ---------- */
  const RIPPLE = ".btn, .chip, .opt, .quiz-back";
  const MIN_VISIBLE = 220, FADE = 320, MAX = 4;
  const spawn = (el, cx, cy) => {
    const r = el.getBoundingClientRect();
    const x = cx === undefined ? r.width / 2 : cx - r.left, y = cy === undefined ? r.height / 2 : cy - r.top;
    const reach = Math.max(Math.hypot(x, y), Math.hypot(r.width - x, y), Math.hypot(x, r.height - y), Math.hypot(r.width - x, r.height - y));
    const old = el.querySelectorAll(".rp"); if (old.length >= MAX) old[0].remove();
    const s = document.createElement("span");
    s.className = "rp"; s.setAttribute("aria-hidden", "true");
    s.style.left = x + "px"; s.style.top = y + "px"; s.style.setProperty("--s", (reach * 2) / 40);
    s._born = performance.now();
    el.appendChild(s);
    requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add("on")));
    return s;
  };
  const release = (s) => {
    if (!s || s._gone) return; s._gone = true;
    const wait = Math.max(0, MIN_VISIBLE - (performance.now() - s._born));
    setTimeout(() => { s.classList.add("out"); setTimeout(() => s.remove(), FADE); }, wait);
  };
  const live = new Map();
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = e.target.closest(RIPPLE); if (!el || el.disabled) return;
    live.set(e.pointerId, spawn(el, e.clientX, e.clientY));
  });
  const end = (e) => { release(live.get(e.pointerId)); live.delete(e.pointerId); };
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, end));
  addEventListener("blur", () => { live.forEach(release); live.clear(); });
  document.addEventListener("keydown", (e) => {
    if (e.repeat || (e.key !== " " && e.key !== "Enter")) return;
    const el = e.target.closest && e.target.closest(RIPPLE); if (!el || el.disabled) return;
    release(spawn(el));
  });

  /* ---------- шапка и нижняя панель ---------- */
  const top = $(".top"), mbar = $(".mbar"), bar = $(".demo-bar");
  const setBar = () => document.documentElement.style.setProperty("--bar", bar.offsetHeight + "px");
  setBar(); addEventListener("resize", setBar);
  const onScroll = () => {
    const y = scrollY;
    top.classList.toggle("stuck", y > 60);
    mbar.classList.toggle("on", y > innerHeight * 0.8);
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- доверие, шаги, марки, обучение, вопросы ---------- */
  $("#trust").innerHTML = S.trust.map(([b, t]) => `<li><b>${esc(b)}</b><span>${esc(t)}</span></li>`).join("");
  $("#steps").innerHTML = S.steps.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");
  const br = S.brands.map((b) => `<span>${esc(b)}</span>`).join("");
  $("#brands").innerHTML = br + br;
  $("#schoolPoints").innerHTML = S.school.points.map((p) => `<li>${esc(p)}</li>`).join("");
  $("#faqList").innerHTML = S.faq.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  $("#modes-list").innerHTML = S.modes.map((m) => `<li>${esc(m)}</li>`).join("");

  /* ---------- карточки услуг: фото из рилсов, фильтр, «показать ещё» ---------- */
  const catName = Object.fromEntries(S.cats);
  const FIRST = 6;
  const priceHtml = (s) => s.price ? `<span class="price">${rub(s.price)}<small>${esc(s.unit || "")}</small></span>` : `<span class="price">${esc(s.priceText || "")}</span>`;
  $("#cards").innerHTML = S.services.map((s) => `
    <article class="card" data-cat="${s.cat}">
      <img class="card-img" src="${s.img}" alt="" loading="lazy" width="536" height="670">
      <div class="card-top">
        <p class="tag">${esc(s.time)}</p>
        <h3>${esc(s.name)}</h3>
        <p class="desc">${esc(s.desc)}</p>
      </div>
      <div class="card-foot">
        ${priceHtml(s)}
        ${s.price
          ? `<a class="card-go" href="#calc" aria-label="Посчитать">→</a>`
          : `<a class="card-go" href="#how" aria-label="Как пользоваться">→</a>`}
      </div>
    </article>`).join("");
  $$(".card").forEach((c) => { c.hidden = false; });
  $("#moreBtn").parentElement.hidden = true;

  /* ---------- светлая / тёмная тема ---------- */
  const themeBtn = $("#themeBtn");
  const setTheme = (t) => {
    if (t === "light") document.documentElement.dataset.theme = "light"; else delete document.documentElement.dataset.theme;
    themeBtn.setAttribute("aria-label", t === "light" ? "Тёмная тема" : "Светлая тема");
    document.querySelector('meta[name="theme-color"]').content = t === "light" ? "#f5f4f1" : "#060606";
    try { localStorage.setItem("theme", t); } catch (e) {}
  };
  setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  themeBtn.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light"));

  /* ---------- калькулятор: минуты × тариф ---------- */
  const C = S.calc;
  const mW = $("#minWash"), rt = $("#rate"), mV = $("#minVac");
  rt.value = C.rate; rt.min = C.rateMin; rt.max = C.rateMax; mW.value = C.defaultMin;
  $("#rateNote").textContent = C.rateNote;
  $("#presets").innerHTML = C.presets.map(([n, t]) => `<label><input type="radio" name="pre" value="${n}"><span>${esc(t)}</span></label>`).join("");
  $("#presets").addEventListener("change", (e) => { mW.value = e.target.value; render(); });
  const min = (n) => n + " мин";
  function render() {
    const w = +mW.value, r = +rt.value, v = +mV.value;
    $("#minWashOut").textContent = min(w); $("#rateOut").textContent = r + " ₽/мин"; $("#minVacOut").textContent = min(v);
    const a = w * r, b = v * C.vacRate, total = a + b;
    $("#sum").textContent = rub(total);
    $("#sumList").innerHTML = (w ? `<li><span>Мойка: ${w} мин × ${r} ₽</span><b>${rub(a)}</b></li>` : "") + (v ? `<li><span>Пылесос: ${v} мин × ${C.vacRate} ₽</span><b>${rub(b)}</b></li>` : "") || `<li class="empty">Сдвиньте ползунки</li>`;
    $$("input[name=pre]").forEach((i) => { i.checked = +i.value === w; });
    const hint = $("#sumHint");
    hint.hidden = false;
    hint.textContent = total >= 1000 ? `При пополнении баланса от 1 000 ₽ бонусами вернётся ${C.cashback}% (по их посту): ${rub(Math.round(total * C.cashback / 100))} на следующую мойку.` : `Пополнение баланса от 1 000 ₽ даёт ${C.cashback}% бонусами на следующую мойку.`;
    const mb = $("#mbarCalc");
    if (total) { mb.textContent = "Итого " + rub(total); mb.href = "#sum"; } else { mb.textContent = "Посчитать"; mb.href = "#calc"; }
  }
  [mW, rt, mV].forEach((el) => el.addEventListener("input", render));
  render();

  /* ---------- карта: грузим, когда доскроллили ---------- */
  const map = $("#map");
  new IntersectionObserver((en, ob) => {
    if (!en[0].isIntersecting) return; ob.disconnect();
    map.innerHTML = `<iframe title="Карта: ${esc(S.city + ", " + S.address)}" loading="lazy" src="https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(S.city + ", " + S.address)}&z=16"></iframe>`;
  }, { rootMargin: "300px" }).observe(map);

  /* ---------- появление блоков ---------- */
  if (!reduce) {
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: 0.12 });
    $$(".head, .card, .steps li, .modes li, .pack-grid > *, .calc-grid > *, .school-grid > *, .booking-grid > *, .contacts-grid > *").forEach((el) => { el.classList.add("rv"); io.observe(el); });
  }
})();
