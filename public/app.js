const form = document.getElementById("event-form");
const list = document.getElementById("list");
const message = document.getElementById("message");
const title = document.getElementById("form-title");
const submit = document.getElementById("submit-button");
const cancel = document.getElementById("cancel-button");
let editingId = null;

function values() {
  return {
    customerName: document.getElementById("customerName").value.trim(),
    eventType: document.getElementById("eventType").value,
    eventDate: document.getElementById("eventDate").value,
    location: document.getElementById("location").value.trim()
  };
}
function notify(text, error=false) {
  message.textContent = text;
  message.style.color = error ? "#b23b3b" : "#27765b";
}
function resetForm() {
  form.reset(); editingId = null; title.textContent = "Add a new event";
  submit.textContent = "Save event"; cancel.hidden = true; notify("");
}
async function loadEvents() {
  list.innerHTML = '<p class="empty">Loading events…</p>';
  try {
    const response = await fetch("/api/events");
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    document.getElementById("count").textContent = result.count;
    list.innerHTML = "";
    if (!result.data.length) {
      list.innerHTML = '<p class="empty">No events yet. Add your first event above.</p>';
      return;
    }
    result.data.forEach(item => {
      const card = document.createElement("article"); card.className = "card";
      const info = document.createElement("div");
      const id = document.createElement("span"); id.className = "event-id"; id.textContent = `EVENT #${item.id}`;
      const name = document.createElement("h3"); name.textContent = item.customerName;
      const details = document.createElement("p"); details.textContent = `${item.eventType} · ${item.eventDate}`;
      const place = document.createElement("p"); place.textContent = item.location;
      info.append(id,name,details,place);
      const actions = document.createElement("div"); actions.className = "card-actions";
      const edit = document.createElement("button"); edit.className = "edit"; edit.textContent = "Edit";
      edit.onclick = () => startEdit(item);
      const del = document.createElement("button"); del.className = "delete"; del.textContent = "Delete";
      del.onclick = () => deleteEvent(item.id);
      actions.append(edit,del); card.append(info,actions); list.append(card);
    });
  } catch (err) { list.innerHTML = `<p class="empty">${err.message}</p>`; }
}
function startEdit(item) {
  editingId = item.id;
  document.getElementById("customerName").value = item.customerName;
  document.getElementById("eventType").value = item.eventType;
  document.getElementById("eventDate").value = item.eventDate;
  document.getElementById("location").value = item.location;
  title.textContent = `Edit event #${item.id}`; submit.textContent = "Update event";
  cancel.hidden = false; notify("Edit the details, then save.");
  form.scrollIntoView({behavior:"smooth",block:"center"});
}
async function deleteEvent(id) {
  if (!confirm(`Delete event #${id}?`)) return;
  try {
    const response = await fetch(`/api/events/${id}`,{method:"DELETE"});
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    if (editingId === id) resetForm();
    await loadEvents(); notify("Event deleted successfully.");
  } catch(err) { notify(err.message,true); }
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = values();
  if (!Object.values(data).every(v => String(v).trim())) return notify("Please complete every field.",true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.eventDate)) return notify("Choose a valid event date.",true);
  submit.disabled = true;
  try {
    const response = await fetch(editingId ? `/api/events/${editingId}` : "/api/events",{
      method: editingId ? "PUT" : "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    resetForm(); await loadEvents(); notify(result.message);
  } catch(err) { notify(err.message,true); }
  finally { submit.disabled = false; }
});
cancel.addEventListener("click",resetForm);
document.getElementById("refresh").addEventListener("click",loadEvents);
loadEvents();
