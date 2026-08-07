import { NextConfig } from 'next';
import createMDX from '@next/mdx';

const nextConfig: NextConfig = {
  transpilePackages: ['@simpictures/db', '@simpictures/shared'],
  pageExtensions: ['md', 'mdx', 'ts', 'tsx'],
  webpack: (config) => {
    config.resolve.fallback = {
      'mongodb-client-encryption': false,
      aws4: false,
    };
    config.module.rules.push({
      test: /\.html$/,
      // This is the asset module.
      type: 'asset/source',
    });

    return config;
  },
  turbopack: {
    rules: {
      '*.html': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
    },
  },
  async redirects() {
    return [
      {
        source: '/docs',
        destination: '/docs/about',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'app.simpictures.com',
          },
        ],
        destination: 'https://simpictures.com/:path*',
        permanent: true,
      },
    ];
  },
  images: {
    unoptimized: true,
    deviceSizes: [640, 1080, 1920, 3840],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'd857qi8ux23to.cloudfront.net', // pfp (to be deprecated)
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'd1whumh1lk94b9.cloudfront.net', // banner (to be deprecated)
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'd1ikoftgz8tdc3.cloudfront.net', // media (to be deprecated)
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'dsnlhrsdkgpnq.cloudfront.net', // blog (to be deprecated)
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.simpictures.com', // cdn
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'vatsim-my.nyc3.digitaloceanspaces.com', // vatsim event images
        port: '',
        pathname: '/events/**',
      },
    ],
  },
  cacheComponents: true,
  cacheLife: {
    integration: {
      stale: 1210, // 20 minutes 10 seconds
      revalidate: 1230, // 20 minutes 30 seconds
      expire: 1860, // 31 minutes
    },
  },
  partialPrefetching: true,
};

const withMDX = createMDX({
  // Add markdown plugins here, as desired
  // components: useMDXComponents(),
  options: {
    remarkPlugins: ['remark-gfm'],
    rehypePlugins: ['rehype-slug'],
  },
});

export default withMDX(nextConfig);
