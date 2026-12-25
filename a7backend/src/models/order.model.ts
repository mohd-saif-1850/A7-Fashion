import mongoose, { Schema, Types, Model } from "mongoose";

export interface IOrderItem {
    productId: Types.ObjectId;
    name: string;
    slug: string;
    image: string;
    price: number;
    originalPrice: number;
    size: string;
    quantity: number;
}

export interface IShippingAddress {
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

export interface IOrderReward {
    userId: Types.ObjectId;
    type:
        | "first_order"
        | "purchase_reward"
        | "referral_reward"
        | "shopping_reward";
    amount: number;
}

export type PaymentMethod = "COD" | "ONLINE" | "WALLET";

export type PaymentStatus =
    | "PENDING"
    | "PARTIALLY_PAID"
    | "PAID"
    | "FAILED"
    | "REFUNDED";

export type OrderStatus =
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "COMPLETED"
    | "CANCELLED"
    | "RETURNED";

export interface IOrder extends mongoose.Document {
    userId: Types.ObjectId;
    items: IOrderItem[];
    shippingAddress: IShippingAddress;

    subtotal: number;
    discount: number;
    shippingFee: number;
    totalAmount: number;

    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;

    razorpayOrderId: string | null;
    razorpayPaymentId: string | null;

    onlinePaidAmount: number;
    codAdvanceAmount: number;
    codRemainingAmount: number;

    walletMoneyUsed: number;

    orderStatus: OrderStatus;

    rewards: IOrderReward[];
    rewardsProcessed: boolean;

    couponCode: string | null;

    createdAt: Date;
    updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
    {
        productId: {
            type: Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        slug: {
            type: String,
            required: true,
            trim: true,
        },
        image: {
            type: String,
            required: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        originalPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        size: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Quantity must be an integer",
            },
        },
    },
    {
        _id: false,
    }
);

const shippingAddressSchema = new Schema<IShippingAddress>(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
        },
        phoneNumber: {
            type: String,
            required: true,
            trim: true,
        },
        address: {
            type: String,
            required: true,
            trim: true,
        },
        addressLine2: {
            type: String,
            trim: true,
            default: "",
        },
        landmark: {
            type: String,
            trim: true,
            default: "",
        },
        city: {
            type: String,
            required: true,
            trim: true,
        },
        state: {
            type: String,
            required: true,
            trim: true,
        },
        postalCode: {
            type: String,
            required: true,
            trim: true,
        },
        country: {
            type: String,
            required: true,
            trim: true,
            default: "India",
        },
    },
    {
        _id: false,
    }
);

const orderRewardSchema = new Schema<IOrderReward>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        type: {
            type: String,
            enum: [
                "first_order",
                "purchase_reward",
                "referral_reward",
                "shopping_reward",
            ],
            required: true,
        },
        amount: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    {
        _id: false,
    }
);

const orderSchema = new Schema<IOrder>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        items: {
            type: [orderItemSchema],
            required: true,
            validate: {
                validator: (items: IOrderItem[]) => items.length > 0,
                message: "An order must contain at least one item",
            },
        },

        shippingAddress: {
            type: shippingAddressSchema,
            required: true,
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },

        discount: {
            type: Number,
            default: 0,
            min: 0,
        },

        shippingFee: {
            type: Number,
            default: 0,
            min: 0,
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },

        couponCode: {
            type: String,
            default: null,
            trim: true,
            uppercase: true,
        },

        walletMoneyUsed: {
            type: Number,
            default: 0,
            min: 0,
        },

        paymentMethod: {
            type: String,
            enum: ["COD", "ONLINE", "WALLET"],
            default: "COD",
            required: true,
        },

        paymentStatus: {
            type: String,
            enum: [
                "PENDING",
                "PARTIALLY_PAID",
                "PAID",
                "FAILED",
                "REFUNDED",
            ],
            default: "PENDING",
            required: true,
        },

        razorpayOrderId: {
            type: String,
            default: null,
            trim: true,
        },

        razorpayPaymentId: {
            type: String,
            default: null,
            trim: true,
        },

        onlinePaidAmount: {
            type: Number,
            default: 0,
            min: 0,
        },

        codAdvanceAmount: {
            type: Number,
            default: 0,
            min: 0,
        },

        codRemainingAmount: {
            type: Number,
            default: 0,
            min: 0,
        },

        orderStatus: {
            type: String,
            enum: [
                "PENDING",
                "CONFIRMED",
                "PROCESSING",
                "SHIPPED",
                "DELIVERED",
                "COMPLETED",
                "CANCELLED",
                "RETURNED",
            ],
            default: "PENDING",
            required: true,
        },

        rewards: {
            type: [orderRewardSchema],
            default: [],
        },

        rewardsProcessed: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });
orderSchema.index({ couponCode: 1, userId: 1 });
orderSchema.index({ "items.productId": 1 });

orderSchema.index(
    { razorpayOrderId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            razorpayOrderId: { $type: "string" },
        },
    }
);

orderSchema.index(
    { razorpayPaymentId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            razorpayPaymentId: { $type: "string" },
        },
    }
);

const Order: Model<IOrder> =
    (mongoose.models.Order as Model<IOrder>) ||
    mongoose.model<IOrder>("Order", orderSchema);

export default Order;