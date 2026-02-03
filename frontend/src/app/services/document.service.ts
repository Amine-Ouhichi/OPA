import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { Document, CreateDocumentRequest } from '../models/document.model';

@Injectable({
    providedIn: 'root'
})
export class DocumentService {
    private readonly API_URL = `${environment.apiUrl}/documents`;

    constructor(private http: HttpClient) { }

    getAll(): Observable<Document[]> {
        return this.http.get<Document[]>(this.API_URL);
    }

    getById(id: string): Observable<Document> {
        return this.http.get<Document>(`${this.API_URL}/${id}`);
    }

    create(document: CreateDocumentRequest): Observable<Document> {
        return this.http.post<Document>(this.API_URL, document);
    }

    update(id: string, document: Partial<Document>): Observable<Document> {
        return this.http.put<Document>(`${this.API_URL}/${id}`, document);
    }

    delete(id: string): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`${this.API_URL}/${id}`);
    }

    getPermissions(id: string): Observable<any> {
        return this.http.get(`${this.API_URL}/${id}/permissions`);
    }
}
