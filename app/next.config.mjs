/** @type {import('next').NextConfig} */
const config = {
  webpack: (configuration) => {
    configuration.resolve.extensionAlias = {".js": [".ts", ".tsx", ".js"]};
    return configuration;
  }
};
export default config;
