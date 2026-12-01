import { test } from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { smtpOptions } from "../src/smtp-options.mjs";
import { openSmtpSocket } from "../src/smtp-socket.mjs";

function server({ authenticate = false } = {}) {
  const commands = [];
  let controller;
  let closed = false;
  const encoder = new TextEncoder();
  let receivingData = false;
  let message = "";
  const readable = new ReadableStream({ start(value) { controller = value; } });
  const reply = value => controller.enqueue(encoder.encode(value));
  const socket = {
    readable,
    writable: new WritableStream({
      write(value) {
        const command = new TextDecoder().decode(value);
        commands.push(command);
        if (receivingData) {
          message += command;
          if (message.endsWith("\r\n.\r\n")) {
            receivingData = false;
            reply("250 Message accepted\r\n");
          }
        } else if (command.startsWith("EHLO")) reply(`250-test.example\r\n${authenticate ? "250-AUTH PLAIN\r\n" : ""}250 SIZE 32768\r\n`);
        else if (command.startsWith("AUTH PLAIN")) reply("235 Authenticated\r\n");
        else if (/^(MAIL FROM|RCPT TO)/.test(command)) reply("250 OK\r\n");
        else if (command.startsWith("DATA")) { receivingData = true; reply("354 Send data\r\n"); }
        else if (command.startsWith("QUIT")) reply("221 Bye\r\n");
      },
    }),
    opened: Promise.resolve(),
    closed: new Promise(() => {}),
    async close() { closed = true; },
  };
  reply("220 test.example ESMTP\r\n");
  return { socket, commands, get closed() { return closed; } };
}

test("Nodemailer verifies SMTP over native TLS without authenticating or sending mail", async () => {
  const fixture = server();
  const options = smtpOptions({ email: "info@memoriaartis.ch", password: "test-only", connect(address, settings) {
    assert.deepEqual(address, { hostname: "mail.infomaniak.com", port: 465 });
    assert.deepEqual(settings, { secureTransport: "on" });
    return fixture.socket;
  } });
  delete options.auth;
  const transport = nodemailer.createTransport(options);
  try { assert.equal(await transport.verify(), true); }
  finally { transport.close(); }
  assert.ok(fixture.commands.some(command => command.startsWith("EHLO")));
  assert.ok(fixture.commands.every(command => !/AUTH|MAIL FROM|RCPT TO|DATA/.test(command)));
});

test("Nodemailer authenticates and sends exactly one message through the encrypted bridge", async () => {
  const fixture = server({ authenticate: true });
  const transport = nodemailer.createTransport(smtpOptions({
    email: "info@memoriaartis.ch", password: "test-only", connect: () => fixture.socket,
  }));
  try {
    const result = await transport.sendMail({
      from: "info@memoriaartis.ch", to: "info@memoriaartis.ch",
      replyTo: "visitor@example.org", subject: "Transport test", text: "Test message",
    });
    assert.deepEqual(result.accepted, ["info@memoriaartis.ch"]);
    assert.equal(fixture.commands.filter(command => command.startsWith("AUTH PLAIN")).length, 1);
    assert.equal(fixture.commands.filter(command => command.startsWith("MAIL FROM")).length, 1);
    assert.equal(fixture.commands.filter(command => command.startsWith("DATA\r\n")).length, 1);
  } finally { transport.close(); }
});

test("native TLS failures close the socket before SMTP or authentication", async () => {
  const fixture = server();
  fixture.socket.opened = Promise.reject(new Error("private platform details"));
  await assert.rejects(openSmtpSocket(() => fixture.socket), error => error.code === "ESOCKET" && !error.message.includes("private"));
  assert.equal(fixture.closed, true);
  assert.deepEqual(fixture.commands, []);
});

test("a stalled native connection times out and closes", async () => {
  const fixture = server();
  fixture.socket.opened = new Promise(() => {});
  await assert.rejects(openSmtpSocket(() => fixture.socket, 5), error => error.code === "ETIMEDOUT");
  assert.equal(fixture.closed, true);
});

test("the SMTP bridge emits idle timeouts and closes its native socket", async () => {
  const fixture = server();
  const socket = await openSmtpSocket(() => fixture.socket);
  await new Promise(resolve => socket.setTimeout(5, resolve));
  const closed = new Promise(resolve => socket.once("close", resolve));
  socket.destroy();
  await closed;
  assert.equal(fixture.closed, true);
});
