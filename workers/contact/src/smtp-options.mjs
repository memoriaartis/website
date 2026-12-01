import { openSmtpSocket } from "./smtp-socket.mjs";

export function smtpOptions({ email, password, connect }) {
  return {
    host: "mail.infomaniak.com",
    port: 465,
    secure: true,
    auth: { user: email, pass: password },
    // Cloudflare validates the hostname and opens TLS; Nodemailer handles SMTP.
    getSocket(_options, callback) {
      openSmtpSocket(connect).then(
        connection => callback(null, { connection, secured: true }),
        error => callback(error),
      );
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
    logger: false,
    debug: false,
  };
}
