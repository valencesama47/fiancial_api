export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amountCents: number;
  paidBy: string;
  // Equal split between these members.
  participants: string[];
  createdBy: string;
  createdAt: Date;
}
