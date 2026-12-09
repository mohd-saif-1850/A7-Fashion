import { Resend } from "resend";

interface SendEmailOptions {
    email: string;
    subject: string;
    layout: string;
}

interface SendEmailResult {
    success: boolean;
    provider: "resend" | null;
    data?: {
        id: string;
    };
    error?: string;
}

const sendEmail = async ({
    email,
    subject,
    layout,
}: SendEmailOptions): Promise<SendEmailResult> => {
    try {
        // Validate input
        if (!email || !subject || !layout) {
            throw new Error("Email, subject, and layout are required.");
        }

        // Get environment variables
        const apiKey = process.env.RESEND_EMAIL_API;
        const fromEmail = process.env.RESEND_FROM_EMAIL;

        if (!apiKey) {
            throw new Error("RESEND_EMAIL_API is missing.");
        }

        if (!fromEmail) {
            throw new Error("RESEND_FROM_EMAIL is missing.");
        }

        // Initialize Resend
        const resend = new Resend(apiKey);

        // Send email
        const { data, error } = await resend.emails.send({
            from: fromEmail,
            to: [email],
            subject,
            html: layout,
        });

        // Handle Resend API error
        if (error) {
            console.error("Resend API error:", error);

            return {
                success: false,
                provider: "resend",
                error: error.message,
            };
        }

        // Ensure Resend returned an email ID
        if (!data?.id) {
            return {
                success: false,
                provider: "resend",
                error: "Resend did not return an email ID.",
            };
        }

        // Successful API submission
        return {
            success: true,
            provider: "resend",
            data: {
                id: data.id,
            },
        };

    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : "An unknown email error occurred.";

        console.error("Send email service error:", message);

        return {
            success: false,
            provider: null,
            error: message,
        };
    }
};

export default sendEmail;