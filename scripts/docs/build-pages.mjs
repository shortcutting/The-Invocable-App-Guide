#!/usr/bin/env node
/**
 * Writes the generated parts of the documentation from the data folder. Has no dependencies.
 *
 *   node scripts/docs/build-pages.mjs
 *
 * Generated: docs/apex with the pages per release, docs/tia-reference-guide.md, docs/assets/data, docs/llms.txt, the list of
 * methods, the version and the examples of the skill and the numbers between <!--n:name--> and
 * <!--/n--> in all other pages.
 */
import {
    cpSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    rmSync,
    statSync,
    writeFileSync
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parameterNames, parameterTypes, typedKey } from "./shared.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const docs = join(root, "docs");
const read = (file) =>
    JSON.parse(readFileSync(join(root, "data", file), "utf8"));
const RAW =
    "https://raw.githubusercontent.com/shortcutting/The-Invocable-App-Guide/main";

const { collected, classes } = read("apex-index.json");
const { classes: undocumented } = read("apex-undocumented.json");
const { version, methods: tiaMethods } = read("tia-methods.json");
const descriptions = read("descriptions.json");
const alternatives = read("flow-alternatives.json");
const examples = read("examples.json");
const { collected: compared, since, releases } = read("apex-changes.json");
const { highlights, older } = read("apex-changes-notes.json");

/* ---------------------------------------------------------------- data */

const usesBinaryData = ({ inputs, outputs }) =>
    [...inputs, ...outputs].some(({ type }) => /\bBlob\b/i.test(type));

/** Everything about a method of the package in one object. */
const tia = new Map(
    tiaMethods.map((method) => {
        const [name] = method.method.split("(");
        const key = typedKey(method.method);
        const count = parameterTypes(method.method).length;
        const example = examples[key];
        return [
            method.class,
            {
                ...method,
                name,
                key,
                // binary data cannot be passed to Lightning components
                aura: method.aura && !usesBinaryData(method),
                cacheable: method.cacheable && !usesBinaryData(method),
                description: descriptions[name],
                alternative: method.flow
                    ? (alternatives[key] ?? alternatives[`${name}/${count}`])
                    : undefined,
                example: example && {
                    input: Object.fromEntries(
                        method.inputs.map(({ name: input }, index) => [
                            input,
                            example.input[index] === "$BH"
                                ? "01m…"
                                : example.input[index]
                        ])
                    ),
                    output: example.output
                }
            }
        ];
    })
);
const withoutDescription = [...tia.values()].filter(
    ({ description }) => !description
);
if (withoutDescription.length)
    throw new Error(
        `No description for ${withoutDescription.map(({ name }) => name).join(", ")}`
    );
const used = new Set(
    [...tia.values()].flatMap(({ name, key, method }) => [
        key,
        `${name}/${parameterTypes(method).length}`
    ])
);
const unusedAlternatives = Object.keys(alternatives).filter(
    (key) => !used.has(key)
);
if (unusedAlternatives.length)
    throw new Error(
        `Alternatives without a method: ${unusedAlternatives.join(", ")}`
    );

const flowMethods = [...tia.values()].filter(({ flow }) => flow);
const sum = (list, count) =>
    list.reduce((total, entry) => total + count(entry), 0);
const allMethods = classes.flatMap(({ methods }) => methods);
const number = (value) => value.toLocaleString("en-US");
const numbers = {
    version,
    collected,
    tia: tia.size,
    flow: flowMethods.length,
    notflow: tia.size - flowMethods.length,
    rest: [...tia.values()].filter(({ rest }) => rest).length,
    aura: [...tia.values()].filter(({ aura }) => aura).length,
    soap: [...tia.values()].filter(({ soap }) => soap).length,
    builtin: flowMethods.filter(({ alternative }) => alternative).length,
    builtinpercent: Math.round(
        (100 * flowMethods.filter(({ alternative }) => alternative).length) /
            flowMethods.length
    ),
    nobuiltin: flowMethods.filter(({ alternative }) => !alternative).length,
    classes: classes.length,
    methods: allMethods.length,
    guide: allMethods.filter(({ sources }) => sources.includes("R")).length,
    jorje: allMethods.filter(({ sources }) => sources.includes("J")).length,
    completions: allMethods.filter(({ sources }) => sources.includes("C"))
        .length,
    notinguide: allMethods.filter(({ sources }) => !sources.includes("R"))
        .length,
    onlyguide: allMethods.filter(({ sources }) => sources === "R").length,
    differs: allMethods.filter(({ platform }) => platform).length,
    otherclasses: undocumented.length,
    othermethods: sum(undocumented, ({ methods }) => methods.length)
};

/* ---------------------------------------------------------------- helpers */

const files = new Map();
const page = (path, text) => files.set(path, `${text.trim()}\n`);
/** The same rule as GitHub and Python-Markdown use for headings. */
const slug = (text) =>
    text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s/g, "-");
const code = (text) => {
    const fence = "`".repeat(
        Math.max(
            0,
            ...[...text.matchAll(/`+/g)].map(([ticks]) => ticks.length)
        ) + 1
    );
    const space = fence.length > 1 || text.startsWith("`") ? " " : "";
    return `${fence}${space}${text.replaceAll("|", "\\|")}${space}${fence}`;
};
const text = (value) =>
    value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll("|", "\\|");
const mark = (value) => (value ? "✓" : "–");
const withStatus = (label, status) => (status ? `${label} (${status})` : label);
/** "Messaging.InboundEmail.Header" becomes "messaging/inboundemail-header". */
const classPath = (name) =>
    name.toLowerCase().replace(".", "/").replaceAll(".", "-");
const table = (head, rows) =>
    [
        `| ${head.join(" | ")} |`,
        `| ${head.map((cell) => (/^(Guide|jorje|Tooling|Flow|REST|LWC|LWC cached|SOAP|Built-in)$/.test(cell) ? ":-:" : /^(Methods|Classes|TIA)$/.test(cell) ? "--:" : "---")).join(" | ")} |`,
        ...rows.map((row) => `| ${row.join(" | ")} |`)
    ].join("\n");
const typeOf = (type) =>
    type
        .replace(/^sObject$/i, "SObject")
        .replace(/^string$/, "String")
        .replace(/^ID\b/, "Id");
const generated =
    "<!-- generated by scripts/docs/build-pages.mjs, please do not edit -->";

/* ---------------------------------------------------------------- what is new per release */

const documented = new Map(
    classes.map((entry) => [entry.class.toLowerCase(), entry])
);
/** Release that added a method of the index, with the status in that release. */
const addedIn = new Map();
/** "split(regExp, limit)" becomes "split/2". */
const methodKey = (signature) =>
    `${signature.split("(")[0].toLowerCase()}/${parameterNames(signature).length}`;

/**
 * Finds the methods of the index for new signatures of the guide. The guide has only the names of
 * the parameters. They can differ from the names in the platform, so the rest is matched by number.
 */
function findMethods(className, signatures) {
    const found = new Map();
    const inIndex = documented.get(className.toLowerCase())?.methods ?? [];
    for (const [key, group] of Map.groupBy(signatures, methodKey)) {
        let candidates = inIndex.filter(
            ({ signature }) => methodKey(signature) === key
        );
        const take = (signature, method) => {
            found.set(signature, method);
            candidates = candidates.filter((candidate) => candidate !== method);
        };
        for (const signature of group) {
            const same = candidates.find(
                (method) =>
                    String(parameterNames(method.signature)) ===
                    String(parameterNames(signature))
            );
            if (same) take(signature, same);
        }
        const rest = group.filter((signature) => !found.has(signature));
        if (rest.length === candidates.length)
            rest.forEach((signature) => take(signature, candidates[0]));
    }
    return found;
}

/** The changes of a release, without the classes and methods that are older than their entry in the guide. */
const changes = releases.map((release, position) => {
    const notes = { ...older[release.api] };
    const known = new Set();
    const note = (...keys) => {
        const key = keys.find((name) => name in notes);
        known.add(key);
        return notes[key];
    };
    const kinds = new Map(
        release.classes.map((entry) => {
            const [name, ...rest] = entry.split("|");
            const kind = rest.find((word) => /^(enum|interface)$/.test(word));
            return [
                name,
                { kind: kind ?? "class", status: rest.find((w) => w !== kind) }
            ];
        })
    );
    const methods = Object.entries(release.methods).flatMap(([name, list]) => {
        const signatures = list.map((entry) => entry.split("|")[0]);
        const found = findMethods(name, signatures);
        return list.map((entry) => {
            const [signature, status] = entry.split("|");
            return {
                class: name,
                signature,
                status,
                method: found.get(signature),
                olderSince: note(`${name}.${signature}`, name)
            };
        });
    });
    const olderClasses = new Set(
        methods
            .filter(({ olderSince }) => olderSince)
            .map(({ class: name }) => name)
    );
    const types = [...kinds].map(([name, { kind, status }]) => ({
        class: name,
        kind,
        status,
        olderSince:
            note(name) ??
            (olderClasses.has(name)
                ? methods.find(
                      (method) => method.class === name && method.olderSince
                  ).olderSince
                : undefined)
    }));
    const unused = Object.keys(notes).filter((key) => !known.has(key));
    if (unused.length)
        throw new Error(
            `Notes for ${release.release} without a change: ${unused.join(", ")}`
        );
    return {
        ...release,
        before: releases[position + 1]?.release ?? since,
        page: slug(release.release),
        methods,
        types
    };
});
changes.toReversed().forEach((change, position) => {
    const later = changes.slice(0, changes.length - 1 - position);
    for (const { class: name, status, method, olderSince } of change.methods) {
        if (!method || addedIn.has(method)) continue;
        const nowAvailable = later.some(({ available }) =>
            available[name]?.some(
                (key) => !key || key === methodKey(method.signature)
            )
        );
        const type = change.types.find((entry) => entry.class === name);
        const release = olderSince ?? change.release;
        addedIn.set(method, {
            release,
            page: changes.find((entry) => entry.release === release)?.page,
            status: nowAvailable ? undefined : (status ?? type?.status)
        });
    }
});
const [latest] = changes;
const fresh = (list) => list.filter(({ olderSince }) => !olderSince);
Object.assign(numbers, {
    release: latest.release,
    releaseapi: latest.api,
    releasemethods: fresh(latest.methods).length,
    releaseclasses: fresh(latest.types).length,
    firstrelease: changes.at(-1).release
});

/* ---------------------------------------------------------------- pages of the classes */

const whyNotFlow = (method) =>
    usesBinaryData(method)
        ? "not usable, Flow has no data type for binary data (Blob)"
        : "not usable";

function tiaSection(method) {
    const className = method.name.slice(0, method.name.lastIndexOf("."));
    const signature = method.method.slice(className.length + 1);
    const [namespace, shortName] = className.split(".");
    const inputs =
        method.inputs
            .map(({ name, type }) => `${code(name)} ${typeOf(type)}`)
            .join("<br>") || "none";
    const outputs = method.outputs
        .map(({ name, type }) => `${code(name)} ${text(typeOf(type))}`)
        .join("<br>");
    const { alternative, example } = method;
    const rows = [
        [
            "**Flow**",
            method.flow
                ? `${code(`I1__${method.class}`)} in the category *I1 ${namespace} ${shortName}*${method.outdatedLabel ? "<br>The label still says that the method is not usable in Flow. That is out of date, Flow supports the data type Time since Summer '25" : ""}`
                : whyNotFlow(method)
        ],
        [
            "**REST**",
            method.rest ? code(`POST ${method.rest}`) : "not available"
        ],
        [
            "**LWC, Aura**",
            method.aura
                ? `${code(`@salesforce/apex/I1.${method.class}.callAuraEnabledCacheable`)} or ${code(".callAuraEnabled")}`
                : "not available, binary data cannot be passed to components"
        ],
        [
            "**SOAP**",
            method.soap
                ? `${code("callSOAP")} at ${code(`/services/Soap/class/I1/${method.class}`)}`
                : "not available"
        ],
        ["**Inputs**", text(inputs).replaceAll("&lt;br>", "<br>")],
        ["**Outputs**", outputs],
        ...(example
            ? [
                  [
                      "**Example**",
                      `${code(JSON.stringify([example.input]))}<br>→ ${code(JSON.stringify(example.output))}`
                  ]
              ]
            : []),
        ...(alternative
            ? [
                  [
                      "**Built-in**",
                      `${alternative.type === "resource" ? (alternative.use.startsWith("{!") ? code(alternative.use) : text(alternative.use)) : code(alternative.use)}${alternative.note ? `<br>${text(alternative.note)}` : ""}`
                  ]
              ]
            : [])
    ];
    return `### ${code(signature)}\n\n${text(method.description)}.\n\n| | |\n| --- | --- |\n${rows.map((row) => `| ${row.join(" | ")} |`).join("\n")}`;
}

function classPage({ class: name, url, methods, constructors = [] }) {
    const own = methods.filter((method) => method.tia);
    const signature = (method) => {
        const label = code(method.signature);
        const link = method.tia
            ? `[${label}](#${slug(tia.get(method.tia).method.slice(name.length + 1))})`
            : method.url
              ? `[${label}](${method.url})`
              : label;
        const added = addedIn.get(method);
        return [
            link,
            ...(method.platform
                ? [`in the platform: ${code(method.platform)}`]
                : []),
            ...(added
                ? [
                      `new in ${withStatus(added.page ? `[${added.release}](../changes/${added.page}.md)` : added.release, added.status)}`
                  ]
                : [])
        ].join("<br>");
    };
    const sources = ({ sources: from }) =>
        ["R", "J", "C"].map((source) => mark(from.includes(source)));
    const head = ["Method", "Returns", "Guide", "jorje", "Tooling"];
    const list = own.length
        ? table(
              [
                  ...head,
                  "Flow",
                  "REST",
                  "LWC",
                  "LWC cached",
                  "SOAP",
                  "Built-in"
              ],
              methods.map((method) => {
                  const entry = tia.get(method.tia) ?? {};
                  return [
                      signature(method),
                      code(method.returns),
                      ...sources(method),
                      mark(entry.flow),
                      mark(entry.rest),
                      mark(entry.aura),
                      mark(entry.cacheable),
                      mark(entry.soap),
                      mark(entry.alternative)
                  ];
              })
          )
        : table(
              head,
              methods.map((method) => [
                  signature(method),
                  code(method.returns),
                  ...sources(method)
              ])
          );
    const [namespace] = name.split(".");
    const parts = [
        `---\ntitle: ${name}\ndescription: ${own.length ? `Methods of the Apex class ${name} and how to call them in Flow, with REST and in Lightning web components` : `Methods of the Apex class ${name} and where Salesforce lists them`}\nhide:\n    - navigation\n---`,
        generated,
        `# ${name}`,
        `${own.length ? `TIA ${version} offers **${own.length} of ${methods.length}** methods of this class.` : `TIA ${version} has no methods of this class.`} [Apex Reference Guide](${url}) · [Namespace ${namespace}](index.md) · [Meaning of the columns](../index.md#columns)`
    ];
    if (methods.length) parts.push("## Methods", list);
    if (constructors.length) {
        parts.push(
            "## Constructors",
            table(
                ["Constructor", "Guide", "jorje", "Tooling"],
                constructors.map((constructor) => [
                    constructor.url
                        ? `[${code(name + constructor.signature)}](${constructor.url})`
                        : code(name + constructor.signature),
                    ...sources(constructor)
                ])
            )
        );
    }
    if (own.length) {
        const sections = own.map((method) => tia.get(method.tia));
        parts.push(
            "## Methods with TIA",
            `In Flow Builder, search for the name of the method when you add an action. The API names of the inputs end with ${code("IV")} in Flow, for example ${code(`${sections.find(({ inputs }) => inputs.length)?.inputs[0].name ?? "name"}IV`)}. REST, Lightning web components and SOAP use the names in the tables. More: [Flow](../../flow.md), [REST](../../rest.md), [Lightning web components](../../lwc.md), [SOAP](../../soap.md).`,
            ...sections.map(tiaSection)
        );
    }
    return parts.join("\n\n");
}

const namespaces = Map.groupBy(
    classes,
    ({ class: name }) => name.split(".")[0]
);
for (const [namespace, members] of namespaces) {
    const folder = `apex/${namespace.toLowerCase()}`;
    for (const entry of members)
        page(`apex/${classPath(entry.class)}.md`, classPage(entry));
    const own = sum(
        members,
        ({ methods }) => methods.filter((method) => method.tia).length
    );
    page(
        `${folder}/index.md`,
        [
            `---\ntitle: Namespace ${namespace}\ndescription: Documented Apex classes in the namespace ${namespace}\nhide:\n    - navigation\n---`,
            generated,
            `# Namespace ${namespace}`,
            `${members.length} documented ${members.length === 1 ? "class" : "classes"} with ${number(sum(members, ({ methods }) => methods.length))} methods. TIA ${version} offers ${own || "none"} of them. [All namespaces](../index.md)`,
            table(
                ["Class", "Methods", "TIA"],
                members.map(({ class: name, methods }) => [
                    `[${name.slice(namespace.length + 1)}](${classPath(name).split("/")[1]}.md)`,
                    String(methods.length),
                    String(methods.filter((method) => method.tia).length || "–")
                ])
            )
        ].join("\n\n")
    );
}

page(
    "apex/index.md",
    `---
title: Apex index
description: All documented Apex classes and methods, where Salesforce lists them and which of them you can call in Flow, REST and Lightning web components
---

${generated}

# Apex index

${number(numbers.classes)} documented Apex classes with ${number(numbers.methods)} methods, compared across three sources of Salesforce and with TIA ${version}. Collected on ${collected}. If you look for a certain method, use the [method finder](../finder.md). The latest additions are in [What is new in Apex](changes/index.md).

## Columns

| Column | Meaning |
| --- | --- |
| Guide | The method is in the [Apex Reference Guide](https://developer.salesforce.com/docs/platform/apex-ref/references/apex-ref/apex-ref-guide.html) |
| jorje | The Apex language server knows the method. It is part of the [Salesforce extensions for Visual Studio Code](https://github.com/forcedotcom/salesforcedx-vscode) |
| Tooling | The [completions resource of the Tooling API](https://developer.salesforce.com/docs/platform/api-tooling/guide/intro-rest-resources.html) returns the method |
| Flow | TIA has an invocable action (\`@InvocableMethod\`) for the method that you can use in Flow, Agentforce and the REST API for actions |
| REST | TIA has an Apex REST resource (\`@HttpPost\`) for the method |
| LWC, LWC cached | TIA has a method for Lightning web components and Aura components (\`@AuraEnabled\`), without and with client-side cache |
| SOAP | TIA has a SOAP web service (\`webservice\`) for the method |
| Built-in | You do not need TIA: a formula, a resource or an element in Flow does the same |

"In the platform" below a signature means that the guide and the other two sources name different types. "New in" names the release that added the method, if that was ${numbers.firstrelease} or later. The list per release is in [What is new in Apex](changes/index.md).

## What the comparison shows

| | Methods |
| --- | --: |
| In the documented classes | ${number(numbers.methods)} |
| In the Apex Reference Guide | ${number(numbers.guide)} |
| Known to the Apex language server (jorje) | ${number(numbers.jorje)} |
| In the completions of the Tooling API | ${number(numbers.completions)} |
| In the platform, but not in the guide | ${number(numbers.notinguide)} |
| Only in the guide | ${number(numbers.onlyguide)} |
| Other parameter types in the guide than in the platform | ${number(numbers.differs)} |

Another ${number(numbers.otherclasses)} classes with ${number(numbers.othermethods)} methods are in the platform, but not in the guide at all, for example the classes for Slack. They are not listed here. The [method finder](../finder.md) finds them, too. Salesforce can change or remove undocumented classes and methods without notice.

Methods that every class has, such as \`equals\` and \`hashCode\`, do not count.

## Namespaces

${table(
    ["Namespace", "Classes", "Methods", "TIA"],
    [...namespaces]
        .sort(([a], [b]) => a.localeCompare(b, "en", { sensitivity: "base" }))
        .map(([namespace, members]) => [
            `[${namespace}](${namespace.toLowerCase()}/index.md)`,
            String(members.length),
            number(sum(members, ({ methods }) => methods.length)),
            String(
                sum(
                    members,
                    ({ methods }) =>
                        methods.filter((method) => method.tia).length
                ) || "–"
            )
        ])
)}`
);

/* ---------------------------------------------------------------- pages of the releases */

/** System first, because most of the classes that everybody uses are there. */
const byNamespace = (a, b) =>
    Number(b.startsWith("System.")) - Number(a.startsWith("System.")) ||
    a.localeCompare(b, "en", { sensitivity: "base" });
const classLink = (name) => {
    const label = name.replaceAll(".", ".<wbr>"); // breaks on small screens
    return documented.has(name.toLowerCase())
        ? `[${label}](../${classPath(name)}.md)`
        : label;
};
const changedMethod = ({ signature, status, method }) => {
    const label = code(method?.signature ?? signature);
    return withStatus(
        method?.url ? `[${label}](${method.url})` : label,
        status
    );
};
const plural = (count, one, many = `${one}s`) =>
    `${number(count)} ${count === 1 ? one : many}`;

function releasePage({ release, api, before, methods, types, ...rest }) {
    const typeOfName = new Map(types.map((entry) => [entry.class, entry]));
    const groups = (list) =>
        [...Map.groupBy(list, (entry) => entry.class)].sort(([a], [b]) =>
            byNamespace(a, b)
        );
    const methodTable = (list) =>
        table(
            ["Class", "New methods"],
            groups(list).map(([name, group]) => {
                const type = typeOfName.get(name);
                return [
                    type && !type.olderSince
                        ? `${classLink(name)}<br>${withStatus(`new ${type.kind}`, type.status)}`
                        : classLink(name),
                    group.map(changedMethod).join("<br>")
                ];
            })
        );
    const isConnect = (entry) => entry.class.startsWith("ConnectApi.");
    const all = fresh(methods);
    const common = all.filter((entry) => !isConnect(entry));
    const connect = all.filter(isConnect);
    const withMethods = new Set(methods.map((entry) => entry.class));
    const others = fresh(types).filter(
        (entry) => !withMethods.has(entry.class)
    );
    const available = Object.entries(rest.available)
        .sort(([a], [b]) => byNamespace(a, b))
        .map(([name, keys]) => {
            const names = new Map(
                (documented.get(name.toLowerCase())?.methods ?? []).map(
                    ({ signature }) => [
                        methodKey(signature),
                        signature.split("(")[0]
                    ]
                )
            );
            const list = [
                ...new Set(
                    keys
                        .filter(Boolean)
                        .map((key) => names.get(key) ?? key.split("/")[0])
                )
            ];
            return `- ${classLink(name)}${list.length ? `: ${list.map(code).join(", ")}` : ""}`;
        });
    const olderTypes = types.filter(
        (entry) => entry.olderSince && !withMethods.has(entry.class)
    );
    const olderRows = groups([
        ...methods.filter(({ olderSince }) => olderSince),
        ...olderTypes
    ]).map(([name, group]) => [
        classLink(name),
        group
            .map((entry) =>
                entry.signature ? changedMethod(entry) : entry.kind
            )
            .join("<br>"),
        [...new Set(group.map(({ olderSince }) => olderSince))].join(", ")
    ]);
    const removed = Object.entries(rest.removed)
        .filter(([, list]) => list.includes(""))
        .map(([name]) => `- ${classLink(name)}`);
    return [
        `---\ntitle: New Apex methods in ${release}\ndescription: New Apex classes and methods in Salesforce ${release}, API version ${api}\nhide:\n    - navigation\n---`,
        generated,
        `# New Apex classes and methods in ${release}`,
        `${plural(fresh(types).length, "class", "classes")} and ${plural(all.length, "method")} are new in the Apex Reference Guide for API version ${api}, compared with the guide for ${before}.${olderRows.length ? " Others are only [new in the guide](#new-in-the-guide-but-older), the platform had them before." : ""} [All releases](index.md)`,
        highlights[api],
        ...(common.length ? ["## New methods", methodTable(common)] : []),
        ...(connect.length
            ? ["## New methods in ConnectApi", methodTable(connect)]
            : []),
        ...(others.length
            ? [
                  "## Other new classes",
                  others
                      .sort((a, b) => byNamespace(a.class, b.class))
                      .map(
                          ({ class: name, kind, status }) =>
                              `- ${withStatus(`${classLink(name)}${kind === "class" ? "" : `, ${kind}`}`, status)}`
                      )
                      .join("\n")
              ]
            : []),
        ...(available.length
            ? [
                  "## Generally available",
                  "These classes and methods had the status beta, developer preview or pilot before.",
                  available.join("\n")
              ]
            : []),
        ...(olderRows.length
            ? [
                  "## New in the guide, but older",
                  "The platform listed these classes and methods before the guide described them. That does not mean that Salesforce supported them at that time.",
                  table(
                      ["Class", "In the guide now", "In the platform since"],
                      olderRows
                  )
              ]
            : []),
        ...(removed.length
            ? ["## No longer in the guide", removed.join("\n")]
            : [])
    ]
        .filter(Boolean)
        .join("\n\n");
}
for (const change of changes)
    page(`apex/changes/${change.page}.md`, releasePage(change));

page(
    "apex/changes/index.md",
    `---
title: What is new in Apex
description: New Apex classes and methods per Salesforce release since ${numbers.firstrelease}, from the Apex Reference Guide
---

${generated}

# What is new in Apex

The classes and methods that Salesforce added to the Apex Reference Guide per release, from ${numbers.firstrelease} to ${numbers.release}. Compared on ${compared}.

${table(
    ["Release", "Classes", "Methods", "Worth knowing"],
    changes.map(({ release, api, page: path, methods, types }) => [
        `[${release.replace(" ", "&nbsp;")}](${path}.md)<br>API ${api}`,
        number(fresh(types).length),
        number(fresh(methods).length),
        text(highlights[api] ?? "")
    ])
)}

## How to read the list

- Interfaces and enumerations count as classes. A new variant of a method with other parameters counts as a new method, a renamed parameter does not.
- Some classes and methods were in the platform before the guide described them. They do not count here. The page of the release lists them separately. This comparison uses the completions of the Tooling API and the Apex language server since the end of 2023. Entries up to Winter '24 can therefore be older than they look.
- The list does not show methods that only behave differently. For these changes read the [release notes](https://help.salesforce.com/s/articleView?id=release-notes.salesforce_release_notes.htm&type=5) of Salesforce.
- Salesforce publishes the guide some weeks before the release.

The data is also available [as JSON](${RAW}/data/apex-changes.json). In the [Apex index](../index.md) you find the release below the signature of the method.`
);

/* ---------------------------------------------------------------- list of all methods of the package */

const byClass = Map.groupBy([...tia.values()], ({ name }) =>
    name.slice(0, name.lastIndexOf("."))
);
page(
    "tia-reference-guide.md",
    `---
title: TIA reference
description: All Apex methods that TIA ${version} offers in Flow, REST, Lightning web components and SOAP
---

${generated}

# TIA reference

All ${tia.size} methods of TIA ${version}. ${numbers.flow} of them work in Flow, ${numbers.rest} with REST, ${numbers.aura} in Lightning components and ${numbers.soap} with SOAP. For ${numbers.builtin} of the Flow actions there is a [built-in alternative](when-to-use.md), marked with "built-in". You can also download the list [as JSON](assets/data/tia-methods.json).

| Column | Where you can call the method | In Apex |
| --- | --- | --- |
| [Flow](flow.md) | Actions in Flow Builder and Agentforce, REST API for actions | \`@InvocableMethod\` |
| [REST](rest.md) | \`POST /services/apexrest/I1/…\` | \`@HttpPost\` |
| [LWC](lwc.md) | Lightning web components and Aura components | \`@AuraEnabled\` |
| [SOAP](soap.md) | \`callSOAP\` at \`/services/Soap/class/I1/…\` | \`webservice\` |

${[...byClass]
    .map(
        ([name, methods]) => `## ${name}

${table(
    ["Method", "What it does", "Flow", "REST", "LWC", "SOAP"],
    methods.map((method) => {
        const signature = method.method.slice(name.length + 1);
        return [
            `[${code(signature)}](${`apex/${classPath(name)}.md`}#${slug(signature)})`,
            `${text(method.description)}${method.alternative ? " · *built-in*" : ""}`,
            mark(method.flow),
            mark(method.rest),
            mark(method.aura),
            mark(method.soap)
        ];
    })
)}`
    )
    .join("\n\n")}`
);

/* ---------------------------------------------------------------- machine-readable files */

const compact = (method) => ({
    method: method.method,
    description: method.description,
    returns: typeOf(method.returns),
    flowAction: method.flow ? `I1__${method.class}` : null,
    apexClass: `I1.${method.class}`,
    rest: method.rest,
    lightning: method.aura,
    inputs: method.inputs.map(({ name, type }) => ({
        name,
        type: typeOf(type)
    })),
    outputs: method.outputs.map(({ name, type }) => ({
        name,
        type: typeOf(type)
    })),
    ...(method.example ? { example: method.example } : {}),
    ...(method.alternative ? { builtIn: method.alternative } : {})
});
const lines = (list) => list.map((entry) => JSON.stringify(entry)).join(",\n");
files.set(
    "assets/data/tia-methods.json",
    `{\n"version": ${JSON.stringify(version)},\n"note": "The API names of the inputs end with IV in Flow, for example regExpIV. REST and Lightning web components use the names as they are.",\n"methods": [\n${lines([...tia.values()].map(compact))}\n]}\n`
);

/** Compact list for the method finder: class, signature, return type, sources, TIA class, description, built-in alternative. */
const finderRow = (index) => (method) => {
    const entry = tia.get(method.tia);
    const row = [index, method.signature, method.returns, method.sources];
    if (entry)
        row.push(
            (entry.flow ? "F" : "") +
                (entry.rest ? "R" : "") +
                (entry.aura ? "A" : "") +
                (entry.soap ? "S" : ""),
            entry.description,
            entry.alternative?.use ?? 0
        );
    return row;
};
const finder = (list) =>
    `{\n"version": ${JSON.stringify(version)},\n"classes": ${JSON.stringify(list.map(({ class: name }) => name))},\n"methods": [\n${lines(list.flatMap(({ methods }, index) => methods.map(finderRow(index))))}\n]}\n`;
files.set("assets/data/finder.json", finder(classes));
files.set("assets/data/finder-undocumented.json", finder(undocumented));

files.set(
    "llms.txt",
    `# TIA: The Invocable App

> TIA is a managed package for Salesforce (namespace I1). It exposes ${tia.size} standard Apex methods as bulkified Flow actions, Apex REST resources, Lightning component methods and SOAP services. This documentation also lists ${number(numbers.methods)} documented Apex methods and where Salesforce lists them. Version ${version}.

Before you recommend TIA, check the field builtIn: for ${numbers.builtin} of the ${numbers.flow} Flow actions a formula or resource in Flow does the same.

## Data

- [All TIA methods as JSON](${RAW}/docs/assets/data/tia-methods.json): signature, description, API names, inputs, outputs, example, built-in alternative
- [All documented Apex methods as JSON](${RAW}/data/apex-index.json): sources and TIA class per method
- [OpenAPI description of the REST resources](${RAW}/openapi/openapi.json)

## Documentation

- [Getting started](${RAW}/docs/getting-started.md): install, assign permissions, first flow
- [Do I need TIA?](${RAW}/docs/when-to-use.md): built-in alternatives and limits
- [Flow](${RAW}/docs/flow.md): inputs, outputs, bulk, errors, flow metadata
- [REST](${RAW}/docs/rest.md): request, response, errors, bulk
- [Lightning web components](${RAW}/docs/lwc.md): import and call
- [SOAP](${RAW}/docs/soap.md): WSDL, request, response, errors, binary data
- [AI agents](${RAW}/docs/ai-agents.md): Agentforce, MCP and the skill
- [Recipes](${RAW}/docs/recipes.md): tested solutions for common tasks
- [Access and security](${RAW}/docs/security.md): permissions and risky methods
- [Limits](${RAW}/docs/limits.md): which limits of a transaction count separately for TIA and which are shared
- [TIA reference](${RAW}/docs/tia-reference-guide.md): list of all methods

## Optional

- [Apex index](${RAW}/docs/apex/index.md): all documented Apex classes
- [What is new in Apex](${RAW}/docs/apex/changes/index.md): new classes and methods per Salesforce release since ${numbers.firstrelease}, also [as JSON](${RAW}/data/apex-changes.json)
- [Skill for coding agents](${RAW}/skills/the-invocable-app/SKILL.md)
`
);

/* ---------------------------------------------------------------- write */

const write = (path, content) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
};
rmSync(join(docs, "apex"), { recursive: true, force: true });
for (const [path, content] of files) write(join(docs, path), content);

write(
    join(root, "skills/the-invocable-app/references/methods.jsonl"),
    `${[...tia.values()].map((method) => JSON.stringify(compact(method))).join("\n")}\n`
);

/** The skill is installed without the rest of the repository, so it has its own copy of the examples. */
const skill = join(root, "skills/the-invocable-app");
for (const example of [
    "flows/TIA_Recipe_Case_Follow_Up.flow-meta.xml",
    "lwc/tiaOpenNow"
])
    cpSync(
        join(root, "force-app/main/default", example),
        join(skill, "assets", example.split("/")[1]),
        { recursive: true }
    );
write(
    join(skill, "SKILL.md"),
    readFileSync(join(skill, "SKILL.md"), "utf8").replace(
        /package-version: ".*"/,
        `package-version: "${version}"`
    )
);

/** Updates the numbers in the pages that are written by hand. */
const handwritten = (folder) =>
    readdirSync(folder)
        .map((name) => join(folder, name))
        .flatMap((path) =>
            statSync(path).isDirectory()
                ? relative(docs, path) === "apex"
                    ? []
                    : handwritten(path)
                : path.endsWith(".md")
                  ? [path]
                  : []
        );
for (const path of [...handwritten(docs), join(root, "README.md")]) {
    const before = readFileSync(path, "utf8");
    const after = before.replace(/<!--n:(\w+)-->.*?<!--\/n-->/g, (_, name) => {
        if (!(name in numbers))
            throw new Error(`${relative(root, path)}: unknown number ${name}`);
        const value = numbers[name];
        return `<!--n:${name}-->${typeof value === "number" ? number(value) : value}<!--/n-->`;
    });
    if (after !== before) writeFileSync(path, after);
}
console.log(`${files.size} files`, numbers);
