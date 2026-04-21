const $ = (id) => document.getElementById(id);

function applyTheme() {
  const theme = localStorage.getItem("theme") || "light";
  document.documentElement.dataset.theme = theme;
  $("themeBtn").textContent = theme === "dark" ? "☀️" : "🌙";
}

function toggleTheme() {
  const html = document.documentElement;
  const next = html.dataset.theme === "light" ? "dark" : "light";
  html.dataset.theme = next;
  localStorage.setItem("theme", next);
  $("themeBtn").textContent = next === "dark" ? "☀️" : "🌙";
}

async function api(path, method="GET", body=null) {
  const res = await fetch(path, {
    method,
    headers: body ? {"Content-Type":"application/json"} : {},
    body: body ? JSON.stringify(body) : null
  });
  const json = await res.json().catch(()=>({}));
  return { ok: res.ok, data: json };
}

// 🔔 notification permission
async function ensureNotificationPermission(){
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  const p = await Notification.requestPermission();
  return p === "granted";
}

let cache = [];
const timers = new Map(); // id -> interval
const timerState = new Map(); // id -> seconds

function formatTime(sec){
  const m = String(Math.floor(sec/60)).padStart(2,"0");
  const s = String(sec%60).padStart(2,"0");
  return `${m}:${s}`;
}

function taskHTML(t){
  const sec = timerState.get(t.id) ?? (t.timerSeconds || 0);
  const time = formatTime(sec);

  return `
    <li class="task">
      <div>
        <div class="taskTitle ${t.done ? "taskDone" : ""}">${t.text}</div>
        <div class="meta">
          <span class="badge">⏱ ${time}</span>
          ${t.reminderAt ? `<span class="badge">🔔 ${new Date(t.reminderAt).toLocaleString()}</span>` : `<span class="badge">🔔 No reminder</span>`}
        </div>
      </div>

      <div class="actions">
        <button class="smallBtn" data-act="toggle" data-id="${t.id}">${t.done ? "↩" : "✔"}</button>
        <button class="smallBtn" data-act="timer" data-id="${t.id}">⏱</button>
        <button class="smallBtn" data-act="rem" data-id="${t.id}">🔔</button>
        <button class="smallBtn" data-act="edit" data-id="${t.id}">✏</button>
        <button class="smallBtn danger" data-act="del" data-id="${t.id}">🗑</button>
      </div>
    </li>
  `;
}

async function checkLogin(){
  const r = await api("/api/me");
  if (!r.ok) location.href="/login.html";
  $("welcome").textContent = `Hi ${r.data.name} 👋 Welcome`;
}

async function render(){
  const r = await api("/api/tasks");
  if (!r.ok) return;
  cache = r.data;

  const q = $("search").value.toLowerCase().trim();
  const mode = $("filter").value;

  let visible = cache.filter(t => t.text.toLowerCase().includes(q));
  if (mode==="active") visible = visible.filter(t => !t.done);
  if (mode==="done") visible = visible.filter(t => t.done);

  // load timer state
  for(const t of visible){
    if (!timerState.has(t.id)) timerState.set(t.id, t.timerSeconds || 0);
  }

  $("list").innerHTML = visible.map(taskHTML).join("");
}

async function addTask(){
  const text = $("taskText").value.trim();
  const reminderAt = $("reminderTime").value ? new Date($("reminderTime").value).toISOString() : "";

  if (!text) return alert("Enter a task");

  const r = await api("/api/tasks","POST",{ text, reminderAt });
  if (!r.ok) return alert(r.data?.error || "Cannot add task");

  $("taskText").value="";
  $("reminderTime").value="";
  render();
}

async function toggleDone(id){
  const t = cache.find(x=>x.id===id);
  if(!t) return;
  await api(`/api/tasks/${id}`,"PATCH",{ done: !t.done });
  render();
}

async function deleteTask(id){
  await api(`/api/tasks/${id}`,"DELETE");
  timerStop(id);
  render();
}

async function editTask(id){
  const t = cache.find(x=>x.id===id);
  const nt = prompt("Edit task:", t.text);
  if(!nt || !nt.trim()) return;
  await api(`/api/tasks/${id}`,"PATCH",{ text: nt.trim() });
  render();
}

/* ---------------- TIMER ---------------- */
function timerStart(id){
  if (timers.has(id)) return; // already running

  const interval = setInterval(async ()=>{
    const sec = (timerState.get(id) || 0) + 1;
    timerState.set(id, sec);

    // update UI quickly
    const badge = document.querySelector(`button[data-id="${id}"][data-act="timer"]`)
      ?.closest(".task")
      ?.querySelector(".badge");
    if (badge) badge.textContent = `⏱ ${formatTime(sec)}`;

    // save every 5 sec to backend
    if (sec % 5 === 0){
      await api(`/api/tasks/${id}`, "PATCH", { timerSeconds: sec });
    }
  }, 1000);

  timers.set(id, interval);
}

async function timerStop(id){
  if (!timers.has(id)) return;
  clearInterval(timers.get(id));
  timers.delete(id);

  // save final time
  const sec = timerState.get(id) || 0;
  await api(`/api/tasks/${id}`, "PATCH", { timerSeconds: sec });
}

async function timerReset(id){
  timerStop(id);
  timerState.set(id, 0);
  await api(`/api/tasks/${id}`, "PATCH", { timerSeconds: 0 });
  render();
}

/* ---------------- REMINDER ---------------- */
async function setReminder(id){
  const ok = await ensureNotificationPermission();
  if (!ok) return alert("Notification permission not allowed");

  const input = prompt("Enter reminder time (YYYY-MM-DD HH:MM)\nExample: 2026-01-23 18:30");
  if (!input) return;

  const iso = new Date(input.replace(" ", "T")).toISOString();
  await api(`/api/tasks/${id}`, "PATCH", { reminderAt: iso });
  render();
}

function startReminderWatcher(){
  setInterval(()=>{
    const now = Date.now();
    for(const t of cache){
      if (!t.reminderAt) continue;
      const time = new Date(t.reminderAt).getTime();

      // trigger exactly around time
      if (Math.abs(time - now) < 8000 && !t._reminded){
        t._reminded = true;
        new Notification("To-Do Reminder 🔔", { body: t.text });
      }
    }
  }, 5000);
}

/* ---------------- EVENTS ---------------- */
document.addEventListener("DOMContentLoaded", async ()=>{
  applyTheme();
  $("themeBtn").onclick = toggleTheme;

  $("addBtn").onclick = addTask;
  $("search").oninput = render;
  $("filter").onchange = render;

  $("logoutBtn").onclick = async ()=>{
    await api("/api/logout","POST");
    location.href="/login.html";
  };

  $("clearDone").onclick = async ()=>{
    const done = cache.filter(t=>t.done);
    for(const t of done){
      await api(`/api/tasks/${t.id}`,"DELETE");
      timerStop(t.id);
    }
    render();
  };

  $("list").onclick = async (e)=>{
    const btn = e.target.closest("button");
    if(!btn) return;
    const id = Number(btn.dataset.id);
    const act = btn.dataset.act;

    if(act==="toggle") return toggleDone(id);
    if(act==="del") return deleteTask(id);
    if(act==="edit") return editTask(id);

    if(act==="timer"){
      // Timer menu (Start/Stop/Reset)
      const choice = prompt("Timer: type START / STOP / RESET").toLowerCase();
      if(choice==="start") timerStart(id);
      if(choice==="stop") timerStop(id);
      if(choice==="reset") timerReset(id);
      return;
    }

    if(act==="rem") return setReminder(id);
  };

  await checkLogin();
  await render();
  startReminderWatcher();
});
