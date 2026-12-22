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

import { ScrollView, Text } from "react-native";

type StoryContext = ((key: string) => unknown) & {
  keys: () => string[];
  resolve: (key: string) => string;
  id: string;
};

/**
 * Wraps a story directory's `require.context` (see ../transformer.js) so a
 * story file that throws while loading becomes a "Native load errors" story
 * showing the error, instead of stopping Storybook from starting.
 */
export const safeContext = (context: StoryContext): StoryContext => {
  const load = (key: string) => {
    try {
      return context(key);
    } catch (error) {
      // "./button/src/Button.stories.tsx" → "button/Button"
      const name = key
        .replace(/^\.\//, "")
        .replace(/\/src\/(?:.*\/)?/, "/")
        .replace(/\.stories\.tsx$/, "");
      // eslint-disable-next-line no-console -- the load-error summary in Metro's log
      console.warn(
        `[storybook-native] ${name} failed to load: ${String(error)}`
      );

      const message =
        error instanceof Error ? (error.stack ?? error.message) : String(error);

      return {
        default: { title: `Native load errors/${name}` },
        LoadError: {
          render: () => (
            <ScrollView contentContainerStyle={{ padding: 16 }}>
              <Text
                selectable
                style={{ color: "#e5484d", fontFamily: "monospace" }}>
                {message}
              </Text>
            </ScrollView>
          )
        }
      };
    }
  };

  return Object.assign(load, {
    keys: () => context.keys(),
    resolve: context.resolve,
    id: context.id
  });
};
