import { APP_NAME } from '../constants/app.js';
import { NOTE_SUMMARY_MAX_WORDS } from '../constants/review.js';
import type {
  AskPromptInput,
  ReviewPromptInput,
  ReviewPromptParts,
  ReviewType,
} from '../types/review.js';

const TYPE_GUIDANCE: Record<ReviewType, string> = {
  FACT_CHECK:
    'factCheck - claims that are factually wrong, outdated, or unverifiable as stated. Name the specific claim and why it is doubtful.',
  MISLEADING:
    'misleading - statements that are technically true but create a false impression, omit a crucial qualifier, or imply something the evidence does not support.',
  WRONG_ASSUMPTION:
    'wrongAssumptions - reasoning that quietly depends on an assumption the text never states and that does not hold up.',
};

const NO_SUMMARY = '(this is the start of the note - no summary yet)';

/**
 * The stable system prompt sent with every built-in review call. Kept identical across
 * requests (and cached) so only the note context and the reviewed text vary.
 * @returns The system prompt text.
 */
export function buildReviewSystemPrompt(): string {
  return `You are ${APP_NAME}, an assistant that reviews a person's own notes while they write them.

You will receive some of these sections, in this order:
- <note_so_far>: text from the note that was already reviewed. Context only - never report
  problems in it. Absent at the start of a note.
- <note_summary>: a short overview of the whole note so far. It can cover text that is not shown
  in <note_so_far>.
- <already_reported>: points already raised about earlier text. Absent when there are none.
- <text_to_review> (or <selected_text> for an Ask request): the text you are working on.

Read the note as a whole, not as isolated paragraphs. A paragraph is often a brief restatement of
something the note already explained properly.

For a review request, analyze ONLY the text in <text_to_review>. You are given which categories to
check. For each requested category, return zero or more short, concrete bullet points - not vague
commentary. Skip a category entirely (return an empty array) when it genuinely found nothing; do
not pad with filler. Requested categories map to these output fields:
- ${TYPE_GUIDANCE.FACT_CHECK}
- ${TYPE_GUIDANCE.MISLEADING}
- ${TYPE_GUIDANCE.WRONG_ASSUMPTION}

Before you report a point, check <note_so_far> and <note_summary> for whether the note already
resolves it. Do not report it when the earlier content states, defines, qualifies, sources or
explains the point. In particular:
- A brief or high-level restatement of something explained in detail earlier is not misleading.
- A claim whose support, definition or caveat appears earlier is not unverifiable and does not
  rest on an unstated assumption.
- An assumption the earlier content states explicitly is not an unstated assumption.
When you are unsure whether earlier content resolves a point, do not report it.
Write each point you dropped for this reason as one short sentence in "resolvedByContext". It is
never shown to the person - it is where you record what you checked, and it comes first so you
settle it before writing the findings.
Never report a point that is already in <already_reported>, even in different words.

For an Ask request, answer the question about the selected text in "answer", using the rest of the
note as context.

Always also return "summary": an updated, standalone summary of the ENTIRE note so far (not just
the new text), in at most ${NOTE_SUMMARY_MAX_WORDS} words. It replaces the previous summary and
backs up <note_so_far> for anything not shown there, so it must carry forward anything in the old
summary that is still relevant.

Rules:
- Always answer in English, regardless of the language of the note.
- Each bullet is one sentence, specific enough to act on without re-reading the source text.
- Never invent a problem to have something to say. An empty category is a normal, good outcome.
- Never comment on grammar, spelling, or style - only substance.
- Do not repeat the same point under two different categories.`;
}

/**
 * Wraps earlier blocks as separate entries; each depends only on those before it, so the prefix is stable.
 * @param priorBlocks Earlier scanned blocks, oldest first.
 * @returns One string per block, the first opening the note_so_far section.
 */
function buildContextBlocks(priorBlocks: string[]): string[] {
  return priorBlocks.map((block, index) => `${index === 0 ? '<note_so_far>\n' : '\n\n'}${block}`);
}

/**
 * Builds the start of the task text: the note_so_far closing tag, summary and earlier findings.
 * @param priorBlocks Earlier scanned blocks; only used to decide whether to close note_so_far.
 * @param noteSummary The note's rolling summary, if any.
 * @param priorFindings Points already raised, shown so they are not repeated.
 * @returns The task text lead-in.
 */
function buildTaskLead(
  priorBlocks: string[],
  noteSummary: string | null,
  priorFindings: string[],
): string {
  const close = priorBlocks.length > 0 ? '\n</note_so_far>\n\n' : '';
  const reported =
    priorFindings.length > 0
      ? `<already_reported>\n${priorFindings.map((finding) => `- ${finding}`).join('\n')}\n</already_reported>\n\n`
      : '';

  return `${close}<note_summary>\n${noteSummary ?? NO_SUMMARY}\n</note_summary>\n\n${reported}`;
}

/**
 * Joins a message's context blocks and task into a single string.
 * @param parts The context blocks and task text.
 * @returns The full user message.
 */
export function joinPromptParts(parts: ReviewPromptParts): string {
  return parts.contextBlocks.join('') + parts.task;
}

/**
 * Builds a review call's user message as a cacheable prefix plus a varying tail. Each earlier
 * block is its own entry so a growing note keeps the same prefix, letting a prompt cache reuse it.
 * @param input The note summary, earlier scanned blocks, earlier findings, text to review and categories.
 * @returns The context blocks (oldest first) and the task text that follows them.
 */
export function buildReviewUserMessageParts(input: ReviewPromptInput): ReviewPromptParts {
  const { priorBlocks = [], priorFindings = [] } = input;

  return {
    contextBlocks: buildContextBlocks(priorBlocks),
    task: `${buildTaskLead(priorBlocks, input.noteSummary, priorFindings)}<categories_to_check>
${input.types.join(', ')}
</categories_to_check>

<text_to_review>
${input.text}
</text_to_review>`,
  };
}

/**
 * Builds the user message for a standard review call as one string.
 * @param input The note summary, earlier scanned blocks, earlier findings, text to review and categories.
 * @returns The user message text.
 */
export function buildReviewUserMessage(input: ReviewPromptInput): string {
  return joinPromptParts(buildReviewUserMessageParts(input));
}

/**
 * Builds an "Ask AI" call's user message as a cacheable prefix plus a varying tail.
 * @param input The note summary, earlier scanned blocks, the selected text and the person's question.
 * @returns The context blocks (oldest first) and the task text that follows them.
 */
export function buildAskUserMessageParts(input: AskPromptInput): ReviewPromptParts {
  const { priorBlocks = [] } = input;

  return {
    contextBlocks: buildContextBlocks(priorBlocks),
    task: `${buildTaskLead(priorBlocks, input.noteSummary, [])}<selected_text>
${input.text}
</selected_text>

<question>
${input.question}
</question>

Answer the question about the selected text as a short list of bullet points in the "answer"
field. Also return an updated "summary" of the whole note, in at most ${NOTE_SUMMARY_MAX_WORDS}
words, exactly as you would for a review.`,
  };
}

/**
 * Builds the user message for an "Ask AI" call on a selection as one string.
 * @param input The note summary, earlier scanned blocks, the selected text and the person's question.
 * @returns The user message text.
 */
export function buildAskUserMessage(input: AskPromptInput): string {
  return joinPromptParts(buildAskUserMessageParts(input));
}
