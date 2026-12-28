---
"@lumen/ui": patch
---

The component registry has a new `automatedAccessibility` field for each component, with the results of the automated scan and of the keyboard and accessibility tree checks. Button, Checkbox, Dialog, and Sheet pass. It is separate from `conformance`: an automated pass does not mean `verified`.
