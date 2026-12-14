import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useUser } from "../context/UserContext";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND;

const authAPI = axios.create({
    baseURL: `${API_URL?.replace(/\/+$/, "")}/users`,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

type LoginStep = "details" | "otp";

interface ApiResponse {
    statusCode?: number;
    message?: string;
    data?: {
        user?: {
            _id: string;
            name?: string;
            email: string;
            phoneNumber: string;
            isNew?: boolean;
        };
        email?: string;
        expiresIn?: number;
        isExistingUser?: boolean;
    };
}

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

export default function Login() {
    const navigate = useNavigate();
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
        if (resendTimer <= 0) return;

        const timer = window.setInterval(() => {
            setResendTimer((previous) => Math.max(0, previous - 1));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [resendTimer > 0]);

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remaining
        ).padStart(2, "0")}`;
    };

    const sendOTP = async () => {
        setError("");
        setSuccess("");

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phoneNumber.trim();

        if (!normalizedEmail || !normalizedPhone) {
            setError("Please enter both your email and phone number.");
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
            setError("Please enter a valid 6-digit verification code.");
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

            setSuccess(data.message || "Welcome to A7 FASHION!");

            navigate("/", { replace: true });
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleDetailsSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void sendOTP();
    };

    const handleOTPSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void verifyOTP();
    };

    const resetForm = () => {
        setStep("details");
        setOtp("");
        setError("");
        setSuccess("");
        setResendTimer(0);
    };

    return (
        <main className="min-h-screen bg-[#F8F7F4] text-[#171717]">
            <header className="relative z-20 border-b border-black/[0.06] bg-[#F8F7F4]/95">
                <div className="mx-auto flex h-[82px] max-w-[1600px] items-center justify-between px-6 md:px-12 lg:px-20">
                    <a href="/" className="group flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center border border-[#C6A779]">
                            <span className="font-serif text-xl tracking-tighter">
                                A7
                            </span>
                        </div>

                        <div>
                            <p className="text-[13px] font-semibold tracking-[0.32em]">
                                FASHION
                            </p>
                            <p className="mt-0.5 text-[8px] tracking-[0.32em] text-[#9A8B76]">
                                STYLE WITHOUT LIMITS
                            </p>
                        </div>
                    </a>

                    <a
                        href="/"
                        className="group flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#77736C] transition hover:text-[#A8895B]"
                    >
                        <span className="transition-transform group-hover:-translate-x-1">
                            ←
                        </span>
                        Back to store
                    </a>
                </div>
            </header>

            <section className="mx-auto grid min-h-[calc(100vh-82px)] max-w-[1600px] lg:grid-cols-[1.08fr_0.92fr]">
                <div className="relative hidden overflow-hidden bg-[#E9E4DB] lg:flex lg:min-h-[780px] lg:flex-col lg:justify-between">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,255,255,0.85),transparent_65%)]" />

                    <div className="absolute -right-20 top-24 select-none font-serif text-[350px] leading-none text-[#DCD3C4]/50">
                        7
                    </div>

                    <div className="relative z-10 px-14 pt-16 xl:px-24 xl:pt-20">
                        <div className="flex items-center gap-3">
                            <div className="h-px w-10 bg-[#B18C5A]" />
                            <span className="text-[10px] font-semibold uppercase tracking-[0.4em] text-[#92764D]">
                                THE A7 EXPERIENCE
                            </span>
                        </div>
                    </div>

                    <div className="relative z-10 max-w-2xl px-14 pb-20 xl:px-24">
                        <p className="mb-6 text-[11px] uppercase tracking-[0.35em] text-[#947C5A]">
                            Made to make an impression
                        </p>

                        <h1 className="font-serif text-6xl leading-[1.12] tracking-tight xl:text-[86px]">
                            Beyond
                            <br />
                            ordinary.
                            <br />
                            <span className="italic text-[#AA895C]">
                                Be original.
                            </span>
                        </h1>

                        <p className="mt-9 max-w-sm text-sm leading-8 text-[#777066]">
                            Discover a wardrobe that speaks before you do.
                            Thoughtfully selected essentials for those who
                            define their own style.
                        </p>

                        <div className="mt-12 flex items-center gap-5">
                            <div className="h-px w-16 bg-[#B18C5A]" />
                            <span className="text-[9px] uppercase tracking-[0.3em] text-[#8A806F]">
                                A different kind of fashion
                            </span>
                        </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between border-t border-[#D7CFC1] px-14 py-7 xl:px-24">
                        <span className="text-[9px] uppercase tracking-[0.25em] text-[#82796C]">
                            A7 FASHION
                        </span>
                        <span className="text-[9px] uppercase tracking-[0.25em] text-[#82796C]">
                            Est. for everyday
                        </span>
                    </div>
                </div>

                <div className="flex items-center justify-center px-6 py-16 sm:px-12 lg:px-14 xl:px-24">
                    <div className="w-full max-w-[440px]">
                        <div className="mb-11">
                            <div className="mb-6 flex items-center gap-3">
                                <div className="h-px w-8 bg-[#B18C5A]" />
                                <span className="text-[9px] font-semibold uppercase tracking-[0.35em] text-[#A18457]">
                                    {step === "details"
                                        ? "YOUR JOURNEY STARTS HERE"
                                        : "ACCOUNT VERIFICATION"}
                                </span>
                            </div>

                            <h2 className="font-serif text-[42px] leading-tight tracking-tight sm:text-[50px]">
                                {step === "details" ? (
                                    <>
                                        Welcome
                                        <span className="italic text-[#AD8D60]">
                                            {" "}back.
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        Almost
                                        <span className="italic text-[#AD8D60]">
                                            {" "}there.
                                        </span>
                                    </>
                                )}
                            </h2>

                            <p className="mt-5 max-w-sm text-[13px] leading-7 text-[#888279]">
                                {step === "details"
                                    ? "Sign in or create your A7 account. Your next favourite look is just a step away."
                                    : `We've sent a verification code to ${email}. Enter it below to continue.`}
                            </p>
                        </div>

                        {step === "details" && (
                            <form
                                onSubmit={handleDetailsSubmit}
                                className="space-y-7"
                            >
                                <div className="space-y-2.5">
                                    <label
                                        htmlFor="email"
                                        className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#514D46]"
                                    >
                                        Email address
                                    </label>

                                    <input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        placeholder="name@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="h-[58px] w-full border border-[#E0DDD6] bg-white px-5 text-[13px] transition duration-300 placeholder:text-[#B6B2AA] hover:border-[#C7B18D] focus:border-[#A8895B] focus:outline-none focus:ring-1 focus:ring-[#A8895B]/20"
                                    />
                                </div>

                                <div className="space-y-2.5">
                                    <label
                                        htmlFor="phone"
                                        className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#514D46]"
                                    >
                                        Phone number
                                    </label>

                                    <input
                                        id="phone"
                                        type="tel"
                                        autoComplete="tel"
                                        required
                                        placeholder="+91 XXXXX XXXXX"
                                        value={phoneNumber}
                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                        className="h-[58px] w-full border border-[#E0DDD6] bg-white px-5 text-[13px] transition duration-300 placeholder:text-[#B6B2AA] hover:border-[#C7B18D] focus:border-[#A8895B] focus:outline-none focus:ring-1 focus:ring-[#A8895B]/20"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="group flex h-[60px] w-full items-center justify-center gap-4 bg-[#171717] text-[10px] font-semibold uppercase tracking-[0.28em] text-white transition duration-300 hover:bg-[#A8895B] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {loading
                                        ? "Sending verification code..."
                                        : "Continue"}

                                    {!loading && (
                                        <span className="transition-transform group-hover:translate-x-2">
                                            →
                                        </span>
                                    )}
                                </button>
                            </form>
                        )}

                        {step === "otp" && (
                            <form
                                onSubmit={handleOTPSubmit}
                                className="space-y-7"
                            >
                                <div className="border border-[#E6E0D6] bg-white p-5">
                                    <p className="text-[9px] uppercase tracking-[0.22em] text-[#9A9286]">
                                        Verification email sent to
                                    </p>

                                    <p className="mt-2 break-all text-[13px] font-medium">
                                        {email}
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    <label
                                        htmlFor="otp"
                                        className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-[#514D46]"
                                    >
                                        Six-digit verification code
                                    </label>

                                    <input
                                        id="otp"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        maxLength={6}
                                        required
                                        autoFocus
                                        placeholder="000000"
                                        value={otp}
                                        onChange={(e) =>
                                            setOtp(
                                                e.target.value.replace(/\D/g, "").slice(0, 6)
                                            )
                                        }
                                        className="h-[68px] w-full border border-[#E0DDD6] bg-white px-5 text-center font-serif text-2xl tracking-[0.65em] transition placeholder:text-[#D7D3CC] focus:border-[#A8895B] focus:outline-none focus:ring-1 focus:ring-[#A8895B]/20"
                                    />

                                    <p className="text-[10px] leading-5 text-[#999187]">
                                        Your verification code is valid for 10 minutes.
                                    </p>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading || otp.length !== 6}
                                    className="group flex h-[60px] w-full items-center justify-center gap-4 bg-[#171717] text-[10px] font-semibold uppercase tracking-[0.28em] text-white transition duration-300 hover:bg-[#A8895B] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {loading ? "Verifying..." : "Verify & Sign In"}

                                    {!loading && (
                                        <span className="transition-transform group-hover:translate-x-2">
                                            →
                                        </span>
                                    )}
                                </button>

                                <div className="flex items-center justify-between border-t border-[#E7E2DA] pt-6">
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        disabled={loading}
                                        className="text-[10px] font-medium uppercase tracking-[0.15em] text-[#89837A] transition hover:text-black disabled:opacity-50"
                                    >
                                        ← Edit details
                                    </button>

                                    <button
                                        type="button"
                                        onClick={sendOTP}
                                        disabled={loading || resendTimer > 0}
                                        className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#A8895B] transition hover:text-black disabled:cursor-not-allowed disabled:text-[#BDB8AF]"
                                    >
                                        {resendTimer > 0
                                            ? `Resend in ${formatTime(resendTimer)}`
                                            : "Resend code"}
                                    </button>
                                </div>
                            </form>
                        )}

                        {error && (
                            <div
                                role="alert"
                                className="mt-6 border border-[#E9CACA] bg-[#FFF5F5] px-5 py-4 text-xs leading-6 text-[#A33F3F]"
                            >
                                {error}
                            </div>
                        )}

                        {success && (
                            <div
                                role="status"
                                className="mt-6 border border-[#D8E4D4] bg-[#F5F9F2] px-5 py-4 text-xs leading-6 text-[#55734D]"
                            >
                                {success}
                            </div>
                        )}

                        <div className="mt-16 border-t border-[#E5E0D8] pt-7">
                            <div className="flex items-center justify-center gap-3">
                                <div className="h-px w-8 bg-[#C6A779]" />
                                <span className="text-[9px] uppercase tracking-[0.28em] text-[#9C9488]">
                                    A7 FASHION
                                </span>
                                <div className="h-px w-8 bg-[#C6A779]" />
                            </div>

                            <p className="mt-5 text-center text-[10px] leading-6 text-[#A09A90]">
                                Secure authentication · Your style, your identity.
                            </p>

                            <p className="mt-3 text-center text-[10px] text-[#A09A90]">
                                By continuing, you agree to our{" "}
                                <a
                                    href="/terms"
                                    className="text-[#92764D] underline underline-offset-4"
                                >
                                    Terms
                                </a>
                                {" "}and{" "}
                                <a
                                    href="/privacy"
                                    className="text-[#92764D] underline underline-offset-4"
                                >
                                    Privacy Policy
                                </a>.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}