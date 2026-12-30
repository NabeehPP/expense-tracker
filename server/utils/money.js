// Money is split in paise (whole numbers) so the shares always add up to the bill.
// Friends get the share rounded down; any leftover paisa stays with you.
export function splitBill(totalAmount, friendCount) {
  const totalPaise = Math.round(totalAmount * 100);
  const friendPaise = Math.floor(totalPaise / (friendCount + 1));
  return {
    friendShare: friendPaise / 100,
    myShare: (totalPaise - friendPaise * friendCount) / 100,
  };
}
