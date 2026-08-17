export const ENV = {
  BACKEND_URL: (
    process.env.EXPO_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "https://airy-liberation-dev.up.railway.app"
  ).replace(/\/+$/, ""),
  CRM_API_KEY:
    process.env.EXPO_PUBLIC_CRM_API_KEY ||
    process.env.NEXT_PUBLIC_CRM_API_KEY ||
    process.env.API_KEY ||
    "demo-api-key-for-testing",
};
