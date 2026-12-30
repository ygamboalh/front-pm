import { useMemo, useState } from 'react';
import { TbSearch, TbUserCheck } from 'react-icons/tb';
import Input from '@/shared/components/ui/Input';
import { cn } from '@/shared/lib/cn';

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function ClientAssociationFields({
  clients = [],
  value,
  onChange,
  variant = 'dark',
  showSearch = true,
}) {
  const [search, setSearch] = useState('');
  const isLight = variant === 'light';

  const options = useMemo(() => {
    const term = normalize(search);
    if (term.length < 2) return [];
    const digits = term.replace(/\D/g, '');
    return clients
      .filter((client) => {
        const name = normalize(client.name);
        const email = normalize(client.email);
        const phone = normalize(client.phone);
        const phoneDigits = phone.replace(/\D/g, '');
        return (
          name.includes(term) ||
          email.includes(term) ||
          (digits.length >= 2 && phoneDigits.includes(digits))
        );
      })
      .slice(0, 5);
  }, [clients, search]);

  const selectClient = (client) => {
    onChange({
      clientDocumentId: client.documentId || client.id || '',
      clientName: client.name || '',
      clientPhone: client.phone || '',
    });
    setSearch('');
  };

  return (
    <div className="space-y-2.5">
      {showSearch ? (
        <div className="space-y-1.5">
          <Input
            label="Buscar cliente registrado"
            variant={variant}
            icon={TbSearch}
            iconSize={17}
            placeholder="Nombre o teléfono (opcional)"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search.trim().length >= 2 ? (
            <div
              className={cn(
                'overflow-hidden rounded-xl border shadow-sm',
                isLight
                  ? 'border-store-line bg-store-surface'
                  : 'border-line bg-surface-raised',
              )}
            >
              {options.length === 0 ? (
                <p
                  className={cn(
                    'px-3 py-2 text-[11px]',
                    isLight ? 'text-store-ink-muted' : 'text-ink-muted',
                  )}
                >
                  Sin coincidencias. Puedes escribir nombre y teléfono abajo.
                </p>
              ) : (
                options.map((client) => (
                  <button
                    key={client.documentId || client.id}
                    type="button"
                    onClick={() => selectClient(client)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-xs last:border-b-0 transition',
                      isLight
                        ? 'border-store-line hover:bg-store-soft'
                        : 'border-line hover:bg-surface-hover',
                    )}
                  >
                    <span className="truncate font-semibold">
                      {client.name || 'Cliente'}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 text-[10px] tabular-nums',
                        isLight ? 'text-store-ink-muted' : 'text-ink-muted',
                      )}
                    >
                      {client.phone || 'Sin teléfono'}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {value.clientDocumentId ? (
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl px-3 py-2 text-[10px] font-medium',
            isLight
              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200'
              : 'bg-gain/10 text-gain ring-1 ring-inset ring-gain/25',
          )}
        >
          <TbUserCheck size={15} aria-hidden="true" />
          Cliente asociado
        </div>
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Input
          label="Nombre del cliente"
          variant={variant}
          type="text"
          placeholder="Nombre y apellidos"
          value={value.clientName}
          onChange={(event) =>
            onChange({
              clientDocumentId: '',
              clientName: event.target.value,
            })
          }
        />
        <Input
          label="Teléfono del cliente"
          variant={variant}
          type="tel"
          inputMode="tel"
          placeholder="Opcional"
          value={value.clientPhone}
          onChange={(event) =>
            onChange({
              clientDocumentId: '',
              clientPhone: event.target.value,
            })
          }
        />
      </div>
    </div>
  );
}
