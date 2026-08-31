export type SplitSide = "left" | "right";

/**
 * Toggle synchronized navigation from a toolbar button.
 * Enabling sync makes the clicked pane the controlling view.
 */
export function getToggledPrimarySide(
  currentPrimarySide: SplitSide | null,
  clickedSide: SplitSide,
): SplitSide | null {
  return currentPrimarySide ? null : clickedSide;
}
