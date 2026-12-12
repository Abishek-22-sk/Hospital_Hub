import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent) },
  { path: '', canActivate: [authGuard], loadComponent: () => import('./shared/components/app-shell.component').then(m => m.AppShellComponent), children: [
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
    { path: 'patients', canActivate: [authGuard], loadComponent: () => import('./features/patients/patients.component').then(m => m.PatientsComponent), data: { permission: 'patients.read' } },
    { path: 'doctors', canActivate: [authGuard], loadComponent: () => import('./features/doctors/doctors.component').then(m => m.DoctorsComponent), data: { roles: ['Admin'] } },
    { path: 'appointments', canActivate: [authGuard], loadComponent: () => import('./features/appointments/appointments.component').then(m => m.AppointmentsComponent), data: { permission: 'appointments.read' } },
    { path: 'consultations', canActivate: [authGuard], loadComponent: () => import('./features/consultations/consultations.component').then(m => m.ConsultationsComponent), data: { permission: 'consultations.read' } },
    { path: 'billing', canActivate: [authGuard], loadComponent: () => import('./features/billing/billing.component').then(m => m.BillingComponent), data: { permission: 'billing.read' } },
    { path: 'users', canActivate: [authGuard], loadComponent: () => import('./features/users/users.component').then(m => m.UsersComponent), data: { roles: ['Admin'] } },
    { path: 'access-control', canActivate: [authGuard], loadComponent: () => import('./features/access-control.component').then(m => m.AccessControlComponent), data: { permission: 'staff.admin' } },
    { path: 'settings', canActivate: [authGuard], loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent) },
    { path: 'reports', canActivate: [authGuard], loadComponent: () => import('./features/reports/reports.component').then(m => m.ReportsComponent), data: { permission: 'reports.read' } },
    { path: 'audit-log', canActivate: [authGuard], loadComponent: () => import('./features/audit-log/audit-log.component').then(m => m.AuditLogComponent), data: { roles: ['Admin'] } }
    ,{ path: 'nursing', canActivate: [authGuard], loadComponent: () => import('./features/nursing.component').then(m => m.NursingComponent), data: { permission: 'vitals.write' } }
    ,{ path: 'pharmacy', canActivate: [authGuard], loadComponent: () => import('./features/pharmacy.component').then(m => m.PharmacyComponent), data: { permission: 'pharmacy.read' } }
    ,{ path: 'laboratory', canActivate: [authGuard], loadComponent: () => import('./features/laboratory.component').then(m => m.LaboratoryComponent), data: { permission: 'laboratory.read' } }
  ] },
  { path: '**', redirectTo: '' }
];
