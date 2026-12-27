import { TripType } from '../database/enums';

export interface DateMatrixRoute {
  horizonStartMonths: number;
  horizonEndMonths: number;
  departureIntervalDays: number;
  minTripDuration: number;
  maxTripDuration: number;
  durationStepDays: number;
  tripType: TripType;
}

export interface DateCombination {
  departureDate: string;
  returnDate: string | null;
}

export interface CappedRoute {
  routeId: string;
  priority: number;
  combinations: DateCombination[];
}

export interface CappedRouteSelection extends CappedRoute {
  selected: DateCombination[];
}

export function calendarDate(now: Date, timeZone: string): string {
  const parts = zonedParts(now, timeZone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function currentSlot(
  now: Date,
  timeZone: string,
): { slotDate: string; slotHour: string } {
  const parts = zonedParts(now, timeZone);
  return {
    slotDate: `${parts.year}-${parts.month}-${parts.day}`,
    slotHour: parts.hour,
  };
}

export function addDays(isoDate: string, days: number): string {
  const date = utcDate(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return formatUtcDate(date);
}

export function addMonths(isoDate: string, months: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const firstOfTarget = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(
      firstOfTarget.getUTCFullYear(),
      firstOfTarget.getUTCMonth() + 1,
      0,
    ),
  ).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return formatUtcDate(
    new Date(
      Date.UTC(
        firstOfTarget.getUTCFullYear(),
        firstOfTarget.getUTCMonth(),
        clampedDay,
      ),
    ),
  );
}

export function durationSamples(
  min: number,
  max: number,
  step: number,
): number[] {
  if (step <= 0 || min <= 0 || max < min) {
    throw new Error('Invalid trip duration settings');
  }
  const samples: number[] = [];
  for (let duration = min; duration <= max; duration += step) {
    samples.push(duration);
  }
  if (samples[samples.length - 1] !== max) {
    samples.push(max);
  }
  return samples;
}

export function generateDateCombinations(
  route: DateMatrixRoute,
  now: Date,
  timeZone: string,
): DateCombination[] {
  const today = calendarDate(now, timeZone);
  const windowStart = addMonths(today, route.horizonStartMonths);
  const windowEnd = addMonths(today, route.horizonEndMonths);
  const departures: string[] = [];
  for (
    let cursor = windowStart;
    cursor <= windowEnd;
    cursor = addDays(cursor, route.departureIntervalDays)
  ) {
    departures.push(cursor);
  }

  const combinations: DateCombination[] = [];
  for (const departureDate of departures) {
    switch (route.tripType) {
      case 'one_way':
        combinations.push({ departureDate, returnDate: null });
        break;
      case 'round_trip':
        for (const duration of durationSamples(
          route.minTripDuration,
          route.maxTripDuration,
          route.durationStepDays,
        )) {
          combinations.push({
            departureDate,
            returnDate: addDays(departureDate, duration),
          });
        }
        break;
      default: {
        const exhaustive: never = route.tripType;
        throw new Error(`Unsupported trip type ${String(exhaustive)}`);
      }
    }
  }
  return combinations;
}

export function applySearchCap(
  routes: CappedRoute[],
  maxSearches: number,
): CappedRouteSelection[] {
  const ordered = [...routes].sort((left, right) => {
    if (right.priority !== left.priority) {
      return right.priority - left.priority;
    }
    return left.routeId.localeCompare(right.routeId);
  });

  let remaining = Math.max(0, maxSearches);
  return ordered.map((route) => {
    const sorted = [...route.combinations].sort((left, right) => {
      const byDeparture = left.departureDate.localeCompare(right.departureDate);
      if (byDeparture !== 0) {
        return byDeparture;
      }
      return (left.returnDate ?? '').localeCompare(right.returnDate ?? '');
    });
    const selected = sorted.slice(0, remaining);
    remaining -= selected.length;
    return { ...route, selected };
  });
}

export function buildFlightSearchJobId(input: {
  routeId: string;
  departureDate: string;
  returnDate: string | null;
  slotDate: string;
  slotHour: string;
}): string {
  const returnPart = input.returnDate ?? 'oneway';
  return [
    'search',
    input.routeId,
    input.departureDate,
    returnPart,
    input.slotDate,
    input.slotHour,
  ].join('_');
}

function zonedParts(
  now: Date,
  timeZone: string,
): { year: string; month: string; day: string; hour: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hour = read('hour').padStart(2, '0');
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: hour === '24' ? '00' : hour,
  };
}

function utcDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
