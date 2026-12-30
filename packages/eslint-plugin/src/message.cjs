"use strict";

/** Category ids are part of a baseline, so renaming one breaks it. */
const LABELS = {
  color: "color",
  "font-size": "font size",
  "line-height": "line height",
  "letter-spacing": "letter spacing",
  spacing: "spacing",
  inset: "inset",
  radius: "radius",
  shadow: "shadow",
  motion: "duration or easing"
};

const messages = Object.fromEntries(
  Object.entries(LABELS).map(([id, label]) => [id, `Hardcoded ${label} "{{value}}". {{advice}}`])
);

/** @returns {{ category: string, value: string } | null} */
function parseMessage({ messageId, message }) {
  const start = message.indexOf('"') + 1;
  const end = message.indexOf('". ', start);
  if (!(messageId in LABELS) || start === 0 || end === -1) return null;
  return { category: messageId, value: message.slice(start, end) };
}

module.exports = { messages, parseMessage };
