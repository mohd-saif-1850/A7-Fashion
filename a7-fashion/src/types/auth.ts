export interface User {
    _id: string;
    name?: string;
    email: string;
    phoneNumber?: string;
    role: "user" | "admin";
    isNew?: boolean;
    referralCode?: string;
    walletBalance?: number;
    isEmailVerified?: boolean;
    isPhoneVerified?: boolean;
}

export interface AuthSession {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export interface AuthContextType {
    user: User | null;
    accessToken: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    setSession: (session: AuthSession) => Promise<void>;
    logout: () => Promise<void>;
}