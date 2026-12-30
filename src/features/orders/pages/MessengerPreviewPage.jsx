import { useMemo } from 'react';
import toast from 'react-hot-toast';
import PageHeader from '@/shared/components/ui/PageHeader';
import Badge from '@/shared/components/ui/Badge';
import MessengerOrdersBoard from '../components/MessengerOrdersBoard';
import { buildMessengerSampleOrders } from '../messengerSample';

export default function MessengerPreviewPage() {
  const sampleOrders = useMemo(() => buildMessengerSampleOrders(), []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operaciones"
        title="Vista mensajero"
        description="Vista previa de la pestaña Pedidos que verán los usuarios con rol mensajero."
        actions={<Badge variant="percent">Datos de ejemplo</Badge>}
      />

      <div className="mx-auto w-full max-w-md">
        <div className="mb-3 flex items-start gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-[11px] leading-snug text-violet-800">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white">
            <strong className="text-[11px]">LM</strong>
          </span>
          <div>
            <p className="font-semibold">Mensajero de ejemplo · Luis Manuel</p>
            <p className="mt-0.5 text-[10px] text-violet-700">
              Esta vista usa pedidos, clientes y ganancias ficticias para revisar
              el diseño. Prueba los filtros y el historial.
            </p>
          </div>
        </div>

        <MessengerOrdersBoard
          orders={sampleOrders}
          preview
          onDeliver={(order) =>
            toast(
              `Vista previa: aquí se marcaría como entregada el pedido ${order.code}`,
            )
          }
        />
      </div>
    </div>
  );
}
