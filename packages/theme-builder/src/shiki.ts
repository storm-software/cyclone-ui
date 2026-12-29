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

import { slugifyThemeName, titleCase } from "@razorwind/core/utils";

/**
 * Build a complete TextMate / VS Code color theme from the Cyclone color tokens.
 *
 * `packages/cli/razorwind.codegen.ts` reads scopes and workbench colors from the generated themes by name, so keep the ones it looks up.
 *
 * @param theme - The Razorwind theme id, such as `darkDimmed`.
 * @param token - Resolves a color token path, such as `info.primary`, to `#rrggbb`.
 */
export function createShikiTheme(
  theme: string,
  token: (path: string) => string
) {
  const id = slugifyThemeName(theme);
  const light = id.startsWith("light");
  const highContrast = id.endsWith("high-contrast");

  /** Resolve a semantic color token to hex; `info.primary/20` is 20% opaque. */
  const color = (value: string): string => {
    const [path = "", opacity] = value.split("/");

    return `${token(path)}${
      opacity
        ? Math.round(Number(opacity) * 2.55)
            .toString(16)
            .padStart(2, "0")
        : ""
    }`;
  };

  // Hovered accents read better as text, but in high contrast they wash out to near white or black
  const text = highContrast ? "" : "-hovered";
  const bright = highContrast ? "-hovered" : "-active";
  const info = `info.primary${text}`;
  const discovery = `discovery.primary${text}`;
  const danger = `danger.primary${text}`;

  // Brand, link and subtle are too faint for text on a light canvas, so use their darker states there
  const brand = light ? `brand.primary${bright}` : "brand.primary";
  const link = light ? "base.link-hovered" : `base.link${text}`;
  const muted = light ? "subtle-hovered" : "subtle";

  const syntax = {
    plain: "emphasis",
    punctuation: "ink",
    comment: muted,
    keyword: discovery,
    string: brand,
    function: info,
    type: "warning.primary",
    constant: "data.pink.emphasis",
    property: link,
    invalid: danger,
    inserted: "success.primary"
  };

  const rule = (
    name: string,
    role: keyof typeof syntax | undefined,
    scope: string[],
    fontStyle?: string
  ) => ({
    name,
    scope,
    settings: {
      ...(role && { foreground: color(syntax[role]) }),
      ...(fontStyle !== undefined && { fontStyle })
    }
  });

  // Where two rules match a token equally well, the later one wins
  const tokenColors = [
    rule("Plain text and variables", "plain", [
      "source",
      "text",
      "variable",
      "variable.other",
      "variable.other.constant",
      "variable.other.property",
      "variable.other.readwrite",
      "variable.parameter",
      "variable.legacy.builtin.python",
      "support.variable",
      "entity.name.variable",
      "meta.definition.variable.name",
      "meta.embedded",
      "meta.template.expression",
      "source.coffee.embedded",
      "source.groovy.embedded",
      "string meta.image.inline.markdown",
      "storage.modifier.import.java",
      "storage.modifier.package.java",
      "variable.language.wildcard.java"
    ]),
    rule(
      "Comments",
      "comment",
      [
        "comment",
        "punctuation.definition.comment",
        "string.quoted.docstring",
        "string.quoted.docstring punctuation.definition.string"
      ],
      "italic"
    ),
    rule("Punctuation and operators", "punctuation", [
      "punctuation",
      "meta.brace",
      "keyword.operator",
      "storage.type.function.arrow",
      "constant.language.import-export-all",
      "entity.name.label",
      "punctuation.definition.tag",
      "punctuation.separator.namespace.ruby"
    ]),
    rule("Keywords and storage", "keyword", [
      "keyword",
      "keyword.control",
      "keyword.other",
      "keyword.other.using",
      "keyword.other.operator",
      "keyword.other.directive.using",
      "storage",
      "storage.type",
      "storage.modifier",
      "variable.language",
      "meta.preprocessor",
      "entity.name.function.preprocessor",
      "entity.name.operator",
      "keyword.operator.new",
      "keyword.operator.delete",
      "keyword.operator.expression",
      "keyword.operator.cast",
      "keyword.operator.sizeof",
      "keyword.operator.alignof",
      "keyword.operator.alignas",
      "keyword.operator.typeid",
      "keyword.operator.instanceof",
      "keyword.operator.noexcept",
      "keyword.operator.wordlike",
      "keyword.operator.logical.python",
      "punctuation.definition.keyword",
      "punctuation.definition.template-expression",
      "punctuation.section.embedded"
    ]),
    rule("Strings", "string", [
      "string",
      "string.tag",
      "string.value",
      "string.unquoted",
      "punctuation.definition.string",
      "meta.embedded.assembly",
      "meta.preprocessor.string",
      "support.constant.font-name"
    ]),
    rule("Numbers, constants and escapes", "constant", [
      "constant",
      "constant.character",
      "constant.character.escape",
      "constant.language",
      "constant.numeric",
      "constant.other.placeholder",
      "constant.sha.git-rebase",
      "punctuation.definition.constant",
      "keyword.operator.plus.exponent",
      "keyword.operator.minus.exponent",
      "keyword.other.unit",
      "meta.preprocessor.numeric",
      "support.constant",
      "support.constant.color",
      "support.constant.math",
      "support.constant.media",
      "support.constant.property-value",
      "support.type.location.graphql",
      "variable.other.enummember"
    ]),
    rule("Regular expressions", "constant", [
      "string.regexp",
      "string.regexp punctuation.definition.string",
      "constant.regexp",
      "constant.character.character-class.regexp",
      "constant.character.set.regexp",
      "constant.other.character-class.regexp"
    ]),
    rule("Regular expression groups and operators", "keyword", [
      "punctuation.definition.group.regexp",
      "punctuation.definition.group.assertion.regexp",
      "punctuation.definition.character-class.regexp",
      "punctuation.character.set.begin.regexp",
      "punctuation.character.set.end.regexp",
      "support.other.parenthesis.regexp",
      "keyword.control.anchor.regexp",
      "keyword.operator.negation.regexp",
      "keyword.operator.or.regexp",
      "keyword.operator.quantifier.regexp"
    ]),
    rule("Functions and commands", "function", [
      "entity.name.function",
      "entity.name.command",
      "entity.name.operator.custom-literal",
      "entity.name.fragment.graphql",
      "meta.function-call.generic.python",
      "source.powershell variable.other.member",
      "support.function",
      "support.constant.handlebars",
      "variable.fragment.graphql",
      "variable.function",
      "variable.function.constructor",
      "punctuation.decorator",
      "punctuation.definition.decorator",
      "meta.decorator variable.other",
      "meta.decorator variable.other.readwrite"
    ]),
    rule("Types, classes and namespaces", "type", [
      "entity.name.class",
      "entity.name.namespace",
      "entity.name.scope-resolution",
      "entity.name.type",
      "entity.other.attribute",
      "entity.other.inherited-class",
      "entity.scalar.graphql",
      "meta.type.cast.expr",
      "meta.type.new.expr",
      "support.class",
      "support.class.component",
      "support.type",
      "storage.type.annotation.groovy",
      "storage.type.annotation.java",
      "storage.type.boolean.go",
      "storage.type.byte.go",
      "storage.type.cs",
      "storage.type.error.go",
      "storage.type.generic.cs",
      "storage.type.generic.groovy",
      "storage.type.generic.java",
      "storage.type.groovy",
      "storage.type.java",
      "storage.type.modifier.cs",
      "storage.type.numeric.go",
      "storage.type.numeric.rust",
      "storage.type.primitive.rust",
      "storage.type.object.array.groovy",
      "storage.type.object.array.java",
      "storage.type.parameters.groovy",
      "storage.type.primitive.array.groovy",
      "storage.type.primitive.array.java",
      "storage.type.primitive.groovy",
      "storage.type.primitive.java",
      "storage.type.rune.go",
      "storage.type.string.go",
      "storage.type.token.java",
      "storage.type.uintptr.go",
      "storage.type.variable.cs"
    ]),
    rule("Tags", "keyword", ["entity.name.tag", "meta.tag.sgml"]),
    rule("Component tags", "type", [
      "entity.name.tag support.class.component",
      "support.class.component"
    ]),
    rule("Attributes, object keys and properties", "property", [
      "entity.other.attribute-name",
      "entity.name.tag.toml",
      "entity.name.tag.yaml",
      "constant.other.option",
      "keyword.other.definition.ini",
      "meta.object-literal.key",
      "meta.object-literal.key string",
      "meta.object-literal.key punctuation.definition.string",
      "meta.structure.dictionary.key.python",
      "meta.arguments.graphql variable.parameter.graphql",
      "punctuation.support.type.property-name",
      "source.css variable",
      "support.function.git-rebase",
      "support.type.property-name",
      "support.type.property-name.json punctuation",
      "support.type.vendored.property-name",
      "variable.object.property"
    ]),
    rule("Style sheet selectors", "type", [
      "entity.other.attribute-name.class.css",
      "entity.other.attribute-name.id.css",
      "entity.other.attribute-name.parent-selector.css",
      "entity.other.attribute-name.parent.less",
      "entity.other.attribute-name.placeholder.css",
      "entity.other.attribute-name.scss",
      "punctuation.definition.entity.css",
      "source.css entity.other.attribute-name.class",
      "source.css.less entity.other.attribute-name.id"
    ]),
    rule("Style sheet pseudo selectors", "keyword", [
      "entity.other.attribute-name.pseudo-class.css",
      "entity.other.attribute-name.pseudo-element.css",
      "entity.other.attribute-name.pseudo-class punctuation.definition.entity.css",
      "entity.other.attribute-name.pseudo-element punctuation.definition.entity.css"
    ]),
    rule("Emphasis", undefined, ["emphasis", "markup.italic"], "italic"),
    rule("Strong", "plain", ["strong", "markup.bold"], "bold"),
    rule(
      "Bold italic",
      "plain",
      ["markup.bold markup.italic", "markup.italic markup.bold"],
      "bold italic"
    ),
    rule(
      "Headings",
      "function",
      [
        "header",
        "markup.heading",
        "markup.heading entity.name",
        "markup.heading punctuation.definition.heading",
        "entity.name.section"
      ],
      "bold"
    ),
    rule("Underline", undefined, ["markup.underline"], "underline"),
    rule("Strikethrough", "comment", ["markup.strikethrough"], "strikethrough"),
    rule(
      "Quotes",
      "comment",
      ["markup.quote", "punctuation.definition.quote.begin.markdown"],
      "italic"
    ),
    rule("Inline code and code blocks", "string", [
      "markup.inline.raw",
      "markup.raw.block"
    ]),
    rule("List markers and separators", "keyword", [
      "meta.separator.markdown",
      "punctuation.definition.list.begin.markdown"
    ]),
    rule("Link text", "function", [
      "constant.other.reference.link",
      "string.other.link"
    ]),
    rule("Link addresses", "property", ["markup.underline.link"], "underline"),
    rule("Inserted lines", "inserted", [
      "markup.inserted",
      "punctuation.definition.inserted"
    ]),
    rule("Deleted lines", "invalid", [
      "markup.deleted",
      "punctuation.definition.deleted"
    ]),
    rule("Changed lines", "type", [
      "markup.changed",
      "punctuation.definition.changed"
    ]),
    rule("Diff headers", "function", [
      "meta.diff.header",
      "meta.diff.range",
      "punctuation.definition.from-file.diff",
      "punctuation.definition.to-file.diff",
      "punctuation.definition.range.diff"
    ]),
    rule("Invalid code", "invalid", ["invalid", "invalid.illegal"]),
    rule("Deprecated code", "invalid", ["invalid.deprecated"], "strikethrough"),
    rule("Log errors", "invalid", [
      "log.error",
      "log.exception",
      "token.error-token"
    ]),
    rule("Log warnings", "type", ["log.warning", "token.warn-token"]),
    rule("Log information", "function", ["log.info", "token.info-token"]),
    rule("Log details", "comment", [
      "log.debug",
      "log.verbose",
      "token.debug-token"
    ])
  ];

  const semanticTokenColors = Object.fromEntries(
    Object.entries({
      plain: ["variable", "parameter", "property"],
      punctuation: ["operator", "label"],
      comment: ["comment"],
      keyword: ["keyword", "macro", "modifier", "newOperator", "selfKeyword"],
      string: ["string", "stringLiteral"],
      function: ["customLiteral", "decorator", "event", "function", "method"],
      type: [
        "class",
        "enum",
        "interface",
        "namespace",
        "struct",
        "type",
        "typeParameter"
      ],
      constant: ["enumMember", "number", "numberLiteral", "regexp"],
      property: ["property.declaration"]
    } satisfies Partial<Record<keyof typeof syntax, string[]>>).flatMap(
      ([role, selectors]) =>
        selectors.map(selector => [
          selector,
          color(syntax[role as keyof typeof syntax])
        ])
    )
  );

  // Color token -> the editor (workbench) colors it fills
  const workbench: Array<[string, string[]]> = [
    [
      "canvas/0",
      [
        "breadcrumb.background",
        "editorGroup.emptyBackground",
        "sideBarSectionHeader.background"
      ]
    ],
    [
      "canvas",
      [
        "activityBar.background",
        "activityBarBadge.foreground",
        "badge.foreground",
        "button.foreground",
        "debugView.exceptionLabelForeground",
        "editor.background",
        "editor.findMatchForeground",
        "editorCursor.background",
        "editorGroupHeader.noTabsBackground",
        "editorGutter.background",
        "editorPane.background",
        "editorStickyScroll.background",
        "editorStickyScrollGutter.background",
        "extensionBadge.remoteForeground",
        "extensionButton.prominentForeground",
        "minimap.background",
        "multiDiffEditor.background",
        "notebook.outputContainerBackgroundColor",
        "panel.background",
        "panelSectionHeader.background",
        "sideBar.background",
        "sideBarStickyScroll.background",
        "statusBar.background",
        "statusBar.debuggingForeground",
        "statusBar.noFolderBackground",
        "statusBarItem.errorForeground",
        "statusBarItem.remoteForeground",
        "statusBarItem.warningForeground",
        "tab.activeBackground",
        "tab.selectedBackground",
        "tab.unfocusedActiveBackground",
        "terminal.background",
        "terminalCursor.background",
        "terminalStickyScroll.background",
        "titleBar.activeBackground",
        "titleBar.inactiveBackground",
        "walkThrough.embeddedEditorBackground"
      ]
    ],
    [
      "sunken",
      [
        "editorGroupHeader.tabsBackground",
        "peekViewEditor.background",
        "peekViewEditorGutter.background",
        "peekViewEditorStickyScroll.background",
        "peekViewEditorStickyScrollGutter.background",
        "tab.inactiveBackground",
        "tab.unfocusedInactiveBackground",
        "textBlockQuote.background",
        "textCodeBlock.background",
        "textPreformat.background"
      ]
    ],
    [
      "surface",
      [
        "chat.requestBackground",
        "checkbox.background",
        "dropdown.background",
        "editor.lineHighlightBackground",
        "editorStickyScrollHover.background",
        "inlineChatInput.background",
        "input.background",
        "multiDiffEditor.headerBackground",
        "notebook.cellStatusBarItemHoverBackground",
        "peekViewResult.background",
        "settings.checkboxBackground",
        "settings.dropdownBackground",
        "settings.focusedRowBackground",
        "settings.numberInputBackground",
        "settings.textInputBackground",
        "tab.hoverBackground",
        "tab.unfocusedHoverBackground",
        "terminalStickyScrollHover.background",
        "welcomePage.tileBackground"
      ]
    ],
    [
      "elevated",
      [
        "banner.background",
        "breadcrumbPicker.background",
        "chat.requestBubbleBackground",
        "commandCenter.background",
        "debugToolBar.background",
        "dropdown.listBackground",
        "editorInlayHint.background",
        "editorInlayHint.parameterBackground",
        "editorInlayHint.typeBackground",
        "editorMarkerNavigation.background",
        "editorSuggestWidget.background",
        "editorWidget.background",
        "inlineChat.background",
        "listFilterWidget.background",
        "menu.background",
        "notificationCenterHeader.background",
        "notifications.background",
        "peekViewTitle.background",
        "quickInput.background",
        "quickInputTitle.background",
        "welcomePage.progress.background",
        "welcomePage.tileHoverBackground"
      ]
    ],
    [
      "floating",
      [
        "button.secondaryBackground",
        "chat.avatarBackground",
        "chat.requestBubbleHoverBackground",
        "commandCenter.activeBackground",
        "debugView.stateLabelBackground",
        "editorHoverWidget.background",
        "editorHoverWidget.statusBarBackground",
        "keybindingLabel.background",
        "list.hoverBackground",
        "list.inactiveFocusBackground",
        "list.inactiveSelectionBackground",
        "menubar.selectionBackground",
        "notebook.rowHoverBackground",
        "scmGraph.historyItemHoverDefaultLabelBackground",
        "statusBarItem.hoverBackground",
        "statusBarItem.prominentBackground"
      ]
    ],
    [
      "floating-hovered",
      [
        "actionBar.toggledBackground",
        "button.secondaryHoverBackground",
        "editorSuggestWidget.selectedBackground",
        "list.activeSelectionBackground",
        "list.focusBackground",
        "menu.selectionBackground",
        "peekViewResult.selectionBackground",
        "quickInputList.focusBackground",
        "statusBarItem.activeBackground",
        "statusBarItem.prominentHoverBackground"
      ]
    ],
    [
      "hairline",
      [
        "activityBar.border",
        "button.secondaryBorder",
        "button.separator",
        "chat.checkpointSeparator",
        "chat.requestBorder",
        "chat.requestCodeBorder",
        "checkbox.border",
        "commandCenter.border",
        "debugToolBar.border",
        "diffEditor.border",
        "diffEditor.diagonalFill",
        "dropdown.border",
        "editorGroup.border",
        "editorGroupHeader.tabsBorder",
        "editorHoverWidget.border",
        "editorIndentGuide.background",
        "editorIndentGuide.background1",
        "editorOverviewRuler.border",
        "editorRuler.foreground",
        "editorStickyScroll.border",
        "editorSuggestWidget.border",
        "editorWhitespace.foreground",
        "editorWidget.border",
        "imagePreview.border",
        "inlineChat.border",
        "inlineChatInput.border",
        "input.border",
        "listFilterWidget.outline",
        "menu.border",
        "menu.separatorBackground",
        "multiDiffEditor.border",
        "notebook.cellBorderColor",
        "notebook.cellToolbarSeparator",
        "notebook.inactiveFocusedCellBorder",
        "notificationCenter.border",
        "notificationToast.border",
        "notifications.border",
        "panel.border",
        "panelInput.border",
        "panelSection.border",
        "pickerGroup.border",
        "scm.providerBorder",
        "searchEditor.textInputBorder",
        "settings.checkboxBorder",
        "settings.dropdownBorder",
        "settings.dropdownListBorder",
        "settings.numberInputBorder",
        "settings.textInputBorder",
        "sideBar.border",
        "sideBarSectionHeader.border",
        "sideBarStickyScroll.border",
        "statusBar.border",
        "statusBar.noFolderBorder",
        "tab.border",
        "tab.lastPinnedBorder",
        "terminal.border",
        "terminalStickyScroll.border",
        "textBlockQuote.border",
        "textSeparator.foreground",
        "titleBar.border",
        "tree.indentGuidesStroke",
        "tree.tableColumnsBorder",
        "widget.border"
      ]
    ],
    [
      "hairline-hovered",
      [
        "commandCenter.activeBorder",
        "editorGutter.commentRangeForeground",
        "editorIndentGuide.activeBackground",
        "editorIndentGuide.activeBackground1",
        "keybindingLabel.border",
        "terminal.ansiBrightBlack"
      ]
    ],
    [
      "subtle/20",
      [
        "editor.inactiveSelectionBackground",
        "editor.linkedEditingBackground",
        "editor.snippetTabstopHighlightBackground",
        "editor.symbolHighlightBackground",
        "editor.wordHighlightBackground",
        "editorBracketMatch.background",
        "minimapSlider.background",
        "notebookScrollbarSlider.background",
        "scrollbarSlider.background",
        "terminal.inactiveSelectionBackground"
      ]
    ],
    [
      "subtle/35",
      [
        "editor.wordHighlightStrongBackground",
        "minimapSlider.hoverBackground",
        "notebookScrollbarSlider.hoverBackground",
        "scrollbarSlider.hoverBackground"
      ]
    ],
    [
      "subtle/50",
      [
        "charts.lines",
        "minimapSlider.activeBackground",
        "notebookScrollbarSlider.activeBackground",
        "scrollbarSlider.activeBackground"
      ]
    ],
    [
      "subtle/10",
      [
        "editor.foldBackground",
        "editor.hoverHighlightBackground",
        "editor.rangeHighlightBackground",
        "notebook.selectedCellBackground",
        "notebook.symbolHighlightBackground"
      ]
    ],
    [
      muted,
      [
        "activityBar.inactiveForeground",
        "breadcrumb.foreground",
        "commandCenter.inactiveForeground",
        "debugIcon.breakpointDisabledForeground",
        "debugIcon.breakpointUnverifiedForeground",
        "descriptionForeground",
        "disabledForeground",
        "editorCodeLens.foreground",
        "editorGutter.commentGlyphForeground",
        "editorGutter.foldingControlForeground",
        "editorHint.foreground",
        "editorInlayHint.foreground",
        "editorInlayHint.parameterForeground",
        "editorInlayHint.typeForeground",
        "editorLineNumber.foreground",
        "editorOverviewRuler.bracketMatchForeground",
        "editorOverviewRuler.commonContentForeground",
        "editorOverviewRuler.rangeHighlightForeground",
        "editorOverviewRuler.selectionHighlightForeground",
        "editorOverviewRuler.wordHighlightForeground",
        "git.blame.editorDecorationForeground",
        "gitDecoration.ignoredResourceForeground",
        "inlineChatInput.placeholderForeground",
        "input.placeholderForeground",
        "list.deemphasizedForeground",
        "panelTitle.inactiveForeground",
        "peekViewResult.lineForeground",
        "peekViewTitleDescription.foreground",
        "pullRequests.draft",
        "scmGraph.historyItemHoverDefaultLabelForeground",
        "symbolIcon.nullForeground",
        "tab.inactiveForeground",
        "tab.unfocusedActiveForeground",
        "tab.unfocusedInactiveForeground",
        "terminalCommandDecoration.defaultBackground",
        "testing.iconSkipped",
        "testing.iconUnset",
        "testing.message.hint.decorationForeground",
        "titleBar.inactiveForeground"
      ]
    ],
    [
      "ink",
      [
        "banner.foreground",
        "charts.foreground",
        "chat.avatarForeground",
        "chat.thinkingShimmer",
        "commandCenter.foreground",
        "debugConsole.sourceForeground",
        "debugConsoleInputIcon.foreground",
        "debugTokenExpression.value",
        "debugView.stateLabelForeground",
        "dropdown.foreground",
        "editorBracketHighlight.foreground1",
        "editorHoverWidget.foreground",
        "editorSuggestWidget.foreground",
        "editorWidget.foreground",
        "foreground",
        "icon.foreground",
        "inlineChat.foreground",
        "keybindingLabel.foreground",
        "list.hoverForeground",
        "list.inactiveSelectionForeground",
        "menu.foreground",
        "menubar.selectionForeground",
        "notificationCenterHeader.foreground",
        "notifications.foreground",
        "peekViewResult.fileForeground",
        "quickInput.foreground",
        "sideBar.foreground",
        "sideBarSectionHeader.foreground",
        "statusBar.foreground",
        "statusBar.noFolderForeground",
        "statusBarItem.prominentForeground",
        "symbolIcon.arrayForeground",
        "symbolIcon.fileForeground",
        "symbolIcon.folderForeground",
        "symbolIcon.keyForeground",
        "symbolIcon.objectForeground",
        "symbolIcon.operatorForeground",
        "symbolIcon.packageForeground",
        "symbolIcon.referenceForeground",
        "symbolIcon.snippetForeground",
        "symbolIcon.textForeground",
        "tab.hoverForeground",
        "terminal.foreground",
        "titleBar.activeForeground"
      ]
    ],
    [
      "emphasis",
      [
        "activityBar.activeBorder",
        "activityBar.foreground",
        "breadcrumb.activeSelectionForeground",
        "breadcrumb.focusForeground",
        "button.background",
        "button.secondaryForeground",
        "checkbox.foreground",
        "commandCenter.activeForeground",
        "editor.foreground",
        "editorLineNumber.activeForeground",
        "editorSuggestWidget.selectedForeground",
        "extensionButton.prominentBackground",
        "input.foreground",
        "inputOption.activeForeground",
        "list.activeSelectionForeground",
        "list.activeSelectionIconForeground",
        "list.focusForeground",
        "menu.selectionForeground",
        "notebook.cellInsertionIndicator",
        "panelTitle.activeBorder",
        "panelTitle.activeForeground",
        "peekViewResult.selectionForeground",
        "peekViewTitleLabel.foreground",
        "quickInputList.focusForeground",
        "quickInputList.focusIconForeground",
        "settings.checkboxForeground",
        "settings.dropdownForeground",
        "settings.headerForeground",
        "settings.numberInputForeground",
        "settings.textInputForeground",
        "sideBarTitle.foreground",
        "statusBarItem.hoverForeground",
        "statusBarItem.prominentHoverForeground",
        "symbolIcon.fieldForeground",
        "symbolIcon.propertyForeground",
        "symbolIcon.variableForeground",
        "tab.activeForeground",
        "tab.selectedForeground"
      ]
    ],
    [
      "emphasis-hovered",
      ["button.hoverBackground", "extensionButton.prominentHoverBackground"]
    ],
    ["emphasis/60", ["editorUnnecessaryCode.opacity"]],
    [
      brand,
      [
        "activityBar.dropBorder",
        "activityBarBadge.background",
        "badge.background",
        "debugTokenExpression.string",
        "editor.snippetFinalTabstopHighlightBorder",
        "editorBracketMatch.border",
        "editorCursor.foreground",
        "editorHoverWidget.highlightForeground",
        "editorSuggestWidget.focusHighlightForeground",
        "editorSuggestWidget.highlightForeground",
        "extensionBadge.remoteBackground",
        "extensionIcon.verifiedForeground",
        "focusBorder",
        "inlineChatInput.focusBorder",
        "inputOption.activeBorder",
        "list.focusOutline",
        "list.highlightForeground",
        "notebook.focusedCellBorder",
        "notebook.focusedEditorBorder",
        "notebook.focusedRowBorder",
        "notebook.selectedCellBorder",
        "panel.dropBorder",
        "peekView.border",
        "pickerGroup.foreground",
        "ports.iconRunningProcessForeground",
        "progressBar.background",
        "sash.hoverBorder",
        "scmGraph.foreground1",
        "scmGraph.historyItemRefColor",
        "settings.focusedRowBorder",
        "settings.modifiedItemIndicator",
        "statusBar.focusBorder",
        "statusBarItem.focusBorder",
        "statusBarItem.remoteBackground",
        "symbolIcon.stringForeground",
        "tab.activeBorderTop",
        "tab.unfocusedActiveBorderTop",
        "terminal.ansiCyan",
        "terminalCursor.foreground",
        "testing.peekBorder",
        "welcomePage.progress.foreground"
      ]
    ],
    [`brand.primary${bright}`, ["terminal.ansiBrightCyan"]],
    [
      "brand.primary/20",
      [
        "editor.selectionBackground",
        "editorGroup.dropBackground",
        "inputOption.activeBackground",
        "list.dropBackground",
        "minimap.selectionHighlight",
        "panelSection.dropBackground",
        "selection.background",
        "sideBar.dropBackground",
        "terminal.dropBackground",
        "terminal.selectionBackground"
      ]
    ],
    [
      "brand.primary/10",
      [
        "editor.selectionHighlightBackground",
        "minimap.selectionOccurrenceHighlight"
      ]
    ],
    [
      link,
      [
        "chat.slashCommandForeground",
        "debugTokenExpression.name",
        "editorLink.activeForeground",
        "notificationLink.foreground",
        "symbolIcon.colorForeground",
        "symbolIcon.unitForeground",
        "textLink.foreground",
        "textPreformat.foreground"
      ]
    ],
    ["base.link-active", ["textLink.activeForeground"]],
    [
      info,
      [
        "banner.iconForeground",
        "charts.blue",
        "debugConsole.infoForeground",
        "debugIcon.continueForeground",
        "debugIcon.pauseForeground",
        "debugIcon.stepBackForeground",
        "debugIcon.stepIntoForeground",
        "debugIcon.stepOutForeground",
        "debugIcon.stepOverForeground",
        "editorBracketHighlight.foreground3",
        "editorBracketHighlight.foreground6",
        "editorInfo.foreground",
        "editorLightBulbAutoFix.foreground",
        "editorOverviewRuler.incomingContentForeground",
        "editorOverviewRuler.infoForeground",
        "gitDecoration.renamedResourceForeground",
        "gitDecoration.submoduleResourceForeground",
        "inputValidation.infoBorder",
        "notebookStatusRunningIcon.foreground",
        "notificationsInfoIcon.foreground",
        "problemsInfoIcon.foreground",
        "scmGraph.foreground2",
        "scmGraph.historyItemRemoteRefColor",
        "symbolIcon.constructorForeground",
        "symbolIcon.eventForeground",
        "symbolIcon.functionForeground",
        "symbolIcon.methodForeground",
        "terminal.ansiBlue",
        "testing.message.info.decorationForeground"
      ]
    ],
    [`info.primary${bright}`, ["terminal.ansiBrightBlue"]],
    [
      "info.primary/20",
      [
        "chat.slashCommandBackground",
        "editorMarkerNavigationInfo.background",
        "inputValidation.infoBackground",
        "merge.incomingContentBackground",
        "testing.message.info.lineBackground"
      ]
    ],
    ["info.primary/40", ["merge.incomingHeaderBackground"]],
    [
      discovery,
      [
        "charts.purple",
        "editorBracketHighlight.foreground2",
        "editorBracketHighlight.foreground5",
        "extensionIcon.preReleaseForeground",
        "pullRequests.merged",
        "scmGraph.foreground3",
        "symbolIcon.keywordForeground",
        "terminal.ansiMagenta"
      ]
    ],
    [`discovery.primary${bright}`, ["terminal.ansiBrightMagenta"]],
    [
      "data.pink.emphasis",
      [
        "debugTokenExpression.boolean",
        "debugTokenExpression.number",
        "extensionIcon.sponsorForeground",
        "scmGraph.foreground4",
        "symbolIcon.booleanForeground",
        "symbolIcon.constantForeground",
        "symbolIcon.enumeratorMemberForeground",
        "symbolIcon.numberForeground"
      ]
    ],
    [
      "data.orange.emphasis",
      ["charts.orange", "scmGraph.historyItemBaseRefColor"]
    ],
    [
      "success.primary",
      [
        "charts.green",
        "chat.linesAddedForeground",
        "debugIcon.breakpointStackframeForeground",
        "debugIcon.restartForeground",
        "debugIcon.startForeground",
        "diffEditorOverview.insertedForeground",
        "editorGutter.addedBackground",
        "editorOverviewRuler.addedForeground",
        "editorOverviewRuler.currentContentForeground",
        "gitDecoration.addedResourceForeground",
        "gitDecoration.untrackedResourceForeground",
        "minimapGutter.addedBackground",
        "notebookStatusSuccessIcon.foreground",
        "pullRequests.open",
        "scmGraph.historyItemHoverAdditionsForeground",
        "terminal.ansiGreen",
        "terminalCommandDecoration.successBackground",
        "testing.iconPassed",
        "testing.runAction"
      ]
    ],
    [`success.primary${bright}`, ["terminal.ansiBrightGreen"]],
    [
      "success.primary/20",
      [
        "diffEditor.insertedTextBackground",
        "editor.focusedStackFrameHighlightBackground",
        "inlineChatDiff.inserted",
        "merge.currentContentBackground",
        "testing.coveredBackground"
      ]
    ],
    ["success.primary/10", ["diffEditor.insertedLineBackground"]],
    ["success.primary/40", ["merge.currentHeaderBackground"]],
    ["subtle/30", ["merge.commonHeaderBackground"]],
    ["subtle/15", ["merge.commonContentBackground"]],
    [
      "warning.primary",
      [
        "charts.yellow",
        "chat.editedFileForeground",
        "debugConsole.warningForeground",
        "debugIcon.breakpointCurrentStackframeForeground",
        "editor.findMatchBackground",
        "editorBracketHighlight.foreground4",
        "editorGutter.modifiedBackground",
        "editorLightBulb.foreground",
        "editorOverviewRuler.findMatchForeground",
        "editorOverviewRuler.modifiedForeground",
        "editorOverviewRuler.warningForeground",
        "editorOverviewRuler.wordHighlightStrongForeground",
        "editorWarning.foreground",
        "extensionIcon.starForeground",
        "gitDecoration.modifiedResourceForeground",
        "gitDecoration.stageModifiedResourceForeground",
        "inputValidation.warningBorder",
        "list.warningForeground",
        "minimap.findMatchHighlight",
        "minimap.warningHighlight",
        "minimapGutter.modifiedBackground",
        "notificationsWarningIcon.foreground",
        "problemsWarningIcon.foreground",
        "scmGraph.foreground5",
        "statusBar.debuggingBackground",
        "statusBar.debuggingBorder",
        "statusBarItem.warningBackground",
        "symbolIcon.classForeground",
        "symbolIcon.enumeratorForeground",
        "symbolIcon.interfaceForeground",
        "symbolIcon.moduleForeground",
        "symbolIcon.namespaceForeground",
        "symbolIcon.structForeground",
        "symbolIcon.typeParameterForeground",
        "tab.activeModifiedBorder",
        "tab.inactiveModifiedBorder",
        "tab.unfocusedActiveModifiedBorder",
        "tab.unfocusedInactiveModifiedBorder",
        "terminal.ansiYellow",
        "testing.iconQueued",
        "testing.message.warning.decorationForeground"
      ]
    ],
    [
      `warning.primary${bright}`,
      ["editor.findMatchBorder", "terminal.ansiBrightYellow"]
    ],
    [
      "warning.primary/20",
      [
        "debugView.valueChangedHighlight",
        "editor.stackFrameHighlightBackground",
        "editorMarkerNavigationWarning.background",
        "inputValidation.warningBackground",
        "testing.message.warning.lineBackground"
      ]
    ],
    [
      "warning.primary/25",
      [
        "editor.findMatchHighlightBackground",
        "list.filterMatchBackground",
        "peekViewEditor.matchHighlightBackground",
        "peekViewResult.matchHighlightBackground",
        "searchEditor.findMatchBackground"
      ]
    ],
    ["warning.primary/10", ["editor.findRangeHighlightBackground"]],
    [
      danger,
      [
        "charts.red",
        "chat.linesRemovedForeground",
        "debugConsole.errorForeground",
        "debugExceptionWidget.border",
        "debugIcon.breakpointForeground",
        "debugIcon.disconnectForeground",
        "debugIcon.stopForeground",
        "debugTokenExpression.error",
        "debugView.exceptionLabelBackground",
        "diffEditorOverview.removedForeground",
        "editorBracketHighlight.unexpectedBracket.foreground",
        "editorError.foreground",
        "editorGutter.deletedBackground",
        "editorOverviewRuler.deletedForeground",
        "editorOverviewRuler.errorForeground",
        "errorForeground",
        "gitDecoration.conflictingResourceForeground",
        "gitDecoration.deletedResourceForeground",
        "gitDecoration.stageDeletedResourceForeground",
        "inputValidation.errorBorder",
        "list.errorForeground",
        "list.invalidItemForeground",
        "listFilterWidget.noMatchesOutline",
        "minimap.errorHighlight",
        "minimapGutter.deletedBackground",
        "notebookStatusErrorIcon.foreground",
        "notificationsErrorIcon.foreground",
        "problemsErrorIcon.foreground",
        "pullRequests.closed",
        "scmGraph.historyItemHoverDeletionsForeground",
        "statusBarItem.errorBackground",
        "terminal.ansiRed",
        "terminalCommandDecoration.errorBackground",
        "testing.iconErrored",
        "testing.iconFailed",
        "testing.message.error.decorationForeground"
      ]
    ],
    [`danger.primary${bright}`, ["terminal.ansiBrightRed"]],
    [
      "danger.primary/20",
      [
        "debugExceptionWidget.background",
        "diffEditor.removedTextBackground",
        "editorMarkerNavigationError.background",
        "inlineChatDiff.removed",
        "inputValidation.errorBackground",
        "testing.message.error.lineBackground",
        "testing.uncoveredBackground"
      ]
    ],
    ["danger.primary/10", ["diffEditor.removedLineBackground"]],
    [light ? "emphasis" : "hairline", ["terminal.ansiBlack"]],
    [light ? "subtle-inactive" : "ink", ["terminal.ansiWhite"]],
    [light ? "subtle" : "emphasis", ["terminal.ansiBrightWhite"]],
    [
      light ? "emphasis/15" : "sunken/60",
      [
        "editorStickyScroll.shadow",
        "inlineChat.shadow",
        "scrollbar.shadow",
        "sideBarStickyScroll.shadow",
        "widget.shadow"
      ]
    ]
  ];

  return {
    name: `cyclone-${id}`,
    displayName: `Cyclone ${titleCase(id)}`,
    type: light ? ("light" as const) : ("dark" as const),
    bg: color("canvas"),
    fg: color("emphasis"),
    semanticHighlighting: true,
    semanticTokenColors,
    tokenColors,
    colors: Object.fromEntries(
      workbench
        .flatMap(([value, keys]) =>
          keys.map(key => [key, color(value)] as const)
        )
        .sort(([a], [b]) => a.localeCompare(b))
    )
  };
}
