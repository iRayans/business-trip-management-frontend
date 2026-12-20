import { z } from 'zod'

// Both fields are required. The password is never trimmed or altered.
// The error message is a fixed marker; the UI maps each field to its approved translation key.
export const loginSchema = z.object({
  username: z.string().refine((value) => value.trim().length > 0),
  password: z.string().min(1),
})

export type LoginFormValues = z.infer<typeof loginSchema>
