import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  TbArrowLeft,
  TbEye,
  TbEyeOff,
  TbLock,
  TbMail,
  TbPackage,
  TbShoppingBag,
  TbTruckDelivery,
} from 'react-icons/tb';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import GeneralMessageBanner from '@/shared/components/GeneralMessageBanner';
import { getApiErrorMessage } from '@/shared/api/strapiClient';
import { queryKeys } from '@/shared/api/queryKeys';
import { APP_NAME } from '@/shared/lib/constants';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useStorefront } from '@/features/tienda-online/hooks';
import StoreOfflineBanner from '@/features/tienda-online/components/StoreOfflineBanner';
import { useLogin } from '../hooks';
import { fetchCurrentUser } from '../api';
import { useAuthStore } from '../store/authStore';
import { isAdminUser, isGestorUser, isMessengerUser } from '../utils';

const schema = z.object({
  identifier: z
    .string()
    .min(1, 'El correo es obligatorio')
    .email('Introduce un correo válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

const STORE_HIGHLIGHTS = [
  {
    icon: TbShoppingBag,
    title: 'Compra fácil',
    text: 'Pide por WhatsApp',
  },
  {
    icon: TbTruckDelivery,
    title: 'Entrega',
    text: 'Por mensajería',
  },
  {
    icon: TbPackage,
    title: 'Encargos',
    text: 'Reserva artículos',
  },
];

export default function LoginPage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const login = useLogin();
  const storefrontQuery = useStorefront();
  const generalMessage = storefrontQuery.data?.generalMessage ?? '';
  const isOnline = useOnlineStatus();
  const isOffline = !isOnline;
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '' },
  });

  useEffect(() => {
    document.title = `Iniciar sesión · ${APP_NAME}`;
    document.documentElement.classList.add('store-light');
    document.body.classList.add('store-light', 'store-white');

    return () => {
      document.documentElement.classList.remove('store-light');
      document.body.classList.remove('store-light', 'store-white');
    };
  }, []);

  if (token) {
    return (
      <Navigate
        to={
          isMessengerUser(user)
            ? '/tienda-online?tab=pedidos'
            : isGestorUser(user)
              ? '/tienda-online?tab=gestor'
              : isAdminUser(user)
                ? '/tienda-online?tab=admin'
                : '/tienda-online'
        }
        replace
      />
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    if (isOffline) {
      toast.error('Sin conexión: inicia sesión cuando tengas conexión');
      return;
    }

    try {
      const session = await login.mutateAsync(values);

      let profile = session.user;

      try {
        profile = await fetchCurrentUser();
        if (profile) setUser(profile);
      } catch {
        // Si falla la carga del perfil, se usa el usuario devuelto por el login.
      }

      toast.success('Bienvenido de nuevo');

      queryClient.removeQueries({ queryKey: queryKeys.auth.me });
      queryClient.removeQueries({ queryKey: queryKeys.clients.history });
      queryClient.removeQueries({ queryKey: queryKeys.orders.mine });
      queryClient.removeQueries({ queryKey: queryKeys.notifications.mine });

      const target = isMessengerUser(profile)
        ? '/tienda-online?tab=pedidos'
        : isGestorUser(profile)
          ? '/tienda-online?tab=gestor'
          : isAdminUser(profile)
            ? '/tienda-online?tab=admin'
            : '/tienda-online';

      navigate(target, { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo iniciar sesión'));
    }
  });

  return (
    <div className="min-h-screen bg-white text-store-ink">
      <header className="border-b border-slate-900/10 bg-[#FFD400] pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between gap-3 px-4">
          <Link
            to="/tienda-online"
            className="flex min-w-0 flex-1 items-center gap-2.5"
          >
            <img
              src="/pm.png"
              alt={APP_NAME}
              className="h-9 w-9 shrink-0 rounded-xl object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-store-ink">
                {APP_NAME}
              </span>
              <span className="block text-[9px] leading-[1.2] text-slate-900/70">
                Tienda en línea
              </span>
            </span>
          </Link>

          <Link
            to="/tienda-online"
            className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-store-ink transition hover:text-store-ink/70"
          >
            <TbArrowLeft size={14} aria-hidden="true" /> Entrar a la tienda
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pb-8 pt-4">
        <GeneralMessageBanner
          message={generalMessage}
          variant="store"
          className="mb-3"
        />
        {isOffline ? (
          <StoreOfflineBanner offline className="mb-3" />
        ) : null}

        <section className="overflow-hidden rounded-[2rem] border border-store-line bg-store-surface shadow-store-card">
          <div className="relative overflow-hidden bg-[#FFD400] px-4 pb-9 pt-4 text-slate-900">
            <div
              aria-hidden="true"
              className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/40 blur-2xl"
            />
            <div className="relative flex items-stretch gap-2.5">
              <div className="min-w-0 flex-1 py-0.5">
                <h1 className="whitespace-nowrap text-[13px] font-semibold leading-tight sm:text-[16px]">
                  Bienvenido a {APP_NAME}
                </h1>

                <div className="mt-2 flex items-center gap-1.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/70 text-slate-900">
                    <TbShoppingBag size={16} aria-hidden="true" />
                  </span>
                  <p className="whitespace-nowrap text-[9px] font-medium leading-tight text-slate-900/75 sm:text-[11px]">
                    Compra fácil, recibe en tu puerta.
                  </p>
                </div>
              </div>

              <div className="relative -my-4 -mr-4 w-20 shrink-0 self-stretch sm:w-24">
                <img
                  src="/hero-shopping.png"
                  alt="Clienta de Primera Mano comprando desde el teléfono"
                  className="absolute inset-0 h-full w-full object-contain object-bottom"
                />
              </div>
            </div>

            <svg
              viewBox="0 0 375 31"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-6 w-full text-store-surface"
            >
              <path
                fill="currentColor"
                d="M0,20 C58,3 118,30 190,15 C265,0 323,13 375,7 L375,31 L0,31 Z"
              />
            </svg>
          </div>

          <div className="px-4 pb-4 pt-1">
            <h2 className="text-lg font-semibold text-store-ink">Iniciar sesión</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-store-ink-muted">
              Accede para ver tus compras, encargos y beneficios.
            </p>

            <form onSubmit={onSubmit} className="mt-4 space-y-3" noValidate>
              <Input
                label="Correo"
                variant="light"
                type="email"
                autoComplete="email"
                placeholder="tucorreo@ejemplo.com"
                icon={TbMail}
                iconSize={22}
                className="!rounded-2xl"
                error={errors.identifier?.message}
                {...register('identifier')}
              />

              <div className="relative">
                <Input
                  label="Contraseña"
                  variant="light"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  icon={TbLock}
                  iconSize={22}
                  className="!rounded-2xl pr-10"
                  error={errors.password?.message}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-[34px] rounded-md p-1.5 text-store-ink-faint transition hover:bg-store-soft hover:text-store-ink-soft"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <TbEyeOff size={22} /> : <TbEye size={22} />}
                </button>
              </div>

              <Button
                type="submit"
                className="w-full !rounded-full"
                loading={isSubmitting}
                disabled={isOffline}
              >
                Entrar
              </Button>
            </form>

            <div className="mt-3 border-t border-store-line/70 pt-3 text-center text-[11px] text-store-ink-muted">
              ¿No tienes cuenta?{' '}
              <Link
                to="/tienda-online/registro"
                className="font-semibold text-brand-700"
              >
                Regístrate
              </Link>
            </div>
          </div>
        </section>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {STORE_HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-2xl border border-store-line bg-store-surface px-2 py-2.5 text-center shadow-store-card"
            >
              <Icon size={18} className="mx-auto text-brand-700" aria-hidden="true" />
              <p className="mt-1 text-[10px] font-semibold leading-tight text-store-ink">
                {title}
              </p>
              <p className="text-[9px] leading-tight text-store-ink-faint">{text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
