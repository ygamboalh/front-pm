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
      ['Pendiente', 'Confirmada'].includes(order.status) &&
      Number(order.discountPercent) > 0,
  );

  const clientDiscount = resolveClientDiscount(user);
  const clientPercent =
    clientDiscount.percent > 0 && !activeDiscountedOrder
      ? clientDiscount.percent
      : 0;

  // 1) Descuento propio de cada producto y ahorro contra el precio local.
  const prepared = items.map((item) => {
    const quantity = Number(item.quantity) || 0;
    const base = Number(item.price) || 0;
    const rawReference = Number(item.referencePrice) || 0;
    const hasReference = rawReference > base && base > 0;
    const reference = hasReference ? rawReference : base;
    const localDiscountUnit = hasReference ? rawReference - base : 0;

    const productPercent = Number(item.discountPercent) || 0;
    const productDiscountUnit = Math.round(
      (base * productPercent) / 100,
    );
    const unitAfterProduct = Math.max(0, base - productDiscountUnit);

    return {
      key: item.key,
      quantity,
      base,
      reference,
      baseLine: reference * quantity,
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

  // 2) Descuento de cliente: se reparte entre las líneas para poder mostrarlo
  // por producto. La última línea ajusta el redondeo para que la suma cuadre
  // exactamente con el descuento calculado sobre el subtotal.
  const clientDiscountAmount = Math.round(
    (subtotal * clientPercent) / 100,
  );
  let allocated = 0;

  const lines = prepared.map((line, index) => {
    const isLast = index === prepared.length - 1;
    const share =
      clientDiscountAmount <= 0
        ? 0
        : isLast
          ? Math.max(0, clientDiscountAmount - allocated)
          : Math.round(
              clientDiscountAmount *
                (subtotal > 0 ? line.grossLine / subtotal : 0),
            );
    allocated += share;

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
  const shipping = Math.max(0, Number(deliveryTax) || 0);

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
    deliveryTax: shipping,
    total: productsTotal + shipping,
    activeDiscountedOrder,
    lines,
  };
}
