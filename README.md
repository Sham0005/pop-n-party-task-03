# PoP N Party — CRUD App on a Database

UpStartInterns Full Stack Development — Task 03.

A simple event booking application. The frontend reads and writes through an Express API. The API stores records in a local SQLite database file.

## Requirements
- Designed SQLite `events` table.
- Frontend lists, creates, edits and deletes events through the API.
- Server-side validation before storage, plus browser-side required-field checks.
- Records persist after the server restarts.

## Run locally
1. Extract this ZIP and open the `pop-n-party-task-03` folder in VS Code.
2. Open Terminal → New Terminal.
3. Install packages:
   ```powershell
   npm.cmd install
   ```
   On macOS/Linux, use `npm install`.
4. Start the server:
   ```powershell
   npm.cmd start
   ```
5. Open `http://localhost:3000` in your browser.

Keep the terminal running while using the app.

## Database schema

Table: `events`

| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key, auto-increment |
| customerName | TEXT | Required |
| eventType | TEXT | Required |
| eventDate | TEXT | Required, YYYY-MM-DD |
| location | TEXT | Required |
| createdAt | TEXT | Creation timestamp |

The database file is created automatically at `data/pop-n-party.sqlite`. Keep this file to retain your saved events.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/events` | List events |
| GET | `/api/events/:id` | Read one event |
| POST | `/api/events` | Create event |
| PUT | `/api/events/:id` | Update event |
| DELETE | `/api/events/:id` | Delete event |

Example JSON:
```json
{
  "customerName": "Sham",
  "eventType": "Wedding",
  "eventDate": "2027-03-15",
  "location": "Salem"
}
```

The API returns `400 Bad Request` for missing fields or invalid date format and `404 Not Found` for an unknown event ID.

## Verify persistence
1. Add an event using the browser form.
2. Stop the server with `Ctrl + C`.
3. Start it again using `npm.cmd start`.
4. Refresh the page. The event should still be listed.

## Implementation note
This project uses `sql.js`, a SQLite implementation compiled to WebAssembly. The server exports the database to a local `.sqlite` file after every create, update or delete operation.
