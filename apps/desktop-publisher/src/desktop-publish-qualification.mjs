/** Explain why retained debugging packages cannot enter either publication environment. */

/**
 * Return rebuilding instructions for debugging packages.
 * @param {string} qualification Recorded package qualification.
 * @returns {string | undefined} Diagnostic, or undefined for a non-debugging qualification.
 */
export function desktopPublishQualificationError(qualification) {
  const remedy = qualification === 'unsigned'
    ? 'The package is unsigned. Rerun Windows packaging and choose signing=signed.'
    : qualification === 'unnotarized'
      ? 'The package skipped notarization (unnotarized). Rerun macOS packaging with "Skip notarization" unchecked, then complete notarization and stapling.'
      : undefined
  return remedy && `desktop publish: ${remedy} This artifact is for internal debugging only; it cannot be published to test or production, and it cannot be used for automatic updates. After packaging succeeds, publish with a new run ID / attempt; rerunning the current publish job has no effect.`
}
