"use strict";

const { parseMessage } = require("./message.cjs");
const rule = require("./no-hardcoded-values.cjs");
const invisibleShadow = require("./no-invisible-shadow.cjs");

module.exports = {
  rules: { "no-hardcoded-values": rule, "no-invisible-shadow": invisibleShadow },
  /** Reads the category and value back from a reported message, for a baseline. */
  parseMessage
};
