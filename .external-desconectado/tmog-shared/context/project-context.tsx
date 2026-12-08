import { createContext, useContext, type ReactNode } from "react";

const ProjectContext = createContext<unknown>(undefined);

export function ProjectProvider({
  value,
  children,
}: {
  value: unknown;
  children: ReactNode;
}) {
  return (
    <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
  );
}

export function useProjectProps<T extends Record<string, unknown>>() {
  const props = useContext(ProjectContext);
  if (props === undefined) {
    throw new Error("useProjectProps must be used within ProjectProvider");
  }
  return { props: props as T };
}
