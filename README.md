# TIA: The Invocable App

TIA is a managed package for Salesforce. It makes <!--n:tia-->502<!--/n--> standard Apex methods available without writing Apex: as actions in Flow, as REST resources, as methods for Lightning components and as SOAP services. All of them take a list, so one call can process many records.

This repository contains the documentation, examples, a skill for coding agents and the issues. The source code of the package is not here.

## Start here

| I want to                                         | Go to                                                                                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| find out if I can use an Apex method in Flow      | [TIA reference](docs/tia-reference-guide.md) for the methods in TIA, [Apex index](docs/apex/index.md) for all <!--n:methods-->4,904<!--/n--> documented methods |
| know what is new in Apex                          | [What is new in Apex](docs/apex/changes/index.md), a list per Salesforce release                                                                                |
| know if I need TIA at all                         | [Do I need TIA?](docs/when-to-use.md) For <!--n:builtinpercent-->52<!--/n--> % of the Flow actions, Flow has a built-in alternative                             |
| install TIA and build a flow                      | [Getting started](docs/getting-started.md)                                                                                                                      |
| copy a working example                            | [Recipes](docs/recipes.md), the flows are in [force-app](force-app/main/default/flows)                                                                          |
| call TIA with REST                                | [REST](docs/rest.md), [OpenAPI description](openapi/openapi.json)                                                                                               |
| call TIA from a Lightning web component           | [Lightning web components](docs/lwc.md)                                                                                                                         |
| use TIA with Agentforce, MCP or a coding agent    | [AI agents](docs/ai-agents.md)                                                                                                                                  |
| know who needs access and which methods are risky | [Access and security](docs/security.md)                                                                                                                         |
| report a problem or suggest something             | [Issues](https://github.com/shortcutting/The-Invocable-App-Guide/issues)                                                                                        |

This documentation describes version <!--n:version-->63.1.0<!--/n-->. TIA is available [on AppExchange](https://appexchange.salesforce.com/appxListingDetail?listingId=fbb2c87d-242b-4766-9d64-b5ac376cea1c). It is not a product of Salesforce.

## Skill for coding agents

```bash
npx skills add shortcutting/The-Invocable-App-Guide
```

The skill teaches Claude Code, Codex, Cursor and other agents to build flows, REST calls and Lightning web components with TIA. [What it contains](docs/ai-agents.md#skill-for-coding-agents)

## Work on the documentation

The site is built with [Zensical](https://zensical.org/) from the folder `docs`:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/zensical serve
```

| Folder         | Content                                                                        |
| -------------- | ------------------------------------------------------------------------------ |
| `docs`         | Pages of the site. `docs/apex` and `docs/tia-reference-guide.md` are generated |
| `data`         | Lists from which the pages are generated, [explained here](data/README.md)     |
| `scripts/docs` | Scripts that collect the data and write the pages                              |
| `skills`       | Skill for coding agents                                                        |
| `force-app`    | Example flows and components                                                   |

After a change in `data`, run `node scripts/docs/build-pages.mjs` and commit the result. The pull request fails if the generated files are out of date.
