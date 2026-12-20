import { LogOut, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { findNavigationItem } from '@/components/layout/navigation'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

export function AppHeader() {
  const { t } = useTranslation()
  const { username, logout } = useAuth()
  const { pathname } = useLocation()
  const activeItem = findNavigationItem(pathname)
  const title = activeItem ? t(activeItem.labelKey) : t('errors.pageNotFound')

  return (
    <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-4">
      <SidebarTrigger />
      <Separator
        orientation="vertical"
        className="data-vertical:h-4 data-vertical:self-center"
      />
      <h1 className="min-w-0 truncate text-sm font-semibold">{title}</h1>

      <div className="ms-auto flex items-center gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <UserRound className="size-4" aria-hidden />
          </span>
          <span className="hidden text-sm sm:inline">
            <bdi>{username}</bdi>
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={logout}
          aria-label={t('auth.logout')}
        >
          <LogOut aria-hidden />
          <span className="hidden sm:inline">{t('auth.logout')}</span>
        </Button>
      </div>
    </header>
  )
}
