const STORAGE_KEY = "rayed-todos";
const THEME_KEY = "rayed-todo-theme";

const form = document.getElementById("form");
const input = document.getElementById("input");
const priority = document.getElementById("priority");
const list = document.getElementById("list");
const empty = document.getElementById("empty");
const summary = document.getElementById("summary");
const bar = document.getElementById("bar");
const search = document.getElementById("search");
const themeBtn = document.getElementById("theme");

let todos = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let filter = "all";

const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function visibleTodos() {
  const q = search.value.trim().toLowerCase();
  return todos.filter((t) => {
    if (filter === "active" && t.done) return false;
    if (filter === "done" && !t.done) return false;
    return !q || t.text.toLowerCase().includes(q);
  });
}

function render() {
  list.innerHTML = "";
  const items = visibleTodos();

  for (const t of items) {
    const li = document.createElement("li");
    li.className = `item ${t.priority}${t.done ? " done" : ""}`;
    li.dataset.id = t.id;
    li.draggable = true;

    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "check";
    check.checked = t.done;
    check.setAttribute("aria-label", "Mark as done");
    check.addEventListener("change", () => update(t.id, { done: check.checked }));

    const text = document.createElement("span");
    text.className = "text";
    text.textContent = t.text;
    text.addEventListener("dblclick", () => startEdit(li, text, t));

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = t.priority;

    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Delete task");
    del.addEventListener("click", () => remove(t.id));

    li.append(check, text, tag, del);
    addDragHandlers(li);
    list.appendChild(li);
  }

  const done = todos.filter((t) => t.done).length;
  const left = todos.length - done;
  empty.style.display = items.length ? "none" : "block";
  summary.textContent = todos.length
    ? `${left} task${left === 1 ? "" : "s"} left · ${done} completed`
    : "No tasks yet";
  bar.style.width = todos.length ? `${(done / todos.length) * 100}%` : "0";
}

function add(text, prio) {
  todos.unshift({ id: uid(), text, priority: prio, done: false });
  save(); render();
}

function update(id, changes) {
  todos = todos.map((t) => (t.id === id ? { ...t, ...changes } : t));
  save(); render();
}

function remove(id) {
  todos = todos.filter((t) => t.id !== id);
  save(); render();
}

function startEdit(li, textEl, todo) {
  const edit = document.createElement("input");
  edit.className = "edit";
  edit.value = todo.text;
  edit.maxLength = 120;
  textEl.replaceWith(edit);
  edit.focus();
  edit.select();
  li.draggable = false;

  let finished = false;
  const finish = (keep) => {
    if (finished) return;
    finished = true;
    const value = edit.value.trim();
    if (keep && value) update(todo.id, { text: value });
    else render();
  };
  edit.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") finish(false);
  });
  edit.addEventListener("blur", () => finish(true));
}

// Drag and drop to reorder
let dragId = null;
function addDragHandlers(li) {
  li.addEventListener("dragstart", () => { dragId = li.dataset.id; li.classList.add("dragging"); });
  li.addEventListener("dragend", () => { li.classList.remove("dragging"); dragId = null; });
  li.addEventListener("dragover", (e) => e.preventDefault());
  li.addEventListener("drop", (e) => {
    e.preventDefault();
    const targetId = li.dataset.id;
    if (!dragId || dragId === targetId) return;
    const from = todos.findIndex((t) => t.id === dragId);
    const [moved] = todos.splice(from, 1);
    const to = todos.findIndex((t) => t.id === targetId);
    todos.splice(from <= to ? to + 1 : to, 0, moved);
    save(); render();
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  add(text, priority.value);
  input.value = "";
  input.focus();
});

document.querySelectorAll(".filter").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelector(".filter.active").classList.remove("active");
    btn.classList.add("active");
    filter = btn.dataset.filter;
    render();
  })
);

search.addEventListener("input", render);

document.getElementById("clear").addEventListener("click", () => {
  todos = todos.filter((t) => !t.done);
  save(); render();
});

// Theme
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = theme === "dark" ? "🌙" : "☀️";
  localStorage.setItem(THEME_KEY, theme);
}
themeBtn.addEventListener("click", () =>
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")
);
setTheme(localStorage.getItem(THEME_KEY) || "dark");

document.getElementById("date").textContent = new Date().toLocaleDateString(undefined, {
  weekday: "long", month: "long", day: "numeric",
});

// First visit: show a few example tasks
if (!localStorage.getItem(STORAGE_KEY)) {
  todos = [
    { id: uid(), text: "Try adding your own task above", priority: "high", done: false },
    { id: uid(), text: "Double-click me to edit", priority: "medium", done: false },
    { id: uid(), text: "Open this app", priority: "low", done: true },
  ];
  save();
}
render();
