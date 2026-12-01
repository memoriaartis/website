import nodemailer from "nodemailer";
import { handleContact } from "./handler.mjs";

export default {
  fetch(request, env) {
    return handleContact(request, env, {
      sendMail: async (message) => {
        const transport = nodemailer.createTransport({
          host: "mail.infomaniak.com",
          port: 587,
          secure: false,
          requireTLS: true,
          auth: { user: env.CONTACT_EMAIL, pass: env.SMTP_PASSWORD },
          tls: { servername: "mail.infomaniak.com", minVersion: "TLSv1.2" },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
          disableFileAccess: true,
          disableUrlAccess: true,
          logger: false,
          debug: false,
        });
        try { return await transport.sendMail(message); }
        finally { transport.close(); }
      },
    });
  },
};
