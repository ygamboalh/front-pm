import Modal from '@/shared/components/ui/Modal';
import { getYouTubeId } from '../api';

export default function StoreVideoModal({ product, onClose }) {
  const videoId = getYouTubeId(product?.videoUrl);

  if (!product || !videoId) return null;

  return (
    <Modal
      open
      onClose={onClose}
      title="Video del producto"
      description={product.description}
      size="lg"
      variant="light"
    >
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`}
          title={`Video de ${product.description}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    </Modal>
  );
}
