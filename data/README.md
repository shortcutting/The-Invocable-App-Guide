# Data of the documentation

The scripts in `scripts/docs` read these files and write the pages in `docs/apex` (classes and releases), the TIA reference, the data of the method finder, `llms.txt` and the list of methods of the skill.

| File                      | Content                                                                                                          | Changed by            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------- |
| `apex-index.json`         | Documented Apex classes with methods and constructors, where Salesforce lists them and the matching class of TIA | `collect-data.mjs`    |
| `apex-undocumented.json`  | Classes that are in the platform, but not in the Apex Reference Guide                                            | `collect-data.mjs`    |
| `apex-changes.json`       | New classes and methods per release, from the published versions of the Apex Reference Guide                     | `collect-changes.mjs` |
| `apex-changes-notes.json` | One sentence per release, and the classes and methods that the platform had before their entry in the guide      | by hand               |
| `tia-methods.json`        | Methods of the released package with their API names, inputs and outputs                                         | `collect-data.mjs`    |
| `examples.json`           | Input and output of real REST calls in a scratch org                                                             | `record-examples.mjs` |
| `descriptions.json`       | One sentence per method                                                                                          | by hand               |
| `flow-alternatives.json`  | Formulas, resources and elements that do the same in Flow, compared with the Apex methods in a scratch org       | by hand               |

The letters in `sources` mean: `R` Apex Reference Guide, `J` Apex language server (jorje), `C` completions of the Tooling API.

## Update

```bash
# 1. After a new version of the package or new Apex methods. Needs the private repositories next to this one
node scripts/docs/collect-data.mjs --version 63.1.0 --tag 63.1.0-1

# 2. For new methods: add a description and, if there is one, the built-in alternative.
#    build-pages.mjs stops and names the methods without a description

# 3. Record examples for methods without one. Needs an org with TIA
node scripts/docs/record-examples.mjs --org my-scratch-org

# 4. After a new version of the Apex Reference Guide: compare the versions and add a sentence for the release
#    to apex-changes-notes.json. Needs no org and no other repository
node scripts/docs/collect-changes.mjs

# 5. Write the pages
node scripts/docs/build-pages.mjs
```
