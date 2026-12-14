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
 * A small, dependency-free reading of OpenAPI 3.x documents: internal `$ref`
 * resolution, operation listing, example values and code samples.
 */

export type HttpMethod =
  | "get"
  | "put"
  | "post"
  | "delete"
  | "options"
  | "head"
  | "patch"
  | "trace"
  | "query";

export const HTTP_METHODS: readonly HttpMethod[] = [
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "query",
  "head",
  "options",
  "trace"
];

export interface OpenAPIReference {
  $ref: string;
}

export interface OpenAPISchema {
  type?: string | string[];
  format?: string;
  title?: string;
  description?: string;
  default?: unknown;
  example?: unknown;
  examples?: unknown[];
  enum?: unknown[];
  const?: unknown;
  nullable?: boolean;
  deprecated?: boolean;
  readOnly?: boolean;
  writeOnly?: boolean;
  required?: string[];
  properties?: Record<string, OpenAPISchema | OpenAPIReference>;
  additionalProperties?: boolean | OpenAPISchema | OpenAPIReference;
  items?: OpenAPISchema | OpenAPIReference;
  allOf?: (OpenAPISchema | OpenAPIReference)[];
  oneOf?: (OpenAPISchema | OpenAPIReference)[];
  anyOf?: (OpenAPISchema | OpenAPIReference)[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
}

export interface OpenAPIMediaType {
  schema?: OpenAPISchema | OpenAPIReference;
  example?: unknown;
  examples?: Record<string, { summary?: string; value?: unknown }>;
}

export interface OpenAPIParameter {
  name: string;
  in: "path" | "query" | "header" | "cookie";
  description?: string;
  required?: boolean;
  deprecated?: boolean;
  schema?: OpenAPISchema | OpenAPIReference;
  example?: unknown;
}

export interface OpenAPIRequestBody {
  description?: string;
  required?: boolean;
  content?: Record<string, OpenAPIMediaType>;
}

export interface OpenAPIResponse {
  description?: string;
  content?: Record<string, OpenAPIMediaType>;
}

export interface OpenAPIOperationObject {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  deprecated?: boolean;
  parameters?: (OpenAPIParameter | OpenAPIReference)[];
  requestBody?: OpenAPIRequestBody | OpenAPIReference;
  responses?: Record<string, OpenAPIResponse | OpenAPIReference>;
  security?: Record<string, string[]>[];
}

export type OpenAPIPathItem = Partial<
  Record<HttpMethod, OpenAPIOperationObject>
> & {
  parameters?: (OpenAPIParameter | OpenAPIReference)[];
};

export interface OpenAPISecurityScheme {
  type: "apiKey" | "http" | "oauth2" | "openIdConnect" | "mutualTLS";
  description?: string;
  name?: string;
  in?: "query" | "header" | "cookie";
  scheme?: string;
  bearerFormat?: string;
}

export interface OpenAPIDocument {
  openapi: string;
  info: { title: string; version: string; description?: string };
  servers?: { url: string; description?: string }[];
  paths?: Record<string, OpenAPIPathItem>;
  components?: {
    schemas?: Record<string, OpenAPISchema | OpenAPIReference>;
    parameters?: Record<string, OpenAPIParameter | OpenAPIReference>;
    requestBodies?: Record<string, OpenAPIRequestBody | OpenAPIReference>;
    responses?: Record<string, OpenAPIResponse | OpenAPIReference>;
    securitySchemes?: Record<string, OpenAPISecurityScheme | OpenAPIReference>;
  };
  security?: Record<string, string[]>[];
  tags?: { name: string; description?: string }[];
}

const isReference = (value: unknown): value is OpenAPIReference =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as OpenAPIReference).$ref === "string";

/** The last segment of a `$ref`, such as `Planet` for `#/components/schemas/Planet`. */
export const getReferenceName = (value: unknown): string | undefined =>
  isReference(value) ? value.$ref.split("/").pop() : undefined;

/**
 * Follows internal (`#/…`) references until a value is reached. External
 * references resolve to `undefined`.
 */
export function resolve<T>(
  document: OpenAPIDocument,
  value: T | OpenAPIReference | undefined
): T | undefined {
  let current: unknown = value;

  // ponytail: internal refs only; bundle external files before rendering.
  for (let hops = 0; isReference(current) && hops < 32; hops++) {
    if (!current.$ref.startsWith("#/")) {
      return undefined;
    }

    current = current.$ref
      .slice(2)
      .split("/")
      .map(part => part.replaceAll("~1", "/").replaceAll("~0", "~"))
      .reduce<unknown>(
        (node, key) =>
          node && typeof node === "object"
            ? (node as Record<string, unknown>)[key]
            : undefined,
        document
      );
  }

  return isReference(current) ? undefined : (current as T | undefined);
}

export interface OperationEntry {
  /** A stable id built from the method and path, or the `operationId`. */
  id: string;
  path: string;
  method: HttpMethod;
  operation: OpenAPIOperationObject;
  /** Path-level and operation-level parameters, with references resolved. */
  parameters: OpenAPIParameter[];
}

const slug = (value: string) =>
  value
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

/** Every operation in the document, in path then method order. */
export function getOperations(document: OpenAPIDocument): OperationEntry[] {
  return Object.entries(document.paths ?? {}).flatMap(([path, rawItem]) => {
    const item = resolve<OpenAPIPathItem>(document, rawItem) ?? {};

    return HTTP_METHODS.flatMap(method => {
      const operation = item[method];
      if (!operation) {
        return [];
      }

      // operation parameters override path-level ones with the same name + location
      const parameters = new Map<string, OpenAPIParameter>();
      for (const raw of [
        ...(item.parameters ?? []),
        ...(operation.parameters ?? [])
      ]) {
        const parameter = resolve<OpenAPIParameter>(document, raw);
        if (parameter) {
          parameters.set(`${parameter.in}:${parameter.name}`, parameter);
        }
      }

      return [
        {
          id: slug(operation.operationId ?? `${method}-${path}`),
          path,
          method,
          operation,
          parameters: [...parameters.values()]
        }
      ];
    });
  });
}

/** Operations grouped by their first tag, in the order of the document's `tags`. */
export function groupOperationsByTag(
  document: OpenAPIDocument,
  operations = getOperations(document)
): { tag?: string; description?: string; operations: OperationEntry[] }[] {
  const groups = new Map<string | undefined, OperationEntry[]>();
  for (const tag of document.tags ?? []) {
    groups.set(tag.name, []);
  }
  for (const entry of operations) {
    const tag = entry.operation.tags?.[0];
    groups.set(tag, [...(groups.get(tag) ?? []), entry]);
  }

  return [...groups]
    .filter(([, items]) => items.length > 0)
    .map(([tag, items]) => ({
      tag,
      description: document.tags?.find(item => item.name === tag)?.description,
      operations: items
    }));
}

/** Merges `allOf` members into one schema. */
export function flattenSchema(
  document: OpenAPIDocument,
  raw: OpenAPISchema | OpenAPIReference | undefined
): OpenAPISchema | undefined {
  const schema = resolve<OpenAPISchema>(document, raw);
  if (!schema?.allOf) {
    return schema;
  }

  const { allOf, ...rest } = schema;

  return allOf
    .map(member => flattenSchema(document, member))
    .reduce<OpenAPISchema>(
      (merged, member) => ({
        ...merged,
        ...member,
        properties: { ...merged.properties, ...member?.properties },
        required: [...(merged.required ?? []), ...(member?.required ?? [])]
      }),
      { ...rest, properties: rest.properties, required: rest.required }
    );
}

const getTypes = (schema: OpenAPISchema): string[] => {
  const types = Array.isArray(schema.type)
    ? schema.type
    : schema.type
      ? [schema.type]
      : schema.properties
        ? ["object"]
        : [];

  return schema.nullable ? [...types, "null"] : types;
};

/** A short TypeScript-like label for a schema, such as `array<Planet>` or `"a" | "b"`. */
export function getTypeLabel(
  document: OpenAPIDocument,
  raw: OpenAPISchema | OpenAPIReference | undefined,
  depth = 0
): string {
  const name = getReferenceName(raw);
  if (name && depth > 0) {
    return name;
  }

  const schema = resolve<OpenAPISchema>(document, raw);
  if (!schema) {
    return name ?? "unknown";
  }
  if (schema.const !== undefined) {
    return JSON.stringify(schema.const);
  }
  if (schema.enum) {
    return schema.enum.map(value => JSON.stringify(value)).join(" | ");
  }

  const union = schema.oneOf ?? schema.anyOf;
  if (union) {
    return union
      .map(item => getTypeLabel(document, item, depth + 1))
      .join(" | ");
  }
  if (schema.allOf) {
    return name ?? "object";
  }

  const types = getTypes(schema);
  if (types.length === 0) {
    return name ?? "any";
  }

  return types
    .map(type =>
      type === "array"
        ? `array<${getTypeLabel(document, schema.items, depth + 1)}>`
        : type === "object" && name
          ? name
          : type
    )
    .join(" | ");
}

/** Format and validation constraints, such as `format: date-time · minLength: 1`. */
export function getConstraints(schema: OpenAPISchema | undefined): string[] {
  if (!schema) {
    return [];
  }

  return (
    [
      "format",
      "minimum",
      "maximum",
      "minLength",
      "maxLength",
      "pattern"
    ] as const
  ).flatMap(key =>
    schema[key] === undefined ? [] : [`${key}: ${String(schema[key])}`]
  );
}

const STRING_SAMPLES: Record<string, string> = {
  date: "2024-01-01",
  "date-time": "2024-01-01T00:00:00Z",
  time: "00:00:00Z",
  email: "user@example.com",
  uri: "https://example.com",
  url: "https://example.com",
  uuid: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  hostname: "example.com",
  ipv4: "192.168.0.1",
  ipv6: "::1",
  byte: "aGVsbG8=",
  binary: "<binary>",
  password: "********"
};

/** An example value for a schema: its `example`, `default`, first enum value, or a typed placeholder. */
export function getSample(
  document: OpenAPIDocument,
  raw: OpenAPISchema | OpenAPIReference | undefined,
  seen: ReadonlySet<string> = new Set()
): unknown {
  const ref = isReference(raw) ? raw.$ref : undefined;
  if (ref && seen.has(ref)) {
    // recursive schema: stop at the first repeat
    return undefined;
  }

  const nextSeen = ref ? new Set([...seen, ref]) : seen;
  const schema = flattenSchema(document, raw);
  if (!schema) {
    return undefined;
  }
  if (schema.example !== undefined) {
    return schema.example;
  }
  if (schema.examples?.length) {
    return schema.examples[0];
  }
  if (schema.const !== undefined) {
    return schema.const;
  }
  if (schema.default !== undefined) {
    return schema.default;
  }
  if (schema.enum?.length) {
    return schema.enum[0];
  }

  const union = schema.oneOf ?? schema.anyOf;
  if (union?.length) {
    return getSample(document, union[0], nextSeen);
  }

  switch (getTypes(schema).find(type => type !== "null")) {
    case "string":
      return STRING_SAMPLES[schema.format ?? ""] ?? "string";
    case "integer":
    case "number":
      return schema.minimum ?? 0;
    case "boolean":
      return true;
    case "array": {
      const item = getSample(document, schema.items, nextSeen);

      return item === undefined ? [] : [item];
    }
    case "object":
    case undefined: {
      if (!schema.properties) {
        return schema.type ? {} : undefined;
      }

      return Object.fromEntries(
        Object.entries(schema.properties).flatMap(([key, value]) => {
          const sample = getSample(document, value, nextSeen);

          return sample === undefined ? [] : [[key, sample]];
        })
      );
    }
    default:
      return undefined;
  }
}

/** The example of a media type: `example`, the first `examples` value, or one built from the schema. */
export function getMediaSample(
  document: OpenAPIDocument,
  media: OpenAPIMediaType | undefined
): unknown {
  if (!media) {
    return undefined;
  }
  if (media.example !== undefined) {
    return media.example;
  }

  const first = Object.values(media.examples ?? {})[0];
  const example = first
    ? resolve<{ value?: unknown }>(document, first)
    : undefined;

  return example?.value !== undefined
    ? example.value
    : getSample(document, media.schema);
}

/** The JSON media type when there is one, otherwise the first. */
export function pickMediaType(
  content: Record<string, OpenAPIMediaType> | undefined
): [string, OpenAPIMediaType] | undefined {
  const entries = Object.entries(content ?? {});

  return entries.find(([type]) => /[/+]json\b/.test(type)) ?? entries[0];
}

export interface AuthRequirement {
  key: string;
  scopes: string[];
  scheme?: OpenAPISecurityScheme;
  /** Where the credential goes: `header`, `query`, `cookie` or `tls`. */
  location: string;
  /** The header, query or cookie name. */
  name: string;
  /** A placeholder for the value, such as `Bearer <token>`. */
  value?: string;
}

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

/** The security requirements of an operation (falling back to the document's), one array per alternative. */
export function getAuthRequirements(
  document: OpenAPIDocument,
  operation: OpenAPIOperationObject
): AuthRequirement[][] {
  return (operation.security ?? document.security ?? [])
    .map(requirement =>
      Object.entries(requirement).map(([key, scopes]) => {
        const scheme = resolve<OpenAPISecurityScheme>(
          document,
          document.components?.securitySchemes?.[key]
        );
        const auth: AuthRequirement = {
          key,
          scopes,
          scheme,
          location: "header",
          name: "Authorization",
          value: "Bearer <token>"
        };

        if (scheme?.type === "apiKey") {
          return {
            ...auth,
            location: scheme.in ?? "header",
            name: scheme.name ?? key,
            value: "<token>"
          };
        }
        if (scheme?.type === "mutualTLS") {
          return {
            ...auth,
            location: "tls",
            name: "Client certificate",
            value: undefined
          };
        }
        if (scheme?.type === "http") {
          // case-insensitive, see RFC 7235
          const kind = scheme.scheme?.toLowerCase();

          return {
            ...auth,
            value:
              kind === "basic"
                ? "Basic <credentials>"
                : kind === "bearer" || !scheme.scheme
                  ? `Bearer <${scheme.bearerFormat ?? "token"}>`
                  : `${capitalize(scheme.scheme)} <token>`
          };
        }

        return auth;
      })
    )
    .filter(requirement => requirement.length > 0);
}

export interface ExampleRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  mediaType?: string;
  body?: unknown;
}

const toParameterValue = (value: unknown) =>
  typeof value === "string" ? value : JSON.stringify(value);

/** A request built from example values: path, required query parameters, headers, auth and body. */
export function getExampleRequest(
  document: OpenAPIDocument,
  entry: OperationEntry,
  serverUrl = document.servers?.[0]?.url ?? ""
): ExampleRequest {
  const sample = (parameter: OpenAPIParameter) =>
    toParameterValue(
      parameter.example ??
        getSample(document, parameter.schema) ??
        parameter.name
    );

  let path = entry.path;
  const query = new URLSearchParams();
  const headers: Record<string, string> = {};
  const cookies: string[] = [];

  for (const parameter of entry.parameters) {
    if (parameter.in === "path") {
      path = path.replaceAll(
        `{${parameter.name}}`,
        encodeURIComponent(sample(parameter))
      );
    } else if (parameter.required) {
      if (parameter.in === "query") {
        query.append(parameter.name, sample(parameter));
      } else if (parameter.in === "header") {
        headers[parameter.name] = sample(parameter);
      } else {
        cookies.push(`${parameter.name}=${sample(parameter)}`);
      }
    }
  }

  for (const auth of getAuthRequirements(document, entry.operation)[0] ?? []) {
    if (auth.location === "header" && auth.value) {
      headers[auth.name] = auth.value;
    } else if (auth.location === "query" && auth.value) {
      query.append(auth.name, auth.value);
    } else if (auth.location === "cookie" && auth.value) {
      cookies.push(`${auth.name}=${auth.value}`);
    }
  }
  if (cookies.length > 0) {
    headers.Cookie = cookies.join("; ");
  }

  const body = resolve<OpenAPIRequestBody>(
    document,
    entry.operation.requestBody
  );
  const media = pickMediaType(body?.content);
  if (media) {
    headers["Content-Type"] = media[0];
  }

  const search = query.toString();

  return {
    method: entry.method.toUpperCase(),
    url: `${serverUrl.replace(/\/$/, "")}${path}${search ? `?${search}` : ""}`,
    headers,
    mediaType: media?.[0],
    body: media ? getMediaSample(document, media[1]) : undefined
  };
}

const formatBody = (request: ExampleRequest) =>
  typeof request.body === "string"
    ? request.body
    : JSON.stringify(request.body, null, 2);

const shellQuote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`;

export interface CodeSample {
  /** Stable key, such as `curl`. */
  id: string;
  /** Tab label, such as `cURL`. */
  label: string;
  /** The language of the code, for syntax highlighting. */
  language: string;
  code: string;
}

/** cURL, JavaScript (`fetch`) and Python (`requests`) versions of a request. */
export function getCodeSamples(request: ExampleRequest): CodeSample[] {
  const hasBody = request.body !== undefined;
  const body = hasBody ? formatBody(request) : "";
  const headerEntries = Object.entries(request.headers);

  const curl = [
    `curl -X ${request.method} ${shellQuote(request.url)}`,
    ...headerEntries.map(
      ([key, value]) => `-H ${shellQuote(`${key}: ${value}`)}`
    ),
    ...(hasBody ? [`-d ${shellQuote(body)}`] : [])
  ].join(" \\\n  ");

  const indent = (value: string, spaces: string) =>
    value.replaceAll("\n", `\n${spaces}`);
  const jsOptions = [
    `  method: ${JSON.stringify(request.method)}`,
    ...(headerEntries.length > 0
      ? [`  headers: ${indent(JSON.stringify(request.headers, null, 2), "  ")}`]
      : []),
    ...(hasBody
      ? [
          typeof request.body === "string"
            ? `  body: ${JSON.stringify(request.body)}`
            : `  body: JSON.stringify(${indent(JSON.stringify(request.body, null, 2), "  ")})`
        ]
      : [])
  ];
  const javascript = [
    `const response = await fetch(${JSON.stringify(request.url)}, {`,
    jsOptions.join(",\n"),
    "});",
    "",
    "const data = await response.json();"
  ].join("\n");

  const pythonArgs = [
    `    ${JSON.stringify(request.url)}`,
    ...(headerEntries.length > 0
      ? [
          `    headers=${indent(JSON.stringify(request.headers, null, 4), "    ")}`
        ]
      : []),
    ...(hasBody
      ? [
          typeof request.body === "string"
            ? `    data=${JSON.stringify(request.body)}`
            : `    json=${indent(toPython(request.body), "    ")}`
        ]
      : [])
  ];
  const python = [
    "import requests",
    "",
    `response = requests.request(`,
    `    ${JSON.stringify(request.method)},`,
    pythonArgs.join(",\n"),
    ")",
    "",
    "data = response.json()"
  ].join("\n");

  return [
    { id: "curl", label: "cURL", language: "bash", code: curl },
    { id: "javascript", label: "JavaScript", language: "js", code: javascript },
    { id: "python", label: "Python", language: "python", code: python }
  ];
}

// JSON → Python literal: only `true`/`false`/`null` differ.
const toPython = (value: unknown) =>
  JSON.stringify(value, null, 4).replace(
    /("(?:[^"\\]|\\.)*")|\b(true|false|null)\b/g,
    (match, string: string | undefined, keyword: string) =>
      string ?? { true: "True", false: "False", null: "None" }[keyword]!
  );

export interface RequestInput {
  serverUrl: string;
  /** Values keyed by `${in}:${name}`, such as `path:projectId`. Empty values are left out. */
  parameters: Record<string, string>;
  /** Credential values keyed by security scheme, sent as typed (such as `Bearer abc`). */
  auth: Record<string, string>;
  /** The raw request body. */
  body?: string;
}

export interface PlaygroundRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

/** The request the playground sends, from the values in its form. */
export function buildRequest(
  document: OpenAPIDocument,
  entry: OperationEntry,
  input: RequestInput
): PlaygroundRequest {
  let path = entry.path;
  const query = new URLSearchParams();
  const headers: Record<string, string> = {};
  const cookies: string[] = [];
  const add = (location: string, name: string, value: string) => {
    if (location === "path") {
      path = path.replaceAll(`{${name}}`, encodeURIComponent(value));
    } else if (location === "query") {
      query.append(name, value);
    } else if (location === "header") {
      headers[name] = value;
    } else if (location === "cookie") {
      cookies.push(`${name}=${value}`);
    }
  };

  for (const parameter of entry.parameters) {
    const value = input.parameters[`${parameter.in}:${parameter.name}`];
    if (value) {
      add(parameter.in, parameter.name, value);
    }
  }
  for (const auth of getAuthRequirements(document, entry.operation)[0] ?? []) {
    const value = input.auth[auth.key];
    if (value) {
      add(auth.location, auth.name, value);
    }
  }
  if (cookies.length > 0) {
    // ponytail: browsers drop a fetch `Cookie` header; kept for the cURL-like preview
    headers.Cookie = cookies.join("; ");
  }

  const media = pickMediaType(
    resolve<OpenAPIRequestBody>(document, entry.operation.requestBody)?.content
  );
  const hasBody = Boolean(input.body?.trim()) && media !== undefined;
  if (hasBody) {
    headers["Content-Type"] = media[0];
  }

  const search = query.toString();

  return {
    method: entry.method.toUpperCase(),
    url: `${input.serverUrl.replace(/\/$/, "")}${path}${search ? `?${search}` : ""}`,
    headers,
    body: hasBody ? input.body : undefined
  };
}

/** Whether `fetch()` can send the method (browsers forbid TRACE and CONNECT). */
export const canFetch = (method: string) =>
  !["TRACE", "CONNECT", "TRACK"].includes(method.toUpperCase());

/** The data-visualization hues tags are tinted with. `neutral` would look untinted, so it is left out. */
export const DATA_COLORS = [
  "blue",
  "green",
  "orange",
  "pink",
  "purple",
  "red",
  "yellow"
] as const;

export type DataColor = (typeof DATA_COLORS)[number];

/** A data color picked from the string itself, so a value always gets the same color. */
export function getDataColor(value: string): DataColor {
  // FNV-1a
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 0x01000193);
  }

  return DATA_COLORS[(hash >>> 0) % DATA_COLORS.length]!;
}

/** A content type without parameters (`; charset=utf-8`), lower-cased. */
export const getMediaTypeKey = (contentType: string) =>
  contentType.split(";")[0]!.trim().toLowerCase();

/** A content type's data color. Parameters and case are ignored. */
export const getContentTypeColor = (contentType: string) =>
  getDataColor(getMediaTypeKey(contentType));
