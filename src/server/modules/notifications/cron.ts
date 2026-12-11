import * as notificationsService from './service';

export async function autoDeleteOldNotifications() {
  return notificationsService.deleteNotificationsOlderThan24Hours();
}
