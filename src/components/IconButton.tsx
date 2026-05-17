import type { ComponentType, SVGProps } from "react";

type IconButtonProps = {
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "muted";
};

export function IconButton({
  label,
  icon: Icon,
  onClick,
  href,
  variant = "muted",
}: IconButtonProps) {
  const className =
    variant === "primary"
      ? "grid size-12 place-items-center rounded-full bg-[#ef3f45] text-white shadow-lg shadow-red-950/30 transition active:scale-95"
      : "grid size-12 place-items-center rounded-full border border-white/10 bg-white/10 text-stone-100 transition active:scale-95";

  if (href) {
    return (
      <a className={className} href={href} aria-label={label} title={label}>
        <Icon className="size-5" />
      </a>
    );
  }

  return (
    <button className={className} onClick={onClick} aria-label={label} title={label}>
      <Icon className="size-5" />
    </button>
  );
}
