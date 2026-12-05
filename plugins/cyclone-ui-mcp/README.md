# cyclone-ui-mcp

Agent plugin that registers the MCP server built into [`@cyclone-ui/cli`](../../packages/cli/README.md) (`cyclone-ui mcp`, stdio). The repository's [`.plugin/marketplace.json`](../../.plugin/marketplace.json) lists it next to the `cyclone-ui` skills plugin, so one command installs both:

```bash
npx plugins add storm-software/cyclone-ui
```

`npx` runs the CLI installed in the current project, or the latest published version if the project doesn't have one. Without a project install, the first start downloads the CLI (about a minute), which can exceed an agent's MCP startup timeout; the server connects on the next start. Add the CLI to the project (`pnpm add -D @cyclone-ui/cli`) to skip the download.

## Why this is a separate plugin

Agent plugins declare MCP servers in a `.mcp.json` file at the plugin root. The `cyclone-ui` skills plugin is the repository root (so `skills/` stays where `npx skills` installs read it), and devenv regenerates the root `.mcp.json` with each developer's local servers. A committed root `.mcp.json` would be overwritten, so the CLI's server lives in this directory instead.

## Launch flags

- `--legacy-peer-deps`: npm 10 (the default with Node.js 22) crashes with `Cannot read properties of null (reading 'edgesOut')` when it resolves the CLI's peer dependencies. The CLI doesn't load the skipped peers at runtime.
- `FORCE_COLOR=0`: the CLI exits at startup when `FORCE_COLOR` is unset. Setting it to `0` also keeps ANSI color codes out of tool results.

Remove a flag once `@cyclone-ui/cli` no longer needs it.
