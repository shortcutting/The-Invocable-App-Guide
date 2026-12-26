---
title: Do I need TIA?
description: When a Flow formula, your own Apex or another package is enough, and when TIA helps
---

# Do I need TIA?

Often not. Check the options in this order.

## 1. Flow can do it

For <!--n:builtin-->250<!--/n--> of the <!--n:flow-->483<!--/n--> Flow actions (<!--n:builtinpercent-->52<!--/n--> %), a formula, a resource or an element in Flow returns the same result. We compared these alternatives with the Apex methods. If there is a small difference, a note describes it. The row **Built-in** on the pages of the [TIA reference](tia-reference-guide.md) shows them. In the [method finder](finder.md?show=builtin), use the filter "Built-in alternative in Flow".

| Apex method             | In Flow                                                                        |
| ----------------------- | ------------------------------------------------------------------------------ |
| `String.contains`       | `CONTAINS(text, "word")`                                                       |
| `String.length`         | `LEN(text)`                                                                    |
| `Date.addMonths`        | `ADDMONTHS(date, 2)`                                                           |
| `Math.max`              | `MAX(number1, number2)`                                                        |
| `UserInfo.getUserEmail` | `{!$User.Email}`                                                               |
| `Decimal.format`        | Text template with the number: `1,234.50` or `1.234,50`, depending on the user |

Formulas can also skip weekends. They do not know holidays and business hours:

```text title="Add business days to a date"
date - MAX(0, MOD(date - DATE(1900, 1, 8), 7) - 4) + days
    + 2 * FLOOR((MIN(4, MOD(date - DATE(1900, 1, 8), 7)) + days) / 5)
```

```text title="Count the business days between two dates, both included"
5 * (FLOOR((date2 - DATE(1900, 1, 7)) / 7) - FLOOR((date - DATE(1900, 1, 8)) / 7))
    + MIN(5, MOD(date2 - DATE(1900, 1, 7), 7)) - MIN(5, MOD(date - DATE(1900, 1, 8), 7))
```

## 2. You write Apex anyway

If your team develops and deploys Apex, a small class with `@InvocableMethod` for the few methods you need is a good solution. You decide on the names, the error handling and the inputs, and you do not depend on a package.

## 3. There is a free component

The community site [UnofficialSF](https://unofficialsf.com/flow-actions/) and the sample app [Automation Components](https://github.com/trailheadapps/automation-components) from Salesforce have free actions for Flow, for example for collections and strings.

## 4. TIA fits

- You need several Apex methods in flows and do not want to write, test and deploy Apex.
- A flow, an integration and a component must calculate in the same way, for example with the same business hours.
- An AI agent has to calculate with your [business hours, holidays or time zones](ai-agents.md).
- A transaction needs more than 100 SOQL queries, and the usual solutions do not help. TIA has [its own limit for queries](limits.md).

These are frequent tasks without a built-in alternative:

| Task                                              | Method                                                          |
| ------------------------------------------------- | --------------------------------------------------------------- |
| Split text into a collection                      | [`System.String.split`](apex/system/string.md)                  |
| Replace or extract text with a regular expression | [`System.String.replaceAll`](apex/system/string.md)             |
| Format a date and time for a time zone            | [`System.Datetime.format`](apex/system/datetime.md)             |
| Add or measure working hours, with holidays       | [`System.BusinessHours`](apex/system/businesshours.md)          |
| Remove HTML tags                                  | [`System.String.stripHtmlTags`](apex/system/string.md)          |
| Compare similar texts                             | [`System.String.getLevenshteinDistance`](apex/system/string.md) |
| Check if a record is locked                       | [`System.Approval.isLocked`](apex/system/approval.md)           |
| Create a random number                            | [`System.Math.random`](apex/system/math.md)                     |
| Approve or reject several requests at once        | [`System.System.process`](apex/system/system.md)                |

The filter [Usable in Flow, no built-in alternative](finder.md?show=needed) of the method finder shows all <!--n:nobuiltin-->233<!--/n--> of them.

## What TIA cannot do

- **Binary data.** Flow has no data type for it. Encryption, hash values and Base64 therefore work only with [SOAP](soap.md).
- **Methods with other Apex types**, for example JSON, HTTP requests, XML or UUID. The [Apex index](apex/index.md) shows what TIA offers.
- **Flows before the save.** They cannot call any action.
- **Professional and Group Edition.** Flows cannot call Apex actions there, and the package [cannot be installed](getting-started.md#1-install-the-package).
- **More CPU time or memory.** Both are [shared by all code of a transaction](limits.md).
- **Errors for single records.** One wrong value [affects the whole batch](flow.md#errors).
- **Everyday names.** The actions have the names of the Apex methods, also in the search of Flow Builder.
