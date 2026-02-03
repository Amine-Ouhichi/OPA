export interface Document {
    id: string;
    title: string;
    content: string;
    owner: string;
    classification: 'public' | 'internal' | 'confidential';
    createdAt?: string;
    updatedAt?: string;
    canRead?: boolean;
    canUpdate?: boolean;
    canDelete?: boolean;
}

export interface CreateDocumentRequest {
    title: string;
    content: string;
    classification: 'public' | 'internal' | 'confidential';
}
