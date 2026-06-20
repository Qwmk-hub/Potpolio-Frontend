import type { PanelIcon as PanelIconType } from "../../data/home";

interface PanelIconProps {
  name: PanelIconType;
}

const commonProps = {
  width: 56,
  height: 56,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export default function PanelIcon({ name }: PanelIconProps) {
  switch (name) {
    case "intro":
      return (
        <svg {...commonProps} aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      );
    case "award":
      return (
        <svg {...commonProps} aria-hidden="true">
          <circle cx="12" cy="9" r="5" />
          <path d="M9 13.5 7.5 21 12 18l4.5 3-1.5-7.5" />
        </svg>
      );
    case "activity":
      return (
        <svg {...commonProps} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18" />
        </svg>
      );
    case "leadership":
      return (
        <svg {...commonProps} aria-hidden="true">
          <path d="M5 21V4M5 4l9 1.5L5 12" />
          <path d="M5 5.5 14 7l-9 5.5" fill="currentColor" stroke="none" opacity="0.15" />
        </svg>
      );
    default:
      return null;
  }
}
