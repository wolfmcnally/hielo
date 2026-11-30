---
'@wolfmcnally/hielo': patch
---

DateInput, TimeInput and DatePicker's typed field now submit normalized text in Firefox when Enter submits the form: a valid typed value is written to the field before the form reads it. Invalid text is still submitted as typed.
