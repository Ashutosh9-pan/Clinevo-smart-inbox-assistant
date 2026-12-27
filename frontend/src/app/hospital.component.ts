import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';

@Component({
  selector: 'app-hospital',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="box">
    <h2>🏥 Hospital Tools</h2>
    <p>Demo only, use fake data. Verify every result with a doctor.</p>
    <input type="file" accept=".pdf" #f (change)="send(f.files?.[0]); f.value=''">
    <textarea #t rows="4" placeholder="Or paste email text"></textarea>
    <button (click)="send(undefined, t.value)" [disabled]="busy">{{ busy ? 'Checking…' : 'Analyze text' }}</button>
    <p class="bad" *ngIf="error">{{ error }}</p>

    <div *ngIf="r">
      <h3>Department: {{ r.departments.join(', ') }}</h3>
      <h3>Lab values</h3>
      <p *ngIf="!r.labs.length">No supported lab value could be read. This does not mean the report is normal.</p>
      <p *ngFor="let l of r.labs" [class.bad]="l.status !== 'NOT FLAGGED'">
        {{ l.test }}: {{ l.value }} {{ l.unit }} <span *ngIf="l.range">(report range {{ l.range }})</span> — <b>{{ l.status }}</b>
      </p>
      <div *ngIf="r.claim"><h3>Insurance / TPA checklist</h3>
        <p *ngFor="let c of r.claim | keyvalue">{{ c.value ? '✅' : '❌' }} {{ c.key }}</p></div>
      <div *ngIf="r.discharge"><h3>Discharge summary</h3>
        <p>Diagnosis: {{ r.discharge.diagnosis || 'Not found' }}</p>
        <p>Medicines (first line only): {{ r.discharge.medicines || 'Not found' }}</p>
        <p>Follow-up: {{ r.discharge.followUp || 'Not found' }}</p></div>
    </div>

    <h3>Appointment requests</h3>
    <p *ngFor="let a of appointments">{{ a.patient || 'Unknown' }} · {{ a.doctor || 'Doctor not stated' }} · {{ a.date || 'Date not stated' }}</p>
    <h3>Follow-up reminders</h3>
    <p *ngFor="let x of followUps" [class.bad]="x.date <= today">{{ x.date }} · {{ x.patient || 'Unknown' }} <b *ngIf="x.date <= today">DUE</b></p>
    <button (click)="clear()">Clear lists</button>
  </section>`,
  styles: [`.box{margin:24px 0;padding:20px;border:1px solid #dbe3f0;border-radius:14px;background:#fff;color:#1e293b}
  textarea{display:block;width:100%;margin:10px 0}.bad{color:#b91c1c;font-weight:600}`]
})
export class HospitalComponent {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/hospital';
  r: any = null;
  busy = false;
  error = '';
  today = new Date().toLocaleDateString('en-CA');
  appointments: any[] = this.load('appointments');
  followUps: any[] = this.load('followUps');

  send(file?: File, text = '') {
    if (!file && !text.trim()) return;
    const data = new FormData();
    if (file) data.append('file', file); else data.append('text', text);
    this.busy = true; this.error = ''; this.r = null;
    this.http.post<any>(this.url, data).subscribe({
      next: r => {
        this.r = r; this.busy = false;
        if (r.appointment) this.appointments = this.save('appointments', this.appointments, r.appointment);
        if (r.followUp) this.followUps = this.save('followUps', this.followUps, r.followUp)
          .sort((a, b) => a.date.localeCompare(b.date));
        this.cdr.detectChanges();
      },
      error: () => { this.busy = false; this.error = 'Could not analyze. Please try again.'; this.cdr.detectChanges(); }
    });
  }

  clear() {
    this.appointments = []; this.followUps = [];
    try { localStorage.removeItem('appointments'); localStorage.removeItem('followUps'); } catch {}
  }

  private load(key: string): any[] {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
  }

  private save(key: string, list: any[], item: any) {
    const next = list.some(x => JSON.stringify(x) === JSON.stringify(item)) ? list : [...list, item];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    return next;
  }
}
