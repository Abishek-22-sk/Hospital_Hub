import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface DashboardData {
  appointmentsToday: number;
  totalPatients: number;
  pendingBills: number;
  revenueToday: number;
  appointmentsLastSevenDays: { date: string; count: number }[];
  recentAppointments: { id: number; patientName: string; doctorName: string; startsAt: string; status: string }[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  getDashboard() { return this.http.get<DashboardData>(`${environment.apiUrl}/dashboard`); }
}
