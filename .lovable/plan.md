# Add a Team section to the sidebar

## Goal

Move Team and Team Tasks into their own "Team" dropdown, and move Product Research into the Media Buying dropdown.

## Sidebar after the change

```text
Dashboard
Media Buying      Ads, Ads Auditor, Social Leads, Social Media, Ads Spy, CRO, AI Insights, Product Research
Client Management Clients, Marketing Planner, Proposals
Team              Team, Team Tasks
Outreach          LinkedIn, Progress Tracker, Job Search
Tasks
Orders
--- footer ---
Signal Rules
Settings
```

## How

- Update the `navGroups` list in `src/components/AppSidebar.tsx`:
  - Media Buying: append `/admin/product-research`.
  - Client Management: remove `/admin/team/members` and `/admin/team/tasks`.
  - Add a new group `Team` (Bengali: `টিম`, icon `Users`) containing `/admin/team/members` and `/admin/team/tasks`, placed after Client Management.
- No route, page, or database changes — only navigation placement. Auto-expand, icon-mode expand-on-click, active highlighting and Bengali labels keep working as they already do for every group.
- Update `src/components/AppSidebar.test.tsx` so the assertions match the new grouping (Product Research under Media Buying, Team/Team Tasks under the new Team branch), and run the navigation tests.
- Refresh the navigation memory entry so the recorded structure matches.
