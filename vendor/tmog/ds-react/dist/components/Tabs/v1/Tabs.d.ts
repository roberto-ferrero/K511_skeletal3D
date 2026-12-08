import { TabsProps as MantineTabsProps, TabsListProps as MantineTabsListProps, TabsTabProps as MantineTabsTabProps, TabsPanelProps as MantineTabsPanelProps } from '@mantine/core';
export type TabsVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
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
export declare function Tabs({ variant, fill, className, children, ...props }: TabsProps): import("react/jsx-runtime").JSX.Element;
export declare function TabsList({ children, ...props }: TabsListProps): import("react/jsx-runtime").JSX.Element;
export declare function TabsTab({ icon, centered, tabType, children, className, ...props }: TabsTabProps): import("react/jsx-runtime").JSX.Element;
export declare function TabsPanel({ className, ...props }: TabsPanelProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Tabs.d.ts.map