'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Alert } from '../_components/ui/alert'

export function LoginForm({ isFirstUser }: { isFirstUser: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const endpoint = isFirstUser ? '/api/users/first-register' : '/api/users/login'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })

      const data = (await response.json().catch(() => ({}))) as {
        errors?: Array<{ message?: string }>
        message?: string
      }

      if (!response.ok) {
        const msg = data.errors?.[0]?.message || data.message || 'Invalid email or password.'
        setError(msg)
        setLoading(false)
        return
      }

      toast.success(isFirstUser ? 'Administrator account created' : 'Welcome back')
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Unable to reach the server. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8f9fb] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-lg font-bold text-[#FF6A13] shadow-sm">
            P.
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            {isFirstUser ? 'Create Administrator Account' : 'Pakharsangave Studio CMS'}
          </h1>
          <p className="text-sm text-zinc-500">
            {isFirstUser
              ? 'Set up the first administrator account for this workspace.'
              : 'Sign in to manage website content, media, and 1:1 bookings.'}
          </p>
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              {isFirstUser ? (
                <>
                  <ShieldCheck className="h-4 w-4 text-[#FF6A13]" />
                  First-time Setup
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-zinc-500" />
                  Sign In
                </>
              )}
            </CardTitle>
            <CardDescription>
              {isFirstUser
                ? 'The first account is automatically assigned the Administrator role.'
                : 'Enter the email and password provided by your administrator.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <Alert variant="destructive">{error}</Alert>}

              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email address</Label>
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@pakharsangve.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete={isFirstUser ? 'new-password' : 'current-password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <Button type="submit" variant="brand" className="w-full" disabled={loading}>
                {loading
                  ? isFirstUser
                    ? 'Creating account…'
                    : 'Signing in…'
                  : isFirstUser
                    ? 'Create Administrator Account'
                    : 'Sign in to Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>

        {!isFirstUser && (
          <Alert>
            <p className="font-medium text-zinc-900">Need an account?</p>
            <p className="mt-1 text-xs text-zinc-600">
              There is no public sign-up. Ask your site administrator to create a Manager account
              for you from the Team & Users section.
            </p>
          </Alert>
        )}

        <p className="text-center text-xs text-zinc-400">
          <Link href="/" className="hover:text-zinc-700 underline underline-offset-4">
            ← Return to public website
          </Link>
        </p>
      </div>
    </div>
  )
}
