type ActivityReader = {
  tabID?: string;
  _iframe?: { isConnected: boolean; docShellIsActive: boolean } | null;
  _readAloudPlaying?: boolean;
  _updateDocShellActivity?: () => void;
};

// PDF.js ignores pinch-wheel events while document.visibilityState is hidden.
// Zotero normally keeps only the selected tab's docshell active; both visible
// group readers need that status without changing the selected tab or focus.
export function createGroupActivity(isSelected: (id: string) => boolean) {
  let visible = new Set<ActivityReader>();
  const releases = new Map<ActivityReader, () => void>();

  const activate = (reader: ActivityReader) => {
    if (reader._iframe?.isConnected) reader._iframe.docShellIsActive = true;
  };

  const update = (readers: ActivityReader[]) => {
    visible = new Set(readers);
    for (const [reader, release] of releases) {
      if (!visible.has(reader)) {
        releases.delete(reader);
        release();
      }
    }
    for (const reader of visible) {
      if (!releases.has(reader)) {
        const original = reader._updateDocShellActivity;
        const descriptor = Object.getOwnPropertyDescriptor(
          reader,
          "_updateDocShellActivity",
        );
        const wrapped = function (this: ActivityReader) {
          original?.call(this);
          if (visible.has(this)) activate(this);
        };
        if (typeof original === "function")
          reader._updateDocShellActivity = wrapped;
        releases.set(reader, () => {
          if (reader._updateDocShellActivity === wrapped) {
            if (descriptor)
              Object.defineProperty(
                reader,
                "_updateDocShellActivity",
                descriptor,
              );
            else delete reader._updateDocShellActivity;
          }
          try {
            if (reader._updateDocShellActivity)
              reader._updateDocShellActivity();
            else if (reader._iframe?.isConnected) {
              reader._iframe.docShellIsActive =
                isSelected(reader.tabID || "") || !!reader._readAloudPlaying;
            }
          } catch {
            // Tab closure can destroy its browser before the notification runs.
          }
        });
      }
      activate(reader);
    }
  };
  return { update, destroy: () => update([]) };
}
