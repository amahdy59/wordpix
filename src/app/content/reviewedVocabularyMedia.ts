import delivery from "../generated/reviewedImageDelivery.json";

interface ReviewedVocabularyMedia {
  imagePath: string;
  /** Visible-content description, without spelling out the assessed vocabulary label. */
  description: string;
}

const choices: Readonly<Record<string, ReviewedVocabularyMedia>> = delivery;

/** Exact original source identity; unrelated and already resolved URLs stay unchanged. */
export function getReviewedVocabularyMedia(sourcePath: string): ReviewedVocabularyMedia | undefined {
  return choices[sourcePath.replace(/^\.?\//, "")];
}
