/**
 * Where a deck's pictures come from.
 *
 * Generating every image is the right default but it is not always the right answer. It is the
 * slowest and most expensive part of a generation, and a teacher printing a black-and-white
 * handout, or rebuilding a deck they have already made once, is paying for pictures they do not
 * want. Making the source an explicit choice is what turns that from a limitation into a setting.
 */
export type ImageSource = 'generated' | 'vault' | 'none';

export const DEFAULT_IMAGE_SOURCE: ImageSource = 'generated';

const VALID: ReadonlySet<string> = new Set<ImageSource>(['generated', 'vault', 'none']);

/**
 * Narrows an untrusted value to a source, falling back to the default.
 *
 * Anything unrecognised has to mean "generate": treating it as "none" would silently produce a
 * deck with no pictures, and a silently emptier result is worse than an ignored setting.
 */
export function parseImageSource(raw: unknown): ImageSource {
  return typeof raw === 'string' && VALID.has(raw) ? (raw as ImageSource) : DEFAULT_IMAGE_SOURCE;
}

export const IMAGE_SOURCE_OPTIONS: ReadonlyArray<{ label: string; value: ImageSource; hint: string }> = [
  { label: 'AI images', value: 'generated', hint: 'Generate a new picture for each slide that needs one.' },
  { label: 'School Vault only', value: 'vault', hint: 'Reuse pictures the school already has. Fast and free, but some slides may have none.' },
  { label: 'No images', value: 'none', hint: 'Text only. Fastest, and best for printed handouts.' },
];
