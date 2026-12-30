import { useEffect, useId, useState } from 'react';
import { TbUserCheck } from 'react-icons/tb';
import Modal from '@/shared/components/ui/Modal';
import Button from '@/shared/components/ui/Button';
import Input from '@/shared/components/ui/Input';
import Select from '@/shared/components/ui/Select';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function StaffFormModal({
  open,
  role,
  staff = null,
  loading = false,
  onClose,
  onSubmit,
}) {
  const formId = useId();
  const isEditing = Boolean(staff);
  const roleLabel = role === 'gestor' ? 'Gestor de venta' : 'Mensajero';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('activo');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setName(staff?.name || staff?.clientName || '');
    setEmail(staff?.email || '');
    setPhone(staff?.phone || staff?.clientPhoneNumber || '');
    setPassword('');
    setStatus(staff?.blocked ? 'bloqueado' : 'activo');
    setErrors({});
  }, [open, staff]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedPassword = password.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = 'Escribe el nombre completo';
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Escribe un correo válido';
    }
    if (trimmedPhone.replace(/\D/g, '').length < 6) {
      nextErrors.phone = 'Escribe un teléfono válido';
    }
    if (!isEditing && trimmedPassword.length < 6) {
      nextErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }
    if (isEditing && trimmedPassword && trimmedPassword.length < 6) {
      nextErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const values = {
      role,
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      blocked: status === 'bloqueado',
      ...(trimmedPassword ? { password: trimmedPassword } : {}),
    };

    await onSubmit(values);
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={isEditing ? `Editar ${roleLabel.toLowerCase()}` : `Nuevo ${roleLabel.toLowerCase()}`}
      description={
        isEditing
          ? `Actualiza los datos de ${staff?.name || roleLabel.toLowerCase()}.`
          : `Crea una cuenta con acceso a la tienda como ${roleLabel.toLowerCase()}.`
      }
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={loading}>
            <TbUserCheck size={19} aria-hidden="true" />
            {isEditing ? 'Guardar cambios' : 'Crear cuenta'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3" noValidate>
        <Input
          label="Nombre completo"
          type="text"
          placeholder="Ej. María López"
          value={name}
          error={errors.name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: undefined }));
          }}
        />
        <Input
          label="Correo"
          type="email"
          autoComplete="off"
          placeholder="correo@ejemplo.com"
          value={email}
          error={errors.email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
        />
        <Input
          label="Teléfono"
          type="tel"
          inputMode="tel"
          placeholder="5354805750"
          value={phone}
          error={errors.phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setErrors((current) => ({ ...current, phone: undefined }));
          }}
        />
        <Input
          label={isEditing ? 'Nueva contraseña (opcional)' : 'Contraseña'}
          type="password"
          autoComplete="new-password"
          placeholder={isEditing ? 'Dejar vacío para no cambiarla' : 'Mínimo 6 caracteres'}
          value={password}
          error={errors.password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
        />
        <Select
          label="Estado de la cuenta"
          options={[
            { value: 'activo', label: 'Activo' },
            { value: 'bloqueado', label: 'Bloqueado' },
          ]}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        />
      </form>
    </Modal>
  );
}
