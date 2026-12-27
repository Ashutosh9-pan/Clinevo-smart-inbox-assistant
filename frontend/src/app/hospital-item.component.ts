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
  </div>
  <button type="button" (click)="askAi(); $event.stopPropagation()" [disabled]="busy">{{ busy ? 'AI soch raha hai…' : '✨ AI summary & reply draft' }}</button>
  <p class="bad" *ngIf="ai()?.error">{{ ai().error }}</p>
  <div class="ai" *ngIf="ai()?.summary">
    <p><b>Summary:</b> {{ ai().summary }}</p>
    <p><b>Next step:</b> {{ ai().action }}</p>
    <p><b>Missing info:</b> {{ ai().missing }}</p>
    <b>Reply draft (check before sending)</b>
    <textarea #reply rows="6" [value]="ai().reply"></textarea>
    <button type="button" (click)="copy(reply.value)">Copy reply</button>
  </div>`,
  styles: [`.tags{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
  span{padding:6px 12px;border-radius:999px;background:#eef2ff;color:#3730a3;font-size:13px;font-weight:600}
  .bad{background:#fef2f2;color:#b91c1c}
  button{margin:0 0 12px;padding:9px 16px;border:0;border-radius:10px;background:#4f46e5;color:#fff;font-weight:700;cursor:pointer}
  .ai{margin-bottom:14px;padding:16px;border-radius:12px;background:#f5f3ff;color:#1e293b}
  textarea{box-sizing:border-box;width:100%;margin:8px 0;padding:10px;font:inherit}`]
})
export class HospitalItemComponent implements OnInit {
  @Input() item: any;
  store = inject(HospitalStore);

  private http = inject(HttpClient);
  ai = signal<any>(null);
  busy = false;

  askAi() {
    const data = new FormData();
    data.append('text', [this.item.subject, this.item.body, this.item.extractedText].filter(Boolean).join('\n'));
    const url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/ai';
    this.busy = true; this.ai.set(null);
    this.http.post<any>(url, data).subscribe({
      next: r => { this.busy = false; this.ai.set(r); },
      error: () => { this.busy = false; this.ai.set({ error: 'AI request failed. Try again.' }); }
    });
  }

  copy(text: string) { navigator.clipboard?.writeText(text); }

  ngOnInit() { this.store.check(this.item); }

  missing(claim: Record<string, boolean>) {
    return Object.keys(claim).filter(k => !claim[k]).join(', ') || 'nothing from the checklist';
  }
}
