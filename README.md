# Wyrd Work Command Center
A responsive production operations dashboard that helps managers track jobs, identify bottlenecks and understand workload across clients and team members.

**Live Demo:** [https://aakshi-wyrd.vercel.app/](https://aakshi-wyrd.vercel.app/)

**GitHub Repository:** [https://github.com/Aakshi-Mehta/aakshi-wyrd](https://github.com/Aakshi-Mehta/aakshi-wyrd)

---

## Overview
Managing multiple clients, production jobs, deadlines and team members can make it difficult to identify what needs attention first.

The **Wyrd Work Command Center** reorganises a dataset of 50 jobs across five clients into a single-page dashboard. It gives production managers a clearer view of overdue work, blocked tasks, ongoing jobs, client workload and team assignments.

The dashboard is designed around quick information discovery, clear visual hierarchy and easy navigation.

## Key Features

### 1. Work Overview

- Summary of overdue jobs, jobs due today and blocked jobs.
- At-a-glance understanding of the current production workflow.

### 2. Needs Attention

- Highlights jobs requiring attention.
- Makes overdue and urgent work easier to identify.
- Displays relevant job, client, status, priority, due date and owner information.

### 3. Blocked Work

- Provides a focused view of blocked jobs.
- Makes workflow bottlenecks easier to identify.

### 4. In Progress

- Shows ongoing production work.
- Helps managers understand which team members own each job.

### 5. Client Workload

- Displays workload across all five clients.
- Uses horizontal stacked bars to visualise job-status distribution.
- Shows active, overdue, blocked and completed workload metrics.
- Makes comparisons between clients easier.

### 6. Team Overview

- Displays team members and their roles.
- Shows assignment counts to provide an overview of team workload.

### 7. All Work

- Provides access to the complete job dataset.
- Includes filtering by status, priority and client.
- Supports sorting and searching for easier job discovery.

### 8. User Experience

- Responsive desktop and mobile layouts.
- Light and dark themes.
- Sidebar navigation between dashboard sections.
- Consistent typography, status indicators and visual hierarchy.

## Technology Stack
| Technology | Purpose |
| --- | --- |
| HTML5 | Page structure |
| CSS3 | Styling, layouts, responsiveness and themes |
| JavaScript | Data processing, rendering and interactions |
| JSON | Job, client and team data |
| Vercel | Deployment and hosting |

The project uses vanilla HTML, CSS and JavaScript without a frontend framework.

## Project Structure
Document the actual project structure. It should broadly resemble:

```text
aakshi-wyrd/
├── index.html
├── styles.css
├── app.js
├── data/
│   ├── work-items.json
│   └── people-and-clients.json
├── docs/
│   ├── starting-screen.png
│   └── design-decisions.md
├── README.md
└── .gitignore
```

## Running Locally
The application loads JSON data using JavaScript, so it should be run through a local HTTP server rather than opening index.html directly.

### Prerequisites

- Python 3 installed.
- A modern web browser.

### Steps

1. Clone the repository:
```bash
git clone https://github.com/Aakshi-Mehta/aakshi-wyrd.git
```

2. Start the local server:
```bash
python -m http.server 8000
```

3. Open the application:
```text
http://localhost:8000
```

## Design Approach
The dashboard was designed around three questions a production manager should be able to answer quickly:

1. What work needs attention first?
2. Which jobs are blocked and need intervention?
3. What work is currently in progress, and who owns it?
The most important operational information is prioritised, while the complete dataset remains accessible through the All Work section.

The Client Workload section uses horizontal stacked bars to make status distribution easier to compare across clients.

For more information about the layout, information hierarchy and design decisions, see [Design Decisions](docs/design-decisions.md).

## Application Architecture
This is a frontend-only application.

- JavaScript loads the supplied JSON data.
- Dashboard sections are generated from the loaded data.
- Navigation moves between sections within the same page.
- Search, filters and sorting operate on the available job data.
No separate backend or external API is required for the current implementation.

## AI Tool Usage
AI tools were used as development assistants during the project for design exploration, implementation support, code refinement and debugging.

Implementation decisions and generated changes were reviewed during development, with the goal of keeping the application aligned with the assignment requirements.

## Deployment
The application is deployed using Vercel.

**Live website:** [https://aakshi-wyrd.vercel.app/](https://aakshi-wyrd.vercel.app/)

## Author
**Aakshi Mehta**

GitHub: [https://github.com/Aakshi-Mehta](https://github.com/Aakshi-Mehta)

---
