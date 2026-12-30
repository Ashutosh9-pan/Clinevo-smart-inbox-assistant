import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnInit, inject, signal } from '@angular/core';

@Component({
  selector: 'app-reply',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="box">
    <div class="head"><span class="icon">✉️</span><div><b>Send reply</b><small>Goes by email after your review</small></div></div>
    <div class="body">
      <p class="muted" *ngIf="!reviewed()">🔒 Accept or override the classification first.</p>
      <ng-container *ngIf="reviewed()">
        <label>To<input #to type="email" placeholder="name@example.com" [value]="address"></label>
        <label>Subject<input #subject [value]="'Re: ' + item.subject"></label>
        <label>Message<textarea #message rows="7">Hello,

We have received your message and our team has reviewed it.

Regards,
Clinevo team</textarea></label>
        <button type="button" [disabled]="busy()" (click)="send(to.value, subject.value, message.value)">
          {{ busy() ? 'Sending...' : '🚀 Send email' }}
        </button>
      </ng-container>
      <p class="note" *ngIf="status()" [class.bad]="failed()">{{ status() }}</p>
    </div>
  </div>`,
  styles: [`.box{margin-top:16px;border-radius:20px;overflow:hidden;background:#fff;color:#1e293b;box-shadow:0 12px 30px rgba(79,70,229,.18)}
  .head{display:flex;align-items:center;gap:12px;padding:16px 20px;color:#fff;background:linear-gradient(135deg,#4f46e5,#0ea5e9)}
  .head small{display:block;opacity:.85}.icon{font-size:24px;padding:6px 10px;border-radius:14px;background:rgba(255,255,255,.2)}
  .body{display:flex;flex-direction:column;gap:14px;padding:20px}
  label{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#4338ca}
  input,textarea{padding:12px 14px;border:2px solid #e0e7ff;border-radius:12px;background:#f8faff;font:inherit;font-size:14px;font-weight:400;text-transform:none;letter-spacing:normal;color:#1e293b;resize:vertical}
  button{align-self:flex-end;padding:12px 24px;cursor:pointer}.muted{margin:0;color:#64748b}
  .note{margin:0;padding:10px 14px;border-radius:12px;background:#dcfce7;color:#166534;font-weight:700}.note.bad{background:#fee2e2;color:#b91c1c}`]
})
export class ReplyComponent implements OnInit {
  @Input() item: any;
  // passed on its own so the box refreshes as soon as Accept/Override changes it
  @Input() decision: string | undefined;
  private http = inject(HttpClient);
  address = '';
  busy = signal(false);
  status = signal('');
  failed = signal(false);

  ngOnInit() {
    this.address = (this.item.sender || '').match(/[^\s<>]+@[^\s<>]+/)?.[0] || '';
  }

  reviewed() {
    return ['ACCEPTED', 'OVERRIDDEN'].includes(this.decision ?? '');
  }

  send(to: string, subject: string, message: string) {
    const base = location.port === '4200' ? 'http://localhost:8080' : '';
    this.busy.set(true);
    this.status.set('');
    this.http.post(`${base}/api/inbox/${this.item.id}/reply`, { to: to.trim(), subject, message }).subscribe({
      next: () => this.done('Email sent.', false),
      error: e => this.done(
        e.status === 403 ? 'Only admin or doctor can send email.'
          : e.status === 503 ? 'Email is not set up on the server.'
          : 'Email not sent. Check the address and Render logs.', true)
    });
  }

  private done(text: string, failed: boolean) {
    this.busy.set(false);
    this.status.set(text);
    this.failed.set(failed);
  }
}
