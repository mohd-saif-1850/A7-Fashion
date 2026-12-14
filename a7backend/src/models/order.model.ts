import mongoose, { Schema, Types, Model } from "mongoose";

interface IOrderItem {
    productId: Types.ObjectId;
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

interface IOrderReward {
    userId: Types.ObjectId;
    type:
        | "first_order"
        | "purchase_reward"
        | "referral_reward"
        | "shopping_reward";
    amount: number;
}

export interface IOrder extends mongoose.Document {
    userId: Types.ObjectId;
    items: IOrderItem[];
    shippingAddress: IShippingAddress;
    subtotal: number;
    discount: number;
    shippingFee: number;
    totalAmount: number;
    paymentMethod: "COD" | "ONLINE" | "WALLET";
    paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
    orderStatus:
        | "PENDING"
        | "CONFIRMED"
        | "PROCESSING"
        | "SHIPPED"
        | "DELIVERED"
        | "COMPLETED"
        | "CANCELLED"
        | "RETURNED";
    rewards: IOrderReward[];
    rewardsProcessed: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        items: [
            {
                productId: {
                    type: Schema.Types.ObjectId,
                    ref: "Product",
                    required: true,
                },
                name: {
                    type: String,
                    required: true,
                },
                slug: {
                    type: String,
                    required: true,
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
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1,
                },
            },
        ],

        shippingAddress: {
            fullName: {
                type: String,
                required: true,
            },
            phoneNumber: {
                type: String,
                required: true,
            },
            address: {
                type: String,
                required: true,
            },
            addressLine2: String,
            landmark: String,
            city: {
                type: String,
                required: true,
            },
            state: {
                type: String,
                required: true,
            },
            postalCode: {
                type: String,
                required: true,
            },
            country: {
                type: String,
                required: true,
            },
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

        paymentMethod: {
            type: String,
            enum: ["COD", "ONLINE", "WALLET"],
            required: true,
        },

        paymentStatus: {
            type: String,
            enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
            default: "PENDING",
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
        },

        rewards: [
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
        ],

        rewardsProcessed: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

const Order: Model<IOrder> =
    (mongoose.models.Order as Model<IOrder>) ||
    mongoose.model<IOrder>("Order", orderSchema);

export default Order;