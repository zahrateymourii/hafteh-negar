const STORAGE_KEY = "hafteh-negar-habits-v1";
const DAY_NAMES = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const $ = (selector) => document.querySelector(selector);

let habits = loadHabits();

function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) {
      return saved.filter(h => h && typeof h.title === "string" && Array.isArray(h.checks))
        .map(h => ({ id: h.id || makeId(), title: h.title, checks: Array.from({length:7}, (_,i) => Boolean(h.checks[i])) }));
    }
  } catch (error) {
    console.warn("ذخیره قبلی قابل خواندن نبود:", error);
  }
  return [];
}

function makeId() {
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function completion(checks) {
  return checks.filter(Boolean).length;
}

function percent(checks) {
  return Math.round((completion(checks) / 7) * 100);
}

function currentDayIndex() {
  // ترتیب هفته: شنبه تا جمعه. در JavaScript یکشنبه=0 و شنبه=6 است.
  return (new Date().getDay() + 1) % 7;
}

function bestStreak() {
  let best = 0;
  habits.forEach(habit => {
    let current = 0;
    habit.checks.forEach(done => {
      current = done ? current + 1 : 0;
      best = Math.max(best, current);
    });
  });
  return best;
}

function toPersianNumber(value) {
  return Number(value).toLocaleString("fa-IR");
}

function formatDate(date) {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {day:"numeric", month:"long"}).format(date);
}

function weekRangeText() {
  const now = new Date();
  const saturday = new Date(now);
  const daysSinceSaturday = (now.getDay() + 1) % 7;
  saturday.setDate(now.getDate() - daysSinceSaturday);
  const friday = new Date(saturday);
  friday.setDate(saturday.getDate() + 6);
  return `${formatDate(saturday)} تا ${formatDate(friday)}`;
}

function renderStats() {
  const totalPossible = habits.length * 7;
  const totalDone = habits.reduce((sum, h) => sum + completion(h.checks), 0);
  const overall = totalPossible ? Math.round(totalDone / totalPossible * 100) : 0;
  const todayIndex = currentDayIndex();
  const todayDone = habits.filter(h => h.checks[todayIndex]).length;

  $("#overall-percent").textContent = `${toPersianNumber(overall)}٪`;
  $("#overall-count").textContent = `${toPersianNumber(totalDone)} از ${toPersianNumber(totalPossible)} روز`;
  $("#overall-bar").style.width = `${overall}%`;
  $("#best-streak").textContent = toPersianNumber(bestStreak());
  $("#today-count").textContent = `${toPersianNumber(todayDone)}/${toPersianNumber(habits.length)}`;
  $("#today-label").textContent = habits.length ? "از عادت‌های امروزت" : "هنوز عادتی نداری";
  $("#habit-total").textContent = `${toPersianNumber(habits.length)} عادت`;
  $("#week-range").textContent = weekRangeText();
}

function renderHabits() {
  const list = $("#habit-list");
  list.replaceChildren();
  $("#empty-state").hidden = habits.length > 0;
  const today = currentDayIndex();

  habits.forEach(habit => {
    const row = document.createElement("article");
    row.className = "habit-row";

    const top = document.createElement("div");
    top.className = "habit-top";
    const info = document.createElement("div");
    info.className = "habit-info";
    const title = document.createElement("h3");
    title.className = "habit-title";
    title.textContent = habit.title;
    const meta = document.createElement("p");
    meta.className = "habit-meta";
    meta.textContent = `${toPersianNumber(completion(habit.checks))} از ۷ روز این هفته`;
    info.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "habit-actions";
    const pct = document.createElement("span");
    pct.className = "habit-percent";
    pct.textContent = `${toPersianNumber(percent(habit.checks))}٪`;
    const del = document.createElement("button");
    del.type = "button";
    del.className = "delete-button";
    del.textContent = "⌫";
    del.setAttribute("aria-label", `حذف عادت ${habit.title}`);
    del.addEventListener("click", () => {
      habits = habits.filter(item => item.id !== habit.id);
      saveHabits();
      render();
    });
    actions.append(pct, del);
    top.append(info, actions);

    const days = document.createElement("div");
    days.className = "days-grid";
    DAY_NAMES.forEach((day, index) => {
      const cell = document.createElement("div");
      cell.className = "day-cell";
      const label = document.createElement("span");
      label.className = `day-label${index === today ? " today" : ""}`;
      label.textContent = day;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = `day-toggle${habit.checks[index] ? " done" : ""}${index === today ? " today" : ""}`;
      toggle.setAttribute("aria-label", `${day}، ${habit.title}`);
      toggle.setAttribute("aria-pressed", String(habit.checks[index]));
      toggle.title = `${day}: ${habit.checks[index] ? "انجام شده" : "انجام نشده"}`;
      toggle.addEventListener("click", () => {
        habit.checks[index] = !habit.checks[index];
        saveHabits();
        render();
      });
      cell.append(label, toggle);
      days.append(cell);
    });

    row.append(top, days);
    list.append(row);
  });
}

function render() {
  renderStats();
  renderHabits();
}

$("#habit-form").addEventListener("submit", event => {
  event.preventDefault();
  const input = $("#habit-input");
  const title = input.value.trim();
  const message = $("#form-message");
  if (!title) {
    message.textContent = "لطفاً نام عادت را وارد کن.";
    input.focus();
    return;
  }
  habits.push({ id: makeId(), title, checks: Array(7).fill(false) });
  saveHabits();
  input.value = "";
  message.textContent = "";
  render();
  input.focus();
});

$("#habit-input").addEventListener("input", () => {
  $("#form-message").textContent = "";
});

$("#reset-button").addEventListener("click", () => {
  if (!habits.length) return;
  if (!window.confirm("همه تیک‌های این هفته پاک شوند؟ نام عادت‌ها باقی می‌ماند.")) return;
  habits = habits.map(h => ({ ...h, checks: Array(7).fill(false) }));
  saveHabits();
  render();
});

render();
