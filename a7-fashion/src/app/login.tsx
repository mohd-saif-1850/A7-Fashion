import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { AuthSession } from "../types/auth";

type LoginStep = "details" | "otp";

type ApiResponse = {
  message?: string;
  data?: {
    accessToken?: string;
    refreshToken?: string;
    user?: AuthSession["user"];
    expiresIn?: number;
  };
  accessToken?: string;
  refreshToken?: string;
  user?: AuthSession["user"];
};

const getErrorMessage = (error: any) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remaining
  ).padStart(2, "0")}`;
};

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setSession, isAuthenticated } = useAuth();

  const [step, setStep] = useState<LoginStep>("details");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;

    const timer = setTimeout(() => {
      setResendTimer((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendTimer]);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, router]);

  const sendOTP = async () => {
    setError("");
    setSuccess("");

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phoneNumber.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^\+?[0-9]{10,15}$/.test(normalizedPhone)) {
      setError("Please enter a valid phone number.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post<ApiResponse>("/users/login", {
        email: normalizedEmail,
        phoneNumber: normalizedPhone,
      });

      setEmail(normalizedEmail);
      setPhoneNumber(normalizedPhone);
      setOtp("");
      setStep("otp");
      setResendTimer(response.data?.data?.expiresIn ?? 600);
      setSuccess(
        response.data?.message ||
          "Verification code sent to your email."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post<ApiResponse>(
        "/users/verify-mobile-auth-otp",
        {
          email: email.trim().toLowerCase(),
          otp,
        }
      );

      const result = response.data?.data ?? response.data;

      const accessToken = result?.accessToken;
      const refreshToken = result?.refreshToken;
      const user = result?.user;

      if (!accessToken || !refreshToken || !user?._id) {
        throw new Error(
          "The server did not return a valid mobile authentication session. Check your verification API response."
        );
      }

      const session: AuthSession = {
        accessToken,
        refreshToken,
        user,
      };

      await setSession(session);

      setSuccess("Your account has been verified successfully.");

      router.replace("/");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const editDetails = () => {
    setStep("details");
    setOtp("");
    setError("");
    setSuccess("");
    setResendTimer(0);
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 20) + 20,
            paddingBottom: Math.max(insets.bottom, 24) + 20,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={21} color="#171717" />
          </Pressable>

          <Text style={styles.topBrand}>A7 FASHION</Text>

          <View style={styles.topRight} />
        </View>

        <View style={styles.hero}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>A7</Text>
          </View>

          <Text style={styles.brandName}>A7 FASHION</Text>
          <Text style={styles.brandSubtitle}>
            ELEVATE YOUR EVERYDAY STYLE
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.stepIndicator}>
            <View
              style={[
                styles.stepLine,
                step === "details" && styles.activeStepLine,
              ]}
            />
            <View
              style={[
                styles.stepLine,
                step === "otp" && styles.activeStepLine,
              ]}
            />
          </View>

          {step === "details" ? (
            <>
              <Text style={styles.eyebrow}>WELCOME TO A7</Text>
              <Text style={styles.heading}>Sign in or create an account.</Text>
              <Text style={styles.description}>
                Enter your details and we'll send you a secure verification
                code.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>EMAIL ADDRESS</Text>

                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="mail-outline"
                    size={19}
                    color="#9B8B78"
                  />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Enter your email"
                    placeholderTextColor="#A6A09A"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>PHONE NUMBER</Text>

                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="call-outline"
                    size={19}
                    color="#9B8B78"
                  />
                  <TextInput
                    style={styles.input}
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    placeholder="Enter your phone number"
                    placeholderTextColor="#A6A09A"
                    keyboardType="phone-pad"
                    editable={!loading}
                  />
                </View>
              </View>

              {error ? (
                <View style={styles.messageError}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color="#B42318"
                  />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {success ? (
                <View style={styles.messageSuccess}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color="#287A4B"
                  />
                  <Text style={styles.successText}>{success}</Text>
                </View>
              ) : null}

              <Pressable
                style={[
                  styles.primaryButton,
                  loading && styles.disabledButton,
                ]}
                onPress={sendOTP}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>
                      CONTINUE
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={19}
                      color="#FFFFFF"
                    />
                  </>
                )}
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.otpIcon}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={30}
                  color="#A98455"
                />
              </View>

              <Text style={styles.eyebrow}>ACCOUNT VERIFICATION</Text>
              <Text style={styles.heading}>Verify your account.</Text>
              <Text style={styles.description}>
                Enter the 6-digit code sent to{" "}
                <Text style={styles.highlight}>{email}</Text>
              </Text>

              <View style={styles.otpFieldGroup}>
                <Text style={styles.label}>VERIFICATION CODE</Text>

                <TextInput
                  style={styles.otpInput}
                  value={otp}
                  onChangeText={(value) =>
                    setOtp(value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  placeholderTextColor="#C5BFB7"
                  keyboardType="number-pad"
                  maxLength={6}
                  textContentType="oneTimeCode"
                  editable={!loading}
                  autoFocus
                />

                <Text style={styles.otpHint}>
                  Enter all six digits to continue.
                </Text>
              </View>

              {error ? (
                <View style={styles.messageError}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color="#B42318"
                  />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {success ? (
                <View style={styles.messageSuccess}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color="#287A4B"
                  />
                  <Text style={styles.successText}>{success}</Text>
                </View>
              ) : null}

              <Pressable
                style={[
                  styles.primaryButton,
                  loading && styles.disabledButton,
                ]}
                onPress={verifyOTP}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>
                      VERIFY & SIGN IN
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={19}
                      color="#FFFFFF"
                    />
                  </>
                )}
              </Pressable>

              <View style={styles.resendRow}>
                <Text style={styles.resendText}>
                  Didn't receive the code?
                </Text>

                <Pressable
                  onPress={sendOTP}
                  disabled={loading || resendTimer > 0}
                >
                  <Text
                    style={[
                      styles.resendAction,
                      (loading || resendTimer > 0) &&
                        styles.resendDisabled,
                    ]}
                  >
                    {resendTimer > 0
                      ? `Resend in ${formatTime(resendTimer)}`
                      : "Resend OTP"}
                  </Text>
                </Pressable>
              </View>

              <Pressable
                style={styles.editButton}
                onPress={editDetails}
                disabled={loading}
              >
                <Ionicons
                  name="arrow-back-outline"
                  size={17}
                  color="#8B6B45"
                />
                <Text style={styles.editButtonText}>
                  Change email or phone number
                </Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.secureRow}>
            <Ionicons
              name="lock-closed-outline"
              size={15}
              color="#8C7C68"
            />
            <Text style={styles.secureText}>
              SECURE OTP AUTHENTICATION
            </Text>
          </View>

          <Text style={styles.footerText}>
            By continuing, you agree to our Terms & Conditions and Privacy
            Policy.
          </Text>

          <Text style={styles.copyright}>
            © 2026 A7 FASHION. ALL RIGHTS RESERVED.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F8F7F4",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
  },
  topBar: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderColor: "#E8E3DC",
    alignItems: "center",
    justifyContent: "center",
  },
  topBrand: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 3,
    color: "#26221D",
  },
  topRight: {
    width: 42,
  },
  hero: {
    alignItems: "center",
    marginTop: 42,
    marginBottom: 38,
  },
  logoBox: {
    width: 65,
    height: 65,
    borderWidth: 1,
    borderColor: "#B18C5A",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  logoText: {
    fontSize: 29,
    color: "#9D784D",
    fontWeight: "300",
    letterSpacing: -2,
  },
  brandName: {
    color: "#211F1B",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 4,
  },
  brandSubtitle: {
    color: "#A18D75",
    fontSize: 9,
    letterSpacing: 2.5,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    borderWidth: 1,
    borderColor: "#ECE8E1",
  },
  stepIndicator: {
    flexDirection: "row",
    gap: 7,
    marginBottom: 30,
  },
  stepLine: {
    flex: 1,
    height: 3,
    backgroundColor: "#EAE6E0",
  },
  activeStepLine: {
    backgroundColor: "#B18C5A",
  },
  eyebrow: {
    color: "#A17D51",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 12,
  },
  heading: {
    fontSize: 27,
    lineHeight: 34,
    color: "#211F1B",
    fontWeight: "500",
    letterSpacing: -0.7,
  },
  description: {
    color: "#817B73",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 27,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  label: {
    color: "#51483D",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  inputWrapper: {
    height: 54,
    borderWidth: 1,
    borderColor: "#E7E1D8",
    backgroundColor: "#FEFDFC",
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  input: {
    flex: 1,
    height: "100%",
    color: "#27231E",
    fontSize: 14,
  },
  primaryButton: {
    height: 56,
    backgroundColor: "#211F1B",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginTop: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
  },
  disabledButton: {
    opacity: 0.65,
  },
  messageError: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF3F1",
    borderWidth: 1,
    borderColor: "#F5D0CB",
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    color: "#B42318",
    fontSize: 12,
    lineHeight: 18,
  },
  messageSuccess: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0F8F2",
    borderWidth: 1,
    borderColor: "#D0E8D6",
    padding: 12,
    marginBottom: 12,
  },
  successText: {
    flex: 1,
    color: "#287A4B",
    fontSize: 12,
    lineHeight: 18,
  },
  otpIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#F8F3EB",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 23,
  },
  highlight: {
    color: "#8B6B45",
    fontWeight: "600",
  },
  otpFieldGroup: {
    marginBottom: 23,
  },
  otpInput: {
    height: 66,
    borderWidth: 1,
    borderColor: "#D9C8B1",
    backgroundColor: "#FEFDFC",
    textAlign: "center",
    fontSize: 27,
    fontWeight: "600",
    letterSpacing: 12,
    color: "#26221D",
  },
  otpHint: {
    color: "#A19A91",
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
  },
  resendRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 23,
  },
  resendText: {
    fontSize: 12,
    color: "#817B73",
  },
  resendAction: {
    color: "#98744B",
    fontSize: 12,
    fontWeight: "700",
  },
  resendDisabled: {
    color: "#AAA39A",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 22,
    paddingTop: 17,
    borderTopWidth: 1,
    borderTopColor: "#F0ECE6",
  },
  editButtonText: {
    color: "#8B6B45",
    fontSize: 12,
    fontWeight: "600",
  },
  footer: {
    alignItems: "center",
    marginTop: 34,
  },
  secureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  secureText: {
    fontSize: 9,
    color: "#8C7C68",
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  footerText: {
    color: "#A39B91",
    fontSize: 10,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 15,
    maxWidth: 270,
  },
  copyright: {
    color: "#B4ADA4",
    fontSize: 9,
    letterSpacing: 1,
    marginTop: 22,
  },
});