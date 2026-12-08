import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";

import type { ShellItem, ShellSubmenu } from "./shellNav";
import { SectionSubmenu } from "./SectionSubmenu";

const NARROW_QUERY = "(max-width: 767px)";
const EXIT_SECONDS = 0.25;
const COLLAPSED_WIDTH = 80;

type Entry = {
  id: string;
  submenu: ShellSubmenu;
  depth: number;
  order: number;
};

type SublayoutApi = {
  mount: (id: string, submenu: ShellSubmenu, depth: number) => void;
  unmount: (id: string) => void;
};

const SublayoutContext = createContext<SublayoutApi | null>(null);
const DepthContext = createContext(0);

function submenuSignature(submenu: ShellSubmenu) {
  return [
    submenu.titleKey,
    ...submenu.items.map(
      (item) =>
        `${item.key}|${item.label ?? ""}|${item.labelKey}|${item.to ?? ""}|${
          item.search
            ? Object.entries(item.search)
                .map(([key, value]) => `${key}=${value ?? ""}`)
                .join("&")
            : ""
        }|${item.disabled ? "1" : "0"}`,
    ),
  ].join("\n");
}

function useNarrowViewport() {
  const [narrow, setNarrow] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(NARROW_QUERY).matches
      : false,
  );

  useEffect(() => {
    const media = window.matchMedia(NARROW_QUERY);
    const onChange = () => setNarrow(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return narrow;
}

function SubmenuColumn({ submenu }: { submenu: ShellSubmenu }) {
  const narrow = useNarrowViewport();
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (narrow) setOpened(false);
  }, [narrow]);

  const expanded = !narrow || opened;

  return (
    <motion.div
      className="flex shrink-0 overflow-hidden"
      initial={false}
      animate={{
        opacity: 1,
        x: 0,
        width: expanded ? "auto" : COLLAPSED_WIDTH,
      }}
      exit={{ opacity: 0, x: -16, width: 0 }}
      transition={{ duration: EXIT_SECONDS, ease: "easeInOut" }}
    >
      <SectionSubmenu
        submenu={submenu}
        expanded={expanded}
        showToggle={narrow}
        onToggle={() => setOpened((value) => !value)}
      />
    </motion.div>
  );
}

export function SublayoutProvider({
  level0,
  children,
}: {
  level0: ShellSubmenu | null;
  children: ReactNode;
}) {
  const [nested, setNested] = useState<Entry[]>([]);
  const orderById = useRef(new Map<string, number>());
  const nextOrder = useRef(1);

  const mount = useCallback(
    (id: string, submenu: ShellSubmenu, depth: number) => {
      if (!orderById.current.has(id)) {
        orderById.current.set(id, nextOrder.current);
        nextOrder.current += 1;
      }
      const order = orderById.current.get(id) ?? 0;
      setNested((prev) => {
        const index = prev.findIndex((entry) => entry.id === id);
        if (index === -1) return [...prev, { id, submenu, depth, order }];
        const current = prev[index];
        if (
          current.depth === depth &&
          submenuSignature(current.submenu) === submenuSignature(submenu)
        ) {
          return prev;
        }
        const next = prev.slice();
        next[index] = { id, submenu, depth, order };
        return next;
      });
    },
    [],
  );

  const unmount = useCallback((id: string) => {
    setNested((prev) => prev.filter((entry) => entry.id !== id));
  }, []);

  const api = useMemo<SublayoutApi>(
    () => ({ mount, unmount }),
    [mount, unmount],
  );

  const menus: Entry[] = [
    ...(level0 ? [{ id: "level-0", submenu: level0, depth: 0, order: 0 }] : []),
    ...nested,
  ].sort((a, b) => a.depth - b.depth || a.order - b.order);

  return (
    <SublayoutContext.Provider value={api}>
      <DepthContext.Provider value={0}>
        <div
          data-testid="sublayout"
          className="flex min-h-0 min-w-0 flex-1 overflow-hidden"
        >
          <AnimatePresence initial={false}>
            {menus.map((entry) => (
              <SubmenuColumn key={entry.id} submenu={entry.submenu} />
            ))}
          </AnimatePresence>
          {children}
        </div>
      </DepthContext.Provider>
    </SublayoutContext.Provider>
  );
}

type SublayoutProps = {
  titleKey: string;
  items: ShellItem[];
  children?: ReactNode;
};

export function Sublayout({ titleKey, items, children }: SublayoutProps) {
  const id = useId();
  const api = useContext(SublayoutContext);
  const parentDepth = useContext(DepthContext);
  const depth = parentDepth + 1;
  const submenu = useMemo(() => ({ titleKey, items }), [titleKey, items]);

  useLayoutEffect(() => {
    if (!api) return;
    api.mount(id, submenu, depth);
    return () => api.unmount(id);
  }, [api, id, submenu, depth]);

  if (!api) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <SubmenuColumn submenu={submenu} />
        <div className="min-w-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    );
  }

  return (
    <DepthContext.Provider value={depth}>{children}</DepthContext.Provider>
  );
}
