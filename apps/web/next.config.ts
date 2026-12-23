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
        source: '/find',
        destination: '/find/members',
        permanent: false,
      },
      {
        source: '/database/addons/:tab(types|flightsims)',
        destination: '/data/addons',
        permanent: false,
      },
      {
        source: '/database/:path*',
        destination: '/data/:path*',
        permanent: false,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'app.simpictures.com',
          },
        ],
        destination: 'https://www.simpictures.com/:path*',
        permanent: true,
      },
    ];
  },
  images: {
    deviceSizes: [640, 1080, 1920, 3840],
    qualities: [20, 75, 90, 100],
    remotePatterns: [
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
    metar: {
      stale: 300, // 5 minutes
      revalidate: 600, // 10 minutes
      expire: 1800, // 30 minutes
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
