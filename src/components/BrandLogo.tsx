import {
  OFFICIAL_LOGO_DARK_BG,
  OFFICIAL_LOGO_LIGHT_BG,
  OFFICIAL_SLOGAN,
} from '../data/productCatalog';

interface BrandLogoProps {
  /** URL custom logo dari pengaturan tampilan (opsional) */
  customLogoUrl?: string;
  /** Gunakan versi teks terang (untuk sidebar/latar gelap) atau teks gelap (untuk latar terang) */
  variant?: 'light-bg' | 'dark-bg' | 'auto';
  brandName?: string;
  slogan?: string;
  showSlogan?: boolean;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, { img: string; title: string; slogan: string }> = {
  sm: { img: 'h-9 w-auto', title: 'text-sm', slogan: 'text-[10px]' },
  md: { img: 'h-12 w-auto', title: 'text-base', slogan: 'text-[11px]' },
  lg: { img: 'h-16 w-auto', title: 'text-xl', slogan: 'text-xs' },
  xl: { img: 'h-20 w-auto', title: 'text-2xl', slogan: 'text-xs' },
};

export function BrandLogo({
  customLogoUrl,
  variant = 'auto',
  brandName = 'AHA MATH LAB',
  slogan = OFFICIAL_SLOGAN,
  showSlogan = true,
  showText = false,
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const s = SIZE_CLASSES[size];

  const renderImage = () => {
    if (customLogoUrl) {
      return (
        <img
          src={customLogoUrl}
          alt={brandName}
          className={`${s.img} max-w-full object-contain`}
        />
      );
    }

    if (variant === 'dark-bg') {
      return (
        <img
          src={OFFICIAL_LOGO_DARK_BG}
          alt={brandName}
          className={`${s.img} max-w-full object-contain`}
        />
      );
    }

    if (variant === 'light-bg') {
      return (
        <img
          src={OFFICIAL_LOGO_LIGHT_BG}
          alt={brandName}
          className={`${s.img} max-w-full object-contain`}
        />
      );
    }

    return (
      <>
        <img
          src={OFFICIAL_LOGO_LIGHT_BG}
          alt={brandName}
          className={`${s.img} max-w-full object-contain dark:hidden`}
        />
        <img
          src={OFFICIAL_LOGO_DARK_BG}
          alt={brandName}
          className={`${s.img} hidden max-w-full object-contain dark:block`}
        />
      </>
    );
  };

  return (
    <div className={`inline-flex flex-col items-start ${className}`}>
      <div className="flex items-center gap-2.5">
        {renderImage()}
        {showText && (
          <div className="flex flex-col leading-tight">
            <span
              className={`${s.title} font-extrabold tracking-tight ${
                variant === 'dark-bg'
                  ? 'text-white'
                  : variant === 'light-bg'
                  ? 'text-slate-900'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {brandName}
            </span>
            {showSlogan && (
              <span
                className={`${s.slogan} font-semibold tracking-wide ${
                  variant === 'dark-bg'
                    ? 'text-emerald-300'
                    : variant === 'light-bg'
                    ? 'text-[#065F46]'
                    : 'text-[#065F46] dark:text-emerald-300'
                }`}
              >
                {slogan}
              </span>
            )}
          </div>
        )}
      </div>
      {!showText && showSlogan && (
        <span
          className={`${s.slogan} mt-0.5 pl-0.5 font-semibold italic tracking-wide ${
            variant === 'dark-bg'
              ? 'text-emerald-200'
              : variant === 'light-bg'
              ? 'text-[#065F46]'
              : 'text-[#065F46] dark:text-emerald-300'
          }`}
        >
          {slogan}
        </span>
      )}
    </div>
  );
}
