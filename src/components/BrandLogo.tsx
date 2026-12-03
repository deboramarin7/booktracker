/**
 * Logo de Book Tracker: una pila de tres libros sobre el color del tema.
 * Los libros se oscurecen a partir del mismo color, así encaja con cualquier tema.
 */
export function BrandLogo({ size = 36, className = "" }: { size?: number; className?: string }) {
  const dark = "color-mix(in srgb, var(--primary) 22%, #050807)";
  const darker = "color-mix(in srgb, var(--primary) 30%, #050807)";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Book Tracker">
      <rect width="64" height="64" rx="16" fill="var(--primary)" />
      <rect x="13" y="40" width="38" height="9" rx="2" fill={dark} />
      <rect x="17" y="30" width="32" height="9" rx="2" fill={darker} transform="rotate(-4 33 34)" />
      <rect x="15" y="20" width="30" height="9" rx="2" fill={dark} transform="rotate(5 30 24)" />
      <path d="M19 44.5 L45 44.5" stroke="var(--primary)" strokeWidth="1.4" opacity="0.6" />
    </svg>
  );
}
