import nodemailer from "nodemailer";

const hasEmailCredentials = Boolean(process.env.EMAIL && process.env.EMAIL_PASSWORD);

const transporter = hasEmailCredentials
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL,
            pass: process.env.EMAIL_PASSWORD,
        },
    })
    : null;

export const sendOTPEmail = async (email, otp, name) => {

    if (!transporter) {
        console.warn(
            `[auth] Skipping OTP email for ${email}. EMAIL/EMAIL_PASSWORD are not configured. OTP: ${otp}`,
        );

        return {
            accepted: [email],
            skipped: true,
            otp,
        };
    }

    try {
        await transporter.sendMail({

            from: `"Breach" <${process.env.EMAIL}>`,

            to: email,

            subject: "Verify your email",

            html: `
            <div style="font-family: Arial, sans-serif; max-width:600px; margin:auto;">

                <h2>Hello ${name},</h2>

                <p>Your verification code is:</p>

                <h1 style="letter-spacing:8px;">
                    ${otp}
                </h1>

                <p>This OTP expires in <strong>10 minutes</strong>.</p>

                <p>If you didn't request this, please ignore this email.</p>

                <br>

                <p>
                    Team Breach
                </p>

            </div>
        `,

        });
    } catch (error) {
        console.warn(
            `[auth] Failed to send OTP email to ${email}. Falling back to console output only.`,
        );

        console.warn(`[auth] OTP for ${email}: ${otp}`);

        return {
            accepted: [email],
            skipped: true,
            fallback: true,
            error: error?.message,
            otp,
        };
    }

};