import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

interface IUser {
    _id: string;
    name: string;
    walletBalance: number;
}

const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);

const Wallet = () => {
    const { accessToken, isAuthenticated } = useAuth();

    const [user, setUser] = useState<IUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchWallet = useCallback(async (refresh = false) => {
        try {
            if (refresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            if (!accessToken || !isAuthenticated) {
                setError("Please sign in to view your wallet.");
                setUser(null);
                return;
            }

            const response = await api.get("/users/me", {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            });

            const userData =
                response.data?.data?.user ??
                response.data?.data ??
                response.data?.user;

            if (
                !userData ||
                typeof userData.walletBalance !== "number"
            ) {
                throw new Error("Unable to load your wallet.");
            }

            setUser(userData);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.status === 401
                        ? "Your session has expired. Please sign in again."
                        : err.response?.data?.message ||
                          "Unable to load your wallet. Please try again."
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [accessToken, isAuthenticated]);

    useEffect(() => {
        void fetchWallet();
    }, [fetchWallet]);

    const balance = Number(user?.walletBalance ?? 0);

    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <StatusBar
                barStyle="dark-content"
            />

            <ScrollView
                style={styles.container}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void fetchWallet(true)}
                        tintColor="#171717"
                    />
                }
            >
                <View style={styles.header}>
                    <View style={styles.headerText}>
                        <Text style={styles.eyebrow}>MY ACCOUNT</Text>
                        <Text style={styles.heading}>My Wallet</Text>
                        <Text style={styles.subtitle}>
                            Your balance and shopping rewards, all in one place.
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.refreshButton}
                        onPress={() => void fetchWallet(true)}
                        disabled={loading || refreshing}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="refresh"
                            size={17}
                            color="#171717"
                        />
                        <Text style={styles.refreshText}>Refresh</Text>
                    </TouchableOpacity>
                </View>

                {error ? (
                    <View style={styles.errorBox}>
                        <View style={styles.errorContent}>
                            <Ionicons
                                name="alert-circle-outline"
                                size={22}
                                color="#DC2626"
                            />
                            <Text style={styles.errorText}>{error}</Text>
                        </View>

                        <TouchableOpacity
                            onPress={() => void fetchWallet()}
                            style={styles.retryButton}
                        >
                            <Text style={styles.retryText}>Try again</Text>
                        </TouchableOpacity>
                    </View>
                ) : null}

                <View style={styles.walletCard}>
                    <View style={styles.decorCircleOne} />
                    <View style={styles.decorCircleTwo} />

                    <View style={styles.walletCardContent}>
                        <View style={styles.walletTop}>
                            <View style={styles.walletBrand}>
                                <View style={styles.walletIcon}>
                                    <Ionicons
                                        name="card-outline"
                                        size={25}
                                        color="#FFFFFF"
                                    />
                                </View>

                                <View>
                                    <Text style={styles.walletTitle}>
                                        A7 Wallet
                                    </Text>
                                    <Text style={styles.walletDescription}>
                                        Your shopping balance
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.walletBadge}>
                                <Text style={styles.walletBadgeText}>
                                    WALLET
                                </Text>
                            </View>
                        </View>

                        <View style={styles.balanceContainer}>
                            <Text style={styles.balanceLabel}>
                                AVAILABLE BALANCE
                            </Text>

                            {loading ? (
                                <ActivityIndicator
                                    color="#FFFFFF"
                                    size="large"
                                    style={styles.balanceLoader}
                                />
                            ) : (
                                <Text style={styles.balanceAmount}>
                                    {formatPrice(balance)}
                                </Text>
                            )}
                        </View>

                        <View style={styles.walletFooter}>
                            <View>
                                <Text style={styles.holderLabel}>
                                    WALLET HOLDER
                                </Text>
                                <Text style={styles.holderName}>
                                    {loading
                                        ? "Loading..."
                                        : user?.name || "Customer"}
                                </Text>
                            </View>

                            <Text style={styles.brandText}>
                                A7 FASHION
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.benefitsContainer}>
                    <View style={styles.benefitCard}>
                        <View style={styles.benefitIcon}>
                            <Ionicons
                                name="gift-outline"
                                size={24}
                                color="#171717"
                            />
                        </View>

                        <View style={styles.benefitContent}>
                            <Text style={styles.benefitTitle}>
                                Exclusive Rewards
                            </Text>
                            <Text style={styles.benefitDescription}>
                                Enjoy exciting wallet rewards on eligible
                                purchases, successful orders and referrals.
                            </Text>
                        </View>

                        <Ionicons
                            name="chevron-forward"
                            size={19}
                            color="#A3A3A3"
                        />
                    </View>

                    <View style={styles.benefitCard}>
                        <View style={styles.benefitIcon}>
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={24}
                                color="#171717"
                            />
                        </View>

                        <View style={styles.benefitContent}>
                            <Text style={styles.benefitTitle}>
                                Safe & Secure
                            </Text>
                            <Text style={styles.benefitDescription}>
                                Your wallet balance stays connected to your
                                personal shopping account.
                            </Text>
                        </View>

                        <Ionicons
                            name="chevron-forward"
                            size={19}
                            color="#A3A3A3"
                        />
                    </View>
                </View>

                <View style={styles.activityCard}>
                    <View style={styles.activityHeader}>
                        <View>
                            <Text style={styles.activityTitle}>
                                Wallet Activity
                            </Text>
                            <Text style={styles.activitySubtitle}>
                                Your recent wallet activity.
                            </Text>
                        </View>

                        <View style={styles.activityHeaderIcon}>
                            <Ionicons
                                name="arrow-down"
                                size={21}
                                color="#525252"
                            />
                        </View>
                    </View>

                    <View style={styles.emptyActivity}>
                        <View style={styles.emptyIcon}>
                            <Ionicons
                                name="card-outline"
                                size={29}
                                color="#737373"
                            />
                        </View>

                        <Text style={styles.emptyTitle}>
                            Nothing to show yet
                        </Text>

                        <Text style={styles.emptyDescription}>
                            Your wallet activity will appear here as you earn
                            rewards and use your wallet.
                        </Text>
                    </View>
                </View>

                <View style={styles.securityFooter}>
                    <Ionicons
                        name="shield-checkmark-outline"
                        size={15}
                        color="#A3A3A3"
                    />
                    <Text style={styles.securityText}>
                        Your account is protected.
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#F8F8F8"
    },
    container: {
        flex: 1
    },
    content: {
        paddingHorizontal: 18,
        paddingTop: 22,
        paddingBottom: 45
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-end",
        marginBottom: 28,
        gap: 12
    },
    headerText: {
        flex: 1
    },
    eyebrow: {
        fontSize: 10,
        fontWeight: "800",
        letterSpacing: 3,
        color: "#A3A3A3",
        marginBottom: 8
    },
    heading: {
        fontSize: 32,
        fontWeight: "800",
        color: "#171717",
        letterSpacing: -1
    },
    subtitle: {
        fontSize: 12,
        color: "#737373",
        marginTop: 7,
        lineHeight: 19
    },
    refreshButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        paddingHorizontal: 12,
        paddingVertical: 11,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E5E5",
        borderRadius: 12
    },
    refreshText: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "700"
    },
    errorBox: {
        backgroundColor: "#FEF2F2",
        borderColor: "#FECACA",
        borderWidth: 1,
        borderRadius: 15,
        padding: 15,
        marginBottom: 20,
        gap: 12
    },
    errorContent: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10
    },
    errorText: {
        flex: 1,
        color: "#B91C1C",
        fontSize: 13,
        lineHeight: 19
    },
    retryButton: {
        alignSelf: "flex-end"
    },
    retryText: {
        color: "#B91C1C",
        fontSize: 13,
        fontWeight: "800",
        textDecorationLine: "underline"
    },
    walletCard: {
        backgroundColor: "#151515",
        borderRadius: 27,
        overflow: "hidden",
        minHeight: 310
    },
    decorCircleOne: {
        position: "absolute",
        width: 270,
        height: 270,
        borderRadius: 135,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.07)",
        right: -105,
        top: -105
    },
    decorCircleTwo: {
        position: "absolute",
        width: 205,
        height: 205,
        borderRadius: 103,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.07)",
        right: -65,
        top: -65
    },
    walletCardContent: {
        padding: 24,
        flex: 1
    },
    walletTop: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    walletBrand: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12
    },
    walletIcon: {
        width: 49,
        height: 49,
        borderRadius: 15,
        backgroundColor: "rgba(255,255,255,0.09)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.12)",
        alignItems: "center",
        justifyContent: "center"
    },
    walletTitle: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "800"
    },
    walletDescription: {
        color: "#A3A3A3",
        fontSize: 11,
        marginTop: 4
    },
    walletBadge: {
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
        paddingHorizontal: 12,
        paddingVertical: 7
    },
    walletBadgeText: {
        color: "#D4D4D4",
        fontSize: 9,
        fontWeight: "800",
        letterSpacing: 1.5
    },
    balanceContainer: {
        marginTop: 45,
        marginBottom: 40
    },
    balanceLabel: {
        color: "#A3A3A3",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 2
    },
    balanceAmount: {
        color: "#FFFFFF",
        fontSize: 36,
        fontWeight: "800",
        letterSpacing: -1,
        marginTop: 12
    },
    balanceLoader: {
        alignSelf: "flex-start",
        marginTop: 17
    },
    walletFooter: {
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.12)",
        paddingTop: 20,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-end"
    },
    holderLabel: {
        color: "#737373",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    holderName: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
        marginTop: 8
    },
    brandText: {
        color: "#D4D4D4",
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 2
    },
    benefitsContainer: {
        marginTop: 22,
        gap: 14
    },
    benefitCard: {
        flexDirection: "row",
        alignItems: "flex-start",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E5E5",
        borderRadius: 18,
        padding: 17,
        gap: 13
    },
    benefitIcon: {
        width: 46,
        height: 46,
        borderRadius: 13,
        backgroundColor: "#F4F4F4",
        alignItems: "center",
        justifyContent: "center"
    },
    benefitContent: {
        flex: 1
    },
    benefitTitle: {
        fontSize: 14,
        color: "#171717",
        fontWeight: "800"
    },
    benefitDescription: {
        color: "#737373",
        fontSize: 12,
        lineHeight: 19,
        marginTop: 7
    },
    activityCard: {
        marginTop: 28,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E5E5",
        borderRadius: 22,
        overflow: "hidden"
    },
    activityHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 19,
        paddingVertical: 20,
        borderBottomWidth: 1,
        borderBottomColor: "#F0F0F0"
    },
    activityTitle: {
        color: "#171717",
        fontSize: 17,
        fontWeight: "800"
    },
    activitySubtitle: {
        color: "#737373",
        fontSize: 12,
        marginTop: 5
    },
    activityHeaderIcon: {
        width: 42,
        height: 42,
        borderRadius: 13,
        backgroundColor: "#F5F5F5",
        alignItems: "center",
        justifyContent: "center"
    },
    emptyActivity: {
        alignItems: "center",
        paddingHorizontal: 25,
        paddingVertical: 42
    },
    emptyIcon: {
        width: 65,
        height: 65,
        borderRadius: 33,
        backgroundColor: "#F3F3F3",
        alignItems: "center",
        justifyContent: "center"
    },
    emptyTitle: {
        color: "#171717",
        fontSize: 15,
        fontWeight: "800",
        marginTop: 17
    },
    emptyDescription: {
        color: "#737373",
        fontSize: 12,
        textAlign: "center",
        lineHeight: 19,
        marginTop: 8
    },
    securityFooter: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 7,
        marginTop: 26
    },
    securityText: {
        color: "#A3A3A3",
        fontSize: 11
    }
});

export default Wallet;