import nodemailer from "nodemailer";
export const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.mailtrap.io",
    port: Number(process.env.SMTP_PORT) || 2525,
    auth: {
        user: process.env.SMTP_USER || "",
        pass: process.env.SMTP_PASS || "",
    },
});
export const sendEmailToStudents = async (studentEmails, title, content) => {
    if (!studentEmails || studentEmails.length === 0)
        return;
    const mailOptions = {
        from: process.env.SMTP_FROM || '"LMS System" <no-reply@lms.com>',
        subject: `New Announcement: ${title}`,
        text: content,
        html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #2563eb;">${title}</h2>
        <p style="font-size: 16px; line-height: 1.5;">${content}</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
        <p style="font-size: 12px; color: #6b7280;">You received this email because you are registered as a student in our LMS.</p>
      </div>
    `,
        bcc: studentEmails, // Send as Bcc to maintain recipient privacy
    };
    try {
        await transporter.sendMail(mailOptions);
    }
    catch (error) {
        console.error("Failed to send announcement emails via SMTP:", error);
    }
};
export const sendPasswordResetCodeEmail = async (toEmail, fullName, code) => {
    const from = process.env.SMTP_FROM || '"LMS System" <no-reply@lms.com>';
    const mailOptions = {
        from,
        to: toEmail,
        subject: "Password Reset Verification Code (Expires in 3 Minutes)",
        text: `Hello ${fullName || "User"},\n\nYour password reset verification code is: ${code}\n\nThis code will expire in 3 minutes. If you did not request this, you can ignore this email.\n`,
        html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #2563eb;">Password Reset Code</h2>
        <p style="font-size: 16px; line-height: 1.5;">Hello ${fullName || "User"},</p>
        <p style="font-size: 16px; line-height: 1.5;">Use the verification code below to reset your password. This code expires in <strong>3 minutes</strong>.</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 12px 20px; background: #f3f4f6; display: inline-block; border-radius: 8px; margin: 12px 0;">
          ${code}
        </div>
        <p style="font-size: 12px; color: #6b7280;">If you didn't request a password reset, please ignore this email.</p>
      </div>
    `,
    };
    await transporter.sendMail(mailOptions);
};
//# sourceMappingURL=mailer.js.map