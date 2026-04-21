import http from "http";
import fs from "fs";
import path from "path";
import url from "url";
import crypto from "crypto";
import os from "os";
import mysql from "mysql2/promise";
import { createClient } from "redis";
import "dotenv/config";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || "0.0.0.0";
const publicDir = path.join(__dirname, "public");

/* -------------------- DATABASE SETUP -------------------- */
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Redis Client
const redis = createClient({
  url: process.env.REDIS_URL
});
redis.on("error", (err) => console.log("Redis Client Error", err));
await redis.connect();

async function initDB() {
  const usersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      passwordHash VARCHAR(255) NOT NULL,
      token VARCHAR(255)
    );
  `;
  const tasksTable = `
    CREATE TABLE IF NOT EXISTS tasks (
      id BIGINT PRIMARY KEY,
      userId BIGINT NOT NULL,
      text TEXT NOT NULL,
      done BOOLEAN DEFAULT FALSE,
      createdAt DATETIME NOT NULL,
      dayKey VARCHAR(10) NOT NULL,
      reminderAt VARCHAR(255),
      timerSeconds INT DEFAULT 0,
      FOREIGN KEY (userId) REFERENCES users(id)
    );
  `;
  await pool.query(usersTable);
  await pool.query(tasksTable);
  console.log("✅ Database initialized");
}
await initDB();

/* -------------------- DATE -------------------- */
function todayYYYYMMDD() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/* -------------------- AUTH -------------------- */
function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  return Object.fromEntries(
    header.split(";").map((c) => {
      const [k, ...v] = c.trim().split("=");
      return [k, decodeURIComponent(v.join("="))];
    })
  );
}

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function strongPassword(p) {
  return (
    typeof p === "string" &&
    p.length >= 8 &&
    /[A-Z]/.test(p) &&
    /[a-z]/.test(p) &&
    /[0-9]/.test(p) &&
    /[^A-Za-z0-9]/.test(p)
  );
}

async function getUserFromToken(req) {
  const token = parseCookies(req).token;
  if (!token) return null;

  try {
    const userId = await redis.get(`session:${token}`);
    if (userId) {
      const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [userId]);
      return rows[0] || null;
    }

    const [rows] = await pool.query("SELECT * FROM users WHERE token = ?", [token]);
    const user = rows[0] || null;
    if (user) {
      await redis.set(`session:${token}`, user.id.toString(), { EX: 86400 });
    }
    return user;
  } catch (err) {
    console.error("Auth error:", err);
    return null;
  }
}

/* -------------------- RESPONSES -------------------- */
function sendJSON(res, statusCode, data, extraHeaders = {}) {
  res.writeHead(statusCode, { "Content-Type": "application/json", ...extraHeaders });
  res.end(JSON.stringify(data));
}

function serveStatic(filePath, res) {
  const ext = path.extname(filePath);
  const types = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".json": "application/json"
  };
  const type = types[ext] || "text/plain";

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": type });
    res.end(content);
  });
}

/* -------------------- SERVER -------------------- */
const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  try {
    /* ========== AUTH ROUTES ========== */

    // Register
    if (pathname === "/api/register" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { name, email, password } = JSON.parse(body || "{}");

      if (!name || !email || !password) return sendJSON(res, 400, { error: "All fields required" });
      if (!strongPassword(password)) return sendJSON(res, 400, { error: "Weak password." });

      const [exists] = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [email]);
      if (exists.length) return sendJSON(res, 409, { error: "Email already exists" });

      await pool.query(
        "INSERT INTO users (id, name, email, passwordHash) VALUES (?, ?, ?, ?)",
        [Date.now(), name, email, hashPassword(password)]
      );
      return sendJSON(res, 201, { message: "Registered successfully ✅" });
    }

    // Login
    if (pathname === "/api/login" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { email, password } = JSON.parse(body || "{}");

      const [users] = await pool.query("SELECT * FROM users WHERE LOWER(email) = LOWER(?)", [email || ""]);
      const user = users[0];
      if (!user || user.passwordHash !== hashPassword(password || "")) {
        return sendJSON(res, 401, { error: "Invalid credentials" });
      }

      const token = crypto.randomBytes(24).toString("hex");
      await pool.query("UPDATE users SET token = ? WHERE id = ?", [token, user.id]);
      await redis.set(`session:${token}`, user.id.toString(), { EX: 86400 });

      return sendJSON(
        res,
        200,
        { message: "Login success ✅", name: user.name },
        { "Set-Cookie": `token=${encodeURIComponent(token)}; HttpOnly; Path=/` }
      );
    }

    // Logout
    if (pathname === "/api/logout" && req.method === "POST") {
      const token = parseCookies(req).token;
      if (token) {
        await pool.query("UPDATE users SET token = NULL WHERE token = ?", [token]);
        await redis.del(`session:${token}`);
      }
      return sendJSON(res, 200, { message: "Logged out ✅" }, { "Set-Cookie": "token=; Max-Age=0; Path=/" });
    }

    // Me
    if (pathname === "/api/me" && req.method === "GET") {
      const user = await getUserFromToken(req);
      if (!user) return sendJSON(res, 401, { error: "Not logged in" });
      return sendJSON(res, 200, { id: user.id, name: user.name, email: user.email });
    }

    // Get tasks
    if (pathname === "/api/tasks" && req.method === "GET") {
      const user = await getUserFromToken(req);
      if (!user) return sendJSON(res, 401, { error: "Not logged in" });

      const [tasks] = await pool.query("SELECT * FROM tasks WHERE userId = ? ORDER BY id DESC", [user.id]);
      return sendJSON(res, 200, tasks);
    }

    // Add task
    if (pathname === "/api/tasks" && req.method === "POST") {
      const user = await getUserFromToken(req);
      if (!user) return sendJSON(res, 401, { error: "Not logged in" });

      let body = "";
      for await (const chunk of req) body += chunk;
      const { text, reminderAt } = JSON.parse(body || "{}");
      if (!text || !String(text).trim()) return sendJSON(res, 400, { error: "Task text required" });

      const today = todayYYYYMMDD();
      const [counts] = await pool.query("SELECT COUNT(*) as count FROM tasks WHERE userId = ? AND dayKey = ?", [user.id, today]);
      if (counts[0].count >= 3) return sendJSON(res, 429, { error: "Daily limit reached (3 tasks/day)." });

      const task = {
        id: Date.now(),
        userId: user.id,
        text: String(text).trim(),
        done: false,
        createdAt: new Date().toISOString().slice(0, 19).replace('T', ' '), // MySQL datetime format
        dayKey: today,
        reminderAt: reminderAt || "",
        timerSeconds: 0
      };

      await pool.query(
        "INSERT INTO tasks (id, userId, text, done, createdAt, dayKey, reminderAt, timerSeconds) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [task.id, task.userId, task.text, task.done, task.createdAt, task.dayKey, task.reminderAt, task.timerSeconds]
      );
      return sendJSON(res, 201, task);
    }

    // Update task
    if (pathname.startsWith("/api/tasks/") && req.method === "PATCH") {
      const user = await getUserFromToken(req);
      if (!user) return sendJSON(res, 401, { error: "Not logged in" });

      const id = Number(pathname.split("/").pop());
      let body = "";
      for await (const chunk of req) body += chunk;
      const updates = JSON.parse(body || "{}");

      const [rows] = await pool.query("SELECT * FROM tasks WHERE id = ? AND userId = ?", [id, user.id]);
      const task = rows[0];
      if (!task) return sendJSON(res, 404, { error: "Task not found" });

      const allowed = ["text", "done", "timerSeconds", "reminderAt"];
      const fields = [];
      const values = [];
      for (const k of allowed) {
        if (updates[k] !== undefined) {
          fields.push(`${k} = ?`);
          values.push(updates[k]);
        }
      }
      if (fields.length > 0) {
        values.push(id);
        await pool.query(`UPDATE tasks SET ${fields.join(", ")} WHERE id = ?`, values);
      }

      const [updated] = await pool.query("SELECT * FROM tasks WHERE id = ?", [id]);
      return sendJSON(res, 200, updated[0]);
    }

    // Delete task
    if (pathname.startsWith("/api/tasks/") && req.method === "DELETE") {
      const user = await getUserFromToken(req);
      if (!user) return sendJSON(res, 401, { error: "Not logged in" });

      const id = Number(pathname.split("/").pop());
      const [result] = await pool.query("DELETE FROM tasks WHERE id = ? AND userId = ?", [id, user.id]);

      if (result.affectedRows === 0) return sendJSON(res, 404, { error: "Task not found" });
      return sendJSON(res, 200, { message: "Deleted ✅" });
    }

    if (pathname === "/") return serveStatic(path.join(publicDir, "login.html"), res);

    const filePath = path.join(publicDir, pathname);
    return serveStatic(filePath, res);
  } catch (err) {
    console.error("Server Error:", err);
    return sendJSON(res, 500, { error: "Internal Server Error" });
  }
});

  
  if (pathname === "/") return serveStatic(path.join(publicDir, "login.html"), res);

  const filePath = path.join(publicDir, pathname);
  return serveStatic(filePath, res);
});


function getLocalIP() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return null;
}

server.listen(PORT, HOST, () => {
  const ip = getLocalIP();
  console.log(`✅ Server running:
Local:   http://localhost:${PORT}`);
  if (ip) console.log(`Network: http://${ip}:${PORT}   (open on phone ✅)`);
});
