import type { FeatureFlags } from "@/types";

/** `feature` marks an item as optional: it only shows when that flag is on. */
export interface NavItem {
  href: string;
  label: string;
  icon: string;
  feature?: keyof FeatureFlags;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Today", icon: "🏠" },
  { href: "/cycle", label: "12 Weeks", icon: "🎯", feature: "twelve_week" },
  { href: "/75hard", label: "75 Hard", icon: "💪", feature: "seventy_five_hard" },
  { href: "/gym", label: "Gym", icon: "🏋️", feature: "gym" },
  { href: "/roadmap", label: "Roadmap", icon: "🗺️" },
  { href: "/projects", label: "Projects", icon: "🛠️" },
  { href: "/dsa", label: "DSA", icon: "🧩" },
  { href: "/todos", label: "Todos", icon: "✅" },
  { href: "/learnings", label: "Learnings", icon: "📝" },
  { href: "/analytics", label: "Analytics", icon: "📊" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

export const BOTTOM_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Today", icon: "🏠" },
  { href: "/cycle", label: "12 Weeks", icon: "🎯", feature: "twelve_week" },
  { href: "/75hard", label: "75 Hard", icon: "💪", feature: "seventy_five_hard" },
  { href: "/gym", label: "Gym", icon: "🏋️", feature: "gym" },
  { href: "/roadmap", label: "Roadmap", icon: "🗺️" },
  { href: "/todos", label: "Todos", icon: "✅" },
];

export function visibleItems(
  items: readonly NavItem[],
  features: FeatureFlags
): NavItem[] {
  return items.filter((item) => !item.feature || features[item.feature]);
}
