import { cn } from "@/lib/utils";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "size-7 rounded-lg",
  md: "size-8 rounded-xl",
  lg: "size-10 rounded-xl",
} as const;

export function BrandMark({ size = "sm", className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center shadow-sm ring-1 ring-black/5 dark:ring-white/15",
        SIZE_CLASSES[size],
        className
      )}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="size-full rounded-[inherit]"
      >
        <defs>
          <linearGradient
            id="mawlio-brand-grad"
            x1="3"
            y1="2"
            x2="38"
            y2="38"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0F766E" />
            <stop offset="55%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient
            id="mawlio-fold-grad"
            x1="22"
            y1="8.5"
            x2="29"
            y2="15.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#99F6E4" />
            <stop offset="100%" stopColor="#CCFBF1" />
          </linearGradient>
        </defs>

        <rect width="40" height="40" rx="10" fill="url(#mawlio-brand-grad)" />

        {/* Back layered sheet */}
        <rect
          x="13"
          y="6.8"
          width="17"
          height="22.4"
          rx="3"
          fill="#ECFDF5"
          fillOpacity="0.22"
        />

        {/* Primary editorial document page */}
        <path
          d="M10.5 11.5C10.5 9.98122 11.7312 8.75 13.25 8.75H22L28.5 15.25V28.25C28.5 29.7688 27.2688 31 25.75 31H13.25C11.7312 31 10.5 29.7688 10.5 28.25V11.5Z"
          fill="#FFFFFF"
          fillOpacity="0.98"
        />
        <path
          d="M22 8.75V13.75C22 14.5784 22.6716 15.25 23.5 15.25H28.5L22 8.75Z"
          fill="url(#mawlio-fold-grad)"
        />

        {/* Crisp typography bars + subtle amber seal */}
        <rect x="14" y="17.8" width="11" height="2" rx="1" fill="#0F766E" />
        <rect
          x="14"
          y="21.8"
          width="8.5"
          height="2"
          rx="1"
          fill="#0D9488"
          fillOpacity="0.72"
        />
        <rect
          x="14"
          y="25.8"
          width="5.5"
          height="2"
          rx="1"
          fill="#14B8A6"
          fillOpacity="0.65"
        />

        <path
          d="M31.6 24L32.45 26.3L34.75 27.15L32.45 28L31.6 30.3L30.75 28L28.45 27.15L30.75 26.3L31.6 24Z"
          fill="#FDE68A"
        />
      </svg>
    </span>
  );
}
