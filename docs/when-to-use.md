---
title: Do I need TIA?
description: When a Flow formula, your own Apex or another package is enough, and when TIA helps
---

# Do I need TIA?

Often not. Check the options in this order.

## 1. Flow can do it

For <!--n:builtin-->233<!--/n--> of the <!--n:flow-->483<!--/n--> Flow actions (<!--n:builtinpercent-->48<!--/n--> %), a formula, a resource or an element in Flow returns the same result. We compared these alternatives with the Apex methods. The row **Built-in** on the pages of the [TIA reference](tia-reference-guide.md) shows them. In the [method finder](finder.md?show=builtin), use the filter "Built-in alternative in Flow".

| Apex method             | In Flow                  |
| ----------------------- | ------------------------ |
| `String.contains`       | `CONTAINS(text, "word")` |
| `String.length`         | `LEN(text)`              |
| `Date.addMonths`        | `ADDMONTHS(date, 2)`     |
| `Math.max`              | `MAX(number1, number2)`  |
| `UserInfo.getUserEmail` | `{!$User.Email}`         |

## 2. You write Apex anyway

If your team develops and deploys Apex, a small class with `@InvocableMethod` for the few methods you need is a good solution. You decide on the names, the error handling and the inputs, and you do not depend on a package.

## 3. There is a free component

The community site [UnofficialSF](https://unofficialsf.com/flow-actions/) and the sample app [Automation Components](https://github.com/trailheadapps/automation-components) from Salesforce have free actions for Flow, for example for collections and strings.

## 4. TIA fits

- You need several Apex methods in flows and do not want to write, test and deploy Apex.
- Your org has the Professional or Group Edition. You cannot write your own Apex there, but [Apex in a managed package that passed the security review runs](https://developer.salesforce.com/docs/platform/isvforce/guide/dev-packages-apex-ge-pe.html). REST resources work there, SOAP web services do not.
- A flow, an integration and a component must calculate in the same way, for example with the same business hours.
- An AI agent needs [exact tools](ai-agents.md).

These are frequent tasks without a built-in alternative:

| Task                                              | Method                                                          |
| ------------------------------------------------- | --------------------------------------------------------------- |
| Split text into a collection                      | [`System.String.split`](apex/system/string.md)                  |
| Replace or extract text with a regular expression | [`System.String.replaceAll`](apex/system/string.md)             |
| Format a date and time for a time zone            | [`System.Datetime.format`](apex/system/datetime.md)             |
| Add or measure working hours                      | [`System.BusinessHours`](apex/system/businesshours.md)          |
| Remove HTML tags                                  | [`System.String.stripHtmlTags`](apex/system/string.md)          |
| Compare similar texts                             | [`System.String.getLevenshteinDistance`](apex/system/string.md) |
| Check if a record is locked                       | [`System.Approval.isLocked`](apex/system/approval.md)           |
| Write a number in the format of the user          | [`System.Decimal.format`](apex/system/decimal.md)               |
| Approve or reject several requests at once        | [`System.System.process`](apex/system/system.md)                |

The filter [Usable in Flow, no built-in alternative](finder.md?show=needed) of the method finder shows all <!--n:nobuiltin-->250<!--/n--> of them.

## What TIA cannot do

- **Binary data.** Flow has no data type for it. Encryption, hash values and Base64 therefore work only with SOAP.
- **Methods with other Apex types**, for example JSON, HTTP requests, XML or UUID. The [Apex index](apex/index.md) shows what TIA offers.
- **Flows before the save.** They cannot call any action.
- **Errors for single records.** One wrong value [affects the whole batch](flow.md#errors).
- **Everyday names.** The actions have the names of the Apex methods, also in the search of Flow Builder.
