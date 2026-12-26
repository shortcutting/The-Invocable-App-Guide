---
title: Access and security
description: Which users need access to TIA, how to allow only certain methods and which methods to use with care
---

# Access and security

## What the package does

- TIA calls the standard Apex methods and returns their results. It stores nothing.
- It sends no data to other servers and makes no callouts.
- It has no objects, fields, triggers, scheduled jobs or settings.
- The Apex classes are declared as `inherited sharing`. They use the sharing rules of their caller.

## Who needs access

| Use                                                  | Access to the Apex class                                                                                                                                                                                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Run a flow that contains a TIA action                | Not necessary in most orgs. Salesforce [has disabled this check](https://developer.salesforce.com/docs/platform/api-metadata/references/meta-types/metadata-flowsettings.html#isflowapexcontextretired), only some older orgs still have it |
| Build a flow with TIA                                | Administrators have it after the installation. Assign the permission set to other people who build flows                                                                                                                                    |
| Open a Lightning component that calls TIA            | Necessary                                                                                                                                                                                                                                   |
| Call TIA with REST, SOAP or the REST API for actions | Necessary                                                                                                                                                                                                                                   |

Without access, users see "You do not have access to the Apex class named…".

The permission set **The Invocable App: All Apex Class Access** contains all classes of the package.

## Allow only certain methods

For integration users and for users of components, we recommend a permission set of your own that contains only the methods they need:

1. In Setup, open **Permission Sets** and select **New**.
2. Open **Apex Class Access**, select **Edit** and add the classes, for example `I1.SystemStringSplitbfba4`. The names are in the [TIA reference](tia-reference-guide.md).
3. Assign the permission set to the users.

As metadata:

```xml
<PermissionSet xmlns="http://soap.sforce.com/2006/04/metadata">
    <label>TIA: Split Text</label>
    <classAccesses>
        <apexClass>I1__SystemStringSplitbfba4</apexClass>
        <enabled>true</enabled>
    </classAccesses>
</PermissionSet>
```

Each class contains one method, so you can decide for each method who may use it.

## Methods to use with care

### Queries at run time

`System.Database.query` runs any SOQL query and returns the records. `System.Database.countQuery` returns their number. Both do not check if the user may see the object or the field.

- Never use them with text that a user, a website or an AI agent can write.
- Users with access to the Apex class can run their own queries with REST. Give access to the classes `SystemDatabaseQuerya70f3` and `SystemDatabaseCountQuery67afa` only to users who need it, and never to guest users.
- If the package was installed for all users, every user has this access. To change that, open the class in Setup, select **Security** and remove the profiles.
- In a flow, prefer **Get Records**. If you need the action, write the query in the flow and escape values with `System.String.escapeSingleQuotes`.

### Methods that change something

Most methods only calculate or read. These methods change data or settings:

| Method                                                                                                      | Effect                                                       |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `Auth.AuthToken.revokeAccess`                                                                               | Ends the access of a user to an external service             |
| `Cache.Org.remove`, `Cache.Session.remove`                                                                  | Deletes values from the platform cache                       |
| `System.FlexQueue.moveAfterJob`, `moveBeforeJob`, `moveJobToEnd`, `moveJobToFront`                          | Changes the order of waiting batch jobs                      |
| `System.Network.createExternalUserAsync`, `createRecordAsync`                                               | Creates users and records                                    |
| `System.Network.loadAllPackageDefaultNetworkDashboardSettings`, `loadAllPackageDefaultNetworkPulseSettings` | Changes the reports and dashboards of Experience Cloud sites |
| `System.Site.createExternalUser`, `createPersonAccountPortalUser`, `createPortalUser`                       | Creates users of Experience Cloud sites                      |
| `System.Site.forgotPassword`                                                                                | Sends an email to reset the password of a user               |
| `System.System.process`, `submit`                                                                           | Approves, rejects or submits records                         |
| `System.System.purgeOldAsyncJobs`                                                                           | Deletes finished asynchronous jobs                           |
| `System.UserManagement.sendAsyncEmailConfirmation`                                                          | Sends an email to a user                                     |

Give access to these classes only to users who need them, and do not offer them to AI agents.

## Report a security problem

Please do not write security problems in a public issue. Send an email to the address in the [imprint](imprint.md).
