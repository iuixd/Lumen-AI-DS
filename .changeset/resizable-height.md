---
"@lumen/ui": patch
---

`ResizablePanelGroup` respects the height and width set through `className`. Previously the underlying library forced both to 100%, so a class such as `h-64` had no effect and a vertical group could collapse. Groups without a size class still fill their parent. Check layouts where a height class was being ignored: it now applies.
