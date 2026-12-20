/** Opens a page after a record was saved or deleted, so that the old form never comes back. */
export function openAfterChange(path: string) {
  // Some browsers keep the whole page for the back button, with its form still locked.
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) {
      window.location.reload();
    }
  });
  // A new load, so the back button does not open the form with the old data.
  window.location.assign(path);
}
