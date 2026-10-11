# Architecture rules
- Apply pinned-client visibility in the Clients page, not the shared clients hook, so Tasks and other client consumers retain their existing records.
- Keep the Active Clients list outside optional dashboard widgets and reuse ClientFormSheet for editing, so the primary client actions stay accessible regardless of saved widget preferences.