const byId = id => document.getElementById(id);
const moods = {
  happy: "开心",
  calm: "平静",
  plain: "一般",
  sad: "难过",
  angry: "生气"
};
const weekdays = "日一二三四五六";
const cache = new Map();
const unsaved = new Set();
let selected = new Date();

// Calendar days use the browser's local time, including near midnight.
function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}

function record(date = selected) {
  const key = dateKey(date);
  if (!cache.has(key)) {
    let data;
    try {
      data = JSON.parse(localStorage.getItem("diary:" + key));
    } catch {
      byId("status").textContent = "无法读取本地记录";
    }
    cache.set(key, data || { mood: "", note: "", tasks: [] });
  }
  return cache.get(key);
}

function save() {
  const key = dateKey(selected);
  try {
    localStorage.setItem("diary:" + key, JSON.stringify(record()));
    unsaved.delete(key);
  } catch {
    unsaved.add(key);
  }
  byId("status").textContent = unsaved.size
    ? "部分记录保存失败，刷新后可能丢失"
    : "已保存在当前浏览器";
}

function face(mood) {
  const icon = document.createElement("i");
  icon.className = "face " + mood;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function drawMonth() {
  const year = selected.getFullYear();
  const month = selected.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  const cells = Math.ceil((offset + length) / 7) * 7;
  const today = dateKey(new Date());
  byId("month").textContent = year + "年 " + (month + 1) + "月";
  const grid = byId("days");
  grid.replaceChildren();
  for (let i = 0; i < cells; i++) {
    const date = new Date(year, month, i + 1 - offset);
    const key = dateKey(date);
    const { mood, tasks } = record(date);
    const button = document.createElement("button");
    button.textContent = date.getDate();
    button.setAttribute("aria-pressed", key === dateKey(selected));
    if (date.getMonth() !== month) button.className = "outside";
    if (key === today) button.setAttribute("aria-current", "date");
    const info = [key];
    if (mood) {
      button.append(face(mood));
      info.push(moods[mood]);
    }
    if (tasks.length) {
      const pending = tasks.filter(task => !task.done).length;
      button.dataset.tasks = pending ? "pending" : "done";
      info.push(pending ? pending + " 项待办" : "全部完成");
    }
    button.setAttribute("aria-label", info.join("，"));
    button.onclick = () => {
      selectDate(date);
      grid.querySelector('[aria-pressed="true"]').focus();
    };
    grid.append(button);
  }
}

function renderTasks() {
  const { tasks } = record();
  const list = byId("tasks");
  list.replaceChildren();
  byId("count").textContent = tasks.filter(task => task.done).length + " / " + tasks.length;
  tasks.forEach((task, index) => {
    const row = document.createElement("li");
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = task.done;
    check.onchange = () => {
      task.done = check.checked;
      update();
      list.children[index].querySelector("input").focus();
    };
    label.append(check, task.title);
    const remove = document.createElement("button");
    remove.textContent = "×";
    remove.setAttribute("aria-label", "删除 " + task.title);
    remove.onclick = () => {
      tasks.splice(index, 1);
      update();
    };
    row.append(label, remove);
    list.append(row);
  });
}

function render() {
  drawMonth();
  byId("date").textContent = (selected.getMonth() + 1) + "月" + selected.getDate()
    + "日 · 星期" + weekdays[selected.getDay()];
  byId("note").value = record().note;
  for (const mood of Object.keys(moods)) {
    byId(mood).setAttribute("aria-pressed", record().mood === mood);
  }
  renderTasks();
}

function update() {
  save();
  render();
}

function selectDate(date) {
  selected = date;
  byId("title").value = "";
  render();
  showPhotos(dateKey(selected));
}

function moveMonth(delta) {
  const year = selected.getFullYear();
  const month = selected.getMonth() + delta;
  const lastDay = new Date(year, month + 1, 0).getDate();
  selectDate(new Date(year, month, Math.min(selected.getDate(), lastDay)));
}

byId("prev").onclick = () => moveMonth(-1);
byId("next").onclick = () => moveMonth(1);
byId("today").onclick = () => selectDate(new Date());
for (const [mood, name] of Object.entries(moods)) {
  const button = document.createElement("button");
  button.id = mood;
  button.append(face(mood), name);
  button.onclick = () => {
    const data = record();
    data.mood = data.mood === mood ? "" : mood;
    update();
  };
  byId("moods").append(button);
}
byId("note").oninput = event => {
  record().note = event.target.value;
  save();
};
byId("add").onsubmit = event => {
  event.preventDefault();
  const input = byId("title");
  const title = input.value.trim();
  if (!title) return;
  record().tasks.push({ title, done: false });
  input.value = "";
  update();
  input.focus();
};

// Refresh cached days when another tab saves, keeping any unsaved local edits.
window.addEventListener("storage", event => {
  if (event.storageArea !== localStorage) return;
  if (event.key === null) {
    for (const key of cache.keys()) {
      if (!unsaved.has(key)) cache.delete(key);
    }
  } else {
    if (!event.key.startsWith("diary:")) return;
    const key = event.key.slice("diary:".length);
    if (unsaved.has(key) || !cache.delete(key)) return;
  }
  if (event.key === null || event.key === "diary:" + dateKey(selected)) {
    render();
  } else {
    drawMonth();
  }
});

render();
showPhotos(dateKey(selected));
