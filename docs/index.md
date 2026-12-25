---
title: TIA, The Invocable App
description: Documentation of TIA, a Salesforce package that makes standard Apex methods available in Flow, REST and Lightning web components
hide:
    - navigation
    - toc
---

# TIA: The Invocable App

Apex can do things that Flow cannot: split text, add working hours to a date, read an order number from an email, check if a record is locked. TIA is a managed package for Salesforce that makes <!--n:tia-->502<!--/n--> of these standard Apex methods available without writing Apex.

<form class="finder-home" action="finder/" role="search">
    <label for="home-query">Find an Apex method</label>
    <input class="finder-input" id="home-query" type="search" name="q" placeholder="split text, business hours, format date …" autocomplete="off" />
    <button class="md-button md-button--primary" type="submit">Search</button>
</form>

## Where you can call the methods

| Where                                         |                   Methods | Guide                                      |
| --------------------------------------------- | ------------------------: | ------------------------------------------ |
| Flow, Agentforce and the REST API for actions | <!--n:flow-->483<!--/n--> | [Flow](flow.md), [AI agents](ai-agents.md) |
| Lightning web components and Aura components  | <!--n:aura-->483<!--/n--> | [Lightning web components](lwc.md)         |
| REST                                          | <!--n:rest-->465<!--/n--> | [REST](rest.md)                            |
| SOAP                                          | <!--n:soap-->502<!--/n--> | WSDL of the Apex class in Setup            |

Every method takes a list and returns a list. One call can therefore process many values or records.

## Examples

| Task                                                                | Input                                           | Method                     | Result                                    |
| ------------------------------------------------------------------- | ----------------------------------------------- | -------------------------- | ----------------------------------------- |
| [Split text](recipes.md#split-text)                                 | `red, green; blue`                              | `System.String.split`      | Collection with `red`, `green` and `blue` |
| [Due date in business hours](recipes.md#due-date-in-business-hours) | Wednesday 3 PM, 8 hours, open from 9 AM to 5 PM | `System.BusinessHours.add` | Thursday 3 PM                             |
| [Extract a value from text](recipes.md#extract-a-value-from-text)   | `please cancel Order No. A-4711 today`          | `System.String.replaceAll` | `A-4711`                                  |
| [Format date and time](recipes.md#format-date-and-time)             | `2026-12-25T14:30:00Z`                          | `System.Datetime.format`   | `25.12.2026 15:30`                        |

## Do you need it?

Not always. For <!--n:builtin-->250<!--/n--> of the <!--n:flow-->483<!--/n--> Flow actions, Flow has a formula, a resource or an element that returns the same. This documentation names it for each method. Read [Do I need TIA?](when-to-use.md) before you install the package.

## What else you find here

- [Method finder](finder.md) and [Apex index](apex/index.md): <!--n:methods-->4,904<!--/n--> documented Apex methods, where Salesforce lists them and whether TIA offers them
- [What is new in Apex](apex/changes/index.md): new classes and methods per Salesforce release since <!--n:firstrelease-->Winter '22<!--/n-->, <!--n:releasemethods-->36<!--/n--> methods in <!--n:release-->Winter '27<!--/n-->
- [Recipes](recipes.md): eleven tested flows for common tasks
- [Skill for coding agents](ai-agents.md#skill-for-coding-agents), [llms.txt](llms.txt) and [all methods as JSON](assets/data/tia-methods.json)

This documentation describes version <!--n:version-->63.1.0<!--/n-->. TIA is not a product of Salesforce.
