import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    FiUser,
    FiMail,
    FiPhone,
    FiShoppingBag,
    FiCreditCard,
    FiGift,
    FiEdit2,
    FiCopy,
    FiCheck,
    FiArrowRight,
    FiLogOut,
    FiX,
    FiSave,
    FiShield,
} from "react-icons/fi";

import { useUser } from "../context/UserContext";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

const Profile = () => {
    const {
        user,
        isAuthenticated,
        isLoading,
        logout,
        refreshUser,
    } = useUser();

    const navigate = useNavigate();

    const [copied, setCopied] = useState(false);
    const [editOpen, setEditOpen] = useState(false);

    const [name, setName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const copyReferralCode = async () => {
        if (!user?.referralCode) return;

        try {
            await navigator.clipboard.writeText(user.referralCode);
            setCopied(true);

            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setError("Unable to copy referral code.");
        }
    };

    const openEditModal = () => {
        if (!user) return;

        setName(user.name || "");
        setPhoneNumber(user.phoneNumber || "");
        setError("");
        setSuccess("");
        setEditOpen(true);
    };

    const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setError("");
        setSuccess("");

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

        const nameChanged = trimmedName !== user?.name;
        const phoneChanged = trimmedPhone !== user?.phoneNumber;

        if (!nameChanged && !phoneChanged) {
            setError("No changes have been made.");
            return;
        }

        try {
            setSaving(true);

            const response = await fetch(
                `${API_URL}/users/update-user-details`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: trimmedName,
                        phoneNumber: trimmedPhone,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to update your details."
                );
            }

            // Refresh the global UserContext with updated backend data.
            await refreshUser();

            setEditOpen(false);
            setSuccess("Your profile has been updated successfully.");

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        // Connect your backend logout endpoint here when implemented.
        logout();
        navigate("/login", { replace: true });
    };

    if (isLoading) {
        return (
            <main className="flex min-h-[70vh] items-center justify-center bg-[#F8F7F4]">
                <div className="text-center">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#D2B98F] border-t-transparent" />
                    <p className="mt-4 text-xs uppercase tracking-[0.2em] text-neutral-500">
                        Loading your account
                    </p>
                </div>
            </main>
        );
    }

    if (!isAuthenticated || !user) {
        return (
            <main className="flex min-h-[70vh] items-center justify-center bg-[#F8F7F4] px-6">
                <div className="max-w-md text-center">
                    <p className="text-xs uppercase tracking-[0.3em] text-[#A8895B]">
                        A7 FASHION
                    </p>

                    <h1 className="mt-5 font-serif text-4xl">
                        Your account awaits.
                    </h1>

                    <p className="mt-4 text-sm leading-7 text-neutral-500">
                        Sign in to access your profile, orders, wallet and personal details.
                    </p>

                    <Link
                        to="/login"
                        className="mt-8 inline-flex items-center gap-3 bg-black px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#A8895B]"
                    >
                        Sign In <FiArrowRight />
                    </Link>
                </div>
            </main>
        );
    }

    const shortcuts = [
        {
            title: "My Orders",
            description: "Track and manage your purchases.",
            icon: FiShoppingBag,
            link: "/orders",
        },
        {
            title: "Shopping Cart",
            description: "View your selected items.",
            icon: FiShoppingBag,
            link: "/cart",
        },
        {
            title: "My Wallet",
            description: "Check your available balance.",
            icon: FiCreditCard,
            link: "/wallet",
        },
    ];

    return (
        <main className="min-h-screen bg-[#F8F7F4] text-[#171717]">

            

            <section className="mx-auto max-w-[1250px] px-6 py-12 sm:px-10 lg:px-12 lg:py-16">

                {success && (
                    <div className="mb-7 flex items-center gap-3 border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800">
                        <FiCheck />
                        {success}
                        <button
                            onClick={() => setSuccess("")}
                            className="ml-auto"
                        >
                            <FiX />
                        </button>
                    </div>
                )}

                <div className="grid gap-8 lg:grid-cols-[0.85fr_1.65fr]">

                    {/* PROFILE CARD */}
                    <aside className="h-fit border border-[#E9E4DB] bg-white">

                        <div className="bg-[#171717] px-7 py-10 text-white sm:px-9">

                            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#C6A779] bg-[#292929] font-serif text-2xl text-[#D9BE94]">
                                {user.name?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <h2 className="mt-6 font-serif text-3xl">
                                {user.name || "Welcome"}
                            </h2>

                            <p className="mt-2 break-all text-xs text-neutral-400">
                                {user.email}
                            </p>

                            <div className="mt-6 inline-flex items-center gap-2 border border-[#C6A779]/40 px-3 py-2 text-[9px] uppercase tracking-[0.2em] text-[#D9BE94]">
                                <FiShield size={13} />
                                A7 Member
                            </div>
                        </div>

                        <div className="space-y-5 p-7 sm:p-9">

                            <div>
                                <p className="text-[9px] uppercase tracking-[0.2em] text-neutral-400">
                                    Account status
                                </p>

                                <div className="mt-3 flex items-center justify-between">
                                    <span className="text-xs text-neutral-600">
                                        Email verification
                                    </span>

                                    <span className={`text-[10px] font-semibold ${
                                        user.isEmailVerified
                                            ? "text-green-700"
                                            : "text-red-600"
                                    }`}>
                                        {user.isEmailVerified ? "Verified" : "Pending"}
                                    </span>
                                </div>

                                <div className="mt-3 flex items-center justify-between">
                                    <span className="text-xs text-neutral-600">
                                        Phone verification
                                    </span>

                                    <span className={`text-[10px] font-semibold ${
                                        user.isPhoneVerified
                                            ? "text-green-700"
                                            : "text-red-600"
                                    }`}>
                                        {user.isPhoneVerified ? "Verified" : "Pending"}
                                    </span>
                                </div>
                            </div>

                            {/* REFERRAL */}
                            <div className="border-t border-neutral-100 pt-5">
                                <p className="text-[9px] uppercase tracking-[0.2em] text-neutral-400">
                                    Referral code
                                </p>

                                <div className="mt-3 flex items-center justify-between gap-2 border border-[#E9E4DB] bg-[#F8F7F4] px-3 py-3">
                                    <span className="truncate text-sm font-semibold tracking-[0.15em]">
                                        {user.referralCode || "Not available"}
                                    </span>

                                    <button
                                        onClick={copyReferralCode}
                                        disabled={!user.referralCode}
                                        className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#A18457] hover:text-black disabled:opacity-40"
                                    >
                                        {copied ? <FiCheck /> : <FiCopy />}
                                        {copied ? "Copied" : "Copy"}
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={handleLogout}
                                className="flex w-full items-center justify-center gap-3 border border-[#E9E4DB] py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-red-600 transition hover:border-red-200 hover:bg-red-50"
                            >
                                <FiLogOut />
                                Sign Out
                            </button>
                        </div>
                    </aside>

                    {/* RIGHT CONTENT */}
                    <div className="space-y-8">

                        {/* WALLET */}
                        <div className="relative overflow-hidden bg-[#DCD1BD] p-8 sm:p-10">
                            <div className="absolute -right-8 -top-12 font-serif text-[180px] leading-none text-white/20">
                                A
                            </div>

                            <div className="relative">
                                <div className="flex items-center gap-3 text-[#796747]">
                                    <FiCreditCard size={18} />

                                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em]">
                                        Your wallet balance
                                    </p>
                                </div>

                                <h2 className="mt-6 font-serif text-5xl">
                                    ₹{(user.walletBalance ?? 0).toLocaleString("en-IN")}
                                </h2>

                                <p className="mt-3 text-xs text-[#796747]">
                                    Available balance in your A7 wallet.
                                </p>

                                <Link
                                    to="/wallet"
                                    className="mt-7 inline-flex items-center gap-3 border-b border-[#796747] pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5F4D30] transition hover:gap-5"
                                >
                                    View wallet <FiArrowRight />
                                </Link>
                            </div>
                        </div>

                        {/* QUICK LINKS */}
                        <div>
                            <div className="mb-6">
                                <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#A18457]">
                                    Your account
                                </p>

                                <h2 className="mt-2 font-serif text-3xl">
                                    Quick access.
                                </h2>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                {shortcuts.map((item) => {
                                    const ItemIcon = item.icon;

                                    return (
                                        <Link
                                            key={item.title}
                                            to={item.link}
                                            className="group flex min-h-[150px] flex-col justify-between border border-[#E9E4DB] bg-white p-6 transition duration-300 hover:border-[#C6A779] hover:shadow-sm"
                                        >
                                            <div className="flex items-center justify-between">
                                                <ItemIcon size={22} />

                                                <span className="transition-transform group-hover:translate-x-1">
                                                    <FiArrowRight />
                                                </span>
                                            </div>

                                            <div>
                                                <h3 className="font-serif text-xl">
                                                    {item.title}
                                                </h3>

                                                <p className="mt-2 text-xs text-neutral-500">
                                                    {item.description}
                                                </p>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>

                        {/* PERSONAL DETAILS */}
                        <div className="border border-[#E9E4DB] bg-white p-7 sm:p-9">

                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#A18457]">
                                        Personal information
                                    </p>

                                    <h2 className="mt-2 font-serif text-3xl">
                                        Account details.
                                    </h2>
                                </div>

                                <button
                                    onClick={openEditModal}
                                    className="flex items-center gap-2 border border-[#E9E4DB] px-4 py-3 text-[9px] font-semibold uppercase tracking-wider transition hover:border-[#C6A779]"
                                >
                                    <FiEdit2 />
                                    Edit
                                </button>
                            </div>

                            <div className="mt-8 grid gap-7 sm:grid-cols-2">

                                <Detail
                                    icon={<FiUser />}
                                    label="Full name"
                                    value={user.name || "Not provided"}
                                />

                                <Detail
                                    icon={<FiMail />}
                                    label="Email address"
                                    value={user.email}
                                />

                                <Detail
                                    icon={<FiPhone />}
                                    label="Phone number"
                                    value={user.phoneNumber || "Not provided"}
                                />

                                <Detail
                                    icon={<FiGift />}
                                    label="Account type"
                                    value={user.role || "User"}
                                />

                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* BOTTOM BANNER */}
            <section className="border-t border-[#E9E4DB] bg-white">
                <div className="mx-auto max-w-[1250px] px-6 py-12 text-center sm:px-10">
                    <p className="text-[9px] uppercase tracking-[0.35em] text-[#A18457]">
                        A7 FASHION
                    </p>

                    <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
                        Style is a way to express yourself.
                    </h2>

                    <Link
                        to="/shop"
                        className="mt-7 inline-flex items-center gap-3 bg-black px-8 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#A8895B]"
                    >
                        Explore collection <FiArrowRight />
                    </Link>
                </div>
            </section>

            {/* EDIT PROFILE MODAL */}
            {editOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 px-4 py-8 backdrop-blur-[3px]"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !saving) {
                            setEditOpen(false);
                        }
                    }}
                >
                    <div className="my-auto w-full max-w-[500px] bg-[#F8F7F4] shadow-2xl">

                        <div className="flex items-center justify-between border-b border-[#E9E4DB] px-7 py-6 sm:px-9">
                            <div>
                                <p className="text-[9px] uppercase tracking-[0.3em] text-[#A18457]">
                                    A7 FASHION
                                </p>

                                <h2 className="mt-2 font-serif text-3xl">
                                    Edit profile.
                                </h2>
                            </div>

                            <button
                                onClick={() => setEditOpen(false)}
                                disabled={saving}
                                className="p-2 text-neutral-500 transition hover:bg-neutral-200 hover:text-black disabled:opacity-50"
                            >
                                <FiX size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-6 p-7 sm:p-9">

                            <div>
                                <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                    Full name
                                </label>

                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    minLength={2}
                                    maxLength={30}
                                    required
                                    placeholder="Enter your full name"
                                    className="h-14 w-full border border-[#E0DDD6] bg-white px-5 text-sm outline-none transition focus:border-[#A8895B]"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                    Phone number
                                </label>

                                <input
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                    required
                                    placeholder="+91XXXXXXXXXX"
                                    className="h-14 w-full border border-[#E0DDD6] bg-white px-5 text-sm outline-none transition focus:border-[#A8895B]"
                                />

                                <p className="mt-2 text-[10px] leading-5 text-neutral-400">
                                    Changing your phone number will require verification again.
                                </p>
                            </div>

                            <div>
                                <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">
                                    Email address
                                </label>

                                <input
                                    type="email"
                                    value={user.email}
                                    disabled
                                    className="h-14 w-full cursor-not-allowed border border-[#E0DDD6] bg-[#EFEEE9] px-5 text-sm text-neutral-500 outline-none"
                                />

                                <p className="mt-2 text-[10px] text-neutral-400">
                                    Email address cannot currently be changed.
                                </p>
                            </div>

                            {error && (
                                <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs leading-6 text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => setEditOpen(false)}
                                    className="h-14 flex-1 border border-[#DDD7CD] text-[10px] font-semibold uppercase tracking-[0.2em] transition hover:bg-white disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex h-14 flex-1 items-center justify-center gap-3 bg-black text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[#A8895B] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? (
                                        "Saving..."
                                    ) : (
                                        <>
                                            <FiSave />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}
        </main>
    );
};

const Detail = ({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) => (
    <div className="flex gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#F8F7F4] text-neutral-700">
            {icon}
        </div>

        <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-[0.15em] text-neutral-400">
                {label}
            </p>

            <p className="mt-2 break-words text-sm font-medium">
                {value}
            </p>
        </div>
    </div>
);

export default Profile;