function isoOffset({ days = 0, hours = 0, minutes = 0 } = {}) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(date.getHours() - hours);
  date.setMinutes(date.getMinutes() - minutes);
  return date.toISOString();
}

function futureOffset({ hours = 0 }) {
  const date = new Date();
  date.setHours(date.getHours() + hours);
  return date.toISOString();
}

export function buildGestorSampleProducts() {
  return [
    {
      id: 'gestor-demo-1',
      documentId: 'gestor-demo-1',
      publicCode: 'demo001',
      description: 'Tenis deportivos negros 42',
      category: 'Zapatos de hombre',
      condition: 'Nuevo',
      image: null,
      status: 'Recibido',
      sellPrice: 18000,
      gestorMinPrice: 15000,
      gestorProfit: 3000,
      assignedAt: isoOffset({ days: 2 }),
      reservation: {
        clientDocumentId: 'demo-client-1',
        clientName: 'María López',
        clientPhone: '5354805750',
        reservedAt: isoOffset({ hours: 3 }),
        until: futureOffset({ hours: 18 }),
        active: true,
      },
      sold: null,
    },
    {
      id: 'gestor-demo-2',
      documentId: 'gestor-demo-2',
      publicCode: 'demo002',
      description: 'Reloj inteligente serie 9',
      category: 'Reloj inteligente',
      condition: 'Nuevo en caja',
      image: null,
      status: 'Recibido',
      sellPrice: 15000,
      gestorMinPrice: 12000,
      gestorProfit: 3000,
      assignedAt: isoOffset({ days: 4 }),
      reservation: null,
      sold: null,
    },
    {
      id: 'gestor-demo-3',
      documentId: 'gestor-demo-3',
      publicCode: 'demo003',
      description: 'Cartera de mano color negro',
      category: 'Carteras',
      condition: 'Nuevo',
      image: null,
      status: 'Vendido',
      sellPrice: 12000,
      gestorMinPrice: 9500,
      gestorProfit: 2500,
      assignedAt: isoOffset({ days: 8 }),
      reservation: null,
      sold: {
        date: isoOffset({ hours: 2 }),
        salePrice: 12000,
        businessAmount: 9500,
        profit: 2500,
        clientName: 'Ana Torres',
        clientPhone: '5354789654',
        clientDocumentId: 'demo-client-2',
      },
    },
    {
      id: 'gestor-demo-4',
      documentId: 'gestor-demo-4',
      publicCode: 'demo004',
      description: 'Bocina Bluetooth portátil',
      category: 'Bocinas',
      condition: 'Nuevo',
      image: null,
      status: 'Vendido',
      sellPrice: 20000,
      gestorMinPrice: 16000,
      gestorProfit: 4000,
      assignedAt: isoOffset({ days: 20 }),
      reservation: null,
      sold: {
        date: isoOffset({ days: 6 }),
        salePrice: 20000,
        businessAmount: 16000,
        profit: 4000,
        clientName: 'Carlos Pérez',
        clientPhone: '5356123487',
        clientDocumentId: 'demo-client-3',
      },
    },
    {
      id: 'gestor-demo-5',
      documentId: 'gestor-demo-5',
      publicCode: 'demo005',
      description: 'Ventilador recargable Fx13',
      category: 'Ventilador recargable',
      condition: 'Nuevo',
      image: null,
      status: 'Vendido',
      sellPrice: 19000,
      gestorMinPrice: 15000,
      gestorProfit: 4000,
      assignedAt: isoOffset({ days: 38 }),
      reservation: null,
      sold: {
        date: isoOffset({ days: 35 }),
        salePrice: 19000,
        businessAmount: 15000,
        profit: 4000,
        clientName: 'Diana Medina',
        clientPhone: '5354987612',
        clientDocumentId: 'demo-client-4',
      },
    },
  ];
}
