import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { SiteSettingsWorkspace, type SiteSettingsData } from './SiteSettingsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardSiteSettingsPage() {
  const session = await requireDashboardSession()
  const settings = await session.payload.findGlobal({ slug: 'site-settings' }).catch(() => ({}))

  return (
    <DashboardShell
      user={session.user}
      title="Site Settings"
      subtitle="Reorder homepage sections, edit hero/about copy, navigation, footer, and SEO"
    >
      <SiteSettingsWorkspace initialSettings={settings as SiteSettingsData} />
    </DashboardShell>
  )
}
