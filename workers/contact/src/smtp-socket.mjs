import { Duplex } from "node:stream";

class SmtpSocket extends Duplex {
  constructor(socket) {
    super();
    this.socket = socket;
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
    this.encrypted = true;
    this.authorized = true;
    this.idleTimeout = 0;
    this.idleTimer = undefined;
    this.readPending = false;
    // A failure can arrive just before Nodemailer attaches its listeners.
    this.on("error", () => {});
    socket.closed.catch(error => this.destroy(error));
  }

  touch() {
    clearTimeout(this.idleTimer);
    if (this.idleTimeout && !this.destroyed) {
      this.idleTimer = setTimeout(() => this.emit("timeout"), this.idleTimeout);
    }
  }

  setTimeout(milliseconds, callback) {
    this.idleTimeout = milliseconds;
    if (callback) this.once("timeout", callback);
    this.touch();
    return this;
  }

  _read() {
    if (this.readPending) return;
    this.readPending = true;
    this.reader.read().then(({ done, value }) => {
      this.readPending = false;
      if (this.destroyed) return;
      this.touch();
      this.push(done ? null : Buffer.from(value));
    }, error => {
      this.readPending = false;
      this.destroy(error);
    });
  }

  _write(chunk, _encoding, callback) {
    this.touch();
    this.writer.write(chunk).then(() => { this.touch(); callback(); }, callback);
  }

  _final(callback) {
    this.writer.close().then(() => callback(), callback);
  }

  _destroy(error, callback) {
    clearTimeout(this.idleTimer);
    // Closing the native socket interrupts pending reads and writes.
    Promise.allSettled([
      this.socket.close(), this.reader.cancel(), this.writer.abort(),
    ]).then(() => callback(error));
  }
}

export async function openSmtpSocket(connect, timeout = 10000) {
  // Native sockets resolve and validate the hostname without Node DNS/STARTTLS.
  const socket = connect({ hostname: "mail.infomaniak.com", port: 465 }, { secureTransport: "on" });
  socket.closed.catch(() => {});
  let timer;
  try {
    await Promise.race([
      socket.opened,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Object.assign(new Error("SMTP connection timeout"), { code: "ETIMEDOUT" })), timeout);
      }),
    ]);
    return new SmtpSocket(socket);
  } catch (error) {
    await socket.close().catch(() => {});
    if (error.code === "ETIMEDOUT") throw error;
    throw Object.assign(new Error("SMTP encrypted connection failed"), { code: "ESOCKET" });
  } finally { clearTimeout(timer); }
}
