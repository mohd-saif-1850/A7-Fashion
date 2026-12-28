import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
    FiSearch,
    FiRefreshCw,
    FiChevronLeft,
    FiChevronRight,
    FiEye,
    FiX,
    FiPackage,
    FiTruck,
    FiClock,
    FiXCircle,
    FiCreditCard,
    FiMapPin,
    FiUser,
    FiMail,
    FiPhone,
    FiShield,
    FiCheckCircle,
    FiAlertCircle,
    FiAlertTriangle,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_PUBLIC_BACKEND?.replace(/\/+$/, "");

type OrderStatus =
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "COMPLETED"
    | "CANCELLED"
    | "RETURNED";

type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

interface IUser {
    _id: string;
    name: string;
    email: string;
    phoneNumber?: string;
}

interface IOrderItem {
    productId: string;
    name: string;
    slug: string;
    image: string;
    price: number;
    originalPrice: number;
    size: string;
    quantity: number;
}

interface IShippingAddress {
    fullName: string;
    phoneNumber: string;
    address: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
}

interface IOrder {
    _id: string;
    userId: IUser | string;
    items: IOrderItem[];
    shippingAddress: IShippingAddress;
    subtotal: number;
    discount: number;
    shippingFee: number;
    totalAmount: number;
    couponCode?: string | null;
    walletMoneyUsed?: number;
    paymentMethod: "COD" | "ONLINE" | "WALLET";
    paymentStatus: PaymentStatus;
    orderStatus: OrderStatus;
    createdAt: string;
}

interface IPagination {
    totalOrders: number;
    currentPage: number;
    totalPages: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

const ORDER_STATUSES = [
    "ALL",
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
    "RETURNED",
];

const PAYMENT_STATUSES = ["ALL", "PENDING", "PAID", "FAILED", "REFUNDED"];

const NEXT_STATUSES: OrderStatus[] = [
    "PROCESSING",
    "SHIPPED",
    "COMPLETED",
    "RETURNED",
];

const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount || 0);

const formatDate = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const statusStyle = (status: string) => {
    const styles: Record<string, string> = {
        PENDING: "bg-amber-50 text-amber-700",
        CONFIRMED: "bg-blue-50 text-blue-700",
        PROCESSING: "bg-violet-50 text-violet-700",
        SHIPPED: "bg-indigo-50 text-indigo-700",
        DELIVERED: "bg-emerald-50 text-emerald-700",
        COMPLETED: "bg-green-50 text-green-700",
        CANCELLED: "bg-red-50 text-red-700",
        RETURNED: "bg-orange-50 text-orange-700",
        PAID: "bg-emerald-50 text-emerald-700",
        FAILED: "bg-red-50 text-red-700",
        REFUNDED: "bg-orange-50 text-orange-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
};

const getCustomer = (user: IUser | string) =>
    typeof user === "string"
        ? { name: "Customer", email: "", phoneNumber: "" }
        : user;

const canCancel = (status: OrderStatus) =>
    ["PENDING", "CONFIRMED", "PROCESSING"].includes(status);

const canSendDeliveryOTP = (order: IOrder) =>
    order.orderStatus === "SHIPPED";


const canUpdateStatus = (order: IOrder) =>
    !["PENDING", "CANCELLED", "RETURNED"].includes(order.orderStatus);

export default function AdminOrders() {
    const [orders, setOrders] = useState<IOrder[]>([]);
    const [pagination, setPagination] = useState<IPagination>({
        totalOrders: 0,
        currentPage: 1,
        totalPages: 0,
        limit: 20,
        hasNextPage: false,
        hasPrevPage: false,
    });

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [orderStatus, setOrderStatus] = useState("ALL");
    const [paymentStatus, setPaymentStatus] = useState("ALL");

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [selectedOrder, setSelectedOrder] = useState<IOrder | null>(null);
    const [updating, setUpdating] = useState(false);

    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [verifyingOtp, setVerifyingOtp] = useState(false);

    const [cancelReason, setCancelReason] = useState("");
    const [showCancelForm, setShowCancelForm] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [toast, setToast] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
    const [confirmDialog, setConfirmDialog] = useState<{
        title: string;
        description: string;
        confirmLabel: string;
        tone: "dark" | "danger";
        action: () => void | Promise<void>;
    } | null>(null);

    const notify = (type: "success" | "error" | "info", message: string) => {
        setToast({ type, message });
    };

    useEffect(() => {
        if (!toast) return;
        const timeout = window.setTimeout(() => setToast(null), 4200);
        return () => window.clearTimeout(timeout);
    }, [toast]);

    const requestConfirmation = (
        title: string,
        description: string,
        action: () => void | Promise<void>,
        confirmLabel = "Continue",
        tone: "dark" | "danger" = "dark"
    ) => setConfirmDialog({ title, description, action, confirmLabel, tone });

    const fetchOrders = useCallback(async (refresh = false) => {
        try {
            if (refresh) setRefreshing(true);
            else setLoading(true);

            setError("");

            const response = await axios.get(
                `${API_URL}/orders/admin/all`,
                {
                    params: {
                        page,
                        limit: 20,
                        ...(search.trim() && { search: search.trim() }),
                        ...(orderStatus !== "ALL" && { orderStatus }),
                        ...(paymentStatus !== "ALL" && { paymentStatus }),
                    },
                    withCredentials: true,
                }
            );

            const result = response.data;

            setOrders(result.data || []);
            setPagination(result.pagination);

        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                    "Unable to fetch orders."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [page, search, orderStatus, paymentStatus]);

    useEffect(() => {
        const timeout = setTimeout(() => fetchOrders(), 350);
        return () => clearTimeout(timeout);
    }, [fetchOrders]);

    const refreshOrderDetails = async (orderId: string) => {
        const response = await axios.get(
            `${API_URL}/orders/admin/${orderId}`,
            { withCredentials: true }
        );

        const populatedOrder = response.data.data as IOrder;
        setSelectedOrder(populatedOrder);
        setOrders((current) =>
            current.map((order) => order._id === orderId ? populatedOrder : order)
        );
        return populatedOrder;
    };

    const openOrder = async (order: IOrder) => {
        try {
            setSelectedOrder(order);
            setOtp("");
            setOtpSent(false);
            setShowCancelForm(false);
            setCancelReason("");

            const response = await axios.get(
                `${API_URL}/orders/admin/${order._id}`,
                { withCredentials: true }
            );

            setSelectedOrder(response.data.data);
        } catch (err: any) {
            notify("error", err.response?.data?.message || "Could not load order details.");
        }
    };

    const sendDeliveryOtp = async () => {
        if (!selectedOrder) return;

        try {
            setSendingOtp(true);

            await axios.post(
                `${API_URL}/orders/admin/${selectedOrder._id}/send-confirmation-otp`,
                {},
                { withCredentials: true }
            );

            setOtpSent(true);
            notify("success", "Delivery OTP sent to the customer’s verified email.");
        } catch (err: any) {
            notify("error", err.response?.data?.message || "Could not send delivery OTP.");
        } finally {
            setSendingOtp(false);
        }
    };

    const verifyDeliveryOtp = async () => {
        if (!selectedOrder) return;

        if (!/^\d{6}$/.test(otp)) {
            notify("error", "Enter a valid 6-digit OTP.");
            return;
        }

        try {
            setVerifyingOtp(true);

            await axios.post(
                `${API_URL}/orders/admin/${selectedOrder._id}/verify-confirmation-otp`,
                { otp },
                { withCredentials: true }
            );

            setOtp("");
            setOtpSent(false);
            await fetchOrders(true);
            await refreshOrderDetails(selectedOrder._id);
            notify("success", "Delivery verified. Order marked as delivered.");
        } catch (err: any) {
            notify("error", err.response?.data?.message || "Delivery OTP verification failed.");
        } finally {
            setVerifyingOtp(false);
        }
    };

    const updateOrderStatus = async (status: OrderStatus) => {
        if (!selectedOrder) return;

        if (status === "DELIVERED") {
            notify("error", "Use delivery OTP verification to mark this order as delivered.");
            return;
        }

        if (
            status === "COMPLETED" &&
            selectedOrder.paymentMethod === "COD" &&
            selectedOrder.paymentStatus !== "PAID"
        ) {
            notify("error", "Mark the COD payment as paid before completing this order.");
            return;
        }

        try {
            setUpdating(true);

            await axios.patch(
                `${API_URL}/orders/admin/${selectedOrder._id}/status`,
                { orderStatus: status },
                { withCredentials: true }
            );

            await fetchOrders(true);
            await refreshOrderDetails(selectedOrder._id);
            notify("success", "Order status updated successfully.");
        } catch (err: any) {
            notify("error", err.response?.data?.message || "Could not update order status.");
        } finally {
            setUpdating(false);
        }
    };

    const updatePaymentStatus = async (status: "PENDING" | "PAID") => {
        if (!selectedOrder) return;

        try {
            setUpdating(true);

            await axios.patch(
                `${API_URL}/orders/admin/${selectedOrder._id}/payment-status`,
                { paymentStatus: status },
                { withCredentials: true }
            );

            await fetchOrders(true);
            await refreshOrderDetails(selectedOrder._id);
            notify("success", "Payment status updated successfully.");
        } catch (err: any) {
            notify("error", err.response?.data?.message || "Could not update payment status.");
        } finally {
            setUpdating(false);
        }
    };

    const cancelOrder = async () => {
        if (!selectedOrder) return;

        if (cancelReason.trim().length < 5 || cancelReason.trim().length > 500) {
            notify("error", "Cancellation reason must be between 5 and 500 characters.");
            return;
        }

        try {
            setCancelling(true);

            const response = await axios.patch(
                `${API_URL}/orders/admin/${selectedOrder._id}/cancel`,
                { reason: cancelReason.trim() },
                { withCredentials: true }
            );

            setShowCancelForm(false);
            setCancelReason("");

            await fetchOrders(true);
            await refreshOrderDetails(selectedOrder._id);

            notify(
                response.data.emailSent ? "success" : "info",
                response.data.emailSent
                    ? "Order cancelled and customer notified."
                    : "Order cancelled, but the customer email could not be sent."
            );
        } catch (err: any) {
            notify("error", err.response?.data?.message || "Could not cancel this order.");
        } finally {
            setCancelling(false);
        }
    };

    const pendingCount = orders.filter(
        (order) => order.orderStatus === "PENDING"
    ).length;

    const activeCount = orders.filter(
        (order) =>
            ["CONFIRMED", "PROCESSING", "SHIPPED"].includes(order.orderStatus)
    ).length;

    const paidRevenue = orders
        .filter((order) => order.paymentStatus === "PAID")
        .reduce((sum, order) => sum + order.totalAmount, 0);

    return (
        <div className="min-h-screen bg-[#f8f8f6] px-4 py-7 text-[#171717] sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1500px]">

                {/* Header */}
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
                            A7 FASHION / ADMINISTRATION
                        </p>
                        <h1 className="text-3xl font-semibold tracking-tight">
                            Order Management
                        </h1>
                        <p className="mt-1 text-sm text-gray-500">
                            Manage orders, delivery verification, payments and fulfilment.
                        </p>
                    </div>

                    <button
                        onClick={() => fetchOrders(true)}
                        disabled={refreshing}
                        className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-50"
                    >
                        <FiRefreshCw className={refreshing ? "animate-spin" : ""} />
                        Refresh
                    </button>
                </div>

                {/* Statistics */}
                <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="All orders"
                        value={pagination.totalOrders}
                        icon={<FiPackage />}
                    />
                    <StatCard
                        title="Awaiting processing"
                        value={pendingCount}
                        icon={<FiClock />}
                    />
                    <StatCard
                        title="Active orders"
                        value={activeCount}
                        icon={<FiTruck />}
                    />
                    <StatCard
                        title="Paid revenue · current page"
                        value={formatPrice(paidRevenue)}
                        icon={<FiCreditCard />}
                    />
                </div>

                {/* Filters */}
                <div className="mb-5 rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_220px_220px]">
                        <div className="relative">
                            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search order ID, customer, email or phone..."
                                className="w-full rounded-xl border border-gray-200 bg-[#fafafa] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-black"
                            />
                        </div>

                        <select
                            value={orderStatus}
                            onChange={(e) => {
                                setOrderStatus(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black"
                        >
                            <option value="ALL">All order statuses</option>
                            {ORDER_STATUSES.filter((s) => s !== "ALL").map((status) => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>

                        <select
                            value={paymentStatus}
                            onChange={(e) => {
                                setPaymentStatus(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black"
                        >
                            <option value="ALL">All payment statuses</option>
                            {PAYMENT_STATUSES.filter((s) => s !== "ALL").map((status) => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Orders table */}
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                        <div>
                            <h2 className="font-semibold">All customer orders</h2>
                            <p className="mt-1 text-xs text-gray-400">
                                {pagination.totalOrders} orders found
                            </p>
                        </div>
                        <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600">
                            Page {page} of {Math.max(1, pagination.totalPages)}
                        </span>
                    </div>

                    {loading ? (
                        <div className="flex min-h-[300px] items-center justify-center">
                            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
                        </div>
                    ) : error ? (
                        <div className="flex min-h-[250px] flex-col items-center justify-center px-4 text-center">
                            <FiXCircle className="mb-3 text-3xl text-red-400" />
                            <p className="font-medium">{error}</p>
                            <button
                                onClick={() => fetchOrders()}
                                className="mt-4 rounded-lg bg-black px-4 py-2 text-sm text-white"
                            >
                                Try again
                            </button>
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                            <FiPackage className="mb-3 text-4xl text-gray-300" />
                            <h3 className="font-semibold">No orders found</h3>
                            <p className="mt-1 text-sm text-gray-400">
                                Try changing your search or filters.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1050px] text-left">
                                    <thead className="bg-[#fafafa] text-[11px] uppercase tracking-wider text-gray-400">
                                        <tr>
                                            <th className="px-5 py-4">Order</th>
                                            <th className="px-5 py-4">Customer</th>
                                            <th className="px-5 py-4">Date</th>
                                            <th className="px-5 py-4">Amount</th>
                                            <th className="px-5 py-4">Payment</th>
                                            <th className="px-5 py-4">Order status</th>
                                            <th className="px-5 py-4">Action</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-gray-100">
                                        {orders.map((order) => {
                                            const customer = getCustomer(order.userId);

                                            return (
                                                <tr key={order._id} className="transition hover:bg-gray-50/70">
                                                    <td className="px-5 py-5">
                                                        <p className="font-semibold">
                                                            #{order._id.slice(-8).toUpperCase()}
                                                        </p>
                                                        <p className="mt-1 text-xs text-gray-400">
                                                            {order.items.length} product(s)
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-5">
                                                        <p className="font-medium">{customer.name}</p>
                                                        <p className="mt-1 text-xs text-gray-400">{customer.email}</p>
                                                    </td>

                                                    <td className="px-5 py-5 text-sm text-gray-500">
                                                        {formatDate(order.createdAt)}
                                                    </td>

                                                    <td className="px-5 py-5 font-semibold">
                                                        {formatPrice(order.totalAmount)}
                                                    </td>

                                                    <td className="px-5 py-5">
                                                        <span className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${statusStyle(order.paymentStatus)}`}>
                                                            {order.paymentStatus}
                                                        </span>
                                                        <p className="mt-2 text-xs text-gray-400">
                                                            {order.paymentMethod}
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-5">
                                                        <span className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${statusStyle(order.orderStatus)}`}>
                                                            {order.orderStatus}
                                                        </span>
                                                    </td>

                                                    <td className="px-5 py-5">
                                                        <button
                                                            onClick={() => openOrder(order)}
                                                            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium transition hover:border-black hover:bg-black hover:text-white"
                                                        >
                                                            <FiEye />
                                                            Manage
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row">
                                <p className="text-xs text-gray-400">
                                    Showing {orders.length} of {pagination.totalOrders} orders
                                </p>

                                <div className="flex items-center gap-3">
                                    <button
                                        disabled={!pagination.hasPrevPage}
                                        onClick={() => setPage((p) => p - 1)}
                                        className="rounded-lg border border-gray-200 p-2 disabled:opacity-30"
                                    >
                                        <FiChevronLeft />
                                    </button>

                                    <span className="text-sm font-medium">
                                        {page} / {Math.max(1, pagination.totalPages)}
                                    </span>

                                    <button
                                        disabled={!pagination.hasNextPage}
                                        onClick={() => setPage((p) => p + 1)}
                                        className="rounded-lg border border-gray-200 p-2 disabled:opacity-30"
                                    >
                                        <FiChevronRight />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Order management modal */}
            {selectedOrder && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 sm:px-7">
                            <div>
                                <p className="text-xs uppercase tracking-widest text-gray-400">
                                    Admin order management
                                </p>
                                <h2 className="mt-1 text-lg font-semibold">
                                    #{selectedOrder._id.toUpperCase()}
                                </h2>
                            </div>
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="rounded-full bg-gray-100 p-2 hover:bg-gray-200"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="space-y-7 p-5 sm:p-7">

                            {/* Customer */}
                            <section>
                                <SectionTitle icon={<FiUser />}>
                                    Customer information
                                </SectionTitle>

                                {(() => {
                                    const customer = getCustomer(selectedOrder.userId);

                                    return (
                                        <div className="grid gap-4 rounded-xl bg-[#fafafa] p-4 sm:grid-cols-2">
                                            <Info icon={<FiUser />} label="Name" value={customer.name} />
                                            <Info icon={<FiMail />} label="Email" value={customer.email || "N/A"} />
                                            <Info icon={<FiPhone />} label="Phone" value={customer.phoneNumber || "N/A"} />
                                            <Info icon={<FiClock />} label="Order date" value={formatDate(selectedOrder.createdAt)} />
                                        </div>
                                    );
                                })()}
                            </section>

                            {/* Products */}
                            <section>
                                <SectionTitle icon={<FiPackage />}>
                                    Ordered products
                                </SectionTitle>

                                <div className="space-y-3">
                                    {selectedOrder.items.map((item, index) => (
                                        <div key={`${item.productId}-${index}`} className="flex gap-4 rounded-xl border border-gray-100 p-3">
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="h-20 w-20 rounded-lg bg-gray-100 object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <h4 className="font-semibold">{item.name}</h4>
                                                <p className="mt-1 text-xs text-gray-400">
                                                    Size: {item.size} · Quantity: {item.quantity}
                                                </p>
                                                <p className="mt-2 text-sm font-semibold">
                                                    {formatPrice(item.price)} × {item.quantity}
                                                </p>
                                            </div>
                                            <p className="self-center text-sm font-semibold">
                                                {formatPrice(item.price * item.quantity)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* Shipping */}
                            <section>
                                <SectionTitle icon={<FiMapPin />}>
                                    Shipping address
                                </SectionTitle>

                                <div className="rounded-xl bg-[#fafafa] p-4 text-sm leading-7 text-gray-600">
                                    <p className="font-semibold text-black">
                                        {selectedOrder.shippingAddress.fullName}
                                    </p>
                                    <p>{selectedOrder.shippingAddress.address}</p>
                                    {selectedOrder.shippingAddress.addressLine2 && (
                                        <p>{selectedOrder.shippingAddress.addressLine2}</p>
                                    )}
                                    {selectedOrder.shippingAddress.landmark && (
                                        <p>Landmark: {selectedOrder.shippingAddress.landmark}</p>
                                    )}
                                    <p>
                                        {selectedOrder.shippingAddress.city},{" "}
                                        {selectedOrder.shippingAddress.state} -{" "}
                                        {selectedOrder.shippingAddress.postalCode}
                                    </p>
                                    <p>{selectedOrder.shippingAddress.country}</p>
                                    <p>Phone: {selectedOrder.shippingAddress.phoneNumber}</p>
                                </div>
                            </section>

                            {/* Payment summary */}
                            <section>
                                <SectionTitle icon={<FiCreditCard />}>
                                    Payment summary
                                </SectionTitle>

                                <div className="space-y-3 rounded-xl bg-[#fafafa] p-4 text-sm">
                                    <PriceRow label="Subtotal" value={selectedOrder.subtotal} />
                                    <PriceRow label="Discount" value={-selectedOrder.discount} />
                                    <PriceRow label="Shipping fee" value={selectedOrder.shippingFee} />

                                    {Boolean(selectedOrder.walletMoneyUsed) && (
                                        <PriceRow
                                            label="Wallet used"
                                            value={-(selectedOrder.walletMoneyUsed || 0)}
                                        />
                                    )}

                                    <div className="border-t border-gray-200 pt-3">
                                        <div className="flex justify-between text-base font-bold">
                                            <span>Total amount</span>
                                            <span>{formatPrice(selectedOrder.totalAmount)}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 pt-2">
                                        <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-medium">
                                            {selectedOrder.paymentMethod}
                                        </span>
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(selectedOrder.paymentStatus)}`}>
                                            {selectedOrder.paymentStatus}
                                        </span>
                                    </div>

                                    {selectedOrder.couponCode && (
                                        <p className="text-xs text-gray-500">
                                            Coupon: {selectedOrder.couponCode}
                                        </p>
                                    )}
                                </div>
                            </section>

                            {/* Delivery OTP */}
                            {canSendDeliveryOTP(selectedOrder) && (
                                <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
                                    <div className="mb-3 flex items-center gap-3">
                                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                            <FiShield size={20} />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-semibold text-gray-900">Delivery verification</h3>
                                            <p className="mt-0.5 text-xs text-emerald-800">Required before marking this order as delivered</p>
                                        </div>
                                    </div>

                                    <p className="mb-4 text-xs leading-5 text-gray-600">
                                        Send a 6-digit OTP to the customer’s verified email. Ask the customer for this code and verify it here. The order must remain SHIPPED until verification succeeds.
                                    </p>

                                    {!otpSent ? (
                                        <button
                                            onClick={sendDeliveryOtp}
                                            disabled={sendingOtp}
                                            className="w-full rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
                                        >
                                            {sendingOtp ? "Sending OTP..." : "Send delivery OTP"}
                                        </button>
                                    ) : (
                                        <div className="space-y-3">
                                            <input
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                                placeholder="Enter 6-digit OTP"
                                                inputMode="numeric"
                                                maxLength={6}
                                                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-center text-xl tracking-[0.5em] outline-none focus:border-black"
                                            />

                                            <button
                                                onClick={verifyDeliveryOtp}
                                                disabled={verifyingOtp || otp.length !== 6}
                                                className="w-full rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                                            >
                                                {verifyingOtp ? "Verifying..." : "Verify OTP and mark delivered"}
                                            </button>

                                            <button
                                                onClick={sendDeliveryOtp}
                                                disabled={sendingOtp}
                                                className="w-full py-2 text-xs font-medium text-gray-500 underline disabled:opacity-50"
                                            >
                                                {sendingOtp ? "Sending..." : "Resend OTP"}
                                            </button>
                                        </div>
                                    )}
                                </section>
                            )}

                            {/* Update status */}
                            {canUpdateStatus(selectedOrder) && (
                                <section>
                                    <SectionTitle icon={<FiTruck />}>
                                        Update order status
                                    </SectionTitle>

                                    <p className="mb-3 text-xs text-gray-400">
                                        Update the fulfilment status. DELIVERED is controlled exclusively by delivery OTP verification.
                                    </p>
                                    <select
                                        value=""
                                        disabled={updating}
                                        onChange={(e) => {
                                            if (e.target.value) {
                                                const nextStatus = e.target.value as OrderStatus;
                                                requestConfirmation(
                                                    nextStatus === "COMPLETED" ? "Complete this order?" : `Update order to ${nextStatus}?`,
                                                    nextStatus === "COMPLETED"
                                                        ? "The backend will process eligible customer rewards after completion."
                                                        : "This change will be saved to the order immediately.",
                                                    () => updateOrderStatus(nextStatus),
                                                    nextStatus === "COMPLETED" ? "Complete order" : "Update status"
                                                );
                                            }
                                        }}
                                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-black disabled:opacity-50"
                                    >
                                        <option value="">
                                            Current: {selectedOrder.orderStatus} — Select next status
                                        </option>
                                        {NEXT_STATUSES
                                            .filter((status) =>
                                                status !== selectedOrder.orderStatus &&
                                                (status !== "COMPLETED" || selectedOrder.orderStatus === "DELIVERED")
                                            )
                                            .map((status) => (
                                                <option key={status} value={status}>
                                                    {status}
                                                </option>
                                            ))}
                                    </select>

                                    {selectedOrder.orderStatus === "DELIVERED" && (
                                        <p className="mt-2 text-xs text-gray-400">
                                            Completing this order automatically processes eligible rewards.
                                        </p>
                                    )}
                                </section>
                            )}

                            {/* COD payment */}
                            {selectedOrder.paymentMethod === "COD" &&
                                !["CANCELLED", "RETURNED"].includes(selectedOrder.orderStatus) && (
                                <section>
                                    <SectionTitle icon={<FiCreditCard />}>
                                        COD payment management
                                    </SectionTitle>

                                    <div className="flex flex-col justify-between gap-3 rounded-xl bg-[#fafafa] p-4 sm:flex-row sm:items-center">
                                        <div>
                                            <p className="text-sm font-semibold">
                                                Payment: {selectedOrder.paymentStatus}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                Update this after collecting payment.
                                            </p>
                                        </div>

                                        <button
                                            disabled={updating || selectedOrder.paymentStatus === "PAID"}
                                            onClick={() => updatePaymentStatus("PAID")}
                                            className="rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Mark payment as paid
                                        </button>
                                    </div>
                                </section>
                            )}

                            {/* Cancellation */}
                            {canCancel(selectedOrder.orderStatus) && (
                                <section className="border-t border-gray-100 pt-5">
                                    <h3 className="mb-2 text-sm font-semibold text-red-600">
                                        Cancel order
                                    </h3>

                                    <p className="mb-3 text-xs text-gray-400">
                                        Cancellation restores product stock and releases coupon usage.
                                    </p>

                                    {!showCancelForm ? (
                                        <button
                                            onClick={() => setShowCancelForm(true)}
                                            className="rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                                        >
                                            Cancel this order
                                        </button>
                                    ) : (
                                        <div className="space-y-3">
                                            <textarea
                                                value={cancelReason}
                                                onChange={(e) => setCancelReason(e.target.value)}
                                                placeholder="Enter the cancellation reason..."
                                                rows={3}
                                                maxLength={500}
                                                className="w-full resize-none rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-black"
                                            />

                                            <p className="text-right text-xs text-gray-400">
                                                {cancelReason.length}/500
                                            </p>

                                            <div className="flex flex-col gap-2 sm:flex-row">
                                                <button
                                                    onClick={() => requestConfirmation(
                                                        "Cancel this order?",
                                                        "This will cancel the order, restore available stock and release coupon usage. The customer will be notified by email when possible.",
                                                        cancelOrder,
                                                        "Cancel order",
                                                        "danger"
                                                    )}
                                                    disabled={cancelling || cancelReason.trim().length < 5}
                                                    className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
                                                >
                                                    {cancelling ? "Cancelling..." : "Confirm cancellation"}
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        setShowCancelForm(false);
                                                        setCancelReason("");
                                                    }}
                                                    className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-medium"
                                                >
                                                    Go back
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </section>
                            )}

                            {["CANCELLED", "RETURNED"].includes(selectedOrder.orderStatus) && (
                                <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                                    This order is {selectedOrder.orderStatus.toLowerCase()} and can no longer be modified.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className="fixed right-4 top-4 z-[80] w-[min(420px,calc(100vw-2rem))] animate-[fadeIn_.2s_ease-out]">
                    <div className={`flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-2xl ${
                        toast.type === "success" ? "border-emerald-200" :
                        toast.type === "error" ? "border-red-200" : "border-gray-200"
                    }`}>
                        <span className={`mt-0.5 text-lg ${
                            toast.type === "success" ? "text-emerald-600" :
                            toast.type === "error" ? "text-red-600" : "text-gray-500"
                        }`}>
                            {toast.type === "success" ? <FiCheckCircle /> : <FiAlertCircle />}
                        </span>
                        <p className="flex-1 text-sm font-medium leading-6 text-gray-800">{toast.message}</p>
                        <button onClick={() => setToast(null)} className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700">
                            <FiX />
                        </button>
                    </div>
                </div>
            )}

            {confirmDialog && (
                <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={() => setConfirmDialog(null)}>
                    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
                        <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${confirmDialog.tone === "danger" ? "bg-red-50 text-red-600" : "bg-gray-100 text-gray-800"}`}>
                            {confirmDialog.tone === "danger" ? <FiAlertTriangle size={21} /> : <FiShield size={21} />}
                        </div>
                        <h3 className="text-lg font-semibold tracking-tight text-gray-900">{confirmDialog.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-gray-500">{confirmDialog.description}</p>
                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button onClick={() => setConfirmDialog(null)} className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50">Go back</button>
                            <button
                                onClick={async () => {
                                    const action = confirmDialog.action;
                                    setConfirmDialog(null);
                                    await action();
                                }}
                                className={`rounded-xl px-4 py-3 text-sm font-semibold text-white transition ${confirmDialog.tone === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-black hover:bg-gray-800"}`}
                            >
                                {confirmDialog.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function StatCard({
    title,
    value,
    icon,
}: {
    title: string;
    value: string | number;
    icon: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-gray-500">{title}</p>
                <span className="rounded-xl bg-gray-100 p-2.5 text-lg text-gray-600">
                    {icon}
                </span>
            </div>
            <h3 className="text-2xl font-semibold tracking-tight">{value}</h3>
        </div>
    );
}

function SectionTitle({
    children,
    icon,
}: {
    children: React.ReactNode;
    icon: React.ReactNode;
}) {
    return (
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <span className="text-gray-400">{icon}</span>
            {children}
        </h3>
    );
}

function Info({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="flex items-start gap-3">
            <span className="mt-0.5 text-gray-400">{icon}</span>
            <div className="min-w-0">
                <p className="text-[11px] text-gray-400">{label}</p>
                <p className="break-words text-sm font-medium">{value}</p>
            </div>
        </div>
    );
}

function PriceRow({
    label,
    value,
}: {
    label: string;
    value: number;
}) {
    return (
        <div className="flex justify-between gap-4 text-gray-500">
            <span>{label}</span>
            <span className={value < 0 ? "text-green-600" : "text-gray-800"}>
                {value < 0 ? "-" : ""}
                {formatPrice(Math.abs(value))}
            </span>
        </div>
    );
}