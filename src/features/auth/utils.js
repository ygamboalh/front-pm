export function isClientUser(user) {
  const role =
    typeof user?.role === 'string' ? user.role : user?.role?.type ?? '';

  return role === 'client';
}

export function isAdminUser(user) {
  const role =
    typeof user?.role === 'string' ? user.role : user?.role?.type ?? '';

  return role === 'authenticated' || role === 'admin';
}

export function isMessengerUser(user) {
  const role =
    typeof user?.role === 'string' ? user.role : user?.role?.type ?? '';

  return role === 'mensajero';
}

export function isGestorUser(user) {
  const role =
    typeof user?.role === 'string' ? user.role : user?.role?.type ?? '';

  return role === 'gestor';
}
