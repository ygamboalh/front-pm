import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TbArrowRight,
  TbCheck,
  TbCopy,
  TbDeviceMobile,
  TbDownload,
} from 'react-icons/tb';
import { APP_NAME } from '@/shared/lib/constants';
import { useAppInfo } from '@/shared/hooks/useAppInfo';

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isAndroidDevice() {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent);
}

export default function StoreDownloadPage() {
  const [isAndroid] = useState(isAndroidDevice);
  const [installed, setInstalled] = useState(isStandaloneMode);
  const [promptEvent, setPromptEvent] = useState(null);
  const [copied, setCopied] = useState(false);
  const appInfo = useAppInfo();

  useEffect(() => {
    document.title = `Descargar app · ${APP_NAME}`;
    document.documentElement.classList.add('store-light');
    document.body.classList.add('store-light');

    return () => {
      document.documentElement.classList.remove('store-light');
      document.body.classList.remove('store-light');
    };
  }, []);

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

  const handleInstall = async () => {
    if (!promptEvent) return;

    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') setInstalled(true);
    } catch {
      // Si el navegador ya no permite mostrar el diálogo, se muestran las instrucciones.
    } finally {
      setPromptEvent(null);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-store-bg text-store-ink">
      <header className="sticky top-0 z-30 border-b border-slate-900/10 bg-[#FFD400] pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-md items-center gap-2.5 px-4">
          <img
            src="/pm.png"
            alt={APP_NAME}
            className="h-10 w-10 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-store-ink">{APP_NAME}</p>
            <p className="text-[8px] leading-[1.2] text-slate-900/70">
              App para Android
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md space-y-4 px-4 pb-10 pt-5">
        <section className="rounded-3xl border border-store-line bg-store-surface p-5 text-center shadow-store-card">
          <img
            src="/icons/icon-192.png"
            alt={`Icono de ${APP_NAME}`}
            className="mx-auto h-20 w-20 rounded-2xl shadow-sm ring-1 ring-store-line"
          />

          <h1 className="mt-3 text-lg font-semibold text-store-ink">
            {APP_NAME} para Android
          </h1>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-store-ink-muted">
            Instala la tienda en tu teléfono para abrirla desde tu pantalla de inicio,
            sin barra del navegador.
          </p>
          {appInfo?.sizeLabel ? (
            <p className="mt-1 text-[11px] font-medium text-store-ink-muted">
              Tamaño de descarga aproximado: ~{appInfo.sizeLabel}
            </p>
          ) : null}

          {installed ? (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-store-gain">
                <TbCheck size={18} aria-hidden="true" /> La app ya está instalada
              </p>
              <p className="mt-1 text-[11px] text-store-ink-muted">
                Ábrela desde el icono de {APP_NAME} en tu pantalla de inicio.
              </p>
            </div>
          ) : isAndroid ? (
            <>
              {promptEvent ? (
                <button
                  type="button"
                  onClick={handleInstall}
                  className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-store-ink px-4 text-sm font-semibold text-white transition hover:bg-store-ink/90"
                >
                  <TbDownload size={20} aria-hidden="true" /> Instalar app
                </button>
              ) : (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-store-line bg-store-soft px-3 py-2.5 text-left">
                  <TbDeviceMobile
                    size={18}
                    className="mt-0.5 shrink-0 text-store-ink-soft"
                    aria-hidden="true"
                  />
                  <p className="text-[11px] leading-relaxed text-store-ink-soft">
                    Si el botón no aparece, abre el menú de Chrome (⋮) y elige{' '}
                    <strong>Instalar aplicación</strong> o{' '}
                    <strong>Añadir a pantalla de inicio</strong>.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="mt-4 rounded-xl border border-store-line bg-store-soft px-3 py-2.5 text-left">
              <p className="text-xs leading-relaxed text-store-ink-soft">
                Esta app está disponible solo para Android. En iPhone puedes usar la
                tienda directamente desde el navegador. Si estás en una computadora,
                abre este enlace en tu teléfono Android para instalarla.
              </p>
              <button
                type="button"
                onClick={handleCopyLink}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-store-line bg-store-surface px-3 py-1.5 text-[11px] font-semibold text-store-ink-soft transition hover:bg-store-hover"
              >
                {copied ? (
                  <>
                    <TbCheck size={15} aria-hidden="true" /> Enlace copiado
                  </>
                ) : (
                  <>
                    <TbCopy size={15} aria-hidden="true" /> Copiar enlace
                  </>
                )}
              </button>
            </div>
          )}

          <Link
            to="/tienda-online"
            className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-700"
          >
            Ir a la tienda online <TbArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>

        {isAndroid ? (
          <section className="rounded-2xl border border-store-line bg-store-surface p-4 shadow-store-card">
            <h2 className="text-sm font-semibold text-store-ink">Cómo instalarla</h2>
            <ol className="mt-2 space-y-2 text-xs leading-relaxed text-store-ink-soft">
              <li>1. Pulsa el botón «Instalar app».</li>
              <li>2. Confirma en el aviso de Android.</li>
              <li>3. El icono de {APP_NAME} aparecerá en tu pantalla de inicio.</li>
            </ol>
            <p className="mt-3 border-t border-store-line pt-2 text-[11px] leading-relaxed text-store-ink-muted">
              Si ya la tienes instalada, ábrela desde el icono en tu pantalla de inicio.
            </p>
          </section>
        ) : null}
      </main>
    </div>
  );
}
