"use strict";

const { parseMessage } = require("./message.cjs");
const rule = require("./no-hardcoded-values.cjs");

module.exports = {
  rules: { "no-hardcoded-values": rule },
  /** Reads the category and value back from a reported message, for a baseline. */
  parseMessage
};
