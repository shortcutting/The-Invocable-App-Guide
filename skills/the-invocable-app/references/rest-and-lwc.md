# TIA with REST and in Lightning web components

Both take a list of inputs and return a list of results in the same order. Use the names from the list as they are, without `IV`.

## REST

```bash
sf api request rest /services/apexrest/I1/System/StringSplitbfba4/ --method POST \
    --body '[{"variableToApplyMethodOn":"a,b","regExp":","}]' --target-org <alias>
# [{"variableMethodAppliedOn":"a,b","result":["a","b"]}]
```

- The path is the field `rest` in the list. The body is always a list.
- Send many values in one request. 10,000 texts take about 3 seconds.
- Date: `"2026-12-25"`, Datetime: `"2026-12-25T14:30:00Z"`, Time: `"10:30:00.000Z"`.
- In JSON, double each backslash of a regular expression: `"\\s*[;,]\\s*"`.
- If one input fails, the request fails with `errorCode` `APEX_ERROR` and one message. It does not say which input was wrong.
- The REST API for actions works, too: `/services/data/v63.0/actions/custom/apex/<flowAction>` with `{"inputs":[…]}`. There, the names end with `IV`.

## Lightning web component

```javascript
import split from "@salesforce/apex/I1.SystemStringSplitbfba4.callAuraEnabledCacheable";

const [{ result }] = await split({
    inputs: [{ variableToApplyMethodOn: "a,b", regExp: "," }]
});
```

- `callAuraEnabledCacheable` works with `@wire` and keeps the result in the browser. Use `callAuraEnabled` for results that change, such as business hours at the current time, locks or limits.
- For `@wire`, pass `{ inputs: "$inputs" }` with an array property.
- Time is a number here: milliseconds since midnight. Text causes an error.
- A record needs `sobjectType`: `{ sobjectType: "Account", Name: "Acme" }`.
- Errors: `error.body.message`.
- Use the functions of JavaScript for simple text, number and date tasks. TIA is useful for results that depend on the org.
- `assets/tiaOpenNow` is a complete, tested component.

## Access

The user needs access to the Apex class. Create a permission set with only the classes that are used:

```xml
<PermissionSet xmlns="http://soap.sforce.com/2006/04/metadata">
    <label>TIA: Split Text</label>
    <classAccesses>
        <apexClass>I1__SystemStringSplitbfba4</apexClass>
        <enabled>true</enabled>
    </classAccesses>
</PermissionSet>
```
