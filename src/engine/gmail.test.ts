import { test } from "node:test";
import assert from "node:assert/strict";
import { base64UrlDecode, buildRaw, base64UrlEncode, extractBody, headerValue, isUnread, sanitizeHeaderValue } from "./gmail.ts";

test("sanitizeHeaderValue strips CR/LF to prevent email header injection", () => {
  assert.equal(sanitizeHeaderValue("a@b.com\r\nBcc: evil@example.com"), "a@b.com Bcc: evil@example.com");
  assert.equal(sanitizeHeaderValue("plain"), "plain");
});

test("base64UrlEncode/Decode round-trips without +, /, or padding", () => {
  const text = "To: a@b.com\r\nSubject: hi\r\n\r\nbody with ??? chars";
  const encoded = base64UrlEncode(text);
  assert.equal(/[+/=]/.test(encoded), false);
  assert.equal(base64UrlDecode(encoded), text);
});

test("isUnread checks for the UNREAD label", () => {
  assert.equal(isUnread(["UNREAD", "INBOX"]), true);
  assert.equal(isUnread(["INBOX"]), false);
  assert.equal(isUnread(undefined), false);
});

test("headerValue is case-insensitive and defaults to empty string", () => {
  const headers = [{ name: "Subject", value: "Hi" }];
  assert.equal(headerValue(headers, "subject"), "Hi");
  assert.equal(headerValue(headers, "From"), "");
});

test("extractBody prefers text/plain over text/html and recurses into parts", () => {
  const plain = base64UrlEncode("plain text");
  const html = base64UrlEncode("<p>html</p>");

  assert.equal(
    extractBody({
      mimeType: "multipart/alternative",
      parts: [
        { mimeType: "text/html", body: { data: html } },
        { mimeType: "text/plain", body: { data: plain } },
      ],
    }),
    "plain text",
  );
});

test("extractBody falls back to text/html when there's no plain-text part", () => {
  const html = base64UrlEncode("<p>html</p>");
  assert.equal(
    extractBody({ mimeType: "multipart/alternative", parts: [{ mimeType: "text/html", body: { data: html } }] }),
    "<p>html</p>",
  );
});

test("buildRaw sends plain text alone, or plain + base64 HTML as multipart/alternative", () => {
  const plain = base64UrlDecode(buildRaw({ To: "a@b.com", Subject: "Hi" }, "body"));
  assert.match(plain, /^To: a@b.com\r\nSubject: Hi\r\nContent-Type: text\/plain; charset="UTF-8"\r\n\r\nbody$/);

  const html = "<p>" + "x".repeat(2000) + "</p>";
  const raw = base64UrlDecode(buildRaw({ To: "a@b.com" }, "body", html));
  const boundary = raw.match(/boundary="([^"]+)"/)![1];
  const parts = raw.split(`--${boundary}`);
  assert.equal(parts.length, 4); // preamble, plain, html, "--"
  assert.match(parts[1], /text\/plain[\s\S]*\r\n\r\nbody\r\n$/);
  const htmlBody = parts[2].split("\r\n\r\n")[1];
  assert.ok(htmlBody.split("\r\n").every((l) => l.length <= 76));
  assert.equal(Buffer.from(htmlBody, "base64").toString(), html);
});
