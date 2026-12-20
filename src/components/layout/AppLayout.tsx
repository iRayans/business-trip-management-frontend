import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { SidebarProvider } from '@/components/ui/sidebar'

export function AppLayout() {
  const { t } = useTranslation()

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50"
      >
        {t('navigation.skipToContent')}
      </a>
      <AppSidebar />
      {/* min-w-0 lets wide content (tables) scroll inside its own container instead of overflowing the page. */}
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-4 outline-none md:p-6"
        >
          <Outlet />
        </main>
      </div>
    </SidebarProvider>
  )
}
