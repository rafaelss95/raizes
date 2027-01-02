import type { ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Pressable } from '#source/client/design-system/button';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export function ReviewPicture({ buttons, label, pages, view }: ReviewPictureProps): ReactNode {
  const shownPages = useRender({
    props: {
      'aria-label': label,
      children: pages.map((page) => <Page key={page.address} page={page} />),
      className: 'review-pages',
      'data-view': view,
      role: 'group',
      tabIndex: 0,
    },
  });
  return (
    <div className="review-picture" data-part="picture" data-view={view}>
      {shownPages}
      <div className="review-views">
        {buttons.map((button) => (
          <Pressable className="review-view" key={button.text} onPress={() => button.onPress()}>
            {button.text}
          </Pressable>
        ))}
      </div>
    </div>
  );
}

function Frame({ place }: FrameProps): ReactNode {
  const frame = useStyleProperties<HTMLSpanElement>(place);
  return <span aria-hidden="true" className="review-frame" data-part="frame" ref={frame} />;
}

function Page({ page: { address, frame, look } }: PageProps): ReactNode {
  const holder = useStyleProperties<HTMLDivElement>(look);
  return (
    <div className="review-page" ref={holder}>
      <img alt="" className="review-image" src={address} />
      {frame == null ? null : <Frame place={frame} />}
    </div>
  );
}

type FramePlace = { height: string; left: string; top: string; width: string };

type FrameProps = { place: FramePlace };

type PageLook = { 'aspect-ratio': string; translate: string; width: string };

type PageProps = { page: ReviewPage };

export type ReviewPage = { address: string; frame: FramePlace | null; look: PageLook };

type ReviewPictureProps = {
  buttons: ReadonlyArray<ViewButton>;
  label: string;
  pages: ReadonlyArray<ReviewPage>;
  view: string;
};

type ViewButton = { onPress: () => void; text: string };
