import { createContext, useContext } from "react";
import {
  Tabs as MantineTabs,
  type TabsProps as MantineTabsProps,
  type TabsListProps as MantineTabsListProps,
  type TabsTabProps as MantineTabsTabProps,
  type TabsPanelProps as MantineTabsPanelProps,
} from "@mantine/core";
import { Icon } from "@tmog/icons";
import corners from "../../../styles/corners.module.css";
import styles from "./Tabs.module.css";

export type TabsVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";

export type TabsTabType = "default" | "corners";

export type TabsProps = Omit<MantineTabsProps, "variant" | "color"> & {
  variant?: TabsVariant;
  fill?: boolean;
};
export type TabsListProps = MantineTabsListProps;
export type TabsTabProps = MantineTabsTabProps & {
  icon?: string;
  centered?: boolean;
  tabType?: TabsTabType;
};
export type TabsPanelProps = MantineTabsPanelProps;

const TabsContext = createContext<{ variant: TabsVariant; fill: boolean }>({
  variant: "primary",
  fill: false,
});

const TabsStyles = {
  tab: "font-sans font-semibold text-2xs uppercase tracking-ultra leading-xl pt-sm px-md pb-[calc(var(--spacing-sm)-2px)] bg-transparent cursor-pointer border-0 border-b-2 border-transparent outline-none",
  tabUnderline: "data-[active]:border-b-2",
  list: "border-b flex",
  panel: "pt-md overflow-visible",
  fill: "flex-1 min-h-0 min-w-0 flex flex-col",
  fillPanel: "flex-1 min-h-0 overflow-auto",
  colors: {
    default: {
      tab: "text-input-fg/40 hover:text-input-fg/70 data-[active]:text-input-fg data-[active]:border-input-fg",
      list: "border-input-fg/15",
    },
    primary: {
      tab: "text-primary/40 hover:text-primary/70 data-[active]:text-primary data-[active]:border-primary",
      list: "border-primary/15",
    },
    secondary: {
      tab: "text-secondary/40 hover:text-secondary/70 data-[active]:text-secondary data-[active]:border-secondary",
      list: "border-secondary/15",
    },
    danger: {
      tab: "text-danger/40 hover:text-danger/70 data-[active]:text-danger data-[active]:border-danger",
      list: "border-danger/15",
    },
    positive: {
      tab: "text-positive/40 hover:text-positive/70 data-[active]:text-positive data-[active]:border-positive",
      list: "border-positive/15",
    },
    accent: {
      tab: "text-accent/40 hover:text-accent/70 data-[active]:text-accent data-[active]:border-accent",
      list: "border-accent/15",
    },
    third: {
      tab: "text-third/40 hover:text-third/70 data-[active]:text-third data-[active]:border-third",
      list: "border-third/15",
    },
  },
};

export function Tabs({
  variant = "primary",
  fill = false,
  className,
  children,
  ...props
}: TabsProps) {
  return (
    <TabsContext.Provider value={{ variant, fill }}>
      <MantineTabs
        variant="unstyled"
        className={["w-full", fill && TabsStyles.fill, className]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {children}
      </MantineTabs>
    </TabsContext.Provider>
  );
}

export function TabsList({ children, ...props }: TabsListProps) {
  const { variant } = useContext(TabsContext);
  return (
    <MantineTabs.List
      className={`${TabsStyles.list} ${TabsStyles.colors[variant].list}`}
      {...props}
    >
      {children}
    </MantineTabs.List>
  );
}

export function TabsTab({
  icon,
  centered,
  tabType = "default",
  children,
  className,
  ...props
}: TabsTabProps) {
  const { variant } = useContext(TabsContext);
  const isCorners = tabType === "corners";
  const tabClass = [
    !isCorners && styles.tab,
    !isCorners && variant,
    TabsStyles.tab,
    !isCorners && TabsStyles.tabUnderline,
    TabsStyles.colors[variant].tab,
    isCorners && corners.cornerContainer,
    isCorners && "group",
    isCorners && variant,
    centered && "!justify-center",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <MantineTabs.Tab className={tabClass} {...props}>
      {isCorners && (
        <>
          <span
            className={`${corners.corner} ${corners.topLeft} !w-[5px] !h-[5px] opacity-0 transition-opacity group-hover:opacity-100 group-data-[active]:opacity-100`}
            aria-hidden
          />
          <span
            className={`${corners.corner} ${corners.topRight} !w-[5px] !h-[5px] opacity-0 transition-opacity group-hover:opacity-100 group-data-[active]:opacity-100`}
            aria-hidden
          />
          <span
            className={`${corners.corner} ${corners.bottomLeft} !w-[5px] !h-[5px] opacity-0 transition-opacity group-hover:opacity-100 group-data-[active]:opacity-100`}
            aria-hidden
          />
          <span
            className={`${corners.corner} ${corners.bottomRight} !w-[5px] !h-[5px] opacity-0 transition-opacity group-hover:opacity-100 group-data-[active]:opacity-100`}
            aria-hidden
          />
        </>
      )}
      <span
        className={`flex items-center gap-xs${centered ? " justify-center" : ""}`}
      >
        {icon && <Icon name={icon} className="w-5 h-5" />}
        {children}
      </span>
    </MantineTabs.Tab>
  );
}

export function TabsPanel({ className, ...props }: TabsPanelProps) {
  const { fill } = useContext(TabsContext);
  const panelClass = `${TabsStyles.panel}${fill ? ` ${TabsStyles.fillPanel}` : ""}${className ? ` ${className}` : ""}`;
  return <MantineTabs.Panel className={panelClass} {...props} />;
}
