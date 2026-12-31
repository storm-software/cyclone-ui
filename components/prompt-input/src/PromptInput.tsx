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

import type { AttachmentProps } from "@cyclone-ui/attachment";
import { Attachment } from "@cyclone-ui/attachment";
import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { pickNativeFiles } from "@cyclone-ui/file-picker/pickNativeFiles";
import {
  ArrowUp,
  AudioLines,
  Microphone,
  Plus,
  Square
} from "@cyclone-ui/icons";
import { SpinCube } from "@cyclone-ui/icons/vectors/SpinCube";
import { InputValue } from "@cyclone-ui/input/InputValue";
import type { GetProps, TamaguiElement, ViewProps } from "@tamagui/core";
import {
  isWeb,
  useComposedRefs,
  View,
  withStaticProperties
} from "@tamagui/core";
import { useControllableState } from "@tamagui/use-controllable-state";
import type {
  ClipboardEvent,
  DragEvent,
  FormEvent,
  JSX,
  KeyboardEvent,
  ReactNode,
  RefObject
} from "react";
import {
  createContext,
  forwardRef,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import type { HostInstance } from "react-native";
import { Keyboard } from "react-native";

/** The status of a chat, as the AI SDK's `useChat` reports it. */
export type ChatStatus = "submitted" | "streaming" | "ready" | "error";

/**
 * A file sent with a message, in the shape of the AI SDK's `FileUIPart`: its
 * `url` is a data URL, so it can go straight to `sendMessage`.
 */
export interface PromptInputFile {
  type: "file";
  mediaType: string;
  filename?: string;
  url: string;
  /**
   * Marks the file as potentially unsafe: its `Attachment` shows no thumbnail,
   * and opening or downloading it asks for confirmation first.
   */
  unsafe?: boolean;
}

/** What `onSubmit` receives. */
export interface PromptInputMessage {
  text: string;
  files: PromptInputFile[];
}

/** A file attached to the message that hasn't been sent yet. */
export interface PromptInputAttachedFile {
  id: string;
  file: File;
}

/** Why files were not attached. */
export interface PromptInputError {
  code: "accept" | "max_file_size" | "max_files" | "read";
  message: string;
}

export interface PromptInputContextValue {
  /** The message text. */
  text: string;
  setText: (text: string) => void;
  /** The attached files. */
  files: PromptInputAttachedFile[];
  /** Attaches files, turning away those `accept`, `maxFileSize` or `maxFiles` rule out. */
  add: (files: File[] | FileList) => void;
  remove: (id: string) => void;
  clear: () => void;
  /** Opens the browser's file dialog. */
  openFileDialog: () => void;
  status: ChatStatus;
  onStop?: () => void;
  /** Turns recorded speech into text; see `PromptInputProps.onTranscribe`. */
  onTranscribe?: (audio: Blob) => string | Promise<string>;
  /**
   * Whether there is text or a file to send, and no reply on its way that it
   * would have to wait for; see `PromptInputProps.canQueue`.
   */
  canSend: boolean;
  /**
   * Whether a reply on its way keeps the message from being sent, so the submit
   * button stops the reply (with `onStop`) instead.
   */
  isWaiting: boolean;
  /** Sends the message, as the form's submit does. */
  submit: (event?: FormEvent<HTMLFormElement>) => Promise<void>;
  /** Internal: the text box, which focus returns to. */
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  /** Internal: whether the text box has focus, which rings the frame. */
  setFocused: (focused: boolean) => void;
}

// A plain context: a styled context Provider resets its values to defaults.
const PromptInputContext = createContext<PromptInputContextValue | null>(null);

/** The text, files and status of the nearest `PromptInput`. */
export const usePromptInput = () => {
  const context = use(PromptInputContext);
  if (!context) {
    throw new Error("usePromptInput must be used within a PromptInput");
  }

  return context;
};

const isGenerating = (status: ChatStatus) =>
  status === "submitted" || status === "streaming";

// The `accept` attribute's rules: `.pdf`, `image/*` or `image/png`.
const matchesAccept = (file: File, accept: string | undefined) =>
  !accept ||
  accept.split(",").some(rule => {
    const type = rule.trim().toLowerCase();

    return type.startsWith(".")
      ? file.name.toLowerCase().endsWith(type)
      : type.endsWith("/*")
        ? file.type.startsWith(type.slice(0, -1))
        : file.type === type;
  });

const toFilePart = (file: File) =>
  new Promise<PromptInputFile>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        type: "file",
        mediaType: file.type,
        filename: file.name,
        url: reader.result as string
      });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export type PromptInputProps = Omit<ViewProps, "onSubmit"> & {
  /**
   * Called with the text and files (as data URLs) when the message is sent.
   * The text box and files clear once it returns, or once its promise
   * resolves; a rejected promise keeps them, to try again.
   */
  onSubmit?: (
    message: PromptInputMessage,
    event?: FormEvent<HTMLFormElement>
  ) => void | Promise<void>;
  /** The message text. Makes the text controlled; pass `onValueChange` too. */
  value?: string;
  /** The initial text when uncontrolled. */
  defaultValue?: string;
  /** Called with the new text when it changes. */
  onValueChange?: (text: string) => void;
  /**
   * The chat's status. While a reply is `submitted` or `streaming`, a message
   * can't be sent, and the submit button shows a spinner or a stop square.
   * Defaults to `ready`.
   */
  status?: ChatStatus;
  /** Stops the reply. While set, the submit button stops a reply on its way. */
  onStop?: () => void;
  /**
   * Whether a message can be sent while a reply is on its way, for a chat that
   * queues it. The submit button then stops the reply only while the input is
   * empty, and sends once something is typed or attached.
   *
   * @defaultValue false
   */
  canQueue?: boolean;
  /** The file types to accept, as in an `<input type="file">`. */
  accept?: string;
  /** The most files a message can have. */
  maxFiles?: number;
  /** The largest file to accept, in bytes. */
  maxFileSize?: number;
  /** Called when attached files are turned away. */
  onError?: (error: PromptInputError) => void;
  /**
   * Turns a recording into text, such as with a speech-to-text API. While set
   * (on the web), the footer shows a microphone button: pressing it records,
   * pressing it again stops, and the text this returns is added to the
   * message.
   */
  onTranscribe?: (audio: Blob) => string | Promise<string>;
  /**
   * Custom parts. Defaults to a `PromptInput.Header`, a `PromptInput.Textarea`
   * and a `PromptInput.Footer` with an attach and a submit button.
   */
  children?: ReactNode;
};

/** Space between the composer and the keyboard. */
const KEYBOARD_GAP = 12;

/**
 * How much of the bottom of a native view the open keyboard covers, plus a gap.
 * Always 0 on the web, where the browser scrolls a field into view.
 */
export const useKeyboardOverlap = (
  viewRef: RefObject<TamaguiElement | null>
) => {
  const [overlap, setOverlap] = useState(0);
  // Measured once per opening: making room for the overlap moves the view.
  const bottomRef = useRef<number | null>(null);

  useEffect(() => {
    if (isWeb) return undefined;

    const update = (keyboardTop: number) =>
      setOverlap(
        Math.max(0, (bottomRef.current ?? 0) + KEYBOARD_GAP - keyboardTop)
      );
    const subscriptions = [
      Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) => {
        if (bottomRef.current !== null) {
          update(endCoordinates.screenY);
          return;
        }
        (viewRef.current as unknown as HostInstance | null)?.measure(
          (_x, _y, _width, height, _pageX, pageY) => {
            bottomRef.current = pageY + height;
            update(endCoordinates.screenY);
          }
        );
      }),
      Keyboard.addListener("keyboardDidHide", () => {
        bottomRef.current = null;
        setOverlap(0);
      })
    ];

    return () => subscriptions.forEach(item => item.remove());
  }, [viewRef]);

  return overlap;
};

/**
 * The field a person types a message to an agent in: a form with attached
 * files, a text box that grows with its text, and a footer of tools and a
 * submit button. Enter sends the message and Shift+Enter adds a line. Files
 * can be attached with a button, or pasted or dropped in on the web.
 */
const PromptInputRoot = forwardRef<TamaguiElement, PromptInputProps>(
  (
    {
      onSubmit,
      value,
      defaultValue = "",
      onValueChange,
      status = "ready",
      onStop,
      canQueue = false,
      accept,
      maxFiles,
      maxFileSize,
      onError,
      onTranscribe,
      children,
      ...props
    },
    forwardedRef
  ) => {
    const [text, setText] = useControllableState({
      prop: value,
      defaultProp: defaultValue,
      onChange: onValueChange
    });
    const [files, setFiles] = useState<PromptInputAttachedFile[]>([]);
    const [focused, setFocused] = useState(false);
    const [dragging, setDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const nextIdRef = useRef(0);
    const isWaiting =
      isGenerating(status) && !(canQueue && (text !== "" || files.length > 0));
    const canSend = !isWaiting && (text.trim() !== "" || files.length > 0);

    const add = useCallback(
      (incoming: File[] | FileList) => {
        const all = Array.from(incoming);
        const accepted = all.filter(file => matchesAccept(file, accept));
        if (accepted.length < all.length) {
          onError?.({
            code: "accept",
            message: "Some files are not an accepted type."
          });
        }
        const sized = accepted.filter(
          file => maxFileSize === undefined || file.size <= maxFileSize
        );
        if (sized.length < accepted.length) {
          onError?.({
            code: "max_file_size",
            message: "Some files are larger than the maximum size."
          });
        }
        const room =
          maxFiles === undefined
            ? sized.length
            : Math.max(maxFiles - files.length, 0);
        if (room < sized.length) {
          onError?.({
            code: "max_files",
            message: "Too many files. Some were not attached."
          });
        }
        if (room > 0 && sized.length > 0) {
          setFiles(current => [
            ...current,
            ...sized
              .slice(0, room)
              .map(file => ({ id: String(nextIdRef.current++), file }))
          ]);
        }
      },
      [accept, files.length, maxFileSize, maxFiles, onError]
    );

    const remove = useCallback((id: string) => {
      setFiles(current => current.filter(file => file.id !== id));
    }, []);

    const clear = useCallback(() => {
      setFiles([]);
    }, []);

    const openFileDialog = useCallback(() => {
      if (isWeb) {
        inputRef.current?.click();

        return;
      }
      pickNativeFiles({ accept, multiple: maxFiles !== 1 }).then(add, () =>
        onError?.({ code: "read", message: "The files could not be read." })
      );
    }, [accept, add, maxFiles, onError]);

    const submit = useCallback(
      async (event?: FormEvent<HTMLFormElement>) => {
        event?.preventDefault();
        // Only the submit button and Enter send: a `<button>` without a `type`
        // (such as one in a custom header) submits its form too.
        const submitter = (event?.nativeEvent as SubmitEvent | undefined)
          ?.submitter;
        if (
          !canSend ||
          (submitter && submitter.getAttribute("type") !== "submit")
        ) {
          return;
        }
        const message = {
          text,
          files: await Promise.all(files.map(({ file }) => toFilePart(file)))
        };
        await onSubmit?.(message, event);
        setText("");
        setFiles([]);
        // Back to the text box for the next message: a pressed submit button
        // is disabled once the text clears, which drops focus.
        textareaRef.current?.focus();
      },
      [canSend, files, onSubmit, setText, text]
    );

    const rootRef = useRef<TamaguiElement>(null);
    const composedRef = useComposedRefs(forwardedRef, rootRef);
    const keyboardOverlap = useKeyboardOverlap(rootRef);

    const context = useMemo<PromptInputContextValue>(
      () => ({
        text,
        setText,
        files,
        add,
        remove,
        clear,
        openFileDialog,
        status,
        onStop,
        onTranscribe,
        canSend,
        isWaiting,
        submit,
        textareaRef,
        setFocused
      }),
      [
        add,
        canSend,
        isWaiting,
        clear,
        files,
        onStop,
        onTranscribe,
        openFileDialog,
        remove,
        setFocused,
        setText,
        status,
        submit,
        text
      ]
    );

    return (
      <PromptInputContext value={context}>
        <View
          ref={composedRef}
          render="form"
          position="relative"
          width="100%"
          minWidth={0}
          backgroundColor={dragging ? "surface-active" : "surface"}
          borderWidth={1}
          borderRadius="container"
          borderColor={
            dragging || focused
              ? "hairline-active"
              : "hairline hover:hairline-hovered"
          }
          boxShadow={focused ? "ring" : "none"}
          transition="200ms"
          {...(isWeb &&
            ({
              onSubmit: (event: FormEvent<HTMLFormElement>) => {
                void submit(event);
              },
              // Files dropped anywhere on the input are attached.
              onDragOver: (event: DragEvent) => {
                if (!event.dataTransfer?.types.includes("Files")) return;
                event.preventDefault();
                setDragging(true);
              },
              onDragLeave: (event: DragEvent) => {
                const target = event.currentTarget as HTMLElement;
                if (!target.contains(event.relatedTarget as Node | null)) {
                  setDragging(false);
                }
              },
              onDrop: (event: DragEvent) => {
                setDragging(false);
                if (!event.dataTransfer?.files.length) return;
                event.preventDefault();
                add(event.dataTransfer.files);
              }
            } as object))}
          {...props}
          // Keeps the composer above the keyboard, which opens over it.
          {...(focused && keyboardOverlap > 0
            ? { marginBottom: keyboardOverlap }
            : {})}>
          {isWeb && (
            <input
              ref={inputRef}
              type="file"
              // Not `hidden`: global CSS can override that attribute.
              style={{ display: "none" }}
              tabIndex={-1}
              accept={accept}
              multiple={maxFiles !== 1}
              onChange={event => {
                if (event.currentTarget.files) add(event.currentTarget.files);
                // The same file can be picked again after it is removed.
                event.currentTarget.value = "";
              }}
            />
          )}
          {children ?? (
            <>
              <PromptInputHeader />
              <PromptInputTextarea />
              <PromptInputFooter>
                <PromptInputTools>
                  <PromptInputAddAttachments />
                  <PromptInputMicrophone />
                </PromptInputTools>
                <PromptInputSubmit />
              </PromptInputFooter>
            </>
          )}
        </View>
      </PromptInputContext>
    );
  }
);

PromptInputRoot.displayName = "PromptInput";

export type PromptInputHeaderProps = ViewProps;

/**
 * The row above the text box. Defaults to a chip for each attached file, and
 * renders nothing while there are none.
 */
const PromptInputHeader = forwardRef<TamaguiElement, PromptInputHeaderProps>(
  ({ children, ...props }, forwardedRef) => {
    const { files } = usePromptInput();

    if (children == null && files.length === 0) return null;

    return (
      <View
        ref={forwardedRef}
        flexDirection="row"
        flexWrap="wrap"
        gap="lg"
        paddingHorizontal="2xl"
        paddingTop="2xl"
        {...props}>
        {children ??
          files.map(file => (
            <PromptInputAttachment key={file.id} data={file} />
          ))}
      </View>
    );
  }
);

PromptInputHeader.displayName = "PromptInput.Header";

export type PromptInputAttachmentProps = Omit<
  AttachmentProps,
  "file" | "onRemove"
> & {
  /** The attached file. */
  data: PromptInputAttachedFile;
};

/**
 * An `Attachment` for an attached file: a thumbnail or the icon for its type,
 * its name, type and size, and a remove button.
 */
const PromptInputAttachment = ({
  data,
  ...props
}: PromptInputAttachmentProps): JSX.Element => {
  const { remove, textareaRef } = usePromptInput();

  return (
    <Attachment
      file={data.file}
      {...props}
      onRemove={() => {
        remove(data.id);
        // The remove button is gone; keep focus in the input.
        textareaRef.current?.focus();
      }}
    />
  );
};

export type PromptInputTextareaProps = GetProps<typeof InputValue>;

/**
 * The text box. It grows with its text up to a limit, then scrolls. Enter
 * sends the message, Shift+Enter adds a line, and pasted files are attached.
 * On native Enter adds a line, and the submit button sends.
 */
const PromptInputTextarea = forwardRef<
  HTMLTextAreaElement,
  PromptInputTextareaProps
>(
  (
    {
      placeholder = "What would you like to know?",
      onKeyDown,
      onPaste,
      onFocus,
      onBlur,
      style,
      ...props
    },
    forwardedRef
  ) => {
    const { text, setText, add, setFocused, textareaRef } = usePromptInput();
    const ref = useComposedRefs(forwardedRef, textareaRef);

    return (
      <InputValue
        ref={ref}
        render="textarea"
        aria-label="Message"
        placeholder={placeholder}
        placeholderTextColor="primary-disabled"
        cursor="text"
        minHeight="13xl"
        maxHeight="26xl"
        paddingTop="3xl"
        paddingBottom="lg"
        {...props}
        value={text}
        onChange={(event: CustomEvent<string>) => setText(event.detail)}
        // Sized by its text (where supported), and never by the user.
        style={{
          ...(style as object),
          fieldSizing: "content",
          resize: "none"
        }}
        {...({
          onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
            onKeyDown?.(event as never);
            if (
              // On native, return adds a line and the button sends.
              !isWeb ||
              event.defaultPrevented ||
              event.key !== "Enter" ||
              event.shiftKey ||
              // Enter that picks a word from an input method editor.
              event.nativeEvent.isComposing
            ) {
              return;
            }
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          },
          onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => {
            onPaste?.(event as never);
            const pasted = event.clipboardData?.files;
            if (!event.defaultPrevented && pasted?.length) {
              event.preventDefault();
              add(pasted);
            }
          }
        } as object)}
        onFocus={event => {
          setFocused(true);
          onFocus?.(event as never);
        }}
        onBlur={event => {
          setFocused(false);
          onBlur?.(event as never);
        }}
      />
    );
  }
);

PromptInputTextarea.displayName = "PromptInput.Textarea";

export type PromptInputFooterProps = ViewProps;

/** The row under the text box: tools at the start, the submit button at the end. */
const PromptInputFooter = forwardRef<TamaguiElement, PromptInputFooterProps>(
  (props, forwardedRef) => (
    <View
      ref={forwardedRef}
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      gap="lg"
      padding="xl"
      {...props}
    />
  )
);

PromptInputFooter.displayName = "PromptInput.Footer";

export type PromptInputToolsProps = ViewProps;

/** A row of buttons and menus in the footer, such as the model and effort. */
const PromptInputTools = forwardRef<TamaguiElement, PromptInputToolsProps>(
  (props, forwardedRef) => (
    <View
      ref={forwardedRef}
      flexDirection="row"
      alignItems="center"
      // On a narrow input the tools wrap rather than overflow.
      flexWrap="wrap"
      flexShrink={1}
      gap="md"
      minWidth={0}
      {...props}
    />
  )
);

PromptInputTools.displayName = "PromptInput.Tools";

export type PromptInputAddAttachmentsProps = ButtonProps;

/** A round ghost button with a plus that opens the file dialog. */
const PromptInputAddAttachments = forwardRef<
  TamaguiElement,
  PromptInputAddAttachmentsProps
>(({ onPress, ...props }, forwardedRef) => {
  const { openFileDialog } = usePromptInput();

  return (
    <Button
      ref={forwardedRef}
      variant="ghost"
      size="sm"
      circular={true}
      flexGrow={0}
      tooltip="Attach files"
      {...props}
      onPress={event => {
        onPress?.(event);
        openFileDialog();
      }}>
      <Button.Icon>
        <Plus />
      </Button.Icon>
    </Button>
  );
});

PromptInputAddAttachments.displayName = "PromptInput.AddAttachments";

export type PromptInputMicrophoneProps = ButtonProps;

/**
 * A round ghost button that dictates the message: a microphone that starts
 * recording, sound bars while it records (press again to stop) and a spinner
 * while `onTranscribe` turns the recording into text. It renders nothing
 * without `onTranscribe`, and on native.
 */
const PromptInputMicrophone = forwardRef<
  TamaguiElement,
  PromptInputMicrophoneProps
>(({ onPress, ...props }, forwardedRef) => {
  const { onTranscribe, setText, textareaRef } = usePromptInput();
  const [state, setState] = useState<"idle" | "recording" | "transcribing">(
    "idle"
  );
  const recorderRef = useRef<MediaRecorder | null>(null);

  // Leaving mid-recording turns the microphone off and drops the recording.
  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.stream.getTracks().forEach(track => track.stop());
      }
    },
    []
  );

  if (!isWeb || !onTranscribe) return null;

  const start = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = event => chunks.push(event.data);
    recorder.onstop = async () => {
      recorderRef.current = null;
      stream.getTracks().forEach(track => track.stop());
      setState("transcribing");
      try {
        const transcript = (
          await onTranscribe(new Blob(chunks, { type: recorder.mimeType }))
        ).trim();
        // The text box's value now, in case it was edited while recording.
        const current = textareaRef.current?.value.trimEnd() ?? "";
        if (transcript) {
          setText(current ? `${current} ${transcript}` : transcript);
        }
      } finally {
        setState("idle");
        textareaRef.current?.focus();
      }
    };
    recorderRef.current = recorder;
    recorder.start();
    setState("recording");
  };

  const label =
    state === "recording"
      ? "Stop recording"
      : state === "transcribing"
        ? "Transcribing"
        : "Dictate";

  return (
    <Button
      ref={forwardedRef}
      variant="ghost"
      size="sm"
      circular={true}
      flexGrow={0}
      aria-label={label}
      aria-pressed={state === "recording"}
      disabled={state === "transcribing"}
      tooltip={label}
      {...props}
      onPress={event => {
        onPress?.(event);
        if (state === "recording") {
          recorderRef.current?.stop();
        } else if (state === "idle") {
          // ponytail: a refused microphone leaves the button idle; surface it
          // through `onError` if people need to be told why.
          start().catch(() => setState("idle"));
        }
      }}>
      <Button.Icon size="lg">
        {state === "recording" ? (
          <AudioLines variant="loop" />
        ) : state === "transcribing" ? (
          <SpinCube />
        ) : (
          <Microphone animated={true} />
        )}
      </Button.Icon>
    </Button>
  );
});

PromptInputMicrophone.displayName = "PromptInput.Microphone";

export type PromptInputSubmitProps = ButtonProps;

/**
 * A round primary button that follows the chat's `status`: an arrow that
 * sends the message (`ready`, or `error` in the danger theme), a spinner
 * (`submitted`) and a stop square (`streaming`). While a reply is on its way
 * and `onStop` is set, it stops the reply; with `canQueue`, it goes back to the
 * arrow once there is something in the input.
 */
const PromptInputSubmit = forwardRef<TamaguiElement, PromptInputSubmitProps>(
  ({ onPress, ...props }, forwardedRef) => {
    const { status, onStop, canSend, isWaiting, submit } = usePromptInput();
    const stops = isWaiting && onStop !== undefined;

    return (
      <Button
        ref={forwardedRef}
        variant="primary"
        size="sm"
        circular={true}
        flexGrow={0}
        type={stops ? "button" : "submit"}
        theme={status === "error" ? "danger" : undefined}
        disabled={!stops && !canSend}
        tooltip={stops ? "Stop" : "Send"}
        {...props}
        onPress={event => {
          onPress?.(event);
          if (stops) onStop();
          // On the web the button submits the form.
          else if (!isWeb) void submit();
        }}>
        <Button.Icon>
          {!isWaiting ? (
            <ArrowUp animated={true} />
          ) : status === "submitted" ? (
            <SpinCube />
          ) : (
            <Square variant="filled" animated={true} />
          )}
        </Button.Icon>
      </Button>
    );
  }
);

PromptInputSubmit.displayName = "PromptInput.Submit";

export const PromptInput = withStaticProperties(PromptInputRoot, {
  Header: PromptInputHeader,
  Attachment: PromptInputAttachment,
  Textarea: PromptInputTextarea,
  Footer: PromptInputFooter,
  Tools: PromptInputTools,
  AddAttachments: PromptInputAddAttachments,
  Microphone: PromptInputMicrophone,
  Submit: PromptInputSubmit
});

/**
 * Flat named exports for React Server Components, which cannot dot into a
 * client module (`PromptInput.Submit` is undefined on the server).
 */
export {
  PromptInputAddAttachments,
  PromptInputAttachment,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputMicrophone,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools
};
