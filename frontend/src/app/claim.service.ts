import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type ClaimStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED' | 'CLOSED';

export interface Claim {
  id?: number;
  claimNumber: string;
  title: string;
  description: string;
  status: ClaimStatus;
  createdBy?: number;
  assignedTo?: number;
  createdAt?: string;
  expiresAt?: string;
}

export interface ClaimNote {
  id: number;
  claimId: number;
  note: string;
  createdBy?: number | null;
  createdAt: string;
}

export interface ClaimDocument {
  id: number;
  claimId: number;
  fileName: string;
  uploadedAt: string;
}

@Injectable({ providedIn: 'root' })
export class ClaimService {
  private readonly baseUrl = 'http://localhost:8080/api/v1/claims';

  constructor(private readonly http: HttpClient) {}

  getAllClaims(): Observable<Claim[]> {
    return this.http.get<Claim[]>(this.baseUrl);
  }

  getNotes(claimId: number): Observable<ClaimNote[]> {
    return this.http.get<ClaimNote[]>(`${this.baseUrl}/${claimId}/notes`);
  }

  getDocuments(claimId: number): Observable<ClaimDocument[]> {
    return this.http.get<ClaimDocument[]>(`${this.baseUrl}/${claimId}/documents`);
  }

  addNote(claimId: number, note: string): Observable<ClaimNote> {
    return this.http.post<ClaimNote>(`${this.baseUrl}/${claimId}/notes`, { note });
  }

  uploadDocument(claimId: number, file: File): Observable<ClaimDocument> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<ClaimDocument>(`${this.baseUrl}/${claimId}/documents`, formData);
  }
  createClaim(claim: Claim): Observable<Claim> {
    return this.http.post<Claim>(this.baseUrl, claim);
  }

  deleteClaim(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getClaimsByStatus(status: string): Observable<Claim[]> {
    return this.http.get<Claim[]>(`${this.baseUrl}/status/${status}`);
  }
}