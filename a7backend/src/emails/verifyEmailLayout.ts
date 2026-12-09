export const verifyPhoneLayout = (
  phoneNumber: string,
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

  <title>Verify Your Phone | A7 FASHION</title>

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 0;
      width: 100%;
      background-color: #f2f2ed;
      color: #171a17;
      font-family: Arial, Helvetica, sans-serif;
    }

    table {
      border-spacing: 0;
      border-collapse: collapse;
    }

    img {
      border: 0;
      outline: none;
      text-decoration: none;
      display: block;
      max-width: 100%;
    }

    .wrapper {
      width: 100%;
      padding: 36px 12px;
      background-color: #f2f2ed;
    }

    .container {
      width: 100%;
      max-width: 560px;
      margin: 0 auto;
      background-color: #ffffff;
    }

    .header {
      padding: 32px 24px;
      text-align: center;
      background-color: #171a17;
    }

    .logo {
      width: 180px;
      height: auto;
      margin: 0 auto;
    }

    .content {
      padding: 38px 36px 20px;
    }

    .eyebrow {
      margin: 0 0 12px;
      font-size: 11px;
      line-height: 18px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #a1844e;
    }

    .title {
      margin: 0 0 18px;
      font-size: 30px;
      line-height: 1.35;
      font-weight: 600;
      color: #171a17;
    }

    .text {
      margin: 0;
      font-size: 14px;
      line-height: 1.8;
      color: #626760;
    }

    .phone-label {
      margin: 24px 0 8px;
      font-size: 12px;
      line-height: 18px;
      color: #777d75;
    }

    .phone-number {
      margin: 0 0 24px;
      font-size: 16px;
      line-height: 24px;
      font-weight: 600;
      color: #171a17;
      word-break: break-word;
    }

    .otp-section {
      padding: 26px 16px;
      text-align: center;
      background-color: #f6f5f0;
      border: 1px solid #e6e3da;
    }

    .otp-label {
      margin: 0 0 14px;
      font-size: 11px;
      line-height: 18px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #777d75;
    }

    .otp {
      margin: 0;
      font-size: 36px;
      line-height: 44px;
      font-weight: 700;
      letter-spacing: 9px;
      color: #171a17;
      font-family:
        "SFMono-Regular",
        Consolas,
        "Liberation Mono",
        Menlo,
        monospace;
      word-break: break-word;
    }

    .expiry {
      margin: 16px 0 0;
      font-size: 12px;
      line-height: 20px;
      color: #777d75;
    }

    .change-number {
      margin: 26px 0 0;
      font-size: 13px;
      line-height: 1.8;
      color: #626760;
    }

    .notice {
      margin: 18px 0 0;
      font-size: 13px;
      line-height: 1.8;
      color: #626760;
    }

    .footer {
      padding: 28px 36px 36px;
    }

    .divider {
      height: 1px;
      margin-bottom: 24px;
      background-color: #e6e3da;
    }

    .footer-text {
      margin: 0 0 10px;
      font-size: 12px;
      line-height: 20px;
      color: #777d75;
    }

    .website {
      margin: 0;
      font-size: 12px;
      line-height: 20px;
    }

    .website a {
      color: #a1844e;
      text-decoration: none;
    }

    .legal {
      margin: 24px 0 0;
      font-size: 10px;
      line-height: 1.8;
      color: #999e96;
    }

    @media only screen and (max-width: 600px) {
      .content,
      .footer {
        padding-left: 24px;
        padding-right: 24px;
      }

      .title {
        font-size: 25px;
      }

      .otp {
        font-size: 30px;
        letter-spacing: 7px;
      }
    }

    @media (prefers-color-scheme: dark) {
      .wrapper {
        background-color: #111411 !important;
      }

      .container {
        background-color: #1b201c !important;
      }

      .title,
      .phone-number,
      .otp {
        color: #f4f1e9 !important;
      }

      .text,
      .change-number,
      .notice {
        color: #c0c5bd !important;
      }

      .phone-label,
      .otp-label,
      .expiry,
      .footer-text {
        color: #929a91 !important;
      }

      .otp-section {
        background-color: #252c26 !important;
        border-color: #394139 !important;
      }

      .divider {
        background-color: #343b34 !important;
      }

      .website a {
        color: #d4af6e !important;
      }
    }

    [data-ogsc] .wrapper {
      background-color: #111411 !important;
    }

    [data-ogsc] .container {
      background-color: #1b201c !important;
    }

    [data-ogsc] .title,
    [data-ogsc] .phone-number,
    [data-ogsc] .otp {
      color: #f4f1e9 !important;
    }

    [data-ogsc] .text,
    [data-ogsc] .change-number,
    [data-ogsc] .notice {
      color: #c0c5bd !important;
    }

    [data-ogsc] .phone-label,
    [data-ogsc] .otp-label,
    [data-ogsc] .expiry,
    [data-ogsc] .footer-text {
      color: #929a91 !important;
    }

    [data-ogsc] .otp-section {
      background-color: #252c26 !important;
      border-color: #394139 !important;
    }

    [data-ogsc] .divider {
      background-color: #343b34 !important;
    }

    [data-ogsc] .website a {
      color: #d4af6e !important;
    }
  </style>
</head>

<body>

  <table
    role="presentation"
    width="100%"
    cellpadding="0"
    cellspacing="0"
    class="wrapper"
    style="width:100%;"
  >
    <tr>
      <td align="center" style="padding:36px 12px;">

        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          class="container"
          style="max-width:560px; width:100%;"
        >

          <tr>
            <td class="header">

              <img
                src="https://res.cloudinary.com/eg3lyerj/image/upload/v1796803831/Elegant_A7_Fashion_Logo.png"
                alt="A7 FASHION"
                width="180"
                class="logo"
                style="display:block; width:180px; max-width:100%; height:auto; margin:0 auto;"
              >

            </td>
          </tr>

          <tr>
            <td class="content">

              <p class="eyebrow">
                Phone Verification
              </p>

              <h1 class="title">
                Verify your phone number
              </h1>

              <p class="text">
                Please use the verification code below to confirm your
                phone number and complete your A7 FASHION account
                verification.
              </p>

              <p class="phone-label">
                Phone number
              </p>

              <p class="phone-number">
                ${phoneNumber}
              </p>

              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                class="otp-section"
                style="width:100%;"
              >
                <tr>
                  <td align="center" style="padding:26px 16px;">

                    <p class="otp-label">
                      Your Verification Code
                    </p>

                    <p class="otp">
                      ${otp}
                    </p>

                    <p class="expiry">
                      This code expires in 10 minutes.
                    </p>

                  </td>
                </tr>
              </table>

              <p class="change-number">
                You can change your phone number anytime from your
                A7 FASHION account settings.
              </p>

              <p class="notice">
                If you did not request this verification, you can
                safely ignore this email.
              </p>

            </td>
          </tr>

          <tr>
            <td class="footer">

              <div class="divider"></div>

              <p class="footer-text">
                Thank you for choosing A7 FASHION.
              </p>

              <p class="website">
                <a href="https://a7fashion.in">
                  a7fashion.in
                </a>
              </p>

              <p class="legal">
                This is an automated email. Please do not reply to
                this message.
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