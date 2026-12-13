import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, finalize, map, startWith } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { CommandPaletteComponent } from './command-palette.component';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [DatePipe, RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatIconModule, MatListModule, MatSidenavModule, MatToolbarModule, MatMenuModule, MatTooltipModule, MatBadgeModule, CommandPaletteComponent],
  template: `
    <mat-sidenav-container class="layout">
      <mat-sidenav #drawer mode="side" [opened]="true" class="sidebar" [class.collapsed]="collapsed()">
        <div class="sidebar-inner">
          <div class="brand">
            <span class="brand-badge"><mat-icon aria-hidden="true">local_hospital</mat-icon></span>
            @if (!collapsed()) {
              <div class="brand-text"><strong>Hospital Hub</strong><small>Clinical Workspace</small></div>
            }
          </div>
          <mat-nav-list class="nav-scroll">
            @for (item of links; track item.path) {
              @if (!item.roles || item.roles.some(role => auth.roles().includes(role))) {
                <a mat-list-item [routerLink]="item.path" routerLinkActive="active" [matTooltip]="collapsed() ? item.label : ''" matTooltipPosition="right" [title]="item.label">
                  <mat-icon matListItemIcon aria-hidden="true">{{ item.icon }}</mat-icon>
                  @if (!collapsed()) {
                    <span matListItemTitle>{{ item.label }}</span>
                  }
                </a>
              }
            }
          </mat-nav-list>
          <div class="sidebar-bottom">
            <button mat-button class="logout-btn" (click)="logout()" [matTooltip]="collapsed() ? 'Sign out' : ''" matTooltipPosition="right">
              <mat-icon aria-hidden="true">logout</mat-icon>
              @if (!collapsed()) {
                <span>Sign out</span>
              }
            </button>
          </div>
        </div>
      </mat-sidenav>
      <mat-sidenav-content>
        <mat-toolbar class="topbar">
          <button mat-icon-button (click)="toggleSidebar()" aria-label="Toggle navigation"><mat-icon>menu</mat-icon></button>
          <div class="crumb"><span>Workspace</span><mat-icon aria-hidden="true">chevron_right</mat-icon><strong>{{ currentPage() }}</strong></div>
          <span class="spacer"></span>
          <button mat-stroked-button class="search-trigger" (click)="searcher.openPalette()">
            <mat-icon aria-hidden="true">search</mat-icon>
            <span class="search-label">Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button mat-icon-button (click)="toggleTheme()" [matTooltip]="isDark() ? 'Switch to light mode' : 'Switch to dark mode'" aria-label="Toggle color mode">
            <mat-icon>{{ isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
          </button>
          <button mat-icon-button [matMenuTriggerFor]="activityMenu" (menuOpened)="loadRecentEvents()" aria-label="Recent activity" [matBadge]="recentEvents().length || null" matBadgeColor="warn">
            <mat-icon>notifications_none</mat-icon>
          </button>
          <mat-menu #activityMenu="matMenu">
            <div class="activity-title">Recent activity</div>
            @if (recentLoading()) {
              <button mat-menu-item disabled>Loading recent appointments…</button>
            } @else if (!recentEvents().length) {
              <button mat-menu-item disabled>No recent activity</button>
            } @else {
              @for (event of recentEvents(); track event.id) {
                <button mat-menu-item (click)="goAppointments()"><mat-icon>event</mat-icon><span>{{ event.patientName }} · {{ event.startsAt | date:'short' }}</span></button>
              }
            }
          </mat-menu>
          <button mat-button [matMenuTriggerFor]="userMenu" class="user-button">
            @if (auth.avatar()) {
              <img class="user-avatar" [src]="auth.avatar()" alt="User avatar">
            } @else {
              <span class="user-avatar">{{ initials() }}</span>
            }
            <span class="user">{{ auth.userName() }}</span>
            <mat-icon aria-hidden="true">expand_more</mat-icon>
          </button>
          <mat-menu #userMenu="matMenu">
            <button mat-menu-item (click)="openSettings()"><mat-icon>settings</mat-icon><span>Settings</span></button>
            <button mat-menu-item (click)="logout()"><mat-icon>logout</mat-icon><span>Sign out</span></button>
          </mat-menu>
        </mat-toolbar>
        <app-command-palette #searcher />
        <main class="page"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .layout{height:100vh;background:var(--background);overflow-x:hidden}
    .sidebar{box-sizing:border-box;width:256px;max-width:100%;overflow-x:hidden;border-right:1px solid var(--border);background:var(--surface);transition:width .18s ease}
    .sidebar.collapsed{width:76px}
    :host ::ng-deep .sidebar .mat-drawer-inner-container{box-sizing:border-box;width:100%;max-width:100%;overflow-x:hidden;overflow-y:hidden}
    .sidebar-inner{display:flex;flex-direction:column;height:100%;width:100%;max-width:100%;overflow-x:hidden}
    .brand{box-sizing:border-box;width:100%;height:72px;flex:none;display:flex;align-items:center;gap:12px;padding:0 18px;border-bottom:1px solid var(--border);overflow:hidden}
    .sidebar.collapsed .brand{justify-content:center;padding:0 12px}
    .brand-badge{width:38px;height:38px;border-radius:11px;background:var(--mint);color:var(--teal-strong);display:grid;place-items:center;flex:none}
    .brand-text{display:grid;min-width:0;line-height:1.2}
    .brand-text strong{color:var(--ink);font-size:15px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .brand-text small{color:var(--muted);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .nav-scroll{flex:1;overflow-y:auto;overflow-x:hidden;padding:10px 0;box-sizing:border-box;width:100%;max-width:100%}
    .sidebar a[mat-list-item]{box-sizing:border-box;width:calc(100% - 20px);max-width:calc(100% - 20px);margin:2px 10px;border-radius:10px;height:44px}
    .sidebar.collapsed a[mat-list-item]{width:calc(100% - 16px);max-width:calc(100% - 16px);margin:2px 8px;padding:0 16px}
    .sidebar [matListItemTitle]{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .active{background:var(--active-bg)!important;color:var(--teal-strong)!important;border-radius:10px}
    .sidebar-bottom{flex:none;padding:12px 14px;border-top:1px solid var(--border)}
    .sidebar.collapsed .sidebar-bottom{padding:12px 8px;display:flex;justify-content:center}
    .logout-btn{width:100%;justify-content:flex-start;gap:10px;color:var(--danger)!important;max-width:100%;border-radius:10px;height:42px}
    .sidebar.collapsed .logout-btn{justify-content:center;min-width:0;padding:0}
    .topbar{background:var(--surface);border-bottom:1px solid var(--border);height:68px;padding:0 20px;gap:6px;overflow:hidden;position:sticky;top:0;z-index:10}
    .spacer{flex:1}
    .crumb{display:flex;align-items:center;gap:6px;margin-left:8px;color:var(--muted);font-size:13px}
    .crumb mat-icon{font-size:17px;width:17px;height:17px}
    .crumb strong{color:var(--ink);font-weight:600}
    .search-trigger{display:inline-flex;align-items:center;gap:8px;height:38px;border-radius:10px!important;padding:0 12px!important;margin-right:4px;border-color:var(--border)!important;background:var(--surface-subtle);color:var(--muted)!important}
    .search-trigger kbd{padding:2px 6px;border:1px solid var(--border);border-radius:6px;font-size:10px;color:var(--muted);background:var(--surface)}
    .user-button{display:inline-flex;align-items:center;gap:8px;line-height:1;border-radius:999px!important;padding:4px 10px 4px 6px!important;height:42px}
    .user-avatar{width:32px;height:32px;border-radius:50%;object-fit:cover;background:var(--mint);color:var(--teal-strong);display:grid;place-items:center;font-size:12px;font-weight:700;flex:none}
    .user{font-size:13px!important;font-weight:600;margin:0 2px;color:var(--ink);line-height:1.2}
    .activity-title{padding:10px 16px 8px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-strong);border-bottom:1px solid var(--border)}
    .page{padding:28px 32px;max-width:1440px;margin:0 auto}
    @media(max-width:760px){.sidebar{width:232px}.sidebar.collapsed{width:76px}.page{padding:18px 16px}.crumb,.search-label,.search-trigger kbd,.user{display:none}.topbar{padding:0 10px}}
  `]
})
export class AppShellComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);

  readonly collapsed = signal(false);
  readonly recentEvents = signal<{ id: number; patientName: string; startsAt: string }[]>([]);
  readonly recentLoading = signal(false);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  readonly currentPage = computed(() => {
    const path = (this.currentUrl() || '/dashboard').split('?')[0];
    return this.links.find(item => item.path === path)?.label ?? 'Dashboard';
  });

  readonly initials = computed(() =>
    this.auth.userName().split(/[ .]/).filter(Boolean).slice(0, 2).map(part => part[0] ?? '').join('').toUpperCase() || 'ST'
  );

  readonly isDark = computed(() => {
    const t = this.theme.settingsSignal().theme;
    return t === 'dark' || (t === 'system' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);
  });

  constructor() {
    this.collapsed.set(this.theme.settingsSignal().sidebarCollapsed ?? false);
  }

  toggleSidebar(): void {
    const next = !this.collapsed();
    this.collapsed.set(next);
    const updated = { ...this.theme.settings, sidebarCollapsed: next };
    this.theme.apply(updated);
  }

  toggleTheme(): void {
    const nextTheme = this.isDark() ? 'light' : 'dark';
    const updated = { ...this.theme.settings, theme: nextTheme as 'light' | 'dark' };
    this.theme.save(updated).subscribe({ error: () => undefined });
  }

  readonly links = [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { label: 'Patients', path: '/patients', icon: 'people' },
    { label: 'Doctors', path: '/doctors', icon: 'medical_services', roles: ['Admin'] },
    { label: 'Appointments', path: '/appointments', icon: 'event' },
    { label: 'Consultations', path: '/consultations', icon: 'medical_information', roles: ['Admin', 'Doctor'] },
    { label: 'Billing', path: '/billing', icon: 'receipt_long', roles: ['Admin', 'Billing', 'Receptionist'] },
    { label: 'Users', path: '/users', icon: 'manage_accounts', roles: ['Admin'] },
    { label: 'Access control', path: '/access-control', icon: 'admin_panel_settings', roles: ['Admin'] },
    { label: 'Reports', path: '/reports', icon: 'analytics', roles: ['Admin', 'Billing'] },
    { label: 'Audit log', path: '/audit-log', icon: 'history', roles: ['Admin'] },
    { label: 'Nursing', path: '/nursing', icon: 'monitor_heart', roles: ['Admin', 'Nurse'] },
    { label: 'Pharmacy', path: '/pharmacy', icon: 'medication', roles: ['Admin', 'Pharmacist'] },
    { label: 'Laboratory', path: '/laboratory', icon: 'biotech', roles: ['Admin', 'Laboratory Technician'] },
    { label: 'Settings', path: '/settings', icon: 'settings' }
  ];

  logout(): void { this.auth.logout(); void this.router.navigate(['/login']); }
  openSettings(): void { void this.router.navigate(['/settings']); }

  loadRecentEvents(): void {
    this.recentLoading.set(true);
    this.http.get<{ items?: { id: number; patientName: string; startsAt: string }[]; Items?: { id: number; patientName: string; startsAt: string }[] }>(`${environment.apiUrl}/appointments`, { params: { page: 1, pageSize: 5 } })
      .pipe(finalize(() => this.recentLoading.set(false)))
      .subscribe({
        next: r => this.recentEvents.set(r.items ?? r.Items ?? []),
        error: () => this.recentEvents.set([])
      });
  }

  goAppointments(): void { void this.router.navigate(['/appointments']); }
}
