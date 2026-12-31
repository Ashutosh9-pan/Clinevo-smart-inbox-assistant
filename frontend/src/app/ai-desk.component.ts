import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00'];
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA');

@Component({
  selector: 'app-ai-desk',
  standalone: true,
  imports: [CommonModule],
  template: `
  <section class="card">
    <h3>🗂️ AI Desk</h3>
    <p class="hint">AI makes a draft. You check it before anything is saved or sent. Use sample data only.</p>
    <select (change)="pick($any($event.target).value)">
      <option value="">Choose a document…</option>
      <option *ngFor="let i of items" [value]="i.id">#{{ i.id }} {{ i.subject }}</option>
    </select>
    <div class="row">
      <button type="button" (click)="appointment()" [disabled]="busy()">📅 Find appointment request</button>
      <button type="button" (click)="followUp()" [disabled]="busy()">✉️ Write missing info email</button>
      <button type="button" (click)="discharge()" [disabled]="busy()">🏠 Hindi discharge instructions</button>
    </div>
  </section>

  <section class="card">
    <h3>🎙️ Voice note</h3>
    <textarea #note rows="3" placeholder="Bolo ya likho: bed 4 ka BP kal subah dobara check karna hai"></textarea>
    <div class="row">
      <button type="button" (click)="listen(note)">{{ listening() ? 'Sun raha hoon…' : '🎙️ Speak' }}</button>
      <button type="button" (click)="makeNote(note.value)" [disabled]="busy()">Make note and task</button>
    </div>
  </section>

  <section class="card" *ngIf="status() || draft() || visit()">
    <p *ngIf="status()">{{ status() }}</p>
    <div class="row" *ngIf="visit() as v">
      <input #patient [value]="v.patient" placeholder="Patient name">
      <select #doctor><option *ngFor="let d of doctors" [selected]="d === v.doctor">{{ d }}</option></select>
      <input #date type="date" [value]="v.date">
      <select #slot><option *ngFor="let s of slots" [selected]="s === v.slot">{{ s }}</option></select>
      <button type="button" (click)="book(patient.value, doctor.value, date.value, slot.value)">Confirm booking</button>
    </div>
    <ng-container *ngIf="draft()">
      <textarea #out rows="9" [value]="draft()"></textarea>
      <div class="row">
        <button type="button" (click)="copy(out.value)">Copy</button>
        <button type="button" (click)="print(out.value)">Print</button>
        <a *ngIf="kind() === 'email'" [href]="mail(out.value)">Open in email app</a>
        <button type="button" *ngIf="kind() === 'email'" (click)="addTask('Check reply for #' + item?.id, 'reception', 3)">Remind me in 3 days</button>
        <button type="button" *ngIf="kind() === 'note'" (click)="addTask(out.value, 'doctor', 0)">Save as task</button>
      </div>
    </ng-container>
  </section>`,
  styles: [`.card{background:#fff;color:#1e293b;border-radius:18px;padding:20px;margin:16px 0}
  h3{margin:0 0 10px}.hint{color:#64748b}.row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}
  select,input,textarea{box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font:inherit}
  textarea{width:100%}button{padding:10px 16px;border:0;border-radius:10px;background:#4f46e5;color:#fff;cursor:pointer}`]
})
export class AiDeskComponent {
  @Input() items: any[] = [];
  private http = inject(HttpClient);
  private base = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api';
  doctors = ['Dr. Mehra', 'Dr. Sharma', 'Dr. Khan', 'Dr. Verma'];
  slots = SLOTS;
  item: any;
  busy = signal(false);
  listening = signal(false);
  status = signal('');
  draft = signal('');
  kind = signal('');
  visit = signal<any>(null);

  pick(id: string) {
    this.item = this.items.find(i => String(i.id) === id);
    this.draft.set(''); this.visit.set(null); this.status.set('');
  }

  private async ai(instruction: string, source: string): Promise<string> {
    this.busy.set(true); this.status.set('AI kaam kar raha hai…'); this.draft.set(''); this.visit.set(null);
    try {
      const r = await firstValueFrom(this.http.post<any>(this.base + '/assistant/chat',
        { messages: [{ role: 'user', text: instruction }], context: source.slice(0, 8000) }));
      this.status.set(r.reply ? '' : r.error || 'AI gave no answer.');
      return r.reply || '';
    } catch {
      this.status.set('AI request failed.');
      return '';
    } finally {
      this.busy.set(false);
    }
  }

  private source(): string {
    const text = this.item ? [this.item.subject, this.item.body, this.item.extractedText].filter(Boolean).join('\n') : '';
    if (!text) this.status.set('Choose a document first.');
    return text;
  }

  private async write(kind: string, instruction: string) {
    const text = this.source();
    if (!text) return;
    this.kind.set(kind);
    this.draft.set(await this.ai(instruction, text));
  }

  followUp() {
    return this.write('email', 'Write a short, polite English email to the sender asking only for important details missing from this document. Do not invent facts. Give only the email body.');
  }

  discharge() {
    return this.write('discharge', 'इस दस्तावेज़ से मरीज़ के लिए आसान हिंदी (देवनागरी) में घर के निर्देश लिखिए: दवाई, कब लेनी है, कब वापस आना है। जो बात दस्तावेज़ में नहीं है उसके लिए "डॉक्टर से पूछें" लिखिए। कुछ अपनी तरफ़ से मत जोड़िए।');
  }

  async appointment() {
    const text = this.source();
    if (!text) return;
    const reply = await this.ai(`Today is ${day()}. If this document asks for an appointment, reply with only JSON: ` +
      `{"patient":"","doctor":"one of ${this.doctors.join(', ')}","date":"YYYY-MM-DD","slot":"HH:MM"}. ` +
      'Leave unknown values empty. If it does not ask for one, reply NONE.', text);
    if (!reply) return;
    try {
      this.visit.set(JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1)));
    } catch {
      this.status.set('No appointment request found.');
    }
  }

  async book(patient: string, doctor: string, visitDate: string, slot: string) {
    if (!patient.trim() || !visitDate) { this.status.set('Fill the patient name and date.'); return; }
    try {
      await firstValueFrom(this.http.post(this.base + '/appointments', { patient: patient.trim(), doctor, visitDate, slot }));
      this.visit.set(null);
      this.status.set(`Booked: ${patient}, ${doctor}, ${visitDate} at ${slot}. Reload to see it in Booking.`);
    } catch (e: any) {
      this.status.set(e.status === 409 ? 'That slot is taken. Choose another.' : 'Booking failed. Check the date.');
    }
  }

  listen(box: HTMLTextAreaElement) {
    const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Speech) { this.status.set('This browser has no voice input. Type the note.'); return; }
    const rec = new Speech();
    rec.lang = 'hi-IN';
    rec.onresult = (e: any) => box.value = (box.value + ' ' + e.results[0][0].transcript).trim();
    rec.onerror = () => this.status.set('Could not hear. Allow the microphone and try again.');
    rec.onend = () => this.listening.set(false);
    this.listening.set(true);
    rec.start();
  }

  async makeNote(said: string) {
    if (!said.trim()) { this.status.set('Speak or type a note first.'); return; }
    this.kind.set('note');
    this.draft.set(await this.ai('Turn this staff note into one short clear task line in simple English. Keep names, numbers and times exactly. Give only the line.', said));
  }

  async addTask(title: string, assignee: string, days: number) {
    try {
      await firstValueFrom(this.http.post(this.base + '/tasks', { title: title.trim().slice(0, 200), assignee, dueDate: day(days) }));
      this.status.set('Task saved. It shows in Tasks after a reload.');
    } catch {
      this.status.set('Could not save the task.');
    }
  }

  copy(text: string) { navigator.clipboard?.writeText(text); }
  mail(text: string) { return `mailto:?subject=${encodeURIComponent('More information needed')}&body=${encodeURIComponent(text)}`; }
  print(text: string) {
    const page = window.open('', '_blank');
    if (!page) { this.status.set('Allow pop-ups for this site.'); return; }
    page.document.body.style.cssText = 'font:16px/1.6 sans-serif;white-space:pre-wrap;padding:30px';
    page.document.body.textContent = text;
    page.print();
  }
}
