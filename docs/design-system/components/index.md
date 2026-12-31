---
title: Components
description: Catalog of the Cyclone UI components, with a link to each component page.
documentType: reference
tags: [design-system, components]
---

# Components

Each folder in `components` is one package. You copy a component into your app with the [CLI](../../packages/cli.md). Icons, [`ThemeableIcon`](../icons/themeable-icon.md), and the [vectors](../icons/vectors.md) live in the [icon gallery](../icons/index.md). Illustrations have their own [gallery](../illustrations/index.md).

The pages below describe the public parts and props. Choose a semantic token for color, space, and type. The token catalogs are in [Tokens](../tokens/index.md).

## Layout

| Component | Purpose |
| --- | --- |
| [Page](./page.md) | A Page layout compound component with Banner, TopNav (Start, Middle and End slots), SideNav, SideNavToggle, Main and Panel areas. |
| [Docs Page](./docs-page.md) | A DocsPage layout compound component for documentation and long-form reading, built on Page. |
| [Article Page](./article-page.md) | An ArticlePage layout compound component for blog posts and documentation articles. |
| [Mobile Page](./mobile-page.md) | A phone screen with a header (Back, icon, title, actions), content, and an optional footer on the floating color, which blocks such as Notifications and Email Client make their own header. |
| [Container](./container.md) | A themed surface Container that wraps content in a padded, rounded box. |
| [Card](./card.md) | A themed card container with a gradient background and an optional accent color. |
| [Footer](./footer.md) | A responsive site footer with compound layout parts for an introduction, action, navigation sections, links, a bottom rail with brand, copyright and legal links, and a background logo. |
| [Navigation Header](./navigation-header.md) | A responsive site header made of Logo, Navigation, Actions and MenuButton slots. |
| [Scroll View](./scroll-view.md) | A scroll container built on Tamagui's ScrollView, with a thin themed scrollbar on web that is highlighted on hover. |
| [Divider](./divider.md) | A simple horizontal or vertical line used to separate content. |
| [Glitch Separator](./glitch-separator.md) | A decorative section divider that draws a ragged grid of seeded pseudo-random squares in SVG between a top and bottom color. |
| [Overlay](./overlay.md) | A full-bleed backdrop that partially obscures background content with a blurred, theme-tinted gradient that fades in and out on enter/exit. |
| [Terrain Footer](./terrain-footer.md) | A Footer block with a wireframe terrain backdrop and a noise overlay. |
| [Navigation Sidebar](./navigation-sidebar.md) | A vertical navigation block with a workspace switcher, a search button, grouped links, expandable folders, and the signed-in account. It fills `Page.SideNav` or `DocsPage.SideNav`, or stands alone as a bordered card. |
| [Article Progress Header](./article-progress-header.md) | A sticky strip of an article's section links in one row that marks the section the reader is in. Use it where a side table of contents has no room. |
| [Floating Toolbar](./floating-toolbar.md) | A draggable, pill-shaped toolbar fixed to the bottom of the viewport for page-level controls, with an optional table of contents that shows reading progress. |

## Actions

| Component | Purpose |
| --- | --- |
| [Button](./button.md) | A pressable button with Button.Text and Button.Icon subcomponents and primary, secondary, tertiary, outlined, ghost, link and cascade hover variants. |
| [Next Button](./next-button.md) | A Button preset labeled "Next" by default, with a right-arrow icon that animates on hover. |
| [Previous Button](./previous-button.md) | A button with an animated left-arrow icon and a default "Previous" label. |
| [Like Button](./like-button.md) | A toggle button with a thumbs-up icon that can be controlled (liked, onLikedChange) or uncontrolled (defaultLiked), and has sm, md and lg sizes. |
| [Toggle](./toggle.md) | A clickable toggle that is either on or off, with several styles and sizes. |
| [Toggle Group](./toggle-group.md) | A clickable group of toggle components that exists in either an "on" or "off" state with various styles and sizes. |
| [Submit Button](./submit-button.md) | A Button preset that shows pending, success, and error states while an async submit runs. |
| [Dropdown Button](./dropdown-button.md) | A split button: a main action joined to a chevron that opens a menu of related actions. |
| [Copy Page Dropdown Button](./copy-page-dropdown-button.md) | A docs "Copy page" split button that copies the page's Markdown and opens it in Claude, ChatGPT, T3 Chat, or Cursor. |
| [Theme Toggler](./theme-toggler.md) | A button that switches between light and dark mode, with a shape reveal on the web. |

## Forms

| Component | Purpose |
| --- | --- |
| [Form](./form.md) | A form root that renders a native form element and provides Cyclone UI form state through FormProvider. |
| [Field](./field.md) | A form field wrapper that connects a control to Cyclone UI form state and provides Field.Label, Field.Link, Field.Details, Field.Icon and Field.ThemeIcon parts. |
| [Input](./input.md) | A composable text input with Input.TextBox, Input.TextBox.Value, Input.Separator and Input.Trigger (with Icon and Text) subcomponents. |
| [Text Area](./text-area.md) | A multiline text input that renders a textarea with 3 rows by default and uses the same tokens as the Cyclone UI Input. |
| [Markdown Editor](./markdown-editor.md) | A Markdown editor with Write, Split and Preview views, a live word count, and a preview that renders Markdown with Cyclone UI components. |
| [Rich Text Editor](./rich-text-editor.md) | A rich text editor built on Tiptap, with a block menu, format toggles, a link popover, Markdown shortcuts, and live word, character and reading-time counts. |
| [Checkbox](./checkbox.md) | A themed checkbox built on the Tamagui Checkbox, showing a check or a minus indicator for the indeterminate state. |
| [Radio Group](./radio-group.md) | A RadioGroup compound component (RadioGroup.Item) built on Tamagui's radio group. |
| [Reorder](./reorder.md) | A list of items with any content that the user puts in order by dragging their handles, with the arrow keys, or with up and down buttons on mobile, and can remove with an X button that shows on hover. |
| [Switch](./switch.md) | A toggle switch with an animated thumb, sm, md and lg sizes, and a disabled state. |
| [Select](./select.md) | A dropdown select with Select.TextBox, Select.TextBox.Value and Select.Items subcomponents. |
| [Theme Select](./theme-select.md) | A Select preloaded with each color theme, each option in its theme's `primary` color. |
| [Slider](./slider.md) | A Material-style slider, built on the Tamagui Slider, for choosing a single value or, when given an array, a range. |
| [Number Input](./number-input.md) | A NumberInput built on Input that renders a type=number text box with decrease (minus) and increase (plus) buttons. |
| [Password Input](./password-input.md) | A password input with a show/hide toggle and a caps-lock warning. |
| [Search Input](./search-input.md) | A headless search text input with a magnifying-glass icon. |
| [OTP Input](./otp-input.md) | A one-time passcode input that renders one numeric input per digit (4 by default). |
| [Phone Number Input](./phone-number-input.md) | A headless phone number input built on Input that adds a searchable country-code picker with flags in a menu. |
| [Currency Amount Input](./currency-amount-input.md) | A money amount input with a searchable currency menu. The amount is masked for the selected currency's decimal places while typing and formatted for the locale on blur, and its value is a currency code with a decimal string amount. |
| [Address Input](./address-input.md) | An address search field: a SearchInput whose suggestions come from an address search API endpoint (GET <endpoint>?q=<text> returning label/latitude/longitude options), with a map of the chosen address. |
| [Address Map](./address-map.md) | A static map centered on an address, with a marker and the tile attribution. Shared by Address Input and Manual Address Input. |
| [Credit Card Input](./credit-card-input.md) | Credit card fields (card number, expiry date, security code and name on card) built on Input, with a card preview that follows what is entered. |
| [Date Picker](./date-picker.md) | A date input with a masked text box and a calendar popover that has day, month and year views. |
| [Time Picker](./time-picker.md) | A time input with a masked text box and a clock popover whose hand can be pressed or dragged to pick the hour and minutes. |
| [Calendar](./calendar.md) | A stand-alone calendar with day, month and year views that selects a single date or a start and end date range. |
| [Color Picker](./color-picker.md) | A color input with a swatch trigger that opens a popover to pick the color from an area, sliders, channel fields and preset swatches. |
| [Color Swatches](./color-swatches.md) | A row of preset color swatches for picking one color, used on its own, in a Field, or in the Color Picker popover. |
| [Color Area](./color-area.md) | A 2D color picker, built on the React Stately color model, for selecting two channels of a color from a gradient area by dragging a thumb or using the keyboard. |
| [File Picker](./file-picker.md) | A file and image picker with a dashed drop zone that supports drag and drop on the web and the native document picker on mobile. |
| [Tag Picker](./tag-picker.md) | A TagPicker input that turns typed text into removable tags. |
| [Multi Input](./multi-input.md) | A free-form input for several values, shown as removable pills, with autocomplete suggestions. |
| [Rating](./rating.md) | A row of icons, stars by default, for displaying or selecting a rating. |
| [Manual Address Input](./manual-address-input.md) | A set of form fields for entering a postal address by hand that adapts to the selected country. |

## Feedback

| Component | Purpose |
| --- | --- |
| [Alert](./alert.md) | An inline alert banner with compound parts (Alert.Icon, Alert.Content.Heading, Alert.Content.Body, Alert.Close). |
| [Banner](./banner.md) | A dismissible, full-width announcement bar with a message, an optional link, and a close button, colored by its `type`. |
| [Alert Dialog](./alert-dialog.md) | A modal alert dialog built on the Cyclone UI Dialog, with an overlay, a theme-based status icon, and compound Trigger, Container, Icon, Content (Heading, Body), Action and Close parts. |
| [Callout](./callout.md) | A highlighted content panel with a theme-colored gradient and diagonal pattern background. |
| [Message](./message.md) | A toast notification container built on Tamagui Toast that renders each queued toast as a dismissible Alert in the bottom-right corner. |
| [Validation Text](./validation-text.md) | A ValidationText component that shows field validation messages in caption text with an enter/exit animation. |
| [Feedback](./feedback.md) | A Feedback control that pairs a like toggle with a dislike toggle. |
| [Progress](./progress.md) | A themed progress bar built on the Tamagui Progress, with an animated indicator. |
| [Circular Progress](./circular-progress.md) | A circular progress indicator drawn with SVG on top of Tamagui's Progress primitive. |
| [Skeleton](./skeleton.md) | A skeleton component for loading states. |
| [Empty](./empty.md) | An empty state with an icon or avatar, a title, a description, and the actions that fill it. |
| [Spinner](./spinner.md) | A Spinner component that renders the React Native ActivityIndicator inside a Tamagui YStack. |

## Overlays

| Component | Purpose |
| --- | --- |
| [Dialog](./dialog.md) | A modal Dialog compound component built on Tamagui's dialog, with Trigger, Portal, Overlay, Container, Heading, Body, Close and Action parts. |
| [Drawer](./drawer.md) | A side panel built on the Cyclone UI Sheet that slides in from the right by default and comes in sm, md and lg sizes. |
| [Sheet](./sheet.md) | A modal panel that slides in from the top, right, bottom or left edge. |
| [Popover](./popover.md) | A floating popover built on Tamagui Popover, with Popover.Trigger, Popover.Anchor, Popover.Content (with an optional arrow, a ScrollView and Close) parts. |
| [Tooltip](./tooltip.md) | A tooltip built on the Tamagui Tooltip with Trigger and Content parts. |
| [Context Menu](./context-menu.md) | A ContextMenu that shows a list of actions in a popover on large screens and a bottom sheet on small screens. |
| [Search Dialog](./search-dialog.md) | A search icon Button that opens a Dialog for searching the application, like the fumadocs search dialog. |
| [Modal](./modal.md) | A centered dialog with a fixed layout: a pinned header with back and close buttons, a scrolling content panel, and a footer for actions. |
| [Privacy Choices](./privacy-choices.md) | A "Privacy Choices" link-style button that opens a dialog where users review their privacy rights and turn cookie or data-sharing categories on or off. |

## Data display

| Component | Purpose |
| --- | --- |
| [Table](./table.md) | A Table compound component with Header, Body, Row, Cell, HeaderCell and Footer parts that render semantic table elements. |
| [Data Table](./data-table.md) | A data grid built on TanStack Table and the Cyclone UI Table that takes table options (columns and data) and adds sorting, faceted column filtering, client-side pagination with a configurable page size, optional row selection checkboxes, expandable rows, and resizable columns. |
| [Badge](./badge.md) | A Badge that wraps an element and pins a small count or dot to one of its corners. |
| [Avatar](./avatar.md) | Shows a person's image at a fixed size, with an initials or icon fallback, an optional status dot, and an optional crop-and-upload flow. |
| [File](./file.md) | A card for one file that shows its name, size, date, and type over a preview, with download and remove buttons and an upload status. |
| [Attachment](./attachment.md) | A compact chip for a file, as in a chat composer or message: a thumbnail or file-type icon, the name, type and size, upload states, and download and remove buttons. Pressing it opens the file in a viewer. |
| [Tag](./tag.md) | A compact label chip with Tag.Text and Tag.Icon subcomponents. |
| [Timeline](./timeline.md) | A Timeline that renders a list of events joined by a line, vertically or horizontally. |
| [Type Table](./type-table.md) | A documentation table that lists properties with their types. |
| [Guideline](./guideline.md) | A documentation block that pairs a "Prefer" example with an "Avoid" example, each with an image or preview and an explanation. |
| [OpenAPI Docs](./openapi-docs.md) | An API reference generated from an OpenAPI 3.x document, with parameters, request and response schemas, example requests and example responses. |
| [GraphQL Docs](./graphql-docs.md) | An API reference generated from a GraphQL introspection result, with each query, mutation and subscription's signature, arguments and return type beside an example operation and response. |
| [AsyncAPI Docs](./asyncapi-docs.md) | An API reference generated from an AsyncAPI 3.x document, with each operation's channel, servers, authorization, parameters and messages beside a code sample and example messages. |
| [Story](./story.md) | A documentation block that displays a component with a Props panel of controls that update it, plus variants, fixed props, and a title and description. |
| [File Tree](./file-tree.md) | A FileTree component that renders a hierarchical file structure using File leaves and expandable Folder branches. |
| [File Manager](./file-manager.md) | A drive explorer for a remote Cloudflare R2 bucket, with a folder tree, a storage meter, folder cards, a sortable file table, uploads by button or drag and drop, previews, downloads, and deletes. |
| [Breadcrumb](./breadcrumb.md) | A breadcrumb trail of Breadcrumb.Item links followed by the current page name. |
| [Pagination](./pagination.md) | A page navigation bar with previous and next buttons, first and last page buttons, and a sliding window of page numbers with ellipses. |
| [Stepper](./stepper.md) | A multi-step wizard built on Tamagui Tabs with a vertical header list that marks completed and current steps with check icons, plus optional step numbers. |
| [Schedule](./schedule.md) | A large week calendar with an hour rail, Day and Week views, a New button that opens the New appointment form in a modal, and a details drawer that edits or removes an event. |
| [Notifications](./notifications.md) | A notification center that groups the user's notifications by day, with All, Unread, and Mentions filters, a Mark all read button, and buttons to mark each one read or unread and to dismiss it. |
| [Chat Client](./chat-client.md) | A team chat block for a Matrix-style server: channels, direct conversations, and invitations with search and unread counts; messages grouped by day and author with reactions, replies, threads, edits, and read receipts; and a composer for text, emoji, and files. |
| [OAuth Consent](./oauth-consent.md) | An OAuth consent screen that asks the user to let an app access their account, with a workspace picker, the permissions asked for, and Cancel and Authorize buttons. |
| [API Key Table](./api-key-table.md) | A table for managing API keys, with masked keys that reveal and copy, service keys that never show in full, and a menu to rotate or revoke each key. |
| [User Profile](./user-profile.md) | A profile card for a person, with a cover image, an avatar, follower counts and actions, their name and job title, and About, Location, Social accounts, Skills, and Experience sections, with optional tabs beside Profile. |
| [Chat Widget](./chat-widget.md) | Chats in the bottom-right corner of the page: a taskbar of avatars with unread counts (up to four, or the three most recent and the rest in a menu) that expand into a chat panel with messages, files, quick replies, and a composer. |
| [Onboarding](./onboarding.md) | A step-by-step block that walks new users through an application, with a step indicator, a feature carousel, numbered tips, and Back and Next buttons. |
| [Kanban Board](./kanban-board.md) | A board of lanes of small change ticket cards that can be dragged to another lane or place, unless the board or the card turns dragging off, and that open the ticket in a drawer with Move to buttons for the lanes. |
| [Change Ticket](./change-ticket.md) | A change ticket's details, with its reference, status, assignee, priority, and estimate, Move to buttons, file attachments, links to other tickets and incidents, and the activity with a box to comment, on its own card or in a drawer. |
| [Incident](./incident.md) | An incident's details and response, with its severity, status, and milestones, a timeline of updates from responders and AI agents with a box to post a new one, and a side panel of affected components, attachments, links to tickets and other incidents, responders, and the error budget spent. |
| [System Alerts](./system-alerts.md) | An inbox of system alerts with firing and pending counts, state filters, and a search, where each alert shows its rule, incident link, recent samples, and value, and opens to Mark resolved and Silence buttons. |
| [System Status](./system-status.md) | A status page with a headline for the system's health, the average uptime over 30, 60, or 90 days, and a row per service with its uptime, a heartbeat chart of its days, and links to its incidents. |
| [System Monitor](./system-monitor.md) | A platform health dashboard with a Live mark, a window picker and Refresh button, headline metrics with their change, a chart beside recent incident activity, and a System Status below. |
| [Tabs](./tabs.md) | A tabbed interface with Header.Item triggers and Content.Item panels. |
| [Accordion](./accordion.md) | A collapsible Accordion compound component (Accordion.Item, Item.Header, Header.Heading, Item.Content) built on Tamagui's accordion. |
| [Collapsible](./collapsible.md) | A single disclosure panel built on Accordion, with Collapsible.Header and Collapsible.Content subcomponents and a chevron icon. |

## Charts

| Component | Purpose |
| --- | --- |
| [Chart](./chart.md) | Shared building blocks for the Cyclone UI chart packages, built on Recharts. |
| [Area Chart](./area-chart.md) | A composable area chart built on Recharts and the shared Cyclone chart parts. |
| [Bar Chart](./bar-chart.md) | A composable bar chart built on Recharts and the shared Cyclone chart parts. |
| [Line Chart](./line-chart.md) | A composable line chart built on Recharts and the shared Cyclone chart parts. |
| [Composed Chart](./composed-chart.md) | A composable chart that draws bars and lines on the same axes, built on Recharts and the shared Cyclone chart parts. |
| [Candlestick Chart](./candlestick-chart.md) | A candlestick chart for open, high, low and close prices, built on Recharts and the shared Cyclone chart parts. |
| [Pie Chart](./pie-chart.md) | A composable pie and donut chart built on Recharts and the shared Cyclone chart parts. |
| [Radar Chart](./radar-chart.md) | A composable radar chart built on Recharts and the shared Cyclone chart parts. |
| [Radial Chart](./radial-chart.md) | A composable radial bar chart built on Recharts and the shared Cyclone chart parts. |
| [Sankey Chart](./sankey-chart.md) | A composable Sankey diagram built on Recharts and the shared Cyclone chart parts. |
| [Heartbeat Chart](./heartbeat-chart.md) | A row of uptime bars colored by a monitored service's health, with a details card for each bar. |
| [Heatmap Chart](./heatmap-chart.md) | A GitHub-style calendar heatmap built on Recharts, with one square per day colored by its value. |
| [TradingView Chart](./trading-view-chart.md) | A TradingView Lightweight Charts chart (candlestick, bar, line, area, baseline, histogram or custom series) drawn in the Cyclone chart style. |

## Workflow

| Component | Purpose |
| --- | --- |
| [Workflow](./workflow.md) | A React Flow canvas in the active Cyclone theme for building workflow editors, with a dot grid, controls, and a minimap. |
| [Workflow Node](./workflow-node.md) | A card for React Flow custom nodes: a kind tab, a header with icon, heading, tag, and actions menu, a description, a body panel, chips, footer stats, a run status ring, an appendix, and a tooltip. |
| [Workflow Handle](./workflow-handle.md) | A React Flow connection point, with a labeled variant and a variant with a button at the end of a line. |
| [Workflow Nodes](./workflow-nodes.md) | Ready-made nodes built on Workflow Node: a database schema node and a placeholder node. |
| [Workflow Group Node](./workflow-group-node.md) | A group node for a sub-flow, with a label and optional icon in a corner, colored by a theme or a data color. |
| [Workflow Edge](./workflow-edge.md) | Custom React Flow edges: an edge with a button, an edge that shows a value from its source node, and an animated SVG edge. |
| [Workflow Controls](./workflow-controls.md) | Canvas controls: a node search box, a zoom slider, and a zoom select. |
| [Workflow DevTools](./workflow-devtools.md) | A node inspector, change logger, and viewport logger for debugging a workflow canvas. |

## Text

| Component | Purpose |
| --- | --- |
| [Body Text](./body-text.md) | A themed paragraph text component built on Tamagui's SizableText that renders a p element using the body typography tokens. |
| [Heading Text](./heading-text.md) | Themed heading text components: HeadingHeroText, HeadingTitleText, HeadingLargeText, HeadingMediumText, HeadingSmallText and HeadingExtraSmallText. |
| [Eyebrow Text](./eyebrow-text.md) | An uppercase, muted heading (rendered as h5) that uses the eyebrow font. |
| [Link](./link.md) | A themed text link that renders an anchor with href and target on web and opens the URL with Linking on native. |
| [Link Text](./link-text.md) | A LinkText component that renders styled, interactive link text. |
| [Anchor](./anchor.md) | A heading wrapper that renders its children next to a permalink icon. |
| [Inline Code Text](./inline-code-text.md) | An inline span styled for short code snippets, using the code font with a subtle background, padding and rounded corners. |
| [Bytes Text](./bytes-text.md) | A BodyText-based text component that renders a numeric byte count as a human-readable size (such as 1.5 kB) using pretty-bytes. |
| [Number Text](./number-text.md) | A label-styled text component that renders its numeric children with NumberFlow, so changes in value are animated. |
| [Preview Link](./preview-link.md) | A Link with a dotted underline that shows a Tooltip with more details when hovered or focused. |
| [Kbd](./kbd.md) | A keyboard key (`<kbd>`) in three sizes, with `KbdGroup` for key combinations such as Ctrl + K. |
| [Font Preview](./font-preview.md) | A font specimen with a row for each weight and style of a font, in text the reader types at a size chosen with a select or slider. |

## Media and motion

| Component | Purpose |
| --- | --- |
| [Code Block](./code-block.md) | A figure that displays Shiki-highlighted code, with an optional title and icon, a copy-to-clipboard button, line numbers and a scrollable viewport. |
| [Package Command Code Block](./package-command-code-block.md) | A tabbed code block that shows the equivalent npm, pnpm, yarn, bun, deno, and vlt command for an ni-style command (install, run, exec, uninstall and others), each with a copy button. |
| [PDF Document Display](./pdf-document-display.md) | Renders one page of a PDF from a URL or FileResult using react-pdf, with a spinner and PDF icon placeholder while loading or after an error. |
| [Themeable Gradient](./themeable-gradient.md) | A ThemeableGradient component that renders a diagonal LinearGradient. |
| [Confetti Burst Animation](./confetti-burst-animation.md) | An invisible anchor that bursts a ring of accent-colored confetti squares out of its position when its burst() handle is called. |
| [Redacted Animation](./redacted-animation.md) | A RedactedAnimation wrapper that briefly covers its children with an accent-colored mask, then slides the mask away to the left or right to reveal the content. |
| [Ripple Animation](./ripple-animation.md) | A RippleAnimation layer that fills its positioned parent and, when its ripple() handle is called with a press event, grows a fading circle out of the press point (or the center, for a keyboard press). |
| [Color Compositions](./color-compositions.md) | An animated display component reproducing Ellsworth Kelly's "Colors for a Large Wall" as a grid of colored panels. |
| [Scramble Animation](./scramble-animation.md) | Decodes its text from random characters on mount and scrambles the characters near the pointer. |
| [Topographic Background](./topographic-background.md) | A full-bleed topographic map background. The interactive variant warps the contours with WebGL and paints color in under the pointer. |

## AI

| Component | Purpose |
| --- | --- |
| [Chat](./chat.md) | The thread of a conversation with an agent: a scrolling transcript that moves a new turn near the top, lets its reply stream in below, and follows it only while the reader stays at the end. |
| [Prompt Message](./prompt-message.md) | One turn of a conversation: the person's message in a bubble or the agent's reply, with an avatar, a header, and copy, feedback and retry actions. |
| [Prompt Input](./prompt-input.md) | The field a person types a message to an agent in, with attached files, a text box that grows, tools, and a submit button that shows the reply's status. |
| [Suggestion](./suggestion.md) | A row of prompts that the person can send in one press. It scrolls sideways when the prompts don't fit. |
| [Checkpoint](./checkpoint.md) | A marker in a conversation that the person can restore the work to, as a divider, a bordered row or an inline label. |
| [Model Selector](./model-selector.md) | A menu for picking the model (or effort) a prompt is sent to, from a ghost trigger in the prompt input's footer. |
| [AI Usage Limits](./ai-usage-limits.md) | A card of plan limits and usage across AI providers and models, with meters in brand colors and optional pacing. |
| [AI Usage List](./ai-usage-list.md) | A log of AI API requests with their status, endpoint, model, tokens, latency, and cost, which open one at a time into their details. |
| [Context](./context.md) | A meter of how much of the model's context window a conversation uses, with a card that breaks the tokens and cost down. |
| [Trace](./trace.md) | The building block of the AI components: lines that report what an agent did, each with an icon, a title, a status and an optional expandable detail. |
| [Reasoning](./reasoning.md) | A line that reads "Thinking" while the model reasons and "Thought for Ns" when it is done, opening to show the reasoning. |
| [Chain of Thought](./chain-of-thought.md) | An agent's research steps, with search results and images, under a summary line that opens while it works. |
| [Plan](./plan.md) | A plan an agent made before it starts: a title, a description and its steps, each done, running or pending. |
| [Task](./task.md) | A task an agent works through, whose status follows its steps: running, failed or done. |
| [Queue](./queue.md) | An agent's to-do list, in "to do" and "completed" sections that open into each item's details. |
| [Tool](./tool.md) | A tool call: a line that reads Running, Ran, Failed or Denied, opening to the call's input and output. |
| [Confirmation](./confirmation.md) | A request for the person to approve or deny a tool call, and the answer once they give it. |
| [Agent Approval](./agent-approval.md) | One change an AI agent asks to make, as a row that expands to all of its details with Approve and Deny buttons, or the decision once it is made. |
| [Agent Approval List](./agent-approval-list.md) | A queue of the changes an AI agent asks to make, where each row expands to all of a request's details with Approve and Deny buttons, or the decision once it is made. |
| [Agent Threads](./agent-threads.md) | A block for running coding agents side by side: a sidebar of threads, those waiting for you first, with approvals, diffs, a terminal, automations that start on a schedule or an event, and several remote devices. |
| [Terminal](./terminal.md) | A command an agent ran, with its streaming output, exit code, and copy and clear buttons. |
| [Run Log](./run-log.md) | A run's status, elapsed time and Stop button, with tabs for its steps and a terminal-style log you can filter by level. |
| [Subagent](./subagent.md) | A subagent an agent started, with its model, instructions, tool calls and output. |
| [Sources](./sources.md) | A "Used N sources" line that opens into the links a reply drew on. |
| [Inline Citation](./inline-citation.md) | A citation in the text of a reply that shows its sources in a card on hover, focus or press. |
| [Stack Trace](./stack-trace.md) | A JavaScript error with its stack: the error, your own frames, and the framework frames folded away. |
| [Test Results](./test-results.md) | A test run's summary, suites and tests, each passed, failed, skipped or running, opening to the failures. |
| [Email Client](./email-client.md) | An email client block ported from Cloudflare's Agentic Inbox: folders, a conversation list, threads, a compose form with a rich text editor, mailboxes, settings, and an AI agent panel with an MCP tab. |

## Utilities

| Component | Purpose |
| --- | --- |
| [Visually Hidden](./visually-hidden.md) | A wrapper that hides its content visually but keeps it available to screen readers. |
| [Table of Contents](./table-of-contents.md) | A page navigation list built from an array of heading items, each with a title, a hash URL and a depth. |

## Page format

Every component page has the same parts, in this order: an introduction, Installation, Import, Usage, Anatomy, Examples, Props, then the variant, state, behavior, and accessibility sections the component needs, then Related and Source.

- **Installation** gives the `cyclone-ui add` command, the files it copies, the components it copies with them, and the packages it adds.
- **Anatomy** shows how the parts nest and what each part renders: the primitive it is built on, and the web element or role.
- **Examples** lists the Storybook stories of the component by export name.

The `component` block in the front matter of each page names the CLI install name, the package, and the stories files. A docs site can use it to render each component live, with controls. See [Render the component catalog](../guides/render-the-component-catalog.md).

## Related

- [Design system overview](../index.md)
- [Icons](../icons/index.md)
- [Tokens](../tokens/index.md)
