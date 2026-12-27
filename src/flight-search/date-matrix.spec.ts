import {
  addMonths,
  applySearchCap,
  durationSamples,
  generateDateCombinations,
} from './date-matrix';

describe('date matrix', () => {
  const timeZone = 'Asia/Kuala_Lumpur';

  it('samples departures inside the horizon and keeps the duration step plus the max', () => {
    const combinations = generateDateCombinations(
      {
        horizonStartMonths: 1,
        horizonEndMonths: 2,
        departureIntervalDays: 14,
        minTripDuration: 7,
        maxTripDuration: 10,
        durationStepDays: 7,
        tripType: 'round_trip',
      },
      new Date('2026-03-01T00:00:00Z'),
      timeZone,
    );

    expect(combinations).toEqual([
      { departureDate: '2026-04-01', returnDate: '2026-04-08' },
      { departureDate: '2026-04-01', returnDate: '2026-04-11' },
      { departureDate: '2026-04-15', returnDate: '2026-04-22' },
      { departureDate: '2026-04-15', returnDate: '2026-04-25' },
      { departureDate: '2026-04-29', returnDate: '2026-05-06' },
      { departureDate: '2026-04-29', returnDate: '2026-05-09' },
    ]);
  });

  it('ignores trip duration for one-way searches', () => {
    const combinations = generateDateCombinations(
      {
        horizonStartMonths: 0,
        horizonEndMonths: 1,
        departureIntervalDays: 30,
        minTripDuration: 7,
        maxTripDuration: 14,
        durationStepDays: 7,
        tripType: 'one_way',
      },
      new Date('2026-12-12T18:00:00Z'),
      timeZone,
    );

    expect(combinations[0]).toEqual({
      departureDate: '2026-12-13',
      returnDate: null,
    });
    expect(
      combinations.every((combination) => combination.returnDate === null),
    ).toBe(true);
  });

  it('clamps month addition to the last valid day', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });

  it('uses a 7-day step from 7 to 14 as 7 and 14 only', () => {
    expect(durationSamples(7, 14, 7)).toEqual([7, 14]);
  });

  it('fills higher-priority routes and nearer dates first, then stops at the cap', () => {
    const selected = applySearchCap(
      [
        {
          routeId: 'a',
          priority: 1,
          combinations: [{ departureDate: '2026-04-01', returnDate: null }],
        },
        {
          routeId: 'b',
          priority: 5,
          combinations: [
            { departureDate: '2026-06-01', returnDate: '2026-06-10' },
            { departureDate: '2026-05-01', returnDate: '2026-05-08' },
          ],
        },
      ],
      2,
    );

    const byId = Object.fromEntries(
      selected.map((route) => [route.routeId, route.selected]),
    );
    expect(byId.b).toEqual([
      { departureDate: '2026-05-01', returnDate: '2026-05-08' },
      { departureDate: '2026-06-01', returnDate: '2026-06-10' },
    ]);
    expect(byId.a).toEqual([]);
  });

  it('selects nothing when the cap is zero', () => {
    const selected = applySearchCap(
      [
        {
          routeId: 'a',
          priority: 1,
          combinations: [{ departureDate: '2026-04-01', returnDate: null }],
        },
      ],
      0,
    );
    expect(selected[0].selected).toEqual([]);
  });
});
