import { Link } from "react-router-dom";
import { LucideIcon } from "lucide-react";
import clsx from "clsx";

interface MainButtonProps {
  to: string;
  label: string;
  icon?: LucideIcon;
  className?: string;
}

const MainButton = ({ to, label, icon: Icon, className }: MainButtonProps) => {
  return (
    <Link
      to={to}
      className={clsx(
        `
        inline-flex items-center justify-center gap-2
        whitespace-nowrap
        px-8 py-4 text-lg font-semibold
        rounded-md
        bg-brand-600 hover:bg-brand-700 text-white
        transition-all duration-300
        hover:scale-105 hover:shadow-lg
        relative overflow-hidden group
        `,
        className
      )}
    >
      {/* ✨ FIGMA SHIMMER — DO NOT CHANGE */}
      <span
        aria-hidden
        className="
          absolute inset-0
          bg-gradient-to-r
          from-transparent
          via-white/20
          to-transparent
          -skew-x-12
          -translate-x-full
          group-hover:translate-x-full
          transition-transform duration-700
        "
      />

      {/* LEFT ICON */}
      {Icon && (
        <Icon
          className="
            h-5 w-5 mr-2
            transition-transform
            group-hover:rotate-12
          "
        />
      )}

      {/* TEXT */}
      <span>{label}</span>

      {/* RIGHT ARROW */}
      <span
        className="
          ml-2
          transition-transform
          group-hover:translate-x-1
        "
      >
        →
      </span>
    </Link>
  );
};

export default MainButton;
