import { BriefcaseBusiness } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import {
  findNavigationItem,
  navigationItems,
} from '@/components/layout/navigation'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'

export function AppSidebar() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()
  const activeItem = findNavigationItem(pathname)

  return (
    <Sidebar side="right" collapsible="icon">
      <SidebarHeader className="h-12 justify-center border-b border-sidebar-border px-2 py-0">
        <div className="flex items-center gap-2 overflow-hidden px-1.5">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <BriefcaseBusiness className="size-4" aria-hidden />
          </span>
          <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">
            {t('app.title')}
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label={t('navigation.mainMenu')}>
              <SidebarMenu>
                {navigationItems.map((item) => {
                  const label = t(item.labelKey)
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={activeItem?.to === item.to}
                        tooltip={{ children: label, side: 'left' }}
                        className="relative h-9 before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full data-active:before:bg-sidebar-primary"
                      >
                        <Link
                          to={item.to}
                          aria-current={
                            activeItem?.to === item.to ? 'page' : undefined
                          }
                          onClick={() => setOpenMobile(false)}
                        >
                          <item.icon aria-hidden />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
