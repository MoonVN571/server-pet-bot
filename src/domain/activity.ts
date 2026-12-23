export type ActivityType =
  | 'born' | 'feed' | 'stroke' | 'chat' | 'coax' | 'gate' | 'item' | 'rename' | 'daily' | 'remind' | 'evolved' | 'event'
  | 'streak' | 'milestone' | 'anniversary' | 'play' | 'species' | 'luckyMoney' | 'dice'
  | 'depart' | 'packed' | 'welcome';

/** One line in the diary of a couple. It only holds what someone did with the pet. */
export interface Activity {
  coupleId: string;
  userId: string;
  type: ActivityType;
  at: number;
  /** Chats are summed up per day; everything else counts 1. */
  count: number;
  xp: number;
  /** A gate part, an item, a stage, a place or a number of days or months, depending on the type. */
  detail?: string;
}

export interface PersonSummary {
  userId: string;
  care: number;
  xp: number;
  caredToday: boolean;
}

const isCare = ({ type }: Activity) => type === 'feed' || type === 'stroke';

export function summarize(userIds: readonly string[], week: readonly Activity[], startOfToday: number): PersonSummary[] {
  return userIds.map((userId) => {
    const own = week.filter((activity) => activity.userId === userId);
    return {
      userId,
      care: own.filter(isCare).length,
      xp: own.reduce((sum, activity) => sum + activity.xp, 0),
      caredToday: own.some((activity) => isCare(activity) && activity.at >= startOfToday),
    };
  });
}
