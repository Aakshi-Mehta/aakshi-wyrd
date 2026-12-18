# Wyrd Dashboard Design Decisions

## 1. Problem Understanding

The original interface presented 50 jobs across five clients in a way that required managers to scan multiple rows to understand the overall workflow. Important signals could be hidden among routine information, making it harder to identify overdue, blocked or actively progressing work.

The dashboard reorganises the same supplied dataset around operational questions and time-sensitive information. It keeps the complete dataset available without requiring managers to interpret every row before understanding the current workflow.

## 2. Three Key User Questions

The dashboard is structured to help a manager answer three questions quickly:

1. **What needs attention first?**  
   Work Overview shows overdue, due-today and blocked totals. Needs Attention presents overdue and urgent jobs with their client, status, priority, due date and owner.

2. **What is blocked and requires intervention?**  
   The Blocked Work section isolates jobs with a blocked status so bottlenecks are visible without searching the complete table.

3. **What is currently in progress, and who owns it?**  
   The In Progress section lists active jobs and their owners. The Team Overview adds a broader view of roles and assignment counts.

## 3. Information Architecture

- **Work Overview:** Provides a concise operational summary of overdue, due-today and blocked work.
- **Needs Attention:** Prioritises overdue and urgent jobs that require the earliest response.
- **Blocked Work:** Focuses attention on workflow bottlenecks.
- **In Progress:** Shows ongoing work and ownership.
- **Client Workload:** Compares status distribution and workload across the five clients.
- **Team Overview:** Presents team roles and assignment counts.
- **All Work:** Gives access to the complete dataset with search, filtering and sorting.

## 4. Information Hierarchy

Attention-related information appears before detailed workload and team information because overdue and blocked work is usually more time-sensitive than broad comparisons. The opening summary provides immediate operational context, while the later sections support deeper analysis.

This hierarchy keeps the main view focused. Secondary detail remains accessible through the page rather than competing with the most urgent information.

## 5. Client Workload Visualisation

The Client Workload section uses horizontal stacked bars because they communicate a client's status distribution in a compact, comparable format.

- Each bar represents one client's total jobs.
- Segments show the relative share of each status.
- A shared legend makes colours consistent across clients.
- Numerical active, overdue, blocked and completed metrics provide supporting detail.
- Segment labels and accessible text provide status, exact job count and percentage information, so communication does not depend on colour alone.

## 6. Navigation

The dashboard uses a single-page sidebar so users can move directly between operational sections without leaving the workspace. The navigation adapts to smaller screens while preserving access to the same sections.

Selecting a client in the client navigation or Client Workload section applies that client's filter in All Work. This uses the already-loaded dataset and narrows the existing table without making an additional API request.

## 7. Responsive Design

On desktop, the dashboard uses a wide content area with compact cards and a full table layout. The sidebar remains visible for direct section navigation.

On tablet and mobile widths, the sidebar becomes a compact horizontal navigation area, dashboard content stacks more naturally, and the All Work table becomes card-like rows. Status and priority values remain aligned with their labels, and the layout avoids horizontal page overflow.

## 8. Design Principles

- **Clarity:** Important operational signals are separated from detailed records.
- **Visual hierarchy:** Urgent information appears before secondary analysis.
- **Consistency:** Shared spacing, typography, status colours and component patterns are reused.
- **Accessibility:** Semantic labels, keyboard focus, accessible chart descriptions and readable status indicators support use without relying only on visual cues.
- **Responsiveness:** Desktop, tablet and mobile layouts preserve the same workflow.
- **Data integrity:** Dashboard counts, filters and comparisons are generated from the supplied JSON dataset.

## 9. Future Improvements

The following are future possibilities, not implemented features:

- Live API integration for continuously updated jobs.
- Date-range and owner-based analytics.
- Job detail and activity views.
- Automated notifications for overdue or blocked work.
