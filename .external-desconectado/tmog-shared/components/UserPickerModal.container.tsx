import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, Checkbox, Input, Modal, Text, Avatar } from "@tmog/react";

export type UserPickerItem = {
  id: string;
  label: string;
  src?: string | null;
  caption?: string;
};

export type UserPickerModalProps = {
  opened: boolean;
  title: string;
  description?: string;
  header?: ReactNode;
  searchPlaceholder: string;
  saveLabel: string;
  emptyLabel: string;
  users: UserPickerItem[];
  selectedIds: string[];
  loading?: boolean;
  saving?: boolean;
  onClose: () => void;
  onSave: (selectedIds: string[]) => void | Promise<void>;
};

export function UserPickerModal({
  opened,
  title,
  description,
  header,
  searchPlaceholder,
  saveLabel,
  emptyLabel,
  users,
  selectedIds,
  loading,
  saving,
  onClose,
  onSave,
}: UserPickerModalProps) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const selectedKey = selectedIds.join("\0");

  useEffect(() => {
    if (!opened) return;
    setSearch("");
    setSelected(new Set(selectedIds));
  }, [opened, selectedKey, selectedIds]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (user) =>
        user.label.toLowerCase().includes(term) ||
        user.caption?.toLowerCase().includes(term),
    );
  }, [users, search]);

  const toggle = (userId: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      variant="primary"
      size="sm"
      centered
      transitionProps={{ duration: 0 }}
      actions={
        <Button
          fullWidth
          className="flex-1"
          loading={saving}
          onClick={() => void onSave([...selected])}
        >
          {saveLabel}
        </Button>
      }
    >
      {description ? (
        <Text size="sm" className="mb-3 text-foreground/50">
          {description}
        </Text>
      ) : null}
      {header ? <div className="mb-3">{header}</div> : null}
      <Input
        icon="search"
        placeholder={searchPlaceholder}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
      />
      <div className="mt-3 flex max-h-64 flex-col gap-0.5 overflow-y-auto">
        {loading ? null : visible.length === 0 ? (
          <Text size="sm" className="py-6 text-center text-foreground/50">
            {emptyLabel}
          </Text>
        ) : (
          visible.map((user) => (
            <div
              key={user.id}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-white/5"
              onClick={() => toggle(user.id)}
            >
              <Checkbox
                aria-label={user.label}
                checked={selected.has(user.id)}
                onClick={(event) => event.stopPropagation()}
                onChange={() => toggle(user.id)}
              />
              <Avatar name={user.label} src={user.src} size="md" alt="" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-foreground">
                  {user.label}
                </span>
                {user.caption ? (
                  <span className="block text-xs text-foreground/50">
                    {user.caption}
                  </span>
                ) : null}
              </span>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}
