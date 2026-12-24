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

import { Avatar } from "@cyclone-ui/avatar";
import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { HeadingText } from "@cyclone-ui/heading-text";
import type { IconProps } from "@cyclone-ui/icons";
import { Camera, MapMarkerRadius, Message } from "@cyclone-ui/icons";
import { Tabs } from "@cyclone-ui/tabs";
import { Tag } from "@cyclone-ui/tag";
import type { ViewProps } from "@tamagui/core";
import { isWeb, Text, View } from "@tamagui/core";
import { Image } from "@tamagui/image";
import type { ComponentType, ReactNode } from "react";
import { useId, useRef, useState } from "react";
import { formatMonthYear, formatTenure } from "./utils";

/** A count shown by the avatar, such as `Followers`. */
export interface UserProfileStat {
  /** Such as `Followers`. */
  label: string;
  /** A number is shown with thousands separators. */
  value: number | string;
}

/** A link to the person's account on another site. */
export interface UserProfileSocial {
  /** The site's name, such as `LinkedIn`, used as the link's label. */
  network: string;
  href: string;
  /** Such as `Linkedin` from `@cyclone-ui/icons`. */
  icon: ComponentType<IconProps>;
}

/** A role the person held. */
export interface UserProfileExperience {
  /** Such as `Senior Full Stack Developer`. */
  title: string;
  /** Such as `TechCorp`. Its initials stand in for a missing `logo`. */
  company: string;
  /** Such as `Remote`. */
  location?: string;
  /** The company's logo URL. */
  logo?: string;
  start: Date;
  /** When the role ended; without one it reads `present`. */
  end?: Date;
}

/** A tab beside Profile, such as Posts. */
export interface UserProfileTab {
  value: string;
  label: string;
  content: ReactNode;
}

export interface UserProfileProps extends Omit<ViewProps, "children"> {
  name: string;
  /** The avatar's image URL. Initials stand in for a missing one. */
  avatar?: string;
  /** The cover image's URL. */
  cover?: string;
  /** A badge by the name, such as `Full Stack Developer`. */
  jobTitle?: string;
  /** A line under the name. */
  headline?: string;
  /** Shown as `@username`. */
  username?: string;
  /** When the person joined, shown as `Joined Jan 2020`. */
  joined?: Date;
  /** Counts beside the avatar, such as followers. */
  stats?: UserProfileStat[];
  /** Controls after the stats, such as Follow and Hire me buttons. */
  actions?: ReactNode;
  /** Shows a message button on the cover that calls it. */
  onMessage?: () => void;
  /**
   * Shows an upload button over the cover on hover and keyboard focus. It picks an
   * image and passes it here; set `cover` to the uploaded image's URL. Web only.
   */
  onCoverUpload?: (file: File) => void | Promise<void>;
  /**
   * Makes the avatar editable: its hover picks an image, crops it and passes
   * it here; set `avatar` to the uploaded image's URL. A rejection puts the
   * previous image back. Web only.
   */
  onAvatarUpload?: (file: File) => void | Promise<void>;
  about?: ReactNode;
  location?: string;
  socials?: UserProfileSocial[];
  skills?: string[];
  /** How many skills show before a `+N` button reveals the rest. */
  maxSkills?: number;
  experience?: UserProfileExperience[];
  /** Tabs after Profile. Without any, the profile shows without a tab list. */
  tabs?: UserProfileTab[];
  /**
   * Fills the page edge to edge: drops the outer border, rounded corners and
   * max width (the cover runs to the edges), for a
   * full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const NO_SKILLS: string[] = [];

const Section = ({
  title,
  children,
  ...props
}: ViewProps & { title: string }) => {
  const id = useId();

  return (
    <View
      render="section"
      aria-labelledby={id}
      gap="xl"
      padding="3xl"
      borderRadius="card"
      backgroundColor="surface"
      {...props}>
      <BodyText
        id={id}
        render="h3"
        size="sm"
        color="emphasis"
        fontWeight="medium">
        {title}
      </BodyText>
      {children}
    </View>
  );
};

const Skills = ({ skills, max }: { skills: string[]; max: number }) => {
  const [expanded, setExpanded] = useState(false);
  const hidden = skills.length - max;
  const shown = expanded || hidden <= 0 ? skills : skills.slice(0, max);

  return (
    <View flexDirection="row" flexWrap="wrap" alignItems="center" gap="lg">
      <View
        render="ul"
        display="contents"
        flexDirection="row"
        margin={0}
        padding={0}>
        {shown.map(skill => (
          <Tag key={skill} render="li" variant="tertiary" circular={true}>
            <Tag.Text color="ink">{skill}</Tag.Text>
          </Tag>
        ))}
      </View>
      {hidden > 0 && (
        <Button
          size="xs"
          variant="tertiary"
          rounded={true}
          flexGrow={0}
          aria-expanded={expanded}
          aria-label={
            expanded ? "Show fewer skills" : `Show ${hidden} more skills`
          }
          onPress={() => setExpanded(value => !value)}>
          <Button.Text>{expanded ? "Show less" : `+${hidden}`}</Button.Text>
        </Button>
      )}
    </View>
  );
};

const Experience = ({
  items,
  now
}: {
  items: UserProfileExperience[];
  now: Date;
}) => (
  <View render="ul" flexDirection="column" gap="3xl" margin={0} padding={0}>
    {items.map(({ title, company, location, logo, start, end }) => (
      <View
        key={`${company}-${title}-${start.getTime()}`}
        render="li"
        flexDirection="row"
        alignItems="flex-start"
        gap="2xl">
        <Avatar size="lg" circular={false} name={company} src={logo} />
        <View flexShrink={1} gap="xs">
          <BodyText render="h4" size="sm" color="emphasis" fontWeight="medium">
            {title}
          </BodyText>
          <BodyText size="sm" color="subtle">
            {location ? `${company} · ${location}` : company}
          </BodyText>
          <BodyText size="sm" color="subtle">
            {formatMonthYear(start)} to {end ? formatMonthYear(end) : "present"}{" "}
            · {formatTenure(start, end ?? now)}
          </BodyText>
        </View>
      </View>
    ))}
  </View>
);

/**
 * A profile card for a person: a cover image with an optional message button,
 * a large avatar, counts such as followers and `actions` such as Follow, their
 * name with a `jobTitle` badge, a headline, username and join date. Below are an
 * About section, location, social links, skills and work experience, and any
 * `tabs` sit beside Profile.
 */
export const UserProfile = ({
  name,
  avatar,
  cover,
  jobTitle,
  headline,
  username,
  joined,
  stats,
  actions,
  onMessage,
  onCoverUpload,
  onAvatarUpload,
  about,
  location,
  socials,
  skills = NO_SKILLS,
  maxSkills = 4,
  experience,
  tabs,
  fullScreen = false,
  ...props
}: UserProfileProps) => {
  // For the tenure of current roles; a render shouldn't read the clock.
  const [now] = useState(() => new Date());
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleCoverChange = async (file: File) => {
    setUploading(true);
    try {
      await onCoverUpload?.(file);
    } catch {
      // The caller handled its own rejection; nothing awaits this one.
    } finally {
      setUploading(false);
    }
  };

  const profile = (
    <View gap="xl">
      {about ? (
        <Section title="About">
          <BodyText size="sm">{about}</BodyText>
        </Section>
      ) : null}
      {location || socials?.length ? (
        <View flexDirection="row max-sm:column" gap="xl">
          {location && (
            <Section
              title="Location"
              flexGrow={1}
              // Equal columns side by side; stacked, each keeps its height.
              flexBasis="zero max-sm:auto">
              <View flexDirection="row" alignItems="center" gap="lg">
                <Text display="flex" color="subtle" flexShrink={0}>
                  <MapMarkerRadius
                    aria-hidden={true}
                    size={16}
                    color="currentColor"
                    animated={false}
                  />
                </Text>
                <BodyText size="sm">{location}</BodyText>
              </View>
            </Section>
          )}
          {socials?.length ? (
            <Section
              title="Social accounts"
              flexGrow={1}
              flexBasis="zero max-sm:auto">
              <View flexDirection="row" flexWrap="wrap" gap="lg">
                {socials.map(({ network, href, icon: Icon }) => (
                  <Button
                    key={network}
                    render="a"
                    // `Button` defaults to the button role, even as an anchor.
                    role="link"
                    href={href}
                    {...{ target: "_blank", rel: "noopener noreferrer" }}
                    aria-label={network}
                    tooltip={network}
                    variant="tertiary"
                    circular={true}
                    flexGrow={0}
                    size="9xl">
                    <Button.Icon>
                      <Icon aria-hidden={true} animated={false} variant="filled" />
                    </Button.Icon>
                  </Button>
                ))}
              </View>
            </Section>
          ) : null}
        </View>
      ) : null}
      {skills.length > 0 && (
        <Section title="Skills">
          <Skills skills={skills} max={maxSkills} />
        </Section>
      )}
      {experience?.length ? (
        <Section title="Experience">
          <Experience items={experience} now={now} />
        </Section>
      ) : null}
    </View>
  );

  return (
    <View
      width="100%"
      maxWidth={fullScreen ? undefined : 720}
      padding={fullScreen ? 0 : "md"}
      paddingBottom="3xl"
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      borderRadius={fullScreen ? 0 : "container"}
      backgroundColor="elevated"
      {...props}>
      <View
        position="relative"
        height={160}
        overflow="hidden"
        borderRadius={fullScreen ? 0 : "card"}
        backgroundColor="sunken">
        {cover && (
          <Image
            src={cover}
            alt=""
            width="100%"
            height="100%"
            objectFit="cover"
          />
        )}
        {isWeb && onCoverUpload && (
          <>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              // Not the `hidden` attribute: global `input` styles can override it,
              // leaving the input in the tab order.
              style={{ display: "none" }}
              onChange={event => {
                const picked = event.target.files?.[0];
                // Lets the same file be picked again.
                event.target.value = "";
                if (picked) {
                  void handleCoverChange(picked);
                }
              }}
            />
            <View
              render="button"
              // Not a form's submit button. `type` is missing from View's props.
              {...{ type: "button" }}
              position="absolute"
              inset={0}
              flexDirection="row"
              alignItems="center"
              justifyContent="center"
              gap="md"
              padding={0}
              borderWidth={0}
              // Lighter on touch screens, where it always covers the image.
              backgroundColor="black/50 touchable:black/30"
              cursor={uploading ? "progress" : "pointer"}
              // Shown on hover and keyboard focus, while uploading, and
              // always on touch screens.
              opacity={uploading ? 1 : "0 hover:1 focus-visible:1 touchable:1"}
              outlineStyle="focus-visible:none"
              transition="200ms"
              aria-label="Upload cover image"
              aria-busy={uploading}
              disabled={uploading}
              onPress={() => coverInputRef.current?.click()}>
              <Camera
                aria-hidden={true}
                size={20}
                color="white"
                animated={false}
              />
              <BodyText size="sm" color="white">
                {uploading ? "Uploading…" : "Change cover"}
              </BodyText>
            </View>
          </>
        )}
        {onMessage && (
          <Button
            position="absolute"
            top="xl"
            right="xl"
            variant="tertiary"
            circular={true}
            flexGrow={0}
            aria-label="Send a message"
            tooltip="Send a message"
            onPress={onMessage}>
            <Button.Icon>
              <Message aria-hidden={true} animated={false} />
            </Button.Icon>
          </Button>
        )}
      </View>
      <View paddingHorizontal="3xl max-sm:xl" gap="xl">
        <View
          flexDirection="row"
          flexWrap="wrap"
          alignItems="flex-end"
          justifyContent="space-between"
          gap="2xl">
          <View
            position="relative"
            marginTop={-72}
            padding="lg"
            borderRadius="full"
            backgroundColor="elevated">
            <Avatar
              size="2xl"
              name={name}
              src={avatar}
              editable={Boolean(onAvatarUpload)}
              onUpload={onAvatarUpload}
            />
          </View>
          <View
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            flexShrink={1}
            gap="3xl">
            {stats?.length ? (
              <View render="dl" flexDirection="row" gap="2xl" margin={0}>
                {stats.map(({ label, value }) => (
                  <View
                    key={label}
                    flexDirection="column-reverse"
                    alignItems="center">
                    <BodyText render="dt" size="xs" color="subtle">
                      {label}
                    </BodyText>
                    <BodyText
                      render="dd"
                      margin={0}
                      size="lg"
                      color="emphasis"
                      fontWeight="medium">
                      {typeof value === "number"
                        ? value.toLocaleString("en-US")
                        : value}
                    </BodyText>
                  </View>
                ))}
              </View>
            ) : null}
            {actions ? (
              <View
                flexDirection="row"
                flexWrap="wrap"
                alignItems="center"
                gap="md">
                {actions}
              </View>
            ) : null}
          </View>
        </View>
        <View gap="lg">
          <View
            flexDirection="row"
            flexWrap="wrap"
            alignItems="center"
            gap="2xl">
            <HeadingText level={2}>{name}</HeadingText>
            {jobTitle && (
              <View marginTop="lg">
                <Tag variant="tertiary" circular={true}>
                  <Tag.Text size="xs" color="emphasis">
                    {jobTitle}
                  </Tag.Text>
                </Tag>
              </View>
            )}
          </View>
          <View gap="2xl">
            {headline && <BodyText>{headline}</BodyText>}
            {(username || joined) && (
              <BodyText size="sm" color="subtle">
                {[
                  username && `@${username}`,
                  joined && `Joined ${formatMonthYear(joined)}`
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </BodyText>
            )}
          </View>
        </View>
        {tabs?.length ? (
          <Tabs
            defaultValue="profile"
            tabStyle="underline"
            bordered={false}
            height="auto">
            <Tabs.Header
              aria-label="Profile sections"
              justifyContent="flex-start"
              borderBottomWidth={1}
              borderColor="hairline">
              {[{ value: "profile", label: "Profile" }, ...tabs].map(tab => (
                <Tabs.Header.Item
                  key={tab.value}
                  value={tab.value}
                  // Sized to the label, not stretched across the card.
                  flexGrow={0}
                  flexBasis="auto"
                  // On native the tab's own `flex: 1` beats `flexBasis`.
                  {...(!isWeb && { flex: 0 })}
                  paddingHorizontal="2xl">
                  {tab.label}
                </Tabs.Header.Item>
              ))}
            </Tabs.Header>
            <Tabs.Content>
              <Tabs.Content.Item value="profile" paddingTop="2xl">{profile}</Tabs.Content.Item>
              {tabs.map(tab => (
                <Tabs.Content.Item key={tab.value} value={tab.value} paddingTop="2xl">
                  {tab.content}
                </Tabs.Content.Item>
              ))}
            </Tabs.Content>
          </Tabs>
        ) : (
          profile
        )}
      </View>
    </View>
  );
};
