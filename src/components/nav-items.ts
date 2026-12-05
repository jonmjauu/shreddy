/** Navigation entries, shared by the client nav bars and the server-rendered More page. */
import {
  Apple,
  CalendarDays,
  Dumbbell,
  Home,
  Zap,
  LineChart,
  Menu,
  MessageCircle,
  Moon,
  Refrigerator,
  Scale,
  Settings,
} from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Today", icon: Home },
  { href: "/log", label: "Quick log", icon: Zap },
  { href: "/food", label: "Food", icon: Apple },
  { href: "/plan", label: "Meal prep", icon: CalendarDays },
  { href: "/pantry", label: "Pantry", icon: Refrigerator },
  { href: "/training", label: "Training", icon: Dumbbell },
  { href: "/coach", label: "Coach", icon: MessageCircle },
  { href: "/habits", label: "Habits", icon: Moon },
  { href: "/body", label: "Body", icon: Scale },
  { href: "/progress", label: "Progress", icon: LineChart },
] as const;

export const SETTINGS = {
  href: "/settings",
  label: "Settings",
  icon: Settings,
} as const;

/** The phone tab bar has room for four main tabs plus "More". */
export const PHONE_TABS = ["/", "/food", "/training", "/coach"];
export const MORE = { href: "/more", label: "More", icon: Menu } as const;
