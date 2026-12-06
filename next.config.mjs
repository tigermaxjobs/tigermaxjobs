/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  // The staff desk is an internal tool: keep it out of search results.
  async headers() {
    return [{ source: '/staff-desk.html', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
};
export default nextConfig;
