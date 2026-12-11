/**
 * Precio público de un producto de la tienda.
 *
 * La rebaja (discountPercent) se calcula sobre el precio más alto: el precio
 * local (outPrice) cuando existe. Si el producto no tiene precio local, se usa
 * el precio de venta de la app.
 */
export function resolveProductPricing(product) {
  const appPrice = Number(product?.price) || 0;
  const rawLocalPrice = Number(product?.outPrice) || 0;
  const rawPercent = Number(product?.discountPercent) || 0;
  const percent = Math.min(100, Math.max(0, rawPercent));
  const coming = product?.status === 'coming';
  const referencePrice = rawLocalPrice > appPrice ? rawLocalPrice : appPrice;
  const hasDiscount =
    !coming &&
    percent > 0 &&
    (referencePrice > 0 || appPrice > 0);
  const basePrice = hasDiscount ? referencePrice : appPrice;
  const finalPrice = hasDiscount
    ? Math.max(0, Math.round((basePrice * (100 - percent)) / 100))
    : appPrice;
  const discountAmount = hasDiscount
    ? Math.max(0, basePrice - finalPrice)
    : 0;
  const savings =
    !hasDiscount && referencePrice > appPrice
      ? referencePrice - appPrice
      : 0;
  const savingsPercent =
    !hasDiscount && referencePrice > 0
      ? Math.round((savings / referencePrice) * 100)
      : 0;

  const rawZelle = Number(product?.priceZelle) || 0;
  const zelleRate =
    appPrice > 0 && rawZelle > 0 ? appPrice / rawZelle : 0;
  const finalZelle =
    hasDiscount && zelleRate > 0
      ? Math.ceil(finalPrice / zelleRate)
      : rawZelle;

  return {
    appPrice,
    localPrice: referencePrice,
    percent,
    coming,
    hasDiscount,
    basePrice,
    finalPrice,
    discountAmount,
    savings,
    savingsPercent,
    finalZelle,
  };
}
