#!/usr/bin/env node
/**
 * Compares all published versions of the Apex Reference Guide and writes data/apex-changes.json:
 * which classes and methods each release added. Needs no org and no other repository.
 *
 *   node scripts/docs/collect-changes.mjs
 *
 * The table of contents of the guide contains every method, so one request per release is enough.
 * Salesforce publishes the guide of the next release some weeks before the release.
 */
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const GUIDE = "https://developer.salesforce.com/docs/get_document/atlas.en-us";

/** Methods that every class has. */
const TRIVIAL = new Set(["equals", "hashcode", "tostring", "clone"]);

/** Uses curl like the scraper of the guide, because the site rejects the client of Node.js. */
async function fetchGuide(version) {
    await pause(2000);
    const { stdout } = await promisify(execFile)(
        "curl",
        [
            "--silent",
            "--show-error",
            "--fail",
            "--max-time",
            "60",
            `${GUIDE}.${version ? `${version}.` : ""}apexref.meta`
        ],
        { maxBuffer: 50 * 1024 * 1024 }
    );
    return JSON.parse(stdout);
}

const clean = (text) =>
    text
        .replaceAll("\u200b", "")
        .replace(/\s+/g, " ")
        .replace("publishWithAcessLevel", "publishWithAccessLevel") // typo in the guide
        .trim();

/** Classes of one version of the guide with their methods, both with their status, for example "Beta". */
function parseGuide({ toc }) {
    const classes = new Map();
    const walk = (nodes, namespace, entry, inMethods) => {
        for (const node of nodes) {
            const text = clean(node.text ?? "");
            const children = node.children ?? [];
            if (!namespace) {
                walk(children, /^(\S+) Namespace$/.exec(text)?.[1]);
            } else if (!entry) {
                // "Cursor Class (Beta)", but also "SingleEmailMessage Methods" and "RemoteObjectController"
                const title =
                    /^([\w.]+)(?: (Class|Interface|Enum|Methods))?(?: ?\((.+)\))?$/.exec(
                        text
                    );
                if (!title || (!title[2] && !children.length)) continue;
                const name = `${namespace}.${title[1]}`;
                const found = classes.get(name.toLowerCase()) ?? {
                    name,
                    kind: title[2] === "Methods" ? "Class" : title[2],
                    status: title[3],
                    methods: new Map()
                };
                classes.set(name.toLowerCase(), found);
                walk(children, namespace, found, title[2] === "Methods");
            } else {
                const method =
                    /^(\w+)\((.*?)\) ?(?:\((.+)\))?$/.exec(text) ??
                    (inMethods && /^(\w+)$/.exec(text));
                const simpleName = entry.name.split(".").at(-1);
                if (method && method[1] !== simpleName) {
                    const [, name, list = "", status] = method;
                    const parameters = list.split(",").filter((p) => p.trim());
                    const key = `${name.toLowerCase()}/${parameters.length}`;
                    if (!TRIVIAL.has(name.toLowerCase()))
                        entry.methods.set(key, [
                            ...(entry.methods.get(key) ?? []),
                            { signature: `${name}(${list})`, status }
                        ]);
                }
                walk(
                    children,
                    namespace,
                    entry,
                    inMethods || text.endsWith(" Methods")
                );
            }
        }
    };
    walk(toc[0].children ?? toc);
    return classes;
}

/** What is in the new version, but not in the old one. A renamed parameter does not count. */
function compare(before, after) {
    const change = { classes: [], methods: {}, available: {}, removed: {} };
    const add = (target, name, signature) =>
        (target[name] ??= []).push(signature);
    for (const [key, entry] of after) {
        const old = before.get(key);
        if (!old) {
            change.classes.push(
                [
                    entry.name,
                    ...(entry.kind && entry.kind !== "Class"
                        ? [entry.kind.toLowerCase()]
                        : []),
                    ...(entry.status ? [entry.status] : [])
                ].join("|")
            );
        } else if (old.status && !entry.status) {
            add(change.available, entry.name, "");
        }
        for (const [method, signatures] of entry.methods) {
            const known = old?.methods.get(method) ?? [];
            const names = new Set(known.map(({ signature }) => signature));
            if (signatures.length > known.length)
                signatures
                    .filter(({ signature }) => !names.has(signature))
                    .forEach(({ signature, status }) =>
                        add(
                            change.methods,
                            entry.name,
                            status ? `${signature}|${status}` : signature
                        )
                    );
            else if (
                known.some(({ status }) => status) &&
                !signatures.some(({ status }) => status)
            )
                add(change.available, entry.name, method);
        }
        for (const [method, signatures] of old?.methods ?? [])
            if (!entry.methods.has(method))
                signatures.forEach(({ signature }) =>
                    add(change.removed, entry.name, signature)
                );
    }
    for (const [key, { name }] of before)
        if (!after.has(key)) add(change.removed, name, "");
    return change;
}

const newest = await fetchGuide();
const versions = newest.available_versions
    .map(
        ({ doc_version: guide, release_version: api, version_text: text }) => ({
            guide,
            api,
            release: text.replace(/ \(.*/, "")
        })
    )
    .sort((a, b) => Number(a.guide) - Number(b.guide));
const releases = [];
let previous;
for (const { guide, api, release } of versions) {
    const classes = parseGuide(await fetchGuide(guide));
    if (previous)
        releases.unshift({
            release,
            api,
            guide,
            ...compare(previous, classes)
        });
    const methods = [...classes.values()].reduce(
        (sum, entry) => sum + entry.methods.size,
        0
    );
    if (methods < 2500)
        throw new Error(`Only ${methods} methods found in the guide ${guide}`);
    previous = classes;
}

/** One line per class: readable, small and with useful differences in Git. */
const object = (values) =>
    Object.keys(values).length
        ? `{\n${Object.keys(values)
              .sort((a, b) => a.localeCompare(b, "en"))
              .map(
                  (key) =>
                      `        ${JSON.stringify(key)}: ${JSON.stringify(values[key])}`
              )
              .join(",\n")}\n      }`
        : "{}";
const text = `{
  "collected": ${JSON.stringify(new Date().toISOString().slice(0, 10))},
  "since": ${JSON.stringify(versions[0].release)},
  "legend": "classes and methods: new in the guide of this release, with the status after |. available: no longer beta, developer preview or pilot, an empty text stands for the whole class. removed: no longer in the guide",
  "releases": [
${releases
    .map(
        ({
            release,
            api,
            guide,
            classes,
            methods,
            available,
            removed
        }) => `    {
      "release": ${JSON.stringify(release)},
      "api": ${JSON.stringify(api)},
      "guide": ${JSON.stringify(guide)},
      "classes": [${classes
          .sort((a, b) => a.localeCompare(b, "en"))
          .map((name) => `\n        ${JSON.stringify(name)}`)
          .join(",")}${classes.length ? "\n      " : ""}],
      "methods": ${object(methods)},
      "available": ${object(available)},
      "removed": ${object(removed)}
    }`
    )
    .join(",\n")}
  ]
}
`;
JSON.parse(text);
writeFileSync(join(root, "data/apex-changes.json"), text);
for (const { release, classes, methods, available, removed } of releases)
    console.log(
        `${release}: ${classes.length} classes, ${Object.values(methods).flat().length} methods, ${Object.values(available).flat().length} generally available, ${Object.values(removed).flat().length} removed`
    );
