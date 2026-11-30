import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { TbChevronRight, TbLogout, TbMenu2, TbX } from 'react-icons/tb';
import { NAV_GROUPS, findPageGroup, findPageTitle } from '@/app/navigation';
import GlobalSearch from '@/app/components/GlobalSearch';
import NotificationsMenu from '@/app/components/NotificationsMenu';
import { useCurrentUser } from '@/features/auth/hooks';
import { logoutRequest } from '@/features/auth/api';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useConfiguration } from '@/features/configuracion/hooks';
import GeneralMessageBanner from '@/shared/components/GeneralMessageBanner';
import { APP_NAME, APP_VERSION } from '@/shared/lib/constants';
import { getInitials } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';

function SidebarContent({ displayName, email, initials, onLogout, onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] shrink-0 items-center gap-3 border-b border-line/60 px-4">
        <img
          src="/pm.png"
          alt={APP_NAME}
          className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/10"
        />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-white">{APP_NAME}</p>
          <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-ink-faint">
            Encargos y ventas
          </p>
        </div>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end, newTab }) => (
                <li key={to}>
                  {newTab ? (
                    <a
                      href={to}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-ink-muted transition hover:bg-white/5 hover:text-white"
                    >
                      <Icon size={19} aria-hidden="true" />
                      <span>{label}</span>
                    </a>
                  ) : (
                    <NavLink
                      to={to}
                      end={end}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition',
                          isActive
                            ? 'bg-brand-500/10 font-medium text-white ring-1 ring-inset ring-brand-500/20'
                            : 'text-ink-muted hover:bg-white/5 hover:text-white',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            size={19}
                            aria-hidden="true"
                            className={isActive ? 'text-brand-300' : 'text-ink-faint'}
                          />
                          <span>{label}</span>
                        </>
                      )}
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line/60 p-3">
        <div className="flex items-center gap-2.5 rounded-xl border border-line/70 bg-surface/60 p-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-[11px] font-semibold text-brand-200">
            {initials || 'PM'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-ink">{displayName}</p>
            <p className="truncate text-[10px] text-ink-faint">{email || 'Sesión activa'}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="rounded-lg p-1.5 text-ink-faint transition hover:bg-danger/10 hover:text-danger"
          >
            <TbLogout size={17} />
          </button>
        </div>
        <p className="mt-2 px-1 text-[10px] text-ink-faint">Versión {APP_VERSION}</p>
      </div>
    </div>
  );
}

export default function RootLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((state) => state.clearSession);
  const user = useAuthStore((state) => state.user);
  const configurationQuery = useConfiguration();

  useCurrentUser();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      await logoutRequest();
    } catch {
      // Si el refresh token ya no es válido, igualmente se limpia la sesión local.
    }
    clearSession();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  const displayName = user?.username || user?.email?.split('@')[0] || 'Usuario';
  const email = user?.email || 'Sesión activa';
  const title = findPageTitle(location.pathname);
  const group = findPageGroup(location.pathname);
  const isDashboard = location.pathname === '/';
  const pageHeading = isDashboard ? `Bienvenido, ${displayName}` : title;

  const sidebarProps = {
    displayName,
    email,
    initials: getInitials(displayName),
    onLogout: handleLogout,
  };

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-canvas-deep lg:block">
        <SidebarContent {...sidebarProps} />
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] bg-canvas-deep shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-ink-faint hover:bg-white/10 hover:text-white"
              aria-label="Cerrar menú"
            >
              <TbX size={20} />
            </button>
            <SidebarContent
              {...sidebarProps}
              onNavigate={() => setSidebarOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line/60 bg-canvas/85 backdrop-blur">
          <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-ink-soft transition hover:bg-surface-hover lg:hidden"
              aria-label="Abrir menú"
            >
              <TbMenu2 size={22} />
            </button>

            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[11px] font-medium text-ink-faint">
                <span>{group}</span>
                <TbChevronRight size={17} aria-hidden="true" />
                <span>{title}</span>
              </p>
              <h1 className="truncate text-lg font-semibold text-ink sm:text-xl">
                {pageHeading}
              </h1>
            </div>

            <GlobalSearch />
            <NotificationsMenu />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
          <GeneralMessageBanner
            message={configurationQuery.data?.generalMessage}
            className="mb-4"
          />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
