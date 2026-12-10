import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type PatientGender = 'Male' | 'Female' | 'Transgender';
export interface Patient { id: number; mrn: string; name: string; gender: PatientGender; dateOfBirth?: string | null; phone: string; email?: string | null; address?: string | null; bloodGroup?: string | null; emergencyContact?: string | null; allergies?: string | null; }
export interface PatientPage { items: Patient[]; page: number; pageSize: number; totalCount: number; }
@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);
  list(search: string, page: number, sortBy: string, descending: boolean) { return this.http.get<PatientPage>(`${environment.apiUrl}/patients`, { params: { search, page, pageSize: 10, sortBy, descending } }); }
  create(value: Partial<Patient>) { return this.http.post<Patient>(`${environment.apiUrl}/patients`, value); }
}
