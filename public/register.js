const $ = (id) => document.getElementById(id);

/* -------------------- THEME -------------------- */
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

/* -------------------- HELPERS -------------------- */
function showMsg(text, ok) {
  const el = $("msg");
  el.style.display = "block";
  el.textContent = text;
  el.className = "msg " + (ok ? "ok" : "err");
}

function toggleEye(inputId, btnId) {
  const input = $(inputId);
  const btn = $(btnId);
  btn.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "🙈" : "👁";   // ✅ icon changes
  });
}

/* ✅ strength scoring */
function strengthScore(pw) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s; // 0..6
}
function renderStrength(pw) {
  const score = strengthScore(pw);
  const fill = $("strengthFill");
  const txt = $("strengthText");

  let label = "Weak";
  let percent = Math.min(100, Math.round((score / 6) * 100));

  if (score <= 2) label = "Weak";
  else if (score <= 4) label = "Medium";
  else label = "Strong";

  fill.style.width = percent + "%";

  // ✅ nice colors based on strength (no hardcoded theme colors)
  if (score <= 2) fill.style.background = "rgba(239,68,68,.85)";
  else if (score <= 4) fill.style.background = "rgba(245,158,11,.85)";
  else fill.style.background = "rgba(34,197,94,.85)";

  txt.textContent = label;
}

function isStrongEnough(pw) {
  // real strong for backend too
  return (
    pw.length >= 8 &&
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /[0-9]/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  );
}

async function postJSON(url, data) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, data: json };
}

/* -------------------- MAIN -------------------- */
document.addEventListener("DOMContentLoaded", () => {
  applyTheme();
  $("themeBtn").addEventListener("click", toggleTheme);

  toggleEye("password", "eyeBtn1");
  toggleEye("confirm", "eyeBtn2");

  // ✅ live strength
  $("password").addEventListener("input", (e) => renderStrength(e.target.value));

  $("regForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = $("name").value.trim();
    const email = $("email").value.trim();
    const password = $("password").value;
    const confirm = $("confirm").value;

    if (password !== confirm) return showMsg("Passwords do not match ❌", false);

    // ✅ use strength check, no unnecessary message under input
    if (!isStrongEnough(password)) {
      return showMsg("Password is weak ❌ Use strong password format.", false);
    }

    const r = await postJSON("/api/register", { name, email, password });
    if (!r.ok) return showMsg(r.data?.error || "Registration failed", false);

    showMsg("Account created ✅ Redirecting…", true);
    setTimeout(() => (location.href = "/login.html"), 900);
  });
});
