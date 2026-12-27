import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  data?: {
    expiresIn?: number;
    accessToken?: string;
    refreshToken?: string;
    user?: any;
  };
}

type LoginStep = "details" | "otp";

const getErrorMessage = (error: any) => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

export default function LoginModal({
  open,
  onClose,
  onSuccess,
}: Props) {
  const { setSession } = useAuth();

  const [step, setStep] = useState<LoginStep>("details");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (!open || resendTimer <= 0) return;

    const timer = setInterval(() => {
      setResendTimer((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [open, resendTimer]);

  useEffect(() => {
    if (!open) {
      setStep("details");
      setOtp("");
      setError("");
      setSuccess("");
      setResendTimer(0);
    }
  }, [open]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const sendOTP = async () => {
    setError("");
    setSuccess("");

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phoneNumber.trim();

    if (!normalizedEmail || !normalizedPhone) {
      setError("Please enter your email and phone number.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const { data } = await api.post<ApiResponse>("/users/login", {
        email: normalizedEmail,
        phoneNumber: normalizedPhone,
      });

      setEmail(normalizedEmail);
      setPhoneNumber(normalizedPhone);
      setStep("otp");
      setOtp("");
      setResendTimer(data.data?.expiresIn ?? 600);
      setSuccess(
        data.message || "Verification code sent to your email."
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
      setError("Enter a valid 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      const { data } = await api.post<ApiResponse>(
        "/users/verify-mobile-auth-otp",
        {
          email: email.trim().toLowerCase(),
          otp,
        }
      );

      const session = data?.data;

      if (
        !session?.accessToken ||
        !session?.refreshToken ||
        !session?.user
      ) {
        throw new Error(
          "Invalid authentication response from server."
        );
      }

      await setSession({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        user: session.user,
      });

      setSuccess(data.message || "Welcome back to A7 FASHION!");

      onSuccess();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;

    setStep("details");
    setEmail("");
    setPhoneNumber("");
    setOtp("");
    setError("");
    setSuccess("");
    setResendTimer(0);

    onClose();
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
        />

        <View style={styles.modalContainer}>
          <View style={styles.modal}>
            <Pressable
              style={styles.closeButton}
              onPress={handleClose}
              disabled={loading}
              hitSlop={10}
            >
              <Ionicons
                name="close"
                size={21}
                color="#555555"
              />
            </Pressable>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
            >
              <View style={styles.brandContainer}>
                <View style={styles.brandLogo}>
                  <Text style={styles.brandLogoText}>A7</Text>
                </View>

                <View>
                  <Text style={styles.brandTitle}>FASHION</Text>
                  <Text style={styles.brandSubtitle}>
                    STYLE WITHOUT LIMITS
                  </Text>
                </View>
              </View>

              <View style={styles.secureLabel}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={15}
                  color="#A8895B"
                />
                <Text style={styles.secureText}>
                  SECURE ACCOUNT ACCESS
                </Text>
              </View>

              <Text style={styles.heading}>
                {step === "details" ? (
                  <>
                    Welcome{" "}
                    <Text style={styles.headingAccent}>back.</Text>
                  </>
                ) : (
                  <>
                    Almost{" "}
                    <Text style={styles.headingAccent}>there.</Text>
                  </>
                )}
              </Text>

              <Text style={styles.description}>
                {step === "details"
                  ? "Sign in to continue shopping and add your favourite pieces to your cart."
                  : `Enter the verification code sent to ${email}.`}
              </Text>

              {step === "details" ? (
                <View style={styles.form}>
                  <View>
                    <Text style={styles.label}>EMAIL ADDRESS</Text>

                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="name@example.com"
                      placeholderTextColor="#A0A0A0"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!loading}
                      style={styles.input}
                    />
                  </View>

                  <View>
                    <Text style={styles.label}>PHONE NUMBER</Text>

                    <TextInput
                      value={phoneNumber}
                      onChangeText={setPhoneNumber}
                      placeholder="+91 XXXXX XXXXX"
                      placeholderTextColor="#A0A0A0"
                      keyboardType="phone-pad"
                      editable={!loading}
                      style={styles.input}
                    />
                  </View>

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
                          size={17}
                          color="#FFFFFF"
                        />
                      </>
                    )}
                  </Pressable>
                </View>
              ) : (
                <View style={styles.form}>
                  <View style={styles.emailCard}>
                    <Text style={styles.emailCardLabel}>
                      VERIFICATION EMAIL
                    </Text>
                    <Text style={styles.emailCardValue}>
                      {email}
                    </Text>
                  </View>

                  <View>
                    <Text style={styles.label}>SIX-DIGIT CODE</Text>

                    <TextInput
                      value={otp}
                      onChangeText={(value) =>
                        setOtp(value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="000000"
                      placeholderTextColor="#BDBDBD"
                      keyboardType="number-pad"
                      maxLength={6}
                      editable={!loading}
                      style={styles.otpInput}
                    />

                    <Text style={styles.otpHint}>
                      Your verification code is valid for 10 minutes.
                    </Text>
                  </View>

                  <Pressable
                    style={[
                      styles.primaryButton,
                      (loading || otp.length !== 6) &&
                        styles.disabledButton,
                    ]}
                    onPress={verifyOTP}
                    disabled={loading || otp.length !== 6}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Text style={styles.primaryButtonText}>
                          VERIFY & CONTINUE
                        </Text>
                        <Ionicons
                          name="arrow-forward"
                          size={17}
                          color="#FFFFFF"
                        />
                      </>
                    )}
                  </Pressable>

                  <View style={styles.otpActions}>
                    <Pressable
                      style={styles.editButton}
                      disabled={loading}
                      onPress={() => {
                        setStep("details");
                        setOtp("");
                        setError("");
                        setSuccess("");
                      }}
                    >
                      <Ionicons
                        name="arrow-back"
                        size={14}
                        color="#777777"
                      />
                      <Text style={styles.editButtonText}>
                        EDIT DETAILS
                      </Text>
                    </Pressable>

                    <Pressable
                      disabled={loading || resendTimer > 0}
                      onPress={sendOTP}
                    >
                      <Text
                        style={[
                          styles.resendText,
                          resendTimer > 0 && styles.disabledText,
                        ]}
                      >
                        {resendTimer > 0
                          ? `RESEND IN ${formatTime(resendTimer)}`
                          : "RESEND CODE"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={17}
                    color="#B42318"
                  />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {success ? (
                <View style={styles.successBox}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={17}
                    color="#247A45"
                  />
                  <Text style={styles.successText}>{success}</Text>
                </View>
              ) : null}

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  A7 FASHION · YOUR STYLE, YOUR IDENTITY
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.58)",
    paddingHorizontal: 18,
    paddingVertical: 25,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  modalContainer: {
    width: "100%",
    maxWidth: 430,
    maxHeight: "90%",
  },
  modal: {
    backgroundColor: "#FAF9F6",
    paddingHorizontal: 25,
    paddingVertical: 30,
    borderRadius: 3,
    elevation: 15,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
  },
  content: {
    paddingBottom: 5,
  },
  closeButton: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 37,
    height: 37,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E2DC",
    zIndex: 2,
  },
  brandContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 30,
  },
  brandLogo: {
    width: 43,
    height: 43,
    borderWidth: 1,
    borderColor: "#B18C5A",
    alignItems: "center",
    justifyContent: "center",
  },
  brandLogoText: {
    fontSize: 19,
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    color: "#171717",
  },
  brandTitle: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 4,
    color: "#171717",
  },
  brandSubtitle: {
    marginTop: 4,
    fontSize: 8,
    letterSpacing: 2,
    color: "#A8895B",
  },
  secureLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  secureText: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#A8895B",
  },
  heading: {
    fontSize: 37,
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    color: "#171717",
    letterSpacing: -1,
  },
  headingAccent: {
    color: "#A8895B",
    fontStyle: "italic",
  },
  description: {
    fontSize: 12,
    lineHeight: 21,
    color: "#777777",
    marginTop: 12,
    marginBottom: 28,
  },
  form: {
    gap: 20,
  },
  label: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#333333",
    marginBottom: 9,
  },
  input: {
    height: 49,
    borderWidth: 1,
    borderColor: "#E5E2DC",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    fontSize: 13,
    color: "#171717",
  },
  primaryButton: {
    height: 51,
    backgroundColor: "#171717",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 4,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
  },
  disabledButton: {
    opacity: 0.5,
  },
  emailCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E2DC",
    padding: 15,
  },
  emailCardLabel: {
    fontSize: 9,
    letterSpacing: 2,
    color: "#999999",
  },
  emailCardValue: {
    fontSize: 12,
    fontWeight: "600",
    color: "#171717",
    marginTop: 9,
  },
  otpInput: {
    height: 65,
    borderWidth: 1,
    borderColor: "#E5E2DC",
    backgroundColor: "#FFFFFF",
    textAlign: "center",
    fontSize: 25,
    letterSpacing: 12,
    color: "#171717",
  },
  otpHint: {
    fontSize: 10,
    color: "#999999",
    marginTop: 9,
  },
  otpActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  editButtonText: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#777777",
  },
  resendText: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#A8895B",
  },
  disabledText: {
    color: "#AAAAAA",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    padding: 12,
    marginTop: 19,
  },
  errorText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: "#B42318",
  },
  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    padding: 12,
    marginTop: 19,
  },
  successText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: "#247A45",
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: "#E5E2DC",
    marginTop: 28,
    paddingTop: 18,
    alignItems: "center",
  },
  footerText: {
    fontSize: 8,
    letterSpacing: 1.5,
    color: "#999999",
    textAlign: "center",
  },
});