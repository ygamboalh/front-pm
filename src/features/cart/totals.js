export function resolveClientDiscount(user) {
  const options = [
    {
      percent: Number(user?.firstDiscount) || 0,
      label: 'Descuento primera compra',
    },
    {
      percent: Number(user?.bronceDiscount) || 0,
      label: 'Descuento Bronce',
    },
    {
      percent: Number(user?.silverDiscount) || 0,
      label: 'Descuento Plata',
    },
    {
      percent: Number(user?.goldDiscount) || 0,
      label: 'Descuento Oro',
    },
  ];

  return options.reduce(
    (best, option) => (option.percent > best.percent ? option : best),
    { percent: 0, label: '' },
  );
}

export function computeCartTotals({
  items = [],
  user = null,
  myOrders = [],
  deliveryTax = 0,
}) {
  const activeDiscountedOrder = (myOrders ?? []).some(
    (order) =>
      ['Pendiente', 'Confirmada', 'En camino'].includes(order.status) &&
      Number(order.discountPercent) > 0,
  );

  const clientDiscount = resolveClientDiscount(user);
  const clientPercent =
    clientDiscount.percent > 0 && !activeDiscountedOrder
      ? clientDiscount.percent
      : 0;

  // La rebaja de un producto se calcula sobre el precio más alto (precio local)
  // y reemplaza cualquier otro descuento en esa línea. Las demás líneas siguen
  // con el tratamiento normal.
  const prepared = items.map((item) => {
    const quantity = Number(item.quantity) || 0;
    const appPrice = Number(item.price) || 0;
    const rawReference = Number(item.referencePrice) || 0;
    const productPercent = Math.min(
      100,
      Math.max(0, Number(item.discountPercent) || 0),
    );
    const referencePrice = rawReference > appPrice ? rawReference : appPrice;
    const hasDiscount = productPercent > 0 && referencePrice > 0;
    const basePrice = hasDiscount ? referencePrice : appPrice;
    const unitAfterProduct = hasDiscount
      ? Math.max(0, Math.round((basePrice * (100 - productPercent)) / 100))
      : appPrice;
    const productDiscountUnit = hasDiscount
      ? Math.max(0, basePrice - unitAfterProduct)
      : 0;
    const hasReference =
      !hasDiscount && referencePrice > appPrice && appPrice > 0;
    const localDiscountUnit = hasReference
      ? referencePrice - appPrice
      : 0;

    return {
      key: item.key,
      quantity,
      base: appPrice,
      reference: referencePrice,
      baseLine: referencePrice * quantity,
      hasDiscount,
      localDiscountUnit,
      localDiscount: localDiscountUnit * quantity,
      productPercent,
      productDiscountUnit,
      unitAfterProduct,
      grossLine: unitAfterProduct * quantity,
      productDiscount: productDiscountUnit * quantity,
    };
  });

  const baseTotal = prepared.reduce((sum, line) => sum + line.baseLine, 0);
  const subtotal = prepared.reduce((sum, line) => sum + line.grossLine, 0);
  const productDiscount = prepared.reduce(
    (sum, line) => sum + line.productDiscount,
    0,
  );
  const localDiscount = prepared.reduce(
    (sum, line) => sum + line.localDiscount,
    0,
  );

  // El descuento de cliente solo aplica a las líneas sin rebaja de producto.
  const eligibleSubtotal = prepared.reduce(
    (sum, line) => (line.hasDiscount ? sum : sum + line.grossLine),
    0,
  );
  const clientDiscountAmount = Math.round(
    (eligibleSubtotal * clientPercent) / 100,
  );
  const eligibleIndexes = prepared
    .map((line, index) => (line.hasDiscount ? -1 : index))
    .filter((index) => index >= 0);
  const lastEligibleIndex = eligibleIndexes[eligibleIndexes.length - 1];
  let allocated = 0;

  const lines = prepared.map((line, index) => {
    let share = 0;

    if (clientDiscountAmount > 0 && !line.hasDiscount) {
      share =
        index === lastEligibleIndex
          ? Math.max(0, clientDiscountAmount - allocated)
          : Math.round(
              clientDiscountAmount *
                (eligibleSubtotal > 0 ? line.grossLine / eligibleSubtotal : 0),
            );
      allocated += share;
    }

    const lineTotal = Math.max(0, line.grossLine - share);
    const lineDiscount =
      line.localDiscount + line.productDiscount + share;
    const effectivePercent =
      line.baseLine > 0
        ? Math.round((lineDiscount / line.baseLine) * 1000) / 10
        : 0;

    return {
      ...line,
      clientDiscount: share,
      lineTotal,
      lineDiscount,
      effectivePercent,
    };
  });

  const productsTotal = Math.max(0, subtotal - clientDiscountAmount);
  const discountTotal =
    localDiscount + productDiscount + clientDiscountAmount;
  const requiresShipping = items.some((item) => !item.freeShipping);
  const shipping = requiresShipping
    ? Math.max(0, Number(deliveryTax) || 0)
    : 0;

  return {
    baseTotal,
    subtotal,
    localDiscount,
    productDiscount,
    clientPercent,
    clientLabel: clientDiscount.label,
    clientDiscountAmount,
    discountTotal,
    productsTotal,
    requiresShipping,
    deliveryTax: shipping,
    total: productsTotal + shipping,
    activeDiscountedOrder,
    lines,
  };
}
