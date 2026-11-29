# Architecture rules
- Group sidebar navigation with controlled Collapsible branches and route-based auto-expansion; selecting a group in icon mode expands the sidebar so its links remain reachable.
- Apply pinned-client visibility in the Clients page, not the shared clients hook, so Tasks and other client consumers retain their existing records.
- Keep the Active Clients list outside optional dashboard widgets and reuse ClientFormSheet for editing, so the primary client actions stay accessible regardless of saved widget preferences.
- Compose Today and personal views inside the existing Tasks page using shared task-detail controls; use dated time_entries for monthly client hours, so historical time is not inferred from task totals.
- Use the shared task date utilities for recurrence and date grouping, so local-day boundaries and month-end repeats stay consistent.
- Provision team logins through authenticated server-side flows and keep team accounts out of broad workspace RLS; their data access must be explicitly scoped to assigned ad accounts.
- Keep Profit & Loss on the existing Orders route, and let Edge Functions alone encrypt/decrypt courier credentials and call courier APIs so browser code never handles secrets.