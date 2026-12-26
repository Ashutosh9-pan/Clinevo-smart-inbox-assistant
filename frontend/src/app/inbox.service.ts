import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AuditLog {
  id: number;
  inboxItemId: number;
  action: string;
  previousClassification: string;
  newClassification: string;
  previousDecision: string;
  newDecision: string;
  timestamp: string;
  details: string;
}

export interface InboxItem {
  id: number;
  sender: string;
  subject: string;
  emailDate: string | null;
  body: string;
  attachmentName: string | null;
  attachmentType: string | null;

  // Primary classification
  classification: string;

  // Multi-label classifications
  classifications: string | null;

  classificationConfidence: number;
  classificationReason: string;
  aiSummary: string;
  extractedText: string | null;
  extractedFacts: string | null;
  sourceReferences: string | null;
  reviewerDecision: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class InboxService {

  private apiUrl = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/inbox';

  constructor(private http: HttpClient) {}

  // =========================================================
  // GET ALL INBOX ITEMS
  // =========================================================
  getInboxItems(): Observable<InboxItem[]> {
    return this.http.get<InboxItem[]>(this.apiUrl);
  }

  // =========================================================
  // UPLOAD PDF
  // =========================================================
  uploadPdf(file: File): Observable<InboxItem> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<InboxItem>(
      `${this.apiUrl}/upload-pdf`,
      formData
    );
  }

  // =========================================================
  // ACCEPT ITEM
  // =========================================================
  acceptItem(id: number): Observable<InboxItem> {
    return this.http.put<InboxItem>(
      `${this.apiUrl}/${id}/accept`,
      {}
    );
  }

  // =========================================================
  // OVERRIDE CLASSIFICATION
  // =========================================================
  overrideItem(
    id: number,
    classification: string
  ): Observable<InboxItem> {
    return this.http.put<InboxItem>(
      `${this.apiUrl}/${id}/override`,
      {},
      {
        params: {
          classification
        }
      }
    );
  }

  // =========================================================
  // GET AUDIT LOGS
  // =========================================================
  getAuditLogs(id: number): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(
      `${this.apiUrl}/${id}/audit`
    );
  }

  // =========================================================
  // DELETE SINGLE INBOX ITEM
  // =========================================================
  deleteItem(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}`
    );
  }

  // =========================================================
  // CLEAR ALL INBOX ITEMS
  // =========================================================
  clearAllItems(): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/clear`
    );
  }
}