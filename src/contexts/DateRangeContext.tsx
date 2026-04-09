import { createContext, useContext, useState, ReactNode } from "react";
import { subDays, startOfDay, endOfDay } from "date-fns";

interface DateRangeContextType {
  from: Date;
  to: Date;
  setRange: (from: Date, to: Date) => void;
}

const DateRangeContext = createContext<DateRangeContextType | undefined>(undefined);

export function DateRangeProvider({ children }: { children: ReactNode }) {
  const [from, setFrom] = useState(() => startOfDay(subDays(new Date(), 6)));
  const [to, setTo] = useState(() => endOfDay(new Date()));

  const setRange = (f: Date, t: Date) => {
    setFrom(startOfDay(f));
    setTo(endOfDay(t));
  };

  return (
    <DateRangeContext.Provider value={{ from, to, setRange }}>
      {children}
    </DateRangeContext.Provider>
  );
}

export function useDateRange() {
  const ctx = useContext(DateRangeContext);
  if (!ctx) throw new Error("useDateRange must be used within DateRangeProvider");
  return ctx;
}
