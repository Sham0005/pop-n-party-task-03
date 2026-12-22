const express = require("express");
const fs = require("fs");
const path = require("path");
const initSqlJs = require("sql.js");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "data", "pop-n-party.sqlite");
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function validate(body) {
  const fields = ["customerName", "eventType", "eventDate", "location"];
  if (!body || !fields.every(k => typeof body[k] === "string" && body[k].trim())) {
    return "All fields are required: customerName, eventType, eventDate and location.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.eventDate)) return "eventDate must use YYYY-MM-DD format.";
  return null;
}
function readRows(stmt) {
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

(async () => {
  const SQL = await initSqlJs({ locateFile: f => require.resolve("sql.js/dist/" + f) });
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const db = fs.existsSync(DB_FILE)
    ? new SQL.Database(fs.readFileSync(DB_FILE))
    : new SQL.Database();

  db.run(`CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customerName TEXT NOT NULL,
    eventType TEXT NOT NULL,
    eventDate TEXT NOT NULL,
    location TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);

  function save() { fs.writeFileSync(DB_FILE, Buffer.from(db.export())); }
  save();

  app.get("/api/events", (req, res) => {
    const rows = readRows(db.prepare("SELECT id, customerName, eventType, eventDate, location FROM events ORDER BY id DESC"));
    res.status(200).json({ success: true, count: rows.length, data: rows });
  });

  app.get("/api/events/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "A valid event ID is required." });
    const stmt = db.prepare("SELECT id, customerName, eventType, eventDate, location FROM events WHERE id = ?");
    stmt.bind([id]);
    const rows = readRows(stmt);
    if (!rows.length) return res.status(404).json({ success: false, message: `Event with ID ${id} was not found.` });
    res.status(200).json({ success: true, data: rows[0] });
  });

  app.post("/api/events", (req, res) => {
    const error = validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    const { customerName, eventType, eventDate, location } = req.body;
    db.run("INSERT INTO events (customerName, eventType, eventDate, location) VALUES (?, ?, ?, ?)",
      [customerName.trim(), eventType.trim(), eventDate, location.trim()]);
    const id = db.exec("SELECT last_insert_rowid()")[0].values[0][0];
    save();
    const stmt = db.prepare("SELECT id, customerName, eventType, eventDate, location FROM events WHERE id = ?");
    stmt.bind([id]);
    res.status(201).json({ success: true, message: "Event created successfully.", data: readRows(stmt)[0] });
  });

  app.put("/api/events/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "A valid event ID is required." });
    const error = validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    const check = db.prepare("SELECT id FROM events WHERE id = ?");
    check.bind([id]);
    if (!readRows(check).length) return res.status(404).json({ success: false, message: `Event with ID ${id} was not found.` });
    const { customerName, eventType, eventDate, location } = req.body;
    db.run("UPDATE events SET customerName=?, eventType=?, eventDate=?, location=? WHERE id=?",
      [customerName.trim(), eventType.trim(), eventDate, location.trim(), id]);
    save();
    const stmt = db.prepare("SELECT id, customerName, eventType, eventDate, location FROM events WHERE id = ?");
    stmt.bind([id]);
    res.status(200).json({ success: true, message: "Event updated successfully.", data: readRows(stmt)[0] });
  });

  app.delete("/api/events/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "A valid event ID is required." });
    const stmt = db.prepare("SELECT id, customerName, eventType, eventDate, location FROM events WHERE id = ?");
    stmt.bind([id]);
    const event = readRows(stmt)[0];
    if (!event) return res.status(404).json({ success: false, message: `Event with ID ${id} was not found.` });
    db.run("DELETE FROM events WHERE id = ?", [id]);
    save();
    res.status(200).json({ success: true, message: "Event deleted successfully.", data: event });
  });

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err)
      return res.status(400).json({ success: false, message: "Invalid JSON request body." });
    next(err);
  });

  app.listen(PORT, () => console.log(`PoP N Party database app running at http://localhost:${PORT}`));
})().catch(err => { console.error(err); process.exit(1); });
