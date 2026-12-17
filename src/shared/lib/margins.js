/**
 * Margen de ganancia sobre el precio de venta (no sobre el coste).
 * Ejemplo: cuesta 100 y se vende en 200 → ganancia 100 → margen 50 %.
 */
export function marginPercent(gain, salePrice) {
  const base = Number(salePrice) || 0;
  if (base <= 0) return 0;
  return ((Number(gain) || 0) / base) * 100;
}
