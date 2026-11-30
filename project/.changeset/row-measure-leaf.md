---
'@wolfmcnally/hielo': patch
---

Virtual trees and option lists measure the rows they render first as soon as they mount, so the first scroll places every row at its measured position instead of the size estimate.
