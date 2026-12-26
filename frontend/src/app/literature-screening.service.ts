import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LiteratureCase {
  caseNumber: number;
  identifiablePatientCase: boolean;
  screeningDecision: string;
  relevanceReason: string;
  summary: string;
  source: string;
  caseTextPreview: string;
}

export interface LiteratureScreenResult {
  fileName: string;
  isPublishedArticle: boolean;
  referencesRemoved: boolean;
  articleReason: string;
  screeningDecision: string;
  identifiableCaseCount: number;
  cases: LiteratureCase[];
}

@Injectable({
  providedIn: 'root'
})
export class LiteratureScreeningService {

  private apiUrl = (location.port === '4200' ? 'http://localhost:8080' : '') + '/api/literature';

  constructor(private http: HttpClient) {}

  screenArticle(file: File): Observable<LiteratureScreenResult> {

    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<LiteratureScreenResult>(
      `${this.apiUrl}/screen`,
      formData
    );
  }

  screenBatch(files: File[]): Observable<any> {

    const formData = new FormData();

    files.forEach(file => {
      formData.append('files', file);
    });

    return this.http.post<any>(
      `${this.apiUrl}/screen-batch`,
      formData
    );
  }
}