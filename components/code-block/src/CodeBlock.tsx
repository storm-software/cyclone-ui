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

import type { CopyButtonProps } from "@cyclone-ui/copy-button";
import { CopyButton } from "@cyclone-ui/copy-button";
import { useNonce } from "@cyclone-ui/helpers/nonce";
import { ThemeableIcon } from "@cyclone-ui/icons";
import { ScrollView } from "@cyclone-ui/scroll-view";
import type { TamaguiElement } from "@tamagui/core";
import {
  createStyledHOC,
  isWeb,
  styled,
  Text,
  useThemeName,
  View,
  withStaticProperties
} from "@tamagui/core";
import { XStack } from "@tamagui/stacks";
import { Tabs as TamaguiTabs, useTabsContext } from "@tamagui/tabs";
import type { GetProps, ViewProps } from "@tamagui/web";
import type {
  ComponentProps,
  HTMLAttributes,
  ReactNode,
  RefObject
} from "react";
import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  Fragment,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";
import type { HighlighterGeneric, ThemedToken } from "shiki";

export type { ThemedToken };

const CODE_BLOCK_STYLES = `
.cyclone-code-block-tabs .cyclone-code-block.cyclone-code-block { width: 100%; height: 100%; margin: 0; border-width: 0; border-radius: 0; }
.cyclone-code-block-tabs-content .cyclone-code-block-viewport { border-width: 0 !important; border-radius: 0; padding-top: 1.25rem !important; }
.cyclone-code-block-tabs-content .cyclone-code-block-floating-actions { margin-top: .4375rem; }
.cyclone-code-block[data-keep-background] .cyclone-code-block-viewport { background-color: var(--shiki-light-bg); }
.t_dark .cyclone-code-block[data-keep-background] .cyclone-code-block-viewport { background-color: var(--shiki-dark-bg); }
@media (prefers-color-scheme: dark) { .cyclone-code-block[data-keep-background] .cyclone-code-block-viewport { background-color: var(--shiki-dark-bg); } }
.cyclone-code-block-icon, .cyclone-code-block-icon svg { display: block; width: 1rem; height: 1rem; }
.cyclone-code-block-viewport:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.cyclone-code-block-viewport, .cyclone-code-block-viewport pre { font-size: .875rem; line-height: 1.5rem; }
.cyclone-code-block-viewport pre { tab-size: 2; }
.cyclone-code-block-viewport pre > code { display: grid; min-width: 100%; }
.cyclone-code-block pre code { font-family: inherit; }
.cyclone-code-block-viewport pre > code:not(:has(> [data-line])) { padding-inline: 1rem 4rem; }
.cyclone-code-block[data-no-actions] .cyclone-code-block-viewport pre > code:not(:has(> [data-line])), .cyclone-code-block[data-no-actions] .cyclone-code-block-viewport [data-line] { padding-inline-end: 1rem; }
.cyclone-code-block-viewport [data-line]:empty::after { content: "\\200b"; }
.cyclone-code-block-viewport [data-line] { position: relative; display: inline-block; min-width: 100%; padding-inline: 1rem 4rem; }
.cyclone-code-block[data-line-numbers] .cyclone-code-block-viewport [data-line] { padding-inline-start: 3.5rem; }
.cyclone-code-block[data-line-numbers] .cyclone-code-block-viewport [data-line]::before { position: absolute; left: 0; width: 2.75rem; padding-right: .75rem; color: currentColor; text-align: right; opacity: .45; content: counter(line); counter-increment: line; user-select: none; }
.cyclone-code-block-viewport [data-highlighted-line] { background: color-mix(in srgb, currentColor 8%, transparent); box-shadow: inset 2px 0 currentColor; }
.cyclone-code-block-viewport [data-highlighted-chars] { padding: .125rem .25rem; border-radius: .25rem; background: color-mix(in srgb, currentColor 12%, transparent); }
.cyclone-code-block-viewport .diff.add { background: color-mix(in srgb, #22c55e 14%, transparent); }
.cyclone-code-block-viewport .diff.remove { background: color-mix(in srgb, #ef4444 14%, transparent); opacity: .7; }
.cyclone-code-block-viewport .highlighted.error { background: color-mix(in srgb, #ef4444 14%, transparent); }
.cyclone-code-block-viewport .highlighted.warning { background: color-mix(in srgb, #eab308 14%, transparent); }
.cyclone-code-block-tabs-trigger[data-state="active"]::after { position: absolute; right: 1px; bottom: -1px; left: 1px; height: 2px; background-color: var(--elevated); content: ""; }
.cyclone-code-block-tabs-trigger > * { text-box: trim-both cap alphabetic; }
`;

export interface CodeBlockActionsProps {
  className?: string;
  children?: ReactNode;
}

export interface CodeBlockProps extends Omit<ViewProps, "title"> {
  /** Optional caption displayed above the code. */
  title?: ReactNode;

  /**
   * Optional title icon. A string is treated as trusted SVG/HTML so that
   * icons injected by Shiki transformers can be passed through unchanged.
   */
  icon?: ReactNode;

  /** Show the copy action. @defaultValue true */
  allowCopy?: boolean | "true" | "false";

  /** Preserve Shiki's `--shiki-light-bg` and `--shiki-dark-bg` colors. */
  keepBackground?: boolean;

  /** Props applied to the focusable, scrolling code viewport. */
  viewportProps?: HTMLAttributes<HTMLElement>;

  /** Show line numbers for Shiki `[data-line]` elements. */
  "data-line-numbers"?: boolean;

  /** First displayed line number. @defaultValue 1 */
  "data-line-numbers-start"?: number;

  /** Customize the action container while preserving built-in actions. */
  Actions?: (props: CodeBlockActionsProps) => ReactNode;
}

const CodeBlockFrame = styled(View, {
  displayName: "CodeBlock",
  render: "figure",
  direction: "ltr",
  position: "relative",
  width: "100%",
  maxWidth: "100%",
  marginVertical: "4xl",
  overflow: "hidden",
  borderWidth: 1,
  borderColor: "hairline",
  borderRadius: "container",
  backgroundColor: "surface"
});

const CodeBlockHeader = styled(XStack, {
  displayName: "CodeBlockHeader",
  render: "figcaption",
  minHeight: "10xl",
  paddingRight: "xl",
  paddingLeft: "3xl",
  alignItems: "center",
  gap: "xl",
  overflow: "hidden",
  backgroundColor: "transparent"
});

const CodeBlockHeaderIcon = styled(View, {
  displayName: "CodeBlockHeaderIcon",
  flexGrow: 0,
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center"
});

const CodeBlockHeaderHeading = styled(Text, {
  displayName: "CodeBlockHeaderHeading",
  render: "span",
  flex: 1,
  minWidth: 0,
  paddingVertical: 0,
  color: "emphasis",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  fontFamily: "display",
  fontSize: "sm",
  lineHeight: "sm",
  fontWeight: "medium"
});

// `ScrollView` is a styled HOC; v3 `styled()` over it swallows `className` and
// drops the non-style `size` default, so the viewport is rendered directly with
// these defaults instead of through a `styled()` wrapper.
const CodeBlockViewport = ScrollView;

const codeBlockViewportDefaults = {
  size: "lg",
  position: "relative",
  paddingVertical: "3xl",
  borderRadius: "container",
  backgroundColor: "elevated",
  borderColor: "hairline",
  borderWidth: 1,
  borderStyle: "solid"
} as const;

const CodeBlockPre = styled(Text, {
  displayName: "CodeBlockPre",
  render: "pre",
  minWidth: "100%",
  width: "max-content",
  margin: 0,
  padding: 0,
  backgroundColor: "elevated",
  fontFamily: "code",
  // Native text has no `inherit` (it crashes there); nested text does it anyway.
  // The viewport's CSS sets the size and insets on web.
  ...(isWeb
    ? { fontSize: "inherit", lineHeight: "inherit" }
    : {
        color: "primary",
        fontSize: 14,
        // A multiplier, as unitless CSS line heights are.
        lineHeight: 1.7,
        paddingHorizontal: 16
      }),
  textAlign: "left",
  whiteSpace: "pre"
});

export type PreProps = GetProps<typeof CodeBlockPre>;

/** A `<code>` element, or text on native, for the contents of a `Pre`. */
export const CodeElement = (isWeb ? "code" : Text) as "code";

/** A `<span>` element, or text on native, for part of a line of code. */
export const CodeSpan = (isWeb ? "span" : Text) as "span";

/** The semantic `<pre>` used inside a CodeBlock. */
export const Pre = createStyledHOC(CodeBlockPre, (props, forwardedRef) => (
  <CodeBlockPre ref={forwardedRef} {...props} />
));

let highlighter: Promise<HighlighterGeneric<string, string>> | undefined;

// Loaded on first use so pages without code never download Shiki.
const getHighlighter = () =>
  (highlighter ??= Promise.all([
    import("shiki/bundle/web"),
    import("shiki/engine/javascript"),
    import("@cyclone-ui/shiki/light/theme.json"),
    import("@cyclone-ui/shiki/dark/theme.json")
  ]).then(
    ([{ createHighlighter }, { createJavaScriptRegexEngine }, light, dark]) =>
      createHighlighter({
        themes: [light.default, dark.default] as any,
        langs: [],
        engine: createJavaScriptRegexEngine()
      }) as Promise<HighlighterGeneric<string, string>>
  ));

const highlight = async (code: string, lang: string, dark: boolean) => {
  const [instance, { bundledLanguages }] = await Promise.all([
    getHighlighter(),
    import("shiki/bundle/web")
  ]);
  if (!(lang in bundledLanguages)) {
    return null;
  }

  await instance.loadLanguage(lang);

  return instance.codeToTokensBase(code, {
    lang,
    theme: dark ? "cyclone-dark" : "cyclone-light"
  });
};

/** Inline styles for a Shiki token (`FontStyle` is a bit field). */
export const getTokenStyle = ({ color, fontStyle = 0 }: ThemedToken) => ({
  color,
  fontStyle: fontStyle & 1 ? "italic" : undefined,
  fontWeight: fontStyle & 2 ? "bold" : undefined,
  textDecoration:
    [fontStyle & 4 && "underline", fontStyle & 8 && "line-through"]
      .filter(Boolean)
      .join(" ") || undefined
});

/**
 * Splits `code` into lines of Shiki tokens colored with the Cyclone theme for
 * the active light/dark mode. Returns uncolored lines on the server, until
 * Shiki loads, and for unknown languages.
 */
export const useCodeTokens = (code: string, lang = "text"): ThemedToken[][] => {
  const dark = !useThemeName().startsWith("light");
  const [result, setResult] = useState<{
    code: string;
    lang: string;
    tokens: ThemedToken[][] | null;
  }>();

  useEffect(() => {
    let cancelled = false;
    void highlight(code, lang, dark).then(
      tokens => !cancelled && setResult({ code, lang, tokens }),
      () => !cancelled && setResult(undefined)
    );

    return () => {
      cancelled = true;
    };
  }, [code, lang, dark]);

  // Tokens for a previous `code` would show the wrong text until Shiki is done.
  return (
    (result?.code === code && result.lang === lang ? result.tokens : null) ??
    code.split("\n").map(content => [{ content } as ThemedToken])
  );
};

export interface CodeProps extends Omit<PreProps, "children"> {
  /** The source code to display. */
  children: string;

  /**
   * A Shiki language id or alias (`ts`, `json`, `bash`, …). Unknown
   * languages render as plain text. @defaultValue "text"
   */
  lang?: string;
}

/**
 * A `<pre>` that highlights `children` with the Cyclone Shiki themes. It
 * renders plain text on the server and until Shiki loads in the browser.
 */
export const Code = ({ children, lang = "text", ...props }: CodeProps) => {
  // Template literals usually end with a newline that would show as an empty line.
  const lines = useCodeTokens(children.replace(/\n$/, ""), lang);

  return (
    <Pre data-language={lang} {...props}>
      <CodeElement>
        {lines.map((line, index) => (
          // Lines are positional and never reorder.
          // eslint-disable-next-line react/no-array-index-key
          <Fragment key={index}>
            {index > 0 ? "\n" : null}
            <CodeSpan data-line="">
              {line.map((token, tokenIndex) =>
                token.content ? (
                  // eslint-disable-next-line react/no-array-index-key
                  <CodeSpan key={tokenIndex} style={getTokenStyle(token)}>
                    {token.content}
                  </CodeSpan>
                ) : null
              )}
            </CodeSpan>
          </Fragment>
        ))}
      </CodeElement>
    </Pre>
  );
};

export interface CodeBlockCopyButtonProps extends Omit<
  CopyButtonProps,
  "value" | "children" | "onPress"
> {
  containerRef: RefObject<HTMLElement | null>;
}

const getCopyText = (container: HTMLElement | null) => {
  const pre = container?.getElementsByTagName("pre").item(0);
  if (!pre) {
    return null;
  }

  const clone = pre.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(".nd-copy-ignore").forEach(node => {
    node.replaceWith("\n");
  });

  return clone.textContent ?? "";
};

export const CodeBlockCopyButton = ({
  containerRef,
  ...props
}: CodeBlockCopyButtonProps) => (
  <CopyButton
    animate={false}
    {...props}
    value={() => getCopyText(containerRef.current)}
  />
);

const DefaultActions = ({ children, className }: CodeBlockActionsProps) =>
  children ? (
    <XStack className={className} alignItems="center">
      {children}
    </XStack>
  ) : null;

const CodeBlockImpl = createStyledHOC(
  CodeBlockFrame,
  (
    {
      title,
      icon,
      allowCopy = true,
      keepBackground = false,
      viewportProps = {},
      Actions = DefaultActions,
      children,
      "data-line-numbers": lineNumbers,
      "data-line-numbers-start": lineNumbersStart = 1,
      className,
      style,
      ...props
    }: GetProps<typeof CodeBlockFrame> & CodeBlockProps,
    forwardedRef
  ) => {
    const nonce = useNonce();
    const areaRef = useRef<HTMLElement | null>(null);
    const copyEnabled = allowCopy === true || allowCopy === "true";
    const actions = Actions({
      className: "cyclone-code-block-actions",
      children: copyEnabled ? (
        <CodeBlockCopyButton containerRef={areaRef} />
      ) : undefined
    });

    // The web ScrollView sets an inline `overflowX: hidden` when not
    // `horizontal`, which only an inline style can override.
    const viewportStyle = {
      overflowX: "auto",
      overflowY: "auto",
      counterSet: lineNumbers
        ? `line ${Number(lineNumbersStart) - 1}`
        : undefined,
      ...viewportProps.style
    } as HTMLAttributes<HTMLElement>["style"];

    const childArray = Children.toArray(children);
    const compoundHeader = childArray.find(
      child => isValidElement(child) && child.type === CodeBlockHeader
    );

    const contentChildren = compoundHeader
      ? childArray.filter(child => child !== compoundHeader)
      : children;

    const header = title ? (
      <CodeBlockHeader>
        {icon ? (
          <CodeBlockHeaderIcon>
            {typeof icon === "string" ? (
              <View
                render="span"
                className="cyclone-code-block-icon"
                // Shiki transformer icon output is trusted application code.
                dangerouslySetInnerHTML={{ __html: icon }}
              />
            ) : (
              <ThemeableIcon size="xl" color="emphasis">
                {icon}
              </ThemeableIcon>
            )}
          </CodeBlockHeaderIcon>
        ) : null}
        <CodeBlockHeaderHeading>{title}</CodeBlockHeaderHeading>
        {actions}
      </CodeBlockHeader>
    ) : isValidElement<{ children?: ReactNode }>(compoundHeader) ? (
      cloneElement(
        compoundHeader,
        undefined,
        compoundHeader.props.children,
        actions
      )
    ) : null;

    return (
      <CodeBlockFrame
        ref={forwardedRef}
        {...props}
        direction="ltr"
        data-code-block=""
        // Nothing floats over the code, so it needs no room for a button.
        data-no-actions={actions ? undefined : ""}
        data-keep-background={keepBackground ? "" : undefined}
        data-line-numbers={lineNumbers ? "" : undefined}
        data-line-numbers-start={lineNumbers ? lineNumbersStart : undefined}
        tabIndex={-1}
        paddingHorizontal={header ? "xl" : 0}
        paddingBottom={header ? "xl" : 0}
        className={`cyclone-code-block${className ? ` ${className}` : ""}`}
        style={style}>
        {isWeb && <style nonce={nonce}>{CODE_BLOCK_STYLES}</style>}
        {header}
        {!header && actions ? (
          <XStack
            className="cyclone-code-block-floating-actions"
            position="absolute"
            top="xl"
            right="xl"
            zIndex="20"
            padding="xs"
            borderRadius="full"
            // Keeps the button legible while code scrolls underneath it.
            backgroundColor="elevated/60"
            {...(isWeb ? { backdropFilter: "blur(8px)" } : {})}>
            {actions}
          </XStack>
        ) : null}
        <CodeBlockViewport
          {...codeBlockViewportDefaults}
          // Without a header the viewport is flush with the frame. Its own
          // border would stack on the frame border and read as a double outline.
          {...(header
            ? {}
            : {
                borderWidth: 0,
                borderRadius: 0
              })}
          {...(viewportProps as ComponentProps<typeof CodeBlockViewport>)}
          ref={areaRef as any}
          role="region"
          aria-label={typeof title === "string" ? title : "Code"}
          tabIndex={0}
          className={`cyclone-code-block-viewport${
            viewportProps.className ? ` ${viewportProps.className}` : ""
          }`}
          maxHeight={viewportProps.style?.maxHeight ?? 600}
          style={viewportStyle}>
          {contentChildren}
        </CodeBlockViewport>
      </CodeBlockFrame>
    );
  },
  {
    displayName: "CodeBlock"
  }
);

export type CodeBlockTabsProps = ComponentProps<typeof TamaguiTabs>;

/** Whether the tab list has room to spare after its last tab. */
const TabsSpaceContext = createContext<[boolean, (hasSpace: boolean) => void]>([
  false,
  () => {}
]);

export const CodeBlockTabs = forwardRef<TamaguiElement, CodeBlockTabsProps>(
  ({ children, className, ...props }, forwardedRef) => {
    const space = useState(false);

    return (
      <TabsSpaceContext.Provider value={space}>
        <TamaguiTabs
          ref={forwardedRef}
          flexDirection="column"
          width="100%"
          marginVertical="4xl"
          {...props}
          className={`cyclone-code-block-tabs${
            className ? ` ${className}` : ""
          }`}>
          {children}
        </TamaguiTabs>
      </TabsSpaceContext.Provider>
    );
  }
);

export type CodeBlockTabsListProps = ComponentProps<typeof TamaguiTabs.List>;
export const CodeBlockTabsList = forwardRef<
  TamaguiElement,
  CodeBlockTabsListProps
>(({ "aria-label": ariaLabel, children, ...props }, forwardedRef) => {
  const [, setHasSpace] = useContext(TabsSpaceContext);

  return (
    <TamaguiTabs.List
      ref={forwardedRef}
      {...props}
      flexDirection="row"
      width="100%"
      gap="md"
      overflowX="auto"
      overflowY="hidden"
      backgroundColor="transparent"
      aria-label={ariaLabel ?? "Code samples"}>
      {children}
      {/* Takes the leftover width, so its size says if the tabs fill the list. */}
      <View
        aria-hidden
        flexGrow={1}
        onLayout={event => setHasSpace(event.nativeEvent.layout.width > 0)}
      />
    </TamaguiTabs.List>
  );
});

export type CodeBlockTabsTriggerProps = ComponentProps<
  typeof TamaguiTabs.Tab
> & {
  /** Shown before the label, in the label's color (draw it with `currentColor`). */
  icon?: ReactNode;
};
export const CodeBlockTabsTrigger = forwardRef<
  TamaguiElement,
  CodeBlockTabsTriggerProps
>(({ children, value, icon, ...props }, forwardedRef) => {
  const active = useTabsContext().value === value;
  const color = active
    ? "emphasis-active group-hover/cyclone-code-block-tabs-trigger:emphasis-hovered"
    : "emphasis-inactive group-hover/cyclone-code-block-tabs-trigger:emphasis-hovered";

  return (
    <TamaguiTabs.Tab
      ref={forwardedRef}
      // Before `props` so callers can round the corners differently.
      borderTopLeftRadius="container"
      borderTopRightRadius="container"
      borderBottomLeftRadius={0}
      borderBottomRightRadius={0}
      {...props}
      value={value}
      transition="200ms"
      group="cyclone-code-block-tabs-trigger"
      flexDirection="row"
      alignItems="center"
      gap="xl"
      flexGrow={0}
      flexShrink={0}
      paddingHorizontal="2xl"
      position="relative"
      zIndex={2}
      borderWidth={1}
      borderTopColor="hairline"
      borderRightColor="hairline"
      borderLeftColor="hairline"
      borderBottomColor={active ? "elevated" : "hairline"}
      backgroundColor={
        active
          ? "elevated hover:elevated press:elevated focus:elevated"
          : "canvas hover:canvas-hovered"
      }
      cursor="pointer"
      className="cyclone-code-block-tabs-trigger">
      {icon ? (
        // A Text so `currentColor` follows the label's hover color.
        <Text transition="200ms" color={color} display="flex">
          {icon}
        </Text>
      ) : null}
      <Text
        transition="200ms"
        color={color}
        fontFamily="display"
        fontSize="sm"
        lineHeight="xs"
        fontWeight={active ? "medium" : "normal"}
        textAlign="center"
        whiteSpace="nowrap"
        marginVertical="xl">
        {children}
      </Text>
    </TamaguiTabs.Tab>
  );
});

export type CodeBlockTabProps = ComponentProps<typeof TamaguiTabs.Content>;
export const CodeBlockTab = forwardRef<TamaguiElement, CodeBlockTabProps>(
  ({ className, ...props }, forwardedRef) => {
    const [hasSpace] = useContext(TabsSpaceContext);

    return (
      <TamaguiTabs.Content
        ref={forwardedRef}
        {...props}
        flexGrow={1}
        minHeight={0}
        width="100%"
        marginTop={-1}
        borderWidth={1}
        borderTopWidth={1}
        borderColor="hairline"
        borderTopRightRadius={hasSpace ? "container" : 0}
        borderBottomLeftRadius="container"
        borderBottomRightRadius="container"
        overflow="hidden"
        backgroundColor="elevated"
        outlineStyle="none"
        className={`cyclone-code-block-tabs-content${
          className ? ` ${className}` : ""
        }`}
      />
    );
  }
);

export type CodeBlockHeaderProps = GetProps<typeof CodeBlockHeader>;
export type CodeBlockHeaderIconProps = GetProps<typeof CodeBlockHeaderIcon>;
export type CodeBlockHeaderHeadingProps = GetProps<
  typeof CodeBlockHeaderHeading
>;

/**
 * A Shiki/rehype-code presentation component. Pass pre-highlighted HTML in
 * `CodeBlock.Pre`, or a plain string in `CodeBlock.Code` to highlight it with
 * the Cyclone Shiki themes; CodeBlock owns framing and interaction.
 */
export const CodeBlock = withStaticProperties(CodeBlockImpl, {
  Header: withStaticProperties(CodeBlockHeader, {
    Icon: CodeBlockHeaderIcon,
    Heading: CodeBlockHeaderHeading
  }),
  Body: Pre,
  Pre,
  Code,
  CopyButton: CodeBlockCopyButton,
  Tabs: withStaticProperties(CodeBlockTabs, {
    List: CodeBlockTabsList,
    Trigger: CodeBlockTabsTrigger,
    Content: CodeBlockTab
  })
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`CodeBlock.HeaderIcon` is undefined on the server).
 */
export {
  Pre as CodeBlockBody,
  CodeBlockHeader,
  CodeBlockHeaderHeading,
  CodeBlockHeaderIcon
};
