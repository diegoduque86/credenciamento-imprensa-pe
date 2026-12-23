import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Foto de até 5 MB mais os outros campos do formulário.
  experimental: { serverActions: { bodySizeLimit: "5.5mb" } },
  // Banco embutido de `npm run dev`: só funciona fora do empacotamento.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
