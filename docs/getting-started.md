---
title: Getting started
description: Install TIA, give users access and build the first flow with an Apex method
---

# Getting started

## 1. Install the package

TIA needs an org with the Enterprise, Performance, Unlimited or Developer Edition. In Professional Edition, the installation of version <!--n:version-->63.1.0<!--/n--> fails with a message about `Approval`.

Install TIA from [AppExchange](https://appexchange.salesforce.com/appxListingDetail?listingId=fbb2c87d-242b-4766-9d64-b5ac376cea1c), first in a sandbox. The listing also shows the price.

Select **Install for Admins Only**. In most orgs, people who run a flow with TIA [do not need access](security.md#who-needs-access) to the package.

The package contains Apex classes, custom labels and one permission set. It adds no objects, fields or pages, and the installation does not change your data.

## 2. Give access to components and integrations

Skip this step if you use TIA only in flows.

Users need access to the Apex classes if they

- open a Lightning component that calls TIA,
- call TIA with [REST](rest.md) or [SOAP](soap.md), for example as an integration user.

Assign them the permission set **The Invocable App: All Apex Class Access**. If they should only use certain methods, create your [own permission set](security.md#allow-only-certain-methods).

## 3. Build your first flow

This flow splits text at commas.

1. In Setup, open **Flows** and create an **Autolaunched Flow (No Trigger)**.
2. Create two resources:
    - Variable `text`, data type Text, available for input
    - Variable `parts`, data type Text, allow multiple values, available for output
3. Add an element and enter `split`. Select **System.String.split(String regExp)**.
4. Enter a label and the two inputs:

    | Input                          | Value     |
    | ------------------------------ | --------- |
    | String variableToApplyMethodOn | `{!text}` |
    | String regExp                  | `,`       |

5. Add an **Assignment**: `{!parts}` equals the output `String[] result` of the action.
6. Save the flow and select **Debug**. Enter `red,green,blue` for `text`. The collection `parts` then has three values.

![Flow Builder with the action System.String.split and its inputs](assets/images/flow-builder-action.png)

!!! tip "Search for the Apex name"

    Flow Builder finds the actions only by the name of the Apex class and method, such as `BusinessHours` or `split`. Everyday words such as "business hours" find nothing. The [method finder](finder.md) knows them and shows you the right name.

## Next steps

- [Flow](flow.md): inputs, outputs, many records at once, errors
- [Recipes](recipes.md): eleven flows that you can deploy and adapt
- [Do I need TIA?](when-to-use.md): what Flow can do on its own
