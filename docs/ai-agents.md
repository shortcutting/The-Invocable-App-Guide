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
- **MCP**: with [Salesforce Hosted MCP Servers](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/custom-servers.html), an administrator can offer invocable methods, REST resources and autolaunched flows as tools for other AI clients. You give the tool a name and a description in Setup.

### Put the action into a flow

We recommend an autolaunched flow around the TIA action instead of the action itself:

- The agent selects tools by name and description. "Due date in business hours" says more than `System.BusinessHours.add(String businessHoursId, Datetime startDate, Long intervalMilliseconds)`.
- The flow can check the input, look up IDs and return a clear message for errors.
- The agent only sees the inputs it needs. In [Due date in business hours](recipes.md#due-date-in-business-hours), these are a date and a number of hours.

Offer only a few tools. According to Salesforce, AI clients [have difficulty selecting the right tool](https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/custom-servers.html) if there are more than a few dozen of them.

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
