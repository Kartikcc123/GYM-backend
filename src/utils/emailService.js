const nodemailer = require('nodemailer');

let transporter;

function hasGmailApiConfig() {
    return Boolean(
        process.env.GMAIL_USER &&
        process.env.GMAIL_CLIENT_ID &&
        process.env.GMAIL_CLIENT_SECRET &&
        process.env.GMAIL_REFRESH_TOKEN
    );
}

async function getGmailAccessToken() {
    const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: process.env.GMAIL_CLIENT_ID,
            client_secret: process.env.GMAIL_CLIENT_SECRET,
            refresh_token: process.env.GMAIL_REFRESH_TOKEN,
            grant_type: 'refresh_token'
        }),
        signal: AbortSignal.timeout(15000)
    });
    const data = await response.json();
    if (!response.ok || !data.access_token) {
        throw new Error(`Gmail authentication failed: ${data.error_description || data.error || response.statusText}`);
    }
    return data.access_token;
}

function base64Url(value) {
    return Buffer.from(value)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

async function sendWithGmailApi({ email, name, otp }) {
    const accessToken = await getGmailAccessToken();
    const subject = 'Your password reset OTP';
    const body = `Hello ${name || 'Member'},\r\n\r\nYour password reset OTP is ${otp}.\r\nIt expires in 10 minutes. Do not share it with anyone.`;
    const message = [
        `From: Gym App <${process.env.GMAIL_USER}>`,
        `To: ${email}`,
        `Subject: ${subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        '',
        body
    ].join('\r\n');

    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: base64Url(message) }),
        signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(`Gmail send failed: ${data.error?.message || response.statusText}`);
    }
}

function getSmtpTransporter() {
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
        throw new Error('Email service is not configured. Add Gmail API credentials to the environment.');
    }
    if (!transporter) {
        transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000
        });
    }
    return transporter;
}

exports.sendPasswordResetOtp = async ({ email, name, otp }) => {
    if (hasGmailApiConfig()) {
        return sendWithGmailApi({ email, name, otp });
    }

    if (process.env.RENDER) {
        throw new Error('Gmail API credentials are required on Render. SMTP is blocked on free Render services.');
    }

    return getSmtpTransporter().sendMail({
        from: `Gym App <${process.env.GMAIL_USER}>`,
        to: email,
        subject: 'Your password reset OTP',
        text: `Hello ${name || 'Member'}, your password reset OTP is ${otp}. It expires in 10 minutes. Do not share it with anyone.`
    });
};
