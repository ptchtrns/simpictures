import { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config) => {
    config.resolve.fallback = {
      "mongodb-client-encryption": false,
      aws4: false,
    };
    config.module.rules.push({
      test: /\.html$/,
      // This is the asset module.
      type: "asset/source",
    });

    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "d857qi8ux23to.cloudfront.net", // pfp
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "d1whumh1lk94b9.cloudfront.net", // banner
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "d1ikoftgz8tdc3.cloudfront.net", // media
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "dsnlhrsdkgpnq.cloudfront.net", // blog
        port: "",
        pathname: "/**",
      },
    ],
  },
  serverExternalPackages: ["pino", "pino-mongodb"],
};

module.exports = nextConfig;
