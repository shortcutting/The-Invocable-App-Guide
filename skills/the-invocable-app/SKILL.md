---
name: the-invocable-app
description: Builds Salesforce flows, REST calls and Lightning web components with TIA (The Invocable App), a managed package with the namespace I1 that offers standard Apex methods as Flow actions without writing Apex. Use it when a flow has to split text, use a regular expression, format a date and time in a time zone, calculate business hours or due dates, remove HTML tags, compare similar names, check a record lock or call another Apex method; when flow metadata contains actions that start with I1__; or when somebody asks which Apex methods can be used in Flow.
metadata:
    package-version: "63.1.0"
---

# TIA: The Invocable App

TIA makes about 500 standard Apex methods available as Flow actions, REST resources and methods for Lightning components. One Apex method is one class with an API name such as `I1__SystemStringSplitbfba4`. You cannot guess these names. Always look them up in `references/methods.jsonl`.

## Steps

1. **Look for a built-in solution first.** If a formula, a global variable or a standard Flow element can do the task, use it and tell the user. The field `builtIn` in the list names an alternative for about half of the Flow actions.
2. **Check that TIA is installed** in the target org:

    ```bash
    sf package installed list --target-org <alias> --json
    ```

    Look for the namespace `I1`. This skill describes the `package-version` above. If the package is missing, stop and tell the user. TIA is available [on AppExchange](https://appexchange.salesforce.com/appxListingDetail?listingId=fbb2c87d-242b-4766-9d64-b5ac376cea1c). Do not install it without being asked. Offer an Apex class with `@InvocableMethod` as an alternative.

3. **Find the method.** The file has one method per line. Search in it instead of reading all of it (270 KB):

    ```bash
    grep -i "business" references/methods.jsonl
    grep -i '"method":"System.String.split' references/methods.jsonl
    ```

4. **Build** the flow, the request or the component:
    - Flow: read `references/flow.md`. A complete record-triggered flow is in `assets/`.
    - REST or Lightning web component: read `references/rest-and-lwc.md`.
5. **Test** the result in a sandbox or scratch org with normal values, empty values, wrong values and, for record-triggered flows, with 200 records.

## Fields of the list

| Field         | Meaning                                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `method`      | Signature in Apex. Methods with the same name and other inputs are separate entries                                                                                   |
| `description` | What the method does                                                                                                                                                  |
| `flowAction`  | `actionName` in the metadata of a flow. `null`: the method does not work in Flow                                                                                      |
| `inputs`      | Names for REST and Lightning web components. **In flow metadata, add `IV` to each name**: `regExp` → `regExpIV`. Set all of them: most methods fail if one is missing |
| `outputs`     | Names of the outputs, the same everywhere. The value of the method is `result`                                                                                        |
| `rest`        | Path for `POST`. `null`: not available with REST                                                                                                                      |
| `apexClass`   | Name for the import in Lightning web components                                                                                                                       |
| `lightning`   | `false`: not available in Lightning components                                                                                                                        |
| `example`     | Input and output from a real call                                                                                                                                     |
| `builtIn`     | Alternative in Flow without TIA. `note` describes small differences                                                                                                   |

`variableToApplyMethodOn` is the value on which an instance method works. For `text.split(",")` it is `text`.

## Rules

- One wrong or empty input fails the whole call. In a record-triggered flow, one bad record stops up to 200 others. Check values from users or other systems with a decision or formula first, and add a fault path.
- A wrong name of a time zone causes no error, the result is then in GMT. Use names with region and city, such as `America/New_York`. `EST` has no daylight saving time.
- Do not call an action in a loop. Flow already sends all records of a transaction in one call. For REST and components, send one list with all values.
- Actions work in flows that run after the save, not before the save.
- Never pass text from users, websites or agents to `System.Database.query` or `countQuery`. They run any SOQL. Only administrators should have access to their classes. Prefer the element Get Records.
- Both query actions use the SOQL limit of TIA, which is separate from the limit of the org: 100 more queries per transaction. They run one query for each record, so they fail in a record-triggered flow for more than 100 records. Suggest them only if moving Get Records out of loops and the asynchronous path are not enough. CPU time and heap size are shared.
- The actions of `System.Limits` return the values of TIA, not those of the flow. Only CPU time and heap size are the ones of the transaction.
- Methods with binary data work only with SOAP: operation `callSOAP` at `/services/Soap/class/I1/<class without I1.>`, values as Base64.
- Ask before you use methods that change something, such as `System.System.process`, `System.System.purgeOldAsyncJobs`, `System.Site.createExternalUser`, `System.FlexQueue.moveJobToFront` or `Auth.AuthToken.revokeAccess`.
- Users who call TIA with REST or a component need access to the Apex class. Users who run a flow do not in most orgs. Some older orgs still check it.
- Names of days and months and AM/PM in `System.Datetime.format` are always English.

Documentation: https://www.theinvocable.app/ · Source of this skill: https://github.com/shortcutting/The-Invocable-App-Guide
