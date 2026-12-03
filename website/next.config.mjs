/** Static export: `npm run build` creates ./out — upload its contents to public_html on the shared hosting. */
const nextConfig = { output: 'export', trailingSlash: true, images: { unoptimized: true } };
export default nextConfig;
