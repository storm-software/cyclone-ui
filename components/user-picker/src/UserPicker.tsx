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

import type { AvatarDetails } from "@cyclone-ui/avatar";
import { Avatar } from "@cyclone-ui/avatar";
import { ContextMenu } from "@cyclone-ui/context-menu";
import { Email } from "@cyclone-ui/icons";
import type { MultiInputProps } from "@cyclone-ui/multi-input";
import { highlightMatches, MultiInput } from "@cyclone-ui/multi-input";
import { View } from "@tamagui/core";
import { useMemo } from "react";
import { isSameAddress, parseAddress } from "./utils";

/** A person the picker suggests. */
export interface UserPickerUser {
  name: string;
  email: string;
  /** The user's avatar image URL. The initials of `name` show without one. */
  avatar?: string;
  /**
   * More about the user, in the card that opens over their avatar in a pill.
   * The card always lists their address.
   */
  details?: AvatarDetails;
}

export type UserPickerProps = Omit<
  MultiInputProps,
  | "suggestions"
  | "filterSuggestions"
  | "renderSuggestion"
  | "renderTagStart"
  | "shortTagText"
> & {
  /** The people to suggest as the user types a name or address. */
  users?: readonly UserPickerUser[];
};

const NO_USERS: readonly UserPickerUser[] = [];

// Typing or pasting either one ends a value.
const SEPARATOR = /[,;]/;

// A user's avatar in their pill. The card it opens always lists their address.
const UserAvatar = ({
  user,
  large
}: {
  user: UserPickerUser;
  /** In an `lg` pill. */
  large: boolean;
}) => (
  <Avatar
    // Fits the pill with a small inset.
    size={large ? "xs" : "2xs"}
    name={user.name}
    src={user.avatar}
    details={{
      ...user.details,
      items: [
        { icon: Email, label: user.email },
        ...(user.details?.items ?? [])
      ]
    }}
  />
);

/**
 * A list of people, one pill each, that suggests `users` by name or address.
 * A value that is a user's address shows their avatar. Wrap it in a `Field` to
 * connect it to the form.
 */
export const UserPicker = ({
  users = NO_USERS,
  tagSize = "sm",
  ...props
}: UserPickerProps) => {
  const { addresses, findUser } = useMemo(() => {
    const byAddress = new Map(
      users.map(user => [user.email.toLowerCase(), user])
    );

    return {
      addresses: users.map(user => user.email),
      // Also finds `Name <address>`.
      findUser: (value: string) =>
        byAddress.get(parseAddress(value).address.toLowerCase())
    };
  }, [users]);

  return (
    <MultiInput
      separator={SEPARATOR}
      // Text typed without Enter is still added.
      addOnBlur={true}
      {...props}
      tagSize={tagSize}
      suggestions={addresses}
      filterSuggestions={(address, query, values) =>
        !values.some(value => isSameAddress(value, address)) &&
        `${findUser(address)?.name ?? ""} ${address}`
          .toLowerCase()
          .includes(query)
      }
      renderSuggestion={(address, query) => {
        const user = findUser(address);

        return (
          <>
            <Avatar
              size="xs"
              name={user?.name}
              src={user?.avatar}
              aria-hidden={true}
              marginLeft="lg"
              marginRight="xl"
            />
            <View flex={1} minWidth={0}>
              <ContextMenu.Item.Text fontWeight="semibold" paddingBottom={0}>
                {highlightMatches(user?.name ?? address, query)}
              </ContextMenu.Item.Text>
              <ContextMenu.Item.Text paddingTop={0}>
                {highlightMatches(address, query)}
              </ContextMenu.Item.Text>
            </View>
          </>
        );
      }}
      renderTagStart={value => {
        const user = findUser(value);

        return user ? (
          <UserAvatar user={user} large={tagSize === "lg"} />
        ) : null;
      }}
      // Just the name when the address doesn't fit.
      shortTagText={value => findUser(value)?.name ?? parseAddress(value).name}
    />
  );
};
