export declare const transporter: import("nodemailer").Mail<import("nodemailer").SMTPSentMessageInfo, import("nodemailer").SMTPTransportOptions>;
export declare const sendEmailToStudents: (studentEmails: string[], title: string, content: string) => Promise<void>;
export declare const sendPasswordResetCodeEmail: (toEmail: string, fullName: string, code: string) => Promise<void>;
//# sourceMappingURL=mailer.d.ts.map