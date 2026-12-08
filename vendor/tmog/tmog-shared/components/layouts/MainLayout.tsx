import { memo, useState, useEffect, useMemo, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BaseLayout,
  BaseLayoutLeftBar,
  Navigation,
  NavLink,
} from "@tmog/react";
import { connect } from "@shared/stores/useSocketStore";

import { useNotificationsChannel } from "../../../features/notifications/hooks/useNotificationsChannel";
import { useInboxChannel } from "../../../features/chat/hooks/useInboxChannel";
import { HelpdeskPortal } from "../../../features/helpdesk/components/HelpdeskPortal";
import { installSessionDiagnostics } from "../../../features/helpdesk/diagnostics/sessionDiagnostics";
import { NotificationBell } from "../../../features/notifications/components/NotificationBell";
import { NotificationDrawer } from "../../../features/notifications/components/NotificationDrawer";
import { ImpersonationBanner } from "../ImpersonationBanner.container";
import { useShellActions } from "../../../features/home/shellActions";

import { SublayoutProvider } from "./Sublayout";
import { submenuFor } from "./shellNav";
import { AppRail } from "./AppRail";
import { AppTopBar } from "./AppTopBar";

type MainLayoutProps = {
  children: ReactNode;
  sidebar?: ReactNode;
  background?: ReactNode;
};

function MainLayoutImpl({ children, sidebar, background }: MainLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { onModule, busyKey } = useShellActions();
  const location = useLocation();
  const sectionSubmenu = useMemo(
    () => submenuFor(location.pathname),
    [location.pathname],
  );

  useNotificationsChannel();
  useInboxChannel();

  useEffect(() => {
    connect().catch(() => void 0);
    installSessionDiagnostics();
  }, []);

  return (
    <BaseLayout className="bg-background text-white">
      <BaseLayoutLeftBar>
        <AppRail onModule={onModule} busyKey={busyKey} />
      </BaseLayoutLeftBar>
      <div className="relative flex h-full w-full flex-col overflow-hidden">
        {background && (
          <div className="absolute inset-0 -z-10">{background}</div>
        )}
        <AppTopBar />
        <div className="absolute right-md top-md z-50 hidden">
          <NotificationBell onClick={() => setDrawerOpen(true)} />
        </div>
        <NotificationDrawer
          opened={drawerOpen}
          onClose={() => setDrawerOpen(false)}
        />
        <HelpdeskPortal />
        <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
          <SublayoutProvider level0={sectionSubmenu}>
            {sidebar && (
              <div className="w-80 shrink-0 overflow-y-auto">{sidebar}</div>
            )}
            <div className="min-w-0 flex-1 overflow-y-auto">
              <ImpersonationBanner />
              {children}
            </div>
          </SublayoutProvider>
        </div>
      </div>
    </BaseLayout>
  );
}

export const MainLayout = memo(MainLayoutImpl);

type SidebarLink = {
  text: string;
  path?: string;
  icon: string;
  disabled?: boolean;
  subItem?: boolean;
};

function LayoutSidebarImpl({
  title,
  links,
}: {
  title?: string;
  links: SidebarLink[];
}) {
  const location = useLocation();
  return (
    <Navigation title={title} align="start">
      {links.map((item) => {
        const active =
          item.path &&
          (location.pathname === item.path ||
            location.pathname.startsWith(`${item.path}/`));
        return (
          <li key={item.text} className="w-full">
            {item.disabled || !item.path ? (
              <NavLink
                icon={item.icon}
                displayType="inline"
                disabled={item.disabled}
                className="w-full"
              >
                {item.text}
              </NavLink>
            ) : (
              <NavLink
                as={Link}
                to={item.path}
                icon={item.icon}
                active={!!active}
                displayType="inline"
                className="w-full"
              >
                {item.text}
              </NavLink>
            )}
          </li>
        );
      })}
    </Navigation>
  );
}

export const LayoutSidebar = memo(LayoutSidebarImpl);

export default MainLayout;
