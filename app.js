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
const STATUS_RANK = { todo: 0, in_progress: 1, client_review: 2, blocked: 3, done: 4 };
const ATTENTION_GROUPS = {
  overdue: { rank: 0, label: "Overdue" },
  blocked: { rank: 1, label: "Blocked" },
  dueToday: { rank: 2, label: "Due today" },
  priority: { rank: 3, label: "High / urgent" },
};
const PAGE_SECTION_LABELS = {
  "overview-heading": "Overview",
  "all-work-heading": "All Work",
  "attention-heading": "Attention Required",
  "client-workload-heading": "Client Workload",
  "team-heading": "Team",
};
const ALL_WORK_STATE = {
  items: [],
  peopleByInitials: new Map(),
  search: "",
  status: "",
  priority: "",
  client: "",
  sortBy: "due",
  sortDirection: "asc",
};

const THEME_STORAGE_KEY = "wyrd-theme";

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  } catch {
    // Storage may be unavailable in privacy modes; system preference remains a safe fallback.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const toggle = document.getElementById("theme-toggle");
  toggle.setAttribute("aria-pressed", String(isDark));
  toggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  toggle.title = `Switch to ${isDark ? "light" : "dark"} theme`;
}

function bindThemeToggle() {
  const toggle = document.getElementById("theme-toggle");
  applyTheme(getInitialTheme());
  toggle.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The theme still changes for this session when storage is unavailable.
    }
  });
}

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
  const statusClass = STATUS_RANK[item.status] === undefined ? "unknown" : item.status;
  return `
    <tr class="${done ? "is-done" : ""}" tabindex="-1" data-job-id="${escapeHtml(safeText(item.id))}">
      <td class="title" data-label="JOB">
        <span class="job-id">${escapeHtml(safeText(item.id))}</span>
        ${escapeHtml(safeText(item.title))}
      </td>
      <td class="client" data-label="CLIENT">${escapeHtml(safeText(item.client))}</td>
      <td class="brand-cell" data-label="BRAND">${escapeHtml(safeText(item.brand))}</td>
      <td class="type" data-label="TYPE">${escapeHtml(safeText(item.type))}</td>
      <td data-label="STATUS"><span class="status ${statusClass}">${escapeHtml(statusLabel(item.status))}</span></td>
      <td data-label="PRIORITY"><span class="priority ${priorityClass}">${escapeHtml(priority)}</span></td>
      <td class="owners" data-label="OWNER">${escapeHtml(ownersText(item.owners))}</td>
      <td class="due ${overdue ? "is-overdue" : ""}" data-label="DUE DATE">${formatDue(item.due)}</td>
    </tr>`;
}

function getAllWorkSearchText(item) {
  const ownerTexts = Array.isArray(item.owners)
    ? item.owners.flatMap((initials) => {
      const person = ALL_WORK_STATE.peopleByInitials.get(initials);
      return [initials, person?.name, person?.role];
    })
    : [];
  return [
    item.title,
    item.client,
    item.brand,
    item.type,
    ...ownerTexts,
  ].map(safeText).join(" ").toLowerCase();
}

function getAllWorkFilteredItems() {
  const query = ALL_WORK_STATE.search.trim().toLowerCase();
  return ALL_WORK_STATE.items.filter((item) => {
    if (query && !getAllWorkSearchText(item).includes(query)) return false;
    if (ALL_WORK_STATE.status && item.status !== ALL_WORK_STATE.status) return false;
    if (ALL_WORK_STATE.priority && item.priority !== ALL_WORK_STATE.priority) return false;
    if (ALL_WORK_STATE.client && item.client !== ALL_WORK_STATE.client) return false;
    return true;
  });
}

function getAllWorkSortValue(item, sortBy) {
  if (sortBy === "due") return dueSortValue(item);
  if (sortBy === "priority") return PRIORITY_RANK[item.priority] ?? 4;
  if (sortBy === "status") return STATUS_RANK[item.status] ?? 99;
  if (sortBy === "client") return safeText(item.client).toLowerCase();
  return safeText(item.title).toLowerCase();
}

function sortAllWorkItems(items) {
  const direction = ALL_WORK_STATE.sortDirection === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const aValue = getAllWorkSortValue(a, ALL_WORK_STATE.sortBy);
    const bValue = getAllWorkSortValue(b, ALL_WORK_STATE.sortBy);
    let comparison;
    if (typeof aValue === "number" && typeof bValue === "number") {
      comparison = aValue - bValue;
    } else {
      comparison = String(aValue).localeCompare(String(bValue));
    }
    if (comparison !== 0) return comparison * direction;
    return safeText(a.id).localeCompare(safeText(b.id));
  });
}

function updateSortButtons() {
  document.querySelectorAll(".sort-button").forEach((button) => {
    const isActive = button.dataset.sort === ALL_WORK_STATE.sortBy;
    const direction = isActive ? ALL_WORK_STATE.sortDirection : "none";
    const arrow = direction === "asc" ? "↑" : direction === "desc" ? "↓" : "↕";
    button.classList.toggle("is-active", isActive);
    button.querySelector("span").textContent = arrow;
    button.closest("th").setAttribute("aria-sort", isActive
      ? (direction === "asc" ? "ascending" : "descending")
      : "none");
  });
}

function renderAllWork(today) {
  const filteredItems = getAllWorkFilteredItems();
  const sortedItems = sortAllWorkItems(filteredItems);
  const tableShell = document.querySelector(".table-shell");
  const emptyState = document.getElementById("work-empty");
  const countLabel = document.getElementById("all-work-count");
  countLabel.textContent = `Showing ${sortedItems.length} of ${ALL_WORK_STATE.items.length} jobs`;

  if (sortedItems.length === 0) {
    tableShell.hidden = true;
    emptyState.hidden = false;
  } else {
    tableShell.hidden = false;
    emptyState.hidden = true;
  }

  document.getElementById("rows").innerHTML = sortedItems.map((item) => renderRow(item, today)).join("");
  updateSortButtons();
}

function populateAllWorkFilters(items) {
  const statusOptions = [...new Set(items.map((item) => item.status).filter(Boolean))]
    .sort((a, b) => (STATUS_RANK[a] ?? 99) - (STATUS_RANK[b] ?? 99));
  const priorityOptions = [...new Set(items.map((item) => item.priority).filter(Boolean))]
    .sort((a, b) => (PRIORITY_RANK[a] ?? 99) - (PRIORITY_RANK[b] ?? 99));
  const clientOptions = [...new Set(items.map((item) => item.client).filter(Boolean))].sort();

  const statusFilter = document.getElementById("status-filter");
  const priorityFilter = document.getElementById("priority-filter");
  const clientFilter = document.getElementById("client-filter");

  statusFilter.insertAdjacentHTML("beforeend", statusOptions
    .map((status) => `<option value="${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</option>`)
    .join(""));
  priorityFilter.insertAdjacentHTML("beforeend", priorityOptions
    .map((priority) => `<option value="${escapeHtml(priority)}">${escapeHtml(safeText(priority))}</option>`)
    .join(""));
  clientFilter.insertAdjacentHTML("beforeend", clientOptions
    .map((client) => `<option value="${escapeHtml(client)}">${escapeHtml(client)}</option>`)
    .join(""));
}

function clearAllWorkFilters() {
  ALL_WORK_STATE.search = "";
  ALL_WORK_STATE.status = "";
  ALL_WORK_STATE.priority = "";
  ALL_WORK_STATE.client = "";
  ALL_WORK_STATE.sortBy = "due";
  ALL_WORK_STATE.sortDirection = "asc";
  document.getElementById("work-search").value = "";
  document.getElementById("status-filter").value = "";
  document.getElementById("priority-filter").value = "";
  document.getElementById("client-filter").value = "";
  renderAllWork(ALL_WORK_STATE.today);
}

function applyClientFilter(client) {
  ALL_WORK_STATE.client = client;
  document.getElementById("client-filter").value = client;
  renderAllWork(ALL_WORK_STATE.today);
  setActiveNavigation("all-work-heading");
  scrollToSection("all-work-heading");
}

function scrollToSection(targetId) {
  const target = document.getElementById(targetId);
  if (!target) return;
  target.tabIndex = -1;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  target.focus({ preventScroll: true });
}

function setActiveNavigation(targetId) {
  document.querySelectorAll("[data-nav-target]").forEach((link) => {
    const active = link.dataset.navTarget === targetId;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  const sectionLabel = PAGE_SECTION_LABELS[targetId];
  if (!sectionLabel) return;
  document.getElementById("breadcrumb-current").textContent = sectionLabel;
  document.getElementById("page-heading").textContent = sectionLabel;
  document.title = `${sectionLabel} · Workspace`;
}

function bindNavigation() {
  document.querySelectorAll("[data-nav-target]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const targetId = link.dataset.navTarget;
      setActiveNavigation(targetId);
      scrollToSection(targetId);
      history.replaceState(null, "", `#${targetId}`);
    });
  });
  const initialTarget = location.hash.slice(1);
  if (document.getElementById(initialTarget)) setActiveNavigation(initialTarget);

  let scrollFrame;
  const syncActiveNavigation = () => {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      const anchorLine = window.scrollY + Math.min(window.innerHeight * 0.32, 240);
      const targets = [...new Set(
        [...document.querySelectorAll("[data-nav-target]")]
          .map((link) => link.dataset.navTarget)
      )]
        .map((targetId) => {
          const target = document.getElementById(targetId);
          return target
            ? { targetId, pageTop: target.getBoundingClientRect().top + window.scrollY }
            : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.pageTop - b.pageTop);
      let activeTarget = targets[0]?.targetId || "overview-heading";

      targets.forEach(({ targetId, pageTop }) => {
        if (pageTop <= anchorLine) activeTarget = targetId;
      });

      setActiveNavigation(activeTarget);
    });
  };

  window.addEventListener("scroll", syncActiveNavigation, { passive: true });
  window.addEventListener("resize", syncActiveNavigation);
  syncActiveNavigation();
}

function renderTeam(people, items) {
  const container = document.getElementById("team-grid");
  const countLabel = document.getElementById("team-count");
  const team = (Array.isArray(people) ? people : [])
    .map((person) => ({
      person,
      assignedCount: items.filter((item) =>
        Array.isArray(item.owners) && item.owners.includes(person.initials)
      ).length,
    }))
    .sort((a, b) =>
      b.assignedCount - a.assignedCount ||
      safeText(a.person.name).localeCompare(safeText(b.person.name))
    );

  countLabel.textContent = `${team.length} members`;
  container.innerHTML = team.map(({ person, assignedCount }) => {
    return `
      <article class="team-card">
        <div class="team-card-top">
          <span class="team-avatar" aria-hidden="true">${escapeHtml(safeText(person.initials))}</span>
          <span class="team-count" aria-label="${assignedCount} assignments; a job can have multiple owners"
            title="Owner assignments; a job can have multiple owners"><strong>${assignedCount}</strong><span>Assignments</span></span>
        </div>
        <div class="team-card-info">
          <h3>${escapeHtml(safeText(person.name))}</h3>
          <p>${escapeHtml(safeText(person.role))}</p>
        </div>
      </article>`;
  }).join("");
}

function renderClientWorkload(items, today) {
  const container = document.getElementById("client-workload-grid");
  const countLabel = document.getElementById("client-workload-count");
  const clientNames = [...new Set(items.map((item) => item.client).filter(Boolean))].sort();
  const statusKeys = ["done", "in_progress", "todo", "client_review", "blocked"];
  const statusLabels = {
    done: "Done",
    in_progress: "In progress",
    todo: "To do",
    client_review: "Client review",
    blocked: "Blocked",
  };
  const sharedLegend = document.getElementById("client-workload-legend");

  countLabel.textContent = `${clientNames.length} clients`;
  sharedLegend.innerHTML = statusKeys.map((status) => `
    <li>
      <span class="legend-dot legend-dot--${status}" aria-hidden="true"></span>
      <span>${escapeHtml(statusLabels[status])}</span>
    </li>
  `).join("");
  container.innerHTML = clientNames.map((client) => {
    const clientItems = items.filter((item) => item.client === client);
    const total = clientItems.length;
    const active = clientItems.filter((item) => item.status !== "done").length;
    const overdue = clientItems.filter((item) =>
      item.status !== "done" &&
      isValidIsoDate(item.due) &&
      isValidIsoDate(today) &&
      item.due < today
    ).length;
    const blocked = clientItems.filter((item) => item.status === "blocked").length;
    const completed = clientItems.filter((item) => item.status === "done").length;
    const statusCounts = Object.fromEntries(statusKeys.map((status) =>
      [status, clientItems.filter((item) => item.status === status).length]
    ));
    const riskClasses = [
      overdue > 0 ? "client-card--overdue" : "",
      blocked > 0 ? "client-card--blocked" : "",
    ].filter(Boolean).join(" ");

    const segments = statusKeys.map((status) => {
      const count = statusCounts[status];
      const width = total === 0 ? 0 : (count / total) * 100;
      const percentage = total === 0 ? 0 : Math.round((count / total) * 100);
      const tooltip = `${statusLabels[status]}: ${count} of ${total} (${percentage}%)`;
      return count > 0
        ? `<span class="workload-segment workload-segment--${status}" style="width:${width}%"
          title="${escapeHtml(tooltip)}" data-tooltip="${escapeHtml(tooltip)}"
          role="img" aria-label="${escapeHtml(tooltip)}"></span>`
        : "";
    }).join("");
    const distributionSummary = statusKeys
      .filter((status) => statusCounts[status] > 0)
      .map((status) => {
        const count = statusCounts[status];
        const percentage = total === 0 ? 0 : Math.round((count / total) * 100);
        return `${statusLabels[status]} ${count} (${percentage}%)`;
      }).join(", ");

    return `
      <button class="client-card ${riskClasses}" type="button" data-client="${escapeHtml(client)}"
        aria-label="Filter All Work by ${escapeHtml(client)}. ${total} jobs, ${active} active, ${overdue} overdue, ${blocked} blocked, ${completed} completed. Status distribution: ${escapeHtml(distributionSummary)}.">
        <span class="client-card-header">
          <span>
            <span class="client-card-name">${escapeHtml(client)}</span>
            <span class="client-card-total">${total} jobs</span>
          </span>
          <span class="client-card-arrow" aria-hidden="true">→</span>
        </span>
        <span class="client-card-metrics">
          <span class="client-card-metrics-heading">Workload</span>
          <span class="client-card-metrics-grid">
            <span><strong>${active}</strong> active</span>
            <span><strong>${overdue}</strong> overdue</span>
            <span><strong>${blocked}</strong> blocked</span>
            <span><strong>${completed}</strong> completed</span>
          </span>
        </span>
        <span class="workload-label">Status distribution</span>
        <span class="workload-bar" aria-label="Status distribution for ${escapeHtml(client)}">${segments}</span>
      </button>`;
  }).join("");

  container.querySelectorAll(".client-card").forEach((card) => {
    card.addEventListener("click", () => applyClientFilter(card.dataset.client));
  });
}

function bindAllWorkControls(today) {
  ALL_WORK_STATE.today = today;
  document.getElementById("work-search").addEventListener("input", (event) => {
    ALL_WORK_STATE.search = event.target.value;
    renderAllWork(today);
  });
  document.getElementById("work-search").addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    renderAllWork(today);
    scrollToSection("all-work-heading");
    const firstRow = document.querySelector("#rows tr");
    if (firstRow) firstRow.focus({ preventScroll: true });
  });
  document.getElementById("status-filter").addEventListener("change", (event) => {
    ALL_WORK_STATE.status = event.target.value;
    renderAllWork(today);
  });
  document.getElementById("priority-filter").addEventListener("change", (event) => {
    ALL_WORK_STATE.priority = event.target.value;
    renderAllWork(today);
  });
  document.getElementById("client-filter").addEventListener("change", (event) => {
    ALL_WORK_STATE.client = event.target.value;
    renderAllWork(today);
  });
  document.querySelectorAll(".sort-button").forEach((button) => {
    button.addEventListener("click", () => {
      const sortBy = button.dataset.sort;
      if (ALL_WORK_STATE.sortBy === sortBy) {
        ALL_WORK_STATE.sortDirection = ALL_WORK_STATE.sortDirection === "asc" ? "desc" : "asc";
      } else {
        ALL_WORK_STATE.sortBy = sortBy;
        ALL_WORK_STATE.sortDirection = "asc";
      }
      renderAllWork(today);
    });
  });
  document.getElementById("clear-filters").addEventListener("click", clearAllWorkFilters);
  document.getElementById("empty-clear-filters").addEventListener("click", clearAllWorkFilters);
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

function renderJobRowHeader() {
  return `
    <div class="job-row-header" aria-hidden="true">
      <span>Job</span>
      <span>Client</span>
      <span>Status</span>
      <span>Priority</span>
      <span>Due Date</span>
      <span>Owner</span>
    </div>`;
}

function renderAttentionQueue(items, today) {
  const queue = buildAttentionQueue(items, today);
  const container = document.getElementById("attention-list");

  if (queue.length === 0) {
    container.innerHTML = '<div class="attention-empty">No unfinished jobs need attention.</div>';
    return;
  }

  container.innerHTML = renderJobRowHeader() + queue.map(({ item, group }) => {
    const overdue = group === "overdue";
    const urgent = item.priority === "urgent";
    const priorityGroup = group === "priority";
    const classNames = [
      "attention-item",
      overdue ? "attention-item--overdue" : "",
      urgent ? "attention-item--urgent" : "",
      group === "blocked" ? "attention-item--blocked" : "",
      priorityGroup ? "attention-item--priority" : "",
    ].filter(Boolean).join(" ");
    const priority = safeText(item.priority);
    const priorityClass = PRIORITY_RANK[item.priority] === undefined ? "unknown" : item.priority;
    const statusClass = STATUS_RANK[item.status] === undefined ? "unknown" : item.status;
    const attentionLabel = priorityGroup
      ? item.priority === "urgent" ? "Urgent" : "High priority"
      : ATTENTION_GROUPS[group].label;

    return `
      <article class="${classNames}" data-job-id="${escapeHtml(safeText(item.id))}">
        <div class="job-row-job">
          <span class="attention-group">${escapeHtml(attentionLabel)}</span>
          <h3>${escapeHtml(safeText(item.title))}</h3>
        </div>
        <div class="job-row-client">
          <span class="job-row-label">CLIENT</span>
          <span>${escapeHtml(safeText(item.client))}</span>
          <small>${escapeHtml(safeText(item.brand))}</small>
        </div>
        <div class="job-row-status">
          <span class="job-row-label">STATUS</span>
          <span class="status ${statusClass}">${escapeHtml(statusLabel(item.status))}</span>
        </div>
        <div class="job-row-priority">
          <span class="job-row-label">PRIORITY</span>
          <span class="priority ${priorityClass}">${escapeHtml(priority)}</span>
        </div>
        <div class="job-row-due">
          <span class="job-row-label">DUE DATE</span>
          <span class="attention-due ${overdue ? "is-overdue" : ""}">${escapeHtml(formatDue(item.due))}</span>
        </div>
        <div class="job-row-owner">
          <span class="job-row-label">OWNER</span>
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

  container.innerHTML = renderJobRowHeader() + matchingItems.map((item) => {
    const overdue = isValidIsoDate(item.due) && isValidIsoDate(today) && item.due < today;
    const priority = safeText(item.priority);
    const priorityClass = PRIORITY_RANK[item.priority] === undefined ? "unknown" : item.priority;
    return `
      <article class="workflow-item ${overdue ? "workflow-item--overdue" : ""}" data-job-id="${escapeHtml(safeText(item.id))}">
        <div class="job-row-job">
          <h3>${escapeHtml(safeText(item.title))}</h3>
        </div>
        <div class="job-row-client">
          <span class="job-row-label">CLIENT</span>
          <span>${escapeHtml(safeText(item.client))}</span>
          <small>${escapeHtml(safeText(item.brand))}</small>
        </div>
        <div class="job-row-status">
          <span class="job-row-label">STATUS</span>
          <span class="status ${status}">${escapeHtml(statusLabel(status))}</span>
        </div>
        <div class="job-row-priority">
          <span class="job-row-label">PRIORITY</span>
          <span class="priority ${priorityClass}">${escapeHtml(priority)}</span>
        </div>
        <div class="job-row-due">
          <span class="job-row-label">DUE DATE</span>
          <span class="workflow-due ${overdue ? "is-overdue" : ""}">${escapeHtml(formatDue(item.due))}</span>
        </div>
        <div class="job-row-owner">
          <span class="job-row-label">OWNER</span>
          <span class="workflow-owners">${escapeHtml(ownersText(item.owners))}</span>
        </div>
      </article>`;
  }).join("");
}

async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unable to load ${url}: ${response.status}`);
  return response.json();
}

async function main() {
  bindThemeToggle();
  const [workData, peopleData] = await Promise.all([
    loadJson("data/work-items.json"),
    loadJson("data/people-and-clients.json"),
  ]);
  const { today, items } = workData;
  const safeItems = Array.isArray(items)
    ? items.filter((item) => item && typeof item === "object")
    : [];
  const people = Array.isArray(peopleData.people) ? peopleData.people : [];
  ALL_WORK_STATE.items = safeItems;
  ALL_WORK_STATE.peopleByInitials = new Map(
    people.map((person) => [person.initials, person])
  );

  const clients = [...new Set(safeItems.map((item) => item.client).filter(Boolean))];
  document.getElementById("subtitle").textContent = `${safeItems.length} items across ${clients.length} clients`;
  document.getElementById("reference-date").textContent = `Reference date · ${formatReferenceDate(today)}`;
  document.getElementById("client-links").innerHTML = clients
    .map((client) => `<a class="nav-link client-nav-link" href="#all-work-heading" data-client="${escapeHtml(client)}"><span>${escapeHtml(client)}</span></a>`)
    .join("");
  document.querySelectorAll(".client-nav-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      applyClientFilter(link.dataset.client);
      setActiveNavigation("all-work-heading");
      history.replaceState(null, "", "#all-work-heading");
    });
  });
  renderOverview(safeItems, today);
  renderAttentionQueue(safeItems, today);
  renderWorkflowSection(safeItems, today, "blocked", "blocked-list", "blocked-count-label");
  renderWorkflowSection(safeItems, today, "in_progress", "in-progress-list", "in-progress-count-label");
  renderClientWorkload(safeItems, today);
  renderTeam(people, safeItems);
  populateAllWorkFilters(safeItems);
  bindAllWorkControls(today);
  bindNavigation();
  renderAllWork(today);
}

main().catch((error) => {
  console.error(error);
  document.getElementById("all-work-count").textContent = "Unable to load work";
  document.querySelector(".table-shell").hidden = true;
  const emptyState = document.getElementById("work-empty");
  emptyState.hidden = false;
  emptyState.querySelector("h3").textContent = "Unable to load work";
  emptyState.querySelector("p").textContent = "Check the local server and try refreshing.";
});
