import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
    FiCreditCard,
    FiRefreshCw,
    FiShield,
    FiGift,
    FiArrowDownLeft,
    FiAlertCircle,
    FiChevronRight,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

interface IUser {
    _id: string;
    name: string;
    walletBalance: number;
}

const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(amount);

const Wallet = () => {
    const [user, setUser] = useState<IUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchWallet = useCallback(async (refresh = false) => {
        try {
            if (refresh) setRefreshing(true);
            else setLoading(true);

            setError("");

            const response = await axios.get(`${API_URL}/users/me`, {
                withCredentials: true,
            });

            const userData = response.data?.data?.user;

            if (!userData || typeof userData.walletBalance !== "number") {
                throw new Error("Unable to load your wallet.");
            }

            setUser(userData);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.status === 401
                        ? "Please sign in to view your wallet."
                        : err.response?.data?.message || "Unable to load your wallet. Please try again."
                    : err instanceof Error
                        ? err.message
                        : "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        void fetchWallet();
    }, [fetchWallet]);

    const balance = Number(user?.walletBalance ?? 0);

    return (
        <main className="min-h-screen bg-[#f8f8f8] px-4 py-8 text-[#171717] sm:px-6 lg:px-10">
            <div className="mx-auto max-w-6xl">

                {/* Page Header */}
                <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400">
                            MY ACCOUNT
                        </p>
                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                            My Wallet
                        </h1>
                        <p className="mt-2 text-sm text-gray-500">
                            Your balance and shopping rewards, all in one place.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => void fetchWallet(true)}
                        disabled={loading || refreshing}
                        className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold transition hover:border-black disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <FiRefreshCw className={refreshing ? "animate-spin" : ""} />
                        Refresh
                    </button>
                </div>

                {/* Error State */}
                {error && (
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-100 bg-red-50 p-5">
                        <div className="flex items-center gap-3">
                            <FiAlertCircle className="shrink-0 text-red-600" size={20} />
                            <p className="text-sm text-red-700">{error}</p>
                        </div>

                        <button
                            type="button"
                            onClick={() => void fetchWallet()}
                            className="text-sm font-bold text-red-700 underline underline-offset-4"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {/* Wallet Balance Card */}
                <section className="relative overflow-hidden rounded-[28px] bg-[#151515] p-7 text-white shadow-xl sm:p-10 lg:p-12">
                    <div className="pointer-events-none absolute -right-20 -top-28 h-96 w-96 rounded-full border border-white/[0.06]" />
                    <div className="pointer-events-none absolute -right-8 -top-16 h-72 w-72 rounded-full border border-white/[0.06]" />
                    <div className="pointer-events-none absolute bottom-[-140px] left-[35%] h-72 w-72 rounded-full bg-white/[0.025] blur-3xl" />

                    <div className="relative z-10">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-3.5">
                                    <FiCreditCard size={23} />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold tracking-wide">
                                        A7 Wallet
                                    </p>
                                    <p className="mt-1 text-xs text-gray-400">
                                        Your shopping balance
                                    </p>
                                </div>
                            </div>

                            <span className="rounded-full border border-white/15 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-gray-300">
                                Wallet
                            </span>
                        </div>

                        <div className="mt-14">
                            <p className="text-xs font-medium uppercase tracking-[0.2em] text-gray-400">
                                Available balance
                            </p>

                            {loading ? (
                                <div className="mt-4 h-12 w-56 animate-pulse rounded-lg bg-white/10" />
                            ) : (
                                <h2 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                                    {formatPrice(balance)}
                                </h2>
                            )}
                        </div>

                        <div className="mt-14 flex flex-wrap items-end justify-between gap-5 border-t border-white/10 pt-6">
                            <div>
                                <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500">
                                    Wallet holder
                                </p>
                                <p className="mt-2 text-sm font-semibold">
                                    {loading ? "Loading..." : user?.name || "Customer"}
                                </p>
                            </div>

                            <p className="text-sm font-bold tracking-[0.3em] text-white/80">
                                A7 FASHION
                            </p>
                        </div>
                    </div>
                </section>

                {/* Benefits */}
                <div className="mt-7 grid gap-5 md:grid-cols-2">
                    <div className="group rounded-2xl border border-gray-200 bg-white p-6 transition hover:border-gray-300 hover:shadow-sm sm:p-7">
                        <div className="flex items-start gap-4">
                            <div className="rounded-xl bg-[#f4f4f4] p-3 text-black">
                                <FiGift size={22} />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold">
                                    Exclusive Rewards
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-gray-500">
                                    Enjoy exciting wallet rewards on eligible
                                    purchases, successful orders and referrals.
                                </p>
                            </div>
                            <FiChevronRight className="mt-1 text-gray-400 transition group-hover:translate-x-1" />
                        </div>
                    </div>

                    <div className="group rounded-2xl border border-gray-200 bg-white p-6 transition hover:border-gray-300 hover:shadow-sm sm:p-7">
                        <div className="flex items-start gap-4">
                            <div className="rounded-xl bg-[#f4f4f4] p-3 text-black">
                                <FiShield size={22} />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold">
                                    Safe & Secure
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-gray-500">
                                    Your wallet balance stays connected to your
                                    personal shopping account.
                                </p>
                            </div>
                            <FiChevronRight className="mt-1 text-gray-400 transition group-hover:translate-x-1" />
                        </div>
                    </div>
                </div>

                {/* Activity */}
                <section className="mt-9 overflow-hidden rounded-[24px] border border-gray-200 bg-white">
                    <div className="flex items-center justify-between border-b border-gray-100 px-6 py-6 sm:px-8">
                        <div>
                            <h2 className="text-lg font-bold">
                                Wallet Activity
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Your recent wallet activity.
                            </p>
                        </div>

                        <div className="rounded-xl bg-gray-100 p-3 text-gray-700">
                            <FiArrowDownLeft size={20} />
                        </div>
                    </div>

                    <div className="flex flex-col items-center px-6 py-14 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                            <FiCreditCard size={25} />
                        </div>

                        <h3 className="mt-5 text-base font-bold">
                            Nothing to show yet
                        </h3>

                        <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
                            Your wallet activity will appear here as you earn
                            rewards and use your wallet.
                        </p>
                    </div>
                </section>

                <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400">
                    <FiShield size={14} />
                    Your account is protected.
                </div>
            </div>
        </main>
    );
};

export default Wallet;