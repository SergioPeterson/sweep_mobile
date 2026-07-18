export type MessageActorRole = 'customer' | 'cleaner' | 'admin';

const quickReplies: Record<MessageActorRole, string[]> = {
  customer: [
    'See you tomorrow!',
    'Key is under the mat',
    'Please focus on the bathrooms',
    'Please focus on the kitchen',
  ],
  cleaner: [
    "I'm on my way",
    "I've arrived",
    'The door is locked - can you help?',
    'All done!',
  ],
  admin: [],
};

export function getMessageQuickReplies(role: MessageActorRole): string[] {
  return quickReplies[role];
}

export function appendMessageQuickReply(current: string, reply: string): string {
  return current.trim().length > 0 ? `${current.trimEnd()}\n${reply}` : reply;
}

export function isOwnBookingMessage(
  role: MessageActorRole,
  counterpartId: string,
  senderId: string,
): boolean {
  return role !== 'admin' && senderId !== counterpartId;
}
