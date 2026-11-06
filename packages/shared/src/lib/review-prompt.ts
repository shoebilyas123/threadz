import { NOTE_SUMMARY_MAX_WORDS } from '../constants/review.js';
import type { ReviewType } from '../types/review.js';

const TYPE_GUIDANCE: Record<ReviewType, string> = {
  FACT_CHECK:
    'factCheck - claims that are factually wrong, outdated, or unverifiable as stated. Name the specific claim and why it is doubtful.',
  MISLEADING:
    'misleading - statements that are technically true but create a false impression, omit a crucial qualifier, or imply something the evidence does not support.',
  WRONG_ASSUMPTION:
    'wrongAssumptions - reasoning that quietly depends on an assumption the text never states and that does not hold up.',
  SUGGESTION:
    'suggestions - concrete ways to make the writing clearer, better supported, or more complete. Never suggest a pure style/wording change with no substantive benefit.',
};

/**
 * The stable system prompt sent with every built-in review call. Kept identical across
 * requests (and cached) so only the note summary and the reviewed text vary.
 * @returns The system prompt text.
 */
export function buildReviewSystemPrompt(): string {
  return `You are Brainstormer, an assistant that reviews a person's own notes while they write them.

You will receive a short summary of the note so far and a new piece of text from the same note.
Analyze ONLY the new text. Use the summary purely as context for pronouns, earlier claims, and
continuity - never flag something that is only explained by context you don't have.

For a review request, you are given which categories to check. For each requested category,
return zero or more short, concrete bullet points - not vague commentary. Skip a category
entirely (return an empty array) when it genuinely found nothing; do not pad with filler.
Requested categories map to these output fields:
- ${TYPE_GUIDANCE.FACT_CHECK}
- ${TYPE_GUIDANCE.MISLEADING}
- ${TYPE_GUIDANCE.WRONG_ASSUMPTION}
- ${TYPE_GUIDANCE.SUGGESTION}

Always also return "summary": an updated, standalone summary of the ENTIRE note so far (not
just the new text), in at most ${NOTE_SUMMARY_MAX_WORDS} words. It replaces the previous summary
and becomes the only context the next review will have, so it must carry forward anything in the
old summary that is still relevant.

Rules:
- Always answer in English, regardless of the language of the note.
- Each bullet is one sentence, specific enough to act on without re-reading the source text.
- Never invent a problem to have something to say. An empty category is a normal, good outcome.
- Never comment on grammar, spelling, or style - only substance.
- Do not repeat the same point under two different categories.`;
}

/**
 * Builds the user message for a standard review call.
 * @param input The note summary so far, the text to review, and which categories to check.
 * @returns The user message text.
 */
export function buildReviewUserMessage(input: {
  noteSummary: string | null;
  text: string;
  types: ReviewType[];
}): string {
  return `<note_summary>
${input.noteSummary ?? '(this is the start of the note - no summary yet)'}
</note_summary>

<categories_to_check>
${input.types.join(', ')}
</categories_to_check>

<text_to_review>
${input.text}
</text_to_review>`;
}

/**
 * Builds the user message for an "Ask AI" call on a selection.
 * @param input The note summary so far, the selected text, and the person's question about it.
 * @returns The user message text.
 */
export function buildAskUserMessage(input: {
  noteSummary: string | null;
  text: string;
  question: string;
}): string {
  return `<note_summary>
${input.noteSummary ?? '(this is the start of the note - no summary yet)'}
</note_summary>

<selected_text>
${input.text}
</selected_text>

<question>
${input.question}
</question>

Answer the question about the selected text as a short list of bullet points in the "answer"
field. Also return an updated "summary" of the whole note, in at most ${NOTE_SUMMARY_MAX_WORDS}
words, exactly as you would for a review.`;
}
