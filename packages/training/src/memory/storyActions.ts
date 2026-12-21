// Clicks for Storybook `play` functions. A story shows a state by pressing what a person would press. It waits for
// the button to appear, because the view loads its data first.
export async function pressButton(root: HTMLElement, label: string): Promise<void> {
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  for (let attempt = 0; attempt < 60; attempt++) {
    const button = [...document.querySelectorAll("button")].find(
      (candidate) => candidate.textContent?.trim() === label && (root.contains(candidate) || candidate.closest("[role=dialog]")),
    );
    if (button) {
      button.click();
      await pause(60);
      return;
    }
    await pause(100);
  }
  throw new Error(`No button labelled "${label}" in the story.`);
}
