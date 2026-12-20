import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">
        {t('errors.pageNotFoundDescription')}
      </p>
      <Button asChild variant="outline">
        <Link to="/dashboard">{t('errors.backToDashboard')}</Link>
      </Button>
    </div>
  )
}
