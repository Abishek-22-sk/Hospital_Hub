import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { DashboardService, DashboardData } from './dashboard.service';
import { NotificationService } from '../../core/services/notification.service';

const dashboard: DashboardData = {
  appointmentsToday: 3,
  totalPatients: 12,
  pendingBills: 2,
  revenueToday: 1500,
  appointmentsLastSevenDays: [{ date: '2026-12-12', count: 3 }],
  recentAppointments: [{ id: 1, patientName: 'Asha Rao', doctorName: 'Maya Shah', startsAt: '2026-12-12T10:00:00Z', status: 'Scheduled' }]
};

describe('DashboardComponent', () => {
  it('shows dashboard data after a successful response and keeps icon ligatures decorative', async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: { getDashboard: () => of(dashboard) } },
        { provide: NotificationService, useValue: { errorMessage: () => 'Request failed', error: vi.fn() } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('12');
    expect(fixture.nativeElement.textContent).toContain('Asha Rao');
    expect(fixture.nativeElement.querySelector('.skeleton-card')).toBeNull();
    expect(fixture.nativeElement.querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows an error and Retry after a failed response', async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: { getDashboard: () => throwError(() => new Error('offline')) } },
        { provide: NotificationService, useValue: { errorMessage: () => 'Dashboard is offline', error: vi.fn() } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Dashboard data is unavailable');
    expect(fixture.nativeElement.textContent).toContain('Dashboard is offline');
    expect(fixture.nativeElement.querySelector('.load-error button')?.textContent).toContain('Retry');
    expect(fixture.nativeElement.querySelector('.skeleton-card')).toBeNull();
  });

});
