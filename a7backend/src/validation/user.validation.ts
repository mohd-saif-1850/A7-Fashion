import { z } from "zod";

export const emailValidator = z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Invalid email address")
    .transform((email) => email.toLowerCase());

export const phoneNumberValidator = z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(/^\+?[1-9]\d{7,14}$/, "Invalid phone number");

export const addressValidator = z
    .string()
    .trim()
    .min(5, "Address must be at least 5 characters")
    .max(300, "Address must not exceed 300 characters")
    .refine(
        (address) => /[a-zA-Z]/.test(address),
        "Address must contain a valid street or locality name"
    );

export const emailPhoneValidator = z.object({
    email: emailValidator,
    phoneNumber: phoneNumberValidator,
});

export const shippingAddressValidator = z.object({
    fullName: z.string().trim().min(2).max(100),
    phoneNumber: phoneNumberValidator,
    address: addressValidator,
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().regex(/^\d{6}$/, "Invalid Indian PIN code"),
    country: z.string().trim().min(2).max(100),
});

export const loginAccountValidator = z.object({
    email: emailValidator,
    phoneNumber: phoneNumberValidator,
});

export const verifyOTPValidator = z.object({
    email: emailValidator,
    phoneNumber: phoneNumberValidator,
    otp: z.string().trim().regex(/^\d{6}$/, "Invalid verification code"),
});

export const updateUserDetailsValidator = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(30, "Name must not exceed 30 characters").optional(),
    phoneNumber: phoneNumberValidator.optional(),
}).strict().refine(
    (data) => Object.keys(data).length > 0,
    {
        message: "At least one field is required.",
    }
);

export type UpdateUserDetailsInput = z.infer<typeof updateUserDetailsValidator>;

export type LoginAccountInput = z.infer<typeof loginAccountValidator>;
export type VerifyOTPInput = z.infer<typeof verifyOTPValidator>;

export type EmailInput = z.infer<typeof emailValidator>;
export type PhoneNumberInput = z.infer<typeof phoneNumberValidator>;
export type AddressInput = z.infer<typeof addressValidator>;
export type EmailPhoneInput = z.infer<typeof emailPhoneValidator>;
export type ShippingAddressInput = z.infer<typeof shippingAddressValidator>;