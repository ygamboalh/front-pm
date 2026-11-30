export const ENCARGAR_SHOP_OPTIONS = [
  'Temu',
  'Shein',
  'AliExpress',
  'Amazon',
  'eBay',
  'Walmart',
  'Otro',
];

export const ENCARGAR_CATEGORY_OPTIONS = [
  'Ropa',
  'Tecnología',
  'Belleza',
  'Herramientas',
  'Hogar',
  'Calzado',
  'Teléfonos móviles',
  'Juguetes',
  'Salud',
  'Electrodomésticos',
  'Moda infantil',
  'Joyería',
];

export function resolveShopSelection(shopName) {
  const text = String(shopName ?? '').trim();

  if (!text) {
    return { shopSelect: ENCARGAR_SHOP_OPTIONS[0], customShopName: '' };
  }

  const match = ENCARGAR_SHOP_OPTIONS.find(
    (option) => option.toLowerCase() === text.toLowerCase(),
  );

  if (match && match !== 'Otro') {
    return { shopSelect: match, customShopName: '' };
  }

  if (text.toLowerCase() === 'otro') {
    return { shopSelect: 'Otro', customShopName: '' };
  }

  return { shopSelect: 'Otro', customShopName: text };
}
