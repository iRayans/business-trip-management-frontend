import { createBrowserRouter, Navigate } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { AppLayout } from '@/components/layout/AppLayout'
import { AllowanceOverviewPage } from '@/features/allowances/AllowanceOverviewPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { ProtectedRoute, PublicOnlyRoute } from '@/features/auth/route-guards'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { EmployeeDetailsPage } from '@/features/employees/EmployeeDetailsPage'
import { EmployeesPage } from '@/features/employees/EmployeesPage'
import { LeavesPage } from '@/features/leaves/LeavesPage'
import { OvertimePage } from '@/features/overtime/OvertimePage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { TripDetailsPage } from '@/features/trips/TripDetailsPage'
import { TripsPage } from '@/features/trips/TripsPage'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  // Outside the application shell; authenticated users are redirected away.
  {
    element: <PublicOnlyRoute />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/employees', element: <EmployeesPage /> },
          {
            path: '/employees/:employeeId',
            element: <EmployeeDetailsPage />,
          },
          { path: '/trips', element: <TripsPage /> },
          { path: '/trips/:tripId', element: <TripDetailsPage /> },
          { path: '/overtime', element: <OvertimePage /> },
          { path: '/leaves', element: <LeavesPage /> },
          { path: '/allowances', element: <AllowanceOverviewPage /> },
          { path: '/reports', element: <ReportsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
