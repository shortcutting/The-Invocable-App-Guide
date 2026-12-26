---
title: Limits
description: Which Apex limits count separately for TIA, which ones are shared, and how to use the additional SOQL queries
---

# Limits

Salesforce limits what a transaction may use, for example 100 SOQL queries. Packages that have passed the security review of Salesforce [have their own set](https://developer.salesforce.com/docs/platform/apex-dev/references/apex-dev/apex-gov-limits.html) for most of these limits. TIA is such a package: a query that TIA runs does not count for your flows and your Apex code.

## Separate and shared limits

We tested version 63.1.0 of TIA. In each test, our own code used its whole limit first, and then TIA used the same amount again:

| Limit per transaction      | Your flows and Apex code | TIA in addition |
| -------------------------- | -----------------------: | --------------: |
| SOQL queries               |                      100 |             100 |
| SOQL queries, asynchronous |                      200 |             200 |
| Records from SOQL queries  |                   50,000 |          50,000 |
| DML statements             |                      150 |             150 |

The next query of TIA stops the transaction with the message `I1:Too many SOQL queries: 101`. The prefix `I1` shows that TIA has reached its limit, not your code.

These limits are shared. TIA does not extend them:

- CPU time: 10 seconds, or 60 seconds asynchronous
- Heap size
- Duration of the transaction

## Use the additional queries

Two methods run queries: [`System.Database.query`](apex/system/database.md) returns records, `System.Database.countQuery` returns their number. No action of TIA creates or updates records, so the additional DML statements hardly matter.

=== "Flow"

    Add the action **System.Database.query(String queryString)** where the flow has too many **Get Records** elements. Select the object of the output, here Contact, and enter the query:

    ```sql
    SELECT Id, Name FROM Contact WHERE AccountId = '{!recordId}'
    ```

=== "Apex"

    ```apex
    I1.SystemDatabaseQuerya70f3.Input input = new I1.SystemDatabaseQuerya70f3.Input();
    input.queryString = 'SELECT Id, Name FROM Account LIMIT 10';
    List<Account> accounts = I1.SystemDatabaseQuerya70f3.callInvocableMethod(
        new List<I1.SystemDatabaseQuerya70f3.Input>{ input }
    )[0].result;
    ```

!!! warning "One query for each record"

    If a record-triggered flow runs for many records, both actions run one query for each record. An import with more than 100 records at once then fails. A **Get Records** element needs only one query for all of them, so keep it in record-triggered flows.

Both actions [do not check the permissions of the user](security.md#queries-at-run-time).

## Try this first

More queries do not solve the cause. Often one of these changes is enough:

- Move **Get Records** out of loops. Load all records before the loop and select the right ones in the loop.
- Use the asynchronous path of a record-triggered flow, or Queueable Apex. Both can run 200 queries.
- Store settings in custom metadata types. Queries on them do not count toward the limit.

## Actions of System.Limits

The actions of `System.Limits` run in TIA and return the values of TIA. If your flow has run 50 queries and TIA none, `System.Limits.getQueries` returns 0. Only `getCpuTime` and `getHeapSize` return the values of the whole transaction.
