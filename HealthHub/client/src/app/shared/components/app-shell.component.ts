import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { CommandPaletteComponent } from './command-palette.component';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

@Component({ selector: 'app-shell', standalone: true, imports: [DatePipe, RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatIconModule, MatListModule, MatSidenavModule, MatToolbarModule, MatMenuModule, MatTooltipModule, MatBadgeModule, CommandPaletteComponent], template: `
  <mat-sidenav-container class="layout"><mat-sidenav #drawer mode="side" [opened]="true" class="sidebar" [class.collapsed]="collapsed">
    <div class="brand"><mat-icon>local_hospital</mat-icon><span>Hospital Hub</span></div>
    <mat-nav-list>@for (item of links; track item.path) { @if (!item.roles || item.roles.some(role => auth.roles().includes(role))) {
      <a mat-list-item [routerLink]="item.path" routerLinkActive="active" [matTooltip]="item.label" [title]="item.label"><mat-icon matListItemIcon aria-hidden="true">{{ item.icon }}</mat-icon>@if(!collapsed){<span matListItemTitle>{{ item.label }}</span>}</a>
    } }</mat-nav-list>
    <div class="sidebar-bottom"><button mat-button (click)="logout()"><mat-icon>logout</mat-icon> Sign out</button></div>
  </mat-sidenav><mat-sidenav-content>
    <mat-toolbar class="topbar"><button mat-icon-button (click)="toggleSidebar()" aria-label="Toggle navigation"><mat-icon>menu</mat-icon></button><div class="crumb"><span>Workspace</span><mat-icon>chevron_right</mat-icon><strong>{{ currentPage }}</strong></div><span class="spacer"></span><button mat-stroked-button class="search-trigger" (click)="searcher.openPalette()"><mat-icon>search</mat-icon><span>Search</span><kbd>Ctrl K</kbd></button><button mat-icon-button [matMenuTriggerFor]="activityMenu" (menuOpened)="loadRecentEvents()" aria-label="Recent activity" matBadge="{{recentEvents.length||' '}}" matBadgeColor="warn"><mat-icon>notifications_none</mat-icon></button><mat-menu #activityMenu="matMenu"><div class="activity-title">Recent activity</div>@if(recentLoading){<button mat-menu-item disabled>Loading recent appointments…</button>}@else if(!recentEvents.length){<button mat-menu-item disabled>No recent activity</button>}@else{@for(event of recentEvents;track event.id){<button mat-menu-item (click)="goAppointments()"><mat-icon>event</mat-icon><span>{{event.patientName}} · {{event.startsAt|date:'short'}}</span></button>}}</mat-menu><button mat-button [matMenuTriggerFor]="userMenu" class="user-button">@if(avatarData){<img class="user-avatar" [src]="avatarData" alt="">}@else{<span class="user-avatar">{{ initials }}</span>}<span class="user">{{ userName }}</span><mat-icon>expand_more</mat-icon></button><mat-menu #userMenu="matMenu"><button mat-menu-item (click)="openSettings()"><mat-icon>settings</mat-icon><span>Settings</span></button><button mat-menu-item (click)="logout()"><mat-icon>logout</mat-icon><span>Sign out</span></button></mat-menu></mat-toolbar><app-command-palette #searcher />
    <main class="page"><router-outlet /></main>
  </mat-sidenav-content></mat-sidenav-container>`, styles: [`.layout{height:100vh;background:var(--background);overflow-x:hidden}.sidebar{box-sizing:border-box;width:248px;max-width:100%;overflow-x:hidden;border-right:1px solid var(--border);background:var(--surface);transition:width .18s}.sidebar.collapsed{width:72px}.sidebar.collapsed .brand{padding:0 22px}.sidebar.collapsed .sidebar-bottom{left:11px}:host ::ng-deep .sidebar .mat-drawer-inner-container{box-sizing:border-box;width:100%;max-width:100%;overflow-x:hidden}.sidebar mat-nav-list{box-sizing:border-box;width:100%;max-width:100%}.sidebar a[mat-list-item]{box-sizing:border-box;width:calc(100% - 20px);max-width:calc(100% - 20px);margin-left:10px;margin-right:10px}.sidebar [matListItemTitle]{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.brand{box-sizing:border-box;width:100%;height:72px;display:flex;align-items:center;gap:12px;padding:0 22px;font-weight:700;color:var(--teal-strong);overflow:hidden}.brand span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.brand mat-icon{color:var(--accent-strong);flex:none}.active{background:#e6f6f1!important;color:var(--teal-strong);border-radius:10px;margin-top:3px;margin-bottom:3px}.sidebar-bottom{position:absolute;bottom:16px;left:16px;right:16px}.sidebar.collapsed .sidebar-bottom{right:11px}.sidebar-bottom button{color:var(--danger);max-width:100%}.topbar{background:var(--surface);border-bottom:1px solid var(--border);height:68px;overflow:hidden}.spacer{flex:1}.user{font-size:13px!important;margin:0 5px;color:var(--ink);line-height:1.2;vertical-align:middle}.user-avatar{width:32px;height:32px;border-radius:50%;background:var(--mint);color:var(--teal-strong);display:grid;place-items:center;font-size:11px;font-weight:700;flex:none}.user-button{display:flex;align-items:center;gap:7px;line-height:1}.crumb{display:flex;align-items:center;gap:6px;margin-left:14px;color:var(--muted);font-size:12px}.crumb mat-icon{font-size:17px;width:17px;height:17px}.crumb strong{color:var(--ink)}.page{padding:28px;max-width:1480px;margin:auto}@media(max-width:700px){.sidebar{width:220px}.sidebar.collapsed{width:72px}.page{padding:16px}.crumb{display:none}.user{display:none}}`] })
export class AppShellComponent {
  readonly auth = inject(AuthService); private readonly router = inject(Router);private readonly http=inject(HttpClient);
  readonly userName = localStorage.getItem('userName') ?? 'Staff';
  readonly avatarData=localStorage.getItem('hospitalHub.avatar');
  collapsed = false;
  recentEvents:{id:number;patientName:string;startsAt:string}[]=[];recentLoading=false;
  constructor(){try{this.collapsed=JSON.parse(localStorage.getItem('hospitalHub.settings')??'{}').sidebarCollapsed??false;}catch{}}
  get currentPage(): string { const path = this.router.url.split('?')[0]; return this.links.find(item => item.path === path)?.label ?? 'Dashboard'; }
  get initials(): string { return this.userName.split(/[ .]/).slice(0,2).map(part => part[0] ?? '').join('').toUpperCase(); }
  toggleSidebar():void{this.collapsed=!this.collapsed;try{const current=JSON.parse(localStorage.getItem('hospitalHub.settings')??'{}');localStorage.setItem('hospitalHub.settings',JSON.stringify({...current,sidebarCollapsed:this.collapsed}));}catch{}}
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
    { label: 'Settings', path: '/settings', icon: 'settings' },
    { label: 'Nursing', path: '/nursing', icon: 'monitor_heart', roles: ['Admin', 'Nurse'] },
    { label: 'Pharmacy', path: '/pharmacy', icon: 'medication', roles: ['Admin', 'Pharmacist'] },
    { label: 'Laboratory', path: '/laboratory', icon: 'biotech', roles: ['Admin', 'Laboratory Technician'] }
  ];
  logout(): void { this.auth.logout(); void this.router.navigate(['/login']); }
  openSettings():void{void this.router.navigate(['/settings']);}
  loadRecentEvents():void{this.recentLoading=true;this.http.get<{items?:{id:number;patientName:string;startsAt:string}[];Items?:{id:number;patientName:string;startsAt:string}[]}>(`${environment.apiUrl}/appointments`,{params:{page:1,pageSize:5}}).pipe(finalize(()=>this.recentLoading=false)).subscribe({next:r=>this.recentEvents=r.items??r.Items??[],error:()=>this.recentEvents=[]});}
  goAppointments():void{void this.router.navigate(['/appointments']);}
}
