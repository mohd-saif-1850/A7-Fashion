import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
    FiPlus,
    FiSearch,
    FiEdit3,
    FiTrash2,
    FiX,
    FiCheck,
    FiLayers,
    FiRefreshCw,
    FiChevronDown,
    FiTag,
    FiAlertCircle,
    FiCheckCircle,
    FiPower,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

interface ICategory {
    _id: string;
    name: string;
    slug: string;
    sizes: string[];
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

const AVAILABLE_SIZES = [
    "XS",
    "S",
    "M",
    "L",
    "XL",
    "XXL",
    "XXXL",
    "28",
    "30",
    "32",
    "34",
    "36",
    "38",
    "40",
    "42",
];

type FilterType = "all" | "active" | "inactive";

const initialForm = {
    name: "",
    sizes: [] as string[],
};

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

export default function Categories() {
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<FilterType>("all");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<ICategory | null>(null);
    const [form, setForm] = useState(initialForm);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [deleteTarget, setDeleteTarget] = useState<ICategory | null>(null);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const fetchCategories = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await axios.get(
                `${API_URL}/admin/get-all-category`,
                { withCredentials: true }
            );

            setCategories(response.data.categories || []);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to fetch categories."
                    : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    const stats = useMemo(() => {
        const active = categories.filter((item) => item.isActive).length;
        const inactive = categories.length - active;

        return {
            total: categories.length,
            active,
            inactive,
        };
    }, [categories]);

    const filteredCategories = useMemo(() => {
        return categories.filter((category) => {
            const matchesSearch =
                category.name.toLowerCase().includes(search.toLowerCase()) ||
                category.slug.toLowerCase().includes(search.toLowerCase());

            const matchesFilter =
                filter === "all" ||
                (filter === "active" && category.isActive) ||
                (filter === "inactive" && !category.isActive);

            return matchesSearch && matchesFilter;
        });
    }, [categories, search, filter]);

    const openCreateModal = () => {
        setEditingCategory(null);
        setForm(initialForm);
        setError("");
        setModalOpen(true);
    };

    const openEditModal = (category: ICategory) => {
        setEditingCategory(category);
        setForm({
            name: category.name,
            sizes: [...category.sizes],
        });
        setError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (submitting) return;
        setModalOpen(false);
        setEditingCategory(null);
        setForm(initialForm);
        setError("");
    };

    const toggleSize = (size: string) => {
        setForm((previous) => ({
            ...previous,
            sizes: previous.sizes.includes(size)
                ? previous.sizes.filter((item) => item !== size)
                : [...previous.sizes, size],
        }));
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!form.name.trim()) {
            setError("Please enter a category name.");
            return;
        }

        if (form.sizes.length === 0) {
            setError("Please select at least one size.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");

            const payload = {
                name: form.name.trim(),
                sizes: form.sizes,
            };

            if (editingCategory) {
                await axios.patch(
                    `${API_URL}/admin/update-category/${editingCategory._id}`,
                    payload,
                    { withCredentials: true }
                );
                setSuccess("Category updated successfully.");
            } else {
                await axios.post(
                    `${API_URL}/admin/create-category`,
                    payload,
                    { withCredentials: true }
                );
                setSuccess("Category created successfully.");
            }

            closeModal();
            await fetchCategories();
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to save category."
                    : "Something went wrong."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const toggleStatus = async (category: ICategory) => {
        try {
            setProcessingId(category._id);
            setError("");

            await axios.patch(
                `${API_URL}/admin/update-category/${category._id}`,
                { isActive: !category.isActive },
                { withCredentials: true }
            );

            setSuccess(
                category.isActive
                    ? "Category deactivated successfully."
                    : "Category activated successfully."
            );

            await fetchCategories();
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to update category."
                    : "Something went wrong."
            );
        } finally {
            setProcessingId(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;

        try {
            setProcessingId(deleteTarget._id);
            setError("");

            const response = await axios.patch(
                `${API_URL}/admin/delete-category/${deleteTarget._id}`,
                {},
                { withCredentials: true }
            );

            setSuccess(response.data.message || "Category deleted successfully.");
            setDeleteTarget(null);

            await fetchCategories();
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to delete category."
                    : "Something went wrong."
            );
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-[#f4f4f1] px-5 py-8 text-[#171714] sm:px-8 lg:px-12 lg:py-10">
            <div className="mx-auto max-w-[1450px]">
                <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-gray-400">
                            <span>Admin</span>
                            <span>/</span>
                            <span className="text-black">Categories</span>
                        </div>

                        <h1 className="text-3xl font-semibold tracking-[-1.5px] sm:text-4xl">
                            Categories<span className="text-gray-300">.</span>
                        </h1>

                        <p className="mt-2 text-xs text-gray-500 sm:text-sm">
                            Organise your store and manage product categories.
                        </p>
                    </div>

                    <button
                        onClick={openCreateModal}
                        className="inline-flex w-fit items-center gap-2 bg-[#171714] px-5 py-3.5 text-xs font-semibold text-white transition hover:bg-gray-700"
                    >
                        <FiPlus size={16} />
                        Add category
                    </button>
                </div>

                {success && (
                    <div className="mb-6 flex items-center justify-between border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                        <span className="flex items-center gap-2">
                            <FiCheckCircle size={15} />
                            {success}
                        </span>
                        <button onClick={() => setSuccess("")}>
                            <FiX size={15} />
                        </button>
                    </div>
                )}

                {error && !modalOpen && (
                    <div className="mb-6 flex items-center justify-between border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                        <span className="flex items-center gap-2">
                            <FiAlertCircle size={15} />
                            {error}
                        </span>
                        <button onClick={() => setError("")}>
                            <FiX size={15} />
                        </button>
                    </div>
                )}

                <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                        {
                            label: "Total categories",
                            value: stats.total,
                            icon: FiLayers,
                        },
                        {
                            label: "Active categories",
                            value: stats.active,
                            icon: FiCheckCircle,
                        },
                        {
                            label: "Inactive categories",
                            value: stats.inactive,
                            icon: FiPower,
                        },
                    ].map((stat) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                key={stat.label}
                                className="border border-black/[0.06] bg-white p-5 sm:p-6"
                            >
                                <div className="flex items-center justify-between">
                                    <p className="text-[9px] font-bold uppercase tracking-[1.6px] text-gray-400">
                                        {stat.label}
                                    </p>
                                    <Icon size={17} className="text-gray-400" />
                                </div>
                                <p className="mt-5 text-4xl font-semibold tracking-[-2px]">
                                    {stat.value.toString().padStart(2, "0")}
                                </p>
                            </div>
                        );
                    })}
                </div>

                <div className="border border-black/[0.06] bg-white">
                    <div className="flex flex-col justify-between gap-4 border-b border-black/[0.06] p-5 sm:flex-row sm:items-center sm:p-6">
                        <div>
                            <h2 className="text-base font-semibold">
                                All categories
                            </h2>
                            <p className="mt-1 text-[10px] text-gray-400">
                                {filteredCategories.length} categories found
                            </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="relative">
                                <FiSearch
                                    size={15}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search categories..."
                                    className="h-10 w-full border border-black/10 bg-[#fafaf8] pl-9 pr-3 text-xs outline-none transition focus:border-black sm:w-52"
                                />
                            </div>

                            <div className="relative">
                                <select
                                    value={filter}
                                    onChange={(event) =>
                                        setFilter(event.target.value as FilterType)
                                    }
                                    className="h-10 w-full appearance-none border border-black/10 bg-[#fafaf8] px-3 pr-9 text-xs outline-none focus:border-black sm:w-36"
                                >
                                    <option value="all">All status</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                                <FiChevronDown
                                    size={14}
                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                            </div>

                            <button
                                onClick={fetchCategories}
                                disabled={loading}
                                className="flex h-10 items-center justify-center gap-2 border border-black/10 px-3 text-xs transition hover:bg-gray-100 disabled:opacity-50"
                            >
                                <FiRefreshCw
                                    size={14}
                                    className={loading ? "animate-spin" : ""}
                                />
                                <span className="sm:hidden">Refresh</span>
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="space-y-4 p-6">
                            {[1, 2, 3, 4].map((item) => (
                                <div
                                    key={item}
                                    className="h-16 animate-pulse bg-gray-100"
                                />
                            ))}
                        </div>
                    ) : filteredCategories.length === 0 ? (
                        <div className="flex min-h-[300px] flex-col items-center justify-center px-5 text-center">
                            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                                <FiTag size={22} className="text-gray-400" />
                            </div>

                            <h3 className="text-base font-semibold">
                                No categories found
                            </h3>

                            <p className="mt-2 max-w-xs text-xs leading-5 text-gray-400">
                                {search || filter !== "all"
                                    ? "Try changing your search or filter."
                                    : "Create your first category to organise your products."}
                            </p>

                            {!search && filter === "all" && (
                                <button
                                    onClick={openCreateModal}
                                    className="mt-6 flex items-center gap-2 bg-black px-5 py-3 text-xs font-semibold text-white"
                                >
                                    <FiPlus size={15} />
                                    Create category
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="hidden grid-cols-[minmax(180px,1.5fr)_1fr_130px_130px_100px] gap-4 border-b border-black/[0.06] bg-[#fafaf8] px-6 py-4 text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400 md:grid">
                                <span>Category</span>
                                <span>Available sizes</span>
                                <span>Status</span>
                                <span>Created</span>
                                <span className="text-right">Actions</span>
                            </div>

                            <div>
                                {filteredCategories.map((category) => (
                                    <div
                                        key={category._id}
                                        className="grid gap-4 border-b border-black/[0.06] p-5 transition hover:bg-[#fafaf8] sm:p-6 md:grid-cols-[minmax(180px,1.5fr)_1fr_130px_130px_100px] md:items-center"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#f0f0ec]">
                                                <FiLayers size={17} />
                                            </div>

                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold">
                                                    {category.name}
                                                </p>
                                                <p className="mt-1 truncate text-[10px] text-gray-400">
                                                    /{category.slug}
                                                </p>
                                            </div>
                                        </div>

                                        <div>
                                            <p className="mb-2 text-[9px] font-bold uppercase tracking-wider text-gray-400 md:hidden">
                                                Available sizes
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {category.sizes.map((size) => (
                                                    <span
                                                        key={size}
                                                        className="border border-black/10 bg-white px-2 py-1 text-[9px] font-medium text-gray-600"
                                                    >
                                                        {size}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <p className="mb-2 text-[9px] font-bold uppercase tracking-wider text-gray-400 md:hidden">
                                                Status
                                            </p>
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[9px] font-semibold ${
                                                    category.isActive
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-gray-100 text-gray-500"
                                                }`}
                                            >
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${
                                                        category.isActive
                                                            ? "bg-emerald-500"
                                                            : "bg-gray-400"
                                                    }`}
                                                />
                                                {category.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </div>

                                        <div>
                                            <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-gray-400 md:hidden">
                                                Created
                                            </p>
                                            <span className="text-[11px] text-gray-500">
                                                {formatDate(category.createdAt)}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-1 md:justify-end">
                                            <button
                                                onClick={() => openEditModal(category)}
                                                title="Edit category"
                                                className="flex h-9 w-9 items-center justify-center text-gray-400 transition hover:bg-gray-100 hover:text-black"
                                            >
                                                <FiEdit3 size={15} />
                                            </button>

                                            <button
                                                onClick={() => toggleStatus(category)}
                                                disabled={processingId === category._id}
                                                title={category.isActive ? "Deactivate" : "Activate"}
                                                className="flex h-9 w-9 items-center justify-center text-gray-400 transition hover:bg-gray-100 hover:text-black disabled:opacity-40"
                                            >
                                                <FiPower size={15} />
                                            </button>

                                            <button
                                                onClick={() => setDeleteTarget(category)}
                                                title="Delete category"
                                                className="flex h-9 w-9 items-center justify-center text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                                            >
                                                <FiTrash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    <div className="flex flex-col justify-between gap-2 bg-[#fafaf8] px-5 py-4 text-[9px] font-medium uppercase tracking-[1px] text-gray-400 sm:flex-row sm:px-6">
                        <span>A7 FASHION / CATEGORY MANAGEMENT</span>
                        <span>{categories.length} total records</span>
                    </div>
                </div>
            </div>

            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeModal();
                    }}
                >
                    <div className="my-auto w-full max-w-[520px] bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-black/10 px-6 py-5 sm:px-8">
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">
                                    Category management
                                </p>
                                <h2 className="mt-2 text-xl font-semibold tracking-tight">
                                    {editingCategory ? "Edit category" : "Create category"}
                                </h2>
                            </div>

                            <button
                                onClick={closeModal}
                                className="flex h-9 w-9 items-center justify-center bg-gray-100 transition hover:bg-gray-200"
                            >
                                <FiX size={17} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 sm:p-8">
                            {error && (
                                <div className="mb-5 flex items-center gap-2 border border-red-200 bg-red-50 px-3 py-3 text-xs text-red-700">
                                    <FiAlertCircle size={15} />
                                    {error}
                                </div>
                            )}

                            <div className="mb-7">
                                <label className="mb-2 block text-[10px] font-bold uppercase tracking-[1.3px]">
                                    Category name
                                </label>

                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            name: event.target.value,
                                        }))
                                    }
                                    placeholder="e.g. Men's Jackets"
                                    maxLength={60}
                                    required
                                    className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-black"
                                />

                                <p className="mt-2 text-[10px] text-gray-400">
                                    The category slug will be generated automatically.
                                </p>
                            </div>

                            <div className="mb-7">
                                <div className="mb-3 flex items-center justify-between">
                                    <label className="text-[10px] font-bold uppercase tracking-[1.3px]">
                                        Available sizes
                                    </label>
                                    <span className="text-[10px] text-gray-400">
                                        {form.sizes.length} selected
                                    </span>
                                </div>

                                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                                    {AVAILABLE_SIZES.map((size) => {
                                        const selected = form.sizes.includes(size);

                                        return (
                                            <button
                                                type="button"
                                                key={size}
                                                onClick={() => toggleSize(size)}
                                                className={`flex h-11 items-center justify-center gap-1 border text-xs font-semibold transition ${
                                                    selected
                                                        ? "border-black bg-black text-white"
                                                        : "border-black/10 bg-white text-gray-500 hover:border-black"
                                                }`}
                                            >
                                                {selected && <FiCheck size={12} />}
                                                {size}
                                            </button>
                                        );
                                    })}
                                </div>

                                <p className="mt-3 text-[10px] leading-5 text-gray-400">
                                    Select all sizes that should be available for products in this category.
                                </p>
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-black/10 pt-6 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={submitting}
                                    className="h-12 flex-1 border border-black/10 text-xs font-semibold transition hover:bg-gray-100 disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex h-12 flex-1 items-center justify-center gap-2 bg-[#171714] text-xs font-semibold text-white transition hover:bg-gray-700 disabled:opacity-50"
                                >
                                    {submitting ? (
                                        <>
                                            <FiRefreshCw className="animate-spin" size={14} />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <FiCheck size={15} />
                                            {editingCategory ? "Save changes" : "Create category"}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-[400px] bg-white p-7 shadow-2xl">
                        <div className="mb-5 flex h-12 w-12 items-center justify-center bg-red-50 text-red-600">
                            <FiTrash2 size={20} />
                        </div>

                        <h2 className="text-xl font-semibold tracking-tight">
                            Delete category?
                        </h2>

                        <p className="mt-3 text-xs leading-6 text-gray-500">
                            Are you sure you want to delete{" "}
                            <strong className="text-black">{deleteTarget.name}</strong>?
                            If products are assigned to this category, it will be deactivated instead.
                        </p>

                        <div className="mt-7 flex gap-3">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                disabled={processingId === deleteTarget._id}
                                className="h-11 flex-1 border border-black/10 text-xs font-semibold hover:bg-gray-100"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleDelete}
                                disabled={processingId === deleteTarget._id}
                                className="flex h-11 flex-1 items-center justify-center gap-2 bg-red-600 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                            >
                                {processingId === deleteTarget._id
                                    ? "Deleting..."
                                    : "Confirm delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}