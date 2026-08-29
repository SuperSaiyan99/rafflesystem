import { Prize, Participant } from '../types';

/**
 * Generates and triggers download of a standardized CSV audit report of all raffle winners.
 */
export function exportWinnersToCsv(prizes: Prize[], participants: Participant[]): void {
  const awarded = prizes.filter(p => p.isAwarded);
  if (awarded.length === 0) {
    alert('No winners have been awarded yet to export.');
    return;
  }

  // Map participant details
  const participantMap = new Map(participants.map(p => [p.id, p]));

  const headers = [
    'Draw Rank',
    'Prize Name',
    'Category',
    'Winner Name',
    'Batch Year',
    'Ticket Number',
    'Department / College',
    'Draw Cycle',
    'Prize ID',
    'Winner ID'
  ];

  const rows = awarded.map((prize, index) => {
    const participant = prize.winnerId ? participantMap.get(prize.winnerId) : undefined;
    const categoryName = prize.category?.name || prize.categoryName || 'Major Prize';
    const ticketNumber = participant?.ticketNumber || 'N/A';
    const department = participant?.department || 'N/A';

    return [
      index + 1,
      `"${(prize.name || '').replace(/"/g, '""')}"`,
      `"${categoryName.replace(/"/g, '""')}"`,
      `"${(prize.winnerName || '').replace(/"/g, '""')}"`,
      `"${(prize.winnerBatch || '').replace(/"/g, '""')}"`,
      `"${ticketNumber.replace(/"/g, '""')}"`,
      `"${department.replace(/"/g, '""')}"`,
      prize.cycle || 1,
      `"${prize.id}"`,
      `"${prize.winnerId || 'N/A'}"`
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  link.setAttribute('href', url);
  link.setAttribute('download', `alumni_raffle_winners_${timestamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
