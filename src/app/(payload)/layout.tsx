import type { Metadata } from 'next'
import React from 'react'
import { Toaster } from 'sonner'
import './dashboard/dashboard.css'

export const metadata: Metadata = {
  title: 'Pakharsangave Studio CMS',
  description: 'Custom content and operations workspace',
}

export default function PayloadWorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="cms-dashboard min-h-screen bg-[#f8f9fb] text-zinc-950 antialiased selection:bg-orange-500/20 selection:text-zinc-950">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
