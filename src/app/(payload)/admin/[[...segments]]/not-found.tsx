import { redirect } from 'next/navigation'

export default function LegacyAdminNotFoundRedirect(): never {
  redirect('/dashboard')
}
