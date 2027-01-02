import type { PageValues } from '#source/client/texts/page-texts';
import {
  MAXIMUM_ATTACHMENT_COUNT,
  MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
} from '#source/infrastructure/attachment-limits';

export const pageValues: PageValues = {
  dimensionCount: 3,
  exampleDeathYear: 1980,
  exampleYear: 1915,
  maximumFileCount: MAXIMUM_ATTACHMENT_COUNT,
  maximumMegabyteCount: MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
};
