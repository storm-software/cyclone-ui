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

import { BodyText } from "@cyclone-ui/body-text";
import { Button } from "@cyclone-ui/button";
import { Field } from "@cyclone-ui/field";
import { Form } from "@cyclone-ui/form";
import { AiGenerate2Alt, Save } from "@cyclone-ui/icons";
import { Input } from "@cyclone-ui/input";
import { ScrollView } from "@cyclone-ui/scroll-view";
import { FormApi } from "@cyclone-ui/state/form";
import { TextArea } from "@cyclone-ui/text-area";
import { ToggleGroup } from "@cyclone-ui/toggle-group";
import type { ViewProps } from "@tamagui/core";
import { Text, View, withStaticProperties } from "@tamagui/core";
import type { ReactNode } from "react";
import { useId, useRef, useState } from "react";
import type { EmailClientMailbox } from "./types";

const PROMPT_PLACEHOLDER = `You are an email assistant that helps manage this inbox. You read emails, draft replies, and help organize conversations.

Write like a real person. Short, direct, flowing prose. Plain text only.

(Leave empty to use the full built-in default prompt)`;

export interface EmailClientSettingsValues {
  displayName: string;
  /** The agent's system prompt; empty to use the default. */
  agentPrompt: string;
  /** The values of custom fields passed as `children`, by field name. */
  [name: string]: unknown;
}

export interface EmailClientSettingsCardProps {
  title: ReactNode;
  /** Shown at the end of the title row, such as a toggle. */
  end?: ReactNode;
  children: ReactNode;
}

/** A bordered settings section, for grouping custom fields like the built-in ones. */
export const SettingsCard = ({
  title,
  end,
  children
}: EmailClientSettingsCardProps) => (
  <View
    render="section"
    gap="4xl"
    padding="6xl max-md:4xl"
    borderWidth={1}
    borderColor="hairline"
    borderRadius="lg">
    <View
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      gap="xl">
      <View flexDirection="row" alignItems="center" gap="xl">
        {typeof title === "string" ? (
          <BodyText render="h2" size="sm" color="emphasis" fontWeight="500">
            {title}
          </BodyText>
        ) : (
          title
        )}
      </View>
      {end}
    </View>
    {children}
  </View>
);

// Inside the form, so it can read and reset the prompt.
const PromptCard = ({ placeholder }: { placeholder: string }) => {
  const form = FormApi.use();
  const prompt = String(form.values.get().agentPrompt ?? "");
  const setValues = form.values.set();
  const promptRef = useRef<HTMLElement>(null);
  // Custom while the prompt has text, or once Custom is chosen to write one.
  const [chosen, setChosen] = useState(false);
  const custom = chosen || prompt.trim().length > 0;

  return (
    <SettingsCard
      title={
        <>
          <Text theme="discovery" display="flex" color="primary">
            <AiGenerate2Alt aria-hidden={true} size={24} color="currentColor" />
          </Text>
          <BodyText render="h2" size="md" color="emphasis" fontWeight="medium">
            AI Agent Prompt
          </BodyText>
        </>
      }
      end={
        <ToggleGroup
          aria-label="Agent prompt"
          size="sm"
          allowEmpty={false}
          value={custom ? "custom" : "default"}
          borderless={true}
          onValueChange={next => {
            setChosen(next === "custom");
            if (next === "custom") {
              promptRef.current?.querySelector("textarea")?.focus();
            } else {
              // The default prompt is an empty one.
              setValues(values => ({ ...values, agentPrompt: "" }));
            }
          }}>
          <ToggleGroup.Item value="default">Default</ToggleGroup.Item>
          <ToggleGroup.Item value="custom">Custom</ToggleGroup.Item>
        </ToggleGroup>
      }>
      <BodyText size="xs" color="subtle">
        Customize how the AI agent behaves for this mailbox. Choose Default, or
        leave the prompt empty, to use the built-in default prompt.
      </BodyText>
      <View ref={promptRef as never}>
        <Field name="agentPrompt" size="sm">
          <Field.Label>System prompt</Field.Label>
          <TextArea
            rows={12}
            minHeight={240}
            placeholder={placeholder}
            fontFamily="code"
            fontWeight="400"
          />
          <Field.Details>
            The prompt is sent as the system message to the AI model. It
            controls the agent's personality, writing style, and behavior rules.
          </Field.Details>
        </Field>
      </View>
    </SettingsCard>
  );
};

export interface EmailClientSettingsProps extends ViewProps {
  mailbox: EmailClientMailbox;
  /** The current display name. Defaults to the mailbox's name. */
  displayName?: string;
  /** The agent's current system prompt; empty for the default. */
  agentPrompt?: string;
  /** Shown in the empty prompt box, such as a summary of the default. */
  promptPlaceholder?: string;
  /**
   * The starting values of custom fields passed as `children`, by field name.
   */
  initialValues?: Record<string, unknown>;
  /**
   * Custom fields (`Field`s, usually in a `Settings.Card`), shown after the
   * built-in sections. Their values are passed to `onSave` by field name.
   */
  children?: ReactNode;
  /** Saves the settings. Return a promise to show "Saving..." until it settles. */
  onSave: (values: EmailClientSettingsValues) => void | Promise<void>;
}

/**
 * A mailbox's settings: its display name (the address can't change) and the
 * AI agent's system prompt, marked Custom or Default, with a reset button,
 * followed by any custom fields passed as `children`.
 */
const SettingsRoot = ({
  mailbox,
  displayName = mailbox.name,
  agentPrompt = "",
  promptPlaceholder = PROMPT_PLACEHOLDER,
  initialValues,
  children,
  onSave,
  ...props
}: EmailClientSettingsProps) => {
  const formName = `email-client-settings-${useId()}`;
  const [saving, setSaving] = useState(false);

  return (
    <View flex={1} minHeight={0} backgroundColor="canvas" {...props}>
      <ScrollView size="lg" flex={1} minHeight={0}>
        <View maxWidth={720} padding="7xl max-md:4xl" gap="6xl">
          <BodyText render="h1" size="lg" color="emphasis" fontWeight="600">
            Settings
          </BodyText>
          <Form
            name={formName}
            initialValues={{
              ...initialValues,
              displayName,
              email: mailbox.email,
              agentPrompt
            }}
            resetOnSubmit={false}
            onSubmit={async ({ get, atoms }) => {
              // The address is shown read only, not saved.
              const { email: _email, ...values } = get(atoms.values);
              setSaving(true);
              try {
                await onSave({
                  ...values,
                  displayName: String(values.displayName ?? "").trim(),
                  agentPrompt: String(values.agentPrompt ?? "").trim()
                });
              } finally {
                setSaving(false);
              }
            }}>
            <View gap="6xl" width="100%">
              <SettingsCard title="Account">
                <Field name="displayName" size="sm">
                  <Field.Label>Display Name</Field.Label>
                  <Input>
                    <Input.TextBox>
                      <Input.TextBox.Value />
                    </Input.TextBox>
                  </Input>
                </Field>
                <Field name="email" size="sm" disabled={true}>
                  <Field.Label>Email</Field.Label>
                  <Input>
                    <Input.TextBox>
                      <Input.TextBox.Value />
                    </Input.TextBox>
                  </Input>
                </Field>
              </SettingsCard>
              <PromptCard placeholder={promptPlaceholder} />
              {children}
              <View alignItems="flex-end">
                <Form.Submit asChild={true}>
                  <Button
                    variant="primary"
                    size="sm"
                    flexGrow={0}
                    disabled={saving}>
                    <Button.Icon>
                      <Save />
                    </Button.Icon>
                    <Button.Text>
                      {saving ? "Saving..." : "Save Changes"}
                    </Button.Text>
                  </Button>
                </Form.Submit>
              </View>
            </View>
          </Form>
        </View>
      </ScrollView>
    </View>
  );
};

export const Settings = withStaticProperties(SettingsRoot, {
  Card: SettingsCard
});
