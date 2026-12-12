import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

export const authGuard: CanActivateFn = route => {
  const auth = inject(AuthService); const router = inject(Router);
  if (!auth.isAuthenticated()) { void router.navigate(['/login']); return false; }
  const allowed = route.data['roles'] as string[] | undefined;
  if (allowed?.length && !allowed.some(role => auth.roles().includes(role))) { void router.navigate(['/dashboard']); return false; }
  const permission = route.data['permission'] as string | undefined;
  if (permission && !auth.permissions().includes(permission)) { void router.navigate(['/dashboard']); return false; }
  return true;
};
