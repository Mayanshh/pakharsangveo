import { requireAdminSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { UsersWorkspace, type UserDoc } from './UsersWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireAdminSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'users', limit: 100, sort: '-updatedAt' })

  const users: UserDoc[] = res.docs.map((u) => ({
    id: String(u.id),
    email: u.email,
    role: u.role === 'manager' ? 'manager' : 'admin',
    updatedAt: u.updatedAt,
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Team & Users"
      subtitle="Administrator-only workspace for provisioning manager accounts and roles"
    >
      <UsersWorkspace
        initialUsers={users}
        currentUserId={session.user.id}
        openNewOnMount={params.new === '1'}
      />
    </DashboardShell>
  )
}
