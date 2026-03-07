import { Sidebar, Topbar } from '../../shared';
import clsx from 'clsx';
import {
  FiBell,
  FiCpu,
  FiHome,
  FiMenu,
  FiSearch,
  FiSettings,
  FiUser,
} from 'react-icons/fi';
import { useEffect, useState, useMemo } from 'react';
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
    onClick: () => console.log('Search clicked'),
  },
  {
    label: '',
    icon: FiBell,
    onClick: () => console.log('Notifications clicked'),
    isDropdown: true,
    children: [
      {
        label: 'New Notification',
        onClick: () => console.log('New Notification clicked'),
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
    [pathname, isMobile, isTablet]
  );

  const activeNavItem = navItems.find((item) => item.active);

  useEffect(() => {
    if (!isMobile && !isTablet) {
      setSidebarOpen(!pathname.startsWith(navItems[1].href!));
    }
  }, [pathname, isMobile, isTablet, navItems]);

  return (
    <div
      className={clsx(
        'h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100',
        isMobile || isTablet
          ? 'flex flex-col'
          : sidebarOpen
          ? 'grid grid-cols-[250px_1fr]'
          : 'grid grid-cols-1'
      )}>
      {/* Sidebar for desktop/tablet, Drawer for mobile */}
      {isMobile || isTablet ? (
        <>
          <Topbar
            leftContent={
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="cursor-pointer p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg">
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
              className="fixed inset-0 z-30 w-full bg-black bg-opacity-40"
              onClick={() => setSidebarOpen(false)}>
              <div
                className="absolute left-0 top-0 h-full w-full bg-white dark:bg-neutral-900 shadow-lg"
                onClick={(e) => e.stopPropagation()}>
                <Sidebar
                  open={sidebarOpen}
                  logo={
                    <div className="flex items-center justify-between w-full">
                      <h1 className="text-xl font-bold">Workflow Studio</h1>
                    </div>
                  }
                  navItems={navItems}
                  navclassname="mt-3"
                  width="full"
                  logoclassname="text-center"
                  className={clsx(
                    'border-r z-10 border-neutral-200 shadow-none'
                  )}
                />
                {/* close button */}
                <button
                  className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
                  onClick={() => setSidebarOpen(false)}>
                  <IoMdClose className="w-5 h-5 cursor-pointer hover:bg-surface" />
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
              <div className="flex items-center justify-between w-full">
                <h1 className="text-xl font-bold">Workflow Studio</h1>
              </div>
            }
            navItems={navItems}
            navclassname="mt-3"
            width="full"
            logoclassname="text-center"
            className={clsx('border-r z-10 border-neutral-200 shadow-none')}
          />

          <main className="flex flex-col min-w-full overflow-hidden">
            <Topbar
              leftContent={
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="lg:hidden cursor-pointer p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg">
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
