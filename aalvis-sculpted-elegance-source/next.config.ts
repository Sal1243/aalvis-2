import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
const withNextIntl = createNextIntlPlugin('./i18n/request.ts');
const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  experimental: {cpus: process.env.BUILD_CPUS ? Number(process.env.BUILD_CPUS) : undefined},
  images: {remotePatterns: [{protocol: 'https', hostname: 'cdn.sanity.io'}]},
};
export default withNextIntl(nextConfig);
