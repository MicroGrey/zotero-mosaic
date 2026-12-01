# Native tab dragging: 2026-12-01 diagnosis

## Confirmed failure

The daily-use Zotero profile was running 1.6.12, including the new handlers.
Real input traces (`isTrusted: true`) showed mouse presses followed by native
`dragstart`/`dragover` and Zotero's horizontal `translateX` tab movement.
A temporary wrapper around the installed `mousedown` handler recorded its
property reads. Failed left-button presses read only `type` and returned at:

```ts
if (e.type === "mousedown" && held) return;
```

The handler discarded a fresh gesture when pointer state already existed.
Mouse motion/up use no pointer ID, so they also cannot complete a gesture
owned by a different pointer ID. Synthetic tests had not covered this sequence.

## Fix

- Route mouse/trackpad input through mouse events for the entire gesture.
- Let a fresh mouse press replace stale held state, rather than discarding it.
- Keep the drop surface hit-testable during mouse motion to prevent iframe
  crossings from losing the chrome-document mouse stream.
- Disable surface hit testing before resolving the final drop target, so lower
  tab bars remain usable for merging/reordering. Retain pointer capture for
  non-mouse pointers.

## Verification

The equivalent fix was applied to the running user profile without reinstalling
or changing OS permissions. Subsequent real traces showed a prevented tab press,
mouse movement outside the tab bar, and a prevented release at the drop target,
without the native drag-start sequence. The user confirmed restored dragging;
the live UI showed two native tab groups and two reader browsers afterward.

Automated regression tests additionally cover stale pointer state followed by a
mouse press, pointer/mouse handoff, iframe-covering drop surfaces, cross-group
moves, singleton moves/merges, resizing, and empty-group cleanup. These are
synthetic regression checks, not a replacement for hardware-input verification.

Raw diagnostic traces remain local under `.scaffold/` and are not packaged.
