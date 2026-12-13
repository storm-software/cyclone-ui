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

"use client";

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { CopyButton } from "@cyclone-ui/copy-button";
import type { FieldProps } from "@cyclone-ui/field";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { HeadingSmallText } from "@cyclone-ui/heading-text";
import { ChevronDown } from "@cyclone-ui/icons/icons/ChevronDown";
import { Refresh } from "@cyclone-ui/icons/icons/Refresh";
import { Trash } from "@cyclone-ui/icons/icons/Trash";
import { ErrorCircle } from "@cyclone-ui/icons/vectors";
import { Input } from "@cyclone-ui/input";
import { NumberInput } from "@cyclone-ui/number-input";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { Select } from "@cyclone-ui/select";
import { Skeleton } from "@cyclone-ui/skeleton";
import { Switch } from "@cyclone-ui/switch";
import { ThemeSelect } from "@cyclone-ui/theme-select";
import type { ViewProps } from "@tamagui/core";
import { styled, Text, Theme, View } from "@tamagui/core";
import { XStack, YStack } from "@tamagui/stacks";
import type { ComponentType, ReactNode } from "react";
import { Component, Suspense, useId, useState } from "react";

/** The value types a select control can choose between. */
export type StoryOptionValue = string | number | boolean;

interface StoryControlBase {
  /** The field label. Defaults to the prop name. */
  label?: string;
  /** Documentation for the prop, shown under its control. */
  description?: string;
}

/**
 * How a prop is edited in the controls panel.
 *
 * - `text`: a text input.
 * - `number`: a number input with increase and decrease buttons.
 * - `boolean`: a switch.
 * - `select`: a select of `options`.
 */
export type StoryControl =
  | (StoryControlBase & { type: "text" | "number" | "boolean" })
  | (StoryControlBase & {
      type: "select";
      options: readonly StoryOptionValue[];
    });

/** The control of each prop, or `false` to hide a prop's inferred control. */
export type StoryControls<TProps> = {
  [K in keyof TProps]?: StoryControl | false;
};

/** A preset of the story: its own args and fixed props. */
export interface StoryVariant<TProps> {
  /** The name in the variant select. Unique among the story's variants. */
  name: string;
  /** Documentation for the variant, shown under the story description. */
  description?: string;
  /** The initial props of the variant, over the story's `args`. */
  args?: Partial<TProps>;
  /** Props that can't be changed in the variant, over the story's `fixed`. */
  fixed?: Partial<TProps>;
}

// Tamagui's own `render` (the element to render as) gives way to the story's.
export type StoryProps<TProps extends object> = Omit<
  ViewProps,
  "children" | "render"
> & {
  /** The component to display. Its props are the story args. */
  component?: ComponentType<TProps>;
  /**
   * Renders the display from the args, in place of `component`. Use it for
   * compound components, whose parts are composed as children.
   */
  render?: (args: TProps) => ReactNode;
  /** The story heading. */
  title?: string;
  /** Documentation for the component, shown under the title. */
  description?: ReactNode;
  /** The initial props. String, number and boolean props get a control. */
  args?: Partial<TProps>;
  /** Props that can't be changed: they get no control. */
  fixed?: Partial<TProps>;
  /**
   * The controls of the props, over the ones inferred from `args`. A prop
   * listed here gets a control even without an initial value.
   */
  controls?: StoryControls<TProps>;
  /** Presets of args, chosen with a select over the display. */
  variants?: readonly StoryVariant<TProps>[];
  /**
   * Shows the skeleton in place of the display. It also shows while the
   * display suspends, such as a `lazy` component loading.
   */
  loading?: boolean;
  /**
   * The placeholder shown while the display loads, shaped like the
   * component. Defaults to a rounded block.
   */
  skeleton?: ReactNode;
  /**
   * Shows a theme select over the display, which renders the preview in the
   * selected color theme (`base` at first).
   */
  themeSelect?: boolean;
  /**
   * The source in the Show code footer. A string is shown as given. A
   * function is called with the current args, so the source follows the
   * displayed props. When omitted, the source is the component element built
   * from those args. `false` hides the footer.
   */
  code?: string | ((args: TProps) => string) | false;
};

type Args = Record<string, unknown>;

type FieldChangeContext = Parameters<NonNullable<FieldProps["onChange"]>>[0];

// The control of an arg without a declared one, by the `typeof` its value.
const inferredControls: Partial<Record<string, StoryControl>> = {
  boolean: { type: "boolean" },
  number: { type: "number" },
  string: { type: "text" }
};

/**
 * The controls of a variant, in the order of the args and then of the
 * declared controls, without fixed props or hidden ones.
 */
const getStoryControls = (
  args: Args,
  fixed: Args,
  controls: Record<string, StoryControl | false | undefined> = {}
): [name: string, control: StoryControl][] => {
  const result: [string, StoryControl][] = [];
  for (const name of new Set([
    ...Object.keys(args),
    ...Object.keys(controls)
  ])) {
    if (name in fixed) continue;

    // `false` hides a prop that would get an inferred control.
    const control = controls[name] ?? inferredControls[typeof args[name]];
    if (control) result.push([name, control]);
  }

  return result;
};

// Inputs hold strings: numbers are edited as text and parsed back.
const toFieldValue = (control: StoryControl, value: unknown) =>
  control.type === "number" || control.type === "text"
    ? String(value ?? "")
    : value;

const fromFieldValue = (control: StoryControl, value: unknown) => {
  if (control.type === "number") {
    if (value === "" || value === undefined || value === null) return undefined;
    const number = Number(value);

    return Number.isNaN(number) ? undefined : number;
  }

  return value;
};

const CODE_KEYWORDS = new Set([
  "as",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "default",
  "else",
  "export",
  "extends",
  "false",
  "from",
  "function",
  "if",
  "import",
  "in",
  "interface",
  "let",
  "new",
  "null",
  "of",
  "return",
  "static",
  "switch",
  "throw",
  "true",
  "try",
  "type",
  "typeof",
  "undefined",
  "var",
  "while",
  "yield"
]);

type CodeTokenKind =
  | "plain"
  | "comment"
  | "string"
  | "keyword"
  | "number"
  | "tag"
  | "attr"
  | "function"
  | "value";

interface CodeToken {
  kind: CodeTokenKind;
  text: string;
}

const isReactElement = (value: unknown) =>
  typeof value === "object" && value !== null && "$$typeof" in value;

// Props that can be written as JSX. Functions and elements are left out.
const formatAttribute = (key: string, value: unknown) => {
  if (typeof value === "boolean") {
    return value ? key : `${key}={false}`;
  }
  if (
    value === undefined ||
    typeof value === "function" ||
    isReactElement(value)
  ) {
    return undefined;
  }
  if (typeof value === "string") return `${key}=${JSON.stringify(value)}`;
  if (typeof value === "number") {
    return Number.isFinite(value) ? `${key}={${value}}` : undefined;
  }
  if (value === null) return `${key}={null}`;

  try {
    return `${key}={${JSON.stringify(value)}}`;
  } catch {
    return undefined;
  }
};

/** The component element for the current args, as it would be written in JSX. */
const toComponentSource = (name: string, props: Args) => {
  const { children, ...rest } = props;
  const attributes = Object.entries(rest).flatMap(([key, value]) => {
    const attribute = formatAttribute(key, value);

    return attribute ? [attribute] : [];
  });
  const child =
    typeof children === "string" || typeof children === "number"
      ? String(children)
      : undefined;
  const oneLine =
    attributes.length <= 3 &&
    attributes.every(attribute => attribute.length < 48) &&
    (child === undefined || (child.length < 40 && !child.includes("\n")));

  if (child === undefined) {
    if (attributes.length === 0) return `<${name} />`;
    if (oneLine) return `<${name} ${attributes.join(" ")} />`;

    return `<${name}\n${attributes.map(attribute => `  ${attribute}`).join("\n")}\n/>`;
  }
  if (attributes.length === 0) return `<${name}>${child}</${name}>`;
  if (oneLine) return `<${name} ${attributes.join(" ")}>${child}</${name}>`;

  return `<${name}\n${attributes.map(attribute => `  ${attribute}`).join("\n")}\n>\n  ${child}\n</${name}>`;
};

const componentName = (
  component: { displayName?: string; name?: string },
  title: string | undefined
) => {
  const named = component;
  const name = named.displayName || named.name;
  if (name && name !== "Lazy" && !name.startsWith("styled(")) return name;

  return title?.replace(/\s+/g, "") || "Component";
};

// A small scanner, enough for the generated element and a passed snippet.
const tokenizeSource = (source: string): CodeToken[][] => {
  const tokens: CodeToken[] = [];
  let index = 0;
  let inTag = false;
  const push = (kind: CodeTokenKind, text: string) => {
    if (text) tokens.push({ kind, text });
  };

  while (index < source.length) {
    const rest = source.slice(index);
    if (rest.startsWith("//")) {
      const end = rest.indexOf("\n");
      const text = end === -1 ? rest : rest.slice(0, end);
      push("comment", text);
      index += text.length;
      continue;
    }
    if (rest.startsWith("/*")) {
      const end = rest.indexOf("*/");
      const text = end === -1 ? rest : rest.slice(0, end + 2);
      push("comment", text);
      index += text.length;
      continue;
    }

    const quote = rest[0];
    if (quote === '"' || quote === "'" || quote === "`") {
      let end = 1;
      while (end < rest.length) {
        if (rest[end] === "\\") {
          end += 2;
          continue;
        }
        if (rest[end] === "\n" && quote !== "`") break;
        if (rest[end] === quote) {
          end += 1;
          break;
        }
        end += 1;
      }
      push(inTag ? "value" : "string", rest.slice(0, end));
      index += end;
      continue;
    }

    const tag = /^<\/?[A-Z][\w$.]*/i.exec(rest);
    if (tag) {
      push("tag", tag[0]);
      index += tag[0].length;
      inTag = true;
      continue;
    }
    if (inTag && (rest[0] === ">" || rest.startsWith("/>"))) {
      const text = rest.startsWith("/>") ? "/>" : ">";
      push("plain", text);
      index += text.length;
      inTag = false;
      continue;
    }

    const word = /^[A-Z_$][\w$]*/i.exec(rest);
    if (word) {
      const text = word[0];
      const after = source.slice(index + text.length);
      const kind: CodeTokenKind = CODE_KEYWORDS.has(text)
        ? "keyword"
        : inTag
          ? "attr"
          : /^\s*\(/.test(after)
            ? "function"
            : /^[A-Z]/.test(text)
              ? "tag"
              : "plain";
      push(kind, text);
      index += text.length;
      continue;
    }

    const number = /^\d+(?:\.\d+)?/.exec(rest);
    if (number) {
      push("number", number[0]);
      index += number[0].length;
      continue;
    }

    push("plain", rest[0]!);
    index += 1;
  }

  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split("\n");
    parts.forEach((part, partIndex) => {
      if (partIndex > 0) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ kind: token.kind, text: part });
    });
  }

  return lines;
};

const STORY_REFRESH_STYLES = `
@keyframes story-refresh-spin { to { transform: rotate(-360deg); } }
.story-refresh-spin svg { animation: story-refresh-spin 600ms ease-in-out; }
@media (prefers-reduced-motion: reduce) {
  .story-refresh-spin svg { animation: none; }
}
`;

const STORY_CODE_STYLES = `

.story-code-chevron { display: flex; transform: rotate(-90deg); transition: transform 150ms ease; }
.story-code-chevron[data-open="true"] { transform: rotate(0deg); }
.story-code-chevron svg path { stroke-width: 1.8; }
.story-code-panel[data-lines="1"] .story-code-copy { top: 50%; transform: translateY(-50%); }
.story-code-panel { display: grid !important; grid-template-rows: 0fr; transition: grid-template-rows 200ms ease; }
.story-code-panel[data-open="true"] { grid-template-rows: 1fr; }
.story-code-panel-clip { min-height: 0; overflow: hidden; }
.story-code-source, .story-code-source span {
  font-size: 13px !important;
  line-height: 20px !important;
}
.story-code-keyword { color: #c43b78; }
.story-code-string, .story-code-tag { color: #1a7f37; }
.story-code-attr, .story-code-function { color: #8250df; }
.story-code-number, .story-code-value { color: #0550ae; }
.story-code-comment { color: #6e7781; }
:is(.t_dark, [class*="t_dark"]) .story-code-keyword { color: #f75f8f; }
:is(.t_dark, [class*="t_dark"]) .story-code-string,
:is(.t_dark, [class*="t_dark"]) .story-code-tag { color: #62c073; }
:is(.t_dark, [class*="t_dark"]) .story-code-attr,
:is(.t_dark, [class*="t_dark"]) .story-code-function { color: #bf7af0; }
:is(.t_dark, [class*="t_dark"]) .story-code-number,
:is(.t_dark, [class*="t_dark"]) .story-code-value { color: #52a8ff; }
:is(.t_dark, [class*="t_dark"]) .story-code-comment { color: #878787; }
@media (prefers-color-scheme: dark) {
  .story-code-keyword { color: #f75f8f; }
  .story-code-string, .story-code-tag { color: #62c073; }
  .story-code-attr, .story-code-function { color: #bf7af0; }
  .story-code-number, .story-code-value { color: #52a8ff; }
  .story-code-comment { color: #878787; }
}
:is(.t_light, [class*="t_light"]) .story-code-keyword { color: #c43b78; }
:is(.t_light, [class*="t_light"]) .story-code-string,
:is(.t_light, [class*="t_light"]) .story-code-tag { color: #1a7f37; }
:is(.t_light, [class*="t_light"]) .story-code-attr,
:is(.t_light, [class*="t_light"]) .story-code-function { color: #8250df; }
:is(.t_light, [class*="t_light"]) .story-code-number,
:is(.t_light, [class*="t_light"]) .story-code-value { color: #0550ae; }
:is(.t_light, [class*="t_light"]) .story-code-comment { color: #6e7781; }
@media (prefers-reduced-motion: reduce) {
  .story-code-chevron, .story-code-panel { transition: none; }
}
`;

const StoryFrame = styled(YStack, {
  name: "Story",
  width: "100%",
  borderWidth: 1,
  borderColor: "hairline",
  borderRadius: "card",
  overflow: "hidden",
  backgroundColor: "surface"
});

const StoryHeader = styled(XStack, {
  name: "StoryHeader",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: "3xl",
  paddingHorizontal: "3xl",
  paddingVertical: "2xl",
  borderBottomWidth: 1,
  borderColor: "hairline"
});

const StoryPreview = styled(View, {
  name: "StoryPreview",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 160,
  padding: "3xl",
  backgroundColor: "canvas"
});

// Sizes the display to its content: a child that grows (such as a Button,
// with `flexGrow: 1`) would otherwise fill the preview.
const StoryCanvas = styled(View, {
  name: "StoryCanvas",
  maxWidth: "100%"
});

const StoryControlsPanel = styled(YStack, {
  name: "StoryControls",
  gap: "2xl",
  paddingHorizontal: "3xl",
  paddingVertical: "2xl",
  borderTopWidth: 1,
  borderColor: "hairline"
});

// The bar under the story, matching the Geist example footer: a full-width
// disclosure, collapsed until the source is asked for.
const StoryCodeToggle = styled(XStack, {
  name: "StoryCodeToggle",
  render: "button",
  className: "story-code-toggle",

  transition: "200ms ease",
  width: "100%",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: "xl",
  height: 48,
  marginTop: "xl",
  paddingHorizontal: "xl",
  paddingVertical: 0,
  // The frame already draws the side and bottom edges. A second border there
  // stacks on it. The top border separates this bar from the surface above.
  // The bottom border is added only while the source is open, where the bar
  // meets that surface. The radius lets the frame's surface show in the
  // corners, the same way a TypeTable row does.
  overflow: "hidden",
  borderWidth: 0,
  borderTopWidth: 1,
  borderBottomWidth: 0,
  borderColor: "hairline",
  borderRadius: "card",
  backgroundColor: "elevated hover:elevated-hovered",
  cursor: "pointer"
});

// `styled()` over `ScrollView` drops `className` and the `size` default, so
// the body is the scroll view itself. Both axes scroll: the web scroll view
// sets `overflowX: hidden` unless that inline style overrides it.
const storyCodeBodyStyle = {
  overflowX: "auto",
  overflowY: "auto"
} as const;

const StoryCodeBody = ({ children }: { children: ReactNode }) => (
  <ScrollView
    size="lg"
    maxHeight={480}
    backgroundColor="surface"
    style={storyCodeBodyStyle}>
    {children}
  </ScrollView>
);

const defaultSkeleton = <Skeleton width={240} height={40} borderRadius="md" />;

interface StoryErrorBoundaryProps {
  /** Clears a caught error when it changes, so new args can render. */
  resetKey: unknown;
  children: ReactNode;
}

interface StoryErrorBoundaryState {
  error: unknown;
  resetKey: unknown;
}

class StoryErrorBoundary extends Component<
  StoryErrorBoundaryProps,
  StoryErrorBoundaryState
> {
  override state: StoryErrorBoundaryState = {
    error: undefined,
    resetKey: this.props.resetKey
  };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  static getDerivedStateFromProps(
    { resetKey }: StoryErrorBoundaryProps,
    state: StoryErrorBoundaryState
  ): Partial<StoryErrorBoundaryState> | null {
    return resetKey === state.resetKey ? null : { error: undefined, resetKey };
  }

  override render() {
    if (this.state.error === undefined) return this.props.children;

    const { error } = this.state;

    return (
      <XStack role="alert" theme="danger" gap="4xl" alignItems="flex-start">
        <ErrorCircle size="10xl" color="primary" aria-hidden={true} />
        <YStack gap="2xl" flexShrink={1}>
          <BodyText fontWeight="medium" color="primary">
            The component failed to render
          </BodyText>
          <BodyText
            size="sm"
            color="subtle"
            fontFamily="code"
            fontWeight="normal">
            {error instanceof Error ? error.message : String(error)}
          </BodyText>
        </YStack>
      </XStack>
    );
  }
}

const StoryControlField = ({
  name,
  control
}: {
  name: string;
  control: StoryControl;
}) => {
  const label = (
    <Field.Label variant="above">{control.label ?? name}</Field.Label>
  );
  const details = control.description ? (
    <Field.Details>{control.description}</Field.Details>
  ) : null;

  switch (control.type) {
    case "boolean":
      return (
        <>
          <XStack gap="xl" alignItems="center">
            <Switch size="sm" />
            <Field.Label paddingBottom={0}>{control.label ?? name}</Field.Label>
          </XStack>
          {details}
        </>
      );
    case "number":
      return (
        <>
          {label}
          <NumberInput size="sm">
            <NumberInput.TextBox>
              <NumberInput.TextBox.Value placeholder="Not set" />
            </NumberInput.TextBox>
          </NumberInput>
          {details}
        </>
      );
    case "select":
      return (
        <>
          {label}
          <Select size="sm" searchable={false} />
          {details}
        </>
      );
    case "text":
      return (
        <>
          {label}
          <Input size="sm">
            <Input.TextBox>
              <Input.TextBox.Value placeholder="Not set" />
            </Input.TextBox>
          </Input>
          {details}
        </>
      );
  }
};

/**
 * Displays a component with documentation and controls that update its
 * props. Each string, number and boolean arg gets a control, `controls`
 * declares or overrides them, and `variants` are presets of args. A Show
 * code footer lists the source of what the preview is displaying.
 */
export function Story<TProps extends object>({
  component: StoryComponent,
  render,
  title,
  description,
  args,
  fixed,
  controls,
  variants,
  loading = false,
  skeleton = defaultSkeleton,
  themeSelect = false,
  code,
  ...props
}: StoryProps<TProps>) {
  const id = useId();

  // A snapshot of the selected variant, taken when it is selected or reset.
  // ponytail: later changes to `args`, `fixed` or `controls` show after a
  // Reset; inline objects get a new identity on every render.
  const resolve = (name: string | undefined, revision: number) => {
    const variant = variants?.find(item => item.name === name);
    const initial = { ...args, ...variant?.args } as Args;
    const locked = { ...fixed, ...variant?.fixed } as Args;

    return {
      name,
      variant,
      initial,
      locked,
      entries: getStoryControls(initial, locked, controls),
      // Bumped on each reset, it remounts the controls form.
      revision
    };
  };
  const [snapshot, setSnapshot] = useState(() =>
    resolve(variants?.[0]?.name, 0)
  );
  const { variant, initial, locked, entries, revision } = snapshot;
  const [values, setValues] = useState<Args>({});
  const current = { ...initial, ...values, ...locked } as TProps;
  const hasVariants = (variants?.length ?? 0) > 1;
  const [previewTheme, setPreviewTheme] = useState("base");
  const [previewKey, setPreviewKey] = useState(0);
  const [refreshSpin, setRefreshSpin] = useState(0);
  const [codeOpen, setCodeOpen] = useState(false);
  const propsChanged = entries.some(([name, control]) => {
    if (!(name in values)) return false;
    const initialValue = fromFieldValue(
      control,
      toFieldValue(control, initial[name])
    );

    return !Object.is(values[name], initialValue);
  });
  let source: string | undefined;
  if (code !== false) {
    try {
      source =
        typeof code === "function"
          ? code(current)
          : typeof code === "string"
            ? code
            : StoryComponent
              ? toComponentSource(
                  componentName(StoryComponent, title),
                  current as Args
                )
              : undefined;
    } catch (error) {
      source = `// ${error instanceof Error ? error.message : String(error)}`;
    }
    if (source?.trim() === "") source = undefined;
  }
  const sourceLines = source === undefined ? [] : tokenizeSource(source);

  const reset = (name = snapshot.name) => {
    setSnapshot(resolve(name, revision + 1));
    setValues({});
  };

  // A field's `onChange` also runs when its props change, as on every render
  // of the story: these handlers must do nothing for an unchanged value, or
  // each run renders again and the controls form remounts in a loop.
  const selectVariant = (name: string) => {
    if (name !== snapshot.name) reset(name);
  };
  const setValue = (name: string, value: unknown) =>
    setValues(state =>
      name in state && Object.is(state[name], value)
        ? state
        : { ...state, [name]: value }
    );

  return (
    <StoryFrame {...props}>
      {title || description || hasVariants || themeSelect ? (
        <StoryHeader>
          <YStack gap="sm" flex={1} minWidth={0}>
            {title && <HeadingSmallText>{title}</HeadingSmallText>}
            {typeof description === "string" ? (
              <BodyText size="sm" color="subtle">
                {description}
              </BodyText>
            ) : (
              description
            )}
            {variant?.description && (
              <BodyText size="sm" color="subtle">
                {variant.description}
              </BodyText>
            )}
          </YStack>
          {themeSelect && (
            <View width="20xl" flexShrink={0}>
              <Form
                name={`${id}-theme`}
                initialValues={{ theme: previewTheme }}>
                <Field
                  name="theme"
                  size="sm"
                  // Idempotent: React skips a state update to the same value.
                  onChange={({ get, atoms }: FieldChangeContext) => {
                    const value = get(atoms.value);
                    if (value) setPreviewTheme(String(value));
                  }}>
                  <Field.Label variant="above">Theme</Field.Label>
                  <ThemeSelect size="sm" searchable={false} />
                </Field>
              </Form>
            </View>
          )}
          {variants && hasVariants && (
            <View width="20xl" flexShrink={0}>
              <Form
                name={`${id}-variant`}
                initialValues={{ variant: snapshot.name }}>
                <Field
                  name="variant"
                  size="sm"
                  items={variants.map((item, index) => ({
                    index,
                    name: item.name,
                    value: item.name
                  }))}
                  onChange={({ get, atoms }: FieldChangeContext) =>
                    selectVariant(get(atoms.value) as string)
                  }>
                  <Field.Label variant="above">Variant</Field.Label>
                  <Select size="sm" searchable={false} />
                </Field>
              </Form>
            </View>
          )}
        </StoryHeader>
      ) : null}

      {/* The theme applies to the whole preview, its canvas included. */}
      <Theme name={themeSelect ? previewTheme : null}>
        <StoryPreview>
          <StoryErrorBoundary key={previewKey} resetKey={current}>
            <StoryCanvas aria-busy={loading || undefined}>
              {loading ? (
                skeleton
              ) : (
                <Suspense fallback={skeleton}>
                  {render
                    ? render(current)
                    : StoryComponent && <StoryComponent {...current} />}
                </Suspense>
              )}
            </StoryCanvas>
          </StoryErrorBoundary>
        </StoryPreview>
      </Theme>

      {entries.length > 0 && (
        <StoryControlsPanel>
          <XStack alignItems="center" justifyContent="space-between">
            <BodyText size="sm" color="subtle" fontWeight="normal">
              Props
            </BodyText>
            <style>{STORY_REFRESH_STYLES}</style>
            <XStack alignItems="center" gap="xl">
              {propsChanged && (
                <Button
                  theme="danger"
                  size="sm"
                  variant="quaternary"
                  flexGrow={0}
                  onPress={() => reset()}>
                  <Button.Icon>
                    <Trash />
                  </Button.Icon>
                  <Button.Text>Reset</Button.Text>
                </Button>
              )}
              <Button
                key={refreshSpin}
                className={refreshSpin > 0 ? "story-refresh-spin" : undefined}
                size="sm"
                variant="quaternary"
                flexGrow={0}
                onPress={() => {
                  setRefreshSpin(spin => spin + 1);
                  setPreviewKey(key => key + 1);
                }}>
                <Button.Icon>
                  <Refresh animated={false} />
                </Button.Icon>
                <Button.Text>Refresh</Button.Text>
              </Button>
            </XStack>
          </XStack>
          <Form
            key={revision}
            name={`${id}-controls-${revision}`}
            initialValues={Object.fromEntries(
              entries.map(([name, control]) => [
                name,
                toFieldValue(control, initial[name])
              ])
            )}>
            <YStack gap="2xl">
              {entries.map(([name, control]) => (
                <Field
                  key={name}
                  name={name}
                  size="sm"
                  debounceMs={100}
                  items={
                    control.type === "select"
                      ? control.options.map((value, index) => ({
                          index,
                          name: String(value),
                          value
                        }))
                      : undefined
                  }
                  onChange={({ get, atoms }: FieldChangeContext) =>
                    setValue(name, fromFieldValue(control, get(atoms.value)))
                  }>
                  <StoryControlField name={name} control={control} />
                </Field>
              ))}
            </YStack>
          </Form>
        </StoryControlsPanel>
      )}

      {source !== undefined && (
        <>
          <style>{STORY_CODE_STYLES}</style>
          <StoryCodeToggle
            group="story-code-toggle"
            borderBottomWidth={codeOpen ? 1 : 0}
            // The stack props omit the DOM button `type`.
            {...{ type: "button" }}
            aria-expanded={codeOpen}
            aria-controls={`${id}-source`}
            onPress={() => setCodeOpen(open => !open)}>
            <View
              className="story-code-chevron"
              data-open={codeOpen ? "true" : "false"}
              width={16}
              height={16}
              color="emphasis"
              aria-hidden={true}>
              <ChevronDown size={16} color="currentColor" animated={false} />
            </View>
            <BodyText
              size="sm"
              color="emphasis"
              fontWeight="medium">
              {codeOpen ? "Hide code" : "Show code"}
            </BodyText>
          </StoryCodeToggle>
          <View
            id={`${id}-source`}
            role="region"
            aria-label="Source code"
            aria-hidden={codeOpen ? undefined : true}
            data-open={codeOpen ? "true" : "false"}
            className="story-code-panel"
            data-lines={sourceLines.length === 1 ? "1" : undefined}
            pointerEvents={codeOpen ? "auto" : "none"}>
            <View className="story-code-panel-clip" position="relative">
              {codeOpen && (
                <View
                  className="story-code-copy"
                  position="absolute"
                  top={sourceLines.length === 1 ? undefined : "xl"}
                  right="xl"
                  zIndex={2}>
                  <CopyButton
                    value={source}
                    size="sm"
                    aria-label="Copy to clipboard"
                  />
                </View>
              )}
              <StoryCodeBody>
                <View
                  className="story-code-source"
                  paddingVertical={sourceLines.length === 1 ? "4xl" : "xl"}
                  width="max-content"
                  minWidth="100%">
                  {sourceLines.map((line, lineIndex) => (
                    <View
                      key={lineIndex}
                      flexDirection="row"
                      alignItems="flex-start"
                      paddingHorizontal="xl"
                      flexWrap="nowrap">
                      <Text
                        aria-hidden={true}
                        userSelect="none"
                        width={32}
                        textAlign="right"
                        paddingRight="2xl"
                        fontFamily="code"
                        color="subtle">
                        {lineIndex + 1}
                      </Text>
                      <Text fontFamily="code" whiteSpace="pre" flexShrink={0}>
                        {line.length === 0
                          ? " "
                          : line.map((token, tokenIndex) =>
                              token.kind === "plain" ? (
                                token.text
                              ) : (
                                <Text
                                  key={tokenIndex}
                                  className={`story-code-${token.kind}`}
                                  fontFamily="code">
                                  {token.text}
                                </Text>
                              )
                            )}
                      </Text>
                    </View>
                  ))}
                </View>
              </StoryCodeBody>
            </View>
          </View>
        </>
      )}
    </StoryFrame>
  );
}
