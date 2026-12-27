import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode
} from "react";
import * as SecureStore from "expo-secure-store";
import api from "../services/api";
import type {
    AuthContextType,
    AuthSession,
    User
} from "../types/auth";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
    const [user, setUser] = useState<User | null>(null);
    const [accessToken, setAccessToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const setSession = useCallback(async (session: AuthSession) => {
        await SecureStore.setItemAsync(
            "accessToken",
            session.accessToken
        );

        await SecureStore.setItemAsync(
            "refreshToken",
            session.refreshToken
        );

        setAccessToken(session.accessToken);
        setUser(session.user);
    }, []);

    const clearSession = useCallback(async () => {
        await SecureStore.deleteItemAsync("accessToken");
        await SecureStore.deleteItemAsync("refreshToken");

        setAccessToken(null);
        setUser(null);
    }, []);

    const logout = useCallback(async () => {
        const token = accessToken;

        try {
            if (token) {
                await api.post(
                    "/users/logout-mobile-auth",
                    {},
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );
            }
        } finally {
            await clearSession();
        }
    }, [accessToken, clearSession]);

    useEffect(() => {
        const initializeAuth = async () => {
            try {
                const token = await SecureStore.getItemAsync("accessToken");

                if (!token) {
                    return;
                }

                const response = await api.get("/users/me", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                const currentUser =
                    response.data?.data?.user ??
                    response.data?.data;

                if (!currentUser?._id) {
                    await clearSession();
                    return;
                }

                setAccessToken(token);
                setUser(currentUser);
            } catch {
                await clearSession();
            } finally {
                setIsLoading(false);
            }
        };

        initializeAuth();
    }, [clearSession]);

    const value = useMemo<AuthContextType>(() => ({
        user,
        accessToken,
        isAuthenticated: !!user && !!accessToken,
        isLoading,
        setSession,
        logout
    }), [user, accessToken, isLoading, setSession, logout]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }

    return context;
};