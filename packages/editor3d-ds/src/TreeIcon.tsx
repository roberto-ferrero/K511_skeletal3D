import { Icon } from "@tmog/icons";

/** K511's own icons, drawn like the Lucide set (24 grid, 2 px stroke). */
const LOCAL_ICONS = {
  /**
   * A skinned bone: the Lucide bone inside a soft outline, the skin it
   * deforms. Rigid rig bones use the plain "bone".
   */
  "bone-skin": (
    <g
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="1.5" y="1.5" width="21" height="21" rx="8" strokeWidth="1.6" />
      <path
        strokeWidth="1.8"
        transform="translate(12 12) scale(0.62) translate(-12 -12)"
        d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5a.5.5 0 0 1-.5-.5a2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z"
      />
    </g>
  ),
} as const;
export type LocalIconName = keyof typeof LOCAL_ICONS;

/** An icon by name: K511's own ones first, then the TMOG (Lucide) set. */
export function TreeIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const local = LOCAL_ICONS[name as LocalIconName];
  if (!local) return <Icon name={name} className={className} />;
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      className={className}
      aria-hidden="true"
      data-icon={name}
      // Lines up like the TMOG icons (inline, centred on the text).
      style={{ display: "inline-block", verticalAlign: "middle" }}
    >
      {local}
    </svg>
  );
}
