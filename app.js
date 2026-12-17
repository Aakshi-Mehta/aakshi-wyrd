// Renders the "All work" page from data/work-items.json.
// This is the starting point of the assignment: change anything you like.

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function formatReferenceDate(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function renderRow(item, today) {
  const done = item.status === "done";
  const overdue = !done && item.due < today;
  return `
    <tr class="${done ? "is-done" : ""}">
      <td class="id" data-label="ID">${escapeHtml(item.id)}</td>
      <td class="title" data-label="Title">${escapeHtml(item.title)}</td>
      <td class="client" data-label="Client">${escapeHtml(item.client)}</td>
      <td class="brand-cell" data-label="Brand">${escapeHtml(item.brand)}</td>
      <td class="type" data-label="Type">${escapeHtml(item.type)}</td>
      <td data-label="Status"><span class="status ${item.status === "todo" ? "todo" : done ? "done" : ""}">${STATUS_LABELS[item.status]}</span></td>
      <td data-label="Priority"><span class="priority ${item.priority}">${escapeHtml(item.priority)}</span></td>
      <td class="owners" data-label="Owners">${item.owners.map(escapeHtml).join(" · ")}</td>
      <td class="due ${overdue ? "is-overdue" : ""}" data-label="Due">${formatDue(item.due)}</td>
    </tr>`;
}

async function main() {
  const res = await fetch("data/work-items.json");
  const { today, items } = await res.json();

  const clients = [...new Set(items.map((i) => i.client))];
  document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
  document.getElementById("reference-date").textContent = `Reference date · ${formatReferenceDate(today)}`;
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#"><span>${escapeHtml(c)}</span></a>`)
    .join("");
  document.getElementById("rows").innerHTML = items.map((item) => renderRow(item, today)).join("");
}

main();
