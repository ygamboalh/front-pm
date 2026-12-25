import { useState } from 'react';
import { cn } from '@/shared/lib/cn';

export default function StoreCardImage({
  src,
  alt,
  coming = false,
  className,
  ...props
}) {
  const [dimensions, setDimensions] = useState({ src: '', horizontal: false });
  const isHorizontal = dimensions.src === src && dimensions.horizontal;

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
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
