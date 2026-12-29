import { useEffect, useState } from 'react';
import { TbPhoto } from 'react-icons/tb';
import { cn } from '@/shared/lib/cn';

export default function StoreCardImage({
  src,
  alt,
  coming = false,
  className,
  ...props
}) {
  const [dimensions, setDimensions] = useState({ src: '', horizontal: false });
  const [failed, setFailed] = useState(false);
  const isHorizontal = dimensions.src === src && dimensions.horizontal;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <span className="flex h-full w-full items-center justify-center bg-store-soft text-store-ink-faint">
        <TbPhoto size={34} aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      onLoad={(event) => {
        const image = event.currentTarget;
        setDimensions({
          src,
          horizontal: image.naturalWidth > image.naturalHeight,
        });
      }}
      className={cn(
        'h-full w-full',
        isHorizontal
          ? 'object-contain'
          : 'object-cover transition duration-300 group-hover:scale-[1.03]',
        coming && 'opacity-70 grayscale-[35%]',
        className,
      )}
      {...props}
    />
  );
}
