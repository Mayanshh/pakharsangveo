import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        pathname: '/images/**',
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pixabay.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.pixabay.com',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
    rules: {
      '**/globals.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
      '**/dashboard.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async rewrites() {
    return {
      afterFiles: [
        { source: '/', destination: '/src/app' },
        { source: '/blog/:path*', destination: '/src/app/blog/:path*' },
        { source: '/case-studies/:path*', destination: '/src/app/case-studies/:path*' },
        { source: '/learn/:path*', destination: '/src/app/learn/:path*' },
        { source: '/learn-performance-marketing', destination: '/src/app/learn-performance-marketing' },
        { source: '/one-on-one-session', destination: '/src/app/one-on-one-session' },
        { source: '/marketing-calculators', destination: '/src/app/marketing-calculators' },
        { source: '/about', destination: '/src/app/about' },
        { source: '/services/:path*', destination: '/src/app/services/:path*' },
        { source: '/testimonials', destination: '/src/app/testimonials' },
        { source: '/updates/:path*', destination: '/src/app/updates/:path*' },
      ],
    }
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
