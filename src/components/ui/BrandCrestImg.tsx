interface BrandCrestImgProps {
  alt: string;
  className?: string;
  size?: 'sm' | 'lg';
  priority?: boolean;
}

export function BrandCrestImg({
  alt,
  className,
  size = 'sm',
  priority = false
}: BrandCrestImgProps) {
  const dimension = size === 'sm' ? 96 : 283;
  const webpSrc = size === 'sm' ? '/brand/gmunc-logo-96w.webp' : '/brand/gmunc-logo.webp';

  return (
    <picture>
      <source type="image/webp" srcSet={webpSrc} />
      <img
        src="/brand/gmunc-logo.png"
        alt={alt}
        width={dimension}
        height={dimension}
        loading={priority ? undefined : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={className}
      />
    </picture>
  );
}
