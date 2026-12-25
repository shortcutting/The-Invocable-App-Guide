---
title: Use TIA in Lightning web components
description: Import and call Apex methods of TIA in Lightning web components, with data types, errors and a complete example
---

# Use TIA in Lightning web components

You can import the methods of TIA like the Apex methods of your own classes. Each class has two of them:

| Method                     | Use                                                                                                                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `callAuraEnabledCacheable` | With `@wire` or as a function. The browser keeps the result, so the same input does not cause a second request              |
| `callAuraEnabled`          | Only as a function. Each call runs on the server. Use it for results that change, such as the current time, limits or locks |

JavaScript has its own functions for most text, number and date tasks. TIA is useful in components when the result depends on your org, for example business hours, record locks, labels or permissions, or when it must be exactly the same as in your flows.

## Call a method

The function takes an object with a list named `inputs` and returns a list of results in the same order.

=== "Function"

    ```javascript
    import { LightningElement } from "lwc";
    import isWithin from "@salesforce/apex/I1.SystemBusinessHoursIsWithinaee5c.callAuraEnabled";

    export default class OpenNow extends LightningElement {
        isOpen;

        async connectedCallback() {
            const [{ result }] = await isWithin({
                inputs: [
                    {
                        businessHoursId: "01m000000000001AAA",
                        targetDate: new Date().toISOString()
                    }
                ]
            });
            this.isOpen = result;
        }
    }
    ```

=== "Wire"

    ```javascript
    import { LightningElement, wire } from "lwc";
    import split from "@salesforce/apex/I1.SystemStringSplitbfba4.callAuraEnabledCacheable";

    export default class Tags extends LightningElement {
        inputs = [{ variableToApplyMethodOn: "red;green", regExp: ";" }];
        tags;

        @wire(split, { inputs: "$inputs" })
        wiredTags({ data }) {
            if (data) this.tags = data[0].result;
        }
    }
    ```

The names of the classes and inputs are on the pages of the [TIA reference](tia-reference-guide.md). They are the names without `IV` at the end.

In Aura components, use `c.callAuraEnabled` with `controller="I1.SystemStringSplitbfba4"`.

## Data types

| Apex     | JavaScript                          | Example                                    |
| -------- | ----------------------------------- | ------------------------------------------ |
| Date     | Text                                | `"2026-12-25"`                             |
| Datetime | Text or `Date`                      | `new Date().toISOString()`                 |
| Time     | Number: milliseconds since midnight | `37800000` for 10:30                       |
| SObject  | Object with `sobjectType`           | `{ sobjectType: "Account", Name: "Acme" }` |
| Blob     | Not available                       |                                            |

Time is different from REST: a text such as `"10:30:00.000Z"` causes an error here.

## Errors

If the method fails for one input, the whole call fails. `error.body.message` contains the message:

```javascript
try {
    const [{ result }] = await toInteger({
        inputs: [{ stringToInteger: "x" }]
    });
} catch (error) {
    this.message = error.body.message;
    // System.Integer: public static Integer valueOf(String stringToInteger) error. Message: Invalid integer: x
}
```

## Access

Users who open the component need [access to the Apex class](security.md#who-needs-access). This also applies to guest users of an Experience Cloud site.

## Complete example

The component [tiaOpenNow](https://github.com/shortcutting/The-Invocable-App-Guide/tree/main/force-app/main/default/lwc/tiaOpenNow) shows on a Lightning page if the support team is available and, if not, when it is available again. It calls two methods at the same time and handles errors.
