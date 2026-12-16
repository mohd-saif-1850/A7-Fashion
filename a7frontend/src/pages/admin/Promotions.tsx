import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
    FiPlus,
    FiTag,
    FiSearch,
    FiEdit2,
    FiX,
    FiCalendar,
    FiPercent,
    FiTruck,
    FiGift,
    FiRefreshCw,
    FiCheckCircle,
    FiClock,
    FiAlertCircle,
    FiFilter,
    FiCopy,
    FiArchive,
    FiChevronDown,
    FiLayers,
} from "react-icons/fi";

type DiscountType = "percentage" | "fixed" | "free_shipping";
type NoticeType = "success" | "error";

interface Offer {
    _id: string;
    code: string;
    title: string;
    description: string;
    discountType: DiscountType;
    discountValue: number;
    maxDiscount: number | null;
    minimumOrderAmount: number;
    usageLimit: number | null;
    usagePerUser: number;
    usedCount: number;
    startDate: string;
    expiryDate: string;
    firstOrderOnly: boolean;
    isActive: boolean;
    createdAt: string;
}

interface OfferForm {
    code: string;
    title: string;
    description: string;
    discountType: DiscountType;
    discountValue: string;
    maxDiscount: string;
    minimumOrderAmount: string;
    usageLimit: string;
    usagePerUser: string;
    startDate: string;
    expiryDate: string;
    firstOrderOnly: boolean;
}

interface Notice {
    type: NoticeType;
    message: string;
}

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

const initialForm: OfferForm = {
    code: "",
    title: "",
    description: "",
    discountType: "percentage",
    discountValue: "",
    maxDiscount: "",
    minimumOrderAmount: "0",
    usageLimit: "",
    usagePerUser: "1",
    startDate: "",
    expiryDate: "",
    firstOrderOnly: false,
};

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

const toDateInput = (date: string) => {
    const value = new Date(date);
    const offset = value.getTimezoneOffset();

    return new Date(value.getTime() - offset * 60000)
        .toISOString()
        .slice(0, 16);
};

const getOfferStatus = (offer: Offer) => {
    const now = Date.now();

    if (!offer.isActive) return "Inactive";
    if (new Date(offer.startDate).getTime() > now) return "Scheduled";
    if (new Date(offer.expiryDate).getTime() < now) return "Expired";

    if (
        offer.usageLimit !== null &&
        offer.usedCount >= offer.usageLimit
    ) {
        return "Exhausted";
    }

    return "Active";
};

const getDiscountLabel = (offer: Offer) => {
    if (offer.discountType === "percentage") {
        return `${offer.discountValue}% OFF`;
    }

    if (offer.discountType === "fixed") {
        return `₹${offer.discountValue} OFF`;
    }

    return "FREE SHIPPING";
};

const Promotions = () => {
    const [offers, setOffers] = useState<Offer[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
    const [form, setForm] = useState<OfferForm>(initialForm);
    const [saving, setSaving] = useState(false);

    const [confirmOffer, setConfirmOffer] = useState<Offer | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [notice, setNotice] = useState<Notice | null>(null);
    const [inactiveExpanded, setInactiveExpanded] = useState(true);

    const showToast = (type: NoticeType, message: string) => {
        setNotice({ type, message });
    };

    const fetchOffers = useCallback(async (refresh = false) => {
        try {
            if (refresh) setRefreshing(true);
            else setLoading(true);

            const response = await axios.get(
                `${API_URL}/admin/get-all-offers`,
                { withCredentials: true }
            );

            setOffers(response.data?.offers ?? []);
        } catch (error: any) {
            showToast(
                "error",
                error.response?.data?.message ||
                    "Unable to load offers. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchOffers();
    }, [fetchOffers]);

    useEffect(() => {
        if (!notice) return;

        const timer = window.setTimeout(() => setNotice(null), 3500);

        return () => window.clearTimeout(timer);
    }, [notice]);

    const filteredOffers = useMemo(() => {
        return offers.filter((offer) => {
            const matchesSearch =
                offer.code.toLowerCase().includes(search.toLowerCase()) ||
                offer.title.toLowerCase().includes(search.toLowerCase());

            const status = getOfferStatus(offer);
            const matchesFilter = filter === "All" || status === filter;

            return matchesSearch && matchesFilter;
        });
    }, [offers, search, filter]);

    const activeOffers = filteredOffers.filter(
        (offer) => offer.isActive
    );

    const inactiveOffers = filteredOffers.filter(
        (offer) => !offer.isActive
    );

    const stats = useMemo(() => {
        const active = offers.filter(
            (offer) => getOfferStatus(offer) === "Active"
        ).length;

        const scheduled = offers.filter(
            (offer) => getOfferStatus(offer) === "Scheduled"
        ).length;

        const inactive = offers.filter(
            (offer) => !offer.isActive
        ).length;

        const totalRedemptions = offers.reduce(
            (total, offer) => total + offer.usedCount,
            0
        );

        return {
            total: offers.length,
            active,
            scheduled,
            inactive,
            totalRedemptions,
        };
    }, [offers]);

    const openCreateModal = () => {
        setEditingOffer(null);
        setForm(initialForm);
        setModalOpen(true);
    };

    const openEditModal = (offer: Offer) => {
        setEditingOffer(offer);

        setForm({
            code: offer.code,
            title: offer.title,
            description: offer.description || "",
            discountType: offer.discountType,
            discountValue: String(offer.discountValue),
            maxDiscount:
                offer.maxDiscount !== null
                    ? String(offer.maxDiscount)
                    : "",
            minimumOrderAmount: String(offer.minimumOrderAmount),
            usageLimit:
                offer.usageLimit !== null
                    ? String(offer.usageLimit)
                    : "",
            usagePerUser: String(offer.usagePerUser),
            startDate: toDateInput(offer.startDate),
            expiryDate: toDateInput(offer.expiryDate),
            firstOrderOnly: offer.firstOrderOnly,
        });

        setModalOpen(true);
    };

    const updateField = <K extends keyof OfferForm>(
        key: K,
        value: OfferForm[K]
    ) => {
        setForm((previous) => ({
            ...previous,
            [key]: value,
        }));
    };

    const handleSave = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!form.startDate || !form.expiryDate) {
            showToast(
                "error",
                "Please select the offer start and expiry dates."
            );
            return;
        }

        if (
            new Date(form.expiryDate) <= new Date(form.startDate)
        ) {
            showToast(
                "error",
                "Expiry date must be after the start date."
            );
            return;
        }

        const payload = {
            code: form.code.trim().toUpperCase(),
            title: form.title.trim(),
            description: form.description.trim(),
            discountType: form.discountType,
            discountValue:
                form.discountType === "free_shipping"
                    ? 0
                    : Number(form.discountValue),
            maxDiscount:
                form.discountType === "percentage" &&
                form.maxDiscount
                    ? Number(form.maxDiscount)
                    : null,
            minimumOrderAmount: Number(
                form.minimumOrderAmount || 0
            ),
            usageLimit: form.usageLimit
                ? Number(form.usageLimit)
                : null,
            usagePerUser: Number(form.usagePerUser),
            startDate: new Date(form.startDate).toISOString(),
            expiryDate: new Date(form.expiryDate).toISOString(),
            firstOrderOnly: form.firstOrderOnly,
        };

        try {
            setSaving(true);

            if (editingOffer) {
                await axios.patch(
                    `${API_URL}/admin/update-offer/${editingOffer._id}`,
                    payload,
                    { withCredentials: true }
                );

                showToast("success", "Offer updated successfully.");
            } else {
                await axios.post(
                    `${API_URL}/admin/create-offer`,
                    payload,
                    { withCredentials: true }
                );

                showToast(
                    "success",
                    "New offer created successfully."
                );
            }

            setModalOpen(false);
            setEditingOffer(null);
            setForm(initialForm);

            await fetchOffers(true);
        } catch (error: any) {
            showToast(
                "error",
                error.response?.data?.message ||
                    "Something went wrong. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleActivate = async (offer: Offer) => {
        try {
            setDeletingId(offer._id);

            await axios.patch(
                `${API_URL}/admin/activate-offer/${offer._id}`,
                {},
                { withCredentials: true }
            );

            showToast("success", `${offer.code} has been activated.`);

            await fetchOffers(true);
        } catch (error: any) {
            showToast(
                "error",
                error.response?.data?.message ||
                    "Unable to activate this offer."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const handleDeactivate = async () => {
        if (!confirmOffer) return;

        const offer = confirmOffer;

        try {
            setDeletingId(offer._id);

            await axios.patch(
                `${API_URL}/admin/delete-offer/${offer._id}`,
                {},
                { withCredentials: true }
            );

            setConfirmOffer(null);

            showToast(
                "success",
                `${offer.code} has been deactivated.`
            );

            await fetchOffers(true);
        } catch (error: any) {
            showToast(
                "error",
                error.response?.data?.message ||
                    "Unable to deactivate this offer."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const copyCode = async (code: string) => {
        try {
            await navigator.clipboard.writeText(code);
            showToast("success", "Coupon code copied.");
        } catch {
            showToast("error", "Unable to copy coupon code.");
        }
    };

    const inputClass =
        "w-full rounded-xl border border-black/[0.09] bg-white px-4 py-3 text-sm text-[#171714] outline-none transition placeholder:text-black/30 focus:border-black/40 focus:ring-2 focus:ring-black/[0.04]";

    const labelClass =
        "mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-black/50";

    const renderOfferCard = (offer: Offer, archived = false) => {
        const status = getOfferStatus(offer);

        const usagePercentage =
            offer.usageLimit && offer.usageLimit > 0
                ? Math.min(
                      100,
                      (offer.usedCount / offer.usageLimit) * 100
                  )
                : 0;

        return (
            <article
                key={offer._id}
                className={`group rounded-2xl border p-4 transition duration-200 sm:p-5 ${
                    archived
                        ? "border-black/[0.055] bg-[#fafaf8] hover:bg-white"
                        : "border-black/[0.07] bg-white hover:border-black/[0.14] hover:shadow-[0_8px_28px_rgba(0,0,0,0.045)]"
                }`}
            >
                <div className="flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                <span
                                    className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${
                                        status === "Active"
                                            ? "bg-emerald-50 text-emerald-700"
                                            : status === "Scheduled"
                                              ? "bg-blue-50 text-blue-700"
                                              : status === "Inactive"
                                                ? "bg-black/[0.06] text-black/45"
                                                : "bg-amber-50 text-amber-700"
                                    }`}
                                >
                                    {status}
                                </span>

                                {offer.firstOrderOnly && (
                                    <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[9px] font-semibold text-purple-700">
                                        First order
                                    </span>
                                )}
                            </div>

                            <h3 className="truncate text-base font-semibold tracking-tight text-[#171714] sm:text-lg">
                                {offer.title}
                            </h3>

                            {offer.description && (
                                <p className="mt-1 line-clamp-2 text-xs leading-5 text-black/40">
                                    {offer.description}
                                </p>
                            )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => openEditModal(offer)}
                                title="Edit offer"
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-black/55 transition hover:border-black/20 hover:text-black"
                            >
                                <FiEdit2 size={14} />
                            </button>

                            {archived ? (
                                <button
                                    type="button"
                                    onClick={() => handleActivate(offer)}
                                    disabled={deletingId === offer._id}
                                    title="Activate offer"
                                    className="flex h-9 items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                                >
                                    {deletingId === offer._id ? (
                                        <FiRefreshCw
                                            className="animate-spin"
                                            size={14}
                                        />
                                    ) : (
                                        <FiCheckCircle size={14} />
                                    )}
                                    Activate
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmOffer(offer)}
                                    disabled={deletingId === offer._id}
                                    title="Deactivate offer"
                                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-100 bg-white text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                                >
                                    {deletingId === offer._id ? (
                                        <FiRefreshCw
                                            className="animate-spin"
                                            size={14}
                                        />
                                    ) : (
                                        <FiArchive size={14} />
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/[0.055] bg-[#fafaf8] px-3.5 py-3">
                        <div className="min-w-0">
                            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-black/35">
                                Coupon code
                            </p>
                            <p className="mt-1 truncate font-mono text-sm font-bold tracking-[0.12em] text-[#171714]">
                                {offer.code}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => copyCode(offer.code)}
                            className="flex h-9 items-center gap-2 rounded-lg border border-black/[0.07] bg-white px-3 text-[10px] font-semibold text-black/55 transition hover:border-black/20 hover:text-black"
                        >
                            <FiCopy size={12} />
                            Copy
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-black/35">
                                Discount
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#171714]">
                                {getDiscountLabel(offer)}
                            </p>
                            {offer.maxDiscount !== null &&
                                offer.discountType === "percentage" && (
                                    <p className="mt-0.5 text-[10px] text-black/40">
                                        Max ₹{offer.maxDiscount}
                                    </p>
                                )}
                        </div>

                        <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-black/35">
                                Minimum order
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#171714]">
                                ₹
                                {offer.minimumOrderAmount.toLocaleString(
                                    "en-IN"
                                )}
                            </p>
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-black/35">
                                Redemptions
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#171714]">
                                {offer.usedCount.toLocaleString("en-IN")}
                                <span className="font-normal text-black/35">
                                    {" "}
                                    /{" "}
                                    {offer.usageLimit === null
                                        ? "Unlimited"
                                        : offer.usageLimit.toLocaleString(
                                              "en-IN"
                                          )}
                                </span>
                            </p>

                            {offer.usageLimit !== null && (
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/[0.07]">
                                    <div
                                        className="h-full rounded-full bg-[#171714] transition-all"
                                        style={{
                                            width: `${usagePercentage}%`,
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
                        <p className="flex items-center gap-1.5 text-[10px] text-black/45">
                            <FiCalendar size={12} />
                            {formatDate(offer.startDate)}
                        </p>

                        <p className="flex items-center gap-1.5 text-[10px] text-black/45">
                            <FiClock size={12} />
                            Until {formatDate(offer.expiryDate)}
                        </p>
                    </div>
                </div>
            </article>
        );
    };

    return (
        <div className="min-h-screen bg-[#f5f5f2] px-4 py-6 sm:px-6 sm:py-8 lg:px-9 lg:py-9">
            <div className="mx-auto max-w-[1500px] space-y-7 sm:space-y-9">
                <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.28em] text-black/40 sm:text-[10px]">
                            A7 FASHION / MANAGEMENT
                        </p>

                        <h1 className="text-3xl font-semibold tracking-[-0.06em] text-[#171714] sm:text-4xl lg:text-[42px]">
                            Promotions
                        </h1>

                        <p className="mt-2 max-w-lg text-xs leading-6 text-black/45 sm:text-sm">
                            Create exclusive offers, manage coupon codes and
                            track your promotional campaigns.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
                        <button
                            type="button"
                            onClick={() => fetchOffers(true)}
                            disabled={refreshing}
                            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-black/10 bg-white px-3 text-[11px] font-semibold transition hover:bg-black/[0.03] disabled:opacity-50 sm:h-12 sm:px-4 sm:text-xs"
                        >
                            <FiRefreshCw
                                className={
                                    refreshing ? "animate-spin" : ""
                                }
                            />
                            Refresh
                        </button>

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#171714] px-4 text-[11px] font-semibold text-white transition hover:bg-black/80 sm:h-12 sm:px-5 sm:text-xs"
                        >
                            <FiPlus size={16} />
                            Create offer
                        </button>
                    </div>
                </header>

                <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    {[
                        {
                            label: "Total offers",
                            value: stats.total,
                            icon: FiTag,
                            note: "All campaigns",
                        },
                        {
                            label: "Live offers",
                            value: stats.active,
                            icon: FiCheckCircle,
                            note: "Currently available",
                        },
                        {
                            label: "Scheduled",
                            value: stats.scheduled,
                            icon: FiCalendar,
                            note: "Starting soon",
                        },
                        {
                            label: "Redemptions",
                            value: stats.totalRedemptions,
                            icon: FiGift,
                            note: "Total recorded usage",
                        },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            className="rounded-2xl border border-black/[0.06] bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] sm:p-5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[9px] font-bold uppercase tracking-[0.13em] text-black/40 sm:text-[10px] sm:tracking-[0.15em]">
                                    {stat.label}
                                </span>
                                <stat.icon
                                    className="shrink-0 text-black/35"
                                    size={16}
                                />
                            </div>

                            <p className="mt-4 text-2xl font-semibold tracking-[-0.05em] text-[#171714] sm:mt-5 sm:text-3xl">
                                {stat.value.toLocaleString("en-IN")}
                            </p>

                            <p className="mt-1 text-[10px] text-black/35 sm:text-xs">
                                {stat.note}
                            </p>
                        </div>
                    ))}
                </section>

                <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_3px_20px_rgba(0,0,0,0.025)]">
                    <div className="flex flex-col gap-4 border-b border-black/[0.06] p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-base font-semibold tracking-tight sm:text-lg">
                                Offer management
                            </h2>
                            <p className="mt-1 text-[10px] text-black/40 sm:text-xs">
                                Search, filter and manage your campaigns.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_160px] sm:gap-3">
                            <div className="relative">
                                <FiSearch
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/35"
                                    size={15}
                                />
                                <input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search offers or coupon codes..."
                                    className="h-11 w-full rounded-xl border border-black/[0.08] bg-[#fafaf8] pl-10 pr-4 text-xs outline-none transition focus:border-black/30"
                                />
                            </div>

                            <div className="relative">
                                <FiFilter
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/35"
                                    size={14}
                                />
                                <select
                                    value={filter}
                                    onChange={(event) =>
                                        setFilter(event.target.value)
                                    }
                                    className="h-11 w-full appearance-none rounded-xl border border-black/[0.08] bg-[#fafaf8] pl-9 pr-8 text-xs outline-none focus:border-black/30"
                                >
                                    {[
                                        "All",
                                        "Active",
                                        "Scheduled",
                                        "Expired",
                                        "Exhausted",
                                        "Inactive",
                                    ].map((status) => (
                                        <option
                                            key={status}
                                            value={status}
                                        >
                                            {status}
                                        </option>
                                    ))}
                                </select>
                                <FiChevronDown
                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-black/35"
                                    size={13}
                                />
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex min-h-72 flex-col items-center justify-center gap-3">
                            <FiRefreshCw
                                className="animate-spin text-black/40"
                                size={22}
                            />
                            <p className="text-xs text-black/40">
                                Loading promotions...
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-8 p-4 sm:p-6">
                            <section>
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                            <FiCheckCircle size={17} />
                                        </div>

                                        <div>
                                            <h3 className="text-sm font-semibold text-[#171714]">
                                                Active offers
                                            </h3>
                                            <p className="mt-0.5 text-[10px] text-black/40">
                                                Offers available or scheduled
                                                for customers
                                            </p>
                                        </div>
                                    </div>

                                    <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">
                                        {activeOffers.length} OFFERS
                                    </span>
                                </div>

                                {activeOffers.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-black/10 bg-[#fafaf8] px-5 py-12 text-center">
                                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-black/35 shadow-sm">
                                            <FiTag size={20} />
                                        </div>

                                        <h4 className="text-sm font-semibold">
                                            No active offers
                                        </h4>

                                        <p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-black/40">
                                            {search || filter !== "All"
                                                ? "No active offers match your current search or filter."
                                                : "Create your first campaign to start offering discounts to customers."}
                                        </p>

                                        {!search && filter === "All" && (
                                            <button
                                                type="button"
                                                onClick={openCreateModal}
                                                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#171714] px-4 text-[11px] font-semibold text-white transition hover:bg-black/80"
                                            >
                                                <FiPlus size={14} />
                                                Create offer
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="grid gap-3 xl:grid-cols-2">
                                        {activeOffers.map((offer) =>
                                            renderOfferCard(offer)
                                        )}
                                    </div>
                                )}
                            </section>

                            <section className="overflow-hidden rounded-2xl border border-black/[0.07] bg-[#fafaf8]">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setInactiveExpanded(
                                            (previous) => !previous
                                        )
                                    }
                                    className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-black/[0.015] sm:p-5"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/[0.06] text-black/55">
                                            <FiArchive size={17} />
                                        </div>

                                        <div className="min-w-0">
                                            <h3 className="text-sm font-semibold text-[#171714]">
                                                Inactive offers
                                            </h3>
                                            <p className="mt-0.5 text-[10px] text-black/40">
                                                Archived campaigns that are no
                                                longer available
                                            </p>
                                        </div>

                                        <span className="shrink-0 rounded-full border border-black/[0.07] bg-white px-2.5 py-1 text-[9px] font-bold text-black/50">
                                            {inactiveOffers.length}
                                        </span>
                                    </div>

                                    <FiChevronDown
                                        size={17}
                                        className={`shrink-0 text-black/40 transition-transform ${
                                            inactiveExpanded
                                                ? "rotate-180"
                                                : ""
                                        }`}
                                    />
                                </button>

                                {inactiveExpanded && (
                                    <div className="border-t border-black/[0.06] p-4 sm:p-5">
                                        {inactiveOffers.length === 0 ? (
                                            <div className="rounded-xl border border-dashed border-black/10 bg-white px-5 py-10 text-center">
                                                <FiLayers
                                                    className="mx-auto mb-3 text-black/30"
                                                    size={23}
                                                />
                                                <p className="text-xs font-semibold text-black/60">
                                                    No inactive offers
                                                </p>
                                                <p className="mt-1 text-[10px] text-black/35">
                                                    Deactivated campaigns will
                                                    appear here.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="grid gap-3 xl:grid-cols-2">
                                                {inactiveOffers.map((offer) =>
                                                    renderOfferCard(
                                                        offer,
                                                        true
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </section>

                            <div className="flex flex-col justify-between gap-2 border-t border-black/[0.06] pt-4 text-[10px] text-black/40 sm:flex-row sm:items-center">
                                <span>
                                    Showing {filteredOffers.length} of{" "}
                                    {offers.length} offers
                                </span>
                                <span>
                                    A7 FASHION · PROMOTION MANAGEMENT
                                </span>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/55 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !saving
                        ) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-white/20 bg-[#fdfdfb] shadow-[0_25px_100px_rgba(0,0,0,0.25)]">
                        <div className="flex items-start justify-between border-b border-black/[0.07] px-5 py-5 sm:px-7">
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-black/35">
                                    A7 FASHION / CAMPAIGNS
                                </p>

                                <h2 className="mt-2 text-xl font-semibold tracking-[-0.04em]">
                                    {editingOffer
                                        ? "Edit offer"
                                        : "Create new offer"}
                                </h2>

                                <p className="mt-1 text-xs text-black/40">
                                    Configure your promotional campaign.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                disabled={saving}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.04] text-black/55 transition hover:bg-black/[0.08]"
                            >
                                <FiX size={17} />
                            </button>
                        </div>

                        <form onSubmit={handleSave}>
                            <div className="max-h-[68vh] space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className={labelClass}>
                                            Coupon code
                                        </label>
                                        <input
                                            required
                                            minLength={3}
                                            maxLength={30}
                                            value={form.code}
                                            onChange={(event) =>
                                                updateField(
                                                    "code",
                                                    event.target.value.toUpperCase()
                                                )
                                            }
                                            placeholder="EXAMPLE20"
                                            className={`${inputClass} font-mono font-semibold uppercase tracking-wider`}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Offer title
                                        </label>
                                        <input
                                            required
                                            minLength={3}
                                            maxLength={100}
                                            value={form.title}
                                            onChange={(event) =>
                                                updateField(
                                                    "title",
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Summer exclusive"
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Description
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={form.description}
                                        onChange={(event) =>
                                            updateField(
                                                "description",
                                                event.target.value
                                            )
                                        }
                                        placeholder="Describe this offer to your customers..."
                                        className={`${inputClass} resize-none`}
                                    />
                                </div>

                                <div className="rounded-xl border border-black/[0.07] bg-[#f7f7f4] p-4 sm:p-5">
                                    <label className={labelClass}>
                                        Discount type
                                    </label>

                                    <div className="grid grid-cols-3 gap-2">
                                        {[
                                            {
                                                value: "percentage",
                                                label: "Percentage",
                                                icon: FiPercent,
                                            },
                                            {
                                                value: "fixed",
                                                label: "Fixed amount",
                                                icon: FiGift,
                                            },
                                            {
                                                value: "free_shipping",
                                                label: "Free shipping",
                                                icon: FiTruck,
                                            },
                                        ].map((item) => (
                                            <button
                                                key={item.value}
                                                type="button"
                                                onClick={() =>
                                                    updateField(
                                                        "discountType",
                                                        item.value as DiscountType
                                                    )
                                                }
                                                className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 transition ${
                                                    form.discountType ===
                                                    item.value
                                                        ? "border-[#171714] bg-[#171714] text-white"
                                                        : "border-black/[0.07] bg-white text-black/55 hover:border-black/25"
                                                }`}
                                            >
                                                <item.icon size={17} />
                                                <span className="text-[9px] font-semibold sm:text-[10px]">
                                                    {item.label}
                                                </span>
                                            </button>
                                        ))}
                                    </div>

                                    {form.discountType !==
                                        "free_shipping" && (
                                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                            <div>
                                                <label className={labelClass}>
                                                    {form.discountType ===
                                                    "percentage"
                                                        ? "Discount percentage"
                                                        : "Discount amount (₹)"}
                                                </label>

                                                <input
                                                    required
                                                    type="number"
                                                    min="0.01"
                                                    max={
                                                        form.discountType ===
                                                        "percentage"
                                                            ? 100
                                                            : undefined
                                                    }
                                                    step="0.01"
                                                    value={form.discountValue}
                                                    onChange={(event) =>
                                                        updateField(
                                                            "discountValue",
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder={
                                                        form.discountType ===
                                                        "percentage"
                                                            ? "20"
                                                            : "200"
                                                    }
                                                    className={inputClass}
                                                />
                                            </div>

                                            {form.discountType ===
                                                "percentage" && (
                                                <div>
                                                    <label
                                                        className={labelClass}
                                                    >
                                                        Maximum discount (₹)
                                                    </label>

                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={form.maxDiscount}
                                                        onChange={(event) =>
                                                            updateField(
                                                                "maxDiscount",
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="No limit"
                                                        className={inputClass}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className={labelClass}>
                                            Minimum order value (₹)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={form.minimumOrderAmount}
                                            onChange={(event) =>
                                                updateField(
                                                    "minimumOrderAmount",
                                                    event.target.value
                                                )
                                            }
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Total usage limit
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            step="1"
                                            value={form.usageLimit}
                                            onChange={(event) =>
                                                updateField(
                                                    "usageLimit",
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Unlimited"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Usage per customer
                                        </label>
                                        <input
                                            required
                                            type="number"
                                            min="1"
                                            step="1"
                                            value={form.usagePerUser}
                                            onChange={(event) =>
                                                updateField(
                                                    "usagePerUser",
                                                    event.target.value
                                                )
                                            }
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <p className={labelClass}>
                                        Offer validity
                                    </p>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-2 block text-[10px] text-black/40">
                                                Start date
                                            </label>
                                            <input
                                                required
                                                type="datetime-local"
                                                value={form.startDate}
                                                onChange={(event) =>
                                                    updateField(
                                                        "startDate",
                                                        event.target.value
                                                    )
                                                }
                                                className={inputClass}
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-[10px] text-black/40">
                                                Expiry date
                                            </label>
                                            <input
                                                required
                                                type="datetime-local"
                                                value={form.expiryDate}
                                                onChange={(event) =>
                                                    updateField(
                                                        "expiryDate",
                                                        event.target.value
                                                    )
                                                }
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-black/[0.07] p-4 transition hover:bg-black/[0.015]">
                                    <div>
                                        <p className="text-xs font-semibold">
                                            First order only
                                        </p>
                                        <p className="mt-1 text-[10px] text-black/40">
                                            Restrict this offer to customers
                                            placing their first order.
                                        </p>
                                    </div>

                                    <input
                                        type="checkbox"
                                        checked={form.firstOrderOnly}
                                        onChange={(event) =>
                                            updateField(
                                                "firstOrderOnly",
                                                event.target.checked
                                            )
                                        }
                                        className="h-4 w-4 accent-[#171714]"
                                    />
                                </label>
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-black/[0.07] bg-[#fafaf8] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => setModalOpen(false)}
                                    className="h-11 rounded-xl border border-black/10 bg-white px-6 text-xs font-semibold transition hover:bg-black/[0.03] disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#171714] px-7 text-xs font-semibold text-white transition hover:bg-black/80 disabled:opacity-60"
                                >
                                    {saving && (
                                        <FiRefreshCw className="animate-spin" />
                                    )}

                                    {saving
                                        ? "Saving..."
                                        : editingOffer
                                          ? "Save changes"
                                          : "Create offer"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {confirmOffer && (
                <div
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !deletingId
                        ) {
                            setConfirmOffer(null);
                        }
                    }}
                >
                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/20 bg-[#fdfdfb] shadow-[0_25px_100px_rgba(0,0,0,0.25)]">
                        <div className="p-6 sm:p-7">
                            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                                <FiArchive size={21} />
                            </div>

                            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-black/35">
                                A7 FASHION / CAMPAIGN CONTROL
                            </p>

                            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#171714]">
                                Deactivate this offer?
                            </h2>

                            <p className="mt-2 text-xs leading-6 text-black/50">
                                Customers will no longer be able to use this
                                coupon. You can still view and edit it in
                                the inactive offers section.
                            </p>

                            <div className="mt-5 rounded-xl border border-black/[0.07] bg-[#f7f7f4] p-4">
                                <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-black/35">
                                    Selected campaign
                                </p>

                                <p className="mt-1 text-sm font-semibold">
                                    {confirmOffer.title}
                                </p>

                                <p className="mt-1 font-mono text-xs font-bold tracking-wider text-black/50">
                                    {confirmOffer.code}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col-reverse gap-2 border-t border-black/[0.07] bg-[#fafaf8] p-4 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                disabled={!!deletingId}
                                onClick={() => setConfirmOffer(null)}
                                className="h-11 rounded-xl border border-black/10 bg-white px-5 text-xs font-semibold transition hover:bg-black/[0.03] disabled:opacity-50"
                            >
                                Keep offer
                            </button>

                            <button
                                type="button"
                                disabled={!!deletingId}
                                onClick={handleDeactivate}
                                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#171714] px-5 text-xs font-semibold text-white transition hover:bg-black/80 disabled:opacity-60"
                            >
                                {deletingId ? (
                                    <FiRefreshCw className="animate-spin" />
                                ) : (
                                    <FiArchive size={14} />
                                )}
                                {deletingId
                                    ? "Deactivating..."
                                    : "Deactivate offer"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {notice && (
                <div className="fixed right-4 top-4 z-[150] w-[calc(100%-2rem)] max-w-sm sm:right-6 sm:top-6">
                    <div
                        className={`flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-[0_15px_50px_rgba(0,0,0,0.14)] ${
                            notice.type === "success"
                                ? "border-emerald-100"
                                : "border-red-100"
                        }`}
                    >
                        <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                notice.type === "success"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-600"
                            }`}
                        >
                            {notice.type === "success" ? (
                                <FiCheckCircle size={17} />
                            ) : (
                                <FiAlertCircle size={17} />
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="text-[9px] font-bold uppercase tracking-[0.17em] text-black/35">
                                A7 FASHION
                            </p>

                            <p className="mt-1 text-xs font-semibold leading-5 text-[#171714]">
                                {notice.message}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setNotice(null)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-black/35 transition hover:bg-black/[0.05] hover:text-black"
                        >
                            <FiX size={15} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Promotions;