import { redirect } from 'next/navigation'

export default function LegacyAdminRedirect(): never {
  redirect('/dashboard')
}
