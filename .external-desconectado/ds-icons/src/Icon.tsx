import { Icon as IconifyIcon, addCollection } from "@iconify/react";
import lucideIcons from "@iconify-json/lucide/icons.json";
import { customIcons } from "./custom-icons";

addCollection(lucideIcons);

export type IconProps = {
  name: string;
  className?: string;
};

export function Icon({ name, className }: IconProps) {
  const fullClassName = `tmog-icon${className ? ` ${className}` : ""}`;
  const customIcon = customIcons[name];

  if (customIcon) {
    return (
      <svg
        viewBox={customIcon.viewBox}
        className={fullClassName}
        dangerouslySetInnerHTML={{ __html: customIcon.body }}
      />
    );
  }

  return <IconifyIcon icon={`lucide:${name}`} className={fullClassName} />;
}

export type TmogIcon = string;
export type TmogIconProps = IconProps;
