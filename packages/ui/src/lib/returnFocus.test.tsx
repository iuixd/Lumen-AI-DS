import { useState, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CommandDialog, CommandInput } from "../components/command/Command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from "../components/dialog/Dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../components/sheet/Sheet";
import { Modal } from "../composite/Modal";

type OverlayProps = { open: boolean; onOpenChange: (open: boolean) => void };

/** Opens `children` from app state, with no Radix trigger. */
function Page({
  showOpener = true,
  children
}: {
  showOpener?: boolean;
  children: (props: OverlayProps) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {showOpener && <button onClick={() => setOpen(true)}>Open</button>}
      <button>Other</button>
      {children({ open, onOpenChange: setOpen })}
    </>
  );
}

const dialog = (props: OverlayProps, contentProps?: Parameters<typeof DialogContent>[0]) => (
  <Dialog {...props}>
    <DialogContent {...contentProps}>
      <DialogTitle>Title</DialogTitle>
      <DialogDescription>Description</DialogDescription>
      {contentProps?.children}
    </DialogContent>
  </Dialog>
);

const overlays: [string, (props: OverlayProps) => ReactNode][] = [
  ["Dialog", (props) => dialog(props)],
  [
    "Dialog with an autoFocus field",
    // eslint-disable-next-line jsx-a11y/no-autofocus -- the case under test
    (props) => dialog(props, { children: <input aria-label="Name" autoFocus /> })
  ],
  ["Modal", (props) => <Modal {...props} title="Title" description="Description" />],
  [
    "Sheet",
    (props) => (
      <Sheet {...props}>
        <SheetContent>
          <SheetTitle>Title</SheetTitle>
          <SheetDescription>Description</SheetDescription>
        </SheetContent>
      </Sheet>
    )
  ],
  [
    "CommandDialog",
    (props) => (
      <CommandDialog {...props}>
        <CommandInput placeholder="Search" />
      </CommandDialog>
    )
  ]
];

describe("returning focus when an overlay closes", () => {
  it.each(overlays)("%s returns focus to the element that opened it", async (_name, overlay) => {
    const user = userEvent.setup();
    render(<Page>{overlay}</Page>);
    const opener = screen.getByRole("button", { name: "Open" });

    // Twice, so a stale opener from the first opening would be caught.
    for (let i = 0; i < 2; i++) {
      await user.click(opener);
      expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
      await user.keyboard("{Escape}");
      await waitFor(() => expect(opener).toHaveFocus());
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    }
  });

  it("still returns focus to a DialogTrigger", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
        </DialogContent>
      </Dialog>
    );
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Open" })).toHaveFocus());
  });

  it("lets the caller choose another element with preventDefault", async () => {
    const user = userEvent.setup();
    render(
      <Page>
        {(props) =>
          dialog(props, {
            onCloseAutoFocus: (event) => {
              event.preventDefault();
              screen.getByRole("button", { name: "Other" }).focus();
            }
          })
        }
      </Page>
    );
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Other" })).toHaveFocus());
  });

  it("closes without error when the opener has been removed", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page>{(props) => dialog(props)}</Page>);
    await user.click(screen.getByRole("button", { name: "Open" }));
    rerender(<Page showOpener={false}>{(props) => dialog(props)}</Page>);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(document.body).toHaveFocus();
  });
});
