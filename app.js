// Renders the "All work" page from data/work-items.json.

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
const ATTENTION_GROUPS = {
  overdue: { rank: 0, label: "Overdue" },
  blocked: { rank: 1, label: "Blocked" },
  dueToday: { rank: 2, label: "Due today" },
  priority: { rank: 3, label: "High / urgent" },
};

function isValidIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function formatDue(iso) {
  if (!isValidIsoDate(iso)) return "No date";
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function formatReferenceDate(iso) {
  if (!isValidIsoDate(iso)) return "Reference date unavailable";
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function safeText(value) {
  return value === undefined || value === null || value === "" ? "—" : String(value);
}

function statusLabel(status) {
  return STATUS_LABELS[status] || "Unknown";
}

function ownersText(owners) {
  if (!Array.isArray(owners) || owners.length === 0) return "—";
  return owners.map(safeText).join(" · ");
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function renderRow(item, today) {
  const done = item.status === "done";
  const overdue = !done && isValidIsoDate(item.due) && isValidIsoDate(today) && item.due < today;
  const priority = safeText(item.priority);
  const priorityClass = PRIORITY_RANK[item.priority] === undefined ? "unknown" : item.priority;
  return `
    <tr class="${done ? "is-done" : ""}">
      <td class="id" data-label="ID">${escapeHtml(safeText(item.id))}</td>
      <td class="title" data-label="Title">${escapeHtml(safeText(item.title))}</td>
      <td class="client" data-label="Client">${escapeHtml(safeText(item.client))}</td>
      <td class="brand-cell" data-label="Brand">${escapeHtml(safeText(item.brand))}</td>
      <td class="type" data-label="Type">${escapeHtml(safeText(item.type))}</td>
      <td data-label="Status"><span class="status ${item.status === "todo" ? "todo" : done ? "done" : ""}">${escapeHtml(statusLabel(item.status))}</span></td>
      <td data-label="Priority"><span class="priority ${priorityClass}">${escapeHtml(priority)}</span></td>
      <td class="owners" data-label="Owners">${escapeHtml(ownersText(item.owners))}</td>
      <td class="due ${overdue ? "is-overdue" : ""}" data-label="Due">${formatDue(item.due)}</td>
    </tr>`;
}

function getAttentionGroup(item, today) {
  if (!item || item.status === "done") return null;
  if (isValidIsoDate(item.due) && isValidIsoDate(today) && item.due < today) return "overdue";
  if (item.status === "blocked") return "blocked";
  if (isValidIsoDate(item.due) && isValidIsoDate(today) && item.due === today) return "dueToday";
  if (item.priority === "high" || item.priority === "urgent") return "priority";
  return null;
}

function dueSortValue(item) {
  return isValidIsoDate(item.due) ? item.due : "9999-12-31";
}

function prioritySortValue(item) {
  return PRIORITY_RANK[item.priority] ?? 4;
}

function workflowSortValue(item, today) {
  const overdue = isValidIsoDate(item.due) && isValidIsoDate(today) && item.due < today;
  return {
    overdue: overdue ? 0 : 1,
    due: dueSortValue(item),
    priority: prioritySortValue(item),
    title: safeText(item.title),
  };
}

function sortWorkflowItems(items, today) {
  return [...items].sort((a, b) => {
    const aValue = workflowSortValue(a, today);
    const bValue = workflowSortValue(b, today);
    if (aValue.overdue !== bValue.overdue) return aValue.overdue - bValue.overdue;
    const dueDifference = aValue.due.localeCompare(bValue.due);
    if (dueDifference !== 0) return dueDifference;
    if (aValue.priority !== bValue.priority) return aValue.priority - bValue.priority;
    return aValue.title.localeCompare(bValue.title);
  });
}

function buildAttentionQueue(items, today) {
  const seen = new Set();
  return items
    .map((item) => ({ item, group: getAttentionGroup(item, today) }))
    .filter(({ item, group }) => {
      if (!group) return false;
      const key = item.id ?? item;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => {
      const groupDifference = ATTENTION_GROUPS[a.group].rank - ATTENTION_GROUPS[b.group].rank;
      if (groupDifference !== 0) return groupDifference;
      const dueDifference = dueSortValue(a.item).localeCompare(dueSortValue(b.item));
      if (dueDifference !== 0) return dueDifference;
      const priorityDifference = prioritySortValue(a.item) - prioritySortValue(b.item);
      if (priorityDifference !== 0) return priorityDifference;
      return safeText(a.item.title).localeCompare(safeText(b.item.title));
    });
}

function renderOverview(items, today) {
  const unfinished = items.filter((item) => item.status !== "done");
  const overdueCount = unfinished.filter((item) =>
    isValidIsoDate(item.due) && isValidIsoDate(today) && item.due < today
  ).length;
  const dueTodayCount = unfinished.filter((item) =>
    isValidIsoDate(item.due) && isValidIsoDate(today) && item.due === today
  ).length;
  const blockedCount = items.filter((item) => item.status === "blocked").length;

  document.getElementById("overdue-count").textContent = overdueCount;
  document.getElementById("due-today-count").textContent = dueTodayCount;
  document.getElementById("blocked-count").textContent = blockedCount;
}

function renderAttentionQueue(items, today) {
  const queue = buildAttentionQueue(items, today);
  const container = document.getElementById("attention-list");

  if (queue.length === 0) {
    container.innerHTML = '<div class="attention-empty">No unfinished jobs need attention.</div>';
    return;
  }

  container.innerHTML = queue.map(({ item, group }) => {
    const overdue = group === "overdue";
    const urgent = item.priority === "urgent";
    const classNames = [
      "attention-item",
      overdue ? "attention-item--overdue" : "",
      urgent ? "attention-item--urgent" : "",
      group === "blocked" ? "attention-item--blocked" : "",
    ].filter(Boolean).join(" ");
    const clientBrand = [safeText(item.client), safeText(item.brand)].join(" · ");
    const priority = safeText(item.priority);
    const priorityClass = PRIORITY_RANK[item.priority] === undefined ? "unknown" : item.priority;

    return `
      <article class="${classNames}" data-job-id="${escapeHtml(safeText(item.id))}">
        <div class="attention-item-main">
          <span class="attention-group">${escapeHtml(ATTENTION_GROUPS[group].label)}</span>
          <h3>${escapeHtml(safeText(item.title))}</h3>
          <p>${escapeHtml(clientBrand)}</p>
        </div>
        <div class="attention-item-meta">
          <span class="status ${item.status === "todo" ? "todo" : ""}">${escapeHtml(statusLabel(item.status))}</span>
          <span class="priority ${priorityClass}">${escapeHtml(priority)}</span>
          <span class="attention-due ${overdue ? "is-overdue" : ""}">${escapeHtml(formatDue(item.due))}</span>
          <span class="attention-owners">${escapeHtml(ownersText(item.owners))}</span>
        </div>
      </article>`;
  }).join("");
}

function renderWorkflowSection(items, today, status, containerId, countId) {
  const matchingItems = sortWorkflowItems(
    items.filter((item) => item.status === status),
    today
  );
  const container = document.getElementById(containerId);
  const countLabel = document.getElementById(countId);
  countLabel.textContent = `${matchingItems.length} ${matchingItems.length === 1 ? "job" : "jobs"}`;

  if (matchingItems.length === 0) {
    container.innerHTML = '<div class="workflow-empty">No jobs in this section.</div>';
    return;
  }

  container.innerHTML = matchingItems.map((item) => {
    const overdue = isValidIsoDate(item.due) && isValidIsoDate(today) && item.due < today;
    const priority = safeText(item.priority);
    const priorityClass = PRIORITY_RANK[item.priority] === undefined ? "unknown" : item.priority;
    const clientBrand = [safeText(item.client), safeText(item.brand)].join(" · ");

    return `
      <article class="workflow-item ${overdue ? "workflow-item--overdue" : ""}" data-job-id="${escapeHtml(safeText(item.id))}">
        <div class="workflow-item-main">
          <div class="workflow-item-heading">
            <h3>${escapeHtml(safeText(item.title))}</h3>
            ${status === "blocked" ? '<span class="workflow-status">Blocked</span>' : ""}
          </div>
          <p>${escapeHtml(clientBrand)}</p>
        </div>
        <div class="workflow-item-meta">
          <span class="priority ${priorityClass}">${escapeHtml(priority)}</span>
          <span class="workflow-due ${overdue ? "is-overdue" : ""}">${escapeHtml(formatDue(item.due))}</span>
          <span class="workflow-owners">${escapeHtml(ownersText(item.owners))}</span>
        </div>
      </article>`;
  }).join("");
}

async function main() {
  const res = await fetch("data/work-items.json");
  const { today, items } = await res.json();
  const safeItems = Array.isArray(items)
    ? items.filter((item) => item && typeof item === "object")
    : [];

  const clients = [...new Set(safeItems.map((item) => item.client).filter(Boolean))];
  document.getElementById("subtitle").textContent = `${safeItems.length} items across ${clients.length} clients`;
  document.getElementById("reference-date").textContent = `Reference date · ${formatReferenceDate(today)}`;
  document.getElementById("client-links").innerHTML = clients
    .map((client) => `<a class="nav-link" href="#"><span>${escapeHtml(client)}</span></a>`)
    .join("");
  renderOverview(safeItems, today);
  renderAttentionQueue(safeItems, today);
  renderWorkflowSection(safeItems, today, "blocked", "blocked-list", "blocked-count-label");
  renderWorkflowSection(safeItems, today, "in_progress", "in-progress-list", "in-progress-count-label");
  document.getElementById("rows").innerHTML = safeItems.map((item) => renderRow(item, today)).join("");
}

main();
