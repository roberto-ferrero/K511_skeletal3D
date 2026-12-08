import { ReactNode } from 'react';
export type ManageableTableColumn<TRow> = {
    id: string;
    header: ReactNode;
    cell: (row: TRow) => ReactNode;
};
export type ManageableTableRowAction<TRow> = {
    id: string;
    icon: string;
    label: string;
    variant?: "default" | "danger";
    onClick: (row: TRow) => void;
};
export type ManageableTableLabels = {
    selectAllAriaLabel: string;
    dragHandleAriaLabel: string;
    deleteRowAriaLabel: string;
    deleteSelectionAriaLabel: string;
    selectionCount: (count: number) => string;
    confirmCancel: string;
    confirmDelete: string;
    emptyMessage?: string;
    actionsColumnHeader?: string;
};
export type ManageableTableAddPicker = {
    label: string;
    placeholder: string;
    loadOptions: (query: string) => Promise<{
        value: string;
        label: string;
        disabled?: boolean;
    }[]>;
    onPick: (value: string) => void;
    disabled?: boolean;
};
export type ManageableTableDeleteAction = {
    onDelete: (ids: string[]) => void;
    confirmDelete?: (count: number) => {
        title: string;
        message: string;
    } | null;
};
export type ManageableTableProps<TRow> = {
    rows: TRow[];
    getRowId: (row: TRow) => string;
    columns: ManageableTableColumn<TRow>[];
    labels: ManageableTableLabels;
    reorderable?: boolean;
    onReorder?: (rows: TRow[]) => void;
    selectedIds: Set<string>;
    onSelectedIdsChange: (ids: Set<string>) => void;
    rowActions?: ManageableTableRowAction<TRow>[];
    deleteAction?: ManageableTableDeleteAction;
    addPicker?: ManageableTableAddPicker;
    /** When false, bulk selection count and delete are omitted (e.g. custom footer). */
    showBulkSelectionBar?: boolean;
};
export declare function ManageableTable<TRow>({ rows, getRowId, columns, labels, reorderable, onReorder, selectedIds, onSelectedIdsChange, rowActions, deleteAction, addPicker, showBulkSelectionBar, }: ManageableTableProps<TRow>): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ManageableTable.d.ts.map