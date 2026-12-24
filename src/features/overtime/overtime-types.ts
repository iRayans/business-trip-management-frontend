import type { PageParams } from '@/lib/page'
import type { OvertimeMonth } from '@/features/overtime/overtime-periods'

/** An overtime record: one employee in one Gregorian month and year. */
export interface OvertimeRecord {
  id: string
  employeeId: string
  employeeNumber: string
  employeeName: string
  year: number
  /** 1 (January) to 12 (December). */
  month: OvertimeMonth
}

/** A civilian employee that can receive overtime records. */
export interface EligibleEmployee {
  employeeId: string
  employeeNumber: string
  employeeName: string
}

/** Body of PUT /api/v1/overtime/{id}: one record, one month. */
export interface OvertimeRequest {
  employeeId: string
  year: number
  month: OvertimeMonth
}

/** Body of POST /api/v1/overtime/batch: one employee and year, one or more months. */
export interface OvertimeBatchRequest {
  employeeId: string
  year: number
  months: OvertimeMonth[]
}

/** Filters applied to the PDF export; there is no pagination. */
export interface OvertimeExportParams {
  search?: string
  year?: number
  month?: number
}

export type OvertimePageParams = PageParams & {
  search?: string
  year?: number
  month?: number
}

export type EligibleEmployeePageParams = PageParams & {
  search?: string
}

/** One month of an annual overtime plan. */
export interface OvertimeQuotaMonth {
  month: OvertimeMonth
  allocatedSeats: number
  usedSeats: number
  /** Seats still free to register; the backend is the source of truth. */
  remainingSeats: number
}

/** Annual overtime plan of one Gregorian year; `configured` is false when none exists yet. */
export interface OvertimeQuota {
  year: number
  configured: boolean
  totalSeats: number
  unallocatedSeats: number
  usedSeats: number
  months: OvertimeQuotaMonth[]
}

/** Body of POST /api/v1/overtime/quotas; `allocations` holds twelve integers, January first. */
export interface OvertimeQuotaRequest {
  year: number
  totalSeats: number
  allocations: number[]
}
