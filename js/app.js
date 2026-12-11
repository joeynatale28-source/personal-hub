/* Life Hub — UI-only dashboard. No backend: everything saves to this browser (localStorage). */
(function () {
  "use strict";
  const D = window.LH_DATA;
  const KEY = "lifehub.v1";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- dates ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const daysBetween = (a, b) => Math.round((parse(ymd(b)) - parse(ymd(a))) / 86400000);
  const isWeekday = (d) => d.getDay() >= 1 && d.getDay() <= 5;
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const fmtDate = (d, o) => d.toLocaleDateString("en-US", o || { weekday: "long", month: "long", day: "numeric" });
  const fmtShort = (d) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  function fmtTime(t) {
    const [h, m] = t.split(":").map(Number);
    if (state.settings.clock24) return `${pad(h)}:${pad(m)}`;
    return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
  }
  const fmtRange = (a, b) => `${fmtTime(a)}–${fmtTime(b)}`;
  const relDays = (n) => n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} ago` : `In ${n} days`;

  /* ---------- state ---------- */
  const defaults = () => ({
    settings: {
      morningTime: "05:30",
      anchor: null, // { date: "YYYY-MM-DD", day: 1|2 }
      homeOrder: ["clock", "morning", "meet", "times", "week"],
      homeHidden: [],
      navOrder: ["home", "school", "study", "swim", "calendar", "apps", "ai", "admin"],
      navHidden: [],
      clock24: false,
      reduceMotion: false,
      announcement: "",
      links: clone(D.links),
      studyLinks: clone(D.studyLinks)
    },
    dismissedAnn: null,
    done: {},
    weak: {},
    weakExtra: [],
    briefing: { forDate: null, text: null, special: "", extra: [], annText: null, swimNote: "", status: "draft" },
    history: [],
    muse: { revoked: false, lastSignIn: null },
    session: "owner"
  });
  let state = load();
  function load() {
    const base = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!raw) return base;
      const s = Object.assign(base, raw);
      s.settings = Object.assign(defaults().settings, raw.settings || {});
      s.briefing = Object.assign(defaults().briefing, raw.briefing || {});
      s.muse = Object.assign(defaults().muse, raw.muse || {});
      return s;
    } catch (e) { return base; }
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  /* ---------- icons ---------- */
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
    school: '<path d="M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h11"/>',
    study: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11"/>',
    swim: '<path d="M2 16c2 0 2-1.5 4-1.5S8 16 10 16s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M2 20c2 0 2-1.5 4-1.5S8 20 10 20s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><circle cx="16" cy="6" r="2"/><path d="M6 12l4-4 3 3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    apps: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    ai: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/><path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2"/>',
    admin: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    ext: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    login: '<path d="M15 3h4a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-4"/><path d="M10 17l5-5-5-5M15 12H3"/>',
    logout: '<path d="M9 3H5a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l8 5V5L7 10H4a1 1 0 0 0-1 1z"/><path d="M19 9a4 4 0 0 1 0 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>'
  };
  const icon = (n, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;

  const NAV = {
    home: { label: "Home", icon: "home" },
    school: { label: "School", icon: "school" },
    study: { label: "Study", icon: "study" },
    swim: { label: "Swim", icon: "swim" },
    calendar: { label: "Calendar", icon: "calendar" },
    apps: { label: "Apps", icon: "apps" },
    ai: { label: "AI Dashboard", icon: "ai" },
    admin: { label: "Admin", icon: "admin" }
  };
  const WIDGETS = {
    clock: "Time, date and weather",
    morning: "Good Morning",
    meet: "Next meet countdown",
    times: "Best times and goal",
    week: "Next 7 days"
  };

  /* ---------- toast / modal ---------- */
  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg;
    $("#toasts").appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }
  function openModal(html, cls = "") {
    closeModal();
    const b = document.createElement("div");
    b.className = "backdrop"; b.id = "modal";
    b.innerHTML = `<div class="dialog ${cls}" role="dialog" aria-modal="true">${html}</div>`;
    b.addEventListener("mousedown", (e) => { if (e.target === b) closeModal(); });
    document.body.appendChild(b);
    const f = b.querySelector("[autofocus]"); if (f) f.focus();
    return b;
  }
  function closeModal() { const m = $("#modal"); if (m) m.remove(); }
  function confirmDialog(title, body, okLabel, onOk, danger) {
    const m = openModal(`<h3>${esc(title)}</h3><p>${body}</p>
      <div class="dialog-actions"><button class="pill pill-ghost" data-x>Cancel</button>
      <button class="pill ${danger ? "pill-danger" : "pill-accent"}" data-ok autofocus>${esc(okLabel)}</button></div>`);
    m.querySelector("[data-x]").onclick = () => { closeModal(); toast("Cancelled. Nothing changed."); };
    m.querySelector("[data-ok]").onclick = () => { closeModal(); onOk(); };
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if ($("#modal")) closeModal(); else document.body.classList.remove("drawer-open"); }
  });

  /* ---------- day rotation ---------- */
  function weekdaysFrom(a, b) { // signed count of weekdays moving from a to b
    let n = 0; const step = b > a ? 1 : -1; let d = new Date(a);
    while (ymd(d) !== ymd(b)) { d = addDays(d, step); if (isWeekday(d)) n += step; }
    return n;
  }
  function dayFor(d) {
    if (!isWeekday(d)) return null;
    const a = state.settings.anchor; if (!a) return 0; // 0 = school day, rotation not set
    const n = weekdaysFrom(parse(a.date), d);
    return ((a.day - 1 + (n % 2) + 2) % 2) + 1;
  }
  function nextSchoolDay(from) { let d = new Date(from); while (!isWeekday(d)) d = addDays(d, 1); return d; }
  const dayLabel = (n) => n === null ? "No school" : n === 0 ? "Day not set" : `Day ${n}`;
  const classesFor = (n) => n ? D.classes[n] : [];

  /* ---------- swim ---------- */
  function practiceOn(d) {
    if (!D.swim.practiceDays.includes(d.getDay())) return null;
    const s = ymd(d); const se = D.swim.season;
    const t = s >= se.start && s <= se.end ? se.time : D.swim.offSeasonTime;
    return { start: t[0], end: t[1], place: D.swim.pool };
  }
  const meetsOn = (d) => D.swim.meets.filter((m) => ymd(d) >= m.start && ymd(d) <= m.end);
  function nextMeet() {
    const now = new Date();
    return D.swim.meets.filter((m) => { const e = parse(m.end); e.setHours(23, 59); return e >= now && m.time; })
      .sort((a, b) => a.start.localeCompare(b.start))[0] || null;
  }
  function swimSummary(d) {
    const p = practiceOn(d); const m = meetsOn(d);
    const parts = [];
    m.forEach((x) => parts.push(`Meet: ${x.name}${x.time ? ` ${fmtRange(x.time[0], x.time[1])}` : ""}${x.place ? ` at ${x.place}` : ""}`));
    if (p) parts.push(`Practice ${fmtRange(p.start, p.end)} at ${p.place}`);
    return parts.length ? parts.join(" · ") : "No practice";
  }

  /* ---------- events ---------- */
  function eventsFor(d) {
    const out = []; const s = ymd(d); const n = dayFor(d);
    if (n !== null) out.push({ t: "08:05", label: n ? `School · Day ${n}` : "School", kind: "school" });
    D.tests.filter((x) => x.date === s).forEach((x) => out.push({ label: `${x.cls}: ${x.name}`, kind: "test", accent: true }));
    meetsOn(d).forEach((m) => out.push({ t: m.time ? m.time[0] : null, label: m.name, kind: "meet", accent: true }));
    D.swim.meets.filter((m) => m.signup === s).forEach((m) => out.push({ label: `${m.name} sign-up deadline`, kind: "deadline", accent: true }));
    const p = practiceOn(d); if (p) out.push({ t: p.start, label: "Swim practice", kind: "swim" });
    return out;
  }
  const evHtml = (e) => `<div class="ev ${e.accent ? "accent" : ""}">${e.t ? `<span class="t">${fmtTime(e.t)}</span>` : ""}${esc(e.label)}</div>`;

  /* ---------- assignments (sample) ---------- */
  function assignments() {
    const t = today();
    return D.sampleAssignments.map((a) => Object.assign({}, a, { due: addDays(t, a.offset), done: !!state.done[a.id] }));
  }
  const dueOn = (d) => assignments().filter((a) => !a.missing && ymd(a.due) === ymd(d));
  const missing = () => assignments().filter((a) => a.missing && !a.done);

  /* ---------- weather ---------- */
  const WMO = { 0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Cloudy", 45: "Fog", 48: "Fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Rain showers", 81: "Rain showers", 82: "Heavy showers", 85: "Snow showers", 86: "Snow showers", 95: "Thunderstorm", 96: "Thunderstorm, hail", 99: "Thunderstorm, hail" };
  let weather = { status: "loading", data: null };
  async function loadWeather(force) {
    try {
      const c = JSON.parse(sessionStorage.getItem("lh.weather") || "null");
      if (!force && c && Date.now() - c.at < 30 * 60000) { weather = { status: "ok", data: c.data }; return; }
    } catch (e) {}
    weather = { status: "loading", data: null };
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${D.weather.lat}&longitude=${D.weather.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FNew_York&forecast_days=7`;
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(u, { signal: ctl.signal }); clearTimeout(to);
      if (!r.ok) throw new Error(r.status);
      const data = await r.json();
      if (!data.current || !data.daily) throw new Error("shape");
      weather = { status: "ok", data };
      sessionStorage.setItem("lh.weather", JSON.stringify({ at: Date.now(), data }));
    } catch (e) { weather = { status: "error", data: null }; }
  }
  function dailyFor(d) {
    if (weather.status !== "ok") return null;
    const i = weather.data.daily.time.indexOf(ymd(d)); if (i < 0) return null;
    const w = weather.data.daily;
    return { hi: Math.round(w.temperature_2m_max[i]), lo: Math.round(w.temperature_2m_min[i]), code: w.weather_code[i], desc: WMO[w.weather_code[i]] || "—", pp: w.precipitation_probability_max[i] };
  }
  function clothing(w) {
    if (!w) return "Weather unavailable, check before leaving";
    let a = w.hi <= 40 ? "Heavy coat, hat and gloves" : w.hi <= 50 ? "Warm jacket" : w.hi <= 62 ? "Hoodie or light jacket" : w.hi <= 75 ? "Long sleeves or a T-shirt" : "T-shirt weather";
    if (w.lo <= 32 && w.hi > 40) a += ", cold start so layer up";
    if (w.pp >= 50 || [61, 63, 65, 80, 81, 82, 95].includes(w.code)) a += ", bring a rain jacket";
    if ([71, 73, 75, 85, 86].includes(w.code)) a += ", wear boots";
    return a;
  }

  /* ---------- briefing ---------- */
  function briefingDate() { return addDays(today(), 1); }
  function buildBriefing(d, opts = {}) {
    const b = state.briefing; const n = dayFor(d);
    const L = [];
    L.push(`Good morning, Joey. ${fmtDate(d)}.`);
    if (n === null) L.push("School: No school (weekend).");
    else if (n === 0) L.push("School: School day. Day 1/Day 2 not set yet.");
    else L.push(`School: Day ${n}. ${classesFor(n).join(", ")}. Advisory with ${D.advisory.teacher}, ${D.advisory.room}.`);
    if (opts.noWeather) L.push("Weather: not recorded.");
    else {
      const w = dailyFor(d);
      L.push(w ? `Weather: ${w.desc}, high ${w.hi}°F, low ${w.lo}°F, ${w.pp}% chance of rain. Wear: ${clothing(w)}.` : "Weather: forecast not available yet.");
    }
    const special = opts.special != null ? opts.special : b.special;
    if (special) L.push(`Today: ${special}.`);
    const due = dueOn(d).filter((a) => !a.done).map((a) => `${a.cls}: ${a.title} (sample)`);
    D.tests.filter((t) => t.date === ymd(d)).forEach((t) => due.push(`${t.cls}: ${t.name}`));
    if (!opts.history) (b.extra || []).filter((x) => !x.done).forEach((x) => due.push(x.text));
    L.push(due.length ? `Due: ${due.join("; ")}.` : "Due: nothing incomplete.");
    const swim = [];
    const sn = !opts.history && b.swimNote ? b.swimNote : swimSummary(d);
    swim.push(`Swim today: ${sn}.`);
    let practices = 0; for (let i = 1; i <= 14; i++) if (practiceOn(addDays(d, i))) practices++;
    const meets = D.swim.meets.filter((m) => { const k = daysBetween(d, parse(m.start)); return k > 0 && k <= 14; });
    swim.push(`Next 2 weeks: ${practices} practice${practices === 1 ? "" : "s"}${meets.length ? `; ${meets.map((m) => `${m.name} ${fmtShort(parse(m.start))}${m.signup && ymd(d) <= m.signup ? ` (sign up by ${fmtShort(parse(m.signup))})` : ""}`).join("; ")}` : ""}.`);
    L.push(swim.join(" "));
    const ann = opts.history ? "" : (b.annText != null ? b.annText : state.settings.announcement);
    if (ann) L.push(`Note: ${ann}`);
    return L.join("\n");
  }
  function currentDraft() {
    const fd = ymd(briefingDate()); const b = state.briefing;
    if (b.forDate !== fd) { state.briefing = Object.assign(defaults().briefing, { forDate: fd }); save(); }
    return state.briefing.text != null ? state.briefing.text : buildBriefing(briefingDate());
  }
  function sampleHistory() {
    const out = [];
    for (let i = 1; i <= 4; i++) { const d = addDays(today(), -i); out.push({ date: ymd(d), text: buildBriefing(d, { noWeather: true, history: true, special: "" }), sample: true }); }
    return out;
  }
  const allHistory = () => state.history.concat(sampleHistory()).sort((a, b) => b.date.localeCompare(a.date));

  /* ---------- shell ---------- */
  const isMuse = () => state.session === "muse";
  function visibleNav() {
    if (isMuse()) return ["ai"];
    return state.settings.navOrder.filter((k) => !state.settings.navHidden.includes(k));
  }
  function route() { return (location.hash.replace("#", "") || "home").split("?")[0]; }

  function renderSidebar() {
    const r = route();
    const nav = visibleNav().map((k) => `<a class="side-row ${r === k ? "active" : ""}" href="#${k}" data-nav>${icon(NAV[k].icon)}<span>${NAV[k].label}</span>${k === "admin" ? '<span class="tag">Owner</span>' : ""}</a>`).join("");
    const prof = isMuse()
      ? `<div class="profile-row" title="Signed in as Muse"><span class="avatar muse">M</span><span style="min-width:0"><div class="profile-name">Muse</div><div class="profile-sub">${esc(D.muse.email)}</div></span></div>
         <button class="icon-btn" data-act="muse-signout" title="Sign out" aria-label="Sign out">${icon("logout")}</button>`
      : `<button class="profile-row" data-act="settings" title="Settings"><span class="avatar">${D.person.initials}</span><span style="min-width:0"><div class="profile-name">${esc(D.person.name)}</div><div class="profile-sub">Owner · Settings</div></span></button>
         <button class="icon-btn" data-act="muse-login" title="Sign in as Muse (AI account)" aria-label="Sign in as Muse">${icon("login")}</button>`;
    $("#sidebar").innerHTML = `<div class="brand"><span class="brand-mark">${icon("sun", "ic")}</span>Life Hub</div>
      <nav class="side-nav" aria-label="Sections">${nav}</nav><div class="side-spacer"></div>
      <div class="profile-wrap">${prof}</div>`;
  }
  function renderStrip() {
    const a = state.settings.announcement.trim();
    const el = $("#strip");
    if (!a || state.dismissedAnn === a) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    el.innerHTML = `<span class="dot"></span><span class="strip-text">${esc(a)}</span><button class="icon-btn" data-act="dismiss-ann" aria-label="Dismiss announcement">${icon("x")}</button>`;
  }
  function topBar() {
    return `<div class="page-top"><button class="icon-btn menu-btn" data-act="drawer" aria-label="Open menu">${icon("menu")}</button><div class="grow"></div>
      <a class="pill pill-ghost" href="${D.daylightUrl}" target="_blank" rel="noopener">Calendar</a></div>`;
  }
  function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }
  const head = (t, s) => `<div class="page-head"><h1>${t}</h1>${s ? `<p>${s}</p>` : ""}</div>`;

  /* ---------- pages ---------- */
  function clockStr() { const n = new Date(); return fmtTime(`${pad(n.getHours())}:${pad(n.getMinutes())}`); }
  function weatherBlock(compact) {
    if (weather.status === "loading") return `<div class="weather"><div class="weather-sub">Loading weather for ${D.weather.place}…</div></div>`;
    if (weather.status === "error") return `<div class="weather"><div class="weather-sub">Weather isn't available right now.</div><button class="pill pill-quiet pill-sm" data-act="weather-retry">${icon("refresh")}Try again</button></div>`;
    const c = weather.data.current; const w = dailyFor(today());
    return `<div class="weather"><div class="weather-temp num">${Math.round(c.temperature_2m)}°F</div>
      <div class="weather-sub">${esc(WMO[c.weather_code] || "")}${w ? ` · H ${w.hi}° L ${w.lo}°` : ""}</div>
      <div class="weather-sub">${D.weather.place}${compact ? "" : ` · feels ${Math.round(c.apparent_temperature)}°`}</div></div>`;
  }
  function wClock() {
    return `<section class="card span-2"><div class="clock-wrap"><div><div class="clock-time" data-clock>${clockStr()}</div>
      <div class="clock-date">${fmtDate(new Date(), { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div></div>${weatherBlock()}</div></section>`;
  }
  function dayPicker(d) {
    return `<div class="note-box" style="margin-top:4px">Which day is ${ymd(d) === ymd(today()) ? "today" : fmtShort(d)}? Set it once and Life Hub keeps alternating.
      <div class="inline" style="margin-top:10px"><button class="pill pill-ghost pill-sm" data-act="set-day" data-date="${ymd(d)}" data-day="1">Day 1</button><button class="pill pill-ghost pill-sm" data-act="set-day" data-date="${ymd(d)}" data-day="2">Day 2</button></div></div>`;
  }
  function wMorning() {
    const t = today(); const n = dayFor(t); const due = dueOn(t);
    const tests = D.tests.filter((x) => x.date === ymd(t));
    const school = n === null
      ? `<div class="muted">No school today.</div><div class="small faint" style="margin-top:6px">Next school day: ${fmtShort(nextSchoolDay(t))}</div>`
      : n === 0 ? dayPicker(t) : `<ul class="plain-list">${classesFor(n).map((c, i) => `<li><span class="faint num">P${n === 1 ? i + 1 : i + 5}</span>&nbsp; ${esc(c)}</li>`).join("")}</ul>`;
    const dueHtml = due.length || tests.length
      ? `<ul class="plain-list">${tests.map((x) => `<li>${esc(x.cls)}: ${esc(x.name)}</li>`).join("")}${due.map((a) => `<li class="${a.done ? "faint" : ""}">${esc(a.cls)}: ${esc(a.title)}</li>`).join("")}</ul>${due.length ? '<div style="margin-top:8px"><span class="sample">Sample</span></div>' : ""}`
      : `<div class="muted">Nothing due today.</div>`;
    return `<section class="card span-2"><div class="card-head"><span class="card-title">Good Morning</span><span class="grow"></span>
      <span class="day-badge">${dayLabel(n)}</span></div>
      <div class="morning-cols">
        <div><p class="mini-h">Classes</p>${school}</div>
        <div><p class="mini-h">Due today</p>${dueHtml}</div>
        <div><p class="mini-h">Swim today</p><div>${esc(swimSummary(t))}</div></div>
      </div>
      <div class="row" style="margin-top:18px;padding-bottom:0;flex-wrap:wrap"><span class="grow small muted">Morning briefing at ${fmtTime(state.settings.morningTime)} in chat</span>
      <a class="pill pill-quiet pill-sm" href="#school">Open School</a><button class="pill pill-quiet pill-sm" data-act="settings" data-pane="morning">Change time</button></div></section>`;
  }
  function wMeet() {
    const m = nextMeet();
    if (!m) return `<section class="card"><div class="card-head"><span class="card-title">Next meet</span></div><div class="muted">No meets scheduled.</div></section>`;
    const start = parse(m.start); const [hh, mm] = m.time[0].split(":").map(Number); start.setHours(hh, mm);
    const ms = start - new Date(); const d = Math.floor(ms / 86400000); const h = Math.floor((ms % 86400000) / 3600000);
    const big = ms <= 0 ? "Today" : d > 0 ? `${d}<span class="muted" style="font-size:18px;font-weight:500"> days ${h}h</span>` : `${h}<span class="muted" style="font-size:18px;font-weight:500"> hours</span>`;
    const su = m.signup ? daysBetween(today(), parse(m.signup)) : null;
    return `<section class="card"><div class="card-head"><span class="card-title">Next meet</span></div>
      <div class="big-num">${big}</div>
      <div style="margin-top:14px;font-weight:600">${esc(m.name)}</div>
      <div class="muted small">${fmtShort(parse(m.start))} · ${fmtRange(m.time[0], m.time[1])} · ${esc(m.place)}</div>
      ${su !== null && su >= 0 ? `<div class="small" style="margin-top:10px">Sign-up closes ${fmtShort(parse(m.signup))} <span class="muted">(${relDays(su).toLowerCase()})</span></div>` : ""}
      <div style="margin-top:14px"><a class="pill pill-quiet pill-sm" href="#swim">Open Swim</a></div></section>`;
  }
  function goalBlock() {
    const g = D.swim.goal; const cur = D.swim.best.find((b) => b.event === g.event).time;
    const gap = (cur - g.target).toFixed(2);
    const pct = Math.max(0, Math.min(100, (1 - (cur - g.target) / 10) * 100)); // 10 s window
    return `<div style="margin-top:18px"><div class="inline" style="justify-content:space-between"><span class="small">${esc(g.label)}</span><span class="small muted num">${gap > 0 ? `${gap}s to go` : "Reached"}</span></div>
      <div class="progress" style="margin-top:8px" title="${cur.toFixed(2)} now, ${g.target.toFixed(2)} goal"><span style="width:${pct}%"></span></div>
      <div class="small faint num" style="margin-top:6px">Now ${cur.toFixed(2)} · goal under ${g.target.toFixed(2)}</div></div>`;
  }
  function timesTable() { return `<table class="times-table">${D.swim.best.map((b) => `<tr><td>${esc(b.event)}</td><td>${b.time.toFixed(2)}</td></tr>`).join("")}</table>`; }
  function wTimes() { return `<section class="card"><div class="card-head"><span class="card-title">Best times</span></div>${timesTable()}${goalBlock()}</section>`; }
  function weekGrid() {
    const t = today(); let cells = "";
    for (let i = 0; i < 8; i++) {
      const d = addDays(t, i); const ev = eventsFor(d);
      cells += `<button class="wday ${i === 0 ? "today" : ""}" data-act="day" data-date="${ymd(d)}"><span class="wday-h">${i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" })}</span>
        <span class="wday-n">${d.getDate()}</span>${ev.slice(0, 3).map(evHtml).join("")}${ev.length > 3 ? `<span class="small faint">+${ev.length - 3} more</span>` : ""}</button>`;
    }
    return `<div class="week">${cells}</div>`;
  }
  function wWeek() {
    return `<section class="card span-3"><div class="card-head"><span class="card-title">Today and the next 7 days</span><span class="grow"></span>
      <a class="pill pill-quiet pill-sm" href="#calendar">Open Calendar</a></div>${weekGrid()}</section>`;
  }
  function pageHome() {
    const W = { clock: wClock, morning: wMorning, meet: wMeet, times: wTimes, week: wWeek };
    const ws = state.settings.homeOrder.filter((k) => !state.settings.homeHidden.includes(k));
    return head(`${greeting()}, ${D.person.first}`, `${D.person.grade} · ${D.person.school}`) +
      (ws.length ? `<div class="grid">${ws.map((k) => W[k]()).join("")}</div>` : `<div class="card"><div class="muted">All Home widgets are hidden.</div><button class="pill pill-ghost pill-sm" style="margin-top:12px" data-act="settings" data-pane="sections">Choose widgets</button></div>`);
  }

  function blockState(dayIsSchool) {
    const now = new Date(); const m = now.getHours() * 60 + now.getMinutes();
    if (!dayIsSchool) return { now: null, next: null };
    let cur = null, next = null;
    for (let i = 0; i < D.bell.length; i++) {
      const b = D.bell[i];
      if (m >= toMin(b.start) && m < toMin(b.end)) { cur = b; next = D.bell[i + 1] || null; break; }
      if (m < toMin(b.start)) { next = b; break; }
    }
    return { now: cur, next, out: m >= toMin(D.bell[D.bell.length - 1].end) };
  }
  function blockName(b, n) {
    if (b.name) return b.name;
    if (!n) return `Period ${b.periods[0]}/${b.periods[1]}`;
    const idx = b.periods[0] - 1; return classesFor(n)[idx];
  }
  function blockPeriod(b, n) { return b.periods ? (n ? `P${b.periods[n - 1]}` : `P${b.periods.join("/")}`) : ""; }
  function pageSchool() {
    const t = today(); let n = dayFor(t); const schoolToday = n !== null;
    const showDate = schoolToday ? t : nextSchoolDay(t); const showN = dayFor(showDate);
    const bs = blockState(schoolToday);
    let nn;
    if (!schoolToday) nn = `<div><div class="nn-label">Now</div><div class="nn-title">No school today</div><div class="nn-sub">Weekend</div></div>
        <div><div class="nn-label">Next</div><div class="nn-title">${fmtShort(showDate)}</div><div class="nn-sub">${dayLabel(showN)} · Arrival ${fmtTime("08:05")}</div></div>`;
    else {
      const nowT = bs.now ? `<div class="nn-title">${esc(blockName(bs.now, n))}</div><div class="nn-sub">${fmtRange(bs.now.start, bs.now.end)}${bs.now.detail ? ` · ${esc(bs.now.detail)}` : ""}</div>`
        : bs.out ? `<div class="nn-title">School's out</div><div class="nn-sub">Dismissed at ${fmtTime("15:15")}</div>`
        : bs.next && bs.next.id !== "arrival" ? `<div class="nn-title">Passing</div><div class="nn-sub">Between blocks</div>` : `<div class="nn-title">Before school</div><div class="nn-sub">Arrival opens ${fmtTime("08:05")}</div>`;
      const nextT = bs.next ? `<div class="nn-title">${esc(blockName(bs.next, n))}</div><div class="nn-sub">Starts ${fmtTime(bs.next.start)}</div>` : `<div class="nn-title">${swimSummary(t) === "No practice" ? "Free evening" : "Swim"}</div><div class="nn-sub">${esc(swimSummary(t))}</div>`;
      nn = `<div><div class="nn-label"><span class="chip chip-now">Now</span></div>${nowT}</div><div><div class="nn-label"><span class="chip chip-next">Next</span></div>${nextT}</div>`;
    }
    const rows = D.bell.map((b) => {
      const isNow = schoolToday && bs.now && bs.now.id === b.id; const isNext = schoolToday && bs.next && bs.next.id === b.id;
      return `<tr class="${isNow ? "now" : ""}"><td class="t">${fmtRange(b.start, b.end)}</td><td class="p">${blockPeriod(b, showN)}</td>
        <td><div class="row-title">${esc(blockName(b, showN))}</div>${b.detail ? `<div class="row-sub">${esc(b.detail)}</div>` : ""}</td>
        <td style="text-align:right">${isNow ? '<span class="chip chip-now">Now</span>' : isNext ? '<span class="chip chip-next">Next</span>' : ""}</td></tr>`;
    }).join("");
    const due = assignments().filter((a) => !a.missing && a.offset >= 0 && a.offset <= 2);
    const aRow = (a) => `<div class="row ${a.done ? "done" : ""}"><button class="check ${a.done ? "on" : ""}" data-act="toggle-done" data-id="${a.id}" aria-label="Mark done">${icon("check")}</button>
      <div class="grow"><div class="row-title">${esc(a.title)}</div><div class="row-sub">${esc(a.cls)}</div></div><span class="when">${a.missing ? `Was due ${fmtShort(a.due)}` : relDays(a.offset)}</span></div>`;
    const miss = assignments().filter((a) => a.missing);
    const ql = [["Schoology", "https://henrico.schoology.com"], ["PowerSchool", "https://sis.henrico.k12.va.us/public"], ["School Links (Clever)", "https://clever.com"]];
    return head("School", `${dayLabel(n === null ? showN : n)}${schoolToday ? "" : ` on ${fmtShort(showDate)}`} · Advisory: ${D.advisory.teacher}, ${D.advisory.room}`) +
      (showN === 0 ? `<div class="card" style="margin-bottom:20px">${dayPicker(showDate)}</div>` : "") +
      `<div class="grid"><section class="card span-3"><div class="nownext">${nn}</div></section></div>
      <div class="grid"><section class="card span-2"><div class="card-head"><span class="card-title">Bell schedule${schoolToday ? "" : ` · ${fmtShort(showDate)}`}</span></div><table class="bell">${rows}</table></section>
      <section class="card"><div class="card-head"><span class="card-title">Quick links</span></div><div class="rows">${ql.map(([n2, u]) => `<a class="row" href="${u}" target="_blank" rel="noopener"><span class="grow row-title">${n2}</span>${icon("ext")}</a>`).join("")}</div></section></div>
      <div class="grid grid-2"><section class="card"><div class="card-head"><span class="card-title">Due soon</span><span class="grow"></span><span class="sample">Sample</span></div><div class="rows">${due.map(aRow).join("") || '<div class="empty">Nothing due.</div>'}</div></section>
      <section class="card"><div class="card-head"><span class="card-title">Missing</span><span class="grow"></span><span class="sample">Sample</span></div><div class="rows">${miss.map(aRow).join("") || '<div class="empty">Nothing missing.</div>'}</div></section></div>
      <p class="small faint" style="margin-top:16px">Assignments are sample data on Joey's real classes until Schoology is connected. No grades are shown anywhere.</p>`;
  }

  function linkById(id) { return state.settings.links.find((l) => l.id === id); }
  function toolTile(l, sub) {
    if (!l || !l.url) return `<button class="tile unset" data-act="settings" data-pane="links"><span class="tile-ic">${esc((l ? l.name : "?")[0])}</span><span class="tile-name">${esc(l ? l.name : "Link")}</span><span class="tile-sub">${icon("plus")}Add in Settings</span></button>`;
    return `<a class="tile" href="${esc(l.url)}" target="_blank" rel="noopener"><span class="tile-ic">${esc(l.name[0])}</span><span class="tile-name">${esc(l.name)}</span><span class="tile-sub">${esc(sub || l.url.replace(/^https?:\/\/(www\.)?/, ""))}</span></a>`;
  }
  function weakStatus(t) { return state.weak[t] || { status: "shaky", last: null }; }
  function pageStudy() {
    const t = today();
    const tests = D.tests.map((x) => Object.assign({}, x, { k: daysBetween(t, parse(x.date)) })).sort((a, b) => a.date.localeCompare(b.date));
    const up = tests.filter((x) => x.k >= 0);
    const weak = D.weakSpots.concat(state.weakExtra);
    return head("Study", "Tests and prep. Study tools open in their own sites; Life Hub only organizes.") +
      `<div class="grid"><section class="card span-2"><div class="card-head"><span class="card-title">Upcoming tests</span></div><div class="rows">
        ${up.map((x) => `<div class="row"><div class="grow"><div class="row-title">${esc(x.name)}</div><div class="row-sub">${esc(x.cls)} · ${fmtShort(parse(x.date))}</div></div><span class="chip ${x.k <= 2 ? "chip-now" : "chip-next"}">${relDays(x.k)}</span></div>`).join("") || '<div class="empty">No upcoming tests.</div>'}
      </div></section>
      <section class="card"><div class="card-head"><span class="card-title">Practice and materials</span></div><div class="rows">
        ${state.settings.studyLinks.map((l) => l.url ? `<a class="row" href="${esc(l.url)}" target="_blank" rel="noopener"><span class="grow row-title">${esc(l.name)}</span>${icon("ext")}</a>` : `<button class="row" style="width:100%;text-align:left" data-act="settings" data-pane="links"><span class="grow"><span class="row-title">${esc(l.name)}</span><div class="row-sub">No link yet</div></span><span class="link small">Add in Settings</span></button>`).join("")}
      </div></section></div>
      <div class="section-label">Weak spots</div>
      <div class="grid"><section class="card span-3"><div class="rows">
        ${weak.map((w) => { const s = weakStatus(w); return `<div class="row"><div class="grow"><div class="row-title">${esc(w)}</div><div class="row-sub">${s.last ? `Last drilled ${fmtShort(new Date(s.last))}` : "Not drilled yet"}</div></div><span class="status ${s.status}">${!s.last ? "" : s.status === "solid" ? "Feels solid" : "Still shaky"}</span><button class="pill pill-ghost pill-sm" data-act="drill" data-topic="${esc(w)}">Drill</button></div>`; }).join("")}
        <form class="row" data-form="weak"><input class="input" name="w" placeholder="Add a topic you keep missing" aria-label="New weak spot"><button class="pill pill-ghost pill-sm" type="submit">${icon("plus")}Add</button></form>
      </div></section></div>
      <div class="section-label">Study tools</div>
      <div class="tiles tools">${["lingco", "quizizz", "knowt", "wayground"].map((id) => toolTile(linkById(id), id === "lingco" ? "Required for Spanish" : null)).join("")}</div>
      <p class="small faint" style="margin-top:16px">Lingco is required for school and is not replaced here. Life Hub never does assignments or quizzes.</p>`;
  }

  function pageSwim() {
    const t = today(); const p = practiceOn(t); const ms = meetsOn(t); const m = nextMeet();
    const se = D.swim.season;
    const meets = D.swim.meets.slice().sort((a, b) => a.start.localeCompare(b.start));
    return head("Swim", `${D.swim.team} · home pool ${D.swim.pool}`) +
      `<div class="grid"><section class="card"><div class="card-head"><span class="card-title">Today</span></div>
        ${ms.map((x) => `<div class="row-title">${esc(x.name)}</div><div class="row-sub" style="margin-bottom:10px">Meet${x.time ? ` · ${fmtRange(x.time[0], x.time[1])}` : ""}${x.place ? ` · ${esc(x.place)}` : ""}</div>`).join("")}
        ${p ? `<div class="big-num" style="font-size:28px">${fmtRange(p.start, p.end)}</div><div class="muted" style="margin-top:6px">Practice at ${esc(p.place)}</div>` : ms.length ? "" : `<div class="nn-title">No practice today</div>`}
        <div class="small faint" style="margin-top:14px">Mon, Tue, Thu. ${fmtRange(se.time[0], se.time[1])} from ${fmtShort(parse(se.start))} to ${fmtShort(parse(se.end))}; otherwise ${fmtRange(D.swim.offSeasonTime[0], D.swim.offSeasonTime[1])}.</div></section>
      ${wMeet().replace('<a class="pill pill-quiet pill-sm" href="#swim">Open Swim</a>', '<a class="pill pill-quiet pill-sm" href="#calendar">See on calendar</a>')}
      ${wTimes()}</div>
      <div class="section-label">Meets</div>
      <div class="grid"><section class="card span-3"><div class="rows">
        ${meets.map((x) => { const k = daysBetween(t, parse(x.start)); const ended = daysBetween(t, parse(x.end)) < 0; const on = !ended && k <= 0;
          return `<div class="row"><div class="grow"><div class="row-title">${esc(x.name)}</div><div class="row-sub">${x.start === x.end ? fmtShort(parse(x.start)) : `${fmtShort(parse(x.start))} – ${fmtShort(parse(x.end))}`}${x.time ? ` · ${fmtRange(x.time[0], x.time[1])}` : ""}${x.place ? ` · ${esc(x.place)}` : ""}${x.signup ? ` · sign up by ${fmtShort(parse(x.signup))}` : ""}</div></div>
          <span class="chip ${on ? "chip-now" : "chip-next"}">${ended ? "Done" : on ? "This week" : relDays(k)}</span></div>`; }).join("")}
      </div></section></div>`;
  }

  function pageCalendar() {
    const t = today(); let agenda = "";
    for (let i = 0; i < 14; i++) {
      const d = addDays(t, i); const ev = eventsFor(d);
      agenda += `<div class="row" style="align-items:flex-start"><div style="width:120px;flex:none"><div class="row-title">${i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "long" })}</div><div class="row-sub">${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div></div>
        <div class="grow" style="display:flex;flex-wrap:wrap;gap:6px">${ev.length ? ev.map(evHtml).join("") : '<span class="muted small">Nothing scheduled</span>'}</div></div>`;
    }
    return head("Calendar", "School blocks, practice, meets and tests from Joey's real schedule. The full calendar lives in Daylight.") +
      `<div class="card" style="margin-bottom:20px"><div class="card-head"><span class="card-title">This week</span><span class="grow"></span>
       <a class="pill pill-accent pill-sm" href="${D.daylightUrl}" target="_blank" rel="noopener">Open Daylight ${icon("ext")}</a></div>${weekGrid()}</div>
       <section class="card"><div class="card-head"><span class="card-title">Next 14 days</span></div><div class="rows">${agenda}</div></section>
       <p class="small faint" style="margin-top:16px">School holidays aren't built in yet, so check Daylight around breaks.</p>`;
  }

  function pageApps() {
    return head("Apps", "Everything Joey uses, one click away. Edit this grid in Settings.") +
      `<div class="tiles">${state.settings.links.map((l) => toolTile(l)).join("")}
       <button class="tile unset" data-act="settings" data-pane="links"><span class="tile-ic">${icon("plus")}</span><span class="tile-name">Add an app</span><span class="tile-sub">Open Settings · Links</span></button></div>`;
  }

  function pageAI() {
    const d = briefingDate(); const text = currentDraft(); const b = state.briefing; const n = dayFor(d); const w = dailyFor(d);
    const due = dueOn(d);
    const hist = allHistory();
    const viewer = isMuse() ? "" : `<div class="note-box" style="margin-bottom:20px">You're viewing as the owner. Muse signs in with its own account, which opens only this dashboard. <button class="link" data-act="muse-login">Sign in as Muse</button></div>`;
    return head("AI Dashboard", "Where Muse prepares and reviews the morning briefing. The briefing itself is still sent by Muse in chat at " + fmtTime(state.settings.morningTime) + ".") + viewer +
      `<div class="grid"><section class="card span-2"><div class="card-head"><span class="card-title">Draft for tomorrow</span><span class="grow"></span>
        <span class="chip ${b.status === "ready" ? "chip-now" : "chip-next"}">${b.status === "ready" ? `Ready for ${fmtTime(state.settings.morningTime)}` : b.text != null ? "Edited draft" : "Auto draft"}</span></div>
        <dl class="kv" style="margin:0 0 18px">
          <dt>Date</dt><dd>${fmtDate(d)}</dd>
          <dt>School</dt><dd>${dayLabel(n)}${n ? ` · ${classesFor(n).join(", ")}` : ""}</dd>
          <dt>Weather</dt><dd>${w ? `${esc(w.desc)}, ${w.hi}° / ${w.lo}°F, ${w.pp}% rain` : weather.status === "error" ? 'Unavailable <button class="link" data-act="weather-retry">Retry</button>' : "Loading…"}</dd>
          <dt>Wear</dt><dd>${esc(clothing(w))}</dd>
          <dt>Special day</dt><dd>${b.special ? esc(b.special) : '<span class="muted">None</span>'}</dd>
          <dt>Swim</dt><dd>${esc(b.swimNote || swimSummary(d))}</dd>
        </dl>
        <textarea class="textarea" id="draftText" aria-label="Briefing draft">${esc(text)}</textarea>
        <div class="inline" style="margin-top:12px;flex-wrap:wrap">
          <button class="pill pill-accent pill-sm" data-act="draft-save">Save draft</button>
          <button class="pill pill-ghost pill-sm" data-act="draft-ready">${b.status === "ready" ? "Back to draft" : "Mark ready"}</button>
          <button class="pill pill-ghost pill-sm" data-act="draft-regen">${icon("refresh")}Rebuild from inputs</button>
          <button class="pill pill-quiet pill-sm" data-act="draft-copy">${icon("copy")}Copy text</button></div></section>
      <section class="card"><div class="card-head"><span class="card-title">Briefing inputs</span></div>
        <p class="mini-h">Due ${fmtShort(d)} <span class="sample" style="margin-left:6px">Sample</span></p>
        <div class="rows" style="margin-bottom:10px">
          ${due.map((a) => `<div class="row ${a.done ? "done" : ""}"><button class="check ${a.done ? "on" : ""}" data-act="toggle-done" data-id="${a.id}" aria-label="Mark done">${icon("check")}</button><div class="grow"><div class="row-title">${esc(a.title)}</div><div class="row-sub">${esc(a.cls)}</div></div></div>`).join("")}
          ${D.tests.filter((x) => x.date === ymd(d)).map((x) => `<div class="row"><div class="grow"><div class="row-title">${esc(x.name)}</div><div class="row-sub">${esc(x.cls)} · test</div></div></div>`).join("")}
          ${(b.extra || []).map((x, i) => `<div class="row ${x.done ? "done" : ""}"><button class="check ${x.done ? "on" : ""}" data-act="extra-done" data-i="${i}" aria-label="Mark done">${icon("check")}</button><div class="grow"><div class="row-title">${esc(x.text)}</div><div class="row-sub">Added for this briefing</div></div><button class="icon-btn" data-act="extra-del" data-i="${i}" aria-label="Remove">${icon("x")}</button></div>`).join("")}
          ${!due.length && !(b.extra || []).length && !D.tests.some((x) => x.date === ymd(d)) ? '<div class="empty">Nothing due.</div>' : ""}
        </div>
        <form class="inline" data-form="extra" style="margin-bottom:18px"><input class="input" name="t" placeholder="Add an item due" aria-label="Add due item"><button class="pill pill-ghost pill-sm" type="submit">Add</button></form>
        <div class="field"><label for="inSpecial">Special-day tag</label><input class="input" id="inSpecial" value="${esc(b.special)}" placeholder="e.g. early release, spirit day"></div>
        <div class="field"><label for="inAnn">Announcement text</label><input class="input" id="inAnn" value="${esc(b.annText != null ? b.annText : state.settings.announcement)}" placeholder="Empty: none"></div>
        <div class="field"><label for="inSwim">Swim today</label><input class="input" id="inSwim" value="${esc(b.swimNote)}" placeholder="${esc(swimSummary(d))}"></div>
        <button class="pill pill-accent pill-sm" data-act="inputs-apply">Apply to draft</button></section></div>
      <div class="section-label">Briefing history</div>
      <div class="grid"><section class="card span-3">${historyRows(hist)}</section></div>`;
  }
  function historyRows(hist) {
    return `<div class="rows">${hist.map((x, i) => `<div class="row"><div class="grow"><div class="row-title">${fmtDate(parse(x.date))}</div><div class="row-sub">Delivered in chat at ${fmtTime(state.settings.morningTime)}</div></div>${x.sample ? '<span class="sample">Sample</span>' : ""}<button class="pill pill-ghost pill-sm" data-act="hist-view" data-date="${x.date}">View</button></div>`).join("")}</div>`;
  }

  /* ---------- admin ---------- */
  function linksEditor(list, key) {
    return `<div class="rows" data-links="${key}">${list.map((l, i) => `<div class="row" style="gap:8px"><input class="input" style="max-width:180px" data-k="name" data-i="${i}" value="${esc(l.name)}" aria-label="Name"><input class="input" data-k="url" data-i="${i}" value="${esc(l.url)}" placeholder="https://… (empty shows “Add in Settings”)" aria-label="URL">
      <button class="icon-btn" data-act="link-del" data-key="${key}" data-i="${i}" aria-label="Remove ${esc(l.name)}">${icon("trash")}</button></div>`).join("")}</div>
      <button class="pill pill-quiet pill-sm" style="margin:8px 0 6px -10px" data-act="link-add" data-key="${key}">${icon("plus")}Add link</button>`;
  }
  let adminLinks = null;
  function pageAdmin() {
    if (sessionStorage.getItem("lh.admin") !== "1") {
      return head("Admin", "Owner only.") + `<div class="card lock-card"><div class="card-head"><span class="card-title">Owner sign-in</span></div>
        <div class="field"><label>Email</label><input class="input" disabled placeholder="Joey adds his own when real auth arrives"></div>
        <div class="field"><label>Password</label><input class="input" type="password" disabled placeholder="Not set: Joey chooses this himself"></div>
        <p class="note">Owner sign-in is a placeholder in this UI-only version. Nothing is checked, so Admin opens in demo mode.</p>
        <button class="pill pill-accent" style="margin-top:12px" data-act="admin-open">Open Admin (demo)</button></div>`;
    }
    if (!adminLinks) adminLinks = clone(state.settings.links);
    const mu = state.muse;
    return head("Admin", "Owner controls. Every change asks you to confirm first.") +
      `<div class="grid grid-2"><section class="card"><div class="card-head"><span class="card-title">AI account</span><span class="grow"></span><span class="chip ${mu.revoked ? "chip-next" : "chip-now"}">${mu.revoked ? "Revoked" : "Active"}</span></div>
        <dl class="kv" style="margin:0 0 16px"><dt>Name</dt><dd>Muse</dd><dt>Email</dt><dd>${esc(D.muse.email)}</dd><dt>Access</dt><dd>AI Dashboard only</dd><dt>Last sign-in</dt><dd>${mu.lastSignIn ? new Date(mu.lastSignIn).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : '<span class="muted">Never on this device</span>'}</dd></dl>
        <div class="inline"><button class="pill pill-ghost pill-sm" data-act="muse-view">View access</button>
        ${mu.revoked ? '<button class="pill pill-accent pill-sm" data-act="muse-restore">Restore access</button>' : '<button class="pill pill-danger pill-sm" data-act="muse-revoke">Revoke access</button>'}</div></section>
      <section class="card"><div class="card-head"><span class="card-title">Announcement bar</span></div>
        <div class="field"><label for="admAnn">Text (empty hides the bar)</label><input class="input" id="admAnn" value="${esc(state.settings.announcement)}" placeholder="No announcement"></div>
        <div class="inline"><button class="pill pill-accent pill-sm" data-act="adm-ann-save">Save</button><button class="pill pill-ghost pill-sm" data-act="adm-ann-clear">Clear</button></div></section></div>
      <div class="grid"><section class="card span-3"><div class="card-head"><span class="card-title">App links</span><span class="grow"></span><button class="pill pill-accent pill-sm" data-act="adm-links-save">Save links</button></div>${linksEditor(adminLinks, "admin")}</section></div>
      <div class="grid"><section class="card span-3"><div class="card-head"><span class="card-title">Briefing history</span></div>${historyRows(allHistory())}</section></div>
      <div style="margin-top:20px"><button class="pill pill-ghost pill-sm" data-act="admin-lock">Lock Admin</button></div>`;
  }

  /* ---------- render ---------- */
  function render() {
    let r = route();
    if (!NAV[r]) r = "home";
    if (isMuse() && r !== "ai") { history.replaceState(null, "", "#ai"); r = "ai"; }
    document.body.classList.toggle("reduce-motion", !!state.settings.reduceMotion);
    renderSidebar(); renderStrip();
    const pages = { home: pageHome, school: pageSchool, study: pageStudy, swim: pageSwim, calendar: pageCalendar, apps: pageApps, ai: pageAI, admin: pageAdmin };
    $("#page").innerHTML = topBar() + pages[r]();
    document.title = `${NAV[r].label} · Life Hub`;
  }
  function softRender() { // skip if user is typing
    const a = document.activeElement;
    if ($("#modal") || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return;
    const sc = $(".scroll").scrollTop; render(); $(".scroll").scrollTop = sc;
  }

  /* ---------- settings modal ---------- */
  let sDraft = null, sPane = "morning", sDirty = false;
  const PANES = [["morning", "Morning", "sun"], ["sections", "Sections", "layers"], ["appearance", "Appearance", "palette"], ["links", "Links", "link"], ["announcements", "Announcements", "megaphone"], ["about", "About / Data", "info"]];
  function openSettings(pane) {
    if (isMuse()) { toast("Settings are owner-only."); return; }
    sDraft = clone(state.settings); sPane = pane || "morning"; sDirty = false;
    const m = openModal(`<nav class="settings-rail"><div class="sr-title">Settings</div>${PANES.map(([k, l, ic]) => `<button class="sr-item" data-pane-btn="${k}">${icon(ic)}${l}</button>`).join("")}</nav>
      <div class="settings-main"><div class="settings-pane" id="sPane"></div><div class="settings-foot"><span class="grow" id="sDirty">Settings save on this device.</span>
      <button class="pill pill-ghost" data-act="s-cancel">Cancel</button><button class="pill pill-accent" data-act="s-save">Save</button></div></div>
      <button class="icon-btn settings-close" data-act="s-cancel" aria-label="Close settings">${icon("x")}</button>`, "settings-dialog");
    m.querySelector(".dialog").addEventListener("click", settingsClick);
    m.querySelector(".dialog").addEventListener("input", settingsInput);
    renderPane();
  }
  function dirty() { sDirty = true; const e = $("#sDirty"); if (e) e.textContent = "Unsaved changes"; }
  function orderList(order, hidden, labels, kind) {
    return order.map((k, i) => `<div class="set-row"><div class="grow"><div class="row-title">${labels(k)}</div></div>
      <div class="order-btns"><button class="icon-btn" data-act="s-move" data-kind="${kind}" data-i="${i}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Move up">${icon("up")}</button><button class="icon-btn" data-act="s-move" data-kind="${kind}" data-i="${i}" data-d="1" ${i === order.length - 1 ? "disabled" : ""} aria-label="Move down">${icon("down")}</button></div>
      <button class="toggle ${hidden.includes(k) ? "" : "on"}" data-act="s-toggle" data-kind="${kind}" data-k="${k}" aria-label="Show ${labels(k)}"></button></div>`).join("");
  }
  function renderPane() {
    $$("[data-pane-btn]").forEach((b) => b.classList.toggle("active", b.dataset.paneBtn === sPane));
    const s = sDraft; let h = "";
    if (sPane === "morning") {
      const t = today(); const ref = isWeekday(t) ? t : nextSchoolDay(t);
      const cur = s.anchor ? (() => { const n = weekdaysFrom(parse(s.anchor.date), ref); return ((s.anchor.day - 1 + (n % 2) + 2) % 2) + 1; })() : 0;
      h = `<h2>Morning</h2><p class="pane-sub">When the morning briefing goes out, and which school day it is.</p>
        <div class="set-group"><div class="set-group-title">Briefing</div><div class="set-row"><div class="grow"><div class="row-title">Briefing time</div><div class="row-sub">Muse sends the briefing in chat at this time. Default 5:30 AM.</div></div>
        <input class="input" type="time" style="width:130px" data-s="morningTime" value="${esc(s.morningTime)}"></div></div>
        <div class="set-group"><div class="set-group-title">Day 1 / Day 2</div><div class="set-row"><div class="grow"><div class="row-title">${ymd(ref) === ymd(t) ? "Today" : fmtShort(ref)} is</div><div class="row-sub">Life Hub alternates on weekdays from here. Holidays aren't skipped, so fix it here after a day off.</div></div>
        <div class="seg"><button class="${cur === 1 ? "on" : ""}" data-act="s-day" data-date="${ymd(ref)}" data-day="1">Day 1</button><button class="${cur === 2 ? "on" : ""}" data-act="s-day" data-date="${ymd(ref)}" data-day="2">Day 2</button><button class="${cur === 0 ? "on" : ""}" data-act="s-day" data-day="0">Not set</button></div></div></div>`;
    } else if (sPane === "sections") {
      h = `<h2>Sections</h2><p class="pane-sub">Show, hide and reorder Home widgets and sidebar sections.</p>
        <div class="set-group"><div class="set-group-title">Home widgets</div>${orderList(s.homeOrder, s.homeHidden, (k) => WIDGETS[k], "home")}</div>
        <div class="set-group"><div class="set-group-title">Sidebar</div>${orderList(s.navOrder, s.navHidden, (k) => NAV[k].label, "nav")}<p class="note" style="padding-bottom:10px">Home and Admin always stay in the sidebar.</p></div>`;
    } else if (sPane === "appearance") {
      h = `<h2>Appearance</h2><p class="pane-sub">Life Hub uses one dark theme with one accent color.</p>
        <div class="set-group"><div class="set-group-title">Theme</div><div style="padding:6px 0 14px"><button class="theme-card" data-act="s-theme"><div class="theme-prev"><div class="s"></div><div class="m"><div class="b"></div><div class="b"></div><div class="a"></div></div></div><div class="row-title" style="margin-top:8px">Dark</div><div class="row-sub">Selected</div></button></div></div>
        <div class="set-group"><div class="set-group-title">Display</div>
          <div class="set-row"><div class="grow"><div class="row-title">24-hour clock</div><div class="row-sub">Show 18:45 instead of 6:45 PM.</div></div><button class="toggle ${s.clock24 ? "on" : ""}" data-act="s-bool" data-k="clock24" aria-label="24-hour clock"></button></div>
          <div class="set-row"><div class="grow"><div class="row-title">Reduce motion</div><div class="row-sub">Turn off animations.</div></div><button class="toggle ${s.reduceMotion ? "on" : ""}" data-act="s-bool" data-k="reduceMotion" aria-label="Reduce motion"></button></div></div>`;
    } else if (sPane === "links") {
      h = `<h2>Links</h2><p class="pane-sub">Edit the Apps grid and study material links. Leave a URL empty and its slot shows “Add in Settings”.</p>
        <div class="set-group"><div class="set-group-title">Apps grid</div>${linksEditor(s.links, "links")}</div>
        <div class="set-group"><div class="set-group-title">Study materials</div>${linksEditor(s.studyLinks, "studyLinks")}</div>`;
    } else if (sPane === "announcements") {
      h = `<h2>Announcements</h2><p class="pane-sub">A slim bar at the top of every page. Empty text hides it.</p>
        <div class="set-group"><div class="set-group-title">Bar text</div><div class="field"><input class="input" data-s="announcement" value="${esc(s.announcement)}" placeholder="No announcement" aria-label="Announcement text"></div>
        <div class="field"><span class="lbl">Preview</span>${s.announcement.trim() ? `<div class="strip" style="border:0;box-shadow:inset 0 0 0 1px var(--line);border-radius:10px" id="annPrev"><span class="dot"></span><span class="strip-text">${esc(s.announcement)}</span></div>` : '<div class="note" id="annPrev">Hidden while empty.</div>'}</div>
        ${state.dismissedAnn ? '<button class="pill pill-quiet pill-sm" style="margin:0 0 12px -10px" data-act="s-unhide">Show the bar again after dismissing</button>' : ""}</div>`;
    } else if (sPane === "about") {
      h = `<h2>About / Data</h2><p class="pane-sub">Life Hub v1. UI only: no backend, no database, no real sign-in.</p>
        <div class="set-group"><div class="set-group-title">What's real</div><p class="note" style="margin:0 0 12px">Bell schedule, Day 1/Day 2 classes, Advisory (${D.advisory.teacher}, ${D.advisory.room}), swim practice times, meets, best times, the sub-30 goal and test dates. Weather is live from Open-Meteo.</p></div>
        <div class="set-group"><div class="set-group-title">What's sample</div><p class="note" style="margin:0 0 12px">Assignments (due and missing) and briefing history are sample data and are labelled “Sample”. No grades are shown anywhere.</p></div>
        <div class="set-group"><div class="set-group-title">Your data</div>
          <div class="set-row"><div class="grow"><div class="row-title">Export</div><div class="row-sub">Download everything saved on this device as JSON.</div></div><button class="pill pill-ghost pill-sm" data-act="s-export">Export</button></div>
          <div class="set-row"><div class="grow"><div class="row-title">Reset</div><div class="row-sub">Clear all saved settings and checkmarks on this device.</div></div><button class="pill pill-danger pill-sm" data-act="s-reset">Reset</button></div></div>`;
    }
    const p = $("#sPane"); p.innerHTML = h; p.scrollTop = 0;
  }
  function settingsInput(e) {
    const t = e.target;
    if (t.dataset.s) { sDraft[t.dataset.s] = t.value; dirty(); if (t.dataset.s === "announcement") { const pv = $("#annPrev"); if (pv) pv.outerHTML = t.value.trim() ? `<div class="strip" style="border:0;box-shadow:inset 0 0 0 1px var(--line);border-radius:10px" id="annPrev"><span class="dot"></span><span class="strip-text">${esc(t.value)}</span></div>` : '<div class="note" id="annPrev">Hidden while empty.</div>'; } }
    const lw = t.closest("[data-links]");
    if (lw && t.dataset.k) { const key = lw.dataset.links; (key === "admin" ? adminLinks : sDraft[key])[+t.dataset.i][t.dataset.k] = t.value; dirty(); }
  }
  function settingsClick(e) {
    const pb = e.target.closest("[data-pane-btn]"); if (pb) { sPane = pb.dataset.paneBtn; renderPane(); return; }
    const b = e.target.closest("[data-act]"); if (!b) return;
    const a = b.dataset.act; const s = sDraft;
    if (a === "s-cancel") { closeModal(); if (sDirty) toast("Changes discarded."); }
    else if (a === "s-save") {
      if (s.morningTime && !/^\d\d:\d\d$/.test(s.morningTime)) { toast("Pick a valid briefing time."); return; }
      if (!s.morningTime) s.morningTime = "05:30";
      s.links = s.links.filter((l) => l.name.trim()); s.studyLinks = s.studyLinks.filter((l) => l.name.trim());
      state.settings = s; adminLinks = null; save(); closeModal(); render(); toast("Settings saved.");
    }
    else if (a === "s-day") { s.anchor = b.dataset.day === "0" ? null : { date: b.dataset.date, day: +b.dataset.day }; dirty(); renderPane(); }
    else if (a === "s-move") {
      const arr = b.dataset.kind === "home" ? s.homeOrder : s.navOrder; const i = +b.dataset.i; const j = i + +b.dataset.d;
      [arr[i], arr[j]] = [arr[j], arr[i]]; dirty(); renderPane();
    }
    else if (a === "s-toggle") {
      const k = b.dataset.k; const hid = b.dataset.kind === "home" ? s.homeHidden : s.navHidden;
      if (b.dataset.kind === "nav" && (k === "home" || k === "admin")) { toast(`${NAV[k].label} always stays in the sidebar.`); return; }
      const ix = hid.indexOf(k); if (ix >= 0) hid.splice(ix, 1); else hid.push(k); dirty(); renderPane();
    }
    else if (a === "s-bool") { s[b.dataset.k] = !s[b.dataset.k]; dirty(); renderPane(); }
    else if (a === "s-theme") toast("Dark is Life Hub's theme.");
    else if (a === "s-unhide") { state.dismissedAnn = null; save(); renderStrip(); renderPane(); toast("Announcement bar will show again."); }
    else if (a === "link-add") { const list = b.dataset.key === "admin" ? adminLinks : s[b.dataset.key]; list.push({ id: "c" + Date.now(), name: "New link", url: "" }); dirty(); renderPane(); }
    else if (a === "link-del") { const list = b.dataset.key === "admin" ? adminLinks : s[b.dataset.key]; list.splice(+b.dataset.i, 1); dirty(); renderPane(); }
    else if (a === "s-export") {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const u = URL.createObjectURL(blob); const l = document.createElement("a"); l.href = u; l.download = `life-hub-data-${ymd(today())}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
      toast("Data exported.");
    }
    else if (a === "s-reset") {
      confirmDialog("Reset Life Hub on this device?", "Settings, checkmarks, drafts and weak-spot progress go back to the defaults. Built-in data stays.", "Reset", () => {
        localStorage.removeItem(KEY); sessionStorage.removeItem("lh.admin"); state = defaults(); adminLinks = null; render(); toast("Life Hub was reset.");
      }, true);
    }
  }

  /* ---------- muse auth (demo) ---------- */
  async function sha256(s) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  function openMuseLogin() {
    const m = openModal(`<h3>Sign in as Muse</h3><p>Muse's AI account opens only the AI Dashboard. Demo sign-in, checked in this browser.</p>
      <form data-form="muse"><div class="field"><label for="mEmail">Email</label><input class="input" id="mEmail" name="email" type="email" autocomplete="username" autofocus></div>
      <div class="field"><label for="mPw">Password</label><input class="input" id="mPw" name="pw" type="password" autocomplete="current-password"></div>
      <div class="small" id="mErr" style="color:#ff8a80;min-height:20px"></div>
      <div class="dialog-actions"><button type="button" class="pill pill-ghost" data-x>Cancel</button><button class="pill pill-accent" type="submit">Sign in</button></div></form>`);
    m.querySelector("[data-x]").onclick = closeModal;
    m.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target; const err = $("#mErr");
      const email = f.email.value.trim().toLowerCase(); const pw = f.pw.value;
      if (!window.crypto || !crypto.subtle) { err.textContent = "This browser can't check passwords here (needs HTTPS)."; return; }
      const ok = email === D.muse.email && (await sha256(`${D.muse.salt}:${pw}`)) === D.muse.hash;
      if (!ok) { err.textContent = "That email and password don't match Muse's account."; return; }
      if (state.muse.revoked) { err.textContent = "Muse's access was revoked by the owner."; return; }
      state.session = "muse"; state.muse.lastSignIn = new Date().toISOString(); save();
      closeModal(); location.hash = "#ai"; render(); toast("Signed in as Muse.");
    };
  }

  /* ---------- drill ---------- */
  function openDrill(topic) {
    const s = weakStatus(topic);
    const m = openModal(`<div class="card-title">Drill</div><div class="drill-topic">${esc(topic)}</div>
      <p>Explain it out loud in your own words, then check your class notes or a study set. Be honest about how it went.</p>
      <div class="note-box">${s.last ? `Last time: ${s.status === "solid" ? "felt solid" : "still shaky"} on ${fmtShort(new Date(s.last))}.` : "First drill on this topic."}</div>
      <div class="dialog-actions"><button class="pill pill-ghost" data-r="shaky">Still shaky</button><button class="pill pill-accent" data-r="solid">I've got it</button></div>`);
    $$("[data-r]", m).forEach((b) => b.onclick = () => {
      state.weak[topic] = { status: b.dataset.r, last: new Date().toISOString() }; save(); closeModal(); render();
      toast(b.dataset.r === "solid" ? "Marked as solid." : "Kept on the list. Drill it again soon.");
    });
  }

  /* ---------- clicks ---------- */
  document.addEventListener("click", (e) => {
    if (e.target.closest("#modal .settings-dialog")) return; // handled by settingsClick
    const nav = e.target.closest("[data-nav]"); if (nav) document.body.classList.remove("drawer-open");
    if (e.target.id === "drawerBackdrop") document.body.classList.remove("drawer-open");
    const b = e.target.closest("[data-act]"); if (!b) return;
    const a = b.dataset.act;
    const acts = {
      settings: () => openSettings(b.dataset.pane),
      drawer: () => document.body.classList.add("drawer-open"),
      "dismiss-ann": () => { state.dismissedAnn = state.settings.announcement.trim(); save(); renderStrip(); toast("Announcement hidden. Show it again in Settings."); },
      "weather-retry": async () => { toast("Fetching weather…"); await loadWeather(true); render(); toast(weather.status === "ok" ? "Weather updated." : "Weather is still unavailable."); },
      "set-day": () => { state.settings.anchor = { date: b.dataset.date, day: +b.dataset.day }; save(); render(); toast(`Set to Day ${b.dataset.day}. Change it any time in Settings.`); },
      "toggle-done": () => { state.done[b.dataset.id] = !state.done[b.dataset.id]; save(); softRenderForce(); toast(state.done[b.dataset.id] ? "Marked done." : "Marked not done."); },
      day: () => {
        const d = parse(b.dataset.date); const ev = eventsFor(d);
        const m = openModal(`<h3>${fmtDate(d)}</h3><div class="rows" style="margin-top:12px">${ev.length ? ev.map((x) => `<div class="row"><span class="when" style="width:70px">${x.t ? fmtTime(x.t) : "All day"}</span><span class="grow row-title">${esc(x.label)}</span></div>`).join("") : '<div class="empty">Nothing scheduled.</div>'}</div>
          <div class="dialog-actions"><a class="pill pill-ghost" href="${D.daylightUrl}" target="_blank" rel="noopener">Open Daylight</a><button class="pill pill-accent" data-x>Done</button></div>`);
        m.querySelector("[data-x]").onclick = closeModal;
      },
      drill: () => openDrill(b.dataset.topic),
      "muse-login": openMuseLogin,
      "muse-signout": () => { state.session = "owner"; save(); location.hash = "#home"; render(); toast("Muse signed out."); },
      "draft-save": () => { state.briefing.text = $("#draftText").value; save(); softRenderForce(); toast("Draft saved."); },
      "draft-ready": () => { state.briefing.text = $("#draftText").value; state.briefing.status = state.briefing.status === "ready" ? "draft" : "ready"; save(); softRenderForce(); toast(state.briefing.status === "ready" ? `Marked ready for ${fmtTime(state.settings.morningTime)}.` : "Back to draft."); },
      "draft-regen": () => { const go = () => { state.briefing.text = null; state.briefing.status = "draft"; save(); softRenderForce(); toast("Draft rebuilt from the inputs."); }; if (state.briefing.text != null) confirmDialog("Rebuild the draft?", "Your edits to the draft text will be replaced.", "Rebuild", go); else go(); },
      "draft-copy": async () => { const t = $("#draftText").value; try { await navigator.clipboard.writeText(t); toast("Briefing copied."); } catch (er) { $("#draftText").select(); toast("Text selected. Press Ctrl+C to copy."); } },
      "inputs-apply": () => {
        const br = state.briefing; br.special = $("#inSpecial").value.trim(); br.swimNote = $("#inSwim").value.trim();
        const an = $("#inAnn").value.trim(); br.annText = an === state.settings.announcement ? null : an;
        br.text = null; br.status = "draft"; save(); softRenderForce(); toast("Inputs applied to the draft.");
      },
      "extra-done": () => { const x = state.briefing.extra[+b.dataset.i]; x.done = !x.done; save(); softRenderForce(); },
      "extra-del": () => { state.briefing.extra.splice(+b.dataset.i, 1); save(); softRenderForce(); toast("Item removed."); },
      "hist-view": () => { const x = allHistory().find((h2) => h2.date === b.dataset.date); const m = openModal(`<h3>${fmtDate(parse(x.date))}</h3><p>Delivered in chat at ${fmtTime(state.settings.morningTime)}${x.sample ? " · Sample" : ""}</p><div class="note-box" style="white-space:pre-wrap;color:var(--text)">${esc(x.text)}</div><div class="dialog-actions"><button class="pill pill-accent" data-x>Close</button></div>`); m.querySelector("[data-x]").onclick = closeModal; },
      "admin-open": () => { sessionStorage.setItem("lh.admin", "1"); render(); toast("Admin open (demo)."); },
      "admin-lock": () => { sessionStorage.removeItem("lh.admin"); adminLinks = null; render(); toast("Admin locked."); },
      "muse-view": () => { const m = openModal(`<h3>Muse's access</h3><p>${esc(D.muse.email)}</p><div class="rows"><div class="row"><span class="grow">AI Dashboard: draft, inputs, history</span><span class="status solid">Allowed</span></div><div class="row"><span class="grow">Home, School, Study, Swim, Calendar, Apps</span><span class="status shaky">Blocked</span></div><div class="row"><span class="grow">Admin and Settings</span><span class="status shaky">Blocked</span></div></div><p class="note" style="margin-top:14px">Password isn't stored in Life Hub. Only a salted hash is kept for the demo check.</p><div class="dialog-actions"><button class="pill pill-accent" data-x>Close</button></div>`); m.querySelector("[data-x]").onclick = closeModal; },
      "muse-revoke": () => confirmDialog("Revoke Muse's access?", "Muse won't be able to sign in to the AI Dashboard until you restore it.", "Revoke", () => { state.muse.revoked = true; save(); render(); toast("Muse's access revoked."); }, true),
      "muse-restore": () => confirmDialog("Restore Muse's access?", "Muse can sign in to the AI Dashboard again.", "Restore", () => { state.muse.revoked = false; save(); render(); toast("Muse's access restored."); }),
      "adm-ann-save": () => { const v = $("#admAnn").value.trim(); confirmDialog("Update the announcement bar?", v ? `The bar will read: “${esc(v)}”` : "The text is empty, so the bar will be hidden.", "Update", () => { state.settings.announcement = v; state.dismissedAnn = null; save(); render(); toast(v ? "Announcement updated." : "Announcement bar hidden."); }); },
      "adm-ann-clear": () => confirmDialog("Clear the announcement?", "The bar will be hidden.", "Clear", () => { state.settings.announcement = ""; save(); render(); toast("Announcement cleared."); }),
      "adm-links-save": () => {
        $$("[data-links=admin] input").forEach((i) => adminLinks[+i.dataset.i][i.dataset.k] = i.value);
        confirmDialog("Save app links?", `${adminLinks.filter((l) => l.name.trim()).length} links will show in the Apps grid.`, "Save", () => { state.settings.links = adminLinks.filter((l) => l.name.trim()); adminLinks = null; save(); render(); toast("App links saved."); });
      },
      "link-add": () => { $$("[data-links=admin] input").forEach((i) => adminLinks[+i.dataset.i][i.dataset.k] = i.value); adminLinks.push({ id: "c" + Date.now(), name: "New link", url: "" }); softRenderForce(); toast("Link added. Save to apply."); },
      "link-del": () => { $$("[data-links=admin] input").forEach((i) => adminLinks[+i.dataset.i][i.dataset.k] = i.value); const r = adminLinks.splice(+b.dataset.i, 1)[0]; softRenderForce(); toast(`${r.name} removed. Save to apply.`); }
    };
    if (acts[a]) { e.preventDefault(); acts[a](); }
  });
  function softRenderForce() { const sc = $(".scroll").scrollTop; render(); $(".scroll").scrollTop = sc; }

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("[data-form]"); if (!f || f.dataset.form === "muse") return;
    e.preventDefault();
    if (f.dataset.form === "weak") {
      const v = f.w.value.trim(); if (!v) { toast("Type a topic first."); return; }
      if (D.weakSpots.concat(state.weakExtra).some((x) => x.toLowerCase() === v.toLowerCase())) { toast("That topic is already on the list."); return; }
      state.weakExtra.push(v); save(); softRenderForce(); toast("Weak spot added.");
    } else if (f.dataset.form === "extra") {
      const v = f.t.value.trim(); if (!v) { toast("Type an item first."); return; }
      state.briefing.extra.push({ text: v, done: false }); state.briefing.text = null; save(); softRenderForce(); toast("Added to the briefing.");
    }
  });

  window.addEventListener("hashchange", () => { render(); $(".scroll").scrollTop = 0; });
  // tick: clock every 10 s, full refresh each minute (Now/Next, countdown, greeting)
  let lastMin = new Date().getMinutes();
  setInterval(() => {
    $$("[data-clock]").forEach((el) => el.textContent = clockStr());
    const m = new Date().getMinutes(); if (m !== lastMin) { lastMin = m; softRender(); }
  }, 10000);

  render();
  loadWeather().then(softRender);
})();
