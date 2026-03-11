const isProduction = process.env.NEXT_PUBLIC_NODE_ENV === "production";

module.exports = {
  NODE_ENV_IS_PRODUCTION: isProduction,
  SITE_URL: isProduction ? process.env.NEXT_PUBLIC_LIVE_SITE_URL : process.env.NEXT_PUBLIC_SITE_URL,
  DB_URI: isProduction ? process.env.DB_URI_LIVE : process.env.DB_URI,
  API: isProduction ? process.env.NEXT_PUBLIC_API_LIVE : process.env.NEXT_PUBLIC_API,
  NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
};