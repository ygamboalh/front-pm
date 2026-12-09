import { resolveStoreImage } from '@/features/tienda-online/api';

/**
 * Normaliza las líneas de un pedido y calcula el descuento de cliente que le
 * corresponde a cada una. Los pedidos nuevos ya guardan `clientDiscount` y
 * `lineTotal`; para los viejos se reparte el descuento total del pedido.
 */
export function buildOrderItemRows(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  const activeItems = items.filter((item) => !item.agotado);
  const hasStoredClient =
    activeItems.length > 0 &&
    activeItems.every(
      (item) =>
        item.clientDiscount !== undefined && item.clientDiscount !== null,
    );
  const grossTotal = activeItems.reduce(
    (sum, item) =>
      sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0,
  );
  const localTotal = activeItems.reduce(
    (sum, item) => sum + (Number(item.localDiscount) || 0),
    0,
  );
  const productTotal = activeItems.reduce(
    (sum, item) =>
      sum +
      (Number(item.discountAmount) || 0) * (Number(item.quantity) || 1),
    0,
  );
  const clientTotal = Math.max(
    0,
    (Number(order.discountAmount) || 0) - localTotal - productTotal,
  );
  let allocated = 0;
  let activeIndex = 0;

  return items.map((item, index) => {
    const baseRow = {
      key: item.productDocumentId || String(index),
      image: resolveStoreImage(item.image),
      name: item.productName || 'Producto',
      category: item.productCategory || '',
      quantity: Number(item.quantity) || 1,
      unitPrice: Number(item.price) || 0,
      productPercent: Number(item.discountPercent) || 0,
    };

    if (item.agotado) {
      return {
        ...baseRow,
        lineTotal: 0,
        local: 0,
        product: 0,
        client: 0,
        discountTotal: 0,
        agotado: true,
      };
    }

    const quantity = baseRow.quantity;
    const unitPrice = baseRow.unitPrice;
    const gross = unitPrice * quantity;
    const local = Number(item.localDiscount) || 0;
    const product = (Number(item.discountAmount) || 0) * quantity;
    const isLast = activeIndex === activeItems.length - 1;
    const client = hasStoredClient
      ? Number(item.clientDiscount) || 0
      : clientTotal <= 0
        ? 0
        : isLast
          ? Math.max(0, clientTotal - allocated)
          : Math.round(
              clientTotal * (grossTotal > 0 ? gross / grossTotal : 0),
            );
    allocated += client;
    activeIndex += 1;

    const lineTotal =
      item.lineTotal === null || item.lineTotal === undefined
        ? Math.max(0, gross - client)
        : Number(item.lineTotal) || 0;

    return {
      ...baseRow,
      lineTotal,
      local,
      product,
      productPercent: baseRow.productPercent,
      client,
      discountTotal: local + product + client,
      agotado: false,
    };
  });
}
