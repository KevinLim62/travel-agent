export function buildGoogleFlightsSearchUrl(input: {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  currency: string;
}): string {
  const query = input.returnDate
    ? `Flights to ${input.destination} from ${input.origin} on ${input.departureDate} through ${input.returnDate}`
    : `One way flights to ${input.destination} from ${input.origin} on ${input.departureDate}`;
  const url = new URL('https://www.google.com/travel/flights');
  url.searchParams.set('q', query);
  url.searchParams.set('curr', input.currency);
  return url.toString();
}
