import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type DesignVariant = "border" | "filled" | "glow";

interface DesignVariantContextType {
  variant: DesignVariant;
  setVariant: (v: DesignVariant) => void;
  isDark: boolean;
  toggleDark: () => void;
}

const DesignVariantContext = createContext<DesignVariantContextType | null>(null);

export function DesignVariantProvider({ children }: { children: ReactNode }) {
  const [variant, setVariantState] = useState<DesignVariant>(() => {
    return (localStorage.getItem("adliq_variant") as DesignVariant) || "border";
  });

  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem("adliq_theme") === "dark";
  });

  useEffect(() => {
    localStorage.setItem("adliq_variant", variant);
  }, [variant]);

  useEffect(() => {
    localStorage.setItem("adliq_theme", isDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const setVariant = (v: DesignVariant) => setVariantState(v);
  const toggleDark = () => setIsDark((p) => !p);

  return (
    <DesignVariantContext.Provider value={{ variant, setVariant, isDark, toggleDark }}>
      {children}
    </DesignVariantContext.Provider>
  );
}

export function useDesignVariant() {
  const ctx = useContext(DesignVariantContext);
  if (!ctx) throw new Error("useDesignVariant must be used within DesignVariantProvider");
  return ctx;
}
