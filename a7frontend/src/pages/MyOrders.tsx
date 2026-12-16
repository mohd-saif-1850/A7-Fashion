import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { FiPackage, FiClock, FiTruck, FiCheckCircle, FiXCircle, FiChevronLeft, FiChevronRight, FiEye, FiX, FiMapPin, FiCreditCard, FiRefreshCw } from "react-icons/fi";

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

const STATUSES = [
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

const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount || 0);

const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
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

const canCancel = (status: OrderStatus) =>
    ["PENDING", "CONFIRMED", "PROCESSING"].includes(status);

export default function MyOrders() {
    const [orders, setOrders] = useState<IOrder[]>([]);
    const [pagination, setPagination] = useState<IPagination>({
        totalOrders: 0,
        currentPage: 1,
        totalPages: 0,
        limit: 10,
        hasNextPage: false,
        hasPrevPage: false,
    });

    const [page, setPage] = useState(1);
    const [selectedStatus, setSelectedStatus] = useState("ALL");
    const [selectedOrder, setSelectedOrder] = useState<IOrder | null>(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [cancelling, setCancelling] = useState(false);
    const [cancelReason, setCancelReason] = useState("");

    const fetchOrders = useCallback(async (refresh = false) => {
        try {
            if (refresh) setRefreshing(true);
            else setLoading(true);

            setError("");

            const response = await axios.get(
                `${API_URL}/orders/my-orders`,
                {
                    params: {
                        page,
                        limit: 10,
                        ...(selectedStatus !== "ALL" && {
                            orderStatus: selectedStatus,
                        }),
                    },
                    withCredentials: true,
                }
            );

            setOrders(response.data.data || []);
            setPagination(response.data.pagination);
        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                    "Unable to load your orders. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [page, selectedStatus]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const handleCancelOrder = async () => {
        if (!selectedOrder) return;

        if (cancelReason.trim().length < 5) {
            alert("Please enter a cancellation reason.");
            return;
        }

        try {
            setCancelling(true);

            await axios.patch(
                `${API_URL}/orders/${selectedOrder._id}/cancel`,
                {},
                { withCredentials: true }
            );

            setSelectedOrder(null);
            setCancelReason("");
            await fetchOrders(true);
        } catch (err: any) {
            alert(
                err.response?.data?.message ||
                    "Unable to cancel this order."
            );
        } finally {
            setCancelling(false);
        }
    };

    const totalItems = (order: IOrder) =>
        order.items.reduce((sum, item) => sum + item.quantity, 0);

    const getStatusIcon = (status: OrderStatus) => {
        switch (status) {
            case "SHIPPED":
                return <FiTruck />;
            case "DELIVERED":
            case "COMPLETED":
                return <FiCheckCircle />;
            case "CANCELLED":
            case "RETURNED":
                return <FiXCircle />;
            default:
                return <FiClock />;
        }
    };

    return (
        <div className="min-h-screen bg-[#f8f8f6] px-4 py-10 text-[#171717] sm:px-6 lg:px-10">
            <div className="mx-auto max-w-6xl">

                {/* Header */}
                <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-gray-400">
                            A7 FASHION / ACCOUNT
                        </p>
                        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                            My Orders
                        </h1>
                        <p className="mt-2 text-sm text-gray-500">
                            Track and manage your purchases.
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

                {/* Summary */}
                <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5">
                        <FiPackage className="mb-4 text-xl text-gray-400" />
                        <p className="text-2xl font-semibold">
                            {pagination.totalOrders}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                            Total orders
                        </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5">
                        <FiClock className="mb-4 text-xl text-gray-400" />
                        <p className="text-2xl font-semibold">
                            {orders.filter((o) =>
                                ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(o.orderStatus)
                            ).length}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                            Active on this page
                        </p>
                    </div>

                    <div className="col-span-2 rounded-2xl border border-gray-200 bg-white p-5 sm:col-span-1">
                        <FiCheckCircle className="mb-4 text-xl text-gray-400" />
                        <p className="text-2xl font-semibold">
                            {orders.filter((o) =>
                                ["DELIVERED", "COMPLETED"].includes(o.orderStatus)
                            ).length}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                            Completed on this page
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <div className="mb-6 flex items-center gap-3 overflow-x-auto pb-2">
                    {STATUSES.map((status) => (
                        <button
                            key={status}
                            onClick={() => {
                                setSelectedStatus(status);
                                setPage(1);
                                setSelectedOrder(null);
                            }}
                            className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold transition ${
                                selectedStatus === status
                                    ? "bg-black text-white"
                                    : "border border-gray-200 bg-white text-gray-500 hover:border-black hover:text-black"
                            }`}
                        >
                            {status === "ALL"
                                ? "All orders"
                                : status.charAt(0) + status.slice(1).toLowerCase()}
                        </button>
                    ))}
                </div>

                {/* Orders */}
                {loading ? (
                    <div className="flex min-h-[350px] items-center justify-center">
                        <div className="h-9 w-9 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
                    </div>
                ) : error ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-5 py-16 text-center">
                        <FiXCircle className="mx-auto mb-4 text-3xl text-red-400" />
                        <p className="font-semibold">{error}</p>
                        <button
                            onClick={() => fetchOrders()}
                            className="mt-5 rounded-xl bg-black px-5 py-3 text-sm text-white"
                        >
                            Try again
                        </button>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white px-5 py-20 text-center">
                        <FiPackage className="mx-auto mb-5 text-4xl text-gray-300" />
                        <h2 className="text-lg font-semibold">
                            No orders found
                        </h2>
                        <p className="mt-2 text-sm text-gray-400">
                            Your orders will appear here when you make a purchase.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {orders.map((order) => (
                            <div
                                key={order._id}
                                className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
                            >
                                <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:px-6">
                                    <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:gap-10">
                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                                Order ID
                                            </p>
                                            <p className="mt-1 text-sm font-semibold">
                                                #{order._id.slice(-8).toUpperCase()}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                                Order date
                                            </p>
                                            <p className="mt-1 text-sm font-medium">
                                                {formatDate(order.createdAt)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                                Items
                                            </p>
                                            <p className="mt-1 text-sm font-medium">
                                                {totalItems(order)} item(s)
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={`flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${statusStyle(order.orderStatus)}`}
                                    >
                                        {getStatusIcon(order.orderStatus)}
                                        {order.orderStatus}
                                    </span>
                                </div>

                                <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:px-6">
                                    <div className="flex min-w-0 items-center gap-4">
                                        <div className="flex -space-x-3">
                                            {order.items.slice(0, 3).map((item, index) => (
                                                <img
                                                    key={`${item.productId}-${index}`}
                                                    src={item.image}
                                                    alt={item.name}
                                                    className="h-16 w-16 rounded-xl border-2 border-white bg-gray-100 object-cover"
                                                />
                                            ))}
                                            {order.items.length > 3 && (
                                                <div className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-white bg-gray-100 text-xs font-semibold">
                                                    +{order.items.length - 3}
                                                </div>
                                            )}
                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold">
                                                {order.items[0]?.name}
                                                {order.items.length > 1 &&
                                                    ` + ${order.items.length - 1} more`}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                {order.paymentMethod} · {order.paymentStatus}
                                            </p>
                                            <p className="mt-2 text-base font-semibold">
                                                {formatPrice(order.totalAmount)}
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => setSelectedOrder(order)}
                                        className="flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
                                    >
                                        <FiEye />
                                        View details
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {!loading && !error && orders.length > 0 && (
                    <div className="mt-7 flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4">
                        <p className="text-xs text-gray-400">
                            Page {pagination.currentPage} of {Math.max(1, pagination.totalPages)}
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                disabled={!pagination.hasPrevPage}
                                onClick={() => setPage((p) => p - 1)}
                                className="rounded-xl border border-gray-200 p-3 disabled:opacity-30"
                            >
                                <FiChevronLeft />
                            </button>

                            <button
                                disabled={!pagination.hasNextPage}
                                onClick={() => setPage((p) => p + 1)}
                                className="rounded-xl border border-gray-200 p-3 disabled:opacity-30"
                            >
                                <FiChevronRight />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 sm:px-7">
                            <div>
                                <p className="text-xs uppercase tracking-widest text-gray-400">
                                    Order details
                                </p>
                                <h2 className="mt-1 font-semibold">
                                    #{selectedOrder._id.toUpperCase()}
                                </h2>
                            </div>
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="rounded-full bg-gray-100 p-2"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="space-y-7 p-5 sm:p-7">
                            <section>
                                <h3 className="mb-4 text-sm font-semibold">
                                    Products
                                </h3>

                                <div className="space-y-4">
                                    {selectedOrder.items.map((item, index) => (
                                        <div
                                            key={`${item.productId}-${index}`}
                                            className="flex gap-4"
                                        >
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="h-20 w-20 rounded-xl bg-gray-100 object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold">
                                                    {item.name}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-400">
                                                    Size: {item.size} · Quantity: {item.quantity}
                                                </p>
                                                <p className="mt-2 text-sm font-medium">
                                                    {formatPrice(item.price * item.quantity)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section>
                                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                                    <FiMapPin className="text-gray-400" />
                                    Shipping address
                                </h3>

                                <div className="rounded-xl bg-[#f8f8f6] p-4 text-sm leading-7 text-gray-600">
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

                            <section>
                                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                                    <FiCreditCard className="text-gray-400" />
                                    Payment summary
                                </h3>

                                <div className="space-y-3 rounded-xl bg-[#f8f8f6] p-4 text-sm">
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
                                        <div className="flex justify-between font-bold">
                                            <span>Total</span>
                                            <span>{formatPrice(selectedOrder.totalAmount)}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 pt-2">
                                        <span className="rounded-full bg-gray-200 px-3 py-1 text-xs">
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

                            <section>
                                <h3 className="mb-3 text-sm font-semibold">
                                    Order status
                                </h3>
                                <div className="flex items-center gap-3 rounded-xl bg-[#f8f8f6] p-4">
                                    <span className={`rounded-full p-3 ${statusStyle(selectedOrder.orderStatus)}`}>
                                        {getStatusIcon(selectedOrder.orderStatus)}
                                    </span>
                                    <div>
                                        <p className="text-sm font-semibold">
                                            {selectedOrder.orderStatus}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-400">
                                            Ordered on {formatDate(selectedOrder.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {canCancel(selectedOrder.orderStatus) && (
                                <section className="border-t border-gray-100 pt-5">
                                    <h3 className="mb-2 text-sm font-semibold text-red-600">
                                        Cancel order
                                    </h3>
                                    <p className="mb-3 text-xs text-gray-400">
                                        You can cancel this order before it is shipped.
                                    </p>

                                    <textarea
                                        value={cancelReason}
                                        onChange={(e) => setCancelReason(e.target.value)}
                                        placeholder="Tell us why you want to cancel..."
                                        rows={3}
                                        className="w-full resize-none rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-black"
                                    />

                                    <button
                                        onClick={handleCancelOrder}
                                        disabled={cancelling || cancelReason.trim().length < 5}
                                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        {cancelling ? "Cancelling..." : "Cancel this order"}
                                    </button>
                                </section>
                            )}
                        </div>
                    </div>
                </div>
            )}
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