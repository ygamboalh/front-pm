import {
  TbBrandWhatsapp,
  TbCopy,
  TbDownload,
  TbPackage,
  TbShare3,
  TbShoppingBag,
} from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import { formatCup } from '@/shared/lib/formatters';
import { downloadStoreImage } from '@/shared/lib/downloadImage';
import {
  resolveStoreImage,
  storeProductPath,
  storeShareUrl,
} from '@/features/tienda-online/api';

function productShareLink(product) {
  if (product?.publicCode) {
    const shareUrl = storeShareUrl(product.publicCode);
    if (shareUrl) return shareUrl;
  }
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${storeProductPath(
      product?.documentId || product?.id,
    )}`;
  }
  return '';
}

export default function GestorProductPreviewModal({
  open,
  product,
  commissionPercent = 5,
  onClose,
  onRequestSale,
}) {
  if (!product) return null;

  const image = resolveStoreImage(
    product.imageLarge || product.image || product.imageThumb,
  );
  const link = productShareLink(product);
  const price = Number(product.sellPrice) || 0;
  const commission = Math.round((price * commissionPercent) / 100);
  const coming =
    product.productStatus === 'coming' ||
    ['Comprado', 'Enviado'].includes(product.status);
  const shareText = `Mira este producto en Primera Mano: ${
    product.description || 'Producto'
  } — ${formatCup(price)}. ${link}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar el enlace');
    }
  };

  const handleDownload = async () => {
    if (!image) {
      toast.error('Este producto no tiene imagen');
      return;
    }
    const ok = await downloadStoreImage(
      image,
      product.description || 'producto',
    );
    if (ok) toast.success('Imagen descargada');
    else toast.error('No se pudo descargar la imagen');
  };

  const handleShare = async () => {
    if (!link) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: product.description || 'Producto',
          text: `Mira este producto en Primera Mano: ${
            product.description || 'Producto'
          }`,
          url: link,
        });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    await handleCopy();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product.description || 'Producto'}
      description={`${product.category || 'Producto'}${
        product.condition ? ` · ${product.condition}` : ''
      }`}
      size="md"
      variant="light"
      footer={
        <>
          <Button variant="secondary-light" onClick={onClose}>
            Cerrar
          </Button>
          <Button onClick={() => onRequestSale?.(product)}>
            <TbShoppingBag size={18} aria-hidden="true" /> Solicitar venta
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-store-line bg-store-soft">
          {image ? (
            <img
              src={image}
              alt={product.description || 'Producto'}
              className="max-h-[55vh] w-full object-contain"
            />
          ) : (
            <span className="flex h-64 w-full items-center justify-center text-store-ink-faint">
              <TbPackage size={52} aria-hidden="true" />
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-store-line bg-store-surface p-3">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-store-ink-faint">
              Precio de venta
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-store-price">
              {coming ? 'Por determinar' : formatCup(price)}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-emerald-700">
              Tu comisión
            </p>
            <p className="mt-1 text-lg font-bold tabular-nums text-store-gain">
              {coming ? 'Por determinar' : formatCup(commission)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleDownload}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-2 text-[10px] font-semibold text-store-ink-soft"
          >
            <TbDownload size={16} aria-hidden="true" /> Descargar
          </button>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-2 text-[10px] font-semibold text-white"
          >
            <TbBrandWhatsapp size={16} aria-hidden="true" /> WhatsApp
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-2 text-[10px] font-semibold text-store-ink-soft"
          >
            <TbShare3 size={15} aria-hidden="true" /> Compartir
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-store-line bg-store-surface px-2 text-[10px] font-semibold text-store-ink-soft"
          >
            <TbCopy size={15} aria-hidden="true" /> Copiar enlace
          </button>
        </div>
      </div>
    </Modal>
  );
}
