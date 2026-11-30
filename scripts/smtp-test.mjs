// Sends one plain test email using the EMAIL_* settings in .env and prints the
// SMTP server's responses, so you can see exactly what the mail server says.
// Credentials are never printed.
//
//   npm run smtp:test -- recipient@example.com
import net from "node:net";
import process from "node:process";
import tls from "node:tls";

const to = process.argv[2];
const e = process.env;
if (!to || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(to)) {
  console.error("Usage: npm run smtp:test -- recipient@example.com");
  process.exit(1);
}
const host = e.EMAIL_HOST?.trim();
const ssl = /^(1|true|yes|on)$/i.test(e.EMAIL_USE_SSL ?? "");
const startTls = /^(1|true|yes|on)$/i.test(e.EMAIL_USE_TLS ?? "");
const port = Number(e.EMAIL_PORT || (ssl ? 465 : 587));
const user = e.EMAIL_HOST_USER?.trim();
const pass = e.EMAIL_HOST_PASSWORD ?? "";
const fromRaw = (e.DEFAULT_FROM_EMAIL || user || "").trim();
const fromAddr = fromRaw.match(/<([^>]+)>/)?.[1] ?? fromRaw;
if (!host || !user || !pass) {
  console.error("EMAIL_HOST, EMAIL_HOST_USER and EMAIL_HOST_PASSWORD must be set");
  process.exit(1);
}

let socket;
let buffer = "";
let waiting = null;
const onData = (d) => {
  buffer += d.toString("utf8");
  // A complete reply ends with a line "NNN text" (space after the code).
  const lines = buffer.split("\r\n");
  const last = lines.length >= 2 ? lines[lines.length - 2] : "";
  if (/^\d{3} /.test(last) && waiting) {
    const reply = buffer.trimEnd();
    buffer = "";
    const w = waiting;
    waiting = null;
    w(reply);
  }
};
const attach = (s) => {
  socket = s;
  s.on("data", onData);
  s.on("error", (err) => {
    const nested = err.errors?.map((x) => `${x.code} ${x.address ?? ""}`.trim()).join(", ");
    console.error(
      `socket error: ${err.code ?? err.name} ${err.message}${nested ? ` (${nested})` : ""}`,
    );
    process.exit(1);
  });
};
const read = () =>
  new Promise((resolve, reject) => {
    waiting = resolve;
    setTimeout(() => reject(new Error("timeout waiting for server")), 20000);
  });
async function cmd(line, { secret = false, expect } = {}) {
  console.log(`C: ${secret ? "[credentials hidden]" : line}`);
  socket.write(line + "\r\n");
  const reply = await read();
  console.log(
    reply
      .split("\r\n")
      .map((l) => `S: ${l}`)
      .join("\n"),
  );
  if (expect && !reply.startsWith(expect))
    throw new Error(`unexpected reply to ${secret ? "AUTH" : line.split(" ")[0]}`);
  return reply;
}

try {
  console.log(`Connecting to ${host}:${port} (${ssl ? "SSL" : startTls ? "STARTTLS" : "plain"})`);
  // Give each address family time to connect: with a slow IPv4 route and no
  // IPv6, Node's default 250 ms per attempt fails with an empty AggregateError.
  const connectOpts = { host, port, autoSelectFamilyAttemptTimeout: 5000 };
  attach(ssl ? tls.connect({ ...connectOpts, servername: host }) : net.connect(connectOpts));
  console.log((await read()).replace(/^/gm, "S: "));
  await cmd("EHLO localhost", { expect: "250" });
  if (startTls && !ssl) {
    await cmd("STARTTLS", { expect: "220" });
    socket.removeListener("data", onData);
    attach(tls.connect({ socket, servername: host }));
    await new Promise((r) => socket.once("secureConnect", r));
    await cmd("EHLO localhost", { expect: "250" });
  }
  await cmd(`AUTH PLAIN ${Buffer.from(`\0${user}\0${pass}`).toString("base64")}`, {
    secret: true,
    expect: "235",
  });
  await cmd(`MAIL FROM:<${fromAddr}>`, { expect: "250" });
  await cmd(`RCPT TO:<${to}>`, { expect: "25" });
  await cmd("DATA", { expect: "354" });
  const body = [
    `From: ${fromRaw}`,
    `To: <${to}>`,
    "Subject: AKHIS SMTP test",
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <smtp-test-${Date.now()}@${fromAddr.split("@")[1]}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "",
    "This is a test email sent with the website's SMTP settings.",
    "",
  ].join("\r\n");
  socket.write(body + "\r\n");
  await cmd(".", { expect: "250" });
  await cmd("QUIT");
  console.log("\nThe server accepted the message for delivery.");
} catch (err) {
  console.error(`\nFAILED: ${err.message}`);
  process.exitCode = 1;
} finally {
  socket?.end();
}
