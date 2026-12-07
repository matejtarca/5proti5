/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    rules: {
      // Importing an audio file returns its URL (replaces the old webpack url-loader rule)
      "*.{ogg,mp3,wav,mpeg,mpg}": {
        type: "asset",
      },
    },
  },
};

export default nextConfig;
