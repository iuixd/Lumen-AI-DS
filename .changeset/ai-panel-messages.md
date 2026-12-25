---
"@lumen/ui": patch
---

Fix two `AIPanel` problems. Formatted assistant messages no longer produce invalid HTML, because the message content is now in a `div` instead of a `p`. Long follow-up labels now wrap instead of being cut off in a narrow panel.
