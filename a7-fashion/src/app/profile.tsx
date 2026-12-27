import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types/auth";

interface Feedback {
    title: string;
    message: string;
    success: boolean;
}

const Profile = () => {
    const router = useRouter();
    const {
        user,
        isAuthenticated,
        isLoading,
        accessToken,
        logout
    } = useAuth();

    const [profile, setProfile] = useState<User | null>(user);
    const [copied, setCopied] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [name, setName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [saving, setSaving] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState<Feedback | null>(null);

    useEffect(() => {
        setProfile(user);
    }, [user]);

    const getAuthConfig = useCallback(() => ({
        headers: {
            Authorization: `Bearer ${accessToken}`
        }
    }), [accessToken]);

    const refreshProfile = useCallback(async () => {
        const response = await api.get(
            "/users/me",
            getAuthConfig()
        );

        const currentUser =
            response.data?.data?.user ??
            response.data?.data ??
            response.data?.user;

        if (!currentUser?._id) {
            throw new Error("Unable to refresh your profile.");
        }

        setProfile(currentUser);
    }, [getAuthConfig]);

    const copyReferralCode = async () => {
        if (!profile?.referralCode) return;

        try {
            await Clipboard.setStringAsync(profile.referralCode);
            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch {
            setFeedback({
                title: "Unable to Copy",
                message: "We couldn't copy your referral code.",
                success: false
            });
        }
    };

    const openEditModal = () => {
        if (!profile) return;

        setName(profile.name || "");
        setPhoneNumber(profile.phoneNumber || "");
        setError("");
        setEditOpen(true);
    };

    const handleUpdate = async () => {
        setError("");

        const trimmedName = name.trim();
        const trimmedPhone = phoneNumber.trim();

        if (trimmedName.length < 2 || trimmedName.length > 30) {
            setError("Name must be between 2 and 30 characters.");
            return;
        }

        if (!/^\+?[1-9]\d{7,14}$/.test(trimmedPhone)) {
            setError("Please enter a valid phone number.");
            return;
        }

        const nameChanged = trimmedName !== profile?.name;
        const phoneChanged = trimmedPhone !== profile?.phoneNumber;

        if (!nameChanged && !phoneChanged) {
            setError("No changes have been made.");
            return;
        }

        try {
            setSaving(true);

            const response = await api.patch(
                "/users/update-user-details",
                {
                    name: trimmedName,
                    phoneNumber: trimmedPhone
                },
                getAuthConfig()
            );

            if (response.data?.success === false) {
                throw new Error(
                    response.data?.message || "Failed to update your details."
                );
            }

            await refreshProfile();

            setEditOpen(false);

            setFeedback({
                title: "Profile Updated",
                message: "Your account details have been updated successfully.",
                success: true
            });
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            await logout();
            router.replace("/login");
        } catch {
            setFeedback({
                title: "Logout Failed",
                message: "Unable to sign out. Please try again.",
                success: false
            });
        } finally {
            setLoggingOut(false);
        }
    };

    if (isLoading) {
        return (
            <SafeAreaView style={styles.centerContainer}>
                <StatusBar barStyle="dark-content" />
                <ActivityIndicator size="large" color="#C5A878" />
                <Text style={styles.loadingText}>
                    LOADING YOUR ACCOUNT
                </Text>
            </SafeAreaView>
        );
    }

    if (!isAuthenticated || !profile) {
        return (
            <SafeAreaView style={styles.centerContainer}>
                <StatusBar barStyle="dark-content" />
                <Text style={styles.brandText}>A7 FASHION</Text>

                <Text style={styles.authTitle}>
                    Your account awaits.
                </Text>

                <Text style={styles.authDescription}>
                    Sign in to access your profile, orders, wallet and personal details.
                </Text>

                <Pressable
                    style={styles.primaryButton}
                    onPress={() => router.push("/login")}
                >
                    <Text style={styles.primaryButtonText}>
                        SIGN IN
                    </Text>
                    <Ionicons
                        name="arrow-forward"
                        size={17}
                        color="#FFFFFF"
                    />
                </Pressable>
            </SafeAreaView>
        );
    }

    const shortcuts = [
        {
            title: "My Orders",
            description: "Track and manage your purchases.",
            icon: "bag-handle-outline" as const,
            route: "/orders"
        },
        {
            title: "Shopping Cart",
            description: "View your selected items.",
            icon: "cart-outline" as const,
            route: "/cart"
        },
        {
            title: "My Wallet",
            description: "Check your available balance.",
            icon: "wallet-outline" as const,
            route: "/wallet"
        }
    ];

    const walletBalance = profile.walletBalance ?? 0;

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <StatusBar
                barStyle="dark-content"
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.topHeader}>
                    <View>
                        <Text style={styles.brandText}>
                            A7 FASHION
                        </Text>
                        <Text style={styles.headerTitle}>
                            My Account
                        </Text>
                    </View>

                    <Pressable
                        style={styles.headerIcon}
                        onPress={() => router.push("/")}
                    >
                        <Ionicons
                            name="home-outline"
                            size={21}
                            color="#171717"
                        />
                    </Pressable>
                </View>

                <View style={styles.profileCard}>
                    <View style={styles.profileDark}>
                        <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                                {profile.name?.charAt(0)?.toUpperCase() || "U"}
                            </Text>
                        </View>

                        <Text style={styles.profileName}>
                            {profile.name || "Welcome"}
                        </Text>

                        <Text style={styles.profileEmail}>
                            {profile.email}
                        </Text>

                        <View style={styles.memberBadge}>
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={14}
                                color="#D9BE94"
                            />
                            <Text style={styles.memberBadgeText}>
                                A7 MEMBER
                            </Text>
                        </View>
                    </View>

                    <View style={styles.profileDetails}>
                        <Text style={styles.sectionEyebrow}>
                            ACCOUNT STATUS
                        </Text>

                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>
                                Email verification
                            </Text>
                            <View style={styles.statusValue}>
                                <View
                                    style={[
                                        styles.statusDot,
                                        {
                                            backgroundColor: profile.isEmailVerified
                                                ? "#24834A"
                                                : "#DC4545"
                                        }
                                    ]}
                                />
                                <Text
                                    style={[
                                        styles.statusText,
                                        {
                                            color: profile.isEmailVerified
                                                ? "#24834A"
                                                : "#DC4545"
                                        }
                                    ]}
                                >
                                    {profile.isEmailVerified ? "Verified" : "Pending"}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>
                                Phone verification
                            </Text>
                            <View style={styles.statusValue}>
                                <View
                                    style={[
                                        styles.statusDot,
                                        {
                                            backgroundColor: profile.isPhoneVerified
                                                ? "#24834A"
                                                : "#DC4545"
                                        }
                                    ]}
                                />
                                <Text
                                    style={[
                                        styles.statusText,
                                        {
                                            color: profile.isPhoneVerified
                                                ? "#24834A"
                                                : "#DC4545"
                                        }
                                    ]}
                                >
                                    {profile.isPhoneVerified ? "Verified" : "Pending"}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.sectionDivider} />

                        <Text style={styles.sectionEyebrow}>
                            REFERRAL CODE
                        </Text>

                        <View style={styles.referralBox}>
                            <Text
                                style={styles.referralCode}
                                numberOfLines={1}
                            >
                                {profile.referralCode || "Not available"}
                            </Text>

                            <Pressable
                                onPress={copyReferralCode}
                                disabled={!profile.referralCode}
                                style={styles.copyButton}
                            >
                                <Ionicons
                                    name={copied ? "checkmark" : "copy-outline"}
                                    size={17}
                                    color="#A18457"
                                />
                                <Text style={styles.copyText}>
                                    {copied ? "COPIED" : "COPY"}
                                </Text>
                            </Pressable>
                        </View>

                        <Pressable
                            style={styles.logoutButton}
                            onPress={() => void handleLogout()}
                            disabled={loggingOut}
                        >
                            {loggingOut ? (
                                <ActivityIndicator color="#B42323" />
                            ) : (
                                <>
                                    <Ionicons
                                        name="log-out-outline"
                                        size={18}
                                        color="#B42323"
                                    />
                                    <Text style={styles.logoutText}>
                                        SIGN OUT
                                    </Text>
                                </>
                            )}
                        </Pressable>
                    </View>
                </View>

                <View style={styles.walletCard}>
                    <View style={styles.walletDecor}>
                        <Text style={styles.walletDecorText}>A</Text>
                    </View>

                    <View style={styles.walletContent}>
                        <View style={styles.walletHeading}>
                            <Ionicons
                                name="card-outline"
                                size={19}
                                color="#796747"
                            />
                            <Text style={styles.walletLabel}>
                                YOUR WALLET BALANCE
                            </Text>
                        </View>

                        <Text style={styles.walletAmount}>
                            ₹{walletBalance.toLocaleString("en-IN")}
                        </Text>

                        <Text style={styles.walletDescription}>
                            Available balance in your A7 wallet.
                        </Text>

                        <Pressable
                            style={styles.walletLink}
                            onPress={() => router.push("/wallet")}
                        >
                            <Text style={styles.walletLinkText}>
                                VIEW WALLET
                            </Text>
                            <Ionicons
                                name="arrow-forward"
                                size={15}
                                color="#5F4D30"
                            />
                        </Pressable>
                    </View>
                </View>

                <View style={styles.quickAccess}>
                    <Text style={styles.sectionEyebrowGold}>
                        YOUR ACCOUNT
                    </Text>

                    <Text style={styles.sectionTitle}>
                        Quick access.
                    </Text>

                    {shortcuts.map((item) => (
                        <Pressable
                            key={item.title}
                            style={({ pressed }) => [
                                styles.shortcutCard,
                                pressed && styles.pressedCard
                            ]}
                            onPress={() => router.push(item.route as never)}
                        >
                            <View style={styles.shortcutIcon}>
                                <Ionicons
                                    name={item.icon}
                                    size={23}
                                    color="#171717"
                                />
                            </View>

                            <View style={styles.shortcutContent}>
                                <Text style={styles.shortcutTitle}>
                                    {item.title}
                                </Text>
                                <Text style={styles.shortcutDescription}>
                                    {item.description}
                                </Text>
                            </View>

                            <Ionicons
                                name="arrow-forward"
                                size={19}
                                color="#A18457"
                            />
                        </Pressable>
                    ))}
                </View>

                <View style={styles.personalCard}>
                    <View style={styles.personalHeader}>
                        <View style={styles.personalHeading}>
                            <Text style={styles.sectionEyebrowGold}>
                                PERSONAL INFORMATION
                            </Text>
                            <Text style={styles.sectionTitle}>
                                Account details.
                            </Text>
                        </View>

                        <Pressable
                            style={styles.editButton}
                            onPress={openEditModal}
                        >
                            <Ionicons
                                name="create-outline"
                                size={16}
                                color="#171717"
                            />
                            <Text style={styles.editButtonText}>
                                EDIT
                            </Text>
                        </Pressable>
                    </View>

                    <Detail
                        icon="person-outline"
                        label="Full name"
                        value={profile.name || "Not provided"}
                    />

                    <Detail
                        icon="mail-outline"
                        label="Email address"
                        value={profile.email}
                    />

                    <Detail
                        icon="call-outline"
                        label="Phone number"
                        value={profile.phoneNumber || "Not provided"}
                    />

                    <Detail
                        icon="gift-outline"
                        label="Account type"
                        value={profile.role || "User"}
                    />
                </View>

                <View style={styles.bottomBanner}>
                    <Text style={styles.brandText}>
                        A7 FASHION
                    </Text>
                    <Text style={styles.bannerTitle}>
                        Style is a way to express yourself.
                    </Text>

                    <Pressable
                        style={styles.bannerButton}
                        onPress={() => router.push("/shop")}
                    >
                        <Text style={styles.bannerButtonText}>
                            EXPLORE COLLECTION
                        </Text>
                        <Ionicons
                            name="arrow-forward"
                            size={16}
                            color="#FFFFFF"
                        />
                    </Pressable>
                </View>
            </ScrollView>

            <Modal
                visible={editOpen}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => {
                    if (!saving) setEditOpen(false);
                }}
            >
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                    <View style={styles.editModal}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.brandText}>
                                    A7 FASHION
                                </Text>
                                <Text style={styles.modalTitle}>
                                    Edit profile.
                                </Text>
                            </View>

                            <Pressable
                                onPress={() => setEditOpen(false)}
                                disabled={saving}
                                style={styles.closeButton}
                            >
                                <Ionicons
                                    name="close"
                                    size={22}
                                    color="#555555"
                                />
                            </Pressable>
                        </View>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            <Text style={styles.inputLabel}>
                                FULL NAME
                            </Text>

                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Enter your full name"
                                placeholderTextColor="#999999"
                                maxLength={30}
                                autoCapitalize="words"
                            />

                            <Text style={styles.inputLabel}>
                                PHONE NUMBER
                            </Text>

                            <TextInput
                                style={styles.input}
                                value={phoneNumber}
                                onChangeText={setPhoneNumber}
                                placeholder="+91XXXXXXXXXX"
                                placeholderTextColor="#999999"
                                keyboardType="phone-pad"
                            />

                            <Text style={styles.helperText}>
                                Changing your phone number may require verification again.
                            </Text>

                            <Text style={styles.inputLabel}>
                                EMAIL ADDRESS
                            </Text>

                            <TextInput
                                style={[styles.input, styles.disabledInput]}
                                value={profile.email}
                                editable={false}
                            />

                            <Text style={styles.helperText}>
                                Email address cannot currently be changed.
                            </Text>

                            {error ? (
                                <View style={styles.errorBox}>
                                    <Ionicons
                                        name="alert-circle-outline"
                                        size={17}
                                        color="#B42323"
                                    />
                                    <Text style={styles.errorText}>
                                        {error}
                                    </Text>
                                </View>
                            ) : null}

                            <View style={styles.modalActions}>
                                <Pressable
                                    style={styles.cancelButton}
                                    onPress={() => setEditOpen(false)}
                                    disabled={saving}
                                >
                                    <Text style={styles.cancelText}>
                                        CANCEL
                                    </Text>
                                </Pressable>

                                <Pressable
                                    style={[
                                        styles.saveButton,
                                        saving && styles.saveButtonDisabled
                                    ]}
                                    onPress={() => void handleUpdate()}
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <>
                                            <Ionicons
                                                name="save-outline"
                                                size={17}
                                                color="#FFFFFF"
                                            />
                                            <Text style={styles.saveText}>
                                                SAVE CHANGES
                                            </Text>
                                        </>
                                    )}
                                </Pressable>
                            </View>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <Modal
                visible={!!feedback}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setFeedback(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.feedbackCard}>
                        <View
                            style={[
                                styles.feedbackIcon,
                                feedback?.success
                                    ? styles.feedbackSuccess
                                    : styles.feedbackError
                            ]}
                        >
                            <Ionicons
                                name={
                                    feedback?.success
                                        ? "checkmark"
                                        : "close"
                                }
                                size={28}
                                color="#FFFFFF"
                            />
                        </View>

                        <Text style={styles.feedbackTitle}>
                            {feedback?.title}
                        </Text>

                        <Text style={styles.feedbackMessage}>
                            {feedback?.message}
                        </Text>

                        <Pressable
                            style={styles.saveButton}
                            onPress={() => setFeedback(null)}
                        >
                            <Text style={styles.saveText}>
                                CONTINUE
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const Detail = ({
    icon,
    label,
    value
}: {
    icon: React.ComponentProps<typeof Ionicons>["name"];
    label: string;
    value: string;
}) => (
    <View style={styles.detailRow}>
        <View style={styles.detailIcon}>
            <Ionicons name={icon} size={19} color="#555555" />
        </View>

        <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text style={styles.detailValue}>{value}</Text>
        </View>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F7F4"
    },
    scrollContent: {
        paddingHorizontal: 18,
        paddingBottom: 35
    },
    centerContainer: {
        flex: 1,
        backgroundColor: "#F8F7F4",
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 30
    },
    loadingText: {
        marginTop: 16,
        color: "#777777",
        fontSize: 9,
        letterSpacing: 2
    },
    brandText: {
        color: "#A18457",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 3
    },
    topHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 22
    },
    headerTitle: {
        color: "#171717",
        fontSize: 27,
        fontFamily: "serif",
        marginTop: 5
    },
    headerIcon: {
        width: 43,
        height: 43,
        borderWidth: 1,
        borderColor: "#E9E4DB",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center"
    },
    profileCard: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E9E4DB",
        marginBottom: 22
    },
    profileDark: {
        backgroundColor: "#171717",
        paddingHorizontal: 25,
        paddingVertical: 30
    },
    avatar: {
        width: 65,
        height: 65,
        borderRadius: 33,
        borderWidth: 1,
        borderColor: "#C6A779",
        backgroundColor: "#292929",
        alignItems: "center",
        justifyContent: "center"
    },
    avatarText: {
        color: "#D9BE94",
        fontSize: 27,
        fontFamily: "serif"
    },
    profileName: {
        color: "#FFFFFF",
        fontSize: 29,
        fontFamily: "serif",
        marginTop: 20
    },
    profileEmail: {
        color: "#A3A3A3",
        fontSize: 11,
        marginTop: 7
    },
    memberBadge: {
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        borderWidth: 1,
        borderColor: "rgba(198,167,121,0.4)",
        paddingHorizontal: 12,
        paddingVertical: 9,
        marginTop: 18
    },
    memberBadgeText: {
        color: "#D9BE94",
        fontSize: 8,
        letterSpacing: 1.5,
        fontWeight: "700"
    },
    profileDetails: {
        padding: 23
    },
    sectionEyebrow: {
        color: "#999999",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2
    },
    statusRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 17
    },
    statusLabel: {
        color: "#666666",
        fontSize: 11
    },
    statusValue: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3
    },
    statusText: {
        fontSize: 10,
        fontWeight: "700"
    },
    sectionDivider: {
        height: 1,
        backgroundColor: "#EEEEEE",
        marginVertical: 22
    },
    referralBox: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderWidth: 1,
        borderColor: "#E9E4DB",
        backgroundColor: "#F8F7F4",
        padding: 13,
        marginTop: 12
    },
    referralCode: {
        flex: 1,
        color: "#171717",
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    copyButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        marginLeft: 10
    },
    copyText: {
        color: "#A18457",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    logoutButton: {
        height: 50,
        borderWidth: 1,
        borderColor: "#E9E4DB",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        marginTop: 25
    },
    logoutText: {
        color: "#B42323",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2
    },
    walletCard: {
        backgroundColor: "#DCD1BD",
        padding: 25,
        minHeight: 225,
        justifyContent: "center",
        overflow: "hidden",
        marginBottom: 35
    },
    walletDecor: {
        position: "absolute",
        right: -10,
        top: -35
    },
    walletDecorText: {
        color: "rgba(255,255,255,0.22)",
        fontSize: 180,
        fontFamily: "serif"
    },
    walletContent: {
        zIndex: 1
    },
    walletHeading: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10
    },
    walletLabel: {
        color: "#796747",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2
    },
    walletAmount: {
        color: "#171717",
        fontSize: 43,
        fontFamily: "serif",
        marginTop: 20
    },
    walletDescription: {
        color: "#796747",
        fontSize: 11,
        marginTop: 8
    },
    walletLink: {
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        borderBottomWidth: 1,
        borderBottomColor: "#796747",
        paddingBottom: 8,
        marginTop: 23
    },
    walletLinkText: {
        color: "#5F4D30",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    quickAccess: {
        marginBottom: 35
    },
    sectionEyebrowGold: {
        color: "#A18457",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2
    },
    sectionTitle: {
        color: "#171717",
        fontSize: 28,
        fontFamily: "serif",
        marginTop: 7,
        marginBottom: 19
    },
    shortcutCard: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E9E4DB",
        padding: 18,
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
        gap: 14
    },
    pressedCard: {
        borderColor: "#C6A779",
        opacity: 0.8
    },
    shortcutIcon: {
        width: 43,
        height: 43,
        backgroundColor: "#F8F7F4",
        alignItems: "center",
        justifyContent: "center"
    },
    shortcutContent: {
        flex: 1
    },
    shortcutTitle: {
        color: "#171717",
        fontSize: 16,
        fontFamily: "serif"
    },
    shortcutDescription: {
        color: "#888888",
        fontSize: 10,
        marginTop: 5
    },
    personalCard: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E9E4DB",
        padding: 22,
        marginBottom: 35
    },
    personalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 25,
        gap: 8
    },
    personalHeading: {
        flex: 1
    },
    editButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        borderWidth: 1,
        borderColor: "#E9E4DB",
        paddingHorizontal: 12,
        paddingVertical: 11
    },
    editButtonText: {
        color: "#171717",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    detailRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 13,
        marginBottom: 22
    },
    detailIcon: {
        width: 42,
        height: 42,
        backgroundColor: "#F8F7F4",
        alignItems: "center",
        justifyContent: "center"
    },
    detailContent: {
        flex: 1
    },
    detailLabel: {
        color: "#999999",
        fontSize: 8,
        letterSpacing: 1.5,
        textTransform: "uppercase"
    },
    detailValue: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "600",
        marginTop: 6
    },
    bottomBanner: {
        backgroundColor: "#FFFFFF",
        borderTopWidth: 1,
        borderColor: "#E9E4DB",
        paddingVertical: 35,
        paddingHorizontal: 20,
        alignItems: "center"
    },
    bannerTitle: {
        color: "#171717",
        fontSize: 25,
        fontFamily: "serif",
        textAlign: "center",
        marginTop: 14
    },
    bannerButton: {
        backgroundColor: "#171717",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        paddingHorizontal: 22,
        paddingVertical: 15,
        marginTop: 22
    },
    bannerButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.2
    },
    authTitle: {
        color: "#171717",
        fontSize: 34,
        fontFamily: "serif",
        marginTop: 25,
        textAlign: "center"
    },
    authDescription: {
        color: "#777777",
        fontSize: 12,
        lineHeight: 22,
        textAlign: "center",
        marginTop: 12
    },
    primaryButton: {
        backgroundColor: "#171717",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 15,
        paddingHorizontal: 35,
        paddingVertical: 16,
        marginTop: 28
    },
    primaryButtonText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 2
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20
    },
    editModal: {
        width: "100%",
        maxWidth: 480,
        maxHeight: "90%",
        backgroundColor: "#F8F7F4",
        padding: 23
    },
    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottomWidth: 1,
        borderBottomColor: "#E9E4DB",
        paddingBottom: 20,
        marginBottom: 23
    },
    modalTitle: {
        color: "#171717",
        fontSize: 28,
        fontFamily: "serif",
        marginTop: 7
    },
    closeButton: {
        padding: 8
    },
    inputLabel: {
        color: "#555555",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5,
        marginBottom: 9,
        marginTop: 17
    },
    input: {
        height: 53,
        borderWidth: 1,
        borderColor: "#E0DDD6",
        backgroundColor: "#FFFFFF",
        paddingHorizontal: 15,
        color: "#171717",
        fontSize: 13
    },
    disabledInput: {
        backgroundColor: "#EFEEE9",
        color: "#777777"
    },
    helperText: {
        color: "#999999",
        fontSize: 9,
        lineHeight: 16,
        marginTop: 7
    },
    errorBox: {
        backgroundColor: "#FEF2F2",
        borderWidth: 1,
        borderColor: "#FECACA",
        padding: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginTop: 18
    },
    errorText: {
        flex: 1,
        color: "#B42323",
        fontSize: 10,
        lineHeight: 16
    },
    modalActions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 25,
        marginBottom: 5
    },
    cancelButton: {
        flex: 1,
        height: 50,
        borderWidth: 1,
        borderColor: "#DDD7CD",
        alignItems: "center",
        justifyContent: "center"
    },
    cancelText: {
        color: "#555555",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.2
    },
    saveButton: {
        flex: 1,
        minHeight: 50,
        backgroundColor: "#171717",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 9,
        paddingHorizontal: 12
    },
    saveButtonDisabled: {
        opacity: 0.6
    },
    saveText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    feedbackCard: {
        width: "100%",
        maxWidth: 340,
        backgroundColor: "#FFFFFF",
        padding: 27,
        alignItems: "center"
    },
    feedbackIcon: {
        width: 55,
        height: 55,
        borderRadius: 28,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 17
    },
    feedbackSuccess: {
        backgroundColor: "#171717"
    },
    feedbackError: {
        backgroundColor: "#B42323"
    },
    feedbackTitle: {
        color: "#171717",
        fontSize: 23,
        fontFamily: "serif",
        textAlign: "center"
    },
    feedbackMessage: {
        color: "#777777",
        fontSize: 11,
        lineHeight: 19,
        textAlign: "center",
        marginTop: 12,
        marginBottom: 22
    }
});

export default Profile;