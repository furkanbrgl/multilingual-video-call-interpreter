/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // true for production
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };
    return config;
  },
};

module.exports = nextConfig;

//English Speaker
//http://localhost:3000/room/demo-room?o=en&a=tr&b=en&aidA=b46fefa1-75fa-4726-a195-31d9f682842d&aidB=d4d6d6a-6530-48df-8580-bbc939072b20
//http://localhost:3000/room/demo-room?o=en&a=tr&b=en&aidA=<UUID_A>&aidB=<UUID_B>
//https://treaty-portland-bennett-vocational.trycloudflare.com/room/demo-room?o=en&a=es&b=tr&aidA=b46fefa1-75fa-4726-a195-31d9f682842d&aidB=d4d6d6a-6530-48df-8580-bbc939072b20

//Turkish Speaker
//http://localhost:3000/room/demo-room?o=tr&a=en&b=tr&aidA=b46fefa1-75fa-4726-a195-31d9f682842d&aidB=d4d6d6a-6530-48df-8580-bbc939072b20
//http://localhost:3000/room/demo-room?o=tr&a=en&b=tr&aidA=<UUID_A>&aidB=<UUID_B>
//https://treaty-portland-bennett-vocational.trycloudflare.com/room/demo-room?o=tr&a=en&b=tr&aidA=b46fefa1-75fa-4726-a195-31d9f682842d&aidB=d4d6d6a-6530-48df-8580-bbc939072b20
