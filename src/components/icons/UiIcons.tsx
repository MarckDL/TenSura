import { Svg, type IconProps } from "./NavIcons";

export const LockIcon = (p: IconProps) => <Svg {...p}><rect x="7" y="14" width="18" height="13" rx="2" /><path d="M11 14V10a5 5 0 0 1 10 0v4M16 19v3" /></Svg>;
export const CheckIcon = (p: IconProps) => <Svg {...p}><path d="m6 17 7 7 13-15" strokeWidth={3} /></Svg>;
export const TargetIcon = (p: IconProps) => <Svg {...p}><circle cx="16" cy="16" r="9" /><circle cx="16" cy="16" r="3" /><path d="M16 3v6M16 23v6M3 16h6M23 16h6" /></Svg>;
export const SearchIcon = (p: IconProps) => <Svg {...p}><circle cx="14" cy="14" r="8" /><path d="m20 20 7 7" /></Svg>;
export const ChevronLeftIcon = (p: IconProps) => <Svg {...p}><path d="m20 6-10 10 10 10" strokeWidth={3} /></Svg>;
export const ChevronRightIcon = (p: IconProps) => <Svg {...p}><path d="m12 6 10 10-10 10" strokeWidth={3} /></Svg>;
export const PlusIcon = (p: IconProps) => <Svg {...p}><path d="M16 6v20M6 16h20" strokeWidth={3.500} /></Svg>;
export const CloseIcon = (p: IconProps) => <Svg {...p}><path d="m7 7 18 18M25 7 7 25" strokeWidth={3} /></Svg>;
export const SwordCrossIcon = (p: IconProps) => <Svg {...p}><path d="M6 26 22 10M22 10l4-4v6zM26 26 10 10M10 10 6 6v6" /></Svg>;
