import { TbDownload } from 'react-icons/tb';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import CategoryIcon from '@/shared/components/CategoryIcon';
import { downloadStoreImage } from '@/shared/lib/downloadImage';
import { resolveStoreImage } from '../api';

export default function StoreImageModal({ product, onClose }) {
  const image = resolveStoreImage(product?.imageLarge || product?.image);

  if (!product || !image) return null;

  const handleDownload = async () => {
    const ok = await downloadStoreImage(image, product.description);
    if (ok) toast.success('Imagen descargada');
    else toast.error('No se pudo descargar la imagen');
  };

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
      footer={
        <Button variant="secondary-light" onClick={handleDownload}>
          <TbDownload size={18} aria-hidden="true" /> Descargar imagen
        </Button>
      }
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
