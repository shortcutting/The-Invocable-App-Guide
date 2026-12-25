# TIA in flow metadata

## Action

```xml
<actionCalls>
    <name>Split_text</name>
    <label>Split text</label>
    <locationX>176</locationX>
    <locationY>134</locationY>
    <actionName>I1__SystemStringSplitbfba4</actionName>
    <actionType>apex</actionType>
    <connector>
        <targetReference>Next_element</targetReference>
    </connector>
    <faultConnector>
        <targetReference>Handle_error</targetReference>
    </faultConnector>
    <flowTransactionModel>CurrentTransaction</flowTransactionModel>
    <inputParameters>
        <name>variableToApplyMethodOnIV</name>
        <value>
            <elementReference>text</elementReference>
        </value>
    </inputParameters>
    <inputParameters>
        <name>regExpIV</name>
        <value>
            <stringValue>\s*[;,]\s*</stringValue>
        </value>
    </inputParameters>
    <nameSegment>I1__SystemStringSplitbfba4</nameSegment>
    <storeOutputAutomatically>true</storeOutputAutomatically>
    <versionSegment>1</versionSegment>
</actionCalls>
```

- `actionName` and `nameSegment` are the value of `flowAction` in the list, with two underscores after `I1`.
- The names of the inputs end with `IV`. The names of the outputs do not.
- Other elements read the result with `Split_text.result`. No extra variable is necessary.
- Values: `stringValue`, `numberValue`, `booleanValue`, `dateValue`, `dateTimeValue` or `elementReference`. An input for a List needs an `elementReference` to a collection.
- Set every input. For an empty text, write `<stringValue></stringValue>`. `$GlobalConstant.EmptyString` does not deploy here, and without the input the action fails with `Argument cannot be null`.
- Elements of the same kind must stand together in the file, for example all `actionCalls`, then all `assignments`.
- `CurrentTransaction` is the usual value for `flowTransactionModel` in record-triggered flows, `Automatic` in screen flows.
- Use the API version of the project for `apiVersion`.
- Set `CanvasMode` to `AUTO_LAYOUT_CANVAS` as in the example in `assets/`. Flow Builder then arranges the elements, and all locations can be 0. If a fault path leads back to an element of the main path, add `<isGoTo>true</isGoTo>` to its connector.

## Data types

| Apex                           | Flow                                                          |
| ------------------------------ | ------------------------------------------------------------- |
| String, Id                     | String                                                        |
| Integer, Long, Double, Decimal | Number                                                        |
| Boolean, Date                  | Boolean, Date                                                 |
| Datetime                       | DateTime                                                      |
| Time                           | Time. Works although the label of some actions says otherwise |
| SObject                        | Record, see below                                             |
| List                           | Collection                                                    |
| Blob                           | Not available, `flowAction` is `null`                         |

## Records as input or output

Methods with `SObject` need the object in the action, `T__` plus the name of the input or `U__` plus the name of the output:

```xml
<dataTypeMappings>
    <typeName>U__result</typeName>
    <typeValue>Account</typeValue>
</dataTypeMappings>
```

## Save the result in the record that started the flow

One element for all fields that change:

```xml
<recordUpdates>
    <name>Save_phone</name>
    <label>Save phone</label>
    <locationX>0</locationX>
    <locationY>0</locationY>
    <faultConnector>
        <targetReference>Handle_error</targetReference>
    </faultConnector>
    <inputAssignments>
        <field>Phone</field>
        <value>
            <elementReference>Clean_phone.result</elementReference>
        </value>
    </inputAssignments>
    <inputReference>$Record</inputReference>
</recordUpdates>
```

## Errors

| What happens                                                                | With a fault path                                                   | Without a fault path                                                                     |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A value is wrong, or an input other than `variableToApplyMethodOn` is empty | **All** records of the batch take it, and none of them has a result | **No** record of the batch is saved                                                      |
| `variableToApplyMethodOn` is empty                                          | Only this record takes it                                           | This record is not saved. The others are only saved if the import allows partial success |
| Update Records fails, for example because of a validation rule              | Only this record takes it                                           | Same as above                                                                            |

`$Flow.FaultMessage` contains the message.

So filter bad values before the action, for example with a decision and `REGEX({!text}, "-?[0-9]+")`, and add a fault path to the action and to the element that saves.

## Frequent tasks without TIA

These solutions were tested in a scratch org.

| Task                                                                             | In Flow                                                                                                                                                                                       |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add business days, only weekends matter                                          | Formula `{!date} - MAX(0, MOD({!date} - DATE(1900, 1, 8), 7) - 4) + {!days} + 2 * FLOOR((MIN(4, MOD({!date} - DATE(1900, 1, 8), 7)) + {!days}) / 5)`                                          |
| Count business days between two dates, only weekends matter, both dates included | Formula `5 * (FLOOR(({!date2} - DATE(1900, 1, 7)) / 7) - FLOOR(({!date} - DATE(1900, 1, 8)) / 7)) + MIN(5, MOD({!date2} - DATE(1900, 1, 7), 7)) - MIN(5, MOD({!date} - DATE(1900, 1, 8), 7))` |
| Write a number or a date and time in the format of the user                      | Text template with the resource. A date without a time gets the name of the month                                                                                                             |
| Remove duplicates from a collection                                              | Loop. In an Assignment element, remove the current item from a second collection with `RemoveAll` and put it there again with `Add`                                                           |
| Copy a record                                                                    | Assignment of the record to a second record variable, then an empty ID, then Create Records                                                                                                   |

## Frequent tasks

| Task                         | Method                                              | Notes                                                                                                                                                                                    |
| ---------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Split text                   | `System.String.split(String regExp)`                | Regular expression: `[\|]` for a pipe, `\R` for line breaks. Empty parts at the end are left out                                                                                         |
| Extract a value              | `System.String.replaceAll`                          | `regExp` describes the whole text: `(?s).*?Order\s+(?:No\.\s*)?([A-Z0-9-]+).*`, `replacement` is `$1`. Without a match, the text comes back unchanged: compare the result with the input |
| Keep only certain characters | `System.String.replaceAll`                          | `[^0-9+]`, and `replacement` is `<stringValue></stringValue>`                                                                                                                            |
| Add working hours            | `System.BusinessHours.add`                          | Milliseconds: `{!hours} * 3600000`. Get the ID with Get Records on `BusinessHours`                                                                                                       |
| Measure working hours        | `System.BusinessHours.diff`                         | Result in milliseconds                                                                                                                                                                   |
| Format date and time         | `System.Datetime.format` with pattern and time zone | `dd.MM.yyyy HH:mm` and `Europe/Berlin`, or `EEEE, MMMM d, h:mm a` and `America/New_York`. A wrong name such as `America/New York` causes no error, the result is then in GMT             |
| Similar names                | `System.String.getLevenshteinDistance`              | Similarity: `1 - distance / MAX(LEN(a), LEN(b), 1)`. Compare in lower case                                                                                                               |
| Record locked                | `System.Approval.isLocked(Id id)`                   | Needs the setting "Enable record locking and unlocking in Apex" in Process Automation Settings                                                                                           |

Do not double backslashes in flow metadata. Escape `&` as `&amp;` and `<` as `&lt;`.

## Use a flow or an action in Agentforce

In an Agent Script, `target` is `flow://` plus the API name of an autolaunched flow, or `apex://` plus the API name of the TIA action:

```yaml
actions:
    measure_business_hours:
        description: "Measures the working time between two dates. Closed hours, weekends and holidays do not count."
        target: "flow://TIA_Recipe_Working_Time"
        inputs:
            start: datetime
                description: "Start"
                is_required: True
            end: datetime
                description: "End"
                is_required: True
            businessHoursName: string
                description: "Name of the business hours in Setup"
                is_required: True
        outputs:
            workingTime: string
                description: "Working time between start and end in hours and minutes"
    split_text:
        description: "Splits a text into a list."
        target: "apex://I1__SystemStringSplitbfba4"
        inputs:
            variableToApplyMethodOnIV: string
                description: "Text to split"
                is_required: True
            regExpIV: string
                description: "Regular expression of the separator, for example \\s*[;,]\\s*"
                is_required: True
        outputs:
            result: list[string]
                description: "The parts of the text"
```

- Prefer a flow: its inputs have understandable names, and it can look up IDs and check values.
- Return dates and durations as finished text, such as `Tuesday, December 22, 2026, 12:50 PM` and `31 h 35 min`, and tell the agent to copy it. Models make mistakes when they rewrite `2026-12-22T11:50:00Z` or 31.58 hours.
- Start the instructions with "Call an action first, for every question." Without it, an agent can calculate the answer itself, although the instructions say "Always use an action". Name the outputs to copy, and in which format and time zone to pass dates: `2026-12-24T16:00:00+01:00`.
- Write what to do after an error in the description of the output, not in the instructions. As the last instruction, it can make the agent behave as if it had already called the action.
- A complete, tested agent is in the folder [`aiAuthoringBundles/TIA_Business_Hours`](https://github.com/shortcutting/The-Invocable-App-Guide/tree/main/force-app/main/default/aiAuthoringBundles/TIA_Business_Hours).
- Test it with real actions: `sf agent preview start --authoring-bundle <name> --use-live-actions --target-org <alias> --json`, then `sf agent preview send --authoring-bundle <name> --session-id <id> --utterance "<question>" --target-org <alias> --json`. Compare the answers with results that you calculated in another way, and check in `.sfdx/agents/<name>/sessions/*/traces` that the agent called the action.

## Offer a flow as a tool for other AI clients (MCP)

An autolaunched flow can become a tool of a [Salesforce Hosted MCP Server](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/custom-servers.html). `assets/TIABusinessHours.mcpServerDefinition-meta.xml` is a complete, tested example with four tools. It needs the flows [TIA_Recipe_Due_Date and others](https://github.com/shortcutting/The-Invocable-App-Guide/tree/main/force-app/main/default/flows).

- Folder `mcpServerDefinitions`. The file name is the API name of the server: 2 to 40 letters and digits, no underscore.
- `apiIdentifier` is `fa:flow-` plus the API name of the flow, for example `fa:flow-My_Flow`, and `operation` is `My_Flow`. A TIA action without a flow has the prefix `aa:apex-`, for example `aa:apex-I1__SystemStringSplitbfba4`. Prefer a flow: its inputs have understandable names, and it can check them.
- `descriptionOverride` tells the agent when to use the tool. Write what the tool does and one typical question. The descriptions of the flow variables become the descriptions of the inputs.
- Set `readOnly` to `true` only if the flow changes nothing.
- A new server is not active after the deployment. An administrator activates it in Setup, **MCP Servers**, and registers the AI client in the app **Headless Toolkit**. Tell the user about both steps.

## Deploy and test

```bash
sf project deploy start --source-dir force-app/main/default/flows --target-org <alias>

# run a single action. The names end with IV
sf api request rest /services/data/v63.0/actions/custom/apex/I1__SystemStringSplitbfba4 --method POST \
    --body '{"inputs":[{"variableToApplyMethodOnIV":"a,b","regExpIV":","}]}' --target-org <alias>

# run an autolaunched flow, one entry per interview
sf api request rest /services/data/v63.0/actions/custom/flow/My_Flow --method POST \
    --body '{"inputs":[{"text":"red, green"},{"text":""}]}' --target-org <alias>
```

Test a record-triggered flow with 200 records, one of them with a bad value. This example leaves no records behind:

```apex
List<Case> cases = new List<Case>();
for (Integer i = 0; i < 200; i++) {
    cases.add(new Case(Subject = i == 0 ? null : 'Test ' + i));
}
Savepoint beforeTest = Database.setSavepoint();
insert cases;
System.debug('CPU time: ' + Limits.getCpuTime() + ' ms');
System.debug([SELECT Subject, ActivityDate, Description FROM Task WHERE WhatId IN :cases LIMIT 5]);
Database.rollback(beforeTest);
```

```bash
sf apex run --file test.apex --target-org <alias> | grep USER_DEBUG
```

`assets/TIA_Recipe_Case_Follow_Up.flow-meta.xml` is a complete, tested, record-triggered flow with Get Records, action, fault path and Create Records. The example above tests it.
