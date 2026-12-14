/* -------------------------------------------------------------------

                   🗲 Storm Software - Cyclone UI

 This code was released as part of the Cyclone UI project. Cyclone UI
 is maintained by Storm Software under the Apache-2.0 license, and is
 free for commercial and private use. For more information, please visit
 our licensing page at https://stormsoftware.com/licenses/projects/cyclone-ui.

 Website:                  https://stormsoftware.com
 Repository:               https://github.com/storm-software/cyclone-ui
 Documentation:            https://docs.stormsoftware.com/projects/cyclone-ui
 Contact:                  https://stormsoftware.com/contact

 SPDX-License-Identifier:  Apache-2.0

 ------------------------------------------------------------------- */

/*
 * A small, dependency-free reading of a GraphQL introspection result: root
 * operations, type references, signatures and example operations.
 */

export type GraphQLTypeKind =
  | "SCALAR"
  | "OBJECT"
  | "INTERFACE"
  | "UNION"
  | "ENUM"
  | "INPUT_OBJECT"
  | "LIST"
  | "NON_NULL";

export interface GraphQLTypeRef {
  kind: GraphQLTypeKind;
  name?: string | null;
  ofType?: GraphQLTypeRef | null;
}

export interface GraphQLInputValue {
  name: string;
  description?: string | null;
  type: GraphQLTypeRef;
  /** The default value, printed as GraphQL (such as `10` or `"main"`). */
  defaultValue?: string | null;
  isDeprecated?: boolean;
  deprecationReason?: string | null;
}

export interface GraphQLField {
  name: string;
  description?: string | null;
  args: GraphQLInputValue[];
  type: GraphQLTypeRef;
  isDeprecated?: boolean;
  deprecationReason?: string | null;
}

export interface GraphQLEnumValue {
  name: string;
  description?: string | null;
  isDeprecated?: boolean;
  deprecationReason?: string | null;
}

export interface GraphQLNamedType {
  kind: Exclude<GraphQLTypeKind, "LIST" | "NON_NULL">;
  name: string;
  description?: string | null;
  fields?: GraphQLField[] | null;
  inputFields?: GraphQLInputValue[] | null;
  enumValues?: GraphQLEnumValue[] | null;
  interfaces?: GraphQLTypeRef[] | null;
  possibleTypes?: GraphQLTypeRef[] | null;
}

/**
 * The `data` of a standard introspection query, such as the result of
 * `introspectionFromSchema()` from the `graphql` package.
 */
export interface GraphQLIntrospection {
  __schema: {
    description?: string | null;
    queryType?: { name: string } | null;
    mutationType?: { name: string } | null;
    subscriptionType?: { name: string } | null;
    types: GraphQLNamedType[];
  };
}

export type GraphQLOperationKind = "query" | "mutation" | "subscription";

export const GRAPHQL_OPERATION_KINDS: readonly GraphQLOperationKind[] = [
  "query",
  "mutation",
  "subscription"
];

export interface GraphQLOperationEntry {
  /** A stable id built from the kind and the field name, such as `query-customer`. */
  id: string;
  kind: GraphQLOperationKind;
  /** The root field. */
  field: GraphQLField;
}

/** A type reference printed as GraphQL, such as `[Order!]!`. */
export function printTypeRef(ref: GraphQLTypeRef): string {
  if (ref.kind === "NON_NULL") {
    return `${printTypeRef(ref.ofType!)}!`;
  }
  if (ref.kind === "LIST") {
    return `[${printTypeRef(ref.ofType!)}]`;
  }

  return ref.name ?? "Unknown";
}

/** The named type under any list and non-null wrappers. */
export function getNamedTypeRef(ref: GraphQLTypeRef): GraphQLTypeRef {
  let current = ref;
  while (current.ofType && (current.kind === "LIST" || current.kind === "NON_NULL")) {
    current = current.ofType;
  }

  return current;
}

/** An argument or input field that has to be given: non-null without a default. */
export const isRequiredInput = (value: GraphQLInputValue) =>
  value.type.kind === "NON_NULL" &&
  (value.defaultValue === undefined || value.defaultValue === null);

/** A named type of the schema. */
export const getType = (
  introspection: GraphQLIntrospection,
  name: string | null | undefined
) =>
  name
    ? introspection.__schema.types.find(type => type.name === name)
    : undefined;

/** Fields and input fields of a type that have more fields of their own. */
export const isCompositeKind = (kind: GraphQLTypeKind | undefined) =>
  kind === "OBJECT" ||
  kind === "INTERFACE" ||
  kind === "UNION" ||
  kind === "INPUT_OBJECT";

/** Every root field of the query, mutation and subscription types, in that order. */
export function getOperations(
  introspection: GraphQLIntrospection
): GraphQLOperationEntry[] {
  const schema = introspection.__schema;

  return GRAPHQL_OPERATION_KINDS.flatMap(kind => {
    const root = getType(introspection, schema[`${kind}Type`]?.name);

    return (root?.fields ?? []).map(field => ({
      id: `${kind}-${field.name}`,
      kind,
      field
    }));
  });
}

/** The field's signature, such as `customer(id: ID!): Customer`. */
export function getSignature(field: GraphQLField): string {
  const args = field.args
    .map(
      arg =>
        `${arg.name}: ${printTypeRef(arg.type)}${arg.defaultValue == null ? "" : ` = ${arg.defaultValue}`}`
    )
    .join(", ");

  return `${field.name}${args ? `(${args})` : ""}: ${printTypeRef(field.type)}`;
}

const SCALAR_SAMPLES: Record<string, unknown> = {
  ID: "1",
  String: "string",
  Int: 0,
  Float: 0,
  Boolean: true
};

const wrapSample = (ref: GraphQLTypeRef, sample: unknown): unknown =>
  ref.kind === "NON_NULL"
    ? wrapSample(ref.ofType!, sample)
    : ref.kind === "LIST"
      ? [wrapSample(ref.ofType!, sample)]
      : sample;

/** An example value for an argument or input field: required input fields only. */
export function getInputSample(
  introspection: GraphQLIntrospection,
  ref: GraphQLTypeRef,
  seen: ReadonlySet<string> = new Set()
): unknown {
  const named = getNamedTypeRef(ref);
  const type = getType(introspection, named.name);
  let sample: unknown = SCALAR_SAMPLES[named.name ?? ""] ?? "string";

  if (type?.kind === "ENUM") {
    sample = type.enumValues?.[0]?.name;
  } else if (type?.kind === "INPUT_OBJECT") {
    // recursive input types stop at the first repeat
    sample = seen.has(type.name)
      ? {}
      : Object.fromEntries(
          (type.inputFields ?? [])
            .filter(isRequiredInput)
            .map(field => [
              field.name,
              getInputSample(
                introspection,
                field.type,
                new Set([...seen, type.name])
              )
            ])
        );
  }

  return wrapSample(ref, sample);
}

const indent = (level: number) => "  ".repeat(level);

/**
 * A selection set for a field of type `ref` (empty for scalars and enums) and
 * the matching example response. Fields with required arguments are skipped,
 * and objects nest `depth` levels deep.
 */
function select(
  introspection: GraphQLIntrospection,
  ref: GraphQLTypeRef,
  depth: number,
  level: number
): { selection: string; sample: unknown } {
  const type = getType(introspection, getNamedTypeRef(ref).name);
  if (!type || type.kind === "SCALAR" || type.kind === "ENUM") {
    return {
      selection: "",
      sample: wrapSample(
        ref,
        type?.kind === "ENUM"
          ? type.enumValues?.[0]?.name
          : (SCALAR_SAMPLES[type?.name ?? ""] ?? "string")
      )
    };
  }

  const lines: string[] = [];
  const sample: Record<string, unknown> = {};

  if (type.kind === "UNION") {
    lines.push("__typename");
    const first = type.possibleTypes?.[0]?.name;
    if (first) {
      sample.__typename = first;
    }
    for (const possible of type.possibleTypes ?? []) {
      const member = select(
        introspection,
        possible,
        Math.min(depth, 0),
        level + 1
      );
      lines.push(`... on ${possible.name}${member.selection}`);
      if (possible.name === first) {
        Object.assign(sample, member.sample);
      }
    }
  } else {
    for (const field of type.fields ?? []) {
      if (field.isDeprecated || field.args.some(isRequiredInput)) {
        continue;
      }

      const leaf = !isCompositeKind(
        getType(introspection, getNamedTypeRef(field.type).name)?.kind
      );
      if (!leaf && depth <= 0) {
        continue;
      }

      const child = select(introspection, field.type, depth - 1, level + 1);
      lines.push(`${field.name}${child.selection}`);
      sample[field.name] = child.sample;
    }
    if (lines.length === 0) {
      lines.push("__typename");
      sample.__typename = type.name;
    }
  }

  return {
    selection: ` {\n${lines.map(line => `${indent(level + 1)}${line}`).join("\n")}\n${indent(level)}}`,
    sample: wrapSample(ref, sample)
  };
}

export interface GraphQLExample {
  /** The operation document, such as `query Customer($id: ID!) { … }`. */
  query: string;
  /** Values of the operation's required arguments. */
  variables?: Record<string, unknown>;
  /** An example `{ data }` response that matches the selection. */
  response: unknown;
}

const toPascalCase = (value: string) =>
  value.replace(/(^|[^a-z0-9])([a-z0-9])/gi, (_, __, char: string) =>
    char.toUpperCase()
  );

/**
 * An example operation for a root field: its required arguments as variables
 * and a selection `depth` objects deep, with a matching example response.
 */
export function getExample(
  introspection: GraphQLIntrospection,
  entry: GraphQLOperationEntry,
  depth = 2
): GraphQLExample {
  const { kind, field } = entry;
  const args = field.args.filter(isRequiredInput);
  const definitions = args
    .map(arg => `$${arg.name}: ${printTypeRef(arg.type)}`)
    .join(", ");
  const call = args.map(arg => `${arg.name}: $${arg.name}`).join(", ");
  const { selection, sample } = select(introspection, field.type, depth, 1);

  return {
    query: `${kind} ${toPascalCase(field.name)}${definitions ? `(${definitions})` : ""} {\n  ${field.name}${call ? `(${call})` : ""}${selection}\n}`,
    variables:
      args.length > 0
        ? Object.fromEntries(
            args.map(arg => [
              arg.name,
              getInputSample(introspection, arg.type)
            ])
          )
        : undefined,
    response: { data: { [field.name]: sample } }
  };
}

export interface GraphQLCodeSample {
  id: string;
  label: string;
  /** The language of the code, for syntax highlighting. */
  language: string;
  code: string;
}

/** The operation and its variables, plus cURL and JavaScript requests when there is an endpoint. */
export function getCodeSamples(
  example: GraphQLExample,
  endpoint?: string
): GraphQLCodeSample[] {
  const body = JSON.stringify({
    query: example.query,
    variables: example.variables
  });
  const payload = example.variables
    ? `{ query, variables: ${JSON.stringify(example.variables)} }`
    : "{ query }";

  return [
    { id: "graphql", label: "GraphQL", language: "graphql", code: example.query },
    ...(example.variables
      ? [
          {
            id: "variables",
            label: "Variables",
            language: "json",
            code: JSON.stringify(example.variables, null, 2)
          }
        ]
      : []),
    ...(endpoint
      ? [
          {
            id: "curl",
            label: "cURL",
            language: "bash",
            code: `curl -X POST "${endpoint}" \\\n  -H "Content-Type: application/json" \\\n  -d '${body.replaceAll("'", "'\\''")}'`
          },
          {
            id: "javascript",
            label: "JavaScript",
            language: "js",
            code: `const query = \`${example.query.replaceAll("`", "\\`")}\`;\n\nconst response = await fetch("${endpoint}", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(${payload})\n});\nconst { data, errors } = await response.json();`
          }
        ]
      : [])
  ];
}
