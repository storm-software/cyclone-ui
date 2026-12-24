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

import { Computer, DocumentCode } from "@cyclone-ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
  Code,
  CodeBlock,
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
  CodeElement,
  CodeSpan,
  Pre
} from "./CodeBlock";

const TypeScriptCode = () => (
  <Pre>
    <CodeElement>
      <CodeSpan data-line>
        <CodeSpan style={{ color: "#7c3aed" }}>const</CodeSpan>{" "}
        <CodeSpan data-highlighted-chars>message</CodeSpan> ={" "}
        <CodeSpan style={{ color: "#059669" }}>&quot;Hello, Cyclone!&quot;</CodeSpan>;
        {"\n"}
      </CodeSpan>
      <CodeSpan data-line data-highlighted-line>
        console.log(message);{"\n"}
      </CodeSpan>
      <CodeSpan data-line>
        <CodeSpan className="nd-copy-ignore">$ </CodeSpan>export {"{ message }"};
      </CodeSpan>
    </CodeElement>
  </Pre>
);

const overflowingCode = Array.from(
  { length: 48 },
  (_, index) => `const codeBlockLine${index} = "${"x".repeat(120)}";\n`
).join("");

const meta = {
  title: "Docs/CodeBlock",
  component: CodeBlock,
  tags: ["autodocs"],
  parameters: {
    layout: "padded"
  },
  args: {
    width: 640,
    maxWidth: "100%"
  }
} satisfies Meta<typeof CodeBlock>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Base: Story = {
  render: args => (
    <CodeBlock {...args} title="example.ts" icon={<DocumentCode color="ink" />}>
      <TypeScriptCode />
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const copy = canvas.getByRole("button", { name: "Copy text" });
    await userEvent.click(copy);
    await expect(
      canvas.getByRole("button", { name: "Copied text" })
    ).toBeInTheDocument();

    const frame = canvasElement.querySelector<HTMLElement>(
      ".cyclone-code-block"
    );
    const viewport = canvasElement.querySelector<HTMLElement>(
      ".cyclone-code-block-viewport"
    );
    await expect(
      Number.parseFloat(getComputedStyle(frame!).borderTopWidth)
    ).toBeGreaterThan(0);
    await expect(
      Number.parseFloat(getComputedStyle(viewport!).borderTopWidth)
    ).toBeGreaterThan(0);
  }
};

export const WithoutTitle: Story = {
  render: args => (
    <CodeBlock {...args}>
      <TypeScriptCode />
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector<HTMLElement>(
      ".cyclone-code-block"
    );
    const viewport = canvasElement.querySelector<HTMLElement>(
      ".cyclone-code-block-viewport"
    );

    await expect(frame).not.toBeNull();
    await expect(viewport).not.toBeNull();

    const frameBorder = Number.parseFloat(
      getComputedStyle(frame!).borderTopWidth
    );
    const viewportBorder = Number.parseFloat(
      getComputedStyle(viewport!).borderTopWidth
    );

    await expect(viewportBorder).toBe(0);
    await expect(frameBorder).toBeGreaterThan(0);
    await expect(frameBorder).toBeLessThan(2);
  }
};

export const WithoutCopy: Story = {
  render: args => (
    <CodeBlock {...args} title="read-only.ts" allowCopy={false}>
      <TypeScriptCode />
    </CodeBlock>
  )
};

export const LineNumbers: Story = {
  render: args => (
    <CodeBlock
      {...args}
      title="line-numbers.ts"
      data-line-numbers={true}
      data-line-numbers-start={4}>
      <TypeScriptCode />
    </CodeBlock>
  )
};

export const KeepShikiBackground: Story = {
  render: args => (
    <CodeBlock
      {...args}
      title="shiki.ts"
      keepBackground={true}
      style={
        {
          "--shiki-light-bg": "#f6f8fa",
          "--shiki-dark-bg": "#0d1117"
        } as any
      }>
      <TypeScriptCode />
    </CodeBlock>
  )
};

export const ScrollbarsWhenContentOverflows: Story = {
  render: args => (
    <CodeBlock
      {...args}
      title="overflow.ts"
      viewportProps={{ style: { maxHeight: 120 } }}>
      <Pre>
        <CodeElement>{overflowingCode}</CodeElement>
      </Pre>
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector<HTMLElement>(
      ".cyclone-code-block-viewport"
    );

    await expect(viewport).not.toBeNull();
    await expect(viewport).toHaveClass("cyclone-scroll-view");
    await expect(getComputedStyle(viewport!).overflowX).toBe("auto");
    await expect(getComputedStyle(viewport!).overflowY).toBe("auto");
    await expect(viewport!.scrollWidth).toBeGreaterThan(viewport!.clientWidth);
    await expect(viewport!.scrollHeight).toBeGreaterThan(
      viewport!.clientHeight
    );
  }
};

export const NoScrollbarsWhenContentFits: Story = {
  render: args => (
    <CodeBlock
      {...args}
      title="fits.ts"
      viewportProps={{ style: { maxHeight: 120 } }}>
      <TypeScriptCode />
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector<HTMLElement>(
      ".cyclone-code-block-viewport"
    );

    await expect(viewport).not.toBeNull();
    await expect(viewport).toHaveClass("cyclone-scroll-view");
    await expect(getComputedStyle(viewport!).overflowX).toBe("auto");
    await expect(getComputedStyle(viewport!).overflowY).toBe("auto");
    await expect(viewport!.scrollWidth).toBeLessThanOrEqual(
      viewport!.clientWidth
    );
    await expect(viewport!.scrollHeight).toBeLessThanOrEqual(
      viewport!.clientHeight
    );
  }
};

export const Tabs: Story = {
  render: args => (
    <CodeBlockTabs defaultValue="pnpm" width={args.width}>
      <CodeBlockTabsList>
        <CodeBlockTabsTrigger value="pnpm">pnpm</CodeBlockTabsTrigger>
        <CodeBlockTabsTrigger value="npm">npm</CodeBlockTabsTrigger>
      </CodeBlockTabsList>
      <CodeBlockTab value="pnpm">
        <CodeBlock allowCopy={true}>
          <Pre>
            <CodeElement>pnpm add @cyclone-ui/code-block</CodeElement>
          </Pre>
        </CodeBlock>
      </CodeBlockTab>
      <CodeBlockTab value="npm">
        <CodeBlock allowCopy={true}>
          <Pre>
            <CodeElement>npm install @cyclone-ui/code-block</CodeElement>
          </Pre>
        </CodeBlock>
      </CodeBlockTab>
    </CodeBlockTabs>
  )
};

export const CompoundCompatibility: Story = {
  render: args => (
    <CodeBlock {...args} allowCopy={false}>
      <CodeBlock.Header>
        <CodeBlock.Header.Icon>
          <Computer />
        </CodeBlock.Header.Icon>
        <CodeBlock.Header.Heading>terminal</CodeBlock.Header.Heading>
      </CodeBlock.Header>
      <CodeBlock.Body>pnpm exec nx build code-block</CodeBlock.Body>
    </CodeBlock>
  )
};

const highlightedCode = `// Highlighted with the Cyclone Shiki theme for the active mode.
import { CodeBlock } from "@cyclone-ui/code-block";

export const greet = async (name: string): Promise<string> => {
  const count = 42;

  return \`Hello, \${name}! (\${count})\`;
};
`;

export const Highlighted: Story = {
  args: {
    title: "greet.ts",
    "data-line-numbers": true
  },
  render: args => (
    <CodeBlock {...args}>
      <Code lang="ts">{highlightedCode}</Code>
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const keyword = await canvas.findByText("import");

    await expect(keyword.style.color).not.toBe("");
  }
};
