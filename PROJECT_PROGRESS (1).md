# Project progress and continuation

Handover: 14 December 2026. Status reflects user-reported progress and code/screenshots in the conversation, not a fresh repository audit.

## Completed / implemented
- [x] Spring project setup, Git repository (dev branch in initial screenshot), PostgreSQL/Docker Compose, profiles, Flyway, MapStruct, auditing.
- [x] ERD, entities, initial migrations, composite assignment PK migration.
- [x] Employee registration, retrieval by ID, paginated list, PUT update including activation/deactivation, custom exceptions and structured validation errors.
- [x] Business trip creation, retrieval by ID/list, scheduled trip update, optional purpose/planned dates, actual dates, manual start/complete, status and date validation. Final lifecycle controller validation corrections were recommended; verify exact final code.
- [x] Single/bulk assignment with existence, active, scheduled-status and duplicate checks; transactional all-or-nothing implementation. Bulk rollback test not independently confirmed.
- [x] Retrieve assigned employees with trip details via JPQL and MapStruct; mapper fix uses explicit source mapping and existing mappers.
- [x] Remove employee from scheduled trip; missing assignment exception implemented; 404 response not independently verified.

## API inventory (as last shown/discussed)
- POST /api/v1/employees; GET /api/v1/employees; GET /api/v1/employees/{empId}; PUT /api/v1/employees/{empId}.
- POST /api/v1/trips; GET /api/v1/trips; GET /api/v1/trips/{id}; PUT /api/v1/trips/{id}.
- PATCH trip start and complete: last shown /api/v1/trips/start-trip/{id} and /api/v1/trips/complete-trip/{id}; recommended /{id}/start and /{id}/complete, final naming unverified. Request contains actualStartDate or actualEndDate. No response body; 204 recommended, 200 last shown.
- POST /api/v1/assignments: businessTripId and employeeIds set; 201.
- GET /api/v1/assignments/{tripId}/employees: EmployeesAssignedToTripDto containing businessTripResponseDto and employees.
- DELETE removal: proposed /api/v1/assignments/{tripId}/employees/{employeeId}; verify actual mapping.

## US-008 and US-009 — Implemented
- Annual allowance: native SQL SUM/COALESCE, inclusive completed-trip dates clipped to Gregorian year using LEAST/GREATEST. Employee existence validated. Remaining = 60 minus consumed days. Current year defaults to Asia/Riyadh.
- GET /api/v1/employees/{employeeId}/allowance?year=2026 (year optional). Explicit year and omitted year manually verified; zero trips, 404, negative and cross-year edge cases pending.
- GET /api/v1/employees/{employeeId}/trips with Pageable, Page.map and nested pagination metadata. Retrieval and page size manually verified; multi-page, empty and 404 tests pending; sort field not confirmed.
- Allowance is informational; warning only, never block assignments. Ongoing consumption and scheduled reservations deferred.

## US-017 — Authentication and authorization (MVP complete, user-reported)
- Initial admin provisioning, BCrypt, database-backed UserDetailsService, username/password authentication.
- RSA keys, JWT issuance and signature verification, stateless security filter chain, ADMIN authorization, issuer/audience validation configured.
- Structured login errors; incorrect credentials, tampered and expired tokens rejected in reported manual tests.
- No Keycloak. Final repository and exact auth API contract not independently inspected.

## CURRENT TASK — Frontend development
- Core backend MVP implemented; select frontend stack and begin login and authenticated API integration, then employee, trip, assignment, allowance and history screens.
- Use synthetic data. Confirm token handling, logout, CORS if applicable, and production HTTPS before deployment.

## Preserved backlog (revisit as UI needs become clear)
- Non-blocking allowance warnings using existing allowance endpoint initially.
- Overlap validation, open-ended trip policies, lifecycle and data integrity review.
- Cancellation, advanced employee/trip filters, employee allowance overview and dashboard statistics.
- Comprehensive unit/integration tests and acceptance testing before real use.
- Local/internal deployment with employer approval and safeguards.
- Iteration 2: overtime; ongoing consumption, scheduled reservations, automation and notifications remain deferred (scope to revisit).

## Frontend progress (user-reported; static checks run after each task)
- [x] Tasks 01–09: tooling, Arabic localization, theme, layout/routing, JWT authentication, employees, trips, assignments with non-blocking allowance warnings, employee details with annual allowance and trip history.
- [x] Task 10 — Dashboard summary: implemented. Uses GET /api/v1/dashboard/summary (year omitted, so the backend's Asia/Riyadh default applies). Shows total/active/inactive employees, scheduled/ongoing/completed trips with the approved note, and exhausted/exceeded allowance counts. Basic manual integration testing PASSED against the real backend (28 employees, 27 active, 1 inactive; 5 scheduled, 2 ongoing, 15 completed trips; 2 exhausted, 3 exceeded; both warning colors rendered). Backend default-year, explicit-year and invalid-year behavior also reported as passed.
- Not included in Task 10 (deferred): year selector, charts, recent trips, filtering, additional cache invalidation.
- [x] Task 11 — Annual allowance overview (`/allowances`): implemented and closed for the MVP. Uses GET /api/v1/employees/allowances?year=&page=&size= (active and inactive employees). Columns: employee number, full name, status, consumed days, remaining days (the fixed 60-day limit is explained in the page description, so the annual allowance column was removed from the table; the API contract, types and schema still include `annualAllowance`). The `isActive` field is verified in the backend Postman response. Basic manual integration testing passed (user-reported, 28-employee synthetic dataset).
- Not included in Task 11 (deferred): advanced filtering, sorting by remaining allowance, export, charts, links from rows to employee details.


## Frontend testing backlog (not yet verified)
- Allowance overview (Task 11): pagination boundaries and `?page=` past the end, cross-year results, zero-consumption and negative balances, rapid year switching, error/retry, 401/403 handling, responsive RTL layout, cache refresh after trip completion. Advanced filtering, sorting by remaining allowance and export remain future stories.

- Dashboard: error/retry state, 403 (non-ADMIN) and 401 (expired token) handling, responsive RTL layout at 1440/768/390 px, console check for missing translation keys, refresh after trip/employee changes.
- Task 08/09: real-backend integration results are not recorded here; remaining items from the Task 09 manual checklist (rapid year switching, independent allowance/history failures, cache invalidation after trip completion, authentication expiry) should be recorded when run.
- Comprehensive automated tests and acceptance testing before real use.


## Start a new chat
Read PROJECT_CONTEXT.md, BUSINESS_RULES.md and PROJECT_PROGRESS.md. Core backend and authentication MVP are implemented. Continue with frontend planning and integration, one task at a time. Preserve the backend backlog; do not enforce the allowance as a hard limit. Distinguish reported tests from unverified behavior.
