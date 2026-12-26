#!/usr/bin/env node
/**
 * Collects the data of the documentation from two repositories that are not public:
 *
 * - apex-completions: all Apex classes and methods, merged from the Apex Reference Guide,
 *   the Apex language server (jorje) and the completions of the Tooling API
 * - the-invocable-app: the Apex classes of the package, read from the tag of a released version
 *
 * Usage:
 *   node scripts/docs/collect-data.mjs --version 63.1.0 --tag 63.1.0-1 \
 *     [--completions ../apex-completions] [--package ../the-invocable-app]
 *
 * Result: data/apex-index.json, data/apex-undocumented.json and data/tia-methods.json.
 * Afterwards run build-pages.mjs, it needs nothing but the data folder.
 */
import { execFileSync } from "node:child_process";
import {
    existsSync,
    mkdtempSync,
    readFileSync,
    readdirSync,
    rmSync,
    statSync,
    writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { parameterTypes, typedKey } from "./shared.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const { values: options } = parseArgs({
    options: {
        version: { type: "string" },
        tag: { type: "string" },
        completions: {
            type: "string",
            default: join(root, "../apex-completions")
        },
        package: { type: "string", default: join(root, "../the-invocable-app") }
    }
});
if (!options.version || !options.tag)
    throw new Error(
        "Please pass --version and --tag of a released package version."
    );

/** Methods that every class has. They are not worth a row in the documentation, unless the package offers them. */
const TRIVIAL = new Set(["equals", "hashcode", "tostring", "getbuildversion"]);
/** Methods that the sources add to every class or enum, only shown if they are documented. */
const TRIVIAL_IF_UNDOCUMENTED = new Set([
    "clone",
    "values",
    "ordinal",
    "name",
    "valueof"
]);

/** Methods of the package that only work in Apex tests. */
const ONLY_IN_TESTS = /^System\.Test\.(?!isRunningTest)/;

const short = (key, className) =>
    key.slice(
        key.toLowerCase().indexOf(className.toLowerCase() + ".") +
            className.length +
            1
    );
const sourcesOf = (entry) =>
    (entry.inReferenceGuide ? "R" : "") +
    (entry.inJorjeLsp ? "J" : "") +
    (entry.inCompletionsApi ? "C" : "");
const joinSources = (...sources) =>
    [..."RJC"]
        .filter((source) => sources.some((value) => value.includes(source)))
        .join("");

/** One entry per signature. If the reference guide and the platform disagree about a type, both go into one entry. */
function collectMethods(className, entry, packageMethods) {
    const documentedNames = new Set(
        entry.methods
            .filter((method) => method.inReferenceGuide)
            .map((method) => method.name.toLowerCase())
    );
    const methods = entry.methods
        .filter(
            ({ name }) =>
                !TRIVIAL.has(name.toLowerCase()) ||
                packageMethods.has(`${className}.${name}`.toLowerCase())
        )
        .filter(
            ({ name, inReferenceGuide }) =>
                inReferenceGuide ||
                documentedNames.has(name.toLowerCase()) ||
                !TRIVIAL_IF_UNDOCUMENTED.has(name.toLowerCase())
        )
        .map((method) => ({
            signature: short(method.methodKey, className),
            returns: method.returnType ?? "void",
            static: method.isStatic === true,
            sources: sourcesOf(method),
            ...(method.inReferenceGuide && method.methodDocUrl
                ? { url: method.methodDocUrl }
                : {})
        }));
    const groups = Map.groupBy(
        methods,
        ({ signature }) =>
            `${signature.split("(")[0].toLowerCase()}/${parameterTypes(signature).length}`
    );
    return [...groups.values()]
        .flatMap((group) => {
            const onlyGuide = group.filter(({ sources }) => sources === "R");
            const withoutGuide = group.filter(
                ({ sources }) => !sources.includes("R")
            );
            if (onlyGuide.length !== 1 || withoutGuide.length !== 1)
                return group;
            const [documented] = onlyGuide;
            const [actual] = withoutGuide;
            const joined = {
                ...documented,
                sources: joinSources(documented.sources, actual.sources),
                platform: actual.signature
            };
            return [
                ...group.filter(
                    (method) => method !== documented && method !== actual
                ),
                joined
            ];
        })
        .sort((a, b) => a.signature.localeCompare(b.signature, "en"));
}

function collectIndex(tiaMethods) {
    const packageMethods = new Set(
        tiaMethods.map(({ method }) => method.split("(")[0].toLowerCase())
    );
    const base = options.completions;
    const file =
        existsSync(base) && statSync(base).isFile()
            ? base
            : join(
                  base,
                  "completions/final-merge-result/result-completions.json"
              );
    const { publicDeclarations } = JSON.parse(readFileSync(file, "utf8"));
    const documented = [];
    const undocumented = [];
    for (const [namespace, declarations] of Object.entries(
        publicDeclarations
    )) {
        for (const [name, entry] of Object.entries(declarations)) {
            if (
                typeof entry !== "object" ||
                entry === null ||
                !Array.isArray(entry.methods)
            )
                continue;
            const className = `${namespace}.${name}`;
            const methods = collectMethods(className, entry, packageMethods);
            const constructors = (entry.constructors ?? [])
                .map((constructor) => ({
                    signature:
                        short(constructor.constructorKey ?? "", className) ||
                        "",
                    sources: sourcesOf(constructor),
                    ...(constructor.inReferenceGuide &&
                    constructor.constructorDocUrl
                        ? { url: constructor.constructorDocUrl }
                        : {})
                }))
                .filter(({ signature }) => signature)
                .sort((a, b) => a.signature.localeCompare(b.signature, "en"));
            const result = {
                class: className,
                sources: sourcesOf(entry),
                ...(entry.classDocUrl ? { url: entry.classDocUrl } : {}),
                methods,
                ...(constructors.length ? { constructors } : {})
            };
            if (entry.inReferenceGuide) documented.push(result);
            else if (methods.length) undocumented.push(result);
        }
    }
    const byName = (a, b) => a.class.localeCompare(b.class, "en");
    return {
        documented: documented.sort(byName),
        undocumented: undocumented.sort(byName)
    };
}

/** Text between the braces of a nested class. */
function classBody(source, name) {
    const start = source.indexOf(`global class ${name} {`);
    if (start < 0) return "";
    const open = source.indexOf("{", start);
    let depth = 0;
    for (let index = open; index < source.length; index++) {
        if (source[index] === "{") depth++;
        else if (source[index] === "}" && --depth === 0)
            return source.slice(open + 1, index);
    }
    throw new Error(`No end of class ${name} found`);
}

const VARIABLE =
    /(?:(@AuraEnabled)\s+)?(?:@InvocableVariable\((?:[^()']|'(?:[^'\\]|\\.)*')*\)\s*)?(?:global|webService)\s+([\w.<>,[\] ]+?)\s+(\w+)\s*[;{]/g;

function parseClass(name, source) {
    const key = /TIA key: (.+)/.exec(source)?.[1].trim();
    if (!key || /^@isTest/im.test(source)) return undefined;
    const variables = (body) =>
        [...body.matchAll(VARIABLE)].map(([, aura, type, variable]) => ({
            aura: Boolean(aura),
            type: type.trim(),
            variable
        }));
    const rest = source.includes("@HttpPost")
        ? /urlMapping='([^'*]+)\*'/.exec(source)?.[1]
        : undefined;
    // Flow has no data type for binary data. The label of some other actions is out of date, see build-pages.mjs.
    const binary = /\bBlob\b/.test(
        classBody(source, "Input") + classBody(source, "Output")
    );
    return {
        class: name,
        method: key,
        returns: /Return Type: (.+)/.exec(source)?.[1].trim() ?? "void",
        flow: source.includes("@InvocableMethod") && !binary,
        ...(!binary && source.includes("NOT USABLE IN FLOWS")
            ? { outdatedLabel: true }
            : {}),
        rest: rest ? `/services/apexrest/I1${rest}` : null,
        aura: /@AuraEnabled\s+global static/.test(source),
        cacheable: /@AuraEnabled\(cacheable=true\)\s+global static/.test(
            source
        ),
        soap: source.includes("webService static"),
        inputs: variables(classBody(source, "Input"))
            .filter(({ aura }) => aura)
            .map(({ variable, type }) => ({ name: variable, type })),
        outputs: variables(classBody(source, "Output")).map(
            ({ variable, type }) => ({ name: variable, type })
        )
    };
}

function collectPackage() {
    const folder = mkdtempSync(join(tmpdir(), "tia-"));
    try {
        const archive = join(folder, "package.tar");
        execFileSync("git", [
            "-C",
            options.package,
            "archive",
            "--format=tar",
            "-o",
            archive,
            options.tag,
            "force-app/main/default/classes"
        ]);
        execFileSync("tar", ["-xf", archive, "-C", folder]);
        const classes = join(folder, "force-app/main/default/classes");
        return readdirSync(classes)
            .filter((file) => file.endsWith(".cls"))
            .map((file) =>
                parseClass(
                    file.replace(/\.cls$/, ""),
                    readFileSync(join(classes, file), "utf8")
                )
            )
            .filter(Boolean)
            .filter(({ method }) => !ONLY_IN_TESTS.test(method))
            .sort((a, b) => a.method.localeCompare(b.method, "en"));
    } finally {
        rmSync(folder, { recursive: true });
    }
}

/** Finds the method in the index and adds the name of the Apex class of the package. */
function connect(index, tiaMethods) {
    const methods = new Map(
        index.flatMap((entry) =>
            entry.methods.map((method) => [
                `${entry.class}.${method.signature}`.toLowerCase(),
                method
            ])
        )
    );
    const byTypes = new Map(
        [...methods].map(([key, method]) => [typedKey(key), method])
    );
    for (const tiaMethod of tiaMethods) {
        const key = tiaMethod.method.toLowerCase();
        // the name of a parameter can change in the reference guide, the types do not
        const method = methods.get(key) ?? byTypes.get(typedKey(key));
        if (!method) throw new Error(`${tiaMethod.method} is not in the index`);
        method.tia = tiaMethod.class;
    }
}

/** JSON with one line per method: readable, small and with useful differences in Git. */
function write(file, head, list) {
    const lines = list.map((entry) => {
        if (!Array.isArray(entry.methods))
            return `    ${JSON.stringify(entry)}`;
        const { methods, constructors, ...rest } = entry;
        const block = (name, values) =>
            `\n      "${name}": [\n${values.map((value) => `        ${JSON.stringify(value)}`).join(",\n")}\n      ]`;
        const parts = [
            methods.length
                ? block("methods", methods)
                : '\n      "methods": []',
            ...(constructors ? [block("constructors", constructors)] : [])
        ];
        return `    {\n      ${JSON.stringify(rest).slice(1, -1).replaceAll(',"', ', "')},${parts.join(",")}\n    }`;
    });
    const [name, values] = head;
    const text = `{\n${Object.entries(values)
        .map(
            ([key, value]) =>
                `  ${JSON.stringify(key)}: ${JSON.stringify(value)},\n`
        )
        .join("")}  "${name}": [\n${lines.join(",\n")}\n  ]\n}\n`;
    JSON.parse(text);
    writeFileSync(join(root, "data", file), text);
}

const tiaMethods = collectPackage();
const { documented, undocumented } = collectIndex(tiaMethods);
connect(documented, tiaMethods);
const collected = new Date().toISOString().slice(0, 10);
const legend =
    "sources: R = Apex Reference Guide, J = Apex language server (jorje), C = completions of the Tooling API";
write("apex-index.json", ["classes", { collected, legend }], documented);
write(
    "apex-undocumented.json",
    ["classes", { collected, legend }],
    undocumented
);
write(
    "tia-methods.json",
    ["methods", { collected, version: options.version }],
    tiaMethods
);
const count = (list) =>
    list.reduce((sum, { methods }) => sum + methods.length, 0);
console.log(
    `documented: ${documented.length} classes, ${count(documented)} methods; not documented: ${undocumented.length} classes, ${count(undocumented)} methods; package: ${tiaMethods.length} methods`
);
