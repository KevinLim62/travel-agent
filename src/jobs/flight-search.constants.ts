export const FLIGHT_SEARCH_QUEUE = 'flight-search';
export const FLIGHT_SEARCH_JOB = 'flight-search';
export const FLIGHT_SEARCH_BATCH_JOB = 'flight-search-batch';

export type FlightJobName =
  typeof FLIGHT_SEARCH_JOB | typeof FLIGHT_SEARCH_BATCH_JOB;

export function asFlightJobName(name: string): FlightJobName {
  switch (name) {
    case FLIGHT_SEARCH_JOB:
    case FLIGHT_SEARCH_BATCH_JOB:
      return name;
    default:
      throw new Error(`Unknown job ${name}`);
  }
}

function readPositiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const flightSearchWorkerOptions = {
  concurrency: readPositiveInt('SEARCH_WORKER_CONCURRENCY', 3),
  limiter: {
    max: readPositiveInt('SERPAPI_LIMITER_MAX', 5),
    duration: readPositiveInt('SERPAPI_LIMITER_DURATION_MS', 10_000),
  },
};
