import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import axios from "axios";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

interface ReferralUser {
    _id: string;
    name?: string;
    email?: string;
    referralCode?: string;
    referredBy?: string;
    isFirstLogin?: boolean;
    walletBalance?: number;
}

interface Feedback {
    title: string;
    message: string;
    success: boolean;
}

const ReferAndEarn = () => {
    const { user, accessToken, isAuthenticated, isLoading } = useAuth();

    const [profile, setProfile] = useState<ReferralUser | null>(user);
    const [referralInput, setReferralInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(false);
    const [copied, setCopied] = useState(false);
    const [feedback, setFeedback] = useState<Feedback | null>(null);

    const getAuthConfig = useCallback(() => ({
        headers: {
            Authorization: `Bearer ${accessToken}`
        }
    }), [accessToken]);

    const fetchUser = useCallback(async () => {
        try {
            setLoading(true);

            const response = await api.get(
                "/users/me",
                getAuthConfig()
            );

            const currentUser =
                response.data?.data?.user ||
                response.data?.user ||
                response.data?.data;

            setProfile(currentUser || null);
        } catch (err) {
            setFeedback({
                title: "Unable to Load",
                message: axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : "Unable to load your account details.",
                success: false
            });
        } finally {
            setLoading(false);
        }
    }, [getAuthConfig]);

    useEffect(() => {
        if (isLoading) return;

        if (!isAuthenticated || !accessToken) {
            setLoading(false);
            return;
        }

        void fetchUser();
    }, [isLoading, isAuthenticated, accessToken, fetchUser]);

    const copyCode = async () => {
        if (!profile?.referralCode) return;

        try {
            await Clipboard.setStringAsync(profile.referralCode);
            setCopied(true);

            setFeedback({
                title: "Code Copied",
                message: "Your referral code is ready to share.",
                success: true
            });

            setTimeout(() => setCopied(false), 2000);
        } catch {
            setFeedback({
                title: "Unable to Copy",
                message: "We couldn't copy your referral code.",
                success: false
            });
        }
    };

    const shareCode = async () => {
        if (!profile?.referralCode) return;

        const message =
            `Discover A7 Fashion with me! Use my referral code ${profile.referralCode} when creating your account.`;

        try {
            await Share.share({
                message,
                title: "A7 Fashion Referral"
            });
        } catch {
            setFeedback({
                title: "Sharing Failed",
                message: "Unable to open the sharing menu. Please try again.",
                success: false
            });
        }
    };

    const shareWhatsApp = async () => {
        if (!profile?.referralCode) return;

        const message =
            `Discover A7 Fashion with me! Use my referral code ${profile.referralCode} when creating your account.`;

        try {
            await Share.share({
                message,
                title: "Share A7 Fashion on WhatsApp"
            });
        } catch {
            setFeedback({
                title: "Sharing Failed",
                message: "Unable to share your referral code.",
                success: false
            });
        }
    };

    const applyReferralCode = async () => {
        const code = referralInput.trim().toUpperCase();

        if (!code) {
            setFeedback({
                title: "Missing Code",
                message: "Please enter a referral code.",
                success: false
            });
            return;
        }

        if (!profile?.isFirstLogin) {
            setFeedback({
                title: "Not Eligible",
                message: "Your account is not eligible to apply a referral code.",
                success: false
            });
            return;
        }

        try {
            setApplying(true);

            const response = await api.post(
                "/users/add-referral",
                {
                    referralCode: code
                },
                getAuthConfig()
            );

            if (response.data?.success === false) {
                throw new Error(
                    response.data?.message || "Unable to apply this referral code."
                );
            }

            const updatedUser =
                response.data?.data?.user ||
                response.data?.user ||
                response.data?.data;

            setProfile((previous) => ({
                ...previous!,
                ...(updatedUser || {}),
                referredBy: updatedUser?.referredBy || code,
                isFirstLogin: false
            }));

            setReferralInput("");

            setFeedback({
                title: "Referral Applied",
                message:
                    response.data?.message ||
                    "Your referral code has been applied successfully.",
                success: true
            });
        } catch (err) {
            setFeedback({
                title: "Unable to Apply",
                message: axios.isAxiosError(err)
                    ? err.response?.data?.message ||
                      err.message ||
                      "Unable to apply this referral code."
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong. Please try again.",
                success: false
            });
        } finally {
            setApplying(false);
        }
    };

    if (isLoading || loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <StatusBar barStyle="dark-content" />
                <ActivityIndicator size="large" color="#C5A878" />
                <Text style={styles.loadingText}>
                    PREPARING YOUR REWARDS
                </Text>
            </SafeAreaView>
        );
    }

    if (!isAuthenticated || !profile) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <StatusBar barStyle="dark-content" />
                <Text style={styles.brandText}>A7 FASHION</Text>
                <Text style={styles.loginTitle}>
                    Your rewards await.
                </Text>
                <Text style={styles.loginDescription}>
                    Sign in to access your referral code and rewards.
                </Text>
                <Pressable
                    style={styles.darkButton}
                    onPress={() => {
                        setFeedback({
                            title: "Sign In Required",
                            message: "Please sign in to access Refer & Earn.",
                            success: false
                        });
                    }}
                >
                    <Text style={styles.darkButtonText}>
                        SIGN IN TO CONTINUE
                    </Text>
                </Pressable>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <StatusBar
                barStyle="light-content"
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.hero}>
                    <View style={styles.heroCircleOne} />
                    <View style={styles.heroCircleTwo} />
                    <View style={styles.heroGlow} />

                    <View style={styles.heroContent}>
                        <View style={styles.eyebrowRow}>
                            <View style={styles.goldLine} />
                            <Text style={styles.heroEyebrow}>
                                THE A7 REWARDS CLUB
                            </Text>
                        </View>

                        <Text style={styles.heroTitle}>
                            Good things{"\n"}
                            are better{"\n"}
                            <Text style={styles.heroItalic}>
                                shared.
                            </Text>
                        </Text>

                        <Text style={styles.heroDescription}>
                            Your style has a circle. Invite your people to
                            A7 Fashion and enjoy exclusive wallet rewards
                            on eligible purchases.
                        </Text>

                        <Pressable
                            style={styles.heroButton}
                            onPress={() => {
                                setFeedback({
                                    title: "Your Rewards",
                                    message: "Your personal referral code is waiting below.",
                                    success: true
                                });
                            }}
                        >
                            <Text style={styles.heroButtonText}>
                                EXPLORE YOUR REWARDS
                            </Text>
                            <Ionicons
                                name="arrow-down"
                                size={17}
                                color="#171715"
                            />
                        </Pressable>

                        <View style={styles.privilegeCard}>
                            <View style={styles.privilegeHeader}>
                                <View>
                                    <Text style={styles.privilegeBrand}>
                                        A7 FASHION
                                    </Text>
                                    <Text style={styles.privilegeSub}>
                                        FIRST ORDER PRIVILEGE
                                    </Text>
                                </View>

                                <Ionicons
                                    name="star-outline"
                                    size={23}
                                    color="#C5A878"
                                />
                            </View>

                            <View style={styles.privilegeBody}>
                                <Text style={styles.privilegeLabel}>
                                    YOUR FIRST ELIGIBLE ORDER
                                </Text>

                                <View style={styles.rewardRow}>
                                    <Text style={styles.rewardPercentage}>
                                        10%
                                    </Text>
                                    <Text style={styles.rewardBack}>
                                        BACK
                                    </Text>
                                </View>

                                <Text style={styles.privilegeDescription}>
                                    As wallet credit on the eligible order amount.
                                </Text>
                            </View>

                            <View style={styles.privilegeFooter}>
                                <Text style={styles.privilegeFooterText}>
                                    EXCLUSIVE BENEFIT
                                </Text>
                                <Text style={styles.privilegeFooterGold}>
                                    A7 REWARDS
                                </Text>
                            </View>
                        </View>

                        <Text style={styles.termsText}>
                            TERMS AND ELIGIBILITY APPLY
                        </Text>
                    </View>
                </View>

                <View style={styles.content}>
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <View style={styles.cardIcon}>
                                <Ionicons
                                    name="gift-outline"
                                    size={22}
                                    color="#A98A58"
                                />
                            </View>
                            <Text style={styles.cardEyebrow}>
                                YOUR INVITATION
                            </Text>
                        </View>

                        <Text style={styles.cardTitle}>
                            Your personal code.
                        </Text>

                        <Text style={styles.cardDescription}>
                            A little invitation from you to someone special.
                            Share your unique code with friends.
                        </Text>

                        <View style={styles.referralBox}>
                            <Text style={styles.referralLabel}>
                                YOUR REFERRAL CODE
                            </Text>

                            <View style={styles.referralCodeRow}>
                                <Text
                                    style={styles.referralCode}
                                    numberOfLines={2}
                                >
                                    {profile.referralCode || "NOT AVAILABLE"}
                                </Text>

                                <Pressable
                                    style={styles.copyIconButton}
                                    onPress={() => void copyCode()}
                                    disabled={!profile.referralCode}
                                >
                                    <Ionicons
                                        name={copied ? "checkmark" : "copy-outline"}
                                        size={19}
                                        color="#FFFFFF"
                                    />
                                </Pressable>
                            </View>
                        </View>

                        <View style={styles.shareButtons}>
                            <Pressable
                                style={styles.outlineButton}
                                onPress={() => void copyCode()}
                                disabled={!profile.referralCode}
                            >
                                <Ionicons
                                    name="copy-outline"
                                    size={16}
                                    color="#171715"
                                />
                                <Text style={styles.outlineButtonText}>
                                    COPY CODE
                                </Text>
                            </Pressable>

                            <Pressable
                                style={styles.shareButton}
                                onPress={() => void shareCode()}
                                disabled={!profile.referralCode}
                            >
                                <Ionicons
                                    name="share-social-outline"
                                    size={16}
                                    color="#FFFFFF"
                                />
                                <Text style={styles.shareButtonText}>
                                    SHARE CODE
                                </Text>
                            </Pressable>
                        </View>

                        <Pressable
                            style={styles.whatsappButton}
                            onPress={() => void shareWhatsApp()}
                            disabled={!profile.referralCode}
                        >
                            <Ionicons
                                name="logo-whatsapp"
                                size={19}
                                color="#527B56"
                            />
                            <Text style={styles.whatsappText}>
                                SHARE WITH FRIENDS
                            </Text>
                        </Pressable>
                    </View>

                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <View style={styles.cardIcon}>
                                <Ionicons
                                    name="pricetag-outline"
                                    size={22}
                                    color="#A98A58"
                                />
                            </View>
                            <Text style={styles.cardEyebrow}>
                                GOT AN INVITATION?
                            </Text>
                        </View>

                        <Text style={styles.cardTitle}>
                            Enter a friend's code.
                        </Text>

                        <Text style={styles.cardDescription}>
                            Have a referral code? Apply it to your account
                            during the eligible referral setup process.
                        </Text>

                        {profile.isFirstLogin ? (
                            <View style={styles.applySection}>
                                <Text style={styles.inputLabel}>
                                    REFERRAL CODE
                                </Text>

                                <TextInput
                                    style={styles.referralInput}
                                    value={referralInput}
                                    onChangeText={(value) =>
                                        setReferralInput(value.toUpperCase())
                                    }
                                    placeholder="ENTER YOUR CODE"
                                    placeholderTextColor="#BDBDBD"
                                    autoCapitalize="characters"
                                    autoCorrect={false}
                                    maxLength={30}
                                />

                                <Pressable
                                    style={[
                                        styles.applyButton,
                                        (applying || !referralInput.trim()) &&
                                            styles.disabledButton
                                    ]}
                                    onPress={() => void applyReferralCode()}
                                    disabled={applying || !referralInput.trim()}
                                >
                                    {applying ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <>
                                            <Text style={styles.applyButtonText}>
                                                APPLY REFERRAL CODE
                                            </Text>
                                            <Ionicons
                                                name="arrow-forward"
                                                size={17}
                                                color="#FFFFFF"
                                            />
                                        </>
                                    )}
                                </Pressable>
                            </View>
                        ) : (
                            <View style={styles.completedBox}>
                                <View style={styles.completedHeader}>
                                    <View style={styles.completedIcon}>
                                        <Ionicons
                                            name="checkmark"
                                            size={18}
                                            color="#A98A58"
                                        />
                                    </View>

                                    <Text style={styles.completedTitle}>
                                        Referral setup completed
                                    </Text>
                                </View>

                                <Text style={styles.completedDescription}>
                                    Your account has already completed its
                                    initial referral process. A referral code
                                    cannot be applied again.
                                </Text>

                                {profile.referredBy ? (
                                    <Text style={styles.appliedCode}>
                                        Applied code: {profile.referredBy}
                                    </Text>
                                ) : null}
                            </View>
                        )}

                        <View style={styles.securityNote}>
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={18}
                                color="#999999"
                            />
                            <Text style={styles.securityText}>
                                Referral codes are subject to account eligibility
                                and the applicable referral terms.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.howSection}>
                        <Text style={styles.sectionEyebrow}>
                            THE REWARDS EXPERIENCE
                        </Text>

                        <Text style={styles.sectionTitle}>
                            How it works.
                        </Text>

                        <Text style={styles.sectionDescription}>
                            A simple way to share your favourite fashion
                            and enjoy eligible rewards.
                        </Text>

                        <View style={styles.stepCard}>
                            <Text style={styles.stepNumber}>01</Text>
                            <View style={styles.stepIcon}>
                                <Ionicons
                                    name="share-social-outline"
                                    size={22}
                                    color="#171715"
                                />
                            </View>
                            <Text style={styles.stepTitle}>
                                Share your code
                            </Text>
                            <Text style={styles.stepDescription}>
                                Send your unique A7 Fashion referral code
                                to your friends and family.
                            </Text>
                        </View>

                        <View style={styles.stepCard}>
                            <Text style={styles.stepNumber}>02</Text>
                            <View style={styles.stepIcon}>
                                <Ionicons
                                    name="people-outline"
                                    size={22}
                                    color="#171715"
                                />
                            </View>
                            <Text style={styles.stepTitle}>
                                They join A7
                            </Text>
                            <Text style={styles.stepDescription}>
                                Your friends apply your code through
                                the eligible account setup process.
                            </Text>
                        </View>

                        <View style={styles.stepCard}>
                            <Text style={styles.stepNumber}>03</Text>
                            <View style={styles.stepIcon}>
                                <Ionicons
                                    name="card-outline"
                                    size={22}
                                    color="#171715"
                                />
                            </View>
                            <Text style={styles.stepTitle}>
                                Enjoy wallet rewards
                            </Text>
                            <Text style={styles.stepDescription}>
                                Eligible purchases can unlock wallet rewards
                                according to the offer terms.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.firstOrderCard}>
                        <Text style={styles.firstOrderEyebrow}>
                            YOUR FIRST ORDER
                        </Text>

                        <Text style={styles.firstOrderTitle}>
                            Your first eligible order comes with something extra.
                        </Text>

                        <Text style={styles.firstOrderDescription}>
                            Get 10% of the eligible first-order amount
                            credited to your wallet, subject to the
                            applicable offer terms.
                        </Text>

                        <View style={styles.walletRewardCircle}>
                            <Text style={styles.walletRewardPercentage}>
                                10%
                            </Text>
                            <Text style={styles.walletRewardLabel}>
                                WALLET CREDIT
                            </Text>
                        </View>
                    </View>

                    <View style={styles.activitySection}>
                        <Text style={styles.sectionEyebrow}>
                            A7 REWARDS
                        </Text>

                        <Text style={styles.sectionTitle}>
                            Your rewards journey.
                        </Text>

                        <Text style={styles.sectionDescription}>
                            Your referral and wallet activity will appear here.
                        </Text>

                        <View style={styles.activityCard}>
                            <View style={styles.activityIcon}>
                                <Ionicons
                                    name="gift-outline"
                                    size={23}
                                    color="#A98A58"
                                />
                            </View>

                            <Text style={styles.activityTitle}>
                                Your rewards activity
                            </Text>

                            <Text style={styles.activityDescription}>
                                Referral history and reward transactions will be
                                displayed here when connected to your rewards data.
                            </Text>
                        </View>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.brandText}>
                            A7 FASHION
                        </Text>
                        <Text style={styles.footerDescription}>
                            Share more. Discover more.
                        </Text>
                    </View>
                </View>
            </ScrollView>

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
                                    ? styles.successIcon
                                    : styles.errorIcon
                            ]}
                        >
                            <Ionicons
                                name={
                                    feedback?.success
                                        ? "checkmark"
                                        : "close"
                                }
                                size={27}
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
                            style={styles.feedbackButton}
                            onPress={() => setFeedback(null)}
                        >
                            <Text style={styles.feedbackButtonText}>
                                CONTINUE
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8F7F4"
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: "#F8F7F4",
        justifyContent: "center",
        alignItems: "center",
        padding: 25
    },
    loadingText: {
        color: "#999999",
        fontSize: 9,
        letterSpacing: 2,
        marginTop: 16
    },
    scrollContent: {
        paddingBottom: 35
    },
    hero: {
        backgroundColor: "#171715",
        overflow: "hidden",
        position: "relative"
    },
    heroCircleOne: {
        position: "absolute",
        width: 390,
        height: 390,
        borderRadius: 200,
        borderWidth: 1,
        borderColor: "rgba(197,168,120,0.1)",
        top: -120,
        right: -220
    },
    heroCircleTwo: {
        position: "absolute",
        width: 270,
        height: 270,
        borderRadius: 140,
        borderWidth: 1,
        borderColor: "rgba(197,168,120,0.15)",
        top: -65,
        right: -155
    },
    heroGlow: {
        position: "absolute",
        width: 220,
        height: 350,
        right: -100,
        top: 50,
        backgroundColor: "rgba(197,168,120,0.04)",
        borderRadius: 150
    },
    heroContent: {
        paddingHorizontal: 24,
        paddingTop: 45,
        paddingBottom: 38
    },
    eyebrowRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 11
    },
    goldLine: {
        width: 32,
        height: 1,
        backgroundColor: "#C5A878"
    },
    heroEyebrow: {
        color: "#C5A878",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2.5
    },
    heroTitle: {
        color: "#FFFFFF",
        fontSize: 47,
        fontWeight: "500",
        lineHeight: 54,
        letterSpacing: -1.8,
        marginTop: 30
    },
    heroItalic: {
        color: "#C5A878",
        fontFamily: "serif",
        fontStyle: "italic"
    },
    heroDescription: {
        color: "rgba(255,255,255,0.55)",
        fontSize: 12,
        lineHeight: 22,
        marginTop: 23,
        maxWidth: 310
    },
    heroButton: {
        alignSelf: "flex-start",
        backgroundColor: "#C5A878",
        flexDirection: "row",
        alignItems: "center",
        gap: 13,
        paddingHorizontal: 18,
        paddingVertical: 16,
        marginTop: 27
    },
    heroButtonText: {
        color: "#171715",
        fontSize: 9,
        fontWeight: "800",
        letterSpacing: 1
    },
    privilegeCard: {
        backgroundColor: "#24231F",
        borderWidth: 1,
        borderColor: "rgba(197,168,120,0.35)",
        padding: 20,
        marginTop: 43
    },
    privilegeHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    privilegeBrand: {
        color: "#C5A878",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2
    },
    privilegeSub: {
        color: "rgba(255,255,255,0.45)",
        fontSize: 8,
        letterSpacing: 1.5,
        marginTop: 8
    },
    privilegeBody: {
        marginVertical: 38
    },
    privilegeLabel: {
        color: "rgba(255,255,255,0.4)",
        fontSize: 8,
        letterSpacing: 2
    },
    rewardRow: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: 10,
        marginTop: 10
    },
    rewardPercentage: {
        color: "#C5A878",
        fontSize: 72,
        fontFamily: "serif"
    },
    rewardBack: {
        color: "rgba(255,255,255,0.65)",
        fontSize: 13,
        letterSpacing: 1
    },
    privilegeDescription: {
        color: "rgba(255,255,255,0.45)",
        fontSize: 10,
        marginTop: 6
    },
    privilegeFooter: {
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.1)",
        paddingTop: 17,
        flexDirection: "row",
        justifyContent: "space-between"
    },
    privilegeFooterText: {
        color: "rgba(255,255,255,0.4)",
        fontSize: 8,
        letterSpacing: 1.5
    },
    privilegeFooterGold: {
        color: "#C5A878",
        fontSize: 8,
        letterSpacing: 1.5
    },
    termsText: {
        color: "rgba(255,255,255,0.35)",
        fontSize: 8,
        letterSpacing: 1.8,
        textAlign: "center",
        marginTop: 16
    },
    content: {
        paddingHorizontal: 18,
        paddingTop: 25
    },
    card: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E2DC",
        padding: 21,
        marginBottom: 18
    },
    cardHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    cardIcon: {
        width: 43,
        height: 43,
        backgroundColor: "#F4F0E8",
        alignItems: "center",
        justifyContent: "center"
    },
    cardEyebrow: {
        color: "#999999",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    cardTitle: {
        color: "#171717",
        fontSize: 26,
        fontWeight: "500",
        letterSpacing: -0.5,
        marginTop: 24
    },
    cardDescription: {
        color: "#777777",
        fontSize: 11,
        lineHeight: 20,
        marginTop: 10
    },
    referralBox: {
        backgroundColor: "#FAF8F3",
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: "#C5A878",
        padding: 16,
        marginTop: 25
    },
    referralLabel: {
        color: "#999999",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1.7
    },
    referralCodeRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        marginTop: 13
    },
    referralCode: {
        flex: 1,
        color: "#171717",
        fontSize: 19,
        fontWeight: "800",
        letterSpacing: 2
    },
    copyIconButton: {
        width: 43,
        height: 43,
        backgroundColor: "#171715",
        alignItems: "center",
        justifyContent: "center"
    },
    shareButtons: {
        flexDirection: "row",
        gap: 10,
        marginTop: 16
    },
    outlineButton: {
        flex: 1,
        minHeight: 49,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 7
    },
    outlineButtonText: {
        color: "#171715",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1
    },
    shareButton: {
        flex: 1,
        minHeight: 49,
        backgroundColor: "#171715",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 7
    },
    shareButtonText: {
        color: "#FFFFFF",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 1
    },
    whatsappButton: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 9,
        paddingVertical: 16
    },
    whatsappText: {
        color: "#527B56",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1
    },
    applySection: {
        marginTop: 27
    },
    inputLabel: {
        color: "#666666",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5,
        marginBottom: 10
    },
    referralInput: {
        height: 54,
        borderWidth: 1,
        borderColor: "#E5E5E5",
        backgroundColor: "#FAF9F6",
        paddingHorizontal: 15,
        color: "#171717",
        fontSize: 13,
        fontWeight: "700",
        letterSpacing: 2
    },
    applyButton: {
        height: 54,
        backgroundColor: "#171715",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        marginTop: 14
    },
    applyButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.3
    },
    disabledButton: {
        opacity: 0.45
    },
    completedBox: {
        backgroundColor: "#FAF8F3",
        borderWidth: 1,
        borderColor: "#D9C8A8",
        padding: 17,
        marginTop: 26
    },
    completedHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10
    },
    completedIcon: {
        width: 34,
        height: 34,
        borderRadius: 18,
        backgroundColor: "#EDE5D5",
        alignItems: "center",
        justifyContent: "center"
    },
    completedTitle: {
        color: "#171717",
        fontSize: 12,
        fontWeight: "700",
        flex: 1
    },
    completedDescription: {
        color: "#777777",
        fontSize: 10,
        lineHeight: 18,
        marginTop: 13
    },
    appliedCode: {
        color: "#9B8057",
        fontSize: 10,
        fontWeight: "700",
        marginTop: 12
    },
    securityNote: {
        borderTopWidth: 1,
        borderTopColor: "#EEEEEE",
        paddingTop: 17,
        marginTop: 24,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10
    },
    securityText: {
        flex: 1,
        color: "#999999",
        fontSize: 9,
        lineHeight: 17
    },
    howSection: {
        marginTop: 43
    },
    sectionEyebrow: {
        color: "#A98A58",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 2
    },
    sectionTitle: {
        color: "#171717",
        fontSize: 31,
        fontWeight: "500",
        marginTop: 9
    },
    sectionDescription: {
        color: "#777777",
        fontSize: 11,
        lineHeight: 19,
        marginTop: 9,
        marginBottom: 22
    },
    stepCard: {
        backgroundColor: "#F0EDE6",
        borderWidth: 1,
        borderColor: "#E5E2DC",
        padding: 23,
        marginBottom: 2
    },
    stepNumber: {
        color: "#B49A70",
        fontSize: 35,
        fontFamily: "serif",
        fontStyle: "italic"
    },
    stepIcon: {
        width: 43,
        height: 43,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 20
    },
    stepTitle: {
        color: "#171717",
        fontSize: 15,
        fontWeight: "700",
        marginTop: 17
    },
    stepDescription: {
        color: "#777777",
        fontSize: 10,
        lineHeight: 18,
        marginTop: 8
    },
    firstOrderCard: {
        backgroundColor: "#EDE8DE",
        padding: 24,
        marginTop: 34,
        alignItems: "flex-start"
    },
    firstOrderEyebrow: {
        color: "#9B8057",
        fontSize: 8,
        fontWeight: "700",
        letterSpacing: 2
    },
    firstOrderTitle: {
        color: "#171717",
        fontSize: 27,
        fontWeight: "500",
        lineHeight: 34,
        marginTop: 17
    },
    firstOrderDescription: {
        color: "#666666",
        fontSize: 10,
        lineHeight: 19,
        marginTop: 12
    },
    walletRewardCircle: {
        width: 145,
        height: 145,
        borderRadius: 75,
        borderWidth: 1,
        borderColor: "#B49A70",
        backgroundColor: "#F8F6F0",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center",
        marginTop: 25
    },
    walletRewardPercentage: {
        color: "#9B8057",
        fontSize: 47,
        fontFamily: "serif"
    },
    walletRewardLabel: {
        color: "#777777",
        fontSize: 7,
        fontWeight: "700",
        letterSpacing: 1.4
    },
    activitySection: {
        marginTop: 42
    },
    activityCard: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E2DC",
        padding: 26,
        alignItems: "center",
        marginTop: 6
    },
    activityIcon: {
        width: 48,
        height: 48,
        borderRadius: 25,
        backgroundColor: "#F4F0E8",
        alignItems: "center",
        justifyContent: "center"
    },
    activityTitle: {
        color: "#171717",
        fontSize: 14,
        fontWeight: "700",
        marginTop: 17
    },
    activityDescription: {
        color: "#777777",
        fontSize: 10,
        lineHeight: 18,
        textAlign: "center",
        marginTop: 9
    },
    footer: {
        alignItems: "center",
        borderTopWidth: 1,
        borderTopColor: "#E5E2DC",
        marginTop: 40,
        paddingTop: 27
    },
    footerDescription: {
        color: "#999999",
        fontSize: 10,
        marginTop: 10
    },
    brandText: {
        fontSize: 22,
        fontWeight: "800",
        color: "#111111",
        letterSpacing: 1,
    },
    loginTitle: {
        color: "#171717",
        fontSize: 30,
        fontFamily: "serif",
        marginTop: 25,
        textAlign: "center"
    },
    loginDescription: {
        color: "#777777",
        fontSize: 12,
        lineHeight: 21,
        textAlign: "center",
        marginTop: 12
    },
    darkButton: {
        backgroundColor: "#171715",
        paddingHorizontal: 25,
        paddingVertical: 16,
        marginTop: 25
    },
    darkButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.55)",
        alignItems: "center",
        justifyContent: "center",
        padding: 22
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
    successIcon: {
        backgroundColor: "#171715"
    },
    errorIcon: {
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
    },
    feedbackButton: {
        width: "100%",
        backgroundColor: "#171715",
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 15
    },
    feedbackButtonText: {
        color: "#FFFFFF",
        fontSize: 9,
        fontWeight: "700",
        letterSpacing: 1.5
    }
});

export default ReferAndEarn;