import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import {
    FiPlus,
    FiSearch,
    FiEdit3,
    FiTrash2,
    FiX,
    FiCheck,
    FiPackage,
    FiRefreshCw,
    FiChevronDown,
    FiImage,
    FiUploadCloud,
    FiStar,
    FiEye,
    FiEyeOff,
    FiAlertCircle,
    FiCheckCircle,
    FiVideo,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

interface ICategory {
    _id: string;
    name: string;
    slug: string;
    sizes: string[];
    isActive: boolean;
}

interface ISizeStock {
    size: string;
    stock: number;
}

interface IMedia {
    url: string;
    publicId?: string;
    resourceType?: "image" | "video";
    format?: string;
}

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    category: ICategory | string;
    brand: string;
    color: string;
    price: number;
    originalPrice: number;
    media: IMedia[];
    sizes: ISizeStock[];
    material?: string;
    description: string;
    design?: string;
    fabric?: string;
    fit?: string;
    priority: number;
    isActive: boolean;
    isFeatured?: boolean;
    createdAt: string;
}

interface IProductForm {
    name: string;
    category: string;
    brand: string;
    color: string;
    price: string;
    originalPrice: string;
    sizes: ISizeStock[];
    material: string;
    description: string;
    design: string;
    fabric: string;
    fit: string;
    priority: string;
    isFeatured: boolean;
}

type FilterType = "all" | "active" | "inactive";

const initialForm: IProductForm = {
    name: "",
    category: "",
    brand: "A7 FASHION",
    color: "",
    price: "",
    originalPrice: "",
    sizes: [],
    material: "",
    description: "",
    design: "",
    fabric: "",
    fit: "",
    priority: "0",
    isFeatured: false,
};

const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(price);

const getCategoryName = (category: ICategory | string) =>
    typeof category === "string" ? category : category?.name || "Uncategorised";

const getCategoryId = (category: ICategory | string) =>
    typeof category === "string" ? category : category?._id || "";

export default function Products() {
    const [products, setProducts] = useState<IProduct[]>([]);
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<FilterType>("all");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<IProduct | null>(null);
    const [form, setForm] = useState<IProductForm>(initialForm);
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<IProduct | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [productResponse, categoryResponse] = await Promise.all([
                axios.get(`${API_URL}/admin/get-all-product`, {
                    params: { page: 1, limit: 100 },
                    withCredentials: true,
                }),
                axios.get(`${API_URL}/admin/get-all-category`, {
                    withCredentials: true,
                }),
            ]);

            setProducts(productResponse.data.products || []);
            setCategories(categoryResponse.data.categories || []);
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to load products."
                    : "Something went wrong."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const activeProducts = useMemo(
        () => products.filter((product) => product.isActive).length,
        [products]
    );

    const inactiveProducts = products.length - activeProducts;

    const filteredProducts = useMemo(() => {
        return products.filter((product) => {
            const query = search.toLowerCase();

            const matchesSearch =
                product.name.toLowerCase().includes(query) ||
                product.brand?.toLowerCase().includes(query) ||
                getCategoryName(product.category).toLowerCase().includes(query);

            const matchesFilter =
                filter === "all" ||
                (filter === "active" && product.isActive) ||
                (filter === "inactive" && !product.isActive);

            return matchesSearch && matchesFilter;
        });
    }, [products, search, filter]);

    const selectedCategory = categories.find(
        (category) => category._id === form.category
    );

    const openCreateModal = () => {
        setEditingProduct(null);
        setForm(initialForm);
        setFiles([]);
        setError("");
        setModalOpen(true);
    };

    const openEditModal = (product: IProduct) => {
        setEditingProduct(product);

        setForm({
            name: product.name,
            category: getCategoryId(product.category),
            brand: product.brand || "",
            color: product.color || "",
            price: String(product.price),
            originalPrice: String(product.originalPrice),
            sizes: product.sizes.map((item) => ({
                size: item.size,
                stock: item.stock,
            })),
            material: product.material || "",
            description: product.description || "",
            design: product.design || "",
            fabric: product.fabric || "",
            fit: product.fit || "",
            priority: String(product.priority ?? 0),
            isFeatured: product.isFeatured ?? false,
        });

        setFiles([]);
        setError("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (submitting) return;

        setModalOpen(false);
        setEditingProduct(null);
        setForm(initialForm);
        setFiles([]);
        setError("");
    };

    const handleCategoryChange = (categoryId: string) => {
        const category = categories.find((item) => item._id === categoryId);

        setForm((previous) => ({
            ...previous,
            category: categoryId,
            sizes: category
                ? category.sizes.map((size) => {
                    const existing = previous.sizes.find(
                        (item) => item.size === size
                    );

                    return existing || { size, stock: 0 };
                })
                : [],
        }));
    };

    const updateStock = (size: string, stock: number) => {
        setForm((previous) => ({
            ...previous,
            sizes: previous.sizes.map((item) =>
                item.size === size
                    ? { ...item, stock: Math.max(0, stock) }
                    : item
            ),
        }));
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = Array.from(event.target.files || []);

        if (selectedFiles.length + files.length > 10) {
            setError("You can upload a maximum of 10 new files.");
            event.target.value = "";
            return;
        }

        const invalidFile = selectedFiles.find(
            (file) =>
                !file.type.startsWith("image/") &&
                !file.type.startsWith("video/")
        );

        if (invalidFile) {
            setError("Only image and video files are allowed.");
            event.target.value = "";
            return;
        }

        setError("");
        setFiles((previous) => [...previous, ...selectedFiles]);
        event.target.value = "";
    };

    const removeNewFile = (index: number) => {
        setFiles((previous) => previous.filter((_, i) => i !== index));
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!form.category) {
            setError("Please select a category.");
            return;
        }

        if (!editingProduct && files.length === 0) {
            setError("Please upload at least one product image or video.");
            return;
        }

        if (editingProduct && !editingProduct.media.length && files.length === 0) {
            setError("Please upload at least one product image or video.");
            return;
        }

        if (form.sizes.length === 0) {
            setError("The selected category has no available sizes.");
            return;
        }

        if (form.sizes.some((item) => !Number.isInteger(item.stock) || item.stock < 0)) {
            setError("Please enter valid stock quantities.");
            return;
        }

        if (Number(form.price) < 0 || Number(form.originalPrice) < 0) {
            setError("Prices cannot be negative.");
            return;
        }

        if (Number(form.originalPrice) < Number(form.price)) {
            setError("Original price cannot be lower than selling price.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");

            const formData = new FormData();

            formData.append("name", form.name.trim());
            formData.append("category", form.category);
            formData.append("brand", form.brand.trim());
            formData.append("color", form.color.trim());
            formData.append("price", form.price);
            formData.append("originalPrice", form.originalPrice);
            formData.append("sizes", JSON.stringify(form.sizes));
            formData.append("material", form.material);
            formData.append("description", form.description.trim());
            formData.append("design", form.design);
            formData.append("fabric", form.fabric);
            formData.append("fit", form.fit);
            formData.append("priority", form.priority);

            if (editingProduct) {
                formData.append("isFeatured", String(form.isFeatured));
            }

            files.forEach((file) => {
                formData.append("media", file);
            });

            if (editingProduct) {
                await axios.patch(
                    `${API_URL}/admin/update-product/${editingProduct._id}`,
                    formData,
                    { withCredentials: true }
                );

                setSuccess("Product updated successfully.");
            } else {
                await axios.post(
                    `${API_URL}/admin/create-product`,
                    formData,
                    { withCredentials: true }
                );

                setSuccess("Product created successfully.");
            }

            closeModal();
            await fetchData();
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to save product."
                    : "Something went wrong."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const toggleProductStatus = async (product: IProduct) => {
        try {
            setProcessingId(product._id);
            setError("");

            await axios.patch(
                `${API_URL}/admin/update-product/${product._id}`,
                { isActive: !product.isActive },
                { withCredentials: true }
            );

            setSuccess(
                product.isActive
                    ? "Product deactivated successfully."
                    : "Product activated successfully."
            );

            await fetchData();
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to update product."
                    : "Something went wrong."
            );
        } finally {
            setProcessingId(null);
        }
    };

    const toggleFeatured = async (product: IProduct) => {
        try {
            setProcessingId(product._id);
            setError("");

            await axios.patch(
                `${API_URL}/admin/update-product/${product._id}`,
                { isFeatured: !product.isFeatured },
                { withCredentials: true }
            );

            setSuccess("Featured status updated.");
            await fetchData();
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to update featured status."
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
                `${API_URL}/admin/delete-product/${deleteTarget._id}`,
                {},
                { withCredentials: true }
            );

            setSuccess(response.data.message || "Product deleted successfully.");
            setDeleteTarget(null);
            await fetchData();
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message || "Unable to delete product."
                    : "Something went wrong."
            );
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-[#f4f4f1] px-5 py-8 text-[#171714] sm:px-8 lg:px-12 lg:py-10">
            <div className="mx-auto max-w-[1500px]">
                <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-gray-400">
                            <span>Admin</span>
                            <span>/</span>
                            <span className="text-black">Products</span>
                        </div>

                        <h1 className="text-3xl font-semibold tracking-[-1.5px] sm:text-4xl">
                            Products<span className="text-gray-300">.</span>
                        </h1>

                        <p className="mt-2 text-xs text-gray-500 sm:text-sm">
                            Manage your product catalogue, pricing and inventory.
                        </p>
                    </div>

                    <button
                        onClick={openCreateModal}
                        className="inline-flex w-fit items-center gap-2 bg-[#171714] px-5 py-3.5 text-xs font-semibold text-white transition hover:bg-gray-700"
                    >
                        <FiPlus size={16} />
                        Add product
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
                        { label: "Total products", value: products.length, icon: FiPackage },
                        { label: "Active products", value: activeProducts, icon: FiCheckCircle },
                        { label: "Inactive products", value: inactiveProducts, icon: FiEyeOff },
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
                            <h2 className="text-base font-semibold">Product catalogue</h2>
                            <p className="mt-1 text-[10px] text-gray-400">
                                {filteredProducts.length} products found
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
                                    placeholder="Search products..."
                                    className="h-10 w-full border border-black/10 bg-[#fafaf8] pl-9 pr-3 text-xs outline-none focus:border-black sm:w-56"
                                />
                            </div>

                            <div className="relative">
                                <select
                                    value={filter}
                                    onChange={(event) => setFilter(event.target.value as FilterType)}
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
                                onClick={fetchData}
                                disabled={loading}
                                className="flex h-10 items-center justify-center gap-2 border border-black/10 px-3 text-xs transition hover:bg-gray-100 disabled:opacity-50"
                            >
                                <FiRefreshCw size={14} className={loading ? "animate-spin" : ""} />
                                <span className="sm:hidden">Refresh</span>
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
                            {[1, 2, 3, 4, 5, 6].map((item) => (
                                <div key={item} className="animate-pulse border border-gray-100">
                                    <div className="aspect-[4/3] bg-gray-100" />
                                    <div className="space-y-3 p-4">
                                        <div className="h-3 w-2/3 bg-gray-100" />
                                        <div className="h-3 w-1/3 bg-gray-100" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="flex min-h-[320px] flex-col items-center justify-center px-5 text-center">
                            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                                <FiPackage size={22} className="text-gray-400" />
                            </div>

                            <h3 className="text-base font-semibold">No products found</h3>

                            <p className="mt-2 max-w-xs text-xs leading-5 text-gray-400">
                                {search || filter !== "all"
                                    ? "Try changing your search or filter."
                                    : "Start building your catalogue by adding your first product."}
                            </p>

                            {!search && filter === "all" && (
                                <button
                                    onClick={openCreateModal}
                                    className="mt-6 flex items-center gap-2 bg-black px-5 py-3 text-xs font-semibold text-white"
                                >
                                    <FiPlus size={15} />
                                    Add first product
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
                            {filteredProducts.map((product) => {
                                const image = product.media?.find(
                                    (item) => item.resourceType !== "video"
                                )?.url || product.media?.[0]?.url;

                                const totalStock = product.sizes.reduce(
                                    (total, item) => total + item.stock,
                                    0
                                );

                                return (
                                    <article
                                        key={product._id}
                                        className="group overflow-hidden border border-black/[0.07] bg-white transition duration-300 hover:border-black/20 hover:shadow-[0_12px_35px_rgba(0,0,0,0.06)]"
                                    >
                                        <div className="relative aspect-[4/3] overflow-hidden bg-[#efefeb]">
                                            {image ? (
                                                <img
                                                    src={image}
                                                    alt={product.name}
                                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-gray-400">
                                                    <FiImage size={30} />
                                                </div>
                                            )}

                                            <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                                                <span
                                                    className={`px-2.5 py-1.5 text-[9px] font-bold ${
                                                        product.isActive
                                                            ? "bg-emerald-50 text-emerald-700"
                                                            : "bg-white text-gray-500"
                                                    }`}
                                                >
                                                    {product.isActive ? "ACTIVE" : "INACTIVE"}
                                                </span>

                                                {product.isFeatured && (
                                                    <span className="flex items-center gap-1 bg-[#171714] px-2.5 py-1.5 text-[9px] font-bold text-white">
                                                        <FiStar size={10} />
                                                        FEATURED
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                onClick={() => openEditModal(product)}
                                                className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center bg-white text-black opacity-100 shadow-md transition hover:bg-black hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                                                title="Edit product"
                                            >
                                                <FiEdit3 size={16} />
                                            </button>
                                        </div>

                                        <div className="p-5">
                                            <div className="mb-3 flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="text-[9px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                                                        {getCategoryName(product.category)}
                                                    </p>
                                                    <h3 className="mt-1 truncate text-sm font-semibold">
                                                        {product.name}
                                                    </h3>
                                                    <p className="mt-1 text-[10px] text-gray-400">
                                                        {product.brand} · {product.color}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between border-t border-black/[0.06] pt-4">
                                                <div>
                                                    <p className="text-sm font-bold">
                                                        {formatPrice(product.price)}
                                                    </p>
                                                    {product.originalPrice > product.price && (
                                                        <p className="mt-1 text-[10px] text-gray-400 line-through">
                                                            {formatPrice(product.originalPrice)}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="text-right">
                                                    <p className="text-[9px] uppercase tracking-wider text-gray-400">
                                                        Total stock
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold">
                                                        {totalStock}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-4 flex flex-wrap gap-1.5">
                                                {product.sizes.map((item) => (
                                                    <span
                                                        key={item.size}
                                                        className="border border-black/10 px-2 py-1 text-[9px] text-gray-500"
                                                    >
                                                        {item.size}: {item.stock}
                                                    </span>
                                                ))}
                                            </div>

                                            <div className="mt-5 flex items-center justify-between border-t border-black/[0.06] pt-3">
                                                <button
                                                    onClick={() => toggleFeatured(product)}
                                                    disabled={processingId === product._id}
                                                    className={`flex items-center gap-1.5 text-[10px] font-semibold transition ${
                                                        product.isFeatured
                                                            ? "text-amber-600"
                                                            : "text-gray-400 hover:text-black"
                                                    }`}
                                                >
                                                    <FiStar size={13} />
                                                    {product.isFeatured ? "Featured" : "Feature"}
                                                </button>

                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={() => toggleProductStatus(product)}
                                                        disabled={processingId === product._id}
                                                        title={product.isActive ? "Deactivate" : "Activate"}
                                                        className="flex h-8 w-8 items-center justify-center text-gray-400 transition hover:bg-gray-100 hover:text-black disabled:opacity-40"
                                                    >
                                                        {product.isActive ? (
                                                            <FiEyeOff size={14} />
                                                        ) : (
                                                            <FiEye size={14} />
                                                        )}
                                                    </button>

                                                    <button
                                                        onClick={() => setDeleteTarget(product)}
                                                        title="Delete product"
                                                        className="flex h-8 w-8 items-center justify-center text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                                                    >
                                                        <FiTrash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}

                    <div className="flex flex-col justify-between gap-2 border-t border-black/[0.06] bg-[#fafaf8] px-5 py-4 text-[9px] font-medium uppercase tracking-[1px] text-gray-400 sm:flex-row sm:px-6">
                        <span>A7 FASHION / PRODUCT MANAGEMENT</span>
                        <span>{products.length} products loaded</span>
                    </div>
                </div>
            </div>

            {modalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeModal();
                    }}
                >
                    <div className="my-auto w-full max-w-[850px] bg-white shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/10 bg-white px-5 py-5 sm:px-8">
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">
                                    A7 FASHION / CATALOGUE
                                </p>
                                <h2 className="mt-2 text-xl font-semibold tracking-tight">
                                    {editingProduct ? "Edit product" : "Create new product"}
                                </h2>
                            </div>

                            <button
                                onClick={closeModal}
                                className="flex h-9 w-9 items-center justify-center bg-gray-100 transition hover:bg-gray-200"
                            >
                                <FiX size={17} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-9 p-5 sm:p-8">
                            {error && (
                                <div className="flex items-center gap-2 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                                    <FiAlertCircle size={15} />
                                    {error}
                                </div>
                            )}

                            <section>
                                <div className="mb-5">
                                    <p className="text-[10px] font-bold uppercase tracking-[1.5px]">
                                        01 / Basic information
                                    </p>
                                    <p className="mt-1 text-[10px] text-gray-400">
                                        Enter the essential details of your product.
                                    </p>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div className="sm:col-span-2">
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Product name *
                                        </label>
                                        <input
                                            value={form.name}
                                            onChange={(event) =>
                                                setForm({ ...form, name: event.target.value })
                                            }
                                            required
                                            maxLength={120}
                                            placeholder="e.g. Premium Oversized Bomber Jacket"
                                            className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-sm outline-none focus:border-black"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Category *
                                        </label>
                                        <select
                                            value={form.category}
                                            onChange={(event) => handleCategoryChange(event.target.value)}
                                            required
                                            className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-xs outline-none focus:border-black"
                                        >
                                            <option value="">Select category</option>
                                            {categories.filter((category) => category.isActive).map((category) => (
                                                <option key={category._id} value={category._id}>
                                                    {category.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Brand *
                                        </label>
                                        <input
                                            value={form.brand}
                                            onChange={(event) =>
                                                setForm({ ...form, brand: event.target.value })
                                            }
                                            required
                                            placeholder="A7 FASHION"
                                            className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-xs outline-none focus:border-black"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Color *
                                        </label>
                                        <input
                                            value={form.color}
                                            onChange={(event) =>
                                                setForm({ ...form, color: event.target.value })
                                            }
                                            required
                                            placeholder="Black"
                                            className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-xs outline-none focus:border-black"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Priority
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={form.priority}
                                            onChange={(event) =>
                                                setForm({ ...form, priority: event.target.value })
                                            }
                                            className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-xs outline-none focus:border-black"
                                        />
                                        <p className="mt-1 text-[9px] text-gray-400">
                                            Higher priority products appear first when sorted by priority.
                                        </p>
                                    </div>
                                </div>
                            </section>

                            <section className="border-t border-black/10 pt-8">
                                <div className="mb-5">
                                    <p className="text-[10px] font-bold uppercase tracking-[1.5px]">
                                        02 / Pricing
                                    </p>
                                    <p className="mt-1 text-[10px] text-gray-400">
                                        Set the selling price and original price.
                                    </p>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Selling price (₹) *
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={form.price}
                                            onChange={(event) =>
                                                setForm({ ...form, price: event.target.value })
                                            }
                                            required
                                            placeholder="1499"
                                            className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-sm outline-none focus:border-black"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Original price (₹) *
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={form.originalPrice}
                                            onChange={(event) =>
                                                setForm({ ...form, originalPrice: event.target.value })
                                            }
                                            required
                                            placeholder="1999"
                                            className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-sm outline-none focus:border-black"
                                        />
                                    </div>
                                </div>

                                {Number(form.originalPrice) > Number(form.price) &&
                                    Number(form.originalPrice) > 0 &&
                                    Number(form.price) > 0 && (
                                    <p className="mt-4 text-xs font-semibold text-emerald-700">
                                        {Math.round(
                                            ((Number(form.originalPrice) - Number(form.price)) /
                                                Number(form.originalPrice)) * 100
                                        )}% discount
                                    </p>
                                )}
                            </section>

                            <section className="border-t border-black/10 pt-8">
                                <div className="mb-5">
                                    <p className="text-[10px] font-bold uppercase tracking-[1.5px]">
                                        03 / Inventory & sizes
                                    </p>
                                    <p className="mt-1 text-[10px] text-gray-400">
                                        Select a category first. Its available sizes will appear here.
                                    </p>
                                </div>

                                {!selectedCategory ? (
                                    <div className="flex min-h-24 items-center justify-center border border-dashed border-black/15 bg-[#fafaf8] text-xs text-gray-400">
                                        Select a category to configure product sizes.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {selectedCategory.sizes.map((size) => {
                                            const stock = form.sizes.find(
                                                (item) => item.size === size
                                            )?.stock ?? 0;

                                            return (
                                                <div
                                                    key={size}
                                                    className="flex items-center justify-between gap-4 border border-black/[0.07] px-4 py-3"
                                                >
                                                    <div>
                                                        <p className="text-sm font-semibold">{size}</p>
                                                        <p className="mt-1 text-[9px] text-gray-400">
                                                            Available stock
                                                        </p>
                                                    </div>

                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="1"
                                                        value={stock}
                                                        onChange={(event) =>
                                                            updateStock(size, Number(event.target.value))
                                                        }
                                                        className="h-10 w-24 border border-black/10 bg-[#fafaf8] px-3 text-center text-xs outline-none focus:border-black"
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>

                            <section className="border-t border-black/10 pt-8">
                                <div className="mb-5">
                                    <p className="text-[10px] font-bold uppercase tracking-[1.5px]">
                                        04 / Product media
                                    </p>
                                    <p className="mt-1 text-[10px] text-gray-400">
                                        Upload product images and videos. Maximum 10 new files.
                                    </p>
                                </div>

                                {editingProduct && editingProduct.media.length > 0 && (
                                    <div className="mb-5">
                                        <p className="mb-3 text-[10px] font-semibold text-gray-500">
                                            Existing media
                                        </p>

                                        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                                            {editingProduct.media.map((media, index) => (
                                                <div
                                                    key={`${media.publicId || media.url}-${index}`}
                                                    className="relative aspect-square overflow-hidden bg-gray-100"
                                                >
                                                    {media.resourceType === "video" ? (
                                                        <video
                                                            src={media.url}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <img
                                                            src={media.url}
                                                            alt={editingProduct.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    )}

                                                    {media.resourceType === "video" && (
                                                        <span className="absolute bottom-2 left-2 bg-black/70 p-1 text-white">
                                                            <FiVideo size={12} />
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        <p className="mt-2 text-[9px] text-gray-400">
                                            Existing media is retained when you update a product.
                                        </p>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex min-h-36 w-full flex-col items-center justify-center border border-dashed border-black/20 bg-[#fafaf8] px-5 py-7 text-center transition hover:border-black hover:bg-gray-50"
                                >
                                    <FiUploadCloud size={25} className="mb-3 text-gray-400" />
                                    <span className="text-xs font-semibold">
                                        Click to upload media
                                    </span>
                                    <span className="mt-2 text-[10px] text-gray-400">
                                        Images and videos · Up to 10 files total
                                    </span>
                                </button>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*,video/*"
                                    multiple
                                    hidden
                                    onChange={handleFileChange}
                                />

                                {files.length > 0 && (
                                    <div className="mt-4 space-y-2">
                                        {files.map((file, index) => (
                                            <div
                                                key={`${file.name}-${index}`}
                                                className="flex items-center justify-between gap-3 border border-black/10 px-3 py-3"
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    {file.type.startsWith("video/") ? (
                                                        <FiVideo size={17} className="shrink-0 text-gray-400" />
                                                    ) : (
                                                        <FiImage size={17} className="shrink-0 text-gray-400" />
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="truncate text-[11px] font-medium">
                                                            {file.name}
                                                        </p>
                                                        <p className="text-[9px] text-gray-400">
                                                            {(file.size / (1024 * 1024)).toFixed(2)} MB
                                                        </p>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => removeNewFile(index)}
                                                    className="shrink-0 p-2 text-gray-400 hover:text-red-600"
                                                >
                                                    <FiX size={15} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className="border-t border-black/10 pt-8">
                                <div className="mb-5">
                                    <p className="text-[10px] font-bold uppercase tracking-[1.5px]">
                                        05 / Product specifications
                                    </p>
                                    <p className="mt-1 text-[10px] text-gray-400">
                                        Additional details for your product listing.
                                    </p>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    {[
                                        { label: "Material", key: "material", placeholder: "Polyester" },
                                        { label: "Design", key: "design", placeholder: "Minimal / Printed" },
                                        { label: "Fabric", key: "fabric", placeholder: "Cotton blend" },
                                        { label: "Fit", key: "fit", placeholder: "Regular fit" },
                                    ].map((field) => (
                                        <div key={field.key}>
                                            <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                                {field.label}
                                            </label>
                                            <input
                                                value={form[field.key as keyof IProductForm] as string}
                                                onChange={(event) =>
                                                    setForm((previous) => ({
                                                        ...previous,
                                                        [field.key]: event.target.value,
                                                    }))
                                                }
                                                placeholder={field.placeholder}
                                                className="h-12 w-full border border-black/10 bg-[#fafaf8] px-4 text-xs outline-none focus:border-black"
                                            />
                                        </div>
                                    ))}

                                    <div className="sm:col-span-2">
                                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider">
                                            Description *
                                        </label>
                                        <textarea
                                            value={form.description}
                                            onChange={(event) =>
                                                setForm({ ...form, description: event.target.value })
                                            }
                                            required
                                            rows={5}
                                            maxLength={5000}
                                            placeholder="Describe the product, its features and details..."
                                            className="w-full resize-y border border-black/10 bg-[#fafaf8] p-4 text-xs leading-6 outline-none focus:border-black"
                                        />
                                    </div>
                                </div>
                            </section>

                            {editingProduct && (
                                <section className="border-t border-black/10 pt-7">
                                    <label className="flex cursor-pointer items-center justify-between gap-4 border border-black/10 p-4">
                                        <div>
                                            <p className="text-xs font-semibold">
                                                Featured product
                                            </p>
                                            <p className="mt-1 text-[10px] text-gray-400">
                                                Highlight this product in featured collections.
                                            </p>
                                        </div>

                                        <input
                                            type="checkbox"
                                            checked={form.isFeatured}
                                            onChange={(event) =>
                                                setForm({
                                                    ...form,
                                                    isFeatured: event.target.checked,
                                                })
                                            }
                                            className="h-4 w-4 accent-black"
                                        />
                                    </label>
                                </section>
                            )}

                            <div className="flex flex-col-reverse gap-3 border-t border-black/10 pt-7 sm:flex-row">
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
                                            <FiRefreshCw size={14} className="animate-spin" />
                                            Saving product...
                                        </>
                                    ) : (
                                        <>
                                            <FiCheck size={15} />
                                            {editingProduct ? "Save changes" : "Create product"}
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
                            Delete product?
                        </h2>

                        <p className="mt-3 text-xs leading-6 text-gray-500">
                            Are you sure you want to delete{" "}
                            <strong className="text-black">{deleteTarget.name}</strong>?
                            This will deactivate the product if your backend uses soft deletion.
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
                                className="flex h-11 flex-1 items-center justify-center bg-red-600 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                            >
                                {processingId === deleteTarget._id ? "Deleting..." : "Confirm delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}