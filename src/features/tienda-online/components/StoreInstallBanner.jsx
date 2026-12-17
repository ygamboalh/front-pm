import { useEffect, useState } from 'react';
import { TbDownload, TbShare, TbX } from 'react-icons/tb';

const DISMISS_KEY = 'pm-install-banner-dismissed';

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIOSDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function readDismissed() {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export default function StoreInstallBanner() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [installed, setInstalled] = useState(isStandaloneMode);
  const [dismissed, setDismissed] = useState(readDismissed);
  const [isIOS] = useState(isIOSDevice);

  useEffect(() => {
    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setPromptEvent(event);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const canPrompt = Boolean(promptEvent);
  const visible = !installed && !dismissed && (canPrompt || isIOS);
  if (!visible) return null;

  const handleInstall = async () => {
    if (!promptEvent) return;
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') setInstalled(true);
    } catch {
      // Si el navegador ya no permite mostrar el diálogo, se ignora.
    } finally {
      setPromptEvent(null);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Sin localStorage igualmente se oculta en esta sesión.
    }
  };

  return (
    <section className="flex items-start gap-3 rounded-2xl border border-store-line bg-store-surface p-3 shadow-store-card">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-store-soft text-store-ink">
        {canPrompt ? (
          <TbDownload size={20} aria-hidden="true" />
        ) : (
          <TbShare size={20} aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-store-ink">
          Instala Primera Mano en tu teléfono
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-store-ink-muted">
          {canPrompt
            ? 'Ábrela como una app desde tu pantalla de inicio, sin barra del navegador.'
            : 'Toca Compartir y luego “Añadir a pantalla de inicio”.'}
        </p>
        {canPrompt ? (
          <button
            type="button"
            onClick={handleInstall}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-store-ink px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-store-ink/90"
          >
            <TbDownload size={15} aria-hidden="true" /> Instalar
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Cerrar aviso de instalación"
        className="shrink-0 rounded-full p-1 text-store-ink-faint transition hover:bg-store-soft hover:text-store-ink"
      >
        <TbX size={16} aria-hidden="true" />
      </button>
    </section>
  );
}
