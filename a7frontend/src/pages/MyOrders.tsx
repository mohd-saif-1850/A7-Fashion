import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
    FiPackage,
    FiClock,
    FiTruck,
    FiCheckCircle,
    FiXCircle,
    FiChevronLeft,
    FiChevronRight,
    FiEye,
    FiX,
    FiMapPin,
    FiCreditCard,
    FiRefreshCw,
    FiArrowRight,
    FiCalendar,
    FiExternalLink,
    FiClipboard,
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

type PaymentStatus =
    | "PENDING"
    | "PARTIALLY_PAID"
    | "PAID"
    | "FAILED"
    | "REFUNDED";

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

interface IOrderStatusHistory {
    status: OrderStatus;
    note: string;
    changedAt: string;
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
    codAdvanceAmount?: number;
    codRemainingAmount?: number;
    onlinePaidAmount?: number;
    createdAt: string;
    expectedDeliveryDate?: string | null;
    shippedAt?: string | null;
    deliveredAt?: string | null;
    courierName?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    statusHistory?: IOrderStatusHistory[];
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

const DELIVERY_STEPS: {
    status: OrderStatus;
    label: string;
    description: string;
    icon: React.ReactNode;
}[] = [
    {
        status: "PENDING",
        label: "Order placed",
        description: "Your order has been received.",
        icon: <FiPackage />,
    },
    {
        status: "CONFIRMED",
        label: "Order confirmed",
        description: "Your order has been confirmed.",
        icon: <FiCheckCircle />,
    },
    {
        status: "PROCESSING",
        label: "Processing",
        description: "Your items are being prepared.",
        icon: <FiClock />,
    },
    {
        status: "SHIPPED",
        label: "Shipped",
        description: "Your order is on its way.",
        icon: <FiTruck />,
    },
    {
        status: "DELIVERED",
        label: "Delivered",
        description: "Your order has reached you.",
        icon: <FiMapPin />,
    },
    {
        status: "COMPLETED",
        label: "Completed",
        description: "Your order is complete.",
        icon: <FiCheckCircle />,
    },
];

const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount || 0);

const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });

const formatDateTime = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });

const getExpectedDeliveryDate = (createdAt: string) => {
    const deliveryDate = new Date(createdAt);
    deliveryDate.setDate(deliveryDate.getDate() + 7);
    return deliveryDate;
};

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
        PARTIALLY_PAID: "bg-amber-50 text-amber-700",
        FAILED: "bg-red-50 text-red-700",
        REFUNDED: "bg-orange-50 text-orange-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
};

const canCancel = (status: OrderStatus) =>
    ["PENDING", "CONFIRMED", "PROCESSING"].includes(status);

const getPayableAmount = (order: IOrder) =>
    Math.max(
        0,
        order.totalAmount - Number(order.walletMoneyUsed || 0)
    );

const getStatusIndex = (status: OrderStatus) =>
    DELIVERY_STEPS.findIndex((step) => step.status === status);

const getStatusHistoryEntry = (
    order: IOrder,
    status: OrderStatus
) => order.statusHistory?.find((entry) => entry.status === status);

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

            const fetchedOrders: IOrder[] = response.data.data || [];

            setOrders(fetchedOrders);
            setPagination(response.data.pagination);

            setSelectedOrder((previous) => {
                if (!previous) return null;

                return (
                    fetchedOrders.find(
                        (order) => order._id === previous._id
                    ) || previous
                );
            });
        } catch (err) {
            setError(
                axios.isAxiosError(err)
                    ? err.response?.data?.message ||
                          "Unable to load your orders. Please try again."
                    : "Unable to load your orders."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [page, selectedStatus]);

    useEffect(() => {
        void fetchOrders();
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
        } catch (err) {
            alert(
                axios.isAxiosError(err)
                    ? err.response?.data?.message ||
                          "Unable to cancel this order."
                    : "Unable to cancel this order."
            );
        } finally {
            setCancelling(false);
        }
    };

    const totalItems = (order: IOrder) =>
        order.items.reduce(
            (sum, item) => sum + item.quantity,
            0
        );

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

    const renderDeliveryTimeline = (order: IOrder) => {
        const currentIndex = getStatusIndex(order.orderStatus);
        const isCancelled = order.orderStatus === "CANCELLED";
        const isReturned = order.orderStatus === "RETURNED";

        if (isCancelled || isReturned) {
            const terminalEntry = getStatusHistoryEntry(
                order,
                order.orderStatus
            );

            return (
                <div className="border border-black/10 bg-[#fafaf8] p-5">
                    <div className="flex items-start gap-4">
                        <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center ${
                                isCancelled
                                    ? "bg-red-50 text-red-600"
                                    : "bg-orange-50 text-orange-600"
                            }`}
                        >
                            <FiXCircle className="text-xl" />
                        </div>

                        <div>
                            <p className="text-sm font-bold">
                                {isCancelled
                                    ? "Order cancelled"
                                    : "Order returned"}
                            </p>

                            <p className="mt-1 text-xs leading-5 text-gray-500">
                                {terminalEntry?.note ||
                                    (isCancelled
                                        ? "This order has been cancelled."
                                        : "This order has been returned.")}
                            </p>

                            {terminalEntry?.changedAt && (
                                <p className="mt-2 text-[10px] text-gray-400">
                                    {formatDateTime(terminalEntry.changedAt)}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="border border-black/10 bg-[#fafaf8] p-5 sm:p-6">
                <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">
                            Delivery progress
                        </p>

                        <h4 className="mt-2 text-lg font-semibold">
                            {DELIVERY_STEPS[currentIndex]?.label ||
                                "Order placed"}
                        </h4>
                    </div>

                    <span
                        className={`w-fit px-3 py-2 text-[10px] font-bold uppercase tracking-wider ${statusStyle(order.orderStatus)}`}
                    >
                        {order.orderStatus.replace("_", " ")}
                    </span>
                </div>

                <div className="relative">
                    {DELIVERY_STEPS.map((step, index) => {
                        const historyEntry = getStatusHistoryEntry(
                            order,
                            step.status
                        );

                        const isCompleted =
                            currentIndex >= index && currentIndex !== -1;

                        const isCurrent = currentIndex === index;

                        const eventDate =
                            historyEntry?.changedAt ||
                            (index === 0 ? order.createdAt : null);

                        return (
                            <div
                                key={step.status}
                                className="relative flex gap-4 pb-7 last:pb-0"
                            >
                                {index !== DELIVERY_STEPS.length - 1 && (
                                    <div
                                        className={`absolute left-[17px] top-9 h-full w-[2px] ${
                                            isCompleted && currentIndex > index
                                                ? "bg-[#171714]"
                                                : "bg-gray-200"
                                        }`}
                                    />
                                )}

                                <div
                                    className={`relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                                        isCompleted
                                            ? "border-[#171714] bg-[#171714] text-white"
                                            : "border-gray-200 bg-white text-gray-300"
                                    }`}
                                >
                                    {step.icon}
                                </div>

                                <div className="min-w-0 flex-1 pt-1">
                                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                                        <p
                                            className={`text-xs font-bold ${
                                                isCompleted
                                                    ? "text-[#171714]"
                                                    : "text-gray-400"
                                            }`}
                                        >
                                            {step.label}

                                            {isCurrent && (
                                                <span className="ml-2 text-[9px] font-bold uppercase tracking-wider text-emerald-600">
                                                    Current
                                                </span>
                                            )}
                                        </p>

                                        {eventDate && (
                                            <span className="text-[10px] text-gray-400">
                                                {formatDateTime(eventDate)}
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-1 text-[11px] leading-5 text-gray-400">
                                        {historyEntry?.note || step.description}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <main className="min-h-screen bg-[#fafaf8] px-4 py-10 text-[#171714] sm:px-6 lg:px-10">
            <div className="mx-auto max-w-6xl">
                <header className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-3 text-[10px] font-bold uppercase tracking-[3px] text-gray-400">
                            A7 FASHION / ACCOUNT
                        </p>

                        <h1 className="text-4xl font-semibold tracking-[-2px] sm:text-5xl">
                            My Orders<span className="text-gray-300">.</span>
                        </h1>

                        <p className="mt-3 text-sm text-gray-500">
                            Track your orders and manage your purchases.
                        </p>
                    </div>

                    <button
                        onClick={() => void fetchOrders(true)}
                        disabled={refreshing}
                        className="flex items-center justify-center gap-2 border border-black/10 bg-white px-5 py-3 text-xs font-bold transition hover:border-black disabled:opacity-50"
                    >
                        <FiRefreshCw
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh orders
                    </button>
                </header>

                <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="border border-black/10 bg-white p-5">
                        <FiPackage className="mb-5 text-xl text-gray-400" />

                        <p className="text-3xl font-semibold">
                            {pagination.totalOrders}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                            Total orders
                        </p>
                    </div>

                    <div className="border border-black/10 bg-white p-5">
                        <FiClock className="mb-5 text-xl text-gray-400" />

                        <p className="text-3xl font-semibold">
                            {orders.filter((order) =>
                                [
                                    "PENDING",
                                    "CONFIRMED",
                                    "PROCESSING",
                                    "SHIPPED",
                                ].includes(order.orderStatus)
                            ).length}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                            Active on this page
                        </p>
                    </div>

                    <div className="col-span-2 border border-black/10 bg-white p-5 sm:col-span-1">
                        <FiCheckCircle className="mb-5 text-xl text-gray-400" />

                        <p className="text-3xl font-semibold">
                            {orders.filter((order) =>
                                ["DELIVERED", "COMPLETED"].includes(
                                    order.orderStatus
                                )
                            ).length}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                            Completed on this page
                        </p>
                    </div>
                </div>

                <div className="mb-7 flex items-center gap-2 overflow-x-auto pb-3">
                    {STATUSES.map((status) => (
                        <button
                            key={status}
                            onClick={() => {
                                setSelectedStatus(status);
                                setPage(1);
                                setSelectedOrder(null);
                            }}
                            className={`shrink-0 px-4 py-3 text-[10px] font-bold uppercase tracking-wider transition ${
                                selectedStatus === status
                                    ? "bg-[#171714] text-white"
                                    : "border border-black/10 bg-white text-gray-500 hover:border-black hover:text-black"
                            }`}
                        >
                            {status === "ALL"
                                ? "All orders"
                                : status.replace("_", " ")}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="flex min-h-[350px] items-center justify-center">
                        <div className="h-9 w-9 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
                    </div>
                ) : error ? (
                    <div className="border border-black/10 bg-white px-5 py-16 text-center">
                        <FiXCircle className="mx-auto mb-4 text-3xl text-red-400" />

                        <p className="text-sm font-semibold">{error}</p>

                        <button
                            onClick={() => void fetchOrders(true)}
                            className="mt-5 bg-[#171714] px-6 py-3 text-xs font-bold text-white"
                        >
                            Try again
                        </button>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="border border-black/10 bg-white px-5 py-20 text-center">
                        <FiPackage className="mx-auto mb-5 text-4xl text-gray-300" />

                        <h2 className="text-xl font-semibold">
                            No orders found.
                        </h2>

                        <p className="mt-2 text-sm text-gray-400">
                            Your purchases will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {orders.map((order) => {
                            const payable = getPayableAmount(order);
                            const walletUsed = Number(
                                order.walletMoneyUsed || 0
                            );

                            return (
                                <article
                                    key={order._id}
                                    className="overflow-hidden border border-black/10 bg-white transition hover:border-black/30"
                                >
                                    <div className="flex flex-col justify-between gap-4 border-b border-black/10 p-5 sm:flex-row sm:items-center sm:px-6">
                                        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:gap-10">
                                            <div>
                                                <p className="text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                                    Order ID
                                                </p>

                                                <p className="mt-1 text-sm font-semibold">
                                                    #{order._id.slice(-8).toUpperCase()}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                                    Order date
                                                </p>

                                                <p className="mt-1 text-sm font-medium">
                                                    {formatDate(order.createdAt)}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                                    Items
                                                </p>

                                                <p className="mt-1 text-sm font-medium">
                                                    {totalItems(order)} item(s)
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`flex w-fit items-center gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-wider ${statusStyle(order.orderStatus)}`}
                                        >
                                            {getStatusIcon(order.orderStatus)}
                                            {order.orderStatus}
                                        </span>
                                    </div>

                                    <div className="flex flex-col justify-between gap-6 p-5 sm:flex-row sm:items-center sm:px-6">
                                        <div className="flex min-w-0 items-center gap-4">
                                            <div className="flex -space-x-3">
                                                {order.items.slice(0, 3).map(
                                                    (item, index) => (
                                                        <img
                                                            key={`${item.productId}-${index}`}
                                                            src={item.image}
                                                            alt={item.name}
                                                            className="h-16 w-16 border-2 border-white bg-gray-100 object-cover"
                                                        />
                                                    )
                                                )}

                                                {order.items.length > 3 && (
                                                    <div className="flex h-16 w-16 items-center justify-center border-2 border-white bg-gray-100 text-xs font-bold">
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

                                                <p className="mt-1 text-[10px] text-gray-400">
                                                    {order.paymentMethod} · {order.paymentStatus.replace("_", " ")}
                                                </p>

                                                <p className="mt-2 text-lg font-bold">
                                                    {formatPrice(payable)}
                                                </p>

                                                <p className="mt-1 text-[10px] text-gray-400">
                                                    Total after wallet deduction
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                setSelectedOrder(order);
                                                setCancelReason("");
                                            }}
                                            className="flex shrink-0 items-center justify-center gap-2 bg-[#171714] px-5 py-3 text-xs font-bold text-white transition hover:bg-gray-700"
                                        >
                                            <FiEye />
                                            View details
                                            <FiArrowRight />
                                        </button>
                                    </div>

                                    {walletUsed > 0 && (
                                        <div className="flex items-center justify-between gap-3 border-t border-black/5 bg-[#fafaf8] px-5 py-3 sm:px-6">
                                            <span className="flex items-center gap-2 text-xs text-gray-500">
                                                <FiCreditCard />
                                                Wallet applied
                                            </span>

                                            <span className="text-xs font-bold text-emerald-700">
                                                -{formatPrice(walletUsed)}
                                            </span>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}

                {!loading && !error && orders.length > 0 && (
                    <div className="mt-7 flex items-center justify-between border border-black/10 bg-white p-4">
                        <p className="text-xs text-gray-400">
                            Page {pagination.currentPage} of{" "}
                            {Math.max(1, pagination.totalPages)}
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                disabled={!pagination.hasPrevPage}
                                onClick={() =>
                                    setPage((previous) => previous - 1)
                                }
                                className="border border-black/10 p-3 transition hover:border-black disabled:opacity-30"
                            >
                                <FiChevronLeft />
                            </button>

                            <button
                                disabled={!pagination.hasNextPage}
                                onClick={() =>
                                    setPage((previous) => previous + 1)
                                }
                                className="border border-black/10 p-3 transition hover:border-black disabled:opacity-30"
                            >
                                <FiChevronRight />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {selectedOrder && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-white shadow-2xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/10 bg-white px-5 py-5 sm:px-7">
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-[2px] text-gray-400">
                                    A7 FASHION / ORDER DETAILS
                                </p>

                                <h2 className="mt-2 text-sm font-bold">
                                    #{selectedOrder._id.toUpperCase()}
                                </h2>
                            </div>

                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="bg-gray-100 p-2.5 transition hover:bg-gray-200"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="space-y-8 p-5 sm:p-7">
                            <section>
                                <div className="mb-4 flex items-center justify-between">
                                    <h3 className="text-sm font-bold">
                                        Ordered products
                                    </h3>

                                    <span className="text-[10px] text-gray-400">
                                        {totalItems(selectedOrder)} items
                                    </span>
                                </div>

                                <div className="space-y-5">
                                    {selectedOrder.items.map(
                                        (item, index) => (
                                            <div
                                                key={`${item.productId}-${index}`}
                                                className="flex gap-4"
                                            >
                                                <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    className="h-24 w-20 shrink-0 bg-gray-100 object-cover"
                                                />

                                                <div className="min-w-0 flex-1 py-1">
                                                    <p className="text-sm font-semibold">
                                                        {item.name}
                                                    </p>

                                                    <p className="mt-2 text-xs text-gray-400">
                                                        Size: {item.size}
                                                    </p>

                                                    <p className="mt-1 text-xs text-gray-400">
                                                        Quantity: {item.quantity}
                                                    </p>

                                                    <p className="mt-3 text-sm font-bold">
                                                        {formatPrice(
                                                            item.price * item.quantity
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            </section>

                            <section className="border-t border-black/10 pt-7">
                                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold">
                                    <FiMapPin className="text-gray-400" />
                                    Delivery address
                                </h3>

                                <div className="bg-[#fafaf8] p-5 text-xs leading-7 text-gray-600">
                                    <p className="font-bold text-[#171714]">
                                        {selectedOrder.shippingAddress.fullName}
                                    </p>

                                    <p>
                                        {selectedOrder.shippingAddress.address}
                                    </p>

                                    {selectedOrder.shippingAddress.addressLine2 && (
                                        <p>
                                            {selectedOrder.shippingAddress.addressLine2}
                                        </p>
                                    )}

                                    {selectedOrder.shippingAddress.landmark && (
                                        <p>
                                            Landmark:{" "}
                                            {selectedOrder.shippingAddress.landmark}
                                        </p>
                                    )}

                                    <p>
                                        {selectedOrder.shippingAddress.city},{" "}
                                        {selectedOrder.shippingAddress.state} -{" "}
                                        {selectedOrder.shippingAddress.postalCode}
                                    </p>

                                    <p>
                                        {selectedOrder.shippingAddress.country}
                                    </p>

                                    <p>
                                        Phone:{" "}
                                        {selectedOrder.shippingAddress.phoneNumber}
                                    </p>
                                </div>
                            </section>

                            <section className="border-t border-black/10 pt-7">
                                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold">
                                    <FiCreditCard className="text-gray-400" />
                                    Payment breakdown
                                </h3>

                                <div className="space-y-4 border border-black/10 bg-[#fafaf8] p-5">
                                    <PriceRow
                                        label="Subtotal"
                                        value={selectedOrder.subtotal}
                                    />

                                    {selectedOrder.discount > 0 && (
                                        <PriceRow
                                            label="Coupon discount"
                                            value={-selectedOrder.discount}
                                        />
                                    )}

                                    <PriceRow
                                        label="Shipping fee"
                                        value={selectedOrder.shippingFee}
                                    />

                                    {Number(selectedOrder.walletMoneyUsed) > 0 && (
                                        <PriceRow
                                            label="Wallet used"
                                            value={-Number(
                                                selectedOrder.walletMoneyUsed
                                            )}
                                        />
                                    )}

                                    <div className="border-t border-black/10 pt-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-xs font-semibold">
                                                Original order total
                                            </span>

                                            <span className="text-sm font-bold">
                                                {formatPrice(
                                                    selectedOrder.totalAmount
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-xs font-bold">
                                            Total payable after wallet
                                        </span>

                                        <span className="text-xl font-bold">
                                            {formatPrice(
                                                getPayableAmount(selectedOrder)
                                            )}
                                        </span>
                                    </div>

                                    <div className="border-t border-black/10 pt-4">
                                        <p className="mb-3 text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                            Payment details
                                        </p>

                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-xs text-gray-500">
                                                Payment method
                                            </span>

                                            <span className="text-xs font-bold">
                                                {selectedOrder.paymentMethod}
                                            </span>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between gap-3">
                                            <span className="text-xs text-gray-500">
                                                Payment status
                                            </span>

                                            <span
                                                className={`px-2.5 py-1 text-[9px] font-bold uppercase ${statusStyle(selectedOrder.paymentStatus)}`}
                                            >
                                                {selectedOrder.paymentStatus.replace(
                                                    "_",
                                                    " "
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    {selectedOrder.paymentMethod === "COD" && (
                                        <div className="border-t border-black/10 pt-4">
                                            <p className="mb-3 text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                                Cash on delivery
                                            </p>

                                            <PriceRow
                                                label="Advance paid online"
                                                value={Number(
                                                    selectedOrder.codAdvanceAmount || 0
                                                )}
                                            />

                                            <PriceRow
                                                label="Remaining on delivery"
                                                value={Number(
                                                    selectedOrder.codRemainingAmount || 0
                                                )}
                                            />
                                        </div>
                                    )}

                                    {selectedOrder.paymentMethod === "ONLINE" && (
                                        <div className="border-t border-black/10 pt-4">
                                            <PriceRow
                                                label="Paid online"
                                                value={Number(
                                                    selectedOrder.onlinePaidAmount || 0
                                                )}
                                            />
                                        </div>
                                    )}

                                    {selectedOrder.couponCode && (
                                        <div className="border-t border-black/10 pt-4">
                                            <p className="text-xs text-gray-500">
                                                Coupon applied:{" "}
                                                <strong className="text-[#171714]">
                                                    {selectedOrder.couponCode}
                                                </strong>
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </section>

                            <section className="border-t border-black/10 pt-7">
                                <div className="mb-5">
                                    <h3 className="flex items-center gap-2 text-sm font-bold">
                                        <FiTruck className="text-gray-400" />
                                        Delivery tracking
                                    </h3>

                                    <p className="mt-2 text-xs text-gray-400">
                                        Follow the progress of your order.
                                    </p>
                                </div>

                                {!["DELIVERED", "COMPLETED", "CANCELLED", "RETURNED"].includes(
                                    selectedOrder.orderStatus
                                ) && (
                                    <div className="mb-5 flex items-center gap-3 border border-emerald-100 bg-emerald-50 p-4">
                                        <FiCalendar className="shrink-0 text-lg text-emerald-700" />

                                        <div>
                                            <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                                                Expected delivery
                                            </p>

                                            <p className="mt-1 text-sm font-bold text-emerald-900">
                                                {formatDate(
                                                    selectedOrder.expectedDeliveryDate ||
                                                        getExpectedDeliveryDate(
                                                            selectedOrder.createdAt
                                                        )
                                                )}
                                            </p>

                                            <p className="mt-1 text-[10px] text-emerald-700">
                                                Estimated within 7 days of placing your order.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {renderDeliveryTimeline(selectedOrder)}

                                {["SHIPPED", "DELIVERED", "COMPLETED"].includes(
                                    selectedOrder.orderStatus
                                ) && (
                                    <div className="mt-5 border border-black/10 p-5">
                                        <p className="mb-4 text-[9px] font-bold uppercase tracking-[1.5px] text-gray-400">
                                            Shipment information
                                        </p>

                                        {selectedOrder.courierName && (
                                            <div className="mb-4 flex items-center justify-between gap-4">
                                                <span className="text-xs text-gray-500">
                                                    Courier
                                                </span>

                                                <span className="text-xs font-bold">
                                                    {selectedOrder.courierName}
                                                </span>
                                            </div>
                                        )}

                                        {selectedOrder.trackingNumber && (
                                            <div className="flex items-center justify-between gap-4">
                                                <span className="text-xs text-gray-500">
                                                    Tracking number
                                                </span>

                                                <span className="flex items-center gap-2 text-xs font-bold">
                                                    {selectedOrder.trackingNumber}

                                                    <button
                                                        type="button"
                                                        title="Copy tracking number"
                                                        onClick={() => {
                                                            void navigator.clipboard.writeText(
                                                                selectedOrder.trackingNumber || ""
                                                            );
                                                        }}
                                                        className="text-gray-400 transition hover:text-black"
                                                    >
                                                        <FiClipboard />
                                                    </button>
                                                </span>
                                            </div>
                                        )}

                                        {selectedOrder.shippedAt && (
                                            <div className="mt-4 flex items-center justify-between gap-4">
                                                <span className="text-xs text-gray-500">
                                                    Shipped on
                                                </span>

                                                <span className="text-xs font-bold">
                                                    {formatDate(
                                                        selectedOrder.shippedAt
                                                    )}
                                                </span>
                                            </div>
                                        )}

                                        {selectedOrder.deliveredAt && (
                                            <div className="mt-4 flex items-center justify-between gap-4">
                                                <span className="text-xs text-gray-500">
                                                    Delivered on
                                                </span>

                                                <span className="text-xs font-bold">
                                                    {formatDate(
                                                        selectedOrder.deliveredAt
                                                    )}
                                                </span>
                                            </div>
                                        )}

                                        {selectedOrder.trackingUrl && (
                                            <a
                                                href={selectedOrder.trackingUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-5 flex w-full items-center justify-center gap-2 bg-[#171714] px-5 py-4 text-xs font-bold text-white transition hover:bg-gray-700"
                                            >
                                                Track your package
                                                <FiExternalLink />
                                            </a>
                                        )}

                                        {!selectedOrder.trackingNumber &&
                                            !selectedOrder.trackingUrl && (
                                                <p className="mt-4 text-xs text-gray-400">
                                                    Shipment tracking details are not available yet.
                                                </p>
                                            )}
                                    </div>
                                )}
                            </section>

                            {selectedOrder.statusHistory &&
                                selectedOrder.statusHistory.length > 0 && (
                                    <section className="border-t border-black/10 pt-7">
                                        <h3 className="mb-5 text-sm font-bold">
                                            Status history
                                        </h3>

                                        <div className="space-y-4">
                                            {[...selectedOrder.statusHistory]
                                                .sort(
                                                    (a, b) =>
                                                        new Date(b.changedAt).getTime() -
                                                        new Date(a.changedAt).getTime()
                                                )
                                                .map((entry, index) => (
                                                    <div
                                                        key={`${entry.status}-${entry.changedAt}-${index}`}
                                                        className="flex gap-3"
                                                    >
                                                        <div
                                                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center ${statusStyle(entry.status)}`}
                                                        >
                                                            {getStatusIcon(entry.status)}
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex flex-col justify-between gap-1 sm:flex-row">
                                                                <p className="text-xs font-bold">
                                                                    {entry.status.replace(
                                                                        "_",
                                                                        " "
                                                                    )}
                                                                </p>

                                                                <p className="text-[10px] text-gray-400">
                                                                    {formatDateTime(
                                                                        entry.changedAt
                                                                    )}
                                                                </p>
                                                            </div>

                                                            {entry.note && (
                                                                <p className="mt-1 text-xs leading-5 text-gray-500">
                                                                    {entry.note}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    </section>
                                )}

                            <section className="border-t border-black/10 pt-7">
                                <h3 className="mb-4 text-sm font-bold">
                                    Order information
                                </h3>

                                <div className="flex items-center gap-4 bg-[#fafaf8] p-5">
                                    <div
                                        className={`flex h-11 w-11 items-center justify-center ${statusStyle(selectedOrder.orderStatus)}`}
                                    >
                                        {getStatusIcon(selectedOrder.orderStatus)}
                                    </div>

                                    <div>
                                        <p className="text-sm font-bold">
                                            {selectedOrder.orderStatus}
                                        </p>

                                        <p className="mt-1 flex items-center gap-1.5 text-[10px] text-gray-400">
                                            <FiCalendar />
                                            Ordered on{" "}
                                            {formatDate(selectedOrder.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {canCancel(selectedOrder.orderStatus) && (
                                <section className="border-t border-black/10 pt-7">
                                    <h3 className="text-sm font-bold text-red-600">
                                        Cancel order
                                    </h3>

                                    <p className="mt-2 text-xs leading-5 text-gray-400">
                                        You can request cancellation before your order is shipped.
                                    </p>

                                    <textarea
                                        value={cancelReason}
                                        onChange={(event) =>
                                            setCancelReason(event.target.value)
                                        }
                                        placeholder="Tell us why you want to cancel..."
                                        rows={3}
                                        className="mt-4 w-full resize-none border border-black/10 p-4 text-sm outline-none transition focus:border-black"
                                    />

                                    <button
                                        onClick={() =>
                                            void handleCancelOrder()
                                        }
                                        disabled={
                                            cancelling ||
                                            cancelReason.trim().length < 5
                                        }
                                        className="mt-3 flex w-full items-center justify-center gap-2 bg-red-600 px-4 py-4 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        {cancelling
                                            ? "Cancelling..."
                                            : "Cancel this order"}
                                    </button>
                                </section>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </main>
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
        <div className="flex justify-between gap-4 text-xs">
            <span className="text-gray-500">{label}</span>

            <span
                className={
                    value < 0
                        ? "font-semibold text-emerald-700"
                        : "font-semibold text-[#171714]"
                }
            >
                {value < 0 ? "-" : ""}
                {formatPrice(Math.abs(value))}
            </span>
        </div>
    );
}