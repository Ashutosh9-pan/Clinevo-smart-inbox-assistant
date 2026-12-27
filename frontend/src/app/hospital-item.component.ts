import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Injectable, Input, OnInit, inject, signal } from '@angular/core';

// Runs the hospital checks once per inbox item and keeps the results.
@Injectable({ providedIn: 'root' })
export class HospitalStore {
  private http = inject(HttpClient);
  private url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/hospital';
  private asked = new Set<number>();
  results = signal<Record<number, any>>({});

  check(item: any) {
    if (this.asked.has(item.id)) return;
    this.asked.add(item.id);
    const data = new FormData();
    data.append('text', [item.subject, item.body, item.extractedText].filter(Boolean).join('\n'));
    this.http.post<any>(this.url, data).subscribe({
      next: r => this.results.update(all => ({ ...all, [item.id]: r })),
      error: () => this.results.update(all => ({ ...all, [item.id]: { failed: true } }))
    });
  }
}

@Component({
  selector: 'app-hospital-item',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="tags" *ngIf="store.results()[item.id] as r">
    <span class="bad" *ngIf="r.failed">Hospital check failed. Reload to retry.</span>
    <ng-container *ngIf="!r.failed">
      <span>🏷️ {{ r.departments.join(', ') }}</span>
      <ng-container *ngFor="let l of r.labs">
        <span class="bad" *ngIf="l.status !== 'NOT FLAGGED'">🧪 {{ l.test }} {{ l.value }} {{ l.unit }} {{ l.status }}</span>
      </ng-container>
      <span *ngIf="r.appointment">📅 Appointment: {{ r.appointment.doctor || 'doctor not stated' }}, {{ r.appointment.date || 'date not stated' }}</span>
      <span *ngIf="r.claim">🛡️ Claim missing: {{ missing(r.claim) }}</span>
      <span *ngIf="r.discharge">📋 Diagnosis: {{ r.discharge.diagnosis || 'not found' }} · Medicines: {{ r.discharge.medicines || 'not found' }}</span>
      <span *ngIf="r.followUp">⏰ Follow-up: {{ r.followUp.date }}</span>
    </ng-container>
  </div>`,
  styles: [`.tags{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
  span{padding:6px 12px;border-radius:999px;background:#eef2ff;color:#3730a3;font-size:13px;font-weight:600}
  .bad{background:#fef2f2;color:#b91c1c}`]
})
export class HospitalItemComponent implements OnInit {
  @Input() item: any;
  store = inject(HospitalStore);

  ngOnInit() { this.store.check(this.item); }

  missing(claim: Record<string, boolean>) {
    return Object.keys(claim).filter(k => !claim[k]).join(', ') || 'nothing from the checklist';
  }
}
