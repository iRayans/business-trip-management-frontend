# Business rules — Business Trip Management System

Handover: 14 December 2026. Confirmed requirements and agreed MVP decisions are distinguished from open implementation policies below.

## Employee management
- Employee number is unique; immutable through current update API (MVP design decision).
- Employee is active by default. Deactivation preserves history; inactive employees cannot receive new assignments.
- Required registration fields: employee number, first name, last name, phone number. Phone input uses exactly ten ASCII digits starting with 05 (local format only). Existing development records may predate validation.
- PUT updates all editable fields including active status. PATCH employee updates deferred.

## Business trips and lifecycle
- Domestic = inside Saudi Arabia; international = outside Saudi Arabia. Both share the annual allowance. Administrator selects type; automated destination validation not implemented.
- Name, destination and type required. Purpose optional.
- Planned start/end dates are independently optional because trips often have unknown duration. If both are supplied, end must be on or after start. Policy for an end-only plan is not explicitly resolved.
- Actual dates are distinct from planned dates. Admin records actual departure and return; frontend should prepopulate today's date but allow edits to record historical events. Actual dates must not be in the future; use Saudi business date consistently when implementing time-sensitive calculations.
- SCHEDULED -> IN_PROGRESS -> COMPLETED, manually. Start requires actual start date; complete requires actual end date on or after actual start date. Same-day trip is valid and consumes one day.
- Early or late actual departure and early completion allowed. Preserve planned dates for comparison; calculate actual consumption from actual dates.
- Only scheduled trips can be edited. Completed trips cannot be edited in MVP.
- Cancellation is deferred. CANCELLED exists in enum/schema; cancelled trips must not consume allowance if supported later. In-progress cancellation policy not implemented.
- Scheduled status automation/cron is deferred.

## Assignment management
- Employee and trip must exist, employee must be active, trip must be SCHEDULED, assignment must be unique.
- Bulk-capable endpoint accepts a set of employee IDs and trip ID; a single employee is a set with one element. All-or-nothing transaction, not partial success.
- Retrieve assigned employees with trip details. Remove only from scheduled trips; missing assignment returns 404. Do not delete employee/trip when removing assignment.
- An employee cannot participate in overlapping trips; cannot begin another trip until previous one finishes. Individual employee dates within a trip are not supported in current model (shared trip dates). Precise scheduling policies for unknown dates remain to be implemented.

## Annual allowance (core)
- 60 calendar days per employee per Gregorian calendar year. January 1 starts a new allowance; no carryover. Gregorian explicitly confirmed after earlier Hijri discussion.
- Include weekends and holidays, count both start and end dates.
- Completed trips only: use actual start and actual end. Scheduled, ongoing and cancelled trips consume zero in the current MVP. Ongoing consumption is deferred.
- Split cross-year durations by calendar year: Dec 27–Jan 5 contributes five days to each year.
- Calculate dynamically from assignments and trip dates using SQL aggregation; no stored balance or annual reset job.
- Remaining allowance = 60 minus consumed days. Negative balances permitted.
- The 60-day allowance is a soft limit. Warn the administrator when assigning an employee with zero or negative remaining allowance, but never block assignments, starts or completion on allowance grounds.
- Use the existing allowance endpoint for frontend warnings initially; year selection for future or unknown trip dates remains to be clarified. Scheduled reservations are deferred and not required for enforcement.

## Pending safety/correctness work (before real use)
- Prevent overlaps including open-ended ongoing trips; decide how to handle unknown scheduled dates and inclusive boundaries.
- Revalidate overlaps on scheduled date changes and actual start; check employee eligibility at start. Empty trip and concurrency policies remain open.
- Verify actual lifecycle dates and historical record handling. Future actual dates and overlapping completed trips were observed in sample data; determine whether deliberately seeded or validation defects.
- Comprehensive tests and data integrity review follow core UI development; no real deployment until safeguards are adequate.

## Overtime — iteration 2
Separate module linked to employees. Requirements unknown: hours vs days, limits, overlap with trips, compensation, reports. Do not implement yet.
