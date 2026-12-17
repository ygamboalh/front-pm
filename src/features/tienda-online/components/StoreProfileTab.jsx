import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  TbCamera,
  TbCheck,
  TbCopy,
  TbDownload,
  TbGift,
  TbShoppingBag,
  TbStar,
  TbTrash,
  TbUserCircle,
} from 'react-icons/tb';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import Card from '@/shared/components/ui/Card';
import Input from '@/shared/components/ui/Input';
import { resolveMediaThumbnail } from '@/shared/api/media';
import { queryKeys } from '@/shared/api/queryKeys';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { useAppInfo } from '@/shared/hooks/useAppInfo';
import { formatDate, formatNumber, getInitials } from '@/shared/lib/formatters';
import { useAuthStore } from '@/features/auth/store/authStore';
import StoreProfileRequests from './StoreProfileRequests';
import { updateStoreProfile } from '../api';

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Escribe tu nombre completo')
    .max(80, 'Máximo 80 caracteres'),
  email: z
    .string()
    .trim()
    .min(3, 'Escribe un correo')
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Escribe un correo con formato válido'),
  phone: z
    .string()
    .trim()
    .min(6, 'Escribe tu teléfono')
    .regex(/^[0-9+\s()-]+$/, 'Solo números, espacios y el signo +'),
});

function DataRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-[11px] text-store-ink-muted">{label}</dt>
      <dd
        className={`max-w-[62%] text-right text-[11px] font-medium text-store-ink ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value, tone = 'text-brand-700', hint }) {
  return (
    <div className="rounded-xl border border-store-line bg-store-soft/70 px-2.5 py-2">
      <span className={`inline-flex ${tone}`}>
        <Icon size={16} aria-hidden="true" />
      </span>
      <p className="mt-1 text-base font-semibold leading-none tabular-nums text-store-ink">
        {value}
      </p>
      <p className="mt-1 text-[10px] leading-tight text-store-ink-muted">{label}</p>
      {hint ? (
        <p className="mt-1 text-[9px] leading-tight text-store-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

function DownloadAppButton() {
  const appInfo = useAppInfo();

  return (
    <Link
      to="/descargar"
      className="flex w-full items-center gap-3 rounded-2xl bg-[#FFD400] px-4 py-3 text-left text-slate-900 shadow-store-card ring-1 ring-amber-500/40 transition active:scale-[0.99]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-slate-900 shadow-sm">
        <TbDownload size={22} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-tight">
          Descargar app para Android
        </span>
        <span className="mt-0.5 block text-[11px] text-slate-900/75">
          Instala Primera Mano en tu teléfono
          {appInfo?.sizeLabel ? ` · ~${appInfo.sizeLabel}` : ''}
        </span>
      </span>
    </Link>
  );
}

export default function StoreProfileTab({ user, isLoggedIn }) {
  const setUser = useAuthStore((state) => state.setUser);
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.clientName || '',
      email: user?.email || '',
      phone: user?.clientPhoneNumber || '',
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.clientName || '',
      email: user.email || '',
      phone: user.clientPhoneNumber || '',
    });
  }, [user, reset]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('');
      return undefined;
    }

    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (!isLoggedIn || !user) {
    return (
      <div className="space-y-4">
        <DownloadAppButton />
        <h1 className="text-xl font-semibold text-store-ink">Perfil de usuario</h1>
        <Card className="!border-store-line !bg-store-surface px-6 py-10 text-center shadow-store-card">
          <TbUserCircle size={52} className="mx-auto text-store-ink-faint" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-store-ink">
            Inicia sesión para ver tu perfil
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-store-ink-muted">
            Crea tu cuenta de cliente para consultar tus datos, tus puntos y tus
            códigos de referido.
          </p>
          <Link
            to="/tienda-online/registro"
            className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-brand-700 px-4 text-xs font-semibold text-white"
          >
            Crear cuenta
          </Link>
        </Card>
      </div>
    );
  }

  const picture = resolveMediaThumbnail(user.userPicture, 'thumbnail');
  const avatar = photoPreview || picture;
  const displayName =
    user.clientName || user.name || user.username || user.email?.split('@')[0] || 'Cliente';
  const category = user.clientCategory || 'Sin categoría';
  const registerDate = user.registerDate || user.createdAt;
  const earnedPoints = Number(user.earnedPoints) || 0;
  const categoryKey = String(user.clientCategory || '').toLowerCase();
  const isRegistered = !categoryKey || categoryKey === 'registrado';
  const nextCategory = isRegistered
    ? 'Bronce'
    : categoryKey === 'plata'
      ? 'Oro'
      : categoryKey === 'oro'
        ? null
        : 'Plata';
  const nextThreshold = nextCategory === 'Oro' ? 2000 : 1000;
  const nextDiscountPercent =
    nextCategory === 'Oro' ? 10 : nextCategory === 'Plata' ? 5 : null;
  const pointsToNext = nextCategory
    ? Math.max(0, nextThreshold - earnedPoints)
    : 0;
  const pointsHint = isRegistered
    ? 'Primera compra para Bronce'
    : !nextCategory
      ? 'Categoría máxima'
      : pointsToNext > 0
        ? `Faltan ${formatNumber(pointsToNext)} puntos para alcanzar tu próximo descuento de ${nextDiscountPercent}%`
        : `Listo para ${nextCategory} en tu próxima compra`;

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Selecciona una imagen de perfil');
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      toast.error('La foto debe pesar menos de 5 MB');
      return;
    }

    setPhoto(file);
  };

  const copyCode = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Código copiado');
    } catch {
      toast.error('No se pudo copiar el código');
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      const formData = new FormData();
      formData.append('name', values.name.trim());
      formData.append('email', values.email.trim());
      formData.append('phone', values.phone.trim());
      if (photo) formData.append('picture', photo);

      const updated = await updateStoreProfile(formData);

      if (updated) {
        setUser(updated);
        queryClient.setQueryData(queryKeys.auth.me, updated);
        queryClient.invalidateQueries({ queryKey: queryKeys.clients.history });
      }

      setPhoto(null);
      toast.success('Perfil actualizado');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo actualizar el perfil'));
    }
  });

  return (
    <div className="space-y-3">
      <DownloadAppButton />

      <section className="rounded-3xl border border-store-line bg-store-surface p-4 shadow-store-card">
        <div className="flex items-center gap-3">
          <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-50 text-brand-700">
            {avatar ? (
              <img
                src={avatar}
                alt={`Foto de ${displayName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-lg font-semibold">
                {getInitials(displayName) || '?'}
              </span>
            )}
            <label className="absolute bottom-0 right-0 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-brand-700 text-white shadow">
              <TbCamera size={13} aria-hidden="true" />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhoto}
                className="sr-only"
                aria-label="Cambiar foto de perfil"
              />
            </label>
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-store-ink">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-store-ink-muted">@{user.username}</p>
            <span className="mt-1 inline-flex">
              <Badge variant="brand-light">{category}</Badge>
            </span>
          </div>

          {photo ? (
            <button
              type="button"
              onClick={() => setPhoto(null)}
              aria-label="Quitar foto seleccionada"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-store-line text-store-danger"
            >
              <TbTrash size={15} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </section>

      <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-store-ink">Datos editables</h2>
            <p className="text-[11px] text-store-ink-muted">
              Actualiza tu información personal.
            </p>
          </div>
          <TbUserCircle size={22} className="text-brand-700" aria-hidden="true" />
        </div>

        <form onSubmit={onSubmit} className="mt-3 space-y-3" noValidate>
          <Input
            label="Nombre completo"
            variant="light"
            autoComplete="name"
            placeholder="Tu nombre"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Correo"
            variant="light"
            type="email"
            inputMode="email"
            autoComplete="email"
            hint="Puede no ser un correo real: se usa para iniciar sesión."
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Teléfono"
            variant="light"
            inputMode="tel"
            autoComplete="tel"
            placeholder="5354805750"
            error={errors.phone?.message}
            {...register('phone')}
          />

          <Button type="submit" loading={isSubmitting} className="w-full">
            Guardar cambios
          </Button>
        </form>
      </Card>

      <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
        <h2 className="text-sm font-semibold text-store-ink">Información de la cuenta</h2>
        <dl className="mt-2 divide-y divide-store-line/70">
          <DataRow label="Usuario" value={`@${user.username || '—'}`} mono />
          <DataRow label="Categoría" value={category} />
          <DataRow
            label="Estado"
            value={user.blocked ? 'Bloqueada' : user.confirmed ? 'Activa y confirmada' : 'Activa'}
          />
          <DataRow label="Fecha de registro" value={formatDate(registerDate)} />
          <DataRow label="Compras realizadas" value={formatNumber(user.clientTotalPurchases ?? 0)} />
          <DataRow label="Puntos ganados" value={formatNumber(user.earnedPoints ?? 0)} />
        </dl>
      </Card>

      <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
        <h2 className="text-sm font-semibold text-store-ink">Descuentos disponibles</h2>
        <div className="mt-2 grid grid-cols-4 gap-2">
          <MiniStat icon={TbGift} label="Bienvenida" value={`${user.firstDiscount ?? 0}%`} />
          <MiniStat icon={TbStar} label="Bronce" value={`${user.bronceDiscount ?? 0}%`} />
          <MiniStat icon={TbStar} label="Plata" value={`${user.silverDiscount ?? 0}%`} tone="text-percent" />
          <MiniStat icon={TbStar} label="Oro" value={`${user.goldDiscount ?? 0}%`} tone="text-price" />
        </div>
        <div className="mt-2 rounded-xl border border-store-line bg-store-soft/70 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <TbCheck size={16} className="shrink-0 text-brand-700" aria-hidden="true" />
            <p className="shrink-0 text-base font-semibold leading-none tabular-nums text-store-ink">
              {formatNumber(earnedPoints)}
            </p>
            <p className="shrink-0 text-[10px] text-store-ink-muted">puntos</p>
            <p className="ml-auto text-right text-[9px] font-medium leading-tight text-store-ink-faint">
              {pointsHint}
            </p>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[10px] text-store-ink-muted">
            <TbShoppingBag size={13} aria-hidden="true" />
            {formatNumber(user.clientTotalPurchases ?? 0)} compras
          </p>
        </div>
      </Card>

      <Card className="!border-store-line !bg-store-surface p-4 shadow-store-card">
        <h2 className="text-sm font-semibold text-store-ink">Códigos de referido</h2>

        <div className="mt-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-700">
            Tu código
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="truncate font-mono text-sm font-semibold tracking-wide text-amber-900">
              {user.givenReferalCode || '—'}
            </p>
            {user.givenReferalCode ? (
              <button
                type="button"
                onClick={() => copyCode(user.givenReferalCode)}
                aria-label="Copiar código de referido"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/80 text-amber-700 transition hover:bg-white"
              >
                <TbCopy size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <dl className="mt-1 divide-y divide-store-line/70">
          <DataRow
            label="Código que usaste al registrarte"
            value={user.referalCode || 'No indicado'}
            mono={Boolean(user.referalCode)}
          />
        </dl>
      </Card>

      <StoreProfileRequests />
    </div>
  );
}
