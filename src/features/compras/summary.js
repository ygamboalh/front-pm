/**
 * Calcula el resultado de una compra a partir de los productos vinculados.
 * Se usa el costo guardado en cada producto (totalCost) y las ventas reales
 * registradas al marcarlo como Vendido (soldPrice).
 */
export function summarizeShoppingProducts(products = []) {
  const list = Array.isArray(products) ? products : [];
  let totalCost = 0;
  let recovered = 0;
  let soldCost = 0;
  let remainingCost = 0;
  let remainingValue = 0;
  let soldCount = 0;

  for (const product of list) {
    const cost = Math.round(Number(product?.totalCost) || 0);

    totalCost += cost;

    if (product?.deliveredStatus === 'Vendido') {
      soldCount += 1;
      soldCost += cost;
      recovered += Math.round(Number(product?.soldPrice) || 0);
    } else {
      remainingCost += cost;
      remainingValue += Math.round(Number(product?.sellPrice) || 0);
    }
  }

  const pendingCount = list.length - soldCount;
  const realizedGain = recovered - soldCost;
  const missingToRecover = Math.max(0, totalCost - recovered);
  const recoveredPercent = totalCost > 0 ? (recovered / totalCost) * 100 : 0;
  const realizedMarginPercent =
    recovered > 0 ? (realizedGain / recovered) * 100 : 0;
  const currentResult = recovered - totalCost;
  const projectedRevenue = recovered + remainingValue;
  const projectedGain = projectedRevenue - totalCost;
  const projectedMarginPercent =
    projectedRevenue > 0 ? (projectedGain / projectedRevenue) * 100 : 0;

  return {
    count: list.length,
    soldCount,
    pendingCount,
    totalCost,
    recovered,
    soldCost,
    missingToRecover,
    recoveredPercent,
    realizedGain,
    realizedMarginPercent,
    currentResult,
    remainingCost,
    remainingValue,
    projectedRevenue,
    projectedGain,
    projectedMarginPercent,
  };
}
