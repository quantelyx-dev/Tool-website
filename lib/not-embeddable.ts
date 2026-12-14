/**
 * Tools other sites may not embed or frame. Text to speech runs on a paid API with a
 * shared daily quota.
 *
 * Keep this file free of imports: `next.config.ts` loads it to send the framing header.
 */
export const NOT_EMBEDDABLE_LINKS = ['/tools/text-to-speech-generator'] as const;
