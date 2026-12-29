import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card">
    <h2>📅 Book appointment</h2>
    <div class="row">
      <input #patient placeholder="Patient name">
      <select (change)="doctor.set($any($event.target).value)"><option *ngFor="let d of doctors">{{ d }}</option></select>
      <input type="date" [min]="today" (change)="date.set($any($event.target).value); slot.set('')">
    </div>
    <p class="muted" *ngIf="!date()">Pick a date to see free slots.</p>
    <div class="row slots" *ngIf="date()">
      <button type="button" *ngFor="let s of slots" [disabled]="taken(s)" [class.on]="slot() === s" (click)="slot.set(s)">{{ s }}</button>
    </div>
    <button type="button" class="primary" (click)="book(patient)">Book</button>
    <p [class.bad]="failed()">{{ message() }}</p>
  </section>

  <section class="card">
    <h3>Upcoming appointments</h3>
    <p class="muted" *ngIf="!upcoming().length">No appointments yet.</p>
    <p class="line" *ngFor="let a of upcoming()">
      <span>{{ a.visitDate }} {{ a.slot }} · <b>{{ a.patient }}</b> · {{ a.doctor }}</span>
      <button type="button" (click)="cancel(a)" title="Cancel (admin only)">✕</button>
    </p>
  </section>`,
  styles: [`.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;margin-bottom:18px;color:#1e293b}
  h2,h3{margin:0 0 14px}.muted{color:#64748b}.bad{color:#b91c1c}.row{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px}
  input,select{flex:1;min-width:160px;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  button{padding:9px 14px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;cursor:pointer}
  .slots button.on{background:#4f46e5;color:#fff}.slots button:disabled{opacity:.35;text-decoration:line-through;cursor:not-allowed}
  .primary{border:0;background:#2563eb;color:#fff;font-weight:700}
  .line{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;background:#f8fafc}.line span{flex:1}`]
})
export class BookingComponent implements OnInit {
  private http = inject(HttpClient);
  private url = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/appointments';
  doctors = ['Dr. Mehra', 'Dr. Sharma', 'Dr. Khan', 'Dr. Verma'];
  slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00'];
  today = new Date().toLocaleDateString('en-CA');
  all = signal<any[]>([]);
  doctor = signal('Dr. Mehra');
  date = signal('');
  slot = signal('');
  message = signal('');
  failed = signal(false);

  ngOnInit() { this.reload(); }

  reload() {
    this.http.get<any[]>(this.url).subscribe({
      next: list => this.all.set(list),
      error: () => this.say('Could not load appointments. Reload and sign in again.', true)
    });
  }

  upcoming() {
    return this.all().filter(a => a.visitDate >= this.today)
      .sort((a, b) => (a.visitDate + a.slot).localeCompare(b.visitDate + b.slot));
  }

  taken(slot: string) {
    return this.all().some(a => a.doctor === this.doctor() && a.visitDate === this.date() && a.slot === slot);
  }

  book(patient: HTMLInputElement) {
    if (!patient.value.trim() || !this.date() || !this.slot() || this.taken(this.slot())) {
      this.say('Enter the patient name, a date and a free slot.', true);
      return;
    }
    const body = { patient: patient.value.trim(), doctor: this.doctor(), visitDate: this.date(), slot: this.slot() };
    this.http.post(this.url, body).subscribe({
      next: () => { patient.value = ''; this.slot.set(''); this.say('Appointment booked.', false); this.reload(); },
      error: e => {
        this.say(e.status === 409 ? 'That slot was just booked. Pick another.' : 'Booking failed.', true);
        this.reload();
      }
    });
  }

  cancel(a: any) {
    this.http.delete(`${this.url}/${a.id}`).subscribe({
      next: () => { this.say('Appointment cancelled.', false); this.reload(); },
      error: () => this.say('Cancel failed. Only admin can cancel.', true)
    });
  }

  private say(text: string, failed: boolean) { this.message.set(text); this.failed.set(failed); }
}
