/**
 * FluxCast Urban Next.js configuration
 * - Enables Cache Components for opt-in partial prerendering per Next.js 16 guidance
 * - Keeps typed routes during development for safer refactors
 * - Opts into the React Compiler and Turbopack FS caching to exercise the new toolchain
 */
const config = {
  cacheComponents: true,
  reactCompiler: true,
  experimental: {
    typedRoutes: true,
    turbopackFileSystemCacheForDev: true,
  },
};

export default config;
