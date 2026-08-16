import { createContext, useContext } from "react";

interface ReadOnlyValue {
  /** true when the current viewer may only look, not act */
  readOnly: boolean;
  /** hides connection/settings surfaces that only the agency should see */
  clientPortal: boolean;
}

const ReadOnlyContext = createContext<ReadOnlyValue>({ readOnly: false, clientPortal: false });

export function ReadOnlyProvider({
  readOnly,
  clientPortal = false,
  children,
}: {
  readOnly: boolean;
  clientPortal?: boolean;
  children: React.ReactNode;
}) {
  return <ReadOnlyContext.Provider value={{ readOnly, clientPortal }}>{children}</ReadOnlyContext.Provider>;
}

export function useReadOnly() {
  return useContext(ReadOnlyContext);
}
