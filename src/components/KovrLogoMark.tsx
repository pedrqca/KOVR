interface KovrLogoMarkProps {
  size?: number;
  className?: string;
}

export function KovrLogoMark({ size = 38, className = '' }: KovrLogoMarkProps) {
  return (
    <img
      src="/kovr-logo.png"
      alt=""
      className={className}
      width={size}
      height={size}
      loading="eager"
      decoding="async"
    />
  );
}
