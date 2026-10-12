import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";

afterEach(() => { cleanup(); localStorage.clear(); });

function mount(path = "/admin", open = true) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider><SidebarProvider defaultOpen={open}><AppSidebar /></SidebarProvider></LanguageProvider>
    </MemoryRouter>,
  );
}

describe("sidebar navigation groups", () => {
  it("keeps remaining links and toggles Media Buying links", () => {
    mount();
    for (const path of ["/admin", "/admin/tasks", "/admin/orders", "/admin/settings", "/admin/settings/signal-rules"]) {
      expect(document.querySelector(`a[href="${path}"]`)).toBeInTheDocument();
    }
    const group = screen.getByRole("button", { name: "Media Buying" });
    fireEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "true");
    for (const path of ["ads", "auditor", "social-leads", "social-media", "competitor-spy", "cro", "insights", "product-research"]) {
      expect(document.querySelector(`a[href="/admin/${path}"]`)).toBeInTheDocument();
    }
    fireEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Ads Auditor" })).not.toBeInTheDocument();
  });

  it("opens the active client branch and preserves the active link", () => {
    mount("/admin/clients/example");
    expect(screen.getByRole("button", { name: "Client Management" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Clients" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Team" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: "Marketing Planner" })).toBeInTheDocument();
  });

  it("opens the active Team branch", () => {
    mount("/admin/team/tasks");
    expect(screen.getByRole("button", { name: "Team" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Team Tasks" })).toHaveAttribute("href", "/admin/team/tasks");
    expect(screen.getByRole("link", { name: "Team" })).toHaveAttribute("href", "/admin/team/members");
  });

  it("expands a collapsed sidebar when selecting Outreach", () => {
    mount("/admin", false);
    fireEvent.click(screen.getByRole("button", { name: "Outreach" }));
    expect(screen.getByRole("button", { name: "Outreach" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "LinkedIn" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Progress Tracker" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Job Search" })).toBeInTheDocument();
  });

  it("translates the group headings in Bengali", () => {
    localStorage.setItem("adliq_lang", "bn");
    mount();
    expect(screen.getByRole("button", { name: "মিডিয়া বায়িং" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ক্লায়েন্ট ম্যানেজমেন্ট" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "আউটরিচ" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "টিম" })).toBeInTheDocument();
  });
});