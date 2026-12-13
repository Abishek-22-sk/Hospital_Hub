import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize, forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { NotificationService } from '../core/services/notification.service';
import { ThemeService } from '../core/services/theme.service';

interface Batch { id: number; batchNumber: string; expiryDate: string; sellingPrice: number; availableQuantity: number; supplier?: string; expired: boolean; }
interface Stock { id: number; name: string; genericName: string; brand?: string; strength: string; dosageForm: string; reorderLevel: number; availableQuantity: number; batches: Batch[]; }
interface RxLine { id: number; medicine: string; genericName?: string; strength?: string; dose: string; frequency: string; duration: string; quantity: number; route?: string; foodInstruction?: string; instructions?: string; dispensedQuantity: number; }
interface Prescription { id: number; number: string; status: string; version: number; finalizedAt: string; patientId: number; patientName: string; mrn: string; doctorName: string; department: string; appointmentDate: string; items: RxLine[]; }
interface ModRequest { id: number; prescriptionNumber: string; medicine: string; reason: string; proposedAlternative?: string; status: string; pharmacist: string; createdAt: string; }
interface DispenseDraft { batchId: number; quantity: number; reason: string; alternative: string; }

@Component({
  selector: 'app-pharmacy',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, FormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule],
  template: `
    <header class="page-heading">
      <div>
        <span class="eyebrow">PHARMACY</span>
        <h1>Prescription queue &amp; inventory</h1>
        <p>Verify signed prescriptions, dispense against valid batches, and track stock.</p>
      </div>
      <div class="head-actions">
        @if (loading()) { <span class="sync-pill">Syncing…</span> }
        <button mat-stroked-button color="primary" (click)="load()">Refresh</button>
      </div>
    </header>
    @if (error()) {
      <div class="inline-banner"><span>{{ error() }}</span><button mat-stroked-button color="primary" (click)="load()">Retry</button></div>
    }
    <section class="metrics">
      <mat-card><span>Pending</span><strong>{{ count('Pending') }}</strong></mat-card>
      <mat-card><span>Awaiting verification</span><strong>{{ count('Pending') }}</strong></mat-card>
      <mat-card><span>Ready to dispense</span><strong>{{ count('Verified') }}</strong></mat-card>
      <mat-card><span>Partially dispensed</span><strong>{{ count('PartiallyDispensed') }}</strong></mat-card>
      <mat-card><span>Fully dispensed</span><strong>{{ count('FullyDispensed') }}</strong></mat-card>
      <mat-card><span>Cancelled</span><strong>{{ count('Cancelled') }}</strong></mat-card>
      <mat-card><span>Low stock</span><strong>{{ lowStock() }}</strong></mat-card>
      <mat-card><span>Out of stock</span><strong>{{ outOfStock() }}</strong></mat-card>
    </section>

    @if (lastInvoice(); as inv) {
      <mat-card class="invoice">
        <div><span>Pharmacy invoice</span><strong>{{ inv.number }}</strong><b>{{ inv.total | currency:theme.settingsSignal().currency:'symbol-narrow' }}</b><small>{{ inv.status }}</small></div>
        <button mat-stroked-button (click)="printInvoice()">Print invoice</button>
      </mat-card>
    }

    <h2>Incoming prescriptions</h2>
    @if (!prescriptions().length) {
      <mat-card class="blank-card"></mat-card>
    } @else {
      @for (rx of prescriptions(); track rx.id) {
        <mat-card class="rx">
          <div class="rx-header">
            <div>
              <span class="rx-number">{{ rx.number }} · v{{ rx.version }}</span>
              <h3>{{ rx.patientName }} <small>MRN {{ rx.mrn }}</small></h3>
              <p>Dr. {{ rx.doctorName }} · {{ rx.department }} · {{ rx.appointmentDate | date:'medium' }}</p>
            </div>
            <strong class="status">{{ rx.status }}</strong>
          </div>
          <div class="lines">
            @for (item of rx.items; track item.id) {
              <article class="line">
                <div class="drug">
                  <strong>{{ item.medicine }} {{ item.strength }}</strong>
                  <span>{{ item.genericName || '' }} · {{ item.dose }} · {{ item.frequency }} · {{ item.duration }} · Qty {{ item.quantity }}</span>
                  <small>{{ item.route || '' }} {{ item.foodInstruction || '' }} {{ item.instructions || '' }}</small>
                  <span>Dispensed {{ item.dispensedQuantity }} / {{ item.quantity }}</span>
                </div>
                @if (rx.status === 'Verified' || rx.status === 'PartiallyDispensed') {
                  <div class="dispense-controls">
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>Valid medicine batch</mat-label>
                      <mat-select [(ngModel)]="draft(item.id).batchId" [name]="'batch'+item.id">
                        <mat-option [value]="0">Select matching batch</mat-option>
                        @for (batch of matchingBatches(item); track batch.id) {
                          <mat-option [value]="batch.id">{{ batch.batchNumber }} · {{ batch.availableQuantity }} available · exp {{ batch.expiryDate | date:'mediumDate' }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>Quantity</mat-label>
                      <input matInput type="number" min="0" [max]="item.quantity - item.dispensedQuantity" [(ngModel)]="draft(item.id).quantity" [name]="'qty'+item.id">
                    </mat-form-field>
                    <details class="alt-box">
                      <summary>Request alternative</summary>
                      <div class="alt-fields">
                        <input [(ngModel)]="draft(item.id).reason" [name]="'reason'+item.id" placeholder="Why unavailable?" required>
                        <input [(ngModel)]="draft(item.id).alternative" [name]="'alternative'+item.id" placeholder="Proposed alternative">
                        <button type="button" mat-stroked-button (click)="requestAlternative(rx, item)">Send to doctor</button>
                      </div>
                    </details>
                  </div>
                }
              </article>
            }
          </div>
          <div class="rx-actions">
            @if (rx.status === 'Pending') {
              <button mat-flat-button color="primary" (click)="verify(rx)">Verify prescription</button>
            }
            @if (rx.status === 'Verified' || rx.status === 'PartiallyDispensed') {
              <button mat-flat-button color="primary" (click)="dispense(rx)">Record selected quantities</button>
            }
          </div>
        </mat-card>
      }
    }

    <h2>Medicine inventory</h2>
    <div class="inventory-grid">
      <mat-card class="inventory-form">
        <h3>Add medicine</h3>
        <form (ngSubmit)="createMedicine()">
          <mat-form-field appearance="outline"><mat-label>Medicine name</mat-label><input matInput [(ngModel)]="newMedicine.name" name="medName" required></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Generic name</mat-label><input matInput [(ngModel)]="newMedicine.genericName" name="generic" required></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Brand</mat-label><input matInput [(ngModel)]="newMedicine.brand" name="brand"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Strength</mat-label><input matInput [(ngModel)]="newMedicine.strength" name="strength" required></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Dosage form</mat-label><input matInput [(ngModel)]="newMedicine.dosageForm" name="form" placeholder="Tablet, syrup…" required></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Manufacturer</mat-label><input matInput [(ngModel)]="newMedicine.manufacturer" name="manufacturer"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Barcode</mat-label><input matInput [(ngModel)]="newMedicine.barcode" name="barcode"></mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Reorder level</mat-label><input matInput type="number" min="0" [(ngModel)]="newMedicine.reorderLevel" name="reorder"></mat-form-field>
          <div class="inv-actions"><button mat-flat-button color="primary">Add medicine</button></div>
        </form>
      </mat-card>

      <mat-card class="stock-list">
        <h3>Stock and batch management</h3>
        @for (medicine of stock(); track medicine.id) {
          <article class="stock-row">
            <div>
              <strong>{{ medicine.name }} <small>{{ medicine.strength }} · {{ medicine.dosageForm }}</small></strong>
              <span>{{ medicine.genericName }} · {{ medicine.availableQuantity }} units @if (medicine.availableQuantity <= medicine.reorderLevel) { <b class="warning">Low stock</b> }</span>
            </div>
            <button mat-stroked-button (click)="receiveFor.set(medicine.id)">Receive batch</button>
            @if (receiveFor() === medicine.id) {
              <form class="receive" (ngSubmit)="receiveBatch(medicine)">
                <input placeholder="Batch number" [(ngModel)]="batchDraft.batchNumber" name="batch">
                <input aria-label="Expiry date" type="date" [(ngModel)]="batchDraft.expiryDate" name="expiry">
                <input aria-label="Purchase date" type="date" [(ngModel)]="batchDraft.purchaseDate" name="purchase">
                <input aria-label="Purchase price" type="number" min="0" [(ngModel)]="batchDraft.purchasePrice" name="purchasePrice" placeholder="Cost">
                <input aria-label="Selling price" type="number" min="0" [(ngModel)]="batchDraft.sellingPrice" name="sellingPrice" placeholder="Price">
                <input aria-label="Quantity received" type="number" min="1" [(ngModel)]="batchDraft.quantity" name="quantity" placeholder="Qty">
                <input placeholder="Supplier" [(ngModel)]="batchDraft.supplier" name="supplier">
                <button mat-flat-button color="primary">Receive stock</button>
                <button mat-button type="button" (click)="receiveFor.set(0)">Cancel</button>
              </form>
            }
            @for (batch of medicine.batches; track batch.id) {
              <div class="batch" [class.expired]="batch.expired">
                <span>{{ batch.batchNumber }} · exp {{ batch.expiryDate | date:'mediumDate' }} · {{ batch.availableQuantity }} units · {{ batch.sellingPrice | currency:theme.settingsSignal().currency:'symbol-narrow' }}</span>
                @if (!batch.expired) { <button mat-button (click)="adjustFor.set(batch.id)">Adjust</button> }
                @if (adjustFor() === batch.id) {
                  <form class="adjust" (ngSubmit)="adjust(batch)">
                    <input aria-label="Stock adjustment quantity" type="number" [(ngModel)]="adjustment.quantityDelta" name="delta" placeholder="+/- quantity">
                    <input aria-label="Stock adjustment reason" [(ngModel)]="adjustment.reason" name="reason" placeholder="Reason" required>
                    <button mat-flat-button color="primary">Save adjustment</button>
                  </form>
                }
              </div>
            }
          </article>
        }
      </mat-card>
    </div>

    <h2>Prescription amendment requests</h2>
    @if (!modifications().length) {
      <mat-card class="blank-card"></mat-card>
    } @else {
      <mat-card class="mod-list">
        @for (req of modifications(); track req.id) {
          <div>
            <strong>{{ req.prescriptionNumber }} · {{ req.medicine }}</strong>
            <span>{{ req.reason }} @if (req.proposedAlternative) { · Proposed: {{ req.proposedAlternative }} }</span>
            <small>Requested by {{ req.pharmacist }} · {{ req.createdAt | date:'short' }} · {{ req.status }}</small>
          </div>
        }
      </mat-card>
    }
  `,
  styles: [`
    h1{font-size:30px;margin:6px 0 4px;color:var(--ink);letter-spacing:-.03em}
    .page-heading p,.rx p{margin:0;color:var(--muted);font-size:13px}
    .head-actions{display:flex;align-items:center;gap:10px}
    .sync-pill{font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);border:1px solid var(--border)}
    .inline-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--danger);border-radius:10px;color:var(--danger);margin-bottom:14px;font-size:13px;background:var(--surface)}
    h2{font-size:19px;margin:26px 0 12px;color:var(--ink)}
    .metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
    .metrics mat-card{padding:16px!important}
    .metrics span,.invoice small,.drug span,.drug small,.stock-row span,.batch,.mod-list span,.mod-list small{font-size:12px;color:var(--muted)}
    .metrics strong{display:block;font-size:26px;margin-top:6px;color:var(--ink)}
    .rx,.inventory-form,.stock-list,.mod-list{padding:22px!important;margin-bottom:14px}
    .blank-card{min-height:110px;margin-bottom:14px}
    .rx-header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
    .rx-number{font-size:11px;color:var(--accent-strong);font-weight:700;letter-spacing:.08em}
    .rx h3,.inventory-form h3,.stock-list h3{margin:0 0 10px;color:var(--ink)}
    .rx h3 small{font-size:12px;color:var(--muted);font-weight:400}
    .status{padding:6px 12px;border-radius:999px;background:var(--mint);color:var(--teal-strong);font-size:12px}
    .line{display:grid;grid-template-columns:minmax(220px,1fr) minmax(300px,1.2fr);gap:14px;border-top:1px solid var(--border);padding:14px 0;margin-top:10px}
    .drug,.mod-list>div,.invoice>div,.stock-row>div:first-child{display:grid;gap:4px}
    .drug strong,.stock-row strong,.mod-list strong,.invoice b{color:var(--ink)}
    .dispense-controls{display:grid;grid-template-columns:1fr 110px;gap:10px;align-items:start}
    .dispense-controls mat-form-field,.inventory-form mat-form-field{width:100%}
    .alt-box{grid-column:1/-1;font-size:12px;color:var(--muted)}
    .alt-box summary{cursor:pointer;color:var(--accent-strong);font-weight:600}
    .alt-fields{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
    .alt-fields input,.receive input,.adjust input{height:38px;padding:0 10px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit}
    .rx-actions,.inv-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:10px;padding-top:10px;border-top:1px solid var(--border)}
    .inventory-grid{display:grid;grid-template-columns:minmax(300px,.85fr) minmax(0,1.4fr);gap:16px;align-items:start}
    .inventory-form form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .stock-list{min-height:220px}
    .stock-row{padding:14px 0;border-top:1px solid var(--border);display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center}
    .warning{color:var(--danger);margin-left:8px}
    .receive,.adjust{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;padding:10px;border-radius:10px;background:var(--surface-subtle);border:1px solid var(--border)}
    .receive input,.adjust input{min-width:110px;max-width:170px}
    .batch{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding-left:10px;flex-wrap:wrap}
    .batch.expired{text-decoration:line-through;color:var(--danger)}
    .mod-list>div{padding:12px 0;border-bottom:1px solid var(--border)}.mod-list>div:last-child{border-bottom:0}
    .invoice{display:flex;justify-content:space-between;align-items:center;padding:18px 22px!important;margin:14px 0}
    .invoice strong{color:var(--accent-strong);font-size:16px}
    @media(max-width:1000px){.metrics{grid-template-columns:repeat(2,1fr)}.inventory-grid{grid-template-columns:1fr}}
    @media(max-width:700px){.metrics{grid-template-columns:1fr 1fr}.line,.dispense-controls,.inventory-form form{grid-template-columns:1fr}}
    @media print{header,.metrics,h2,.inventory-grid,.mod-list,.rx-actions{display:none!important}.rx:not(.print-rx){display:none}.invoice{display:block}}
  `]
})
export class PharmacyComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly notices = inject(NotificationService);
  readonly theme = inject(ThemeService);

  readonly prescriptions = signal<Prescription[]>([]);
  readonly stock = signal<Stock[]>([]);
  readonly modifications = signal<ModRequest[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly receiveFor = signal(0);
  readonly adjustFor = signal(0);
  readonly lastInvoice = signal<{ number: string; total: number; status: string } | undefined>(undefined);

  drafts: Record<number, DispenseDraft> = {};
  batchDraft = { batchNumber: '', expiryDate: '', purchaseDate: new Date().toISOString().slice(0, 10), purchasePrice: 0, sellingPrice: 0, quantity: 1, supplier: '' };
  adjustment = { quantityDelta: 0, reason: '' };
  newMedicine = { name: '', genericName: '', brand: '', strength: '', dosageForm: 'Tablet', manufacturer: '', barcode: '', reorderLevel: 10 };

  readonly lowStock = computed(() => this.stock().filter(x => x.availableQuantity > 0 && x.availableQuantity <= x.reorderLevel).length);
  readonly outOfStock = computed(() => this.stock().filter(x => x.availableQuantity === 0).length);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      prescriptions: this.http.get<Prescription[]>(`${environment.apiUrl}/pharmacy/prescriptions`, { params: { includeClosed: true } }),
      stock: this.http.get<Stock[]>(`${environment.apiUrl}/pharmacy/stock`),
      modifications: this.http.get<ModRequest[]>(`${environment.apiUrl}/pharmacy/modification-requests`)
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: r => {
          this.prescriptions.set(r.prescriptions);
          this.stock.set(r.stock);
          this.modifications.set(r.modifications);
        },
        error: e => this.error.set(this.notices.errorMessage(e, 'Could not load pharmacy data.'))
      });
  }

  count(status: string): number { return this.prescriptions().filter(x => x.status === status).length; }
  draft(itemId: number): DispenseDraft { return this.drafts[itemId] ??= { batchId: 0, quantity: 0, reason: '', alternative: '' }; }
  matchingBatches(item: RxLine): Batch[] { return this.stock().filter(m => this.matches(m, item)).flatMap(m => m.batches.filter(b => !b.expired && b.availableQuantity > 0)); }

  private matches(m: Stock, item: RxLine): boolean {
    return (!!item.genericName && m.genericName.toLowerCase() === item.genericName.toLowerCase())
      || m.name.toLowerCase() === item.medicine.toLowerCase()
      || m.brand?.toLowerCase() === item.medicine.toLowerCase();
  }

  verify(rx: Prescription): void {
    this.http.post(`${environment.apiUrl}/pharmacy/prescriptions/${rx.id}/verify`, {}).subscribe({
      next: () => { this.notices.success('Prescription verified'); this.load(); },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not verify prescription.'))
    });
  }

  dispense(rx: Prescription): void {
    const items = rx.items.map(item => ({ ...this.draft(item.id), prescriptionItemId: item.id })).filter(x => x.quantity > 0);
    if (!items.length || items.some(x => !x.batchId)) {
      this.notices.warn('Choose an in-stock batch and quantity for at least one medicine.');
      return;
    }
    this.http.post<{ status: string; invoiceStatus: string; invoiceTotal: number; invoiceNumber: string }>(`${environment.apiUrl}/pharmacy/prescriptions/${rx.id}/dispense`, { items }).subscribe({
      next: r => {
        this.lastInvoice.set({ number: r.invoiceNumber, total: r.invoiceTotal, status: r.invoiceStatus });
        this.notices.success(`Dispensing recorded · ${r.status}`);
        this.load();
      },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not dispense medicine.'))
    });
  }

  requestAlternative(rx: Prescription, item: RxLine): void {
    const draft = this.draft(item.id);
    if (!draft.reason.trim()) { this.notices.warn('Enter why the prescribed medicine is unavailable.'); return; }
    this.http.post(`${environment.apiUrl}/pharmacy/prescriptions/${rx.id}/modification-requests`, {
      prescriptionItemId: item.id,
      reason: draft.reason,
      proposedAlternative: draft.alternative || null
    }).subscribe({
      next: () => { this.notices.success('Amendment request sent to the doctor'); this.load(); },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not submit amendment request.'))
    });
  }

  createMedicine(): void {
    this.http.post(`${environment.apiUrl}/pharmacy/medicines`, this.newMedicine).subscribe({
      next: () => {
        this.newMedicine = { name: '', genericName: '', brand: '', strength: '', dosageForm: 'Tablet', manufacturer: '', barcode: '', reorderLevel: 10 };
        this.notices.success('Medicine added');
        this.load();
      },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not add medicine.'))
    });
  }

  receiveBatch(medicine: Stock): void {
    this.http.post(`${environment.apiUrl}/pharmacy/medicines/${medicine.id}/batches`, this.batchDraft).subscribe({
      next: () => {
        this.batchDraft = { batchNumber: '', expiryDate: '', purchaseDate: new Date().toISOString().slice(0, 10), purchasePrice: 0, sellingPrice: 0, quantity: 1, supplier: '' };
        this.receiveFor.set(0);
        this.notices.success('Stock received');
        this.load();
      },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not receive batch.'))
    });
  }

  adjust(batch: Batch): void {
    this.http.post(`${environment.apiUrl}/pharmacy/batches/${batch.id}/adjust`, this.adjustment).subscribe({
      next: () => {
        this.adjustFor.set(0);
        this.adjustment = { quantityDelta: 0, reason: '' };
        this.notices.success('Stock adjustment saved');
        this.load();
      },
      error: e => this.notices.error(this.notices.errorMessage(e, 'Could not adjust stock.'))
    });
  }

  printInvoice(): void { window.print(); }
}
