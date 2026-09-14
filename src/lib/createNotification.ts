import { supabase } from '../integrations/supabase/client';

export type NotificationType =
  | 'friend_request'
  | 'friend_accepted'
  | 'friend_rejected'
  | 'message'
  | 'system';

export async function createNotification(params: {
  recipientId: string;
  type: NotificationType;
  title: string;
  body?: string;
  entityType?: string;
  entityId?: string;
}) {
  const { data, error } = await supabase.rpc('create_notification' as never, {
    p_recipient_id: params.recipientId,
    p_type: params.type,
    p_title: params.title,
    p_body: params.body ?? null,
    p_entity_type: params.entityType ?? null,
    p_entity_id: params.entityId ?? null,
  } as never);

  if (error) throw error;
  return data as string;
}
