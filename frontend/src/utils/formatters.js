import api from '../services/api';

export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatShortDate = (dateOrString) => {
  if (!dateOrString) return '';
  const date = dateOrString instanceof Date ? dateOrString : new Date(dateOrString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
};

export const formatExpectedDate = (dateOrString) => {
  if (!dateOrString) return 'N/A';
  const date = dateOrString instanceof Date ? dateOrString : new Date(dateOrString);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const addDaysToDate = (dateOrString, days) => {
  const base = dateOrString ? new Date(dateOrString) : new Date();
  const valid = Number.isNaN(base.getTime()) ? new Date() : base;
  const result = new Date(valid.getTime());
  result.setDate(result.getDate() + days);
  return result;
};

const toStartOfDay = (dateOrString) => {
  const d = dateOrString ? new Date(dateOrString) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  return new Date(valid.getFullYear(), valid.getMonth(), valid.getDate());
};

const maxDate = (a, b) => (a.getTime() >= b.getTime() ? a : b);
const minDate = (a, b) => (a.getTime() <= b.getTime() ? a : b);
const clampDate = (val, minVal, maxVal) => minDate(maxDate(val, minVal), maxVal);

const buildChronologicalSteps = (baseDate, currentIdx, idealOffsets, stepGaps, today, finalCompletedDate = null) => {
  const dates = [];
  const total = idealOffsets.length;
  for (let i = 0; i < total; i += 1) {
    if (i === 0) {
      dates.push(minDate(baseDate, today));
      continue;
    }
    const prev = dates[i - 1];
    const ideal = addDaysToDate(baseDate, idealOffsets[i]);

    if (i <= currentIdx) {
      // Completed step: never before previous step, never in the future
      const cap = finalCompletedDate ? minDate(finalCompletedDate, today) : today;
      if (i === total - 1 && finalCompletedDate) {
        dates.push(maxDate(prev, cap));
      } else {
        dates.push(clampDate(ideal, prev, cap));
      }
    } else {
      // Upcoming expected step: never in the past, strictly chronological
      const minUpcoming =
        i === currentIdx + 1
          ? maxDate(today, addDaysToDate(prev, stepGaps[i]))
          : addDaysToDate(prev, stepGaps[i]);
      dates.push(maxDate(ideal, minUpcoming));
    }
  }
  return dates;
};

export const getOrderTimelineDates = (order) => {
  if (!order) return null;
  const today = toStartOfDay(new Date());
  const statusUpper = (order.orderStatus || 'ORDERED').toUpperCase();
  const isExpress = (order.deliveryOption || '').toUpperCase().includes('EXPRESS');

  const isReturnFlow = statusUpper.startsWith('RETURN');
  const isReplaceFlow = statusUpper.startsWith('REPLACE');

  const ORDER_KEYS = ['ORDERED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const RETURN_KEYS = ['RETURN_REQUESTED', 'RETURN_PICKUP_SCHEDULED', 'RETURN_PICKED_UP', 'RETURNED'];
  const REPLACE_KEYS = ['REPLACEMENT_REQUESTED', 'REPLACEMENT_APPROVED', 'REPLACEMENT_SHIPPED', 'REPLACED'];

  const orderStepIdx = isReturnFlow || isReplaceFlow
    ? 3
    : Math.max(0, ORDER_KEYS.indexOf(statusUpper));
  const returnStepIdx = Math.max(0, RETURN_KEYS.indexOf(statusUpper));
  const replaceStepIdx = Math.max(0, REPLACE_KEYS.indexOf(statusUpper));

  const orderedBase = toStartOfDay(order.createdAt || today);
  const actualDelivered = orderStepIdx >= 3
    ? clampDate(toStartOfDay(order.deliveredAt || today), orderedBase, today)
    : null;

  const orderIdealOffsets = isExpress ? [0, 1, 2, 2] : [0, 1, 3, 4];
  const orderStepGaps = isExpress ? [0, 1, 1, 0] : [0, 1, 2, 1];
  const orderStepDates = buildChronologicalSteps(
    orderedBase,
    orderStepIdx,
    orderIdealOffsets,
    orderStepGaps,
    today,
    actualDelivered
  );
  const expectedDeliveryDate = orderStepDates[3];

  // Return & Replacement base can never be before delivery date or after today
  const rawPostBase = toStartOfDay(order.deliveredAt || order.updatedAt || order.createdAt || today);
  const postDeliveryBase = clampDate(rawPostBase, expectedDeliveryDate, today);

  const actualReturnDone = statusUpper === 'RETURNED'
    ? clampDate(toStartOfDay(order.updatedAt || today), postDeliveryBase, today)
    : null;
  const returnStepDates = buildChronologicalSteps(
    postDeliveryBase,
    isReturnFlow ? returnStepIdx : -1,
    [0, 1, 2, 4],
    [0, 1, 1, 2],
    today,
    actualReturnDone
  );

  const actualReplaceDone = statusUpper === 'REPLACED'
    ? clampDate(toStartOfDay(order.updatedAt || today), postDeliveryBase, today)
    : null;
  const replaceStepDates = buildChronologicalSteps(
    postDeliveryBase,
    isReplaceFlow ? replaceStepIdx : -1,
    [0, 1, 2, 4],
    [0, 1, 1, 2],
    today,
    actualReplaceDone
  );

  return {
    isExpress,
    orderStepDates,
    expectedDeliveryDate,
    returnStepDates,
    expectedPickupDate: returnStepDates[2],
    expectedRefundDate: returnStepDates[3],
    replaceStepDates,
    expectedReplaceDate: replaceStepDates[3],
  };
};

export const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getStatusBadgeStyle = (status) => {
  const s = (status || '').toUpperCase();
  switch (s) {
    case 'DELIVERED':
    case 'PAID':
    case 'SUCCESS':
    case 'REPLACED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'SHIPPED':
    case 'OUT_FOR_DELIVERY':
      return 'bg-playx-ice text-playx-primary border-playx-pale';
    case 'ORDERED':
    case 'PENDING':
    case 'CREATED':
    case 'RETURN_REQUESTED':
    case 'REPLACEMENT_REQUESTED':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'CANCELLED':
    case 'FAILED':
    case 'RETURNED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

export const downloadOrderInvoicePdf = async (orderId, orderNumber) => {
  const res = await api.get(`/orders/${orderId}/invoice`, { responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `PlayX-Invoice-${orderNumber || `PLX-${orderId}`}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
