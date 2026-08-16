import { Sidebar, Topbar } from '../../shared';
import clsx from 'clsx';
import {
  FiBell,
  FiCpu,
  FiHome,
  FiMenu,
  FiMonitor,
  FiSearch,
  FiSettings,
  FiUser,
} from 'react-icons/fi';
import { useState, useMemo } from 'react';
import { IoMdClose } from 'react-icons/io';

import type { ReactNode } from 'react';
import type { NavItem } from '../../shared/ui/Sidebar';
import type { TopbarAction } from '../../shared/ui/Topbar';
import { useLocation } from 'react-router-dom';
import useMobileOrTab from '../../hooks/useMobile';

const topbarActions: TopbarAction[] = [
  {
    label: '',
    icon: FiSearch,
    onClick: () => undefined,
  },
  {
    label: '',
    icon: FiBell,
    onClick: () => undefined,
    isDropdown: true,
    children: [
      {
        label: 'No Notification',
        onClick: () => undefined,
      },
    ],

    badge: {
      count: 0,
      color: 'red',
      variant: 'solid',
    },
  },
];

const DashboardLayout = ({ children }: { children: ReactNode }) => {
  const { isMobile, isTablet } = useMobileOrTab({
    from: 'md',
    move: 'down',
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { pathname } = useLocation();

  const navItems: NavItem[] = useMemo(
    () => [
      {
        label: 'Dashboard',
        icon: FiHome,
        href: '/dashboard',
        active: pathname === '/dashboard',
        onClick: () =>
          isMobile || isTablet ? setSidebarOpen(false) : undefined,
      },
      {
        label: 'Studio',
        icon: FiCpu,
        href: '/dashboard/studio',
        active: pathname.startsWith('/dashboard/studio'),
        onClick: () =>
          isMobile || isTablet ? setSidebarOpen(false) : undefined,
      },
      {
        label: 'Remote Control',
        icon: FiMonitor,
        href: '/dashboard/remote-control',
        active: pathname.startsWith('/dashboard/remote-control'),
        onClick: () =>
          isMobile || isTablet ? setSidebarOpen(false) : undefined,
      },
      {
        label: 'Profile',
        icon: FiUser,
        href: '/dashboard/profile',
        active: pathname === '/dashboard/profile',
        onClick: () =>
          isMobile || isTablet ? setSidebarOpen(false) : undefined,
      },
      {
        label: 'Settings',
        icon: FiSettings,
        href: '/dashboard/settings',
        active: pathname === '/dashboard/settings',
        onClick: () =>
          isMobile || isTablet ? setSidebarOpen(false) : undefined,
      },
    ],
    [pathname, isMobile, isTablet],
  );

  const activeNavItem = navItems.find((item) => item.active);

  // useEffect(() => {
  //   if (!isMobile && !isTablet) {
  //     setSidebarOpen(!pathname.startsWith(navItems[1].href!));
  //   }
  // }, [pathname, isMobile, isTablet, navItems]);

  return (
    <div
      className={clsx(
        'h-screen bg-bg text-text',
        isMobile || isTablet
          ? 'flex flex-col'
          : sidebarOpen
            ? 'grid grid-cols-[250px_1fr]'
            : 'grid grid-cols-1',
      )}>
      {/* Sidebar for desktop/tablet, Drawer for mobile */}
      {isMobile || isTablet ? (
        <>
          <Topbar
            leftContent={
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="cursor-pointer p-2 hover:bg-surface rounded-lg transition-colors">
                  <FiMenu className="w-5 h-5" />
                </button>
                <h1 className="text-xl font-semibold">
                  {activeNavItem?.label || 'Dashboard'}
                </h1>
              </div>
            }
            actions={topbarActions}
            actionclassname="cursor-pointer"
            className="px-5"
            height="56px"
          />
          {/* Sidebar as overlay drawer */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-30 w-full bg-black/40"
              onClick={() => setSidebarOpen(false)}>
              <div
                className="absolute left-0 top-0 h-full w-72 bg-bg shadow-xl border-r border-border"
                onClick={(e) => e.stopPropagation()}>
                <Sidebar
                  open={sidebarOpen}
                  logo={
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-violet-600 to-blue-500 flex items-center justify-center">
                        <span className="text-white text-xs font-black">W</span>
                      </div>
                      <span className="font-bold text-text">Workflow Studio</span>
                    </div>
                  }
                  navItems={navItems}
                  navclassname="mt-3"
                  width="full"
                  logoclassname="border-b border-border pb-3"
                  className={clsx('border-none shadow-none')}
                />
                {/* close button */}
                <button
                  className="absolute top-4 right-4 text-text-muted hover:text-text"
                  onClick={() => setSidebarOpen(false)}>
                  <IoMdClose className="w-5 h-5 cursor-pointer" />
                </button>
              </div>
            </div>
          )}
          <main className="flex-1 overflow-y-auto">{children}</main>
        </>
      ) : (
        <>
          <Sidebar
            open={sidebarOpen}
            logo={
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-violet-600 to-blue-500 flex items-center justify-center shrink-0">
                  <span className="text-white text-xs font-black">W</span>
                </div>
                <span className="font-bold text-text truncate">Workflow Studio</span>
              </div>
            }
            navItems={navItems}
            navclassname="mt-3"
            width="full"
            logoclassname="border-b border-border pb-3"
            className={clsx('border-r z-10 border-border shadow-none')}
          />

          <main className="flex flex-col min-w-full overflow-hidden">
            <Topbar
              leftContent={
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="cursor-pointer p-2 hover:bg-surface rounded-lg transition-colors">
                    <FiMenu className="w-5 h-5" />
                  </button>
                  <h1 className="text-xl font-semibold">
                    {activeNavItem?.label || 'Dashboard'}
                  </h1>
                </div>
              }
              actions={topbarActions}
              actionclassname="cursor-pointer"
              className="px-5"
              height="56px"
            />
            <div className="flex-1 overflow-y-auto">{children}</div>
          </main>
        </>
      )}
    </div>
  );
};

export default DashboardLayout;
