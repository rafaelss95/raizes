import type { Discovery } from '#source/client/family/family-types';
import type { StoredFamily } from '#source/family-file/stored-family';
import { ageMistakes } from '#source/family-file/age-mistakes';
import { childrenDiscoveries } from '#source/family-file/cited-children';
import { priestDiscoveries } from '#source/family-file/cited-priests';
import { matterDiscoveries } from '#source/family-file/document-matters';
import { houseDiscoveries } from '#source/family-file/enslaved-houses';
import { lifeDiscoveries } from '#source/family-file/enslaved-lives';
import { feastDiscoveries } from '#source/family-file/feast-names';
import { writtenMistakes } from '#source/family-file/paper-mistakes';
import { recordedFamily } from '#source/family-file/recorded-family';

export function recordedDiscoveries(stored: StoredFamily): ReadonlyArray<Discovery> {
  const recorded = recordedFamily(stored);
  return [
    childrenDiscoveries(recorded),
    priestDiscoveries(recorded),
    feastDiscoveries(recorded),
    matterDiscoveries(recorded),
    houseDiscoveries(recorded),
    lifeDiscoveries(recorded),
    writtenMistakes(recorded),
    ageMistakes(recorded),
  ].flat();
}
