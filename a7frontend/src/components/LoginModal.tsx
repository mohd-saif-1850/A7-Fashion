import { useEffect, useState } from "react";
import axios from "axios";
import { FiX, FiArrowRight, FiArrowLeft, FiShield } from "react-icons/fi";
import { useUser } from "../context/UserContext";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

const authAPI = axios.create({
    baseURL: `${API_URL}/users`,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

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
    };
}

type LoginStep = "details" | "otp";

const getErrorMessage = (error: unknown) => {
    if (axios.isAxiosError<ApiResponse>(error)) {
        return (
            error.response?.data?.message ||
            error.message ||
            "Something went wrong. Please try again."
        );
    }

    return error instanceof Error
        ? error.message
        : "Something went wrong.";
};

export default function LoginModal({
    open,
    onClose,
    onSuccess,
}: Props) {
    const { setSession } = useUser();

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

        const timer = window.setInterval(() => {
            setResendTimer((previous) => Math.max(0, previous - 1));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [open, resendTimer]);

    useEffect(() => {
        if (!open) return;

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !loading) {
                onClose();
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () => window.removeEventListener("keydown", handleEscape);
    }, [open, loading, onClose]);

    useEffect(() => {
        if (!open) {
            setStep("details");
            setOtp("");
            setError("");
            setSuccess("");
            setResendTimer(0);
        }
    }, [open]);

    const formatTime = (seconds: number) =>
        `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
            seconds % 60
        ).padStart(2, "0")}`;

    const sendOTP = async () => {
        setError("");
        setSuccess("");

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phoneNumber.trim();

        if (!normalizedEmail || !normalizedPhone) {
            setError("Please enter your email and phone number.");
            return;
        }

        try {
            setLoading(true);

            const { data } = await authAPI.post<ApiResponse>("/login", {
                email: normalizedEmail,
                phoneNumber: normalizedPhone,
            });

            setEmail(normalizedEmail);
            setPhoneNumber(normalizedPhone);
            setStep("otp");
            setOtp("");
            setResendTimer(data.data?.expiresIn ?? 600);
            setSuccess(data.message || "Verification code sent to your email.");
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

            const { data } = await authAPI.post<ApiResponse>(
                "/verify-login-otp",
                {
                    email: email.trim().toLowerCase(),
                    otp,
                }
            );

            await setSession();

            setSuccess(data.message || "Welcome back to A7 FASHION!");

            onSuccess();
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !loading) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="login-title"
                className="relative w-full max-w-[430px] overflow-hidden bg-[#FAF9F6] p-6 shadow-2xl sm:p-9"
            >
                <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    aria-label="Close login"
                    className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center border border-neutral-200 text-neutral-500 transition hover:border-black hover:text-black"
                >
                    <FiX size={17} />
                </button>

                <div className="mb-8">
                    <div className="mb-7 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center border border-[#B18C5A] font-serif text-lg">
                            A7
                        </div>
                        <div>
                            <p className="text-xs font-semibold tracking-[0.3em]">
                                FASHION
                            </p>
                            <p className="mt-1 text-[8px] tracking-[0.25em] text-[#A8895B]">
                                STYLE WITHOUT LIMITS
                            </p>
                        </div>
                    </div>

                    <div className="mb-4 flex items-center gap-2 text-[#A8895B]">
                        <FiShield size={13} />
                        <span className="text-[9px] font-semibold tracking-[0.25em]">
                            SECURE ACCOUNT ACCESS
                        </span>
                    </div>

                    <h2
                        id="login-title"
                        className="font-serif text-4xl tracking-tight"
                    >
                        {step === "details" ? (
                            <>
                                Welcome <span className="italic text-[#A8895B]">back.</span>
                            </>
                        ) : (
                            <>
                                Almost <span className="italic text-[#A8895B]">there.</span>
                            </>
                        )}
                    </h2>

                    <p className="mt-3 text-xs leading-6 text-neutral-500">
                        {step === "details"
                            ? "Sign in to continue shopping and add your favourite pieces to your cart."
                            : `Enter the verification code sent to ${email}.`}
                    </p>
                </div>

                {step === "details" ? (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            void sendOTP();
                        }}
                        className="space-y-5"
                    >
                        <div>
                            <label
                                htmlFor="modal-email"
                                className="mb-2 block text-[9px] font-semibold tracking-[0.2em]"
                            >
                                EMAIL ADDRESS
                            </label>
                            <input
                                id="modal-email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="name@example.com"
                                className="h-12 w-full border border-neutral-200 bg-white px-4 text-xs outline-none transition focus:border-[#A8895B]"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="modal-phone"
                                className="mb-2 block text-[9px] font-semibold tracking-[0.2em]"
                            >
                                PHONE NUMBER
                            </label>
                            <input
                                id="modal-phone"
                                type="tel"
                                autoComplete="tel"
                                required
                                value={phoneNumber}
                                onChange={(event) => setPhoneNumber(event.target.value)}
                                placeholder="+91 XXXXX XXXXX"
                                className="h-12 w-full border border-neutral-200 bg-white px-4 text-xs outline-none transition focus:border-[#A8895B]"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex h-12 w-full items-center justify-center gap-3 bg-[#171717] text-[9px] font-semibold tracking-[0.25em] text-white transition hover:bg-[#A8895B] disabled:opacity-50"
                        >
                            {loading ? "SENDING CODE..." : "CONTINUE"}
                            {!loading && <FiArrowRight size={15} />}
                        </button>
                    </form>
                ) : (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            void verifyOTP();
                        }}
                        className="space-y-5"
                    >
                        <div className="border border-neutral-200 bg-white p-4">
                            <p className="text-[9px] tracking-widest text-neutral-400">
                                VERIFICATION EMAIL
                            </p>
                            <p className="mt-2 break-all text-xs font-medium">
                                {email}
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="modal-otp"
                                className="mb-2 block text-[9px] font-semibold tracking-[0.2em]"
                            >
                                SIX-DIGIT CODE
                            </label>
                            <input
                                id="modal-otp"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                required
                                autoFocus
                                value={otp}
                                onChange={(event) =>
                                    setOtp(
                                        event.target.value.replace(/\D/g, "").slice(0, 6)
                                    )
                                }
                                placeholder="000000"
                                className="h-16 w-full border border-neutral-200 bg-white text-center font-serif text-2xl tracking-[0.6em] outline-none transition focus:border-[#A8895B]"
                            />
                            <p className="mt-2 text-[10px] text-neutral-400">
                                Your verification code is valid for 10 minutes.
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || otp.length !== 6}
                            className="flex h-12 w-full items-center justify-center gap-3 bg-[#171717] text-[9px] font-semibold tracking-[0.2em] text-white transition hover:bg-[#A8895B] disabled:opacity-50"
                        >
                            {loading ? "VERIFYING..." : "VERIFY & CONTINUE"}
                            {!loading && <FiArrowRight size={15} />}
                        </button>

                        <div className="flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => {
                                    setStep("details");
                                    setOtp("");
                                    setError("");
                                    setSuccess("");
                                }}
                                disabled={loading}
                                className="flex items-center gap-2 text-[9px] font-semibold tracking-wider text-neutral-500 hover:text-black"
                            >
                                <FiArrowLeft size={13} />
                                EDIT DETAILS
                            </button>

                            <button
                                type="button"
                                onClick={() => void sendOTP()}
                                disabled={loading || resendTimer > 0}
                                className="text-[9px] font-semibold tracking-wider text-[#A8895B] disabled:text-neutral-400"
                            >
                                {resendTimer > 0
                                    ? `RESEND IN ${formatTime(resendTimer)}`
                                    : "RESEND CODE"}
                            </button>
                        </div>
                    </form>
                )}

                {error && (
                    <div
                        role="alert"
                        className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700"
                    >
                        {error}
                    </div>
                )}

                {success && (
                    <div
                        role="status"
                        className="mt-5 border border-green-200 bg-green-50 px-4 py-3 text-xs leading-5 text-green-700"
                    >
                        {success}
                    </div>
                )}

                <div className="mt-8 border-t border-neutral-200 pt-5 text-center">
                    <p className="text-[9px] tracking-[0.2em] text-neutral-400">
                        A7 FASHION · YOUR STYLE, YOUR IDENTITY
                    </p>
                </div>
            </div>
        </div>
    );
}