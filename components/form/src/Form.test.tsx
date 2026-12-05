import { TamaguiProvider } from "@tamagui/core";
import type { ComponentProps } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Form } from "./Form";
import { config } from "../../../packages/tokens/src/tamagui/config";

type FormProps = ComponentProps<typeof Form>;

const renderForm = (props: Partial<FormProps> = {}) =>
  renderToStaticMarkup(
    createElement(
      TamaguiProvider,
      { config, defaultTheme: "light" },
      createElement(
        Form,
        { name: "test-form", ...props },
        createElement("span", null, "Fields")
      )
    )
  );

/** The opening `<form ...>` tag. */
const formTag = (html: string) => /<form[^>]*>/.exec(html)?.[0] ?? "";

describe("Form", () => {
  it("renders a form named by its `name`", () => {
    const html = renderForm();

    expect(formTag(html)).toContain('id="test-form"');
    expect(html).toContain(">Fields<");
  });

  it("forwards frame props to the form element", () => {
    const tag = formTag(
      renderForm({
        className: "custom-form",
        "aria-label": "Settings",
        style: { minHeight: 0 }
      })
    );

    expect(tag).toContain("custom-form");
    expect(tag).toContain('aria-label="Settings"');
    expect(tag).toMatch(/min-height:\s*0/);
  });

  it("forwards form attributes", () => {
    const tag = formTag(renderForm({ method: "post", noValidate: true }));

    expect(tag).toContain('method="post"');
    expect(tag).toMatch(/novalidate/i);
  });

  it("keeps provider options off the form element", () => {
    const tag = formTag(
      renderForm({
        initialValues: { email: "" },
        debounceMs: 100,
        disabled: true
      })
    );

    expect(tag).not.toContain("initialvalues");
    expect(tag).not.toContain("debounce");
    // The form keeps its own `id`, whatever the caller passes.
    expect(formTag(renderForm({ id: "other" } as Partial<FormProps>))).toContain(
      'id="test-form"'
    );
  });
});
