import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Blogs } from './collections/Blogs'
import { Services } from './collections/Services'
import { Products } from './collections/Products'
import { CaseStudies } from './collections/CaseStudies'
import { FreeResources } from './collections/FreeResources'
import { Testimonials } from './collections/Testimonials'
import { IndustryUpdates } from './collections/Updates'
import { FAQs } from './collections/FAQs'
import { OneOnOneSessions } from './collections/OneOnOneSessions'
import { OneOnOneBookings } from './collections/OneOnOneBookings'
import { Pages } from './collections/Pages'
import { SiteSettings } from './globals/SiteSettings'
import { BookingSettings } from './globals/BookingSettings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      afterLogin: ['/app/(payload)/admin/ManagerLoginHelp#ManagerLoginHelp'],
      views: {
        dashboard: {
          Component: '/app/(payload)/admin/ManagerDashboard#ManagerDashboard',
        },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Blogs, Services, Products, CaseStudies, FreeResources, Testimonials, IndustryUpdates, FAQs, OneOnOneSessions, OneOnOneBookings, Pages],
  globals: [SiteSettings, BookingSettings],
  routes: {
    admin: '/dashboard',
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
  sharp,
  plugins: [],
})
