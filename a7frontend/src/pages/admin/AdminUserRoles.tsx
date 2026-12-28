import { useState } from "react";
import axios from "axios";
import {
    FiArrowLeft,
    FiCheckCircle,
    FiShield,
    FiUser,
    FiUsers,
    FiAlertCircle,
    FiLock,
} from "react-icons/fi";
import { Link } from "react-router-dom";

type UserRole = "user" | "team" | "admin";

interface UpdatedUser {
    _id: string;
    name: string;
    email: string;
    previousRole: UserRole;
    role: UserRole;
}

interface ApiResponse {
    success: boolean;
    message: string;
    data: {
        user: UpdatedUser;
    };
}

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

const roles: {
    value: UserRole;
    label: string;
    description: string;
}[] = [
    {
        value: "user",
        label: "Customer",
        description: "Standard customer account with shopping access.",
    },
    {
        value: "team",
        label: "Team",
        description: "Staff account with team-level access.",
    },
    {
        value: "admin",
        label: "Administrator",
        description: "Administrative access to store management.",
    },
];

export default function AdminUserRoles() {
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<UserRole>("team");
    const [loading, setLoading] = useState(false);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [updatedUser, setUpdatedUser] = useState<UpdatedUser | null>(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const selectedRole = roles.find((item) => item.value === role);

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setError("");
        setSuccess("");
        setUpdatedUser(null);

        if (!email.trim()) {
            setError("Please enter the user's email address.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setError("Please enter a valid email address.");
            return;
        }

        if (!API_URL) {
            setError("Backend URL is not configured.");
            return;
        }

        setShowConfirmation(true);
    };

    const handleUpdateRole = async () => {
        try {
            setLoading(true);
            setError("");
            setSuccess("");
            setUpdatedUser(null);

            const response = await axios.post<ApiResponse>(
                `${API_URL}/admin/chage-user-role`,
                {
                    email: email.trim().toLowerCase(),
                    role,
                },
                {
                    withCredentials: true,
                }
            );

            setUpdatedUser(response.data.data.user);
            setSuccess(response.data.message || "User role updated successfully.");
            setShowConfirmation(false);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(
                    err.response?.data?.message ||
                    "Unable to update user role. Please try again."
                );
            } else {
                setError("Something went wrong. Please try again.");
            }

            setShowConfirmation(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f4f4f1] px-4 py-8 text-[#171714] sm:px-8 lg:px-12">
            <div className="mx-auto max-w-5xl">
                <Link
                    to="/admin"
                    className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-gray-500 transition hover:text-black"
                >
                    <FiArrowLeft size={15} />
                    Back to dashboard
                </Link>

                <div className="mb-8 border-b border-black/10 pb-8">
                    <div className="mb-5 inline-flex items-center gap-2 border border-black/10 bg-white px-3 py-2 text-[9px] font-bold uppercase tracking-[2px] text-gray-500">
                        <FiShield size={13} />
                        Administration
                    </div>

                    <h1 className="text-3xl font-semibold tracking-[-1.5px] sm:text-4xl">
                        User role management
                    </h1>

                    <p className="mt-3 max-w-xl text-xs leading-6 text-gray-500 sm:text-sm">
                        Manage account permissions across your A7 FASHION
                        workspace. Only administrators can change user roles.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                    <section className="border border-black/[0.07] bg-white p-5 sm:p-8">
                        <div className="mb-7 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center bg-[#f3f3ef]">
                                <FiUsers size={19} />
                            </div>

                            <div>
                                <h2 className="text-base font-semibold">
                                    Change account role
                                </h2>
                                <p className="mt-1 text-[10px] text-gray-400">
                                    Enter an existing customer's email.
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-7">
                            <div>
                                <label
                                    htmlFor="userEmail"
                                    className="mb-2 block text-[10px] font-bold uppercase tracking-[1.5px] text-gray-500"
                                >
                                    User email address
                                </label>

                                <input
                                    id="userEmail"
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="customer@example.com"
                                    autoComplete="off"
                                    required
                                    disabled={loading}
                                    className="w-full border border-black/10 bg-[#fafaf8] px-4 py-3.5 text-sm outline-none transition placeholder:text-gray-300 focus:border-black disabled:opacity-50"
                                />
                            </div>

                            <div>
                                <div className="mb-3">
                                    <label className="block text-[10px] font-bold uppercase tracking-[1.5px] text-gray-500">
                                        Select new role
                                    </label>
                                    <p className="mt-1 text-[10px] text-gray-400">
                                        Choose the permissions this account should have.
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    {roles.map((item) => {
                                        const active = role === item.value;

                                        return (
                                            <button
                                                key={item.value}
                                                type="button"
                                                disabled={loading}
                                                onClick={() => setRole(item.value)}
                                                className={`flex w-full items-center gap-4 border p-4 text-left transition ${
                                                    active
                                                        ? "border-black bg-[#f8f8f5]"
                                                        : "border-black/10 hover:border-black/30"
                                                }`}
                                            >
                                                <div
                                                    className={`flex h-10 w-10 shrink-0 items-center justify-center ${
                                                        active
                                                            ? "bg-[#171714] text-white"
                                                            : "bg-[#f3f3ef] text-gray-500"
                                                    }`}
                                                >
                                                    {item.value === "user" && <FiUser size={17} />}
                                                    {item.value === "team" && <FiUsers size={17} />}
                                                    {item.value === "admin" && <FiShield size={17} />}
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold">
                                                        {item.label}
                                                    </p>
                                                    <p className="mt-1 text-[10px] leading-5 text-gray-500">
                                                        {item.description}
                                                    </p>
                                                </div>

                                                <div
                                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                                        active
                                                            ? "border-black bg-black"
                                                            : "border-gray-300"
                                                    }`}
                                                >
                                                    {active && (
                                                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {error && (
                                <div className="flex items-start gap-3 border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                                    <FiAlertCircle size={16} className="mt-0.5 shrink-0" />
                                    <p>{error}</p>
                                </div>
                            )}

                            {success && updatedUser && (
                                <div className="border border-emerald-200 bg-emerald-50 p-4">
                                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                                        <FiCheckCircle size={16} />
                                        {success}
                                    </div>

                                    <div className="mt-4 space-y-2 text-xs text-emerald-900">
                                        <p>
                                            <span className="font-semibold">Name:</span>{" "}
                                            {updatedUser.name}
                                        </p>
                                        <p>
                                            <span className="font-semibold">Email:</span>{" "}
                                            {updatedUser.email}
                                        </p>
                                        <p>
                                            <span className="font-semibold">Previous role:</span>{" "}
                                            {updatedUser.previousRole}
                                        </p>
                                        <p>
                                            <span className="font-semibold">New role:</span>{" "}
                                            {updatedUser.role}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full items-center justify-center gap-3 bg-[#171714] px-5 py-4 text-xs font-bold text-white transition hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <FiShield size={15} />
                                Update user role
                            </button>
                        </form>
                    </section>

                    <aside className="space-y-5">
                        <div className="border border-black/[0.07] bg-white p-6">
                            <div className="flex items-center gap-2">
                                <FiLock size={15} />
                                <h3 className="text-xs font-bold">
                                    Permission overview
                                </h3>
                            </div>

                            <div className="mt-5 space-y-4">
                                {roles.map((item) => (
                                    <div
                                        key={item.value}
                                        className="border-b border-black/[0.06] pb-4 last:border-0 last:pb-0"
                                    >
                                        <p className="text-xs font-bold">
                                            {item.label}
                                        </p>
                                        <p className="mt-1 text-[10px] leading-5 text-gray-500">
                                            {item.description}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="border border-amber-200 bg-amber-50 p-5">
                            <div className="flex items-center gap-2 text-amber-900">
                                <FiAlertCircle size={16} />
                                <p className="text-xs font-bold">
                                    Important security notice
                                </p>
                            </div>

                            <p className="mt-3 text-[11px] leading-6 text-amber-900/80">
                                Administrator access gives a user powerful
                                permissions. Only assign it to people you trust.
                                You cannot change your own role or demote the
                                last administrator.
                            </p>
                        </div>
                    </aside>
                </div>
            </div>

            {showConfirmation && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md border border-black/10 bg-white p-6 shadow-2xl sm:p-8">
                        <div className="flex h-12 w-12 items-center justify-center bg-[#f3f3ef]">
                            <FiShield size={20} />
                        </div>

                        <h2 className="mt-5 text-xl font-semibold tracking-tight">
                            Confirm role change
                        </h2>

                        <p className="mt-3 text-xs leading-6 text-gray-500">
                            You are about to assign the{" "}
                            <strong className="text-black">
                                {selectedRole?.label}
                            </strong>{" "}
                            role to:
                        </p>

                        <div className="mt-4 break-all border border-black/10 bg-[#fafaf8] p-4 text-xs font-semibold">
                            {email.trim().toLowerCase()}
                        </div>

                        <p className="mt-4 text-[11px] leading-5 text-gray-500">
                            This will immediately change the account's role
                            after the server accepts the request.
                        </p>

                        <div className="mt-7 flex gap-3">
                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => setShowConfirmation(false)}
                                className="flex-1 border border-black/10 px-4 py-3 text-xs font-semibold transition hover:bg-gray-100 disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={loading}
                                onClick={handleUpdateRole}
                                className="flex-1 bg-[#171714] px-4 py-3 text-xs font-semibold text-white transition hover:bg-black/80 disabled:opacity-50"
                            >
                                {loading ? "Updating..." : "Confirm change"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}