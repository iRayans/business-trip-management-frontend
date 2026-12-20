import { FileText } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { EmployeeTripsReportDialog } from '@/features/reports/EmployeeTripsReportDialog'

export function ReportsPage() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">{t('reports.title')}</h2>
        <p className="text-muted-foreground">{t('reports.description')}</p>
      </div>

      <Card aria-labelledby="report-employee-trips-title">
        <CardHeader>
          <CardTitle id="report-employee-trips-title">
            {t('reports.employeeTripsReport.title')}
          </CardTitle>
          <CardDescription>
            {t('reports.employeeTripsReport.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => setOpen(true)}>
            <FileText aria-hidden />
            {t('reports.employeeTripsReport.create')}
          </Button>
        </CardContent>
      </Card>

      <EmployeeTripsReportDialog open={open} onOpenChange={setOpen} />
    </div>
  )
}
