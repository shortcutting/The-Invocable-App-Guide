/** Types of the parameters of a signature such as "split(String regExp, Integer limit)". */
export function parameterTypes(signature) {
    const list = signature.slice(
        signature.indexOf("(") + 1,
        signature.lastIndexOf(")")
    );
    const types = [];
    let depth = 0;
    let current = "";
    for (const character of `${list},`) {
        if (character === "<") depth++;
        if (character === ">") depth--;
        if (character === "," && depth === 0) {
            if (current.trim())
                types.push(
                    current
                        .trim()
                        .replace(/\s+\S+$/, "")
                        .replaceAll(" ", "")
                );
            current = "";
        } else current += character;
    }
    return types;
}

/** "System.String.split(String regExp, Integer limit)" becomes "System.String.split(String,Integer)". */
export const typedKey = (method) =>
    `${method.split("(")[0]}(${parameterTypes(method)})`;
