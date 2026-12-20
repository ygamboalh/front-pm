import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { useUpdateClient } from '../hooks';

const CATEGORY_OPTIONS = ['Registrado', 'Bronce', 'Plata', 'Oro'];

function getDefaults(client) {
  return {
    clientName: client?.name || client?.clientName || '',
    email: client?.email || '',
    clientPhoneNumber: client?.phone || client?.clientPhoneNumber || '',
    clientCategory: client?.category || client?.clientCategory || 'Registrado',
    earnedPoints: String(client?.earnedPoints ?? 0),
    firstDiscount: String(client?.firstDiscount ?? 0),
    bronceDiscount: String(client?.bronceDiscount ?? 0),
    silverDiscount: String(client?.silverDiscount ?? 0),
    goldDiscount: String(client?.goldDiscount ?? 0),
    blocked: Boolean(client?.blocked),
    confirmed: Boolean(client?.confirmed),
  };
}

function validate(form) {
  const errors = {};
  const name = form.clientName.trim();
  const email = form.email.trim();
  const phone = form.clientPhoneNumber.replace(/\D/g, '');

  if (name.length < 2) {
    errors.clientName = 'Escribe el nombre completo';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Escribe un correo válido';
  }

  if (phone.length < 6) {
    errors.clientPhoneNumber = 'Escribe un teléfono válido';
  }

  const points = Number(form.earnedPoints);
  if (!Number.isInteger(points) || points < 0) {
    errors.earnedPoints = 'Escribe un número entero mayor o igual a 0';
  }

  for (const field of [
    'firstDiscount',
    'bronceDiscount',
    'silverDiscount',
    'goldDiscount',
  ]) {
    const value = Number(form[field]);
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      errors[field] = 'Porcentaje entre 0 y 100';
    }
  }

  return errors;
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-canvas/30 px-3 py-2.5">
      <span className="min-w-0">
        <span className="block text-xs font-medium text-ink-soft">{label}</span>
        {hint ? (
          <span className="mt-0.5 block text-[10px] leading-tight text-ink-muted">
            {hint}
          </span>
        ) : null}
      </span>
      <span className="relative inline-flex h-5 w-9 shrink-0 items-center">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="h-5 w-9 rounded-full bg-surface-hover ring-1 ring-inset ring-line transition peer-checked:bg-brand-500/30 peer-checked:ring-brand-500/50" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-ink-faint transition peer-checked:translate-x-4 peer-checked:bg-brand-300" />
      </span>
    </label>
  );
}

export default function ClientFormModal({ open, onClose, client }) {
  const updateClient = useUpdateClient();
  const [form, setForm] = useState(() => getDefaults(client));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(getDefaults(client));
      setErrors({});
      setApiError('');
    }
  }, [open, client]);

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setApiError('');
  };

  const categoryOptions = [
    ...(form.clientCategory && !CATEGORY_OPTIONS.includes(form.clientCategory)
      ? [{ value: form.clientCategory, label: form.clientCategory }]
      : []),
    ...CATEGORY_OPTIONS.map((value) => ({ value, label: value })),
  ];

  const saving = updateClient.isPending;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!client?.documentId) return;

    const nextErrors = validate(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await updateClient.mutateAsync({
        documentId: client.documentId,
        values: {
          clientName: form.clientName.trim(),
          email: form.email.trim().toLowerCase(),
          clientPhoneNumber: form.clientPhoneNumber.trim(),
          clientCategory: form.clientCategory || 'Registrado',
          earnedPoints: Number(form.earnedPoints) || 0,
          firstDiscount: Number(form.firstDiscount) || 0,
          bronceDiscount: Number(form.bronceDiscount) || 0,
          silverDiscount: Number(form.silverDiscount) || 0,
          goldDiscount: Number(form.goldDiscount) || 0,
          blocked: Boolean(form.blocked),
          confirmed: Boolean(form.confirmed),
        },
      });
      toast.success('Cliente actualizado');
      onClose();
    } catch (error) {
      const message = getApiErrorMessage(error, 'No se pudo actualizar el cliente');
      setApiError(message);
      toast.error(message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title="Editar cliente"
      description={client?.name || client?.email || 'Datos del cliente'}
      size="lg"
      closeOnBackdrop={!saving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="client-edit-form" loading={saving}>
            Guardar cambios
          </Button>
        </>
      }
    >
      <form
        id="client-edit-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        {apiError ? (
          <p className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
            {apiError}
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Nombre completo"
              value={form.clientName}
              onChange={(event) => setField('clientName', event.target.value)}
              error={errors.clientName}
            />
          </div>
          <Input
            label="Correo electrónico"
            type="email"
            value={form.email}
            onChange={(event) => setField('email', event.target.value)}
            error={errors.email}
          />
          <Input
            label="Teléfono"
            inputMode="tel"
            value={form.clientPhoneNumber}
            onChange={(event) =>
              setField('clientPhoneNumber', event.target.value)
            }
            error={errors.clientPhoneNumber}
          />
          <Select
            label="Categoría"
            options={categoryOptions}
            value={form.clientCategory}
            onChange={(event) => setField('clientCategory', event.target.value)}
          />
          <Input
            label="Puntos acumulados"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={form.earnedPoints}
            onChange={(event) => setField('earnedPoints', event.target.value)}
            error={errors.earnedPoints}
          />
        </div>

        <section className="rounded-xl border border-line bg-canvas/30 p-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
            Descuentos disponibles (%)
          </h3>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Input
              label="Bienvenida"
              type="number"
              inputMode="numeric"
              min="0"
              max="100"
              step="1"
              value={form.firstDiscount}
              onChange={(event) =>
                setField('firstDiscount', event.target.value)
              }
              error={errors.firstDiscount}
            />
            <Input
              label="Bronce"
              type="number"
              inputMode="numeric"
              min="0"
              max="100"
              step="1"
              value={form.bronceDiscount}
              onChange={(event) =>
                setField('bronceDiscount', event.target.value)
              }
              error={errors.bronceDiscount}
            />
            <Input
              label="Plata"
              type="number"
              inputMode="numeric"
              min="0"
              max="100"
              step="1"
              value={form.silverDiscount}
              onChange={(event) =>
                setField('silverDiscount', event.target.value)
              }
              error={errors.silverDiscount}
            />
            <Input
              label="Oro"
              type="number"
              inputMode="numeric"
              min="0"
              max="100"
              step="1"
              value={form.goldDiscount}
              onChange={(event) => setField('goldDiscount', event.target.value)}
              error={errors.goldDiscount}
            />
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            label="Cuenta confirmada"
            hint="El cliente puede iniciar sesión con normalidad."
            checked={form.confirmed}
            onChange={(value) => setField('confirmed', value)}
          />
          <Toggle
            label="Cuenta bloqueada"
            hint="Si se activa, el cliente no podrá iniciar sesión."
            checked={form.blocked}
            onChange={(value) => setField('blocked', value)}
          />
        </div>
      </form>
    </Modal>
  );
}
