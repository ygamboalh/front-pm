import {
  TbBattery,
  TbDeviceMobile,
  TbDeviceSpeaker,
  TbDeviceWatch,
  TbHeadphones,
  TbPerfume,
  TbShirt,
  TbShoe,
  TbShoppingBag,
  TbStack2,
  TbTag,
  TbTool,
  TbVolume,
  TbWind,
} from 'react-icons/tb';
import { cn } from '@/shared/lib/cn';

const FALLBACK_ICON = TbTag;

const RULES = [
  { pattern: /zapato|zapatilla|calzado|tenis|sandalia|bota/i, icon: TbShoe },
  { pattern: /reloj/i, icon: TbDeviceWatch },
  { pattern: /bocina|parlante|altavoz/i, icon: TbDeviceSpeaker },
  { pattern: /aud[ií]fono|auricular/i, icon: TbHeadphones },
  { pattern: /amplificador|sonido|audio/i, icon: TbVolume },
  { pattern: /cartera|bolso|mochila|morral/i, icon: TbShoppingBag },
  { pattern: /bater[ií]a|pila|cargador/i, icon: TbBattery },
  { pattern: /ventilador|abanico/i, icon: TbWind },
  { pattern: /m[aá]quina|pelar|herramienta|taladro/i, icon: TbTool },
  { pattern: /perfume|belleza|maquillaje|cosm[eé]tic|crema/i, icon: TbPerfume },
  { pattern: /conjunto|combo|pack|set\b/i, icon: TbStack2 },
  { pattern: /ropa|camisa|pantal[oó]n|vestido|short|falda/i, icon: TbShirt },
  { pattern: /tel[eé]fono|celular|m[oó]vil|smartphone/i, icon: TbDeviceMobile },
];

function getCategoryIcon(category) {
  const value = String(category ?? '').trim();
  if (!value) return FALLBACK_ICON;

  const rule = RULES.find(({ pattern }) => pattern.test(value));
  return rule?.icon ?? FALLBACK_ICON;
}

export default function CategoryIcon({ category, size = 21, className, ...props }) {
  const Icon = getCategoryIcon(category);

  return (
    <Icon
      size={size}
      aria-hidden="true"
      className={cn('shrink-0', className)}
      {...props}
    />
  );
}
