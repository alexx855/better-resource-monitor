import { readFileSync, readdirSync } from "node:fs";
import { parse } from "yaml";

const directory = new URL("../.github/workflows/", import.meta.url);
export const workflows = Object.fromEntries(
  readdirSync(directory)
    .filter(name => /\.ya?ml$/.test(name))
    .map(name => [name, parse(readFileSync(new URL(name, directory), "utf8"))]),
);
