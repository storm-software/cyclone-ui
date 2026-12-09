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
import { ContextMenu } from "@cyclone-ui/context-menu";
import { ArrowsVertical, Confirm, Lock, Security } from "@cyclone-ui/icons";
import { CheckCircle } from "@cyclone-ui/icons/vectors/CheckCircle";
import { SubmitButton } from "@cyclone-ui/submit-button";
import type { ViewProps } from "@tamagui/core";
import { styled, Text, View } from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type { ReactNode } from "react";
import { useId, useState } from "react";

/** The app asking for access, or the provider granting it. */
export interface OAuthConsentParty {
  /** Such as `Northwind`. Its initials stand in for a missing `logo`. */
  name: string;
  /** The logo's image URL. */
  logo?: string;
}

export interface OAuthConsentWorkspace {
  id: string;
  name: string;
  /** The logo's image URL. Its initials stand in for a missing one. */
  logo?: string;
  /** The user's role in it, such as `Owner`, shown in the picker. */
  role?: string;
  /** A detail shown in the menu, such as `24 seats`. */
  description?: string;
}

/** A permission the app asks for. */
export interface OAuthConsentScope {
  /** Such as `Read your profile`. */
  title: string;
  /** Such as `Name, email address and avatar.` */
  description?: string;
}

export interface OAuthConsentProps extends Omit<ViewProps, "children"> {
  /** The app asking for access. */
  app: OAuthConsentParty;
  /** The service whose account the app connects to. */
  provider: OAuthConsentParty;
  /** The permissions the app asks for. */
  scopes: OAuthConsentScope[];
  /**
   * The workspaces the user can connect. With any, a menu picks one and the
   * heading names the workspace.
   */
  workspaces?: OAuthConsentWorkspace[];
  /** The picked workspace's `id`. Makes the picker controlled. */
  workspace?: string;
  /** The first workspace picked when uncontrolled. Defaults to the first. */
  defaultWorkspace?: string;
  /** Called with a workspace's `id` when it is picked. */
  onWorkspaceChange?: (id: string) => void;
  /**
   * A line of reassurance by a shield, such as what the app can't do.
   */
  note?: ReactNode;
  /** Where the user goes next, such as `northwind.dev`, under the buttons. */
  redirectTo?: string;
  /**
   * Called with the picked workspace's `id` on Authorize. While a returned
   * promise is pending the button shows a spinner; once it resolves the
   * connected view shows, and a rejection shows Try again.
   */
  onAuthorize?: (workspace?: string) => void | Promise<void>;
  /** Called on Cancel. */
  onCancel?: () => void;
  /**
   * Fills the page edge to edge: drops the outer border, rounded corners and
   * max width, for a full-screen layout.
   *
   * @defaultValue false
   */
  fullScreen?: boolean;
}

const NO_WORKSPACES: OAuthConsentWorkspace[] = [];

/** Shows the picked workspace and opens the menu; styled like a `Select`. */
const WorkspaceTrigger = styled(View, {
  render: "button",
  // Not typed on a styled View; keeps the trigger from submitting a form.
  ...({ type: "button" } as object),
  transition: "200ms",
  flexDirection: "row",
  alignItems: "center",
  gap: "2xl",
  paddingVertical: "lg",
  paddingHorizontal: "2xl",
  cursor: "pointer",
  backgroundColor: "surface",
  borderWidth: 1,
  borderColor: "hairline hover:primary-hovered focus-visible:primary-active",
  borderRadius: "control",
  outlineStyle: "none",
  boxShadow: "none focus-visible:ring-offset"
});

const Logo = ({ party }: { party: OAuthConsentParty }) => (
  <Avatar size="md" circular={false} name={party.name} src={party.logo} />
);

/** Three dots between the app's and the provider's logos. */
const Link = () => (
  <View aria-hidden={true} flexDirection="row" gap="sm">
    {[0, 1, 2].map(index => (
      <View
        key={index}
        width={4}
        height={4}
        borderRadius="xs"
        backgroundColor="subtle"
      />
    ))}
  </View>
);

const Heading = ({ children }: { children: ReactNode }) => (
  <BodyText
    render="h2"
    size="lg"
    color="emphasis"
    fontWeight="medium"
    textAlign="center">
    {children}
  </BodyText>
);

/** A small line with a leading icon, such as the note or redirect. */
const Detail = ({
  icon,
  children,
  ...props
}: ViewProps & { icon: ReactNode }) => (
  <View flexDirection="row" alignItems="flex-start" gap="lg" {...props}>
    <Text display="flex" color="subtle" marginTop={2} flexShrink={0}>
      {icon}
    </Text>
    <BodyText size="sm" color="subtle">
      {children}
    </BodyText>
  </View>
);

/**
 * An OAuth consent screen: the app's and the provider's logos, a heading
 * asking for access, a menu to pick the workspace to connect, the permissions
 * the app asks for, an optional reassurance `note` and where the user goes
 * next. Authorize shows a spinner while `onAuthorize`'s promise is pending,
 * then a connected view; a rejection shows Try again.
 */
export const OAuthConsent = ({
  app,
  provider,
  scopes,
  workspaces = NO_WORKSPACES,
  workspace: workspaceProp,
  defaultWorkspace,
  onWorkspaceChange,
  note,
  redirectTo,
  onAuthorize,
  onCancel,
  fullScreen = false,
  ...props
}: OAuthConsentProps) => {
  const labelId = useId();
  const [workspaceId, setWorkspaceId] = useControllableState({
    prop: workspaceProp,
    defaultProp: defaultWorkspace ?? workspaces[0]?.id ?? "",
    onChange: onWorkspaceChange
  });
  const [open, setOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const workspace =
    workspaces.find(item => item.id === workspaceId) ?? workspaces[0];

  return (
    <View
      width="100%"
      maxWidth={fullScreen ? undefined : 440}
      gap="5xl"
      padding="6xl"
      borderWidth={fullScreen ? 0 : 1}
      borderColor="hairline"
      borderRadius={fullScreen ? 0 : "container"}
      backgroundColor="elevated"
      {...props}>
      {authorized ? (
        <View role="status" alignItems="center" gap="5xl">
          <Text display="flex" theme="success">
            <CheckCircle aria-hidden={true} size={64} color="primary" />
          </Text>
          <View alignItems="center" gap="lg">
            <Heading>{app.name} is connected</Heading>
            <BodyText size="sm" color="subtle" textAlign="center">
              You can close this window. Access can be revoked at any time from
              {workspace ? " workspace" : " your account"} settings.
            </BodyText>
          </View>
          <Button
            variant="quaternary"
            alignSelf="stretch"
            onPress={() => setAuthorized(false)}>
            <Button.Text>Back to review</Button.Text>
          </Button>
        </View>
      ) : (
        <>
          <View gap="4xl" alignItems="center">
            <View flexDirection="row" alignItems="center" gap="2xl">
              <Logo party={app} />
              <Link />
              <Logo party={provider} />
            </View>
            <View alignItems="center" gap="lg">
              <Heading>
                {app.name} wants access to your {provider.name}
                {workspaces.length > 0 ? " workspace" : " account"}
              </Heading>
              <BodyText size="sm" color="subtle" textAlign="center">
                Review what {app.name} will be able to do before you continue.
              </BodyText>
            </View>
          </View>
          {workspace ? (
            <View gap="lg">
              <BodyText
                id={labelId}
                render="span"
                size="sm"
                color="emphasis"
                fontWeight="medium">
                Workspace
              </BodyText>
              <ContextMenu
                open={open}
                onOpenChange={setOpen}
                value={workspace.id}
                onValueChange={(id: string) => {
                  setWorkspaceId(id);
                  setOpen(false);
                }}>
                <ContextMenu.Trigger asChild={true}>
                  <WorkspaceTrigger
                    aria-label={`Workspace: ${workspace.name}`}
                    aria-describedby={labelId}>
                    <Avatar
                      size="xs"
                      circular={false}
                      name={workspace.name}
                      src={workspace.logo}
                    />
                    <BodyText
                      render="span"
                      size="sm"
                      color="emphasis"
                      fontWeight="medium"
                      flex={1}
                      minWidth={0}
                      textAlign="left"
                      numberOfLines={1}>
                      {workspace.name}
                    </BodyText>
                    {workspace.role ? (
                      <BodyText render="span" size="xs" color="subtle">
                        {workspace.role}
                      </BodyText>
                    ) : null}
                    <Text display="flex" color="subtle">
                      <ArrowsVertical
                        aria-hidden={true}
                        size={16}
                        color="currentColor"
                      />
                    </Text>
                  </WorkspaceTrigger>
                </ContextMenu.Trigger>
                <ContextMenu.Content minWidth="calc(var(--tamagui-popper-anchor-width) + 8px)">
                  <ContextMenu.Content.ScrollView>
                    {workspaces.map(item => (
                      <ContextMenu.Item
                        key={item.id}
                        value={item.id}
                        aria-label={item.name}>
                        <ContextMenu.Item.Label>
                          {item.name}
                        </ContextMenu.Item.Label>
                        {item.description ? (
                          <ContextMenu.Item.Text
                            color="subtle"
                            fontWeight="normal"
                            fontSize="0.875em">
                            {item.description}
                          </ContextMenu.Item.Text>
                        ) : null}
                      </ContextMenu.Item>
                    ))}
                  </ContextMenu.Content.ScrollView>
                </ContextMenu.Content>
              </ContextMenu>
            </View>
          ) : null}
          {scopes.length > 0 ? (
            <View
              render="ul"
              aria-label={`${app.name} will be able to`}
              flexDirection="column"
              gap="3xl"
              margin={0}
              padding="4xl"
              borderRadius="lg"
              backgroundColor="secondary">
              {scopes.map(scope => (
                <View
                  key={scope.title}
                  render="li"
                  flexDirection="row"
                  alignItems="flex-start"
                  gap="2xl">
                  <Text display="flex" theme="success" marginTop={3}>
                    <Confirm
                      aria-hidden={true}
                      size={14}
                      color="primary"
                    />
                  </Text>
                  <View flex={1} minWidth={0} gap="xs">
                    <BodyText size="sm" color="emphasis" fontWeight="medium">
                      {scope.title}
                    </BodyText>
                    {scope.description ? (
                      <BodyText size="sm" color="subtle">
                        {scope.description}
                      </BodyText>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          {note ? (
            <Detail icon={<Security size={14} color="currentColor" />}>
              {note}
            </Detail>
          ) : null}
          <View gap="3xl">
            {/* Equal halves in a row; stacked, Authorize first, on small
                screens, where the row can't fit both labels. */}
            <View flexDirection="row max-sm:column-reverse" gap="2xl">
              <Button
                variant="quaternary"
                flexBasis="zero max-sm:auto"
                onPress={onCancel}>
                <Button.Text>Cancel</Button.Text>
              </Button>
              <SubmitButton
                variant="primary"
                flexBasis="zero max-sm:auto"
                pendingText="Authorizing"
                successText="Authorized"
                onPress={async () => {
                  await onAuthorize?.(workspace?.id);
                  setAuthorized(true);
                }}>
                Authorize
              </SubmitButton>
            </View>
            {redirectTo ? (
              <Detail
                icon={<Lock size={12} color="currentColor" />}
                alignSelf="center"
                alignItems="center">
                Redirects to {redirectTo}
              </Detail>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
};
