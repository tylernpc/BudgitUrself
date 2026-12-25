import {
  Baby,
  Bike,
  BookOpen,
  Briefcase,
  Bus,
  Camera,
  Car,
  Coffee,
  Dog,
  Dumbbell,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  Home,
  Laptop,
  Music,
  Pill,
  Pizza,
  PiggyBank,
  Plane,
  Receipt,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sofa,
  Stethoscope,
  Tv,
  Umbrella,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ExpenseColorKey, ExpenseIconKey } from "@/lib/budget/types";
import { cn } from "@/lib/utils";

export const EXPENSE_ICON_MAP: Record<ExpenseIconKey, LucideIcon> = {
  home: Home,
  utensils: Utensils,
  car: Car,
  zap: Zap,
  heart: Heart,
  "shopping-bag": ShoppingBag,
  dumbbell: Dumbbell,
  "graduation-cap": GraduationCap,
  plane: Plane,
  smartphone: Smartphone,
  wifi: Wifi,
  tv: Tv,
  "gamepad-2": Gamepad2,
  dog: Dog,
  baby: Baby,
  wrench: Wrench,
  gift: Gift,
  coffee: Coffee,
  briefcase: Briefcase,
  "book-open": BookOpen,
  bus: Bus,
  fuel: Fuel,
  umbrella: Umbrella,
  shirt: Shirt,
  stethoscope: Stethoscope,
  pill: Pill,
  film: Film,
  music: Music,
  camera: Camera,
  laptop: Laptop,
  bike: Bike,
  "piggy-bank": PiggyBank,
  receipt: Receipt,
  "shopping-cart": ShoppingCart,
  pizza: Pizza,
  sofa: Sofa,
};

/** Matches the app's `tone-*`/`wash-*` design tokens — every class here is a literal string so Tailwind's scanner picks it up. */
export const EXPENSE_COLOR_MAP: Record<
  ExpenseColorKey,
  { text: string; bg: string; solid: string; ring: string }
> = {
  violet: {
    text: "text-tone-violet",
    bg: "bg-tone-violet/15",
    solid: "bg-tone-violet",
    ring: "ring-tone-violet",
  },
  sky: { text: "text-tone-sky", bg: "bg-tone-sky/15", solid: "bg-tone-sky", ring: "ring-tone-sky" },
  emerald: {
    text: "text-tone-emerald",
    bg: "bg-tone-emerald/15",
    solid: "bg-tone-emerald",
    ring: "ring-tone-emerald",
  },
  rose: {
    text: "text-tone-rose",
    bg: "bg-tone-rose/15",
    solid: "bg-tone-rose",
    ring: "ring-tone-rose",
  },
  indigo: {
    text: "text-tone-indigo",
    bg: "bg-tone-indigo/15",
    solid: "bg-tone-indigo",
    ring: "ring-tone-indigo",
  },
  amber: {
    text: "text-tone-amber",
    bg: "bg-tone-amber/15",
    solid: "bg-tone-amber",
    ring: "ring-tone-amber",
  },
  cyan: {
    text: "text-tone-cyan",
    bg: "bg-tone-cyan/15",
    solid: "bg-tone-cyan",
    ring: "ring-tone-cyan",
  },
};

export function ExpenseIcon({
  icon,
  color,
  className,
}: {
  icon: ExpenseIconKey;
  color: ExpenseColorKey;
  className?: string;
}) {
  const Icon = EXPENSE_ICON_MAP[icon];
  return <Icon className={cn(EXPENSE_COLOR_MAP[color].text, className)} />;
}
