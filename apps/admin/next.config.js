/** @type {import('next').NextConfig} */

module.exports = {
   output: 'standalone',
   eslint: {
      ignoreDuringBuilds: true,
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
}
