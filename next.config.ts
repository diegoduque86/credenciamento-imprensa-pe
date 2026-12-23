import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Banco embutido de `npm run dev`: só funciona fora do empacotamento.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
