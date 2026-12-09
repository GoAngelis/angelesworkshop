import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  async redirects() {
    // Παλιό link του email εγγραφής
    return [{ source: "/success", destination: "/checkout/success", permanent: false }];
  },
};

export default withNextIntl(nextConfig);
