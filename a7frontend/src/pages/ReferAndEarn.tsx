import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import {
    FiArrowDownRight,
    FiArrowRight,
    FiCheck,
    FiCopy,
    FiGift,
    FiLoader,
    FiMessageCircle,
    FiShare2,
    FiShield,
    FiStar,
    FiTag,
    FiUsers,
    FiCreditCard,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

interface ReferralUser {
    _id: string;
    name?: string;
    email?: string;
    referralCode?: string;
    referredBy?: string;
    isFirstLogin?: boolean;
}

const ReferAndEarn = () => {
    const [user, setUser] = useState<ReferralUser | null>(null);
    const [referralInput, setReferralInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(false);
    const [copied, setCopied] = useState(false);
    const [notification, setNotification] = useState("");
    const [notificationType, setNotificationType] = useState<"success" | "error">("success");

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await axios.get(`${API_URL}/users/me`, {
                    withCredentials: true,
                });

                const currentUser =
                    response.data?.data?.user ||
                    response.data?.user ||
                    response.data?.data;

                setUser(currentUser || null);
            } catch (error) {
                console.error("Unable to load user:", error);
                showNotification("Unable to load your account details.", "error");
            } finally {
                setLoading(false);
            }
        };

        if (API_URL) {
            void fetchUser();
        } else {
            setLoading(false);
            showNotification("Backend URL is not configured.", "error");
        }
    }, []);

    const showNotification = (
        message: string,
        type: "success" | "error" = "success"
    ) => {
        setNotification(message);
        setNotificationType(type);

        window.setTimeout(() => {
            setNotification("");
        }, 3500);
    };

    const copyCode = async () => {
        if (!user?.referralCode) return;

        try {
            await navigator.clipboard.writeText(user.referralCode);
            setCopied(true);
            showNotification("Referral code copied.");

            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            showNotification("Unable to copy referral code.", "error");
        }
    };

    const shareCode = () => {
        if (!user?.referralCode) return;

        const text = `Discover A7 Fashion with me! Use my referral code ${user.referralCode} when creating your account.`;

        window.open(
            `https://wa.me/?text=${encodeURIComponent(text)}`,
            "_blank",
            "noopener,noreferrer"
        );
    };

    const applyReferralCode = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const code = referralInput.trim().toUpperCase();

        if (!code) {
            showNotification("Please enter a referral code.", "error");
            return;
        }

        if (!user?.isFirstLogin) {
            showNotification("Your account is not eligible to apply a referral code.", "error");
            return;
        }

        try {
            setApplying(true);

            const response = await axios.post(
                `${API_URL}/users/add-referral`,
                { referralCode: code },
                { withCredentials: true }
            );

            const updatedUser =
                response.data?.data?.user ||
                response.data?.user;

            setUser((previous) => ({
                ...previous!,
                ...(updatedUser || {}),
                referredBy: updatedUser?.referredBy || code,
                isFirstLogin: false,
            }));

            setReferralInput("");
            showNotification(
                response.data?.message || "Referral code applied successfully."
            );
        } catch (error) {
            const errorMessage = axios.isAxiosError(error)
                ? error.response?.data?.message ||
                  "Unable to apply this referral code."
                : "Something went wrong. Please try again.";

            showNotification(errorMessage, "error");
        } finally {
            setApplying(false);
        }
    };

    if (loading) {
        return (
            <main className="flex min-h-[70vh] items-center justify-center bg-[#F8F7F4]">
                <div className="flex items-center gap-3 text-sm text-neutral-500">
                    <FiLoader className="animate-spin" size={18} />
                    Preparing your rewards...
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen overflow-hidden bg-[#F8F7F4] text-[#171717]">
            {notification && (
                <div className="fixed right-4 top-24 z-[100] w-[calc(100%-32px)] max-w-sm animate-in slide-in-from-top-3">
                    <div
                        className={`flex items-center gap-3 rounded-xl border bg-white px-4 py-4 shadow-xl ${
                            notificationType === "success"
                                ? "border-green-200"
                                : "border-red-200"
                        }`}
                    >
                        {notificationType === "success" ? (
                            <FiCheck className="shrink-0 text-green-600" size={19} />
                        ) : (
                            <FiShield className="shrink-0 text-red-500" size={19} />
                        )}
                        <p className="text-sm text-neutral-700">{notification}</p>
                    </div>
                </div>
            )}

            <section className="relative overflow-hidden bg-[#171715] text-white">
                <div className="pointer-events-none absolute -right-32 -top-40 h-[500px] w-[500px] rounded-full border border-[#C5A878]/10" />
                <div className="pointer-events-none absolute -right-16 -top-24 h-[350px] w-[350px] rounded-full border border-[#C5A878]/15" />
                <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-[#C5A878]/[0.06] to-transparent" />

                <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:px-14 lg:py-24">
                    <div>
                        <div className="flex items-center gap-3">
                            <span className="h-px w-9 bg-[#C5A878]" />
                            <p className="text-[10px] font-semibold tracking-[0.35em] text-[#C5A878]">
                                THE A7 REWARDS CLUB
                            </p>
                        </div>

                        <h1 className="mt-8 max-w-2xl text-[42px] font-medium leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-[76px]">
                            Good things
                            <br />
                            are better
                            <br />
                            <span className="font-serif italic text-[#C5A878]">
                                shared.
                            </span>
                        </h1>

                        <p className="mt-7 max-w-md text-sm leading-7 text-white/55 sm:text-base">
                            Your style has a circle. Invite your people to
                            A7 Fashion and enjoy exclusive wallet rewards
                            on eligible purchases.
                        </p>

                        <a
                            href="#referral-code"
                            className="mt-9 inline-flex items-center gap-4 border border-[#C5A878]/50 bg-[#C5A878] px-6 py-4 text-[10px] font-bold tracking-[0.18em] text-[#171715] transition hover:bg-[#D5BB94]"
                        >
                            EXPLORE YOUR REWARDS
                            <FiArrowDownRight size={17} />
                        </a>
                    </div>

                    <div className="relative mx-auto w-full max-w-[410px]">
                        <div className="absolute -inset-5 rounded-full bg-[#C5A878]/[0.06] blur-3xl" />

                        <div className="relative border border-[#C5A878]/30 bg-gradient-to-br from-[#292822] to-[#1C1C19] p-6 shadow-2xl sm:p-8">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-[9px] font-semibold tracking-[0.3em] text-[#C5A878]">
                                        A7 FASHION
                                    </p>
                                    <p className="mt-2 text-xs text-white/45">
                                        FIRST ORDER PRIVILEGE
                                    </p>
                                </div>
                                <FiStar size={22} className="text-[#C5A878]" />
                            </div>

                            <div className="my-12">
                                <p className="text-[10px] tracking-[0.25em] text-white/40">
                                    YOUR FIRST ELIGIBLE ORDER
                                </p>
                                <div className="mt-3 flex items-baseline gap-2">
                                    <span className="font-serif text-7xl text-[#C5A878] sm:text-8xl">
                                        10%
                                    </span>
                                    <span className="text-sm tracking-wide text-white/65">
                                        BACK
                                    </span>
                                </div>
                                <p className="mt-3 text-xs text-white/45">
                                    As wallet credit on the eligible order amount.
                                </p>
                            </div>

                            <div className="border-t border-white/10 pt-5">
                                <div className="flex items-center justify-between text-[9px] tracking-[0.2em] text-white/40">
                                    <span>EXCLUSIVE BENEFIT</span>
                                    <span className="text-[#C5A878]">A7 REWARDS</span>
                                </div>
                            </div>
                        </div>

                        <p className="mt-5 text-center text-[9px] tracking-[0.22em] text-white/35">
                            TERMS AND ELIGIBILITY APPLY
                        </p>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 lg:px-14 lg:py-20">
                <div className="grid gap-6 lg:grid-cols-2">
                    <div
                        id="referral-code"
                        className="relative overflow-hidden border border-neutral-200 bg-white p-6 sm:p-9"
                    >
                        <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full border border-[#C5A878]/20" />
                        <div className="absolute -right-5 -top-5 h-28 w-28 rounded-full border border-[#C5A878]/20" />

                        <div className="relative">
                            <div className="flex items-center justify-between">
                                <div className="flex h-11 w-11 items-center justify-center bg-[#F4F0E8] text-[#A98A58]">
                                    <FiGift size={20} />
                                </div>
                                <span className="text-[9px] font-semibold tracking-[0.25em] text-neutral-400">
                                    YOUR INVITATION
                                </span>
                            </div>

                            <h2 className="mt-8 text-2xl font-medium tracking-tight sm:text-3xl">
                                Your personal code.
                            </h2>

                            <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-500">
                                A little invitation from you to someone special.
                                Share your unique code with friends.
                            </p>

                            <div className="mt-8 border border-dashed border-[#C5A878]/60 bg-[#FAF8F3] p-5 sm:p-6">
                                <p className="text-[9px] font-semibold tracking-[0.25em] text-neutral-400">
                                    YOUR REFERRAL CODE
                                </p>

                                <div className="mt-3 flex items-center justify-between gap-3">
                                    <span className="break-all text-2xl font-bold tracking-[0.18em] sm:text-3xl">
                                        {user?.referralCode || "NOT AVAILABLE"}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={copyCode}
                                        disabled={!user?.referralCode}
                                        aria-label="Copy referral code"
                                        className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#171715] text-white transition hover:bg-[#A98A58] disabled:opacity-40"
                                    >
                                        {copied ? (
                                            <FiCheck size={18} />
                                        ) : (
                                            <FiCopy size={18} />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="mt-5 grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={copyCode}
                                    disabled={!user?.referralCode}
                                    className="flex items-center justify-center gap-2 border border-neutral-200 px-3 py-4 text-[10px] font-bold tracking-wider transition hover:border-black disabled:opacity-40"
                                >
                                    <FiCopy size={15} />
                                    {copied ? "COPIED" : "COPY CODE"}
                                </button>

                                <button
                                    type="button"
                                    onClick={shareCode}
                                    disabled={!user?.referralCode}
                                    className="flex items-center justify-center gap-2 bg-[#171715] px-3 py-4 text-[10px] font-bold tracking-wider text-white transition hover:bg-[#A98A58] disabled:opacity-40"
                                >
                                    <FiShare2 size={15} />
                                    SHARE CODE
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={shareCode}
                                disabled={!user?.referralCode}
                                className="mt-3 flex w-full items-center justify-center gap-2 py-3 text-xs font-semibold text-[#527B56] transition hover:bg-green-50 disabled:opacity-40"
                            >
                                <FiMessageCircle size={17} />
                                Share with friends on WhatsApp
                            </button>
                        </div>
                    </div>

                    <div className="border border-neutral-200 bg-white p-6 sm:p-9">
                        <div className="flex items-center justify-between">
                            <div className="flex h-11 w-11 items-center justify-center bg-[#F4F0E8] text-[#A98A58]">
                                <FiTag size={20} />
                            </div>
                            <span className="text-[9px] font-semibold tracking-[0.25em] text-neutral-400">
                                GOT AN INVITATION?
                            </span>
                        </div>

                        <h2 className="mt-8 text-2xl font-medium tracking-tight sm:text-3xl">
                            Enter a friend's code.
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-neutral-500">
                            Have a referral code? Apply it to your account
                            during the eligible referral setup process.
                        </p>

                        {user?.isFirstLogin ? (
                            <form onSubmit={applyReferralCode} className="mt-9">
                                <label
                                    htmlFor="referralCode"
                                    className="mb-3 block text-[9px] font-bold tracking-[0.2em] text-neutral-500"
                                >
                                    REFERRAL CODE
                                </label>

                                <input
                                    id="referralCode"
                                    type="text"
                                    value={referralInput}
                                    onChange={(event) =>
                                        setReferralInput(
                                            event.target.value.toUpperCase()
                                        )
                                    }
                                    placeholder="ENTER YOUR CODE"
                                    maxLength={30}
                                    autoComplete="off"
                                    className="h-14 w-full border border-neutral-200 bg-[#FAF9F6] px-4 text-sm font-semibold tracking-[0.15em] outline-none transition placeholder:text-neutral-300 focus:border-[#A98A58]"
                                />

                                <button
                                    type="submit"
                                    disabled={applying || !referralInput.trim()}
                                    className="mt-4 flex h-14 w-full items-center justify-center gap-3 bg-[#171715] text-[10px] font-bold tracking-[0.2em] text-white transition hover:bg-[#A98A58] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {applying ? (
                                        <>
                                            <FiLoader className="animate-spin" />
                                            APPLYING CODE
                                        </>
                                    ) : (
                                        <>
                                            APPLY REFERRAL CODE
                                            <FiArrowRight size={16} />
                                        </>
                                    )}
                                </button>
                            </form>
                        ) : (
                            <div className="mt-9 border border-[#D9C8A8] bg-[#FAF8F3] p-6">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EDE5D5] text-[#A98A58]">
                                        <FiCheck size={18} />
                                    </div>
                                    <p className="text-sm font-semibold">
                                        Referral setup completed
                                    </p>
                                </div>
                                <p className="mt-3 text-xs leading-6 text-neutral-500">
                                    Your account has already completed its
                                    initial referral process. A referral code
                                    cannot be applied again.
                                </p>
                            </div>
                        )}

                        <div className="mt-7 flex items-start gap-3 border-t border-neutral-100 pt-5">
                            <FiShield className="mt-0.5 shrink-0 text-neutral-400" size={17} />
                            <p className="text-[10px] leading-5 text-neutral-400">
                                Referral codes are subject to account eligibility
                                and the applicable referral terms.
                            </p>
                        </div>
                    </div>
                </div>

                <section className="mt-20">
                    <div className="flex flex-wrap items-end justify-between gap-5">
                        <div>
                            <p className="text-[9px] font-bold tracking-[0.3em] text-[#A98A58]">
                                THE REWARDS EXPERIENCE
                            </p>
                            <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
                                How it works.
                            </h2>
                        </div>

                        <p className="max-w-xs text-xs leading-6 text-neutral-500">
                            A simple way to share your favourite fashion
                            and enjoy eligible rewards.
                        </p>
                    </div>

                    <div className="mt-9 grid gap-px border border-neutral-200 bg-neutral-200 sm:grid-cols-3">
                        <div className="bg-[#F8F7F4] p-7 sm:p-9">
                            <span className="font-serif text-4xl italic text-[#B49A70]">
                                01
                            </span>
                            <div className="mt-7 flex h-11 w-11 items-center justify-center bg-white">
                                <FiShare2 size={19} />
                            </div>
                            <h3 className="mt-5 text-base font-semibold">
                                Share your code
                            </h3>
                            <p className="mt-3 text-xs leading-6 text-neutral-500">
                                Send your unique A7 Fashion referral code
                                to your friends and family.
                            </p>
                        </div>

                        <div className="bg-[#F8F7F4] p-7 sm:p-9">
                            <span className="font-serif text-4xl italic text-[#B49A70]">
                                02
                            </span>
                            <div className="mt-7 flex h-11 w-11 items-center justify-center bg-white">
                                <FiUsers size={19} />
                            </div>
                            <h3 className="mt-5 text-base font-semibold">
                                They join A7
                            </h3>
                            <p className="mt-3 text-xs leading-6 text-neutral-500">
                                Your friends apply your code through
                                the eligible account setup process.
                            </p>
                        </div>

                        <div className="bg-[#F8F7F4] p-7 sm:p-9">
                            <span className="font-serif text-4xl italic text-[#B49A70]">
                                03
                            </span>
                            <div className="mt-7 flex h-11 w-11 items-center justify-center bg-white">
                                <FiCreditCard size={19} />
                            </div>
                            <h3 className="mt-5 text-base font-semibold">
                                Enjoy wallet rewards
                            </h3>
                            <p className="mt-3 text-xs leading-6 text-neutral-500">
                                Eligible purchases can unlock wallet rewards
                                according to the offer terms.
                            </p>
                        </div>
                    </div>
                </section>

                <section className="mt-16 overflow-hidden bg-[#EDE8DE]">
                    <div className="grid items-center gap-8 p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:p-12">
                        <div>
                            <p className="text-[9px] font-bold tracking-[0.3em] text-[#9B8057]">
                                YOUR FIRST ORDER
                            </p>
                            <h2 className="mt-4 max-w-xl text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                                Your first eligible order comes with something extra.
                            </h2>
                            <p className="mt-4 max-w-lg text-xs leading-6 text-neutral-600">
                                Get 10% of the eligible first-order amount
                                credited to your wallet, subject to the
                                applicable offer terms.
                            </p>
                        </div>

                        <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-full border border-[#B49A70]/50 bg-[#F8F6F0] sm:h-44 sm:w-44">
                            <span className="font-serif text-5xl text-[#9B8057] sm:text-6xl">
                                10%
                            </span>
                            <span className="mt-1 text-[8px] font-bold tracking-[0.2em] text-neutral-500">
                                WALLET CREDIT
                            </span>
                        </div>
                    </div>
                </section>

                <section className="mt-16 border-t border-neutral-200 pt-10">
                    <div className="flex flex-wrap items-center justify-between gap-5">
                        <div>
                            <p className="text-[9px] font-bold tracking-[0.3em] text-[#A98A58]">
                                A7 REWARDS
                            </p>
                            <h2 className="mt-3 text-2xl font-medium tracking-tight">
                                Your rewards journey.
                            </h2>
                            <p className="mt-2 text-xs text-neutral-500">
                                Your referral and wallet activity will appear here.
                            </p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#A98A58]">
                            <FiCreditCard size={21} />
                        </div>
                    </div>

                    <div className="mt-7 border border-neutral-200 bg-white px-6 py-12 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F0E8] text-[#A98A58]">
                            <FiGift size={21} />
                        </div>
                        <h3 className="mt-5 text-sm font-semibold">
                            Your rewards activity
                        </h3>
                        <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-neutral-500">
                            Referral history and reward transactions will be
                            displayed here when connected to your rewards data.
                        </p>
                    </div>
                </section>

                <footer className="mt-16 flex flex-col items-center border-t border-neutral-200 pt-8 text-center">
                    <p className="text-[9px] font-bold tracking-[0.35em] text-[#A98A58]">
                        A7 FASHION
                    </p>
                    <p className="mt-3 text-xs text-neutral-400">
                        Share more. Discover more.
                    </p>
                </footer>
            </section>
        </main>
    );
};

export default ReferAndEarn;