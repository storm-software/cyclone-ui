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

import type { ButtonProps } from "@cyclone-ui/button";
import { Button } from "@cyclone-ui/button";
import { DotsHorizontal } from "@cyclone-ui/icons";
import { NextButton } from "@cyclone-ui/next-button";
import { PreviousButton } from "@cyclone-ui/previous-button";
import type { SizeTokens } from "@tamagui/core";
import { createStyledHOC, useMedia } from "@tamagui/core";
import type { XStackProps } from "@tamagui/stacks";
import { XStack } from "@tamagui/stacks";
import { useCallback } from "react";

interface ExtraPaginationProps {
  /**
   * Show the previous and next buttons as arrows only.
   *
   * @defaultValue `true` on small screens, where their text squeezes the pages
   */
  hideText?: boolean;
  pageCount: number;
  pageIndex: number;
  setPageIndex: (pageIndex: number) => void;
  onFirst?: () => void;
  onLast?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  buttonWidth?: SizeTokens;
}

// `color` is forwarded to the page buttons, so it takes the buttons' value type
// rather than the flat-clause `XStack` style value.
// The rest props are spread onto each page button, so props both define take
// the button's type (e.g. `fontWeight` is limited to the 100-900 scale).
type SharedProps = Extract<keyof XStackProps, keyof ButtonProps>;

export type PaginationProps = Omit<XStackProps, SharedProps> &
  Pick<ButtonProps, SharedProps | "color" | "size"> &
  ExtraPaginationProps;

export const Pagination = createStyledHOC(
  XStack,
  ({
    children,
    pageCount,
    pageIndex,
    theme,
    hideText: hideTextProp,
    buttonWidth,
    setPageIndex,
    onFirst,
    onLast,
    onPrevious,
    onNext,
    size,
    ...props
  }: PaginationProps) => {
    const smallScreen = useMedia()["max-sm"];
    const hideText = hideTextProp ?? smallScreen;
    const currentPage = Math.min(pageCount, Math.max(1, pageIndex + 1));

    const handleFirst = useCallback(() => {
      setPageIndex(0);
    }, [setPageIndex]);
    const handleLast = useCallback(() => {
      setPageIndex(pageCount - 1);
    }, [setPageIndex, pageCount]);
    const handlePrevious = useCallback(() => {
      setPageIndex(pageIndex - 1);
    }, [setPageIndex, pageIndex]);
    const handleNext = useCallback(() => {
      setPageIndex(pageIndex + 1);
    }, [setPageIndex, pageIndex]);

    const handleSecond = useCallback(() => {
      setPageIndex(
        currentPage < 4
          ? 1
          : currentPage < pageCount - 1 && pageCount > 5
            ? currentPage - 2
            : pageCount - 4
      );
    }, [setPageIndex, currentPage, pageCount]);
    const handleThird = useCallback(() => {
      setPageIndex(
        currentPage < 4
          ? 2
          : currentPage < pageCount - 1 && pageCount > 5
            ? currentPage - 1
            : pageCount - 3
      );
    }, [setPageIndex, currentPage, pageCount]);
    const handleFourth = useCallback(() => {
      setPageIndex(
        currentPage < 4
          ? 3
          : currentPage < pageCount - 1 && pageCount > 5
            ? currentPage
            : pageCount - 2
      );
    }, [setPageIndex, currentPage, pageCount]);

    return (
      <XStack gap="lg" alignItems="center">
        {currentPage > 1 && (
          <PreviousButton
            {...props}
            hideText={hideText}
            variant="ghost"
            theme={theme}
            size={size}
            paddingHorizontal="zero"
            width={buttonWidth}
            onClick={onPrevious ?? handlePrevious}
          />
        )}

        <Button
          variant={currentPage === 1 ? "quaternary" : "ghost"}
          theme={theme}
          size={size}
          paddingHorizontal="zero"
          {...props}
          width={buttonWidth}
          onClick={onFirst ?? handleFirst}>
          <Button.Text>1</Button.Text>
        </Button>

        {currentPage > 3 && pageCount > 5 && (
          <DotsHorizontal color="primary" paddingHorizontal="md" />
        )}

        {pageCount > 1 && (
          <Button
            variant={currentPage === 2 ? "quaternary" : "ghost"}
            theme={theme}
            size={size}
            paddingHorizontal="zero"
            {...props}
            width={buttonWidth}
            onClick={handleSecond}>
            <Button.Text>
              {currentPage < 4
                ? 2
                : currentPage < pageCount - 1 && pageCount > 5
                  ? currentPage - 1
                  : pageCount - 3}
            </Button.Text>
          </Button>
        )}

        {pageCount > 2 && (
          <Button
            variant={
              currentPage === 3 ||
              (currentPage > 3 && currentPage < pageCount - 1 && pageCount > 5)
                ? "quaternary"
                : "ghost"
            }
            theme={theme}
            size={size}
            paddingHorizontal="zero"
            {...props}
            width={buttonWidth}
            onClick={handleThird}>
            <Button.Text>
              {currentPage < 4
                ? 3
                : currentPage < pageCount - 1 && pageCount > 5
                  ? currentPage
                  : pageCount - 2}
            </Button.Text>
          </Button>
        )}

        {pageCount > 3 && (
          <Button
            variant={
              (currentPage === 4 && pageCount < 5) ||
              currentPage === pageCount - 1
                ? "quaternary"
                : "ghost"
            }
            theme={theme}
            size={size}
            paddingHorizontal="zero"
            {...props}
            width={buttonWidth}
            onClick={handleFourth}>
            <Button.Text>
              {currentPage < 4
                ? 4
                : currentPage < pageCount - 1 && pageCount > 5
                  ? currentPage + 1
                  : pageCount - 1}
            </Button.Text>
          </Button>
        )}

        {currentPage < pageCount - 2 && pageCount > 5 && (
          <DotsHorizontal color="primary" paddingHorizontal="md" />
        )}

        {pageCount > 4 && (
          <Button
            variant={currentPage === pageCount ? "quaternary" : "ghost"}
            theme={theme}
            {...props}
            size={size}
            paddingHorizontal="zero"
            width={buttonWidth}
            onClick={onLast ?? handleLast}>
            <Button.Text>{pageCount}</Button.Text>
          </Button>
        )}
        {currentPage < pageCount && (
          <NextButton
            {...props}
            hideText={hideText}
            variant="ghost"
            theme={theme}
            size={size}
            paddingHorizontal="zero"
            width={buttonWidth}
            onClick={onNext ?? handleNext}
          />
        )}
      </XStack>
    );
  },
  { displayName: "Button" }
);
