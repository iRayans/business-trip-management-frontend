import { Card, CardContent } from '@/components/ui/card'

// TEMPORARY: stands in for pages whose features are not implemented yet.
export function PagePlaceholder({ description }: { description: string }) {
  return (
    <Card>
      <CardContent className="text-muted-foreground">{description}</CardContent>
    </Card>
  )
}
