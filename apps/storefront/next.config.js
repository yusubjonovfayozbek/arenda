/** @type {import('next').NextConfig} */

module.exports = {
    distDir: process.env.NEXT_DIST_DIR || '.next',
    cleanDistDir: false,
    ...(process.env.STANDALONE === 'true' ? { output: 'standalone' } : {}),
    eslint: {
        ignoreDuringBuilds: true,
    },
    webpack: (config, { dev }) => {
        if (dev) {
            config.cache = { type: 'memory' }
        }
        return config
    },

    transpilePackages: [
        '@persepolis/mail',
        '@persepolis/oauth',
        '@persepolis/regex',
        '@persepolis/rng',
        '@persepolis/slugify',
        '@persepolis/sms',
        '@persepolis/zarinpal',
    ],
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**',
            },
        ],
    },
    async redirects() {
        return [
            {
                source: '/product',
                destination: '/products',
                permanent: true,
            },
        ]
    },
}
