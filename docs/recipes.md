---
title: Recipes
description: Eleven tested flows with TIA for common tasks, from splitting text to due dates in business hours
---

# Recipes

The first ten recipes are autolaunched flows that you can call as a subflow, from an agent or with REST. The last one runs when a case is created. All of them were tested with version <!--n:version-->63.1.0<!--/n--> of TIA. The results below are from these tests.

## Deploy the recipes

[Install TIA](getting-started.md) first. Then copy the flows from this repository to your org with the [Salesforce CLI](https://developer.salesforce.com/tools/salesforcecli):

```bash
git clone https://github.com/shortcutting/The-Invocable-App-Guide.git
cd The-Invocable-App-Guide
sf project deploy start --source-dir force-app/main/default/flows --target-org my-sandbox
```

In Flow Builder, the names start with "TIA Recipe". To build one of them yourself, follow the table of the recipe.

The flow for [cases](#follow-up-task-for-a-new-case) is active after the deployment and creates a task for each new case. Leave out its file if you do not want that.

## Split text

Splits text at commas and semicolons and removes the spaces around them.

|         |                                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Action  | [`System.String.split(String regExp)`](apex/system/string.md#splitstring-regexp)                                                                            |
| Inputs  | `variableToApplyMethodOn` = `{!text}`, `regExp` = `\s*[;,]\s*`                                                                                              |
| Example | `red, green; blue` → `red`, `green`, `blue`                                                                                                                 |
| Flow    | [TIA_Recipe_Split_Text](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Split_Text.flow-meta.xml) |

The separator is a [regular expression](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/regex/Pattern.html). To split at `|`, `.` or `+`, write a backslash before it: `\|`. For line breaks use `\R`. Empty parts at the end are left out.

## Format date and time

Writes a date and time with a pattern in the time zone of your choice, for example for emails and text messages. In the format and time zone of the running user, a text template with the date and time is enough.

|                                                    |                                                                                                                                                                         |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Action                                             | [`System.Datetime.format(String dateFormatString, String timezone)`](apex/system/datetime.md#formatstring-dateformatstring-string-timezone)                             |
| Inputs                                             | `variableToApplyMethodOn` = `{!dateTime}`, `dateFormatString` = `dd.MM.yyyy HH:mm`, `timezone` = `Europe/Berlin`                                                        |
| Example                                            | `2026-12-25T14:30:00Z` → `25.12.2026 15:30`                                                                                                                             |
| With `EEEE, MMMM d, h:mm a` and `America/New_York` | `Friday, December 25, 9:30 AM`                                                                                                                                          |
| Flow                                               | [TIA_Recipe_Format_Date_Time](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Format_Date_Time.flow-meta.xml) |

The letters of the pattern are explained in the [Java documentation](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/text/SimpleDateFormat.html). The names of days and months and AM/PM are always English, also for users with another language. For other languages, use a pattern with numbers only.

Write the time zone with region and city, such as `America/New_York`. A wrong name, for example `America/New York`, causes no error: the result is then in GMT. `EST` has no daylight saving time.

## Due date in business hours

Adds working hours to a date and time. Closed hours and holidays do not count. If only weekends matter, a [formula](when-to-use.md#1-flow-can-do-it) is enough.

|                        |                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before                 | **Get Records**: Business Hours by name                                                                                                                 |
| Formula `milliseconds` | `{!hours} * 3600000`                                                                                                                                    |
| Action                 | [`System.BusinessHours.add(…)`](apex/system/businesshours.md#addstring-businesshoursid-datetime-startdate-long-intervalmilliseconds)                    |
| Inputs                 | `businessHoursId` = ID of the business hours, `startDate` = `{!start}`, `intervalMilliseconds` = `{!milliseconds}`                                      |
| Example                | Wednesday, December 23, 3 PM + 8 hours → Thursday, December 24, 3 PM                                                                                    |
| Flow                   | [TIA_Recipe_Due_Date](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Due_Date.flow-meta.xml) |

The flow also returns the due date as text in the time zone of the business hours: `Thursday, December 24, 2026, 3:00 PM`. A second action, [`System.Datetime.format`](#format-date-and-time), writes it. This is useful for emails and [AI agents](ai-agents.md#put-the-action-into-a-flow).

In the examples of this and the next two recipes, the business hours are Monday to Friday from 9 AM to 5 PM in the time zone Europe/Berlin, and December 25 is a holiday. In a flow for cases, you can use the business hours of the case instead of looking them up.

## Working time between two dates

Calculates the working hours between two dates, for example the response time of a case.

|                 |                                                                                                                                                                 |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before          | **Get Records**: Business Hours by name                                                                                                                         |
| Action          | [`System.BusinessHours.diff(…)`](apex/system/businesshours.md#diffstring-businesshoursid-datetime-startdate-datetime-enddate)                                   |
| Inputs          | `businessHoursId` = ID of the business hours, `startDate` = `{!start}`, `endDate` = `{!end}`                                                                    |
| Formula `hours` | `{!Measure_working_time.result} / 3600000`                                                                                                                      |
| Example         | Wednesday, December 23, 3 PM to Monday, December 28, 10:30 AM → 11.5 hours                                                                                      |
| Flow            | [TIA_Recipe_Working_Time](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Working_Time.flow-meta.xml) |

The flow also returns the time as text: `11 h 30 min`.

## Are we open?

Checks if a date and time is within the business hours and when the team is available again.

|         |                                                                                                                                                                                                                                                           |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before  | **Get Records**: Business Hours by name                                                                                                                                                                                                                   |
| Actions | [`System.BusinessHours.isWithin(…)`](apex/system/businesshours.md#iswithinstring-businesshoursid-datetime-targetdate) and [`System.BusinessHours.nextStartDate(…)`](apex/system/businesshours.md#nextstartdatestring-businesshoursid-datetime-targetdate) |
| Inputs  | `businessHoursId` = ID of the business hours, `targetDate` = `{!$Flow.CurrentDateTime}`                                                                                                                                                                   |
| Example | Friday, December 25, 11 AM → closed, open again on Monday, December 28, 9 AM                                                                                                                                                                              |
| Flow    | [TIA_Recipe_Open_Now](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Open_Now.flow-meta.xml)                                                                                                   |

The flow also returns the next opening as text: `Monday, December 28, 2026, 9:00 AM`.

There is also a [Lightning web component](lwc.md#complete-example) for this task.

## Extract a value from text

Finds a value in text with a regular expression, for example an order number in an email.

|                 |                                                                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Action          | [`System.String.replaceAll(String regExp, String replacement)`](apex/system/string.md#replaceallstring-regexp-string-replacement)                                 |
| Inputs          | `variableToApplyMethodOn` = `{!text}`, `regExp` = `(?s).*?Order\s+(?:No\.\s*)?([A-Z0-9-]+).*`, `replacement` = `$1`                                               |
| Formula `found` | `IF({!Extract.result} = {!text}, "", {!Extract.result})`                                                                                                          |
| Example         | `Hello, please cancel Order No. A-4711 today.` → `A-4711`                                                                                                         |
| Flow            | [TIA_Recipe_Extract_Value](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Extract_Value.flow-meta.xml) |

The expression describes the whole text, and the value is in the first pair of parentheses. `$1` replaces the whole text with it. If the text does not match, the action returns the text unchanged. The formula turns this into an empty value.

If the value is between two fixed markers, `System.String.substringBetween` is simpler.

## Clean a phone number

Keeps only the digits and the plus sign.

|         |                                                                                                                                                                             |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Action  | [`System.String.replaceAll(String regExp, String replacement)`](apex/system/string.md#replaceallstring-regexp-string-replacement)                                           |
| Inputs  | `variableToApplyMethodOn` = `{!phone}`, `regExp` = `[^0-9+]`, `replacement` = Blank Value (Empty String)                                                                    |
| Example | `+49 (30) 123-456` → `+4930123456`                                                                                                                                          |
| Flow    | [TIA_Recipe_Clean_Phone_Number](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Clean_Phone_Number.flow-meta.xml) |

## Plain text from rich text

Removes the HTML tags from a rich text field or an email.

|         |                                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Action  | [`System.String.stripHtmlTags()`](apex/system/string.md#striphtmltags)                                                                                      |
| Input   | `variableToApplyMethodOn` = `{!richText}`                                                                                                                   |
| Example | `<p>Hello <b>World</b></p><p>M&uuml;ller &amp; Co</p>` → `Hello World Müller & Co`                                                                          |
| Flow    | [TIA_Recipe_Plain_Text](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Plain_Text.flow-meta.xml) |

## Compare names

Calculates how similar two names are, for example to find duplicates.

|                                     |                                                                                                                                                                   |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formulas `lowerName1`, `lowerName2` | `LOWER(TRIM({!name1}))`, `LOWER(TRIM({!name2}))`                                                                                                                  |
| Action                              | [`System.String.getLevenshteinDistance(String stringToCompare)`](apex/system/string.md#getlevenshteindistancestring-stringtocompare)                              |
| Inputs                              | `variableToApplyMethodOn` = `{!lowerName1}`, `stringToCompare` = `{!lowerName2}`                                                                                  |
| Formula `percent`                   | `(1 - {!Count_changes.result} / MAX(LEN({!lowerName1}), LEN({!lowerName2}), 1)) * 100`                                                                            |
| Example                             | `Meyer GmbH` and `meier GmbH` → 90 %                                                                                                                              |
| Flow                                | [TIA_Recipe_Similar_Names](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Similar_Names.flow-meta.xml) |

The method counts how many characters must change to get from one text to the other. It is good for typing errors, but not for abbreviations: `Acme Corporation` and `Acme Corp.` are only 56 % similar.

## Is the record locked?

Checks if a record is locked, for example by an approval process, before a flow tries to change it.

|         |                                                                                                                                                                   |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Setting | In Setup, open **Process Automation Settings** and select **Enable record locking and unlocking in Apex**                                                         |
| Action  | [`System.Approval.isLocked(Id id)`](apex/system/approval.md#islockedid-id)                                                                                        |
| Input   | `id` = `{!recordId}`                                                                                                                                              |
| Example | Locked account → true                                                                                                                                             |
| Flow    | [TIA_Recipe_Record_Locked](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Record_Locked.flow-meta.xml) |

Without the setting, the action fails with the message "Apex approval lock/unlock api preference not enabled".

## Follow-up task for a new case

A complete record-triggered flow. It creates a task for each new case, due after 8 working hours.

|                        |                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start                  | Case, created, after the record is saved                                                                                                                            |
| Before                 | **Get Records**: the default business hours                                                                                                                         |
| Formula `milliseconds` | `{!workingHours} * 3600000`                                                                                                                                         |
| Action                 | [`System.BusinessHours.add(…)`](apex/system/businesshours.md#addstring-businesshoursid-datetime-startdate-long-intervalmilliseconds)                                |
| Fault path             | Creates the task without a date and writes the error message to the description                                                                                     |
| Formula `dueDate`      | `DATEVALUE({!Add_working_time.result})`                                                                                                                             |
| Test                   | 200 cases in one transaction: 200 tasks, 0.4 seconds of CPU time, one query                                                                                         |
| Flow                   | [TIA_Recipe_Case_Follow_Up](https://github.com/shortcutting/The-Invocable-App-Guide/blob/main/force-app/main/default/flows/TIA_Recipe_Case_Follow_Up.flow-meta.xml) |

This flow is active after the deployment and then runs for all new cases of the org. If your cases have their own business hours, use the field **Business Hours** of the case instead of the default ones.
