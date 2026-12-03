export const ROLES = ['admin', 'technician', 'reporter'];

export function isKnownRole(role) {
  return ROLES.includes(role);
}

export function isActive(user) {
  return !!user && Number(user.approved) === 1 && isKnownRole(user.role);
}

export function isAdmin(user) {
  return isActive(user) && user.role === 'admin';
}

export function canViewAllTickets(user) {
  return isActive(user) && (user.role === 'admin' || user.role === 'technician');
}

export function ticketVisibility(user) {
  if (canViewAllTickets(user)) return { clause: '1 = 1', params: [] };
  return { clause: 't.creator_id = ?', params: [user.id] };
}

export function presentUser(user, extra = {}) {
  if (!user) return user;
  const { password_hash, ...rest } = user;
  const role = isKnownRole(rest.role) ? rest.role : null;
  const active = Number(rest.approved) === 1 && !!role;
  return {
    ...rest,
    role,
    active,
    isAdmin: role === 'admin' && active,
    canViewAllTickets: active && (role === 'admin' || role === 'technician'),
    canCreateTickets: active,
    ...extra,
  };
}
