/**
 * <tia-finder> searches the Apex methods in assets/data/finder.json.
 * No dependencies and no requests to other servers.
 */
const DATA = new URL("../data/", import.meta.url);
const PAGES = new URL("../../apex/", import.meta.url);
const LIMIT = 100;

const FILTERS = {
    all: ["All methods", () => true],
    flow: ["Usable in Flow with TIA", ({ tia }) => tia.includes("F")],
    rest: ["Usable with REST with TIA", ({ tia }) => tia.includes("R")],
    lwc: [
        "Usable in Lightning web components with TIA",
        ({ tia }) => tia.includes("A")
    ],
    soap: ["Usable with SOAP with TIA", ({ tia }) => tia.includes("S")],
    needed: [
        "Usable in Flow, no built-in alternative",
        ({ tia, builtIn }) => tia.includes("F") && !builtIn
    ],
    builtin: [
        "Built-in alternative in Flow",
        ({ builtIn }) => Boolean(builtIn)
    ],
    none: ["Not in TIA", ({ tia }) => !tia]
};
const SOURCES = { R: "Reference Guide", J: "jorje", C: "Tooling API" };
const SURFACES = { F: "Flow", R: "REST", A: "LWC", S: "SOAP" };

/** The same rules as in scripts/docs/build-pages.mjs. */
const slug = (text) =>
    text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s/g, "-");
const classPath = (name) =>
    name.toLowerCase().replace(".", "/").replaceAll(".", "-");

const element = (name, properties = {}, ...children) => {
    const node = Object.assign(document.createElement(name), properties);
    node.append(...children);
    return node;
};

async function load(file, documented) {
    const response = await fetch(new URL(file, DATA));
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    const { classes, methods } = await response.json();
    return methods.map(
        ([
            index,
            signature,
            returns,
            sources,
            tia = "",
            description = "",
            builtIn = ""
        ]) => {
            const className = classes[index];
            const name = signature.split("(")[0];
            return {
                className,
                signature,
                returns,
                sources,
                tia,
                description,
                builtIn: builtIn || "",
                documented,
                name: name.toLowerCase(),
                text: `${className}.${signature} ${name.replace(/([a-z])([A-Z])/g, "$1 $2")} ${description}`.toLowerCase()
            };
        }
    );
}

class TiaFinder extends HTMLElement {
    methods = [];

    async connectedCallback() {
        if (this.input) return;
        const parameters = new URLSearchParams(location.search);
        this.input = element("input", {
            type: "search",
            id: "finder-query",
            className: "finder-input",
            placeholder: "split text, business hours, format date …",
            value: parameters.get("q") ?? "",
            autocomplete: "off"
        });
        this.filter = element(
            "select",
            { id: "finder-filter", className: "finder-select" },
            ...Object.entries(FILTERS).map(([value, [label]]) =>
                element("option", { value, textContent: label })
            )
        );
        this.filter.value =
            parameters.get("show") in FILTERS ? parameters.get("show") : "all";
        this.other = element("input", {
            type: "checkbox",
            id: "finder-other",
            checked: parameters.has("undocumented")
        });
        this.status = element("p", {
            className: "finder-status",
            role: "status"
        });
        this.list = element("ul", { className: "finder-results" });
        this.replaceChildren(
            element(
                "div",
                { className: "finder-form" },
                element("label", { htmlFor: "finder-query" }, "Search"),
                this.input,
                element("label", { htmlFor: "finder-filter" }, "Show"),
                this.filter,
                element(
                    "label",
                    { className: "finder-check" },
                    this.other,
                    " Also search classes that are not in the Apex Reference Guide"
                )
            ),
            this.status,
            this.list
        );
        this.input.addEventListener("input", () => this.show());
        this.filter.addEventListener("change", () => this.show());
        this.other.addEventListener("change", () => this.loadOther());
        this.status.textContent = "Loading the list of methods …";
        try {
            this.methods = await load("finder.json", true);
            if (this.other.checked) await this.loadOther();
            else this.show();
        } catch (error) {
            this.status.textContent = `The list could not be loaded (${error.message}).`;
        }
    }

    async loadOther() {
        if (this.other.checked && !this.undocumented) {
            this.status.textContent = "Loading more classes …";
            this.undocumented = await load("finder-undocumented.json", false);
        }
        this.show();
    }

    search() {
        const words = this.input.value
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);
        const [, matches] = FILTERS[this.filter.value];
        const all =
            this.other.checked && this.undocumented
                ? [...this.methods, ...this.undocumented]
                : this.methods;
        const rank = ({ name, tia, documented }) =>
            (words.includes(name)
                ? 0
                : words.some((word) => name.startsWith(word))
                  ? 1
                  : words.some((word) => name.includes(word))
                    ? 2
                    : 3) +
            (tia ? 0 : 2) +
            (documented ? 0 : 4);
        return all
            .filter(
                (method) =>
                    matches(method) &&
                    words.every((word) => method.text.includes(word))
            )
            .map((method) => [rank(method), method])
            .sort(([a], [b]) => a - b)
            .map(([, method]) => method);
    }

    show() {
        const found = this.search();
        const count = found.length.toLocaleString("en-US");
        this.status.textContent =
            found.length > LIMIT
                ? `${count} methods, the first ${LIMIT} are shown`
                : `${count} ${found.length === 1 ? "method" : "methods"}`;
        this.list.replaceChildren(
            ...found.slice(0, LIMIT).map((method) => this.row(method))
        );
        const parameters = new URLSearchParams();
        if (this.input.value) parameters.set("q", this.input.value);
        if (this.filter.value !== "all")
            parameters.set("show", this.filter.value);
        if (this.other.checked) parameters.set("undocumented", "");
        const query = parameters
            .toString()
            .replace(/undocumented=$/, "undocumented");
        history.replaceState(
            history.state,
            "",
            `${location.pathname}${query ? `?${query}` : ""}`
        );
    }

    row({
        className,
        signature,
        returns,
        sources,
        tia,
        description,
        builtIn,
        documented
    }) {
        const title = element("code", {
            textContent: `${className}.${signature}`
        });
        const link = documented
            ? element(
                  "a",
                  {
                      href: `${new URL(classPath(className), PAGES)}/${tia ? `#${slug(signature)}` : ""}`
                  },
                  title
              )
            : title;
        const badges = [
            ...[...tia].map((letter) =>
                element("span", {
                    className: "finder-badge finder-tia",
                    textContent: SURFACES[letter]
                })
            ),
            ...[...sources].map((letter) =>
                element("span", {
                    className: "finder-badge",
                    textContent: SOURCES[letter]
                })
            )
        ];
        const row = element(
            "li",
            {},
            link,
            " → ",
            element("code", { textContent: returns })
        );
        if (description) row.append(element("p", { textContent: description }));
        if (builtIn)
            row.append(
                element(
                    "p",
                    {},
                    "Built-in: ",
                    element("code", { textContent: builtIn })
                )
            );
        row.append(element("p", { className: "finder-badges" }, ...badges));
        return row;
    }
}

if (!customElements.get("tia-finder"))
    customElements.define("tia-finder", TiaFinder);
