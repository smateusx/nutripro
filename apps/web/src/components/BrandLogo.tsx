interface BrandLogoProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}

export function BrandLogo({ size = 32, withWordmark = true, className = '' }: BrandLogoProps) {
  return (
    <span className={`brand-logo ${className}`.trim()} style={{ ['--logo-size' as string]: `${size}px` }}>
      <img src="/logo.svg" width={size} height={size} alt="" aria-hidden />
      {withWordmark ? <span className="brand-wordmark">NutriPro</span> : null}
    </span>
  );
}
