import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { EditRequest, CreateEditRequest } from '../models/document.model';

@Injectable({
    providedIn: 'root'
})
export class EditRequestService {
    private readonly API_URL = `${environment.apiUrl}/edit-requests`;

    constructor(private http: HttpClient) { }

    /**
     * Create a new edit request (for editors)
     */
    create(request: CreateEditRequest): Observable<EditRequest> {
        return this.http.post<EditRequest>(this.API_URL, request);
    }

    /**
     * Get all pending edit requests (for admins)
     */
    getAllPending(): Observable<EditRequest[]> {
        return this.http.get<EditRequest[]>(this.API_URL);
    }

    /**
     * Get your own edit requests
     */
    getMyRequests(): Observable<EditRequest[]> {
        return this.http.get<EditRequest[]>(`${this.API_URL}/my-requests`);
    }

    /**
     * Get a specific edit request
     */
    getById(id: string): Observable<EditRequest> {
        return this.http.get<EditRequest>(`${this.API_URL}/${id}`);
    }

    /**
     * Approve an edit request (for admins)
     */
    approve(id: string): Observable<EditRequest> {
        return this.http.post<EditRequest>(`${this.API_URL}/${id}/approve`, {});
    }

    /**
     * Reject an edit request (for admins)
     */
    reject(id: string, comment?: string): Observable<EditRequest> {
        return this.http.post<EditRequest>(`${this.API_URL}/${id}/reject`, { comment });
    }

    /**
     * Cancel your own pending edit request
     */
    cancel(id: string): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`${this.API_URL}/${id}`);
    }
}
