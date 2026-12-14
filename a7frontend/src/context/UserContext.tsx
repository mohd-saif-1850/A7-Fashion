import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import type { IUser, UserContextType } from "../types/user";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<IUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch authenticated user
    const refreshUser = useCallback(async () => {
        try {
            if (!API_URL) {
                throw new Error("Backend API URL is not configured.");
            }

            const response = await fetch(`${API_URL}/users/me`, {
                method: "GET",
                credentials: "include",
            });

            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    setUser(null);
                }
                return;
            }

            const result = await response.json();
            const currentUser = result.data?.user ?? result.user;

            setUser(currentUser?._id ? currentUser : null);
        } catch (error) {
            console.error("Failed to fetch user:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Refresh session after login
    const setSession = useCallback(async () => {
        setIsLoading(true);
        await refreshUser();
    }, [refreshUser]);

    // Logout
    const logout = useCallback(async () => {
        if (!API_URL) {
            throw new Error("Backend API URL is not configured.");
        }

        try {
            const response = await fetch(`${API_URL}/users/logout`, {
                method: "POST",
                credentials: "include",
            });

            const result = await response.json().catch(() => null);

            console.log("Logout HTTP status:", response.status);
            console.log("Logout API response:", result);

            if (!response.ok) {
                throw new Error(
                    result?.message ||
                    `Logout failed with status ${response.status}`
                );
            }

            setUser(null);
        } catch (error) {
            console.error("Logout failed:", error);
            throw error;
        }
    }, []);

    // Initial authentication check
    useEffect(() => {
        void refreshUser();
    }, [refreshUser]);

    return (
        <UserContext.Provider
            value={{
                user,
                isAuthenticated: !!user,
                isLoading,
                setSession,
                refreshUser,
                logout,
            }}
        >
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => {
    const context = useContext(UserContext);

    if (!context) {
        throw new Error("useUser must be used within UserProvider");
    }

    return context;
};