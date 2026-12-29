import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  TbArrowLeft,
  TbCamera,
  TbCheck,
  TbTrash,
  TbUserCircle,
} from 'react-icons/tb';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import GeneralMessageBanner from '@/shared/components/GeneralMessageBanner';
import { APP_NAME } from '@/shared/lib/constants';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useStorefront } from '../hooks';
import StoreOfflineBanner from '../components/StoreOfflineBanner';
import StoreWhatsAppFab from '../components/StoreWhatsAppFab';
import { registerStoreClient } from '../api';

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

function cubanPhoneDigits(value) {
  let digits = String(value ?? '').replace(/\D/g, '');

  // Si pegan el número con el prefijo de Cuba (+53), se descarta.
  if (digits.length >= 10 && digits.startsWith('53')) {
    digits = digits.slice(2);
  }

  return digits.slice(0, 8);
}

const schema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Escribe tu nombre completo')
      .max(80, 'Máximo 80 caracteres'),
    email: z
      .string()
      .trim()
      .min(3, 'Escribe un correo')
      .regex(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Escribe un correo con formato válido',
      ),
    phone: z
      .string()
      .trim()
      .regex(/^\d{8}$/, 'Escribe 8 dígitos, sin el +53'),
    referalCode: z.string().trim().max(30, 'Máximo 30 caracteres').optional(),
    password: z.string().min(6, 'Mínimo 6 caracteres').max(72, 'Máximo 72 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden',
  });

function StoreHeader({ onBack }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-900/10 bg-[#FFD400] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between gap-3 px-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-slate-900/10 bg-white/85 pl-2 pr-3 text-[11px] font-semibold text-store-ink transition hover:bg-white"
        >
          <TbArrowLeft size={18} aria-hidden="true" /> Atrás
        </button>

        <p className="min-w-0 truncate text-sm font-semibold text-store-ink">
          Crear cuenta
        </p>

        <span className="h-9 w-9 shrink-0" aria-hidden="true" />
      </div>
    </header>
  );
}

export default function StoreRegisterPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const storefrontQuery = useStorefront();
  const generalMessage = storefrontQuery.data?.generalMessage ?? '';
  const whatsappNumber = storefrontQuery.data?.whatsappNumber ?? '';
  const isOnline = useOnlineStatus();
  const isOffline = !isOnline;
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [registered, setRegistered] = useState(null);
  const setSession = useAuthStore((state) => state.setSession);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      referalCode: '',
      password: '',
      confirmPassword: '',
    },
  });

  const phoneField = register('phone');

  useEffect(() => {
    document.title = `Crear cuenta · ${APP_NAME}`;
    document.documentElement.classList.add('store-light');
    document.body.classList.add('store-light', 'store-white');

    return () => {
      document.documentElement.classList.remove('store-light');
      document.body.classList.remove('store-light', 'store-white');
    };
  }, []);

  useEffect(() => {
    if (!photo) {
      setPreview('');
      return undefined;
    }

    const url = URL.createObjectURL(photo);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const goBack = () => {
    const index = window.history.state?.idx;
    if (typeof index === 'number' && index > 0) {
      navigate(-1);
    } else {
      navigate('/tienda-online', { replace: true });
    }
  };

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

  const onSubmit = handleSubmit(async (values) => {
    if (isOffline) {
      toast.error('Sin conexión: crea tu cuenta cuando tengas conexión');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('name', values.name.trim());
      formData.append('email', values.email.trim());
      formData.append('password', values.password);
      formData.append('phone', values.phone.trim());
      if (values.referalCode?.trim()) {
        formData.append('referalCode', values.referalCode.trim());
      }
      if (photo) {
        formData.append('picture', photo);
      }

      const result = await registerStoreClient(formData);

      if (result?.jwt && result?.user) {
        setSession({ token: result.jwt, user: result.user });
      }

      setRegistered(result?.user ?? null);
      toast.success('Cuenta creada correctamente');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo crear la cuenta'));
    }
  });

  return (
    <div className="min-h-screen bg-white text-store-ink">
      <StoreHeader onBack={goBack} />

      <main className="mx-auto w-full max-w-md px-4 pb-8 pt-3">
        <GeneralMessageBanner
          message={generalMessage}
          variant="store"
          className="mb-3"
        />
        {isOffline ? (
          <StoreOfflineBanner offline className="mb-3" />
        ) : null}
        {registered ? (
          <section className="rounded-3xl border border-store-line bg-store-surface p-5 text-center shadow-store-card">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-store-gain">
              <TbCheck size={34} aria-hidden="true" />
            </span>

            <h1 className="mt-3 text-xl font-semibold text-store-ink">
              ¡Cuenta creada!
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-store-ink-muted">
              Bienvenido a {APP_NAME}, {registered.name}. Tu cuenta ya está activa.
            </p>

            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-700">
                Tu código de referido
              </p>
              <p className="mt-1 font-mono text-base font-semibold tracking-wide text-amber-900">
                {registered.givenReferalCode}
              </p>
              <p className="mt-1 text-[10px] text-amber-700/80">
                Compártelo con tus amigos para que te mencionen al registrarse.
              </p>
            </div>

            <Link
              to="/tienda-online"
              className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-brand-700 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
            >
              Continuar en la tienda
            </Link>
          </section>
        ) : (
          <form
            onSubmit={onSubmit}
            noValidate
            className="space-y-3 rounded-3xl border border-store-line bg-store-surface p-4 shadow-store-card"
          >
            <div className="flex items-center gap-3">
              <label className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-store-line bg-store-soft text-store-ink-faint">
                {preview ? (
                  <img
                    src={preview}
                    alt="Foto de perfil"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex flex-col items-center gap-0.5">
                    <TbCamera size={22} aria-hidden="true" />
                    <span className="text-[9px] font-medium">Foto</span>
                  </span>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhoto}
                  className="sr-only"
                  aria-label="Seleccionar foto de perfil"
                />
              </label>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-store-ink">Foto de perfil</p>
                <p className="text-[11px] leading-snug text-store-ink-muted">
                  Opcional · JPG o PNG, máx. 5 MB
                </p>
                {photo ? (
                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-store-danger"
                  >
                    <TbTrash size={14} aria-hidden="true" /> Quitar foto
                  </button>
                ) : null}
              </div>

              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <TbUserCircle size={22} aria-hidden="true" />
              </span>
            </div>

            <Input
              label="Nombre"
              variant="light"
              placeholder="Tu nombre"
              autoComplete="name"
              error={errors.name?.message}
              {...register('name')}
            />

            <Input
              label="Correo"
              variant="light"
              type="email"
              inputMode="email"
              placeholder="tucorreo@ejemplo.com"
              autoComplete="email"
              hint="Puede no ser un correo real: solo se usa para iniciar sesión."
              error={errors.email?.message}
              {...register('email')}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Teléfono"
                variant="light"
                type="tel"
                inputMode="numeric"
                placeholder="53084418"
                autoComplete="tel-national"
                hint="Cuba: 8 dígitos, sin el +53"
                error={errors.phone?.message}
                {...phoneField}
                onChange={(event) => {
                  event.target.value = cubanPhoneDigits(event.target.value);
                  phoneField.onChange(event);
                }}
              />
              <Input
                label="Código de referido"
                variant="light"
                placeholder="PMN-XXXXXXXX"
                hint="Opcional"
                error={errors.referalCode?.message}
                {...register('referalCode')}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Contraseña"
                variant="light"
                type="password"
                placeholder="Mínimo 6"
                autoComplete="new-password"
                error={errors.password?.message}
                {...register('password')}
              />
              <Input
                label="Confirmar contraseña"
                variant="light"
                type="password"
                placeholder="Repite tu contraseña"
                autoComplete="new-password"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              disabled={isOffline}
              className="w-full"
            >
              Crear cuenta
            </Button>

            <p className="text-center text-[10px] leading-relaxed text-store-ink-faint">
              Al registrarte empiezas con un 3 % de descuento de bienvenida.
            </p>
          </form>
        )}
      </main>

      {!isOffline ? (
        <StoreWhatsAppFab
          whatsappNumber={whatsappNumber}
          bottom="calc(1rem + env(safe-area-inset-bottom))"
        />
      ) : null}
    </div>
  );
}
