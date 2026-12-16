export const orderCancelledLayout = (
    customerName: string,
    orderId: string,
    totalAmount: number,
    cancellationReason: string,
    paymentMethod: string,
    paymentStatus: string
) => {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">

    <title>Order Cancellation | A7 FASHION</title>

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
            font-size: 29px;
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

        .status-box {
            margin-top: 28px;
            padding: 22px 20px;
            text-align: center;
            background-color: #f8f5ef;
            border: 1px solid #e9e1d2;
        }

        .status-label {
            margin: 0 0 8px;
            color: #a1844e;
            font-size: 9px;
            line-height: 16px;
            font-weight: 700;
            letter-spacing: 2px;
            text-transform: uppercase;
        }

        .status-title {
            margin: 0;
            color: #292b25;
            font-size: 19px;
            line-height: 27px;
            font-weight: 600;
        }

        .order-box {
            margin-top: 20px;
            padding: 20px;
            background-color: #faf9f6;
            border: 1px solid #eae8e1;
        }

        .detail-label {
            margin: 0 0 7px;
            color: #93968e;
            font-size: 9px;
            line-height: 15px;
            font-weight: 700;
            letter-spacing: 1.8px;
            text-transform: uppercase;
        }

        .detail-value {
            margin: 0;
            color: #242720;
            font-size: 14px;
            line-height: 23px;
            font-weight: 600;
            word-break: break-word;
        }

        .detail-row {
            padding-bottom: 15px;
        }

        .detail-row:last-child {
            padding-bottom: 0;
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

        .reason-box {
            margin-top: 22px;
            padding: 19px 20px;
            background-color: #f8f5ef;
            border-left: 3px solid #b39a6b;
        }

        .reason-label {
            margin: 0 0 9px;
            color: #a1844e;
            font-size: 9px;
            line-height: 16px;
            font-weight: 700;
            letter-spacing: 1.8px;
            text-transform: uppercase;
        }

        .reason {
            margin: 0;
            color: #555a51;
            font-size: 13px;
            line-height: 1.9;
            word-break: break-word;
        }

        .payment-note {
            margin: 23px 0 0;
            padding-left: 14px;
            border-left: 2px solid #b39a6b;
            color: #777b72;
            font-size: 12px;
            line-height: 1.9;
        }

        .support-note {
            margin: 19px 0 0;
            color: #92958d;
            font-size: 12px;
            line-height: 1.8;
        }

        .support-link {
            color: #9d8050;
            text-decoration: none;
            font-weight: 700;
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
                font-size: 25px;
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
            .detail-value,
            .status-title,
            .footer-brand {
                color: #f1efe8 !important;
            }

            .description,
            .reason,
            .payment-note {
                color: #c0c5bd !important;
            }

            .status-box,
            .order-box,
            .reason-box {
                background-color: #252c26 !important;
                border-color: #3b443b !important;
            }

            .reason-box {
                border-left-color: #b39a6b !important;
            }

            .amount-box {
                background-color: #111411 !important;
            }

            .amount {
                color: #f4f1e9 !important;
            }

            .support-note,
            .footer-text,
            .legal {
                color: #969d93 !important;
            }

            .divider {
                background-color: #343b34 !important;
            }

            .website a,
            .support-link {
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
        [data-ogsc] .detail-value,
        [data-ogsc] .status-title {
            color: #f1efe8 !important;
        }

        [data-ogsc] .status-box,
        [data-ogsc] .order-box,
        [data-ogsc] .reason-box {
            background-color: #252c26 !important;
            border-color: #3b443b !important;
        }

        [data-ogsc] .description,
        [data-ogsc] .reason,
        [data-ogsc] .payment-note {
            color: #c0c5bd !important;
        }

        [data-ogsc] .website a,
        [data-ogsc] .support-link {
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
                                Order Update
                            </p>

                            <h1 class="title">
                                We're sorry, ${customerName}.
                            </h1>

                            <p class="description">
                                Unfortunately, we were unable to proceed
                                with your order. Due to an issue encountered
                                during processing, our team had to cancel
                                your purchase.
                                <br><br>
                                We sincerely apologize for the inconvenience
                                and appreciate your understanding.
                            </p>

                            <div class="status-box">
                                <p class="status-label">
                                    Order Status
                                </p>

                                <p class="status-title">
                                    Order Cancelled
                                </p>
                            </div>

                            <div class="order-box">
                                <div class="detail-row">
                                    <p class="detail-label">
                                        Order Reference
                                    </p>

                                    <p class="detail-value">
                                        ${orderId}
                                    </p>
                                </div>

                                <div class="detail-row">
                                    <p class="detail-label">
                                        Payment Method
                                    </p>

                                    <p class="detail-value">
                                        ${paymentMethod}
                                    </p>
                                </div>

                                <div class="detail-row">
                                    <p class="detail-label">
                                        Payment Status
                                    </p>

                                    <p class="detail-value">
                                        ${paymentStatus}
                                    </p>
                                </div>
                            </div>

                            <div class="amount-box">
                                <p class="amount-label">
                                    Order Total
                                </p>

                                <p class="amount">
                                    ₹${totalAmount.toLocaleString("en-IN")}
                                </p>
                            </div>

                            <div class="reason-box">
                                <p class="reason-label">
                                    Reason for Cancellation
                                </p>

                                <p class="reason">
                                    ${cancellationReason}
                                </p>
                            </div>

                            <p class="payment-note">
                                If you have already made a payment, please
                                check the payment status above. Any applicable
                                refund will be handled according to our refund
                                process. If your order was Cash on Delivery,
                                no payment is required.
                            </p>

                            <p class="support-note">
                                Have questions or need assistance?
                                Contact our support team at
                                <a class="support-link" href="mailto:support@a7fashion.in">
                                    support@a7fashion.in
                                </a>.
                                We're here to help.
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
                                This is an automated order update email.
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