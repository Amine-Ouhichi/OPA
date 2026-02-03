export interface User {
    username: string;
    role: 'admin' | 'editor' | 'viewer';
    token?: string;
}

export interface LoginRequest {
    username: string;
    password: string;
}

export interface LoginResponse {
    username: string;
    role: string;
    token: string;
    message: string;
}
