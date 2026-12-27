---
"@lumen/ui": patch
---

Upgrade `input-otp` to 1.5.0, so `InputOTP` cancels its timers when it is removed. The field also turns off spellcheck by default, is left out of browser translation, no longer makes iOS zoom in on focus, and accepts an optional `nonce` for a Content Security Policy.
