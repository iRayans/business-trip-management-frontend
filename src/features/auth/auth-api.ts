import { z } from 'zod'
import { apiRequest } from '@/lib/api-client'
import { ApiError } from '@/lib/api-error'

export interface LoginRequest {
  username: string
  password: string
}

const loginResponseSchema = z.object({
  accessToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
})

export type LoginResponse = z.infer<typeof loginResponseSchema>

/** POST /api/v1/auth/login. The call is unauthenticated, so a 401 here never ends a session. */
export async function loginRequest(
  credentials: LoginRequest,
): Promise<LoginResponse> {
  const data = await apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: credentials,
    auth: false,
  })
  const parsed = loginResponseSchema.safeParse(data)
  if (!parsed.success) throw new ApiError('unknown')
  return parsed.data
}
