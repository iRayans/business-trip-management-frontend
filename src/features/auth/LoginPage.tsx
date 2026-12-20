import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { CircleAlert, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginRequest } from '@/features/auth/auth-api'
import { useAuth } from '@/features/auth/auth-context'
import { loginSchema, type LoginFormValues } from '@/features/auth/login-schema'
import { ApiError, getErrorMessageKey } from '@/lib/api-error'

// Mixed Arabic/Latin input: keep the field right-aligned in RTL but order its text by content.
const inputClass = '[unicode-bidi:plaintext]'

export function LoginPage() {
  const { t } = useTranslation()
  const { startSession, sessionExpired } = useAuth()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  })

  const login = useMutation({
    mutationFn: async (values: LoginFormValues) => {
      const response = await loginRequest({
        username: values.username.trim(),
        password: values.password,
      })
      // On success the route guard redirects to /dashboard.
      startSession(response.accessToken)
    },
  })

  const errorKey = login.error
    ? login.error instanceof ApiError && login.error.kind === 'unauthorized'
      ? 'auth.invalidCredentials'
      : getErrorMessageKey(login.error)
    : null

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-lg font-semibold">
            {t('app.title')}
          </CardTitle>
          <CardDescription>{t('app.subtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            noValidate
            onSubmit={handleSubmit((values) => login.mutate(values))}
            className="flex flex-col gap-4"
          >
            <div>
              <h1 className="font-semibold">{t('auth.login')}</h1>
              <p className="text-muted-foreground">
                {t('auth.loginDescription')}
              </p>
            </div>

            {errorKey ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-destructive-surface p-3 text-destructive"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p>{t(errorKey)}</p>
              </div>
            ) : sessionExpired ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg bg-warning p-3 text-warning-foreground"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p>{t('auth.sessionExpired')}</p>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-username">{t('auth.username')}</Label>
              <Input
                id="login-username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={t('auth.usernamePlaceholder')}
                aria-invalid={errors.username ? true : undefined}
                aria-describedby={
                  errors.username ? 'login-username-error' : undefined
                }
                className={inputClass}
                {...register('username')}
              />
              {errors.username && (
                <p
                  id="login-username-error"
                  className="text-xs text-destructive"
                >
                  {t('validation.usernameRequired')}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-password">{t('auth.password')}</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder={t('auth.passwordPlaceholder')}
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={
                    errors.password ? 'login-password-error' : undefined
                  }
                  className={`${inputClass} pe-9`}
                  {...register('password')}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="absolute inset-e-1 top-1"
                  aria-pressed={showPassword}
                  aria-label={t(
                    showPassword
                      ? 'actions.hidePassword'
                      : 'actions.showPassword',
                  )}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </Button>
              </div>
              {errors.password && (
                <p
                  id="login-password-error"
                  className="text-xs text-destructive"
                >
                  {t('validation.passwordRequired')}
                </p>
              )}
            </div>

            <Button type="submit" disabled={login.isPending} className="h-9">
              {login.isPending ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden />
                  {t('auth.signingIn')}
                </>
              ) : (
                t('auth.login')
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
