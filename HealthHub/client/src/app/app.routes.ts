import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent) },
  { path: '', canActivate: [authGuard], loadComponent: () => import('./shared/components/app-shell.component').then(m => m.AppShellComponent), children: [
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
    { path: 'patients', canActivate: [authGuard], loadComponent: () => import('./features/patients/patients.component').then(m => m.PatientsComponent), data: { roles: ['Admin', 'Doctor', 'Receptionist'] } },
    { path: 'doctors', canActivate: [authGuard], loadComponent: () => import('./features/doctors/doctors.component').then(m => m.DoctorsComponent), data: { roles: ['Admin'] } },
    { path: 'appointments', canActivate: [authGuard], loadComponent: () => import('./features/appointments/appointments.component').then(m => m.AppointmentsComponent), data: { roles: ['Admin', 'Doctor', 'Receptionist'] } },
    { path: 'consultations', canActivate: [authGuard], loadComponent: () => import('./features/consultations/consultations.component').then(m => m.ConsultationsComponent), data: { roles: ['Admin', 'Doctor'] } },
    { path: 'billing', canActivate: [authGuard], loadComponent: () => import('./features/billing/billing.component').then(m => m.BillingComponent), data: { roles: ['Admin', 'Billing', 'Receptionist'] } },
    { path: 'users', canActivate: [authGuard], loadComponent: () => import('./features/users/users.component').then(m => m.UsersComponent), data: { roles: ['Admin'] } }
  ] },
  { path: '**', redirectTo: '' }
];
