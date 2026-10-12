# Architecture rules
- Group sidebar navigation with controlled Collapsible branches and route-based auto-expansion; selecting a group in icon mode expands the sidebar so its links remain reachable.
- Apply pinned-client visibility in the Clients page, not the shared clients hook, so Tasks and other client consumers retain their existing records.
- Keep the Active Clients list outside optional dashboard widgets and reuse ClientFormSheet for editing, so the primary client actions stay accessible regardless of saved widget preferences.