import nodemailer from "nodemailer";
import { connect } from "cloudflare:sockets";
import { handleContact } from "./handler.mjs";
import { smtpOptions } from "./smtp-options.mjs";

export default {
  fetch(request, env) {
    return handleContact(request, env, {
      sendMail: async (message) => {
        const transport = nodemailer.createTransport(smtpOptions({
          email: env.CONTACT_EMAIL, password: env.SMTP_PASSWORD, connect,
        }));
        try { return await transport.sendMail(message); }
        finally { transport.close(); }
      },
    });
  },
};
