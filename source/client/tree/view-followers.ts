const followers = new Set<ViewFollower>();

export function followView(follower: ViewFollower): void {
  followers.add(follower);
}

export function tellViewMoved(shouldAnimate: boolean): void {
  for (const follower of followers) {
    follower(shouldAnimate);
  }
}

type ViewFollower = (shouldAnimate: boolean) => void;
