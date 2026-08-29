import { Participant, Prize, RepeatMode } from '../types';

/**
 * Evaluates which participants are eligible for the given prize based on
 * the prize's dynamic Category repeatType, global Repeat Policy, and active Draw Cycle.
 */
export function getEligibleCandidates(
  participants: Participant[],
  prizes: Prize[],
  currentPrize: Prize | undefined,
  repeatMode: RepeatMode = 'STRICT_ONE_WIN_TOTAL',
  currentCycle: number = 1
): Participant[] {
  if (!currentPrize || participants.length === 0) return [];

  const awardedPrizes = prizes.filter(p => p.isAwarded);
  const categoryRepeatType = currentPrize.category?.repeatType;

  return participants.filter(p => {
    // All prizes won by this participant across all history
    const userWins = awardedPrizes.filter(
      pr => pr.winnerId === p.id || (!pr.winnerId && pr.winnerName === p.name && pr.winnerBatch === p.batch)
    );

    // Prizes won specifically in the current cycle
    const userWinsInCycle = userWins.filter(pr => (pr.cycle || 1) === currentCycle);

    // 1. Dynamic Category Rule Evaluation (if prize is linked to a Category)
    if (categoryRepeatType === 'UNLIMITED') {
      return true; // Always eligible
    }

    if (categoryRepeatType === 'ONCE_PER_EVENT') {
      // Cannot win again if already won this specific category ever (or in strict mode, any prize)
      const wonThisCategory = userWins.some(
        pr => pr.categoryId === currentPrize.categoryId || pr.categoryName === currentPrize.categoryName
      );
      if (wonThisCategory) return false;
      if (repeatMode === 'STRICT_ONE_WIN_TOTAL' && userWinsInCycle.length >= 1) return false;
      return true;
    }

    if (categoryRepeatType === 'ONCE_PER_CYCLE') {
      // Cannot win again in this cycle if already won in this cycle
      if (userWinsInCycle.length >= 1) return false;
      return true;
    }

    // 2. Fallback to Legacy / Global RepeatMode if category has no specific repeatType
    if (userWinsInCycle.length >= 1) {
      if (repeatMode === 'UNLIMITED_SPECIAL' && currentPrize.categoryName?.toUpperCase().includes('SPECIAL')) {
        return true;
      }
      return false;
    }

    if (currentPrize.categoryName?.toUpperCase().includes('NORMAL')) {
      const normalWinsInCycle = userWinsInCycle.filter(pr => pr.categoryName?.toUpperCase().includes('NORMAL'));
      return normalWinsInCycle.length === 0;
    }

    switch (repeatMode) {
      case 'STRICT_ONE_WIN_TOTAL':
        return userWinsInCycle.length === 0;
      case 'SEPARATE_CATEGORY_POOLS': {
        const catWinsInCycle = userWinsInCycle.filter(pr => pr.categoryId === currentPrize.categoryId);
        return catWinsInCycle.length === 0;
      }
      case 'UNLIMITED_SPECIAL':
        return true;
      default:
        return userWinsInCycle.length === 0;
    }
  });
}

/**
 * Returns how many total prizes a participant has won across all cycles.
 */
export function getParticipantWinCount(participantId: string, prizes: Prize[]): number {
  return prizes.filter(p => p.isAwarded && p.winnerId === participantId).length;
}

/**
 * Returns all prizes won by a specific participant.
 */
export function getParticipantPrizes(participantId: string, prizes: Prize[]): Prize[] {
  return prizes.filter(p => p.isAwarded && p.winnerId === participantId);
}
