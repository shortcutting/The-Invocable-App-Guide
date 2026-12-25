---
title: TIA and AI agents
description: Use Apex methods as actions in Agentforce and as MCP tools, and build flows with TIA with the help of coding agents
---

# TIA and AI agents

There are two kinds of agents that can use TIA: agents that work **in** your org, such as Agentforce, and coding agents that **build** flows and components for you.

## Agents in your org

Language models are not reliable at exact work: working days between two dates, time zones, rounding, comparing or splitting long text. An action always returns the same result for the same input.

You can add the actions of TIA to an agent in two ways:

- **Agentforce**: an agent action can call an [invocable Apex method](https://developer.salesforce.com/docs/ai/agentforce/guide/agent-invocablemethod.html) or an autolaunched flow.
- **MCP**: with [Salesforce Hosted MCP Servers](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/custom-servers.html), an administrator can offer invocable methods and autolaunched flows as tools for other AI clients, such as Claude or Cursor. [An example](#example-business-hours-for-an-mcp-client) is below.

### Put the action into a flow

We recommend an autolaunched flow around the TIA action instead of the action itself:

- The agent selects tools by name and description. "Due date in business hours" says more than `System.BusinessHours.add(String businessHoursId, Datetime startDate, Long intervalMilliseconds)`.
- The flow can check the input, look up IDs and return a clear message for errors.
- The agent only sees the inputs it needs. In [Due date in business hours](recipes.md#due-date-in-business-hours), these are a date and a number of hours.

Offer only a few tools. According to Salesforce, AI clients [have difficulty selecting the right tool](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/custom-servers.html) if there are more than a few dozen of them.

### Example: business hours for an MCP client

A language model does not know the business hours and holidays in your org. This example gives an MCP client four tools for them. Each tool is one of the [recipes](recipes.md):

| Tool                     | Question that it answers                                | Recipe                                                                      |
| ------------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------- |
| `add_business_hours`     | When is the reply due if we have 8 working hours?       | [Due date in business hours](recipes.md#due-date-in-business-hours)         |
| `measure_business_hours` | How many working hours did we need for the first reply? | [Working time between two dates](recipes.md#working-time-between-two-dates) |
| `check_opening_hours`    | Is the team available now, and if not, when?            | [Are we open?](recipes.md#are-we-open)                                      |
| `format_date_time`       | What time is that for the customer in New York?         | [Format date and time](recipes.md#format-date-and-time)                     |

1. [Install TIA](getting-started.md). Then copy the recipes and the [definition of the MCP server](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/mcpServerDefinitions/TIABusinessHours.mcpServerDefinition-meta.xml) to your org:

    ```bash
    git clone https://github.com/shortcutting/The-Invocable-App-Guide.git
    cd The-Invocable-App-Guide
    sf project deploy start --target-org my-sandbox \
        --source-dir force-app/main/default/flows \
        --source-dir force-app/main/default/mcpServerDefinitions
    ```

2. In Setup, open **MCP Servers**, select **TIA Business Hours** and click **Activate**. The page also shows the URL of the server.
3. Assign the permission set **Manage Headless Toolkit** to yourself, open the app **Headless Toolkit** and register your AI client. You need its redirect URL. At the end, you get a consumer key.
4. Add the URL and the consumer key to the client. Salesforce describes the steps for [Claude, Cursor, Postman and others](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/client-connection-overview.html).

We tested this with TIA <!--n:version-->63.1.0<!--/n--> in an Enterprise Edition scratch org. In a production org, Salesforce [requires usage-based billing](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/setup-overview.html) to register an agent.

!!! note "Good to know"

    - The tools need the name of the business hours, for example `Default`. Write it in the instructions of the agent.
    - Dates in the answers are in GMT. The agent can convert them with `format_date_time`.
    - If a value is wrong, the client gets the error message of the Apex method.
    - To change the tools in Setup, deactivate the server first.

To offer your own flow, click **Add Server Assets** on the page of a server, then **Add Tools**. The flows are in the list **Flows**, the actions of TIA in the list **Apex actions**. The tools run with the permissions of the user who signed in. Mark tools that only read or calculate as read-only, because [some clients ask for a confirmation](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/general-best-practices.html) otherwise.

### Methods that are useful for agents

| Task                                           | Method                                                          |
| ---------------------------------------------- | --------------------------------------------------------------- |
| Due dates and response times in business hours | [`System.BusinessHours`](apex/system/businesshours.md)          |
| Date and time in the time zone of the customer | [`System.Datetime.format`](apex/system/datetime.md)             |
| Read an order or invoice number from an email  | [`System.String.replaceAll`](apex/system/string.md)             |
| Compare names, for example to find duplicates  | [`System.String.getLevenshteinDistance`](apex/system/string.md) |
| Text without HTML tags                         | [`System.String.stripHtmlTags`](apex/system/string.md)          |
| Check if a record is locked                    | [`System.Approval.isLocked`](apex/system/approval.md)           |

### Methods that do not belong in an agent

Do not give an agent access to `System.Database.query`. It would run any query that the agent, or a person who talks to it, writes. The same applies to the methods that [change data](security.md#methods-that-change-something).

## Skill for coding agents

A skill is a folder with instructions that coding agents load when they need them. The skill in this repository explains how to write flows, REST calls and Lightning web components with TIA. It contains the API names of all <!--n:tia-->502<!--/n--> methods and tells the agent to prefer a built-in formula if there is one.

```bash
npx skills add shortcutting/The-Invocable-App-Guide
```

The command works with Claude Code, Codex, Cursor, GitHub Copilot and other agents that support the open [Agent Skills](https://agentskills.io/) format. You can also copy the folder [skills/the-invocable-app](https://github.com/shortcutting/The-Invocable-App-Guide/tree/main/skills/the-invocable-app) to the skills folder of your agent.

Then describe what you need, for example:

> Build a record-triggered flow for new cases. It sets the field Due Date to 8 working hours after the creation, based on the business hours of the case.

## Files for agents

| File                                                                                                                | Content                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [llms.txt](llms.txt)                                                                                                | Overview of this documentation for language models                                                             |
| [tia-methods.json](assets/data/tia-methods.json)                                                                    | All methods of TIA with description, API names, inputs, outputs, example and built-in alternative              |
| [apex-index.json](https://raw.githubusercontent.com/shortcutting/The-Invocable-App-Guide/main/data/apex-index.json) | <!--n:methods-->4,904<!--/n--> documented Apex methods, where Salesforce lists them and the matching TIA class |
| [openapi.json](https://raw.githubusercontent.com/shortcutting/The-Invocable-App-Guide/main/openapi/openapi.json)    | OpenAPI description of the REST resources                                                                      |
