export const formatUSD = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export const toCents = (dollars: string | number) => Math.round(Number(dollars) * 100);
