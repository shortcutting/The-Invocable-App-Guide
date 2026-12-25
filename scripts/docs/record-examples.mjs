#!/usr/bin/env node
/**
 * Calls the methods in data/examples.json with their sample input and stores what the org returns.
 * So the examples in the documentation are real results. The calls only read data.
 *
 * Usage: node scripts/docs/record-examples.mjs --org <alias of an org with the package> [--business-hours Support]
 *
 * "$BH" in the sample input stands for the ID of the business hours. The recorded examples were made with
 * business hours from Monday to Friday, 9:00 to 17:00 in Europe/Berlin, and a user with the locale
 * English (United States) and the time zone America/Los_Angeles.
 */
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { typedKey } from "./shared.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const file = join(root, "data/examples.json");
const { values: options } = parseArgs({
    options: {
        org: { type: "string" },
        "business-hours": { type: "string", default: "Support" }
    }
});
if (!options.org) throw new Error("Please pass --org.");

const run = promisify(execFile);
const sf = async (...args) =>
    JSON.parse(
        (await run("sf", [...args, "--target-org", options.org])).stdout
    );
const { result } = await sf(
    "data",
    "query",
    "--json",
    "--query",
    `SELECT Id FROM BusinessHours WHERE Name = '${options["business-hours"].replaceAll("'", "\\'")}'`
);
const [hours] = result.records;

const { methods } = JSON.parse(
    readFileSync(join(root, "data/tia-methods.json"), "utf8")
);
const examples = JSON.parse(readFileSync(file, "utf8"));
const byKey = new Map(
    methods.map((method) => [typedKey(method.method), method])
);

const unknown = Object.keys(examples).filter((key) => !byKey.get(key)?.rest);
if (unknown.length) throw new Error(`No REST method for ${unknown.join(", ")}`);

/** The IDs of the records are different in every org. */
const withoutIds = (value) =>
    Array.isArray(value)
        ? value.map(withoutIds)
        : value?.attributes
          ? Object.fromEntries(
                Object.entries(value).filter(
                    ([name]) => name !== "attributes" && name !== "Id"
                )
            )
          : value;

let failed = 0;
const queue = Object.entries(examples);
await Promise.all(
    Array.from({ length: 8 }, async () => {
        for (let next = queue.shift(); next; next = queue.shift()) {
            const [key, example] = next;
            const { rest, inputs } = byKey.get(key);
            if (inputs.length !== example.input.length)
                throw new Error(`${key} needs ${inputs.length} inputs`);
            const body = JSON.stringify([
                Object.fromEntries(
                    inputs.map(({ name }, index) => [
                        name,
                        example.input[index] === "$BH"
                            ? hours.Id
                            : example.input[index]
                    ])
                )
            ]);
            try {
                const [output] = await sf(
                    "api",
                    "request",
                    "rest",
                    rest,
                    "--method",
                    "POST",
                    "--body",
                    body
                );
                example.output = withoutIds(output.result ?? null);
            } catch (error) {
                failed++;
                console.error(`${key}: ${error.stdout || error.message}`);
            }
        }
    })
);
writeFileSync(
    file,
    `{\n${Object.entries(examples)
        .map(
            ([key, value]) =>
                `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`
        )
        .join(",\n")}\n}\n`
);
console.log(
    `${Object.keys(examples).length - failed} examples recorded, ${failed} failed`
);
