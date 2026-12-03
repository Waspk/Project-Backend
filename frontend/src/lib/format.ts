const priceFormat = new Intl.NumberFormat("sv-SE", {
  style: "currency",
  currency: "SEK",
  maximumFractionDigits: 0,
});

export const formatPrice = (price: number) => priceFormat.format(price);
