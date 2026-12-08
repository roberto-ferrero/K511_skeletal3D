import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  type DraggableAttributes,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { SyntheticListenerMap } from "@dnd-kit/core/dist/hooks/utilities";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Icon } from "@tmog/icons";
import { ActionIcon } from "../../ActionIcon/v1";
import { Checkbox } from "../../Checkbox/v1";
import { Group } from "../../Group/v1";
import { Modal } from "../../Modal/v1";
import { Select } from "../../Select/v1";
import {
  Table,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
} from "../../Table/v1";
import { Button } from "../../Button/v1";
import { Text } from "../../Text/v1";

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
  loadOptions: (
    query: string,
  ) => Promise<{ value: string; label: string; disabled?: boolean }[]>;
  onPick: (value: string) => void;
  disabled?: boolean;
};

export type ManageableTableDeleteAction = {
  onDelete: (ids: string[]) => void;
  confirmDelete?: (count: number) => { title: string; message: string } | null;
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

type SortableRowProps<TRow> = {
  row: TRow;
  rowId: string;
  reorderable: boolean;
  dragHandleAriaLabel: string;
  selected: boolean;
  onToggleSelect: (rowId: string, additive: boolean) => void;
  columns: ManageableTableColumn<TRow>[];
  rowActions?: ManageableTableRowAction<TRow>[];
  deleteRowAriaLabel: string;
  onDeleteRow?: (rowId: string) => void;
};

function TableRowBody<TRow>({
  row,
  rowId,
  reorderable,
  dragHandleAriaLabel,
  selected,
  onToggleSelect,
  columns,
  rowActions,
  deleteRowAriaLabel,
  onDeleteRow,
  setNodeRef,
  style,
  isDragging,
  dragProps,
}: SortableRowProps<TRow> & {
  setNodeRef?: (node: HTMLElement | null) => void;
  style?: React.CSSProperties;
  isDragging?: boolean;
  dragProps?: {
    attributes: DraggableAttributes;
    listeners: SyntheticListenerMap | undefined;
  };
}) {
  return (
    <TableTr
      ref={setNodeRef}
      selected={selected}
      style={style}
      className={isDragging ? "opacity-50" : undefined}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey) {
          event.preventDefault();
          onToggleSelect(rowId, true);
        }
      }}
    >
      {reorderable ? (
        <TableTd className="w-8">
          <button
            type="button"
            className="cursor-grab touch-none text-foreground/50 hover:text-foreground active:cursor-grabbing"
            aria-label={dragHandleAriaLabel}
            {...(dragProps?.attributes ?? {})}
            {...(dragProps?.listeners ?? {})}
          >
            <Icon name="grip-vertical" className="h-4 w-4" />
          </button>
        </TableTd>
      ) : null}
      <TableTd className="w-10">
        <Checkbox
          checked={selected}
          onChange={() => onToggleSelect(rowId, true)}
          onClick={(event) => event.stopPropagation()}
          aria-label={rowId}
        />
      </TableTd>
      {columns.map((col) => (
        <TableTd key={col.id}>{col.cell(row)}</TableTd>
      ))}
      <TableTd className="w-0 whitespace-nowrap">
        <Group gap="xs" justify="end">
          {rowActions?.map((action) => (
            <ActionIcon
              key={action.id}
              icon={action.icon}
              variant={action.variant === "danger" ? "danger" : "primary"}
              buttonType="button"
              size="sm"
              aria-label={action.label}
              onClick={(event) => {
                event.stopPropagation();
                action.onClick(row);
              }}
            />
          ))}
          {onDeleteRow ? (
            <ActionIcon
              icon="trash-2"
              variant="danger"
              buttonType="button"
              size="sm"
              aria-label={deleteRowAriaLabel}
              onClick={(event) => {
                event.stopPropagation();
                onDeleteRow(rowId);
              }}
            />
          ) : null}
        </Group>
      </TableTd>
    </TableTr>
  );
}

function SortableTableRow<TRow>({
  row,
  rowId,
  reorderable,
  dragHandleAriaLabel,
  selected,
  onToggleSelect,
  columns,
  rowActions,
  deleteRowAriaLabel,
  onDeleteRow,
}: SortableRowProps<TRow>) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: rowId,
    disabled: !reorderable,
    animateLayoutChanges: () => false,
  });

  return (
    <TableRowBody
      row={row}
      rowId={rowId}
      reorderable={reorderable}
      dragHandleAriaLabel={dragHandleAriaLabel}
      selected={selected}
      onToggleSelect={onToggleSelect}
      columns={columns}
      rowActions={rowActions}
      deleteRowAriaLabel={deleteRowAriaLabel}
      onDeleteRow={onDeleteRow}
      setNodeRef={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: isDragging ? transition : undefined,
      }}
      isDragging={isDragging}
      dragProps={{ attributes, listeners }}
    />
  );
}

function StaticTableRow<TRow>(props: SortableRowProps<TRow>) {
  return <TableRowBody {...props} reorderable={false} />;
}

export function ManageableTable<TRow>({
  rows,
  getRowId,
  columns,
  labels,
  reorderable = false,
  onReorder,
  selectedIds,
  onSelectedIdsChange,
  rowActions,
  deleteAction,
  addPicker,
  showBulkSelectionBar = true,
}: ManageableTableProps<TRow>) {
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerOptions, setPickerOptions] = useState<
    { value: string; label: string; disabled?: boolean }[]
  >([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    ids: string[];
    title: string;
    message: string;
  } | null>(null);

  const [orderedRows, setOrderedRows] = useState(rows);
  const pendingOrderKeyRef = useRef<string | null>(null);

  const rowsOrderKey = useMemo(
    () => rows.map(getRowId).join("\0"),
    [rows, getRowId],
  );

  useEffect(() => {
    if (pendingOrderKeyRef.current != null) {
      if (rowsOrderKey === pendingOrderKeyRef.current) {
        pendingOrderKeyRef.current = null;
      }
      return;
    }
    setOrderedRows(rows);
  }, [rows, rowsOrderKey]);

  const displayRows = reorderable ? orderedRows : rows;
  const rowIds = useMemo(
    () => displayRows.map(getRowId),
    [displayRows, getRowId],
  );
  const allSelected =
    rowIds.length > 0 && rowIds.every((id) => selectedIds.has(id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    if (!addPicker) return;
    let cancelled = false;
    setPickerLoading(true);
    void addPicker.loadOptions(pickerSearch).then((options) => {
      if (!cancelled) {
        setPickerOptions(options);
        setPickerLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [addPicker, pickerSearch]);

  const toggleSelect = useCallback(
    (rowId: string, additive: boolean) => {
      const next = new Set(selectedIds);
      if (additive) {
        if (next.has(rowId)) next.delete(rowId);
        else next.add(rowId);
      } else {
        if (next.has(rowId) && next.size === 1) next.delete(rowId);
        else {
          next.clear();
          next.add(rowId);
        }
      }
      onSelectedIdsChange(next);
    },
    [onSelectedIdsChange, selectedIds],
  );

  const toggleSelectAll = () => {
    if (allSelected) onSelectedIdsChange(new Set());
    else onSelectedIdsChange(new Set(rowIds));
  };

  const requestDelete = (ids: string[]) => {
    if (!deleteAction || ids.length === 0) return;
    const copy = deleteAction.confirmDelete?.(ids.length) ?? null;
    if (copy) {
      setConfirmDelete({ ids, title: copy.title, message: copy.message });
    } else {
      deleteAction.onDelete(ids);
      onSelectedIdsChange(new Set());
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !onReorder) return;
    const oldIndex = rowIds.indexOf(String(active.id));
    const newIndex = rowIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const next = arrayMove(orderedRows, oldIndex, newIndex);
    pendingOrderKeyRef.current = next.map(getRowId).join("\0");
    flushSync(() => {
      setOrderedRows(next);
    });
    onReorder(next);
  };

  const selectionCount = selectedIds.size;

  const bulkSelectionBar =
    showBulkSelectionBar && selectionCount > 0 && deleteAction ? (
      <Group gap="sm" justify="between">
        <Text size="sm">{labels.selectionCount(selectionCount)}</Text>
        <ActionIcon
          icon="trash-2"
          variant="danger"
          buttonType="button"
          size="sm"
          aria-label={labels.deleteSelectionAriaLabel}
          onClick={() => requestDelete([...selectedIds])}
        />
      </Group>
    ) : null;

  return (
    <div className="flex flex-col gap-sm">
      {addPicker ? (
        <Select
          label={addPicker.label}
          placeholder={addPicker.placeholder}
          searchable
          clearable
          disabled={addPicker.disabled}
          data={pickerOptions}
          searchValue={pickerSearch}
          onSearchChange={setPickerSearch}
          nothingFoundMessage={pickerLoading ? "…" : undefined}
          value={null}
          onChange={(value) => {
            if (!value) return;
            addPicker.onPick(value);
            setPickerSearch("");
          }}
        />
      ) : null}

      {displayRows.length === 0 ? (
        labels.emptyMessage ? (
          <Text size="sm" className="text-foreground/50">
            {labels.emptyMessage}
          </Text>
        ) : null
      ) : (
        (() => {
          const bodyRows = displayRows.map((row) => {
            const rowId = getRowId(row);
            const common = {
              row,
              rowId,
              dragHandleAriaLabel: labels.dragHandleAriaLabel,
              selected: selectedIds.has(rowId),
              onToggleSelect: toggleSelect,
              columns,
              rowActions,
              deleteRowAriaLabel: labels.deleteRowAriaLabel,
              onDeleteRow: deleteAction
                ? (id: string) => requestDelete([id])
                : undefined,
            };
            return reorderable ? (
              <SortableTableRow key={rowId} {...common} reorderable />
            ) : (
              <StaticTableRow key={rowId} {...common} reorderable={false} />
            );
          });

          const table = (
            <Table>
              <TableThead>
                <TableTr>
                  {reorderable ? <TableTh className="w-8" /> : null}
                  <TableTh className="w-10">
                    <Checkbox
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label={labels.selectAllAriaLabel}
                    />
                  </TableTh>
                  {columns.map((col) => (
                    <TableTh key={col.id}>{col.header}</TableTh>
                  ))}
                  <TableTh className="min-w-[5.5rem] text-end">
                    {labels.actionsColumnHeader ?? ""}
                  </TableTh>
                </TableTr>
              </TableThead>
              <TableTbody>
                {reorderable ? (
                  <SortableContext
                    items={rowIds}
                    strategy={verticalListSortingStrategy}
                  >
                    {bodyRows}
                  </SortableContext>
                ) : (
                  bodyRows
                )}
              </TableTbody>
            </Table>
          );

          const scrollable = (
            <div className="w-full overflow-x-auto">{table}</div>
          );

          return reorderable ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
              autoScroll={false}
              dropAnimation={null}
            >
              {scrollable}
            </DndContext>
          ) : (
            scrollable
          );
        })()
      )}

      {bulkSelectionBar}

      <Modal
        opened={confirmDelete != null}
        onClose={() => setConfirmDelete(null)}
        title={confirmDelete?.title ?? ""}
        variant="danger"
        icon="trash-2"
        actions={
          confirmDelete ? (
            <Group gap="sm" justify="end">
              <Button variant="default" onClick={() => setConfirmDelete(null)}>
                {labels.confirmCancel}
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteAction?.onDelete(confirmDelete.ids);
                  onSelectedIdsChange(new Set());
                  setConfirmDelete(null);
                }}
              >
                {labels.confirmDelete}
              </Button>
            </Group>
          ) : null
        }
      >
        {confirmDelete?.message}
      </Modal>
    </div>
  );
}
