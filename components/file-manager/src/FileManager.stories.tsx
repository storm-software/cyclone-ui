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

// cspell:ignore wordprocessingml spreadsheetml presentationml

import { TopographicBackground } from "@cyclone-ui/topographic-background";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import type { FileManagerProps } from "./FileManager";
import { FileManager } from "./FileManager";
import type {
  FileManagerBucket,
  FileManagerListOptions,
  FileManagerObject,
  FileManagerPutOptions
} from "./types";

interface Seed {
  size: number;
  uploaded: string;
  contentType?: string;
  /** A text file's contents, for its preview. */
  text?: string;
}

const KB = 1024;
const MB = 1024 * KB;

const SEED: Record<string, Seed> = {
  "README.md": {
    size: 3.2 * KB,
    uploaded: "2026-11-28T09:12:00Z",
    contentType: "text/markdown",
    text: "# acme-assets\n\nStatic assets for acme.dev, served from R2 through the assets Worker.\n"
  },
  "robots.txt": {
    size: 120,
    uploaded: "2026-10-02T16:40:00Z",
    contentType: "text/plain",
    text: "User-agent: *\nAllow: /\n"
  },
  "favicon.ico": {
    size: 15 * KB,
    uploaded: "2026-06-14T11:05:00Z",
    contentType: "image/x-icon"
  },
  "manifest.json": {
    size: 1.1 * KB,
    uploaded: "2026-11-20T08:30:00Z",
    contentType: "application/json",
    text: '{\n  "name": "Acme",\n  "short_name": "Acme",\n  "display": "standalone"\n}\n'
  },
  "pricing-2027.csv": {
    size: 48 * KB,
    uploaded: "2026-11-30T14:22:00Z",
    contentType: "text/csv",
    text: "plan,monthly,yearly\nstarter,0,0\nteam,24,240\nbusiness,79,790\n"
  },
  "images/": { size: 0, uploaded: "2026-01-04T10:00:00Z" },
  "images/hero.png": {
    size: 2.4 * MB,
    uploaded: "2026-11-27T13:45:00Z",
    contentType: "image/png"
  },
  "images/logo.svg": {
    size: 6.8 * KB,
    uploaded: "2026-09-18T10:10:00Z",
    contentType: "image/svg+xml"
  },
  "images/team-offsite.jpg": {
    size: 5.1 * MB,
    uploaded: "2026-08-03T17:02:00Z",
    contentType: "image/jpeg"
  },
  "images/product-shot.webp": {
    size: 860 * KB,
    uploaded: "2026-11-12T09:48:00Z",
    contentType: "image/webp"
  },
  "images/2026/q1-launch.png": {
    size: 1.7 * MB,
    uploaded: "2026-03-01T08:00:00Z",
    contentType: "image/png"
  },
  "images/2026/q4-banner.jpg": {
    size: 940 * KB,
    uploaded: "2026-10-28T12:30:00Z",
    contentType: "image/jpeg"
  },
  "images/icons/arrow.svg": {
    size: 1.2 * KB,
    uploaded: "2026-05-21T15:00:00Z",
    contentType: "image/svg+xml"
  },
  "documents/q3-report.pdf": {
    size: 3.9 * MB,
    uploaded: "2026-10-06T09:00:00Z",
    contentType: "application/pdf"
  },
  "documents/vendor-contract.docx": {
    size: 412 * KB,
    uploaded: "2026-07-22T13:15:00Z",
    contentType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  },
  "documents/budget-2027.xlsx": {
    size: 268 * KB,
    uploaded: "2026-11-25T18:40:00Z",
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  },
  "documents/roadmap.pptx": {
    size: 7.6 * MB,
    uploaded: "2026-11-18T10:20:00Z",
    contentType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  },
  "documents/archive/2025-annual.pdf": {
    size: 11.2 * MB,
    uploaded: "2026-01-15T09:00:00Z",
    contentType: "application/pdf"
  },
  "videos/product-demo.mp4": {
    size: 182 * MB,
    uploaded: "2026-11-02T20:10:00Z",
    contentType: "video/mp4"
  },
  "videos/onboarding.webm": {
    size: 64 * MB,
    uploaded: "2026-09-09T11:30:00Z",
    contentType: "video/webm"
  },
  "audio/podcast-ep12.mp3": {
    size: 38 * MB,
    uploaded: "2026-11-21T07:00:00Z",
    contentType: "audio/mpeg"
  },
  "backups/db-2026-11-30.sql.gz": {
    size: 512 * MB,
    uploaded: "2026-11-30T03:00:00Z",
    contentType: "application/gzip"
  },
  "logs/worker-2026-11-30.log": {
    size: 2.2 * MB,
    uploaded: "2026-11-30T23:59:00Z",
    contentType: "text/plain",
    text: "2026-11-30T23:59:00Z GET /images/hero.png 200 12ms\n"
  }
};

const IMAGE_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899"];

/** A generated picture, so image previews work without the network. */
const pictureUrl = (key: string) => {
  const color = IMAGE_COLORS[key.length % IMAGE_COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#111827"/></linearGradient></defs><rect width="960" height="600" fill="url(#g)"/><text x="48" y="552" fill="#fff" font-family="sans-serif" font-size="40">${key}</text></svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

interface MemoryBucketOptions {
  /** The most files one `list()` returns. @defaultValue 1000 */
  pageSize?: number;
  /** How long each call takes, in milliseconds. @defaultValue 300 */
  latency?: number;
}

/**
 * A bucket in memory that lists like R2 does with `delimiter: "/"`: the
 * files directly in a folder, and its subfolders as `delimitedPrefixes`.
 */
const createMemoryBucket = (
  seed: Record<string, Seed>,
  { pageSize = 1000, latency = 300 }: MemoryBucketOptions = {}
) => {
  const objects = new Map<string, FileManagerObject & { body?: Blob }>(
    Object.entries(seed).map(([key, { size, uploaded, contentType }]) => [
      key,
      {
        key,
        size: Math.round(size),
        uploaded,
        httpMetadata: contentType ? { contentType } : undefined
      }
    ])
  );
  const blobUrls = new Map<Blob, string>();
  const wait = async () =>
    new Promise(resolve => {
      setTimeout(resolve, latency);
    });

  const bucket = {
    list: async ({ prefix, cursor }: FileManagerListOptions) => {
      await wait();
      const folders = new Set<string>();
      const files: FileManagerObject[] = [];
      for (const key of [...objects.keys()].sort()) {
        if (!key.startsWith(prefix)) {
          continue;
        }
        const rest = key.slice(prefix.length);
        const slash = rest.indexOf("/");
        if (slash >= 0) {
          folders.add(`${prefix}${rest.slice(0, slash + 1)}`);
        } else {
          const { body: _body, ...object } = objects.get(key)!;
          files.push(object);
        }
      }
      const start = Number(cursor ?? 0);
      const end = start + pageSize;

      return {
        objects: files.slice(start, end),
        delimitedPrefixes: start === 0 ? [...folders] : [],
        truncated: end < files.length,
        cursor: end < files.length ? String(end) : undefined
      };
    },
    put: async (
      key: string,
      value: Blob,
      { onProgress }: FileManagerPutOptions = {}
    ) => {
      // Sends a file in ten steps, reporting the bytes sent after each, as an
      // upload through `XMLHttpRequest` would.
      if (value.size > 0) {
        for (let step = 1; step <= 10; step += 1) {
          await new Promise(resolve => {
            setTimeout(resolve, latency / 2);
          });
          onProgress?.(Math.round((value.size * step) / 10));
        }
      }
      await wait();
      objects.set(key, {
        key,
        size: value.size,
        uploaded: new Date(),
        httpMetadata: value.type ? { contentType: value.type } : undefined,
        body: value
      });
    },
    delete: async (keys: string[]) => {
      await wait();
      keys.forEach(key => objects.delete(key));
    },
    url: (key: string) => {
      const body = objects.get(key)?.body;
      if (body) {
        if (!blobUrls.has(body)) {
          blobUrls.set(body, URL.createObjectURL(body));
        }

        return blobUrls.get(body)!;
      }
      const text = seed[key]?.text;
      if (text !== undefined) {
        return `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;
      }

      return /\.(?:png|jpe?g|webp|svg)$/i.test(key)
        ? pictureUrl(key)
        : "data:application/octet-stream;base64,";
    }
  } satisfies Required<FileManagerBucket>;

  return bucket;
};

type StoryArgs = Omit<FileManagerProps, "bucket"> & {
  /** Builds the story's bucket; each mount starts from a fresh one. */
  createBucket: () => FileManagerBucket;
};

const BucketStory = ({ createBucket, ...args }: StoryArgs) => {
  const [bucket] = useState(createBucket);

  return <FileManager {...args} bucket={bucket} />;
};

const meta: Meta<StoryArgs> = {
  title: "Blocks/FileManager",
  component: BucketStory,
  tags: ["autodocs"],
  args: {
    name: "acme-assets",
    storage: { used: 6.4 * 1000 ** 3, total: 10 * 1000 ** 3 },
    createBucket: () => createMemoryBucket(SEED),
    onPrefixChange: fn(),
    height: 720
  },
  argTypes: {
    createBucket: { table: { disable: true } }
  }
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

const findMain = async (canvasElement: HTMLElement, name: string) =>
  within(await within(canvasElement).findByRole("main", { name }));

export const Base: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const root = await findMain(canvasElement, "All files");

    // The root's subfolders show as cards, and its files in the table.
    await expect(
      await root.findByRole("button", { name: "Open README.md" })
    ).toBeVisible();
    await expect(root.getByRole("button", { name: "images" })).toBeVisible();
    await expect(
      root.queryByRole("button", { name: "Open images/" })
    ).toBeNull();

    // A folder card opens the folder.
    await userEvent.click(root.getByRole("button", { name: "images" }));
    await expect(args.onPrefixChange).toHaveBeenLastCalledWith("images/");
    const images = await findMain(canvasElement, "images");
    await expect(
      await images.findByRole("button", { name: "Open hero.png" })
    ).toBeVisible();
    await expect(images.getByRole("button", { name: "2026" })).toBeVisible();

    // The sidebar tree opened the branch to it, and marks it current.
    const tree = canvas.getByRole("navigation", { name: "Folders" });
    await waitFor(async () =>
      expect(
        within(tree).getByRole("button", { name: "images" })
      ).toHaveAttribute("aria-current", "page")
    );
    await expect(
      within(tree).getByRole("button", { name: "Collapse images" })
    ).toHaveAttribute("aria-expanded", "true");

    // The search narrows the folder by name.
    await userEvent.type(images.getByLabelText("Search in images"), "hero");
    await waitFor(async () =>
      expect(images.queryByRole("button", { name: "Open logo.svg" })).toBeNull()
    );
    await expect(
      images.getByRole("button", { name: "Open hero.png" })
    ).toBeVisible();
    await expect(images.queryByRole("button", { name: "2026" })).toBeNull();

    // The path goes back up, and the search starts over.
    await userEvent.click(images.getByRole("button", { name: "All files" }));
    const back = await findMain(canvasElement, "All files");
    await expect(back.getByLabelText("Search in All files")).toHaveValue("");
    await expect(args.onPrefixChange).toHaveBeenLastCalledWith("");
  }
};

export const Preview: Story = {
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    await userEvent.click(
      await root.findByRole("button", { name: "Open robots.txt" })
    );

    // The text file opens in the preview dialog, which fades in.
    const dialog = await screen.findByRole("dialog", { name: "robots.txt" });
    await waitFor(async () =>
      expect(within(dialog).getByText(/User-agent/)).toBeVisible()
    );
  }
};

export const Delete: Story = {
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    await root.findByRole("button", { name: "Open README.md" });

    // A row's menu asks before deleting.
    await userEvent.click(
      root.getByRole("button", { name: "Actions for row 1" })
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete" })
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Delete 1 file?"
    });
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete" })
    );

    await waitFor(async () =>
      expect(root.queryByRole("button", { name: "Open README.md" })).toBeNull()
    );
    await expect(
      root.getByRole("button", { name: "Open robots.txt" })
    ).toBeVisible();

    // Selected files delete together.
    await userEvent.click(root.getByRole("checkbox", { name: "Select row 1" }));
    await userEvent.click(root.getByRole("checkbox", { name: "Select row 2" }));
    await expect(root.getByText("2 selected")).toBeVisible();
    await userEvent.click(root.getByRole("button", { name: "Delete" }));
    const bulk = await screen.findByRole("dialog", { name: "Delete 2 files?" });
    await userEvent.click(within(bulk).getByRole("button", { name: "Delete" }));
    await waitFor(async () =>
      expect(root.queryByText("2 selected")).toBeNull()
    );
    await waitFor(async () =>
      expect(root.getAllByRole("button", { name: /^Open / })).toHaveLength(2)
    );
  }
};

export const NewFolder: Story = {
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    await root.findByRole("button", { name: "images" });

    await userEvent.click(root.getByRole("button", { name: "New folder" }));
    const dialog = await screen.findByRole("dialog", { name: "New folder" });
    const input = within(dialog).getByRole("textbox", { name: /Folder name/ });

    // A taken name is refused when the form is sent (field messages show
    // after a blur or a submit), and the dialog stays open.
    await userEvent.type(input, "images");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Create" })
    );
    // The message animates in.
    await waitFor(
      async () =>
        expect(
          within(dialog).getByText(
            "There's already a folder named images here."
          )
        ).toBeVisible(),
      { timeout: 3000 }
    );

    await userEvent.clear(input);
    await userEvent.type(input, "invoices");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Create" })
    );

    await expect(
      await root.findByRole("button", { name: "invoices" })
    ).toBeVisible();

    // The new folder is empty, so it can be deleted again.
    await userEvent.click(root.getByRole("button", { name: "invoices" }));
    const invoices = await findMain(canvasElement, "invoices");
    await expect(
      await invoices.findByText("This folder is empty")
    ).toBeVisible();
    await userEvent.click(
      invoices.getByRole("button", { name: "Delete folder" })
    );
    const back = await findMain(canvasElement, "All files");
    await waitFor(async () =>
      expect(back.queryByRole("button", { name: "invoices" })).toBeNull()
    );
    await expect(back.getByRole("button", { name: "images" })).toBeVisible();
  }
};

export const Upload: Story = {
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    await root.findByRole("button", { name: "Open README.md" });
    const input =
      canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!;

    // A new file uploads, and the tray reports it.
    await userEvent.upload(
      input,
      new File(["Ship it."], "launch-notes.txt", { type: "text/plain" })
    );
    const tray = within(
      await within(canvasElement).findByRole("region", { name: "Uploads" })
    );
    // While it's sent, the tray shows how much has gone, with a bar.
    await expect(await tray.findByText(/^[1-9]\d?%$/)).toBeVisible();
    await expect(
      tray.getByRole("progressbar", { name: "Uploading launch-notes.txt" })
    ).toBeInTheDocument();
    await expect(
      await tray.findByText("1 upload complete", undefined, { timeout: 4000 })
    ).toBeVisible();
    await expect(tray.queryByRole("progressbar")).toBeNull();
    await expect(
      await root.findByRole("button", { name: "Open launch-notes.txt" })
    ).toBeVisible();

    // One with a taken name asks before replacing the file.
    await userEvent.upload(
      input,
      new File(["# New readme"], "README.md", { type: "text/markdown" })
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Replace 1 file?"
    });
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Replace" })
    );
    await expect(
      await tray.findByText("2 uploads complete", undefined, { timeout: 4000 })
    ).toBeVisible();

    await userEvent.click(tray.getByRole("button", { name: "Close uploads" }));
    await expect(
      within(canvasElement).queryByRole("region", { name: "Uploads" })
    ).toBeNull();
  }
};

export const LoadMore: Story = {
  args: {
    defaultPrefix: "logs/",
    createBucket: () =>
      createMemoryBucket(
        Object.fromEntries(
          Array.from({ length: 24 }, (_, index) => [
            `logs/worker-2026-11-${String(index + 1).padStart(2, "0")}.log`,
            {
              size: (1.2 + index / 10) * MB,
              uploaded: `2026-11-${String(index + 1).padStart(2, "0")}T23:59:00Z`,
              contentType: "text/plain"
            }
          ])
        ),
        { pageSize: 10 }
      )
  },
  play: async ({ canvasElement }) => {
    const logs = await findMain(canvasElement, "logs");
    await logs.findByRole("button", { name: "Open worker-2026-11-01.log" });
    await expect(logs.getAllByRole("button", { name: /^Open / })).toHaveLength(
      10
    );

    await userEvent.click(logs.getByRole("button", { name: "Load more" }));
    await waitFor(async () =>
      expect(logs.getAllByRole("button", { name: /^Open / })).toHaveLength(20)
    );
    await userEvent.click(logs.getByRole("button", { name: "Load more" }));
    await waitFor(async () =>
      expect(logs.getAllByRole("button", { name: /^Open / })).toHaveLength(24)
    );
    await expect(logs.queryByRole("button", { name: "Load more" })).toBeNull();
  }
};

export const ReadOnly: Story = {
  args: {
    storage: undefined,
    createBucket: () => {
      const { list, url } = createMemoryBucket(SEED);

      return { list, url };
    }
  },
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    await root.findByRole("button", { name: "Open README.md" });

    // Without put and delete, nothing changes the bucket.
    await expect(root.queryByRole("button", { name: "Upload" })).toBeNull();
    await expect(root.queryByRole("button", { name: "New folder" })).toBeNull();
    await expect(root.queryByRole("checkbox")).toBeNull();
    await expect(within(canvasElement).queryByRole("progressbar")).toBeNull();
  }
};

export const Empty: Story = {
  args: {
    createBucket: () => createMemoryBucket({}),
    storage: { used: 0, total: 10 * 1000 ** 3 }
  },
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    await expect(await root.findByText("This folder is empty")).toBeVisible();
  }
};

export const LoadError: Story = {
  args: {
    createBucket: () => {
      let calls = 0;
      const bucket = createMemoryBucket(SEED);

      return {
        ...bucket,
        // The first listing fails; trying again works.
        list: async (options: FileManagerListOptions) => {
          calls += 1;
          if (calls === 1) {
            await new Promise(resolve => {
              setTimeout(resolve, 300);
            });
            throw new Error("The bucket didn't answer (502 Bad Gateway).");
          }

          return bucket.list(options);
        }
      };
    }
  },
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    await expect(
      await root.findByText("This folder didn't load")
    ).toBeVisible();
    await expect(root.getByText(/502 Bad Gateway/)).toBeVisible();

    await userEvent.click(root.getByRole("button", { name: "Try again" }));
    await expect(
      await root.findByRole("button", { name: "Open README.md" })
    ).toBeVisible();
  }
};

// The sidebar and header over a topographic map, around the folder (its
// path, Refresh and contents stay on the canvas).
export const ChromeBackground: Story = {
  args: {
    chromeBackground: <TopographicBackground variant="dark" />
  },
  play: async ({ canvasElement }) => {
    await findMain(canvasElement, "All files");

    // The header is transparent over the file manager's background.
    await expect(
      getComputedStyle(canvasElement.querySelector("header")!).backgroundColor
    ).toBe("rgba(0, 0, 0, 0)");
  }
};

export const ChromeColor: Story = {
  args: {
    chromeColor: "sunken"
  }
};

/**
 * `fullScreen`: edge to edge, without the outer border and rounded corners,
 * for a page that is all files.
 */
export const FullScreen: Story = {
  args: { fullScreen: true, height: "100vh" },
  parameters: { layout: "fullscreen" }
};

/** `defaultView="gallery"`: folders and files as cards, images as thumbnails. */
export const Gallery: Story = {
  args: { defaultView: "gallery" },
  play: async ({ canvasElement }) => {
    const root = await findMain(canvasElement, "All files");
    const gallery = root.getByRole("button", { name: "Gallery view" });
    await expect(gallery).toHaveAttribute("aria-pressed", "true");
    await expect(root.queryByRole("table")).toBeNull();

    // Back to the list, then a folder card opens its folder.
    await userEvent.click(root.getByRole("button", { name: "List view" }));
    await expect(await root.findByRole("table")).toBeVisible();
    await userEvent.click(gallery);
    await userEvent.click(root.getByRole("button", { name: "Open images" }));
    await findMain(canvasElement, "images");
  }
};
