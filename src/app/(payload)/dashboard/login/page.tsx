import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getDashboardSession } from '../_lib/auth'
import { LoginForm } from './LoginForm'

export const dynamic = 'force-dynamic'

export default async function DashboardLoginPage() {
  const session = await getDashboardSession()
  if (session) {
    redirect('/dashboard')
  }

  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({ collection: 'users' })

  return <LoginForm isFirstUser={totalDocs === 0} />
}
