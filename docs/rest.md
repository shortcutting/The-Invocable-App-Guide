---
title: Call TIA with REST
description: Request, response, data types, errors and limits of the TIA REST resources
---

# Call TIA with REST

Each method has its own REST resource. Send a list of inputs with `POST`, and you get a list of results in the same order.

You need an access token as for every request to the [REST API of Salesforce](https://developer.salesforce.com/docs/platform/api-rest/guide/intro-rest.html), and the user needs [access to the Apex class](security.md#who-needs-access).

## Request and response

```http
POST /services/apexrest/I1/System/StringSplitbfba4/ HTTP/1.1
Host: MyDomainName.my.salesforce.com
Authorization: Bearer <access token>
Content-Type: application/json

[
    { "variableToApplyMethodOn": "red, green; blue", "regExp": "\\s*[;,]\\s*" },
    { "variableToApplyMethodOn": "one", "regExp": "," }
]
```

```json
[
    {
        "variableMethodAppliedOn": "red, green; blue",
        "result": ["red", "green", "blue"]
    },
    { "variableMethodAppliedOn": "one", "result": ["one"] }
]
```

The body is always a list, also for a single input. `variableToApplyMethodOn` is the value that the method works with. The other inputs have the names of the Apex parameters.

To try it with the Salesforce CLI:

```bash
sf api request rest /services/apexrest/I1/System/StringSplitbfba4/ \
    --method POST \
    --body '[{ "variableToApplyMethodOn": "a,b", "regExp": "," }]' \
    --target-org my-org
```

The URL and an example for each method are on the pages of the [TIA reference](tia-reference-guide.md). There is also an [OpenAPI description](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/openapi/openapi.json) of all resources for API clients and code generators.

## Data types

| Apex                           | JSON             | Example                      |
| ------------------------------ | ---------------- | ---------------------------- |
| String, Id                     | Text             | `"Hello"`                    |
| Integer, Long, Double, Decimal | Number           | `42.5`                       |
| Boolean                        | Boolean          | `true`                       |
| Date                           | Text             | `"2026-12-25"`               |
| Datetime                       | Text in ISO 8601 | `"2026-12-25T14:30:00.000Z"` |
| Time                           | Text             | `"10:30:00.000Z"`            |
| List                           | List             | `["a", "b"]`                 |

Methods with records or binary data as input have no REST resource. For binary data, use [SOAP](soap.md).

## Errors

If the method fails for one input, the whole request fails with one message:

```json
[
    {
        "errorCode": "APEX_ERROR",
        "message": "I1.SystemStringSplitbfba4.SystemStringSplitbfba4Exception: System.String: public String[] split(String regExp) error. Message: Argument cannot be null.\n\n(I1)"
    }
]
```

The message does not say which input was wrong. Check the inputs before you send them, or repeat the request with smaller lists.

If the user has no access to the class, the message is "You do not have access to the Apex class named…".

## Many values

Send many values in one request instead of one request per value. Each request counts toward the daily API limit of your org. In our test, 10,000 texts in one request took about 3 seconds. The [Apex limits](https://developer.salesforce.com/docs/platform/apex-dev/references/apex-dev/apex-gov-limits.html) apply to a request, for example 10 seconds of CPU time.

## The same methods with the REST API for actions

Salesforce offers all invocable actions with REST, too. The names of the inputs are the ones of the flow, with `IV` at the end:

```http
POST /services/data/v63.0/actions/custom/apex/I1__SystemStringSplitbfba4 HTTP/1.1

{
    "inputs": [
        { "variableToApplyMethodOnIV": "red, green; blue", "regExpIV": "\\s*[;,]\\s*" }
    ]
}
```

The response has more details, such as `isSuccess` and `outputValues`. Use this resource if you already call other actions this way. The [Actions Developer Guide](https://developer.salesforce.com/docs/platform/api-action/guide/actions-obj-apex.html) describes it.
