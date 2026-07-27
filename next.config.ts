import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This project sits inside a larger workspace that has its own lockfile, so
  // Next.js would otherwise infer the wrong root — which breaks the React
  // client manifest. Pin it to THIS folder. `import.meta.dirname` is the
  // directory of this config file, so it's correct no matter which directory
  // `npm run dev` was invoked from.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
