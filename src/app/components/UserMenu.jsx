import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { TbLogout, TbUser } from 'react-icons/tb';

export default function UserMenu({ displayName, avatarUrl, onLogout }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleLogoutClick = () => {
    setOpen(false);
    onLogout?.();
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Menú de usuario"
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-10 max-w-[190px] items-center gap-2 rounded-full border border-line bg-surface pl-3 pr-1.5 text-ink-soft transition hover:bg-surface-hover hover:text-ink"
      >
        <span className="hidden truncate text-xs font-medium sm:inline">
          Hola, {displayName}
        </span>
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={`Foto de ${displayName}`}
            className="h-7 w-7 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-raised text-ink-muted">
            <TbUser size={16} aria-hidden="true" />
          </span>
        )}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-48 animate-scale-in overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-2xl"
        >
          <Link
            to="/tienda-online?tab=profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink-soft transition hover:bg-surface-hover hover:text-ink"
          >
            <TbUser size={17} aria-hidden="true" /> Ver perfil
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={handleLogoutClick}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-danger transition hover:bg-danger/10"
          >
            <TbLogout size={17} aria-hidden="true" /> Cerrar sesión
          </button>
        </div>
      ) : null}
    </div>
  );
}
