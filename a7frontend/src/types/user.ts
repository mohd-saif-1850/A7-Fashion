export interface IUser {
    _id: string;
    name: string;
    email: string;
    phoneNumber?: string;
    role: "user" | "admin" | "team";
    isEmailVerified?: boolean;
    isPhoneVerified?: boolean;
    referralCode?: string;
    walletBalance?: number;
}

export interface UserContextType {
    user: IUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    setSession: () => Promise<void>;
    refreshUser: () => Promise<void>;
    logout: () => void;
}