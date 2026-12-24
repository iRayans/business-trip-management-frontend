import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OvertimePlanTab } from '@/features/overtime/OvertimePlanTab'
import { OvertimeRecordsTab } from '@/features/overtime/OvertimeRecordsTab'

const RECORDS_TAB = 'records'
const PLAN_TAB = 'plan'

/** Overtime page: the records list and the annual plan, as two tabs. */
export function OvertimePage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  // The tab lives in the URL so it can be shared and survives a reload.
  const tab = searchParams.get('tab') === PLAN_TAB ? PLAN_TAB : RECORDS_TAB

  const changeTab = (next: string) => {
    const params = new URLSearchParams(searchParams)
    if (next === PLAN_TAB) params.set('tab', PLAN_TAB)
    else params.delete('tab')
    setSearchParams(params)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">{t('overtime.title')}</h2>
        <p className="text-muted-foreground">{t('overtime.description')}</p>
      </div>

      <Tabs value={tab} onValueChange={changeTab} className="gap-4">
        <TabsList>
          <TabsTrigger value={RECORDS_TAB}>
            {t('overtime.tabs.records')}
          </TabsTrigger>
          <TabsTrigger value={PLAN_TAB}>{t('overtime.tabs.plan')}</TabsTrigger>
        </TabsList>
        <TabsContent value={RECORDS_TAB}>
          <OvertimeRecordsTab />
        </TabsContent>
        <TabsContent value={PLAN_TAB}>
          <OvertimePlanTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
