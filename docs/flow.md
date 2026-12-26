---
title: Use TIA in Flow
description: Names, inputs, outputs, data types, many records at once and errors of the TIA actions in Salesforce Flow
---

# Use TIA in Flow

Each Apex method is one action in Flow Builder. The action calls the method and returns its result.

## Find the action

The label of an action is the signature of the Apex method, for example **System.String.split(String regExp)**. In Flow Builder, search for the class or the method. A search for everyday words does not find the actions. Use the [method finder](finder.md) for that.

![Search for BusinessHours in Flow Builder](assets/images/flow-builder-search.png){ width="400" }

The categories start with _I1_, followed by the name of the Apex class, such as _I1 System String_.

Some Apex methods have variants with different inputs. `String.split` exists with one and with two inputs, so there are two actions.

## Inputs

| Input                   | Meaning                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| variableToApplyMethodOn | The value that the method works with. For `String.split` this is the text to split. Methods such as `Math.round` do not have this input |
| All others              | The parameters of the Apex method, with the same names                                                                                  |

The names `date`, `time`, `limit` and `sobject` are reserved in Apex. These inputs are called `vardate`, `vartime`, `varlimit` and `varsobject`.

If an input or output is a record, Flow Builder asks for the object, for example Account.

Fill every input, also those that Flow Builder does not mark as required. Most methods fail if a value is missing. For an empty text, for example to remove characters with `replaceAll`, choose the global constant **Blank Value (Empty String)**.

!!! note "API names end with IV"

    In the metadata of a flow, the names of the inputs end with `IV`, for example `regExpIV`. The names of the outputs do not. REST and Lightning web components use the names without `IV`.

## Outputs

| Output                  | Meaning                                             |
| ----------------------- | --------------------------------------------------- |
| result                  | The result of the method                            |
| variableMethodAppliedOn | The value of variableToApplyMethodOn after the call |

## Data types

| Apex                           | Flow          |
| ------------------------------ | ------------- |
| String, Id                     | Text          |
| Integer, Long, Double, Decimal | Number        |
| Boolean                        | Boolean       |
| Date                           | Date          |
| Datetime                       | Date/Time     |
| Time                           | Time          |
| SObject                        | Record        |
| List                           | Collection    |
| Blob                           | Not available |

Flow has no data type for binary data. <!--n:notflow-->19<!--/n--> methods of TIA therefore do not work in Flow, among them the encryption methods of `System.Crypto` and the Base64 methods of `System.EncodingUtil`. Their label says so. Integrations can call them with [SOAP](soap.md).

The label of eleven methods with the data type Time says the same. That is out of date: these methods work, because Flow supports [Time since Summer '25](https://help.salesforce.com/s/articleView?language=en_US&id=release-notes.rn_automate_flow_builder_manage_time_specific_data_easily_with_the_time_data_type.htm&release=256&type=5).

## Where the actions work

The actions work in screen flows, autolaunched flows, scheduled flows and record-triggered flows that run **after** the record is saved. Flows that run before the save cannot call actions.

## Many records at once

If a record-triggered flow runs for 200 records, Flow calls the action once with 200 inputs. You do not have to do anything for that. In our test with 200 accounts, one text method needed less than half a second of CPU time for the whole flow.

There is one exception: `System.Database.query` and `System.Database.countQuery` run one query for each record, so they fail if more than 100 records are saved at once. Use **Get Records** in record-triggered flows. The [other limits](limits.md) of a transaction do not depend on the number of records.

To process a collection, a loop that calls the action once per item is slow and can exceed the limits of Salesforce. Use a method that takes a collection, or a formula in the loop.

## Save the result in the record

In a record-triggered flow, add one **Update Records** element that uses the record that triggered the flow, and set the field to the result of the action, for example `{!Clean_phone.result}`. If several fields change, set all of them in this one element.

## Errors

Add a **fault path** to the action if the input can be wrong. `{!$Flow.FaultMessage}` then contains the message of the Apex method.

!!! warning "One wrong value affects the whole batch"

    Example: a record-triggered flow calls `Integer.valueOf` for ten new accounts, and one of them has the text `x`. Without a fault path, Salesforce saves none of the ten accounts. With a fault path, it saves all ten, but all of them take the fault path and none gets a result.

    So check values from users or other systems with a decision first. `REGEX({!text}, "-?[0-9]+")` is true for whole numbers.

An empty _variableToApplyMethodOn_ is different: only the flow of this record stops or takes the fault path. All other empty inputs count as a wrong value.

Add a fault path to the element that saves the result, too. If a record cannot be saved, for example because of a validation rule, only this record takes it. Without the fault path, an import that saves all records or none saves none.

## Flow metadata

Developers and coding agents can write the action directly:

```xml
<actionCalls>
    <name>Split_text</name>
    <label>Split text</label>
    <locationX>0</locationX>
    <locationY>0</locationY>
    <actionName>I1__SystemStringSplitbfba4</actionName>
    <actionType>apex</actionType>
    <flowTransactionModel>Automatic</flowTransactionModel>
    <inputParameters>
        <name>variableToApplyMethodOnIV</name>
        <value>
            <elementReference>text</elementReference>
        </value>
    </inputParameters>
    <inputParameters>
        <name>regExpIV</name>
        <value>
            <stringValue>,</stringValue>
        </value>
    </inputParameters>
    <nameSegment>I1__SystemStringSplitbfba4</nameSegment>
    <storeOutputAutomatically>true</storeOutputAutomatically>
    <versionSegment>1</versionSegment>
</actionCalls>
```

Other elements use the result as `Split_text.result`.

If an input or output is a record, the action also names the object. `T__` stands for inputs, `U__` for outputs:

```xml
<dataTypeMappings>
    <typeName>U__result</typeName>
    <typeValue>Account</typeValue>
</dataTypeMappings>
```

The API names of all actions and inputs are on the pages of the [TIA reference](tia-reference-guide.md) and in the [list as JSON](assets/data/tia-methods.json). Complete flows are in the folder [flows](https://github.com/shortcutting/The-Invocable-App-Guide/tree/main/force-app/main/default/flows) of this repository.
