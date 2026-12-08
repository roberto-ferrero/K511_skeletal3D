import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";

export type AvatarSize = "sm" | "md" | "lg";

const VARIANTS = [
  "primary",
  "accent",
  "third",
  "positive",
  "danger",
  "secondary",
] as const;

export type AvatarVariant = (typeof VARIANTS)[number];

const TONE: Record<AvatarVariant, string> = {
  primary: "border-primary/45 bg-primary/10 text-primary",
  secondary: "border-secondary/45 bg-secondary/10 text-secondary",
  danger: "border-danger/45 bg-danger/10 text-danger",
  positive: "border-positive/45 bg-positive/10 text-positive",
  accent: "border-accent/45 bg-accent/10 text-accent",
  third: "border-third/45 bg-third/10 text-third",
};

const SIZES: Record<AvatarSize, { root: string; icon: string }> = {
  sm: { root: "size-4 text-[8px]", icon: "h-2.5 w-2.5" },
  md: { root: "size-6 text-[9px]", icon: "h-3 w-3" },
  lg: { root: "size-9 text-xs", icon: "h-4 w-4" },
};

export type AvatarProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "alt" | "children"
> & {
  name?: string;
  src?: string | null;
  alt?: string;
  size?: AvatarSize;
};

/** Same name always maps to the same existing color variant. */
export function avatarVariant(name: string): AvatarVariant {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  return VARIANTS[hash % VARIANTS.length];
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function Avatar({
  name = "",
  src,
  alt = "",
  size = "md",
  className,
  ...props
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const variant = avatarVariant(name);
  const letters = initials(name);
  const showImage = Boolean(src) && !failed;
  const root = [
    "inline-grid shrink-0 place-items-center overflow-hidden rounded-full border font-mono font-bold leading-none",
    SIZES[size].root,
    TONE[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (showImage && src) {
    return (
      <img
        {...props}
        src={src}
        alt={alt}
        data-tmog-variant={variant}
        data-tmog-size={size}
        className={`${root} object-cover`}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      {...props}
      aria-hidden={alt ? undefined : true}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      data-tmog-variant={variant}
      data-tmog-size={size}
      className={root}
    >
      {letters || (
        <Icon name="user-round" className={SIZES[size].icon} aria-hidden />
      )}
    </span>
  );
}
