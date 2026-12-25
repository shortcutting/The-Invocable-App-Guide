/** Parameters of a signature such as "put(Map<String, Integer> values, String key)", one text for each. */
function parameters(signature) {
    const list = signature.slice(
        signature.indexOf("(") + 1,
        signature.lastIndexOf(")")
    );
    const found = [];
    let depth = 0;
    let current = "";
    for (const character of `${list},`) {
        if (character === "<") depth++;
        if (character === ">") depth--;
        if (character === "," && depth === 0) {
            if (current.trim()) found.push(current.trim());
            current = "";
        } else current += character;
    }
    return found;
}

/** Types of the parameters of a signature such as "split(String regExp, Integer limit)". */
export const parameterTypes = (signature) =>
    parameters(signature).map((parameter) =>
        parameter.replace(/\s+\S+$/, "").replaceAll(" ", "")
    );

/** Names of the parameters, also of a signature without types such as "split(regExp, limit)". */
export const parameterNames = (signature) =>
    parameters(signature).map((parameter) =>
        parameter.split(/\s+/).at(-1).toLowerCase()
    );

/** "System.String.split(String regExp, Integer limit)" becomes "System.String.split(String,Integer)". */
export const typedKey = (method) =>
    `${method.split("(")[0]}(${parameterTypes(method)})`;
