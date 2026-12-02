// Where "Open in …" buttons go. Prompt text is NOT sent in the URL (not reliably supported);
// the app copies the prompt to the clipboard and opens the service in a new tab.
export type AiDestination = { id: string; label: string; url: string };

export const AI_DESTINATIONS: AiDestination[] = [
  { id: "claude", label: "Claude", url: "https://claude.ai/new" },
  { id: "chatgpt", label: "ChatGPT", url: "https://chatgpt.com/" },
  { id: "gemini", label: "Gemini", url: "https://gemini.google.com/app" },
];

export function destinationForModel(model: string): AiDestination | undefined {
  return AI_DESTINATIONS.find((d) => d.label.toLowerCase() === model.toLowerCase());
}
