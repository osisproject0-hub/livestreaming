"use server";

import { suggestOverlayContent, type SuggestOverlayContentInput } from "@/ai/flows/overlay-content-suggester";

export async function suggestOverlayContentAction(input: SuggestOverlayContentInput) {
  try {
    const result = await suggestOverlayContent(input);
    return { success: true, data: result };
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return { success: false, error: errorMessage };
  }
}
