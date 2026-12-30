import { useMemo } from 'react';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Badge from '@/shared/components/ui/Badge';
import GestorBoard from '../components/GestorBoard';
import { buildGestorSampleProducts } from '../gestorSample';

export default function GestorPreviewPage() {
  const sampleProducts = useMemo(() => buildGestorSampleProducts(), []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Vista gestor"
        description="Vista previa de la pestaña Mi gestoría que verán los usuarios con rol gestor de venta."
        actions={<Badge variant="percent">Datos de ejemplo</Badge>}
      />

      <div className="mx-auto w-full max-w-md">
        <div className="mb-3 flex items-start gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-[11px] leading-snug text-violet-800">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
            <strong className="text-[11px]">ML</strong>
          </span>
          <div>
            <p className="font-semibold">Gestor de ejemplo · María López</p>
            <p className="mt-0.5 text-[10px] text-violet-700">
              Esta vista usa productos, reservas y ventas ficticias para revisar
              el diseño. Prueba los filtros y las tarjetas.
            </p>
          </div>
        </div>

        <GestorBoard
          products={sampleProducts}
          preview
          gestorName="María López · Gestora de ejemplo"
          onReserve={(product) =>
            toast(
              `Vista previa: aquí se abriría la reserva de "${product.description}"`,
            )
          }
          onRelease={(product) =>
            toast(
              `Vista previa: aquí se liberaría la reserva de "${product.description}"`,
            )
          }
        />
      </div>
    </div>
  );
}
