import { ImgHTMLAttributes } from 'react';
export type AvatarSize = "sm" | "md" | "lg";
declare const VARIANTS: readonly ["primary", "accent", "third", "positive", "danger", "secondary"];
export type AvatarVariant = (typeof VARIANTS)[number];
export type AvatarProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "children"> & {
    name?: string;
    src?: string | null;
    alt?: string;
    size?: AvatarSize;
};
/** Same name always maps to the same existing color variant. */
export declare function avatarVariant(name: string): AvatarVariant;
export declare function Avatar({ name, src, alt, size, className, ...props }: AvatarProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=Avatar.d.ts.map