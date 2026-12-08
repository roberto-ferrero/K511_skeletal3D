import { createContext, useContext } from "react";

const WikiDriveNavigationContext = createContext(false);

export function WikiDriveNavigationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WikiDriveNavigationContext.Provider value={true}>
      {children}
    </WikiDriveNavigationContext.Provider>
  );
}

export function useWikiDriveNavigation(): boolean {
  return useContext(WikiDriveNavigationContext);
}
