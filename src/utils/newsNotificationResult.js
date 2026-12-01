import { toast } from "react-toastify";

export function showNewsNotificationResult(notification, action) {
  const prefix = `News ${action}.`;
  if (!notification) { toast.success(`${prefix} Successfully saved.`); return; }
  const sent = Number(notification.sent) || 0;
  const failed = Number(notification.failed) || 0;
  const history = notification.historySaved === true ? " History saved." : notification.historySaved === false ? " Notification history was not saved." : "";
  if (notification.skipped) {
    toast.warning(`${prefix} Push notification skipped.${history}`);
  } else if (notification.success === false || failed > 0 || notification.historySaved === false) {
    toast.warning(`${prefix} Push requests accepted: ${sent}; failed: ${failed}.${history}`);
  } else {
    toast.success(`${prefix} Push requests accepted: ${sent}.${history}`);
  }
}
