import { z } from 'zod'
import { ApiError } from '@/lib/api-error'

/** A Spring Data page; `page` is zero-based, as returned by the backend. */
export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface PageParams {
  /** Zero-based page index. */
  page: number
  size: number
}

const pageMetaSchema = z.object({
  size: z.number(),
  number: z.number(),
  totalElements: z.number(),
  totalPages: z.number(),
})

const pageEnvelopeSchema = z.looseObject({
  content: z.array(z.unknown()),
  page: z.unknown().optional(),
})

/**
 * UNVERIFIED against a real response: Spring Data can serialize page metadata
 * either at the root (`totalElements`, ...) or nested under `page`. Both
 * layouts are accepted; anything else is rejected.
 */
export function parsePage<T>(
  data: unknown,
  parseItem: (item: unknown) => T,
): Page<T> {
  const envelope = pageEnvelopeSchema.safeParse(data)
  if (!envelope.success) throw new ApiError('unknown')
  const meta = pageMetaSchema.safeParse(envelope.data.page ?? envelope.data)
  if (!meta.success) throw new ApiError('unknown')
  return {
    content: envelope.data.content.map(parseItem),
    page: meta.data.number,
    size: meta.data.size,
    totalElements: meta.data.totalElements,
    totalPages: meta.data.totalPages,
  }
}
