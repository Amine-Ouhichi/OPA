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
    canRequestEdit?: boolean;  // Escalation: can request edit on documents user doesn't own
}

export interface CreateDocumentRequest {
    title: string;
    content: string;
    classification: 'public' | 'internal' | 'confidential';
}

export interface EditRequest {
    id: string;
    documentId: string;
    originalDocumentTitle: string;
    requestedBy: string;
    proposedTitle: string;
    proposedContent: string;
    proposedClassification: 'public' | 'internal' | 'confidential';
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reviewedBy?: string;
    reviewComment?: string;
    createdAt: string;
    reviewedAt?: string;
}

export interface CreateEditRequest {
    documentId: string;
    proposedTitle: string;
    proposedContent: string;
    proposedClassification: 'public' | 'internal' | 'confidential';
}

