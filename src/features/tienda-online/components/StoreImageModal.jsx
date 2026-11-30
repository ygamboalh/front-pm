import Modal from '@/shared/components/ui/Modal';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { resolveStoreImage } from '../api';

export default function StoreImageModal({ product, onClose }) {
  const image = resolveStoreImage(product?.imageLarge || product?.image);

  if (!product || !image) return null;

  return (
    <Modal
      open
      onClose={onClose}
      title={product.description}
      description={
        <span className="inline-flex items-center gap-1.5">
          <CategoryIcon category={product.category} size={18} />
          {product.category}
        </span>
      }
      size="xl"
      variant="light"
    >
      <div className="flex items-center justify-center overflow-hidden rounded-xl bg-store-soft">
        <img
          src={image}
          alt={product.description}
          className="max-h-[70vh] w-full object-contain"
        />
      </div>
    </Modal>
  );
}
