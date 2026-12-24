import { Badge } from '../common/Badge';
import {
  ATTENDANCE_STATUS_TONES,
  EVENT_STATUS_TONES,
  REGISTRATION_STATUS_TONES,
} from '../../utils/eventConstants';

export function EventStatusBadge({ status }) {
  return <Badge tone={EVENT_STATUS_TONES[status] || 'neutral'}>{status}</Badge>;
}

export function RegistrationStatusBadge({ status }) {
  return <Badge tone={REGISTRATION_STATUS_TONES[status] || 'neutral'}>{status}</Badge>;
}

export function AttendanceStatusBadge({ status }) {
  return <Badge tone={ATTENDANCE_STATUS_TONES[status] || 'neutral'}>{status}</Badge>;
}
