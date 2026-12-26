import {
  BriefcaseBusiness,
  CalendarDays,
  ChartColumn,
  Clock,
  LayoutDashboard,
  TreePalm,
  Users,
} from 'lucide-react'

export const navigationItems = [
  {
    to: '/dashboard',
    labelKey: 'navigation.dashboard',
    icon: LayoutDashboard,
  },
  { to: '/employees', labelKey: 'navigation.employees', icon: Users },
  {
    to: '/trips',
    labelKey: 'navigation.businessTrips',
    icon: BriefcaseBusiness,
  },
  { to: '/overtime', labelKey: 'navigation.overtime', icon: Clock },
  { to: '/leaves', labelKey: 'navigation.leaves', icon: TreePalm },
  {
    to: '/allowances',
    labelKey: 'navigation.allowances',
    icon: CalendarDays,
  },
  { to: '/reports', labelKey: 'navigation.reports', icon: ChartColumn },
] as const

type NavigationItem = (typeof navigationItems)[number]

/** Returns the navigation item whose route contains `pathname` (e.g. /trips/123 -> /trips). */
export function findNavigationItem(
  pathname: string,
): NavigationItem | undefined {
  return navigationItems.find(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  )
}
