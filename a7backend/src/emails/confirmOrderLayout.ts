export const confirmOrderLayout = (
    customerName: string,
    orderId: string,
    totalAmount: number,
    otp: string
) => {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">

    <title>Confirm Your Order | A7 FASHION</title>

    <style>
        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            padding: 0;
            background-color: #eeeee9;
            color: #191b18;
            font-family: Arial, Helvetica, sans-serif;
        }

        table {
            border-spacing: 0;
            border-collapse: collapse;
        }

        .wrapper {
            width: 100%;
            padding: 40px 12px;
            background-color: #eeeee9;
        }

        .container {
            width: 100%;
            max-width: 540px;
            margin: 0 auto;
            background-color: #ffffff;
        }

        .header {
            padding: 36px 24px;
            text-align: center;
            background-color: #171a17;
        }

        .logo {
            display: block;
            width: 170px;
            height: auto;
            margin: 0 auto;
        }

        .header-caption {
            margin: 18px 0 0;
            color: #c3ad83;
            font-size: 9px;
            line-height: 16px;
            letter-spacing: 3px;
            text-transform: uppercase;
        }

        .content {
            padding: 44px 40px 35px;
        }

        .eyebrow {
            margin: 0 0 15px;
            color: #a1844e;
            font-size: 10px;
            line-height: 16px;
            font-weight: 700;
            letter-spacing: 2.5px;
            text-transform: uppercase;
        }

        .title {
            margin: 0 0 17px;
            color: #191b18;
            font-size: 30px;
            line-height: 1.3;
            font-weight: 500;
            letter-spacing: -0.7px;
        }

        .description {
            margin: 0;
            color: #70756e;
            font-size: 14px;
            line-height: 1.9;
        }

        .order-box {
            margin-top: 28px;
            padding: 20px;
            background-color: #faf9f6;
            border: 1px solid #eae8e1;
        }

        .order-label {
            margin: 0 0 7px;
            color: #93968e;
            font-size: 9px;
            line-height: 15px;
            font-weight: 700;
            letter-spacing: 1.8px;
            text-transform: uppercase;
        }

        .order-id {
            margin: 0;
            color: #242720;
            font-size: 15px;
            line-height: 23px;
            font-weight: 700;
            word-break: break-word;
        }

        .amount-box {
            margin-top: 12px;
            padding: 18px 20px;
            background-color: #171a17;
        }

        .amount-label {
            margin: 0 0 7px;
            color: #c3ad83;
            font-size: 9px;
            line-height: 15px;
            font-weight: 700;
            letter-spacing: 1.8px;
            text-transform: uppercase;
        }

        .amount {
            margin: 0;
            color: #ffffff;
            font-size: 25px;
            line-height: 34px;
            font-weight: 600;
        }

        .payment-label {
            margin: 8px 0 0;
            color: #c0c5bd;
            font-size: 11px;
            line-height: 18px;
        }

        .otp-section {
            margin-top: 24px;
            background-color: #f4f2ec;
            border: 1px solid #e7e2d7;
        }

        .otp-content {
            padding: 30px 18px;
            text-align: center;
        }

        .otp-label {
            margin: 0 0 18px;
            color: #888b82;
            font-size: 9px;
            line-height: 16px;
            font-weight: 700;
            letter-spacing: 2.5px;
            text-transform: uppercase;
        }

        .otp {
            margin: 0;
            color: #1b1e19;
            font-family: "Courier New", Courier, monospace;
            font-size: 36px;
            line-height: 46px;
            font-weight: 700;
            letter-spacing: 9px;
            padding-left: 9px;
            word-break: break-word;
        }

        .otp-accent {
            width: 36px;
            height: 2px;
            margin: 20px auto 0;
            background-color: #ad905d;
        }

        .expiry {
            margin: 18px 0 0;
            color: #777b72;
            font-size: 11px;
            line-height: 19px;
        }

        .expiry strong {
            color: #34382f;
        }

        .security-note {
            margin: 25px 0 0;
            padding-left: 14px;
            border-left: 2px solid #b39a6b;
            color: #777b72;
            font-size: 12px;
            line-height: 1.9;
        }

        .notice {
            margin: 18px 0 0;
            color: #92958d;
            font-size: 12px;
            line-height: 1.8;
        }

        .footer {
            padding: 0 40px 35px;
        }

        .divider {
            height: 1px;
            margin-bottom: 25px;
            background-color: #e9e7e0;
        }

        .footer-brand {
            margin: 0 0 8px;
            color: #282b25;
            font-size: 12px;
            line-height: 20px;
            font-weight: 700;
            letter-spacing: 1.2px;
        }

        .footer-text {
            margin: 0 0 15px;
            color: #92958d;
            font-size: 11px;
            line-height: 19px;
        }

        .website {
            margin: 0;
            font-size: 11px;
            line-height: 20px;
        }

        .website a {
            color: #9d8050;
            text-decoration: none;
            font-weight: 700;
            letter-spacing: 0.5px;
        }

        .legal {
            margin: 21px 0 0;
            color: #a3a69e;
            font-size: 9px;
            line-height: 1.9;
        }

        @media only screen and (max-width: 600px) {
            .wrapper {
                padding: 20px 10px;
            }

            .content {
                padding: 35px 23px 28px;
            }

            .footer {
                padding: 0 23px 28px;
            }

            .title {
                font-size: 26px;
            }

            .otp {
                font-size: 30px;
                letter-spacing: 7px;
                padding-left: 7px;
            }

            .header {
                padding: 30px 20px;
            }
        }

        @media (prefers-color-scheme: dark) {
            body,
            .wrapper {
                background-color: #111411 !important;
            }

            .container {
                background-color: #1b201c !important;
            }

            .title,
            .order-id,
            .footer-brand {
                color: #f1efe8 !important;
            }

            .description,
            .security-note {
                color: #c0c5bd !important;
            }

            .order-box {
                background-color: #232a24 !important;
                border-color: #394139 !important;
            }

            .otp-section {
                background-color: #252c26 !important;
                border-color: #3b443b !important;
            }

            .otp {
                color: #f4f1e9 !important;
            }

            .expiry strong {
                color: #e8dfca !important;
            }

            .expiry,
            .notice,
            .footer-text,
            .legal {
                color: #969d93 !important;
            }

            .divider {
                background-color: #343b34 !important;
            }

            .website a {
                color: #d4b77f !important;
            }
        }

        [data-ogsc] .wrapper {
            background-color: #111411 !important;
        }

        [data-ogsc] .container {
            background-color: #1b201c !important;
        }

        [data-ogsc] .title,
        [data-ogsc] .order-id,
        [data-ogsc] .otp,
        [data-ogsc] .footer-brand {
            color: #f1efe8 !important;
        }

        [data-ogsc] .order-box,
        [data-ogsc] .otp-section {
            background-color: #252c26 !important;
            border-color: #3b443b !important;
        }

        [data-ogsc] .website a {
            color: #d4b77f !important;
        }
    </style>
</head>

<body>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="wrapper">
        <tr>
            <td align="center">

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="container" style="max-width:540px;">

                    <tr>
                        <td class="header">
                            <img
                                src="https://res.cloudinary.com/eg3lyerj/image/upload/v1796803831/Elegant_A7_Fashion_Logo.png"
                                alt="A7 FASHION"
                                width="170"
                                class="logo"
                                style="width:170px; max-width:100%; height:auto; margin:0 auto;"
                            >

                            <p class="header-caption">
                                Designed for distinction
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td class="content">

                            <p class="eyebrow">
                                Order Verification
                            </p>

                            <h1 class="title">
                                Confirm your order.
                            </h1>

                            <p class="description">
                                Hello ${customerName},
                                <br><br>
                                Thank you for choosing A7 FASHION. Your order
                                has been received successfully. Please verify
                                your order using the code below to confirm it.
                            </p>

                            <div class="order-box">
                                <p class="order-label">
                                    Order Reference
                                </p>

                                <p class="order-id">
                                    ${orderId}
                                </p>
                            </div>

                            <div class="amount-box">
                                <p class="amount-label">
                                    Order Total
                                </p>

                                <p class="amount">
                                    ₹${totalAmount.toLocaleString("en-IN")}
                                </p>

                                <p class="payment-label">
                                    Payment method: Cash on Delivery
                                </p>
                            </div>

                            <table
                                role="presentation"
                                width="100%"
                                cellpadding="0"
                                cellspacing="0"
                                class="otp-section"
                            >
                                <tr>
                                    <td class="otp-content">

                                        <p class="otp-label">
                                            Your order confirmation code
                                        </p>

                                        <p class="otp">
                                            ${otp}
                                        </p>

                                        <div class="otp-accent"></div>

                                        <p class="expiry">
                                            This code expires in <strong>10 minutes</strong>.
                                        </p>

                                    </td>
                                </tr>
                            </table>

                            <p class="security-note">
                                Enter this code on the A7 FASHION order
                                confirmation page to confirm your purchase.
                                Your order will not be confirmed until
                                verification is successful.
                            </p>

                            <p class="notice">
                                If you did not place this order, please ignore
                                this email. Do not share this verification code
                                with anyone.
                            </p>

                        </td>
                    </tr>

                    <tr>
                        <td class="footer">

                            <div class="divider"></div>

                            <p class="footer-brand">
                                A7 FASHION
                            </p>

                            <p class="footer-text">
                                Refined essentials. Distinctive style.
                            </p>

                            <p class="website">
                                <a href="https://a7fashion.in">
                                    A7FASHION.IN
                                </a>
                            </p>

                            <p class="legal">
                                This is an automated order verification email.
                                Please do not reply.
                                <br>
                                © A7 FASHION. All rights reserved.
                            </p>

                        </td>
                    </tr>

                </table>

            </td>
        </tr>
    </table>
</body>
</html>
`;
};