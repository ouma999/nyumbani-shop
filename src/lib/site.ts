export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const shippingConfig = () => ({
  standard: Number(process.env.SHIPPING_STANDARD_CENTS ?? 899),
  express: Number(process.env.SHIPPING_EXPRESS_CENTS ?? 1999),
  freeOver: Number(process.env.FREE_SHIPPING_OVER_CENTS ?? 7500),
});
