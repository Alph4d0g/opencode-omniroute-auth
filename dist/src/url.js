/** Remove trailing '/' characters without a backtracking regular expression. */
export function trimTrailingSlashes(value) {
    let end = value.length;
    while (end > 0 && value.charCodeAt(end - 1) === 0x2f) {
        end -= 1;
    }
    return value.slice(0, end);
}
//# sourceMappingURL=url.js.map