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
      aria-label="Contactar por WhatsApp"
      title="Contactar por WhatsApp"
      style={{ bottom }}
      className={cn(
        'fixed right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_25px_-5px_rgba(37,211,102,0.6)] ring-2 ring-white transition hover:bg-[#1ebe5a] active:scale-95 sm:right-6',
        className,
      )}
    >
      <TbBrandWhatsapp size={30} aria-hidden="true" />
    </a>
  );
}
