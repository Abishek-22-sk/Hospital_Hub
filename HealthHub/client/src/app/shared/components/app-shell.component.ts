import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../../core/auth/auth.service';

@Component({ selector: 'app-shell', standalone: true, imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatIconModule, MatListModule, MatSidenavModule, MatToolbarModule], template: `
  <mat-sidenav-container class="layout"><mat-sidenav #drawer mode="side" [opened]="true" class="sidebar">
    <div class="brand"><mat-icon>local_hospital</mat-icon><span>Hospital Hub</span></div>
    <mat-nav-list>@for (item of links; track item.path) { @if (!item.roles || item.roles.some(role => auth.roles().includes(role))) {
      <a mat-list-item [routerLink]="item.path" routerLinkActive="active"><mat-icon matListItemIcon>{{ item.icon }}</mat-icon><span matListItemTitle>{{ item.label }}</span></a>
    } }</mat-nav-list>
    <div class="sidebar-bottom"><button mat-button (click)="logout()"><mat-icon>logout</mat-icon> Sign out</button></div>
  </mat-sidenav><mat-sidenav-content>
    <mat-toolbar class="topbar"><button mat-icon-button (click)="drawer.toggle()" aria-label="Toggle navigation"><mat-icon>menu</mat-icon></button><span class="spacer"></span><span class="user">{{ userName }}</span><mat-icon>account_circle</mat-icon></mat-toolbar>
    <main class="page"><router-outlet /></main>
  </mat-sidenav-content></mat-sidenav-container>`, styles: [`.layout{height:100vh}.sidebar{width:248px;border-right:1px solid #e8ebf2}.brand{height:72px;display:flex;align-items:center;gap:12px;padding:0 22px;font-weight:700;color:#24385f}.brand mat-icon{color:#315ec8}.active{background:#eef3ff!important;color:#214da8}.sidebar-bottom{position:absolute;bottom:16px;left:16px}.sidebar-bottom button{color:#8a3140}.topbar{background:white;border-bottom:1px solid #e8ebf2}.spacer{flex:1}.user{font-size:14px;margin-right:12px;color:#51607d}.page{padding:28px;max-width:1440px;margin:auto}@media(max-width:700px){.sidebar{width:220px}.page{padding:16px}}`] })
export class AppShellComponent {
  readonly auth = inject(AuthService); private readonly router = inject(Router);
  readonly userName = localStorage.getItem('userName') ?? 'Staff';
  readonly links = [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { label: 'Patients', path: '/patients', icon: 'people' },
    { label: 'Doctors', path: '/doctors', icon: 'medical_services', roles: ['Admin'] },
    { label: 'Appointments', path: '/appointments', icon: 'event' },
    { label: 'Consultations', path: '/consultations', icon: 'clinical_notes', roles: ['Admin', 'Doctor'] },
    { label: 'Billing', path: '/billing', icon: 'receipt_long', roles: ['Admin', 'Billing', 'Receptionist'] },
    { label: 'Users', path: '/users', icon: 'manage_accounts', roles: ['Admin'] }
  ];
  logout(): void { this.auth.logout(); void this.router.navigate(['/login']); }
}
