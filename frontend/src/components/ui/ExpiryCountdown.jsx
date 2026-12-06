import { useEffect, useState } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { getExpiryCountdown } from '../../utils/formatters';

export default function ExpiryCountdown({ expiryDate, status }) {
  const [countdown, setCountdown] = useState(() => getExpiryCountdown(expiryDate));

  useEffect(() => {
    setCountdown(getExpiryCountdown(expiryDate));
    const timer = setInterval(() => {
      setCountdown(getExpiryCountdown(expiryDate));
    }, 30000);
    return () => clearInterval(timer);
  }, [expiryDate]);

  if (status === 'Collected' || status === 'Cancelled') {
    return null;
  }

  if (status === 'Expired' || countdown.isExpired) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        <AlertTriangle className="h-3 w-3" />
        Expired
      </span>
    );
  }

  if (countdown.isUrgent) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        <AlertTriangle className="h-3 w-3" />
        Expiring soon: {countdown.label}
      </span>
    );
  }

  if (countdown.isWarning) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <Clock className="h-3 w-3" />
        {countdown.label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      <Clock className="h-3 w-3" />
      {countdown.label}
    </span>
  );
}
