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

async function postJSON(url, data) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, data: json };
}

function showMsg(text, ok) {
  const el = $("msg");
  el.style.display = "block";
  el.textContent = text;
  el.className = "msg " + (ok ? "ok" : "err");
}

document.addEventListener("DOMContentLoaded", () => {
  applyTheme();
  $("themeBtn").addEventListener("click", toggleTheme);

  // 👁 eye
  $("eyeBtn").addEventListener("click", () => {
    $("password").type = $("password").type === "password" ? "text" : "password";
  });

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("email").value.trim();
    const password = $("password").value;

    const r = await postJSON("/api/login", { email, password });
    if (!r.ok) return showMsg(r.data?.error || "Login failed", false);

    showMsg("Login successful ✅ Redirecting…", true);
    setTimeout(() => (location.href = "/app.html"), 600);
  });
});
