const nodemailer = require('nodemailer');

let transporter;

function getTransporter() {
    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
        throw new Error('Email service is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD.');
    }
    if (!transporter) {
        transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASSWORD
            }
        });
    }
    return transporter;
}

exports.sendPasswordResetOtp = async ({ email, name, otp }) => {
    await getTransporter().sendMail({
        from: `Gym App <${process.env.GMAIL_USER}>`,
        to: email,
        subject: 'Your password reset OTP',
        text: `Hello ${name || 'Member'}, your password reset OTP is ${otp}. It expires in 10 minutes. Do not share it with anyone.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;background:#111;color:#fff;border-radius:16px"><h2 style="color:#42ff00">Password Reset</h2><p>Hello ${name || 'Member'},</p><p>Use this OTP to create your new password:</p><div style="font-size:34px;font-weight:700;letter-spacing:8px;color:#42ff00;margin:24px 0">${otp}</div><p>This OTP expires in 10 minutes. Do not share it with anyone.</p></div>`
    });
};
