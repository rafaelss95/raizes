import type { ReactNode } from 'react';
import type { Lineage, LineageStep } from '#source/client/scenes/lineage/lineage-steps';
import { pageAction } from '#source/client/app/page-actions';
import { isViewer } from '#source/client/app/viewer';
import { PaperStrip, PaperStripLook } from '#source/client/design-system/paper-strip';
import { StoryActionLook, StoryFilm } from '#source/client/design-system/story-film';
import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { PortraitKind } from '#source/client/family/portrait';
import { isFemale } from '#source/client/family/relatives';
import { kinshipText } from '#source/client/panel/shown-kinship';
import { photoAddress, shownPortrait } from '#source/client/photos/person-photos';
import { absenceQuestion } from '#source/client/texts/absence-texts';
import {
  generationCountText,
  inkDescription,
  lineageLabel,
  lineageTexts,
  openPaperText,
  parentText,
  photoText,
  stripDescription,
  writtenCountText,
} from '#source/client/texts/lineage-texts';
import { openingTexts } from '#source/client/texts/opening-texts';

export function LineageEnd({ lineage, startId }: LineageEndProps): ReactNode {
  const { isConfirmed, isLine, steps } = lineage;
  const oldest = steps.at(-1);
  const who = isViewer(startId) ? openingTexts.you : firstName(startId);
  return (
    <>
      <StoryFilm.Title>
        {isLine && oldest != null
          ? generationCountText(oldest.depth + 1, who, personOf(oldest.id).name)
          : writtenCountText(steps.length)}
      </StoryFilm.Title>
      <StoryFilm.InkList
        inks={steps.map(({ handwriting, id }) => ({
          description: personOf(id).name,
          key: id,
          pictures: handwriting.inks,
        }))}
      />
      {isConfirmed ? <StoryFilm.Note>{lineageTexts.confirmed}</StoryFilm.Note> : null}
      {oldest == null ? null : (
        <StoryFilm.Action
          look={StoryActionLook.PLAIN}
          onPress={() => pageAction('openAbsence')(oldest.id)}
        >
          {absenceQuestion(firstName(oldest.id))}
        </StoryFilm.Action>
      )}
    </>
  );
}

export function LineageStart({ lineage, ownerName }: LineageStartProps): ReactNode {
  return (
    <>
      <StoryFilm.Title>{lineageLabel(ownerName)}</StoryFilm.Title>
      <StoryFilm.Kinship>{writtenCountText(lineage.steps.length)}</StoryFilm.Kinship>
      <StoryFilm.Note>{lineageTexts.introduction}</StoryFilm.Note>
    </>
  );
}

export function LineageStepPage({ startId, step }: LineageStepProps): ReactNode {
  const { childId, depth, handwriting, id } = step;
  const { document, inks, sentence, strip } = handwriting;
  const { name } = personOf(id);
  const isImagined = shownPortrait(id)?.kind === PortraitKind.IMAGINED;
  const photo = isImagined ? null : photoAddress(id);
  const kinshipTexts = [
    kinshipText(startId, id) ?? [],
    depth === 1 ? [] : parentText(isFemale(id), firstName(childId)),
  ].flat();
  return (
    <>
      <StoryFilm.Year>{document.year}</StoryFilm.Year>
      {photo == null ? null : <StoryFilm.Photo address={photo} description={photoText(name)} />}
      <StoryFilm.Ink description={inkDescription(name)} pictures={inks} />
      <StoryFilm.Title>{name}</StoryFilm.Title>
      <StoryFilm.Kinship>{kinshipTexts.join(', ')}</StoryFilm.Kinship>
      {sentence == null ? null : <StoryFilm.Note>{sentence}</StoryFilm.Note>}
      <StoryFilm.Paper>
        <PaperStrip
          description={stripDescription(name)}
          label={openPaperText(document.title)}
          look={PaperStripLook.FILM}
          note={document.title}
          onPress={() => pageAction('openDocument')(document.id, { personId: id })}
          picture={strip}
        />
      </StoryFilm.Paper>
    </>
  );
}

type LineageEndProps = { lineage: Lineage; startId: string };

type LineageStartProps = { lineage: Lineage; ownerName: string | null };

type LineageStepProps = { startId: string; step: LineageStep };
