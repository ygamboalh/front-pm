import Modal from '@/shared/components/ui/Modal';
import { getYouTubeId } from '../api';

/**
 * Modal con el video de YouTube del producto. Se usa tanto en la tienda pública
 * como en el listado del administrador, donde el campo de texto se llama
 * `productDescription` en lugar de `description`.
 */
export default function StoreVideoModal({ product, onClose }) {
  const videoId = getYouTubeId(product?.videoUrl);
  const title = product?.description || product?.productDescription || 'Producto';

  if (!product || !videoId) return null;

  return (
    <Modal
      open
      onClose={onClose}
      title="Video del producto"
      description={title}
      size="lg"
      variant="light"
    >
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`}
          title={`Video de ${title}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    </Modal>
  );
}
