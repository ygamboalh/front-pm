import { TbBrandWhatsapp } from 'react-icons/tb';
import { cn } from '@/shared/lib/cn';
import { normalizeWhatsAppNumber } from '../api';

const DEFAULT_MESSAGE = 'Hola, necesito ayuda con la tienda Primera Mano.';

export default function StoreWhatsAppFab({
  whatsappNumber,
  message = DEFAULT_MESSAGE,
  bottom = 'calc(4.75rem + env(safe-area-inset-bottom))',
  className,
}) {
  const digits = normalizeWhatsAppNumber(whatsappNumber);
  if (!digits) return null;

  const href = `https://wa.me/${digits}${
    message ? `?text=${encodeURIComponent(message)}` : ''
  }`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Pedir por WhatsApp"
      title="Pedir por WhatsApp"
      style={{ bottom }}
      className={cn(
        'fixed right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-white/70 py-1 pl-1 pr-3 text-[#0B7A3E] shadow-[0_8px_20px_-6px_rgba(15,23,42,0.28)] ring-1 ring-[#25D366]/40 backdrop-blur-[2px] transition hover:bg-white/85 active:scale-95 sm:right-6',
        className,
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
        <TbBrandWhatsapp size={24} aria-hidden="true" />
      </span>
      <span className="whitespace-nowrap text-[11px] font-semibold leading-none">
        Pedir por WhatsApp
      </span>
    </a>
  );
}
