/** @type {import('next').NextConfig} */
const nextConfig = {
  // Standalone output for Electron packaging
  output: 'standalone',
  
  // LanceDB ist ein Native Module - nur serverseitig nutzen
  experimental: {
    serverComponentsExternalPackages: ['@lancedb/lancedb'],
  },
  
  webpack: (config, { isServer }) => {
    // Native .node Module nur serverseitig laden
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    
    // .node Dateien ignorieren im Client Bundle
    config.module.rules.push({
      test: /\.node$/,
      use: 'ignore-loader',
    });
    
    return config;
  },
};

module.exports = nextConfig;
