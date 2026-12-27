import {
  parseDatabaseSslFlag,
  postgresUrlWithSsl,
} from './postgres-connection';

describe('postgresUrlWithSsl', () => {
  it('leaves local URLs unchanged when SSL is not requested', () => {
    const url = 'postgres://travel:travel@localhost:5432/travel';
    expect(postgresUrlWithSsl(url)).toBe(url);
  });

  it('requires SSL for remote hosts when sslmode is missing', () => {
    expect(
      postgresUrlWithSsl('postgresql://travel:travel@db.internal:5432/travel'),
    ).toBe(
      'postgresql://travel:travel@db.internal:5432/travel?sslmode=require',
    );
  });

  it('keeps an explicit sslmode from the connection string', () => {
    const url =
      'postgresql://travel:travel@db.internal:5432/travel?sslmode=verify-full';
    expect(postgresUrlWithSsl(url)).toBe(url);
  });

  it('honors DATABASE_SSL overrides', () => {
    expect(
      postgresUrlWithSsl(
        'postgres://travel:travel@localhost:5432/travel',
        true,
      ),
    ).toBe('postgres://travel:travel@localhost:5432/travel?sslmode=require');
    expect(
      postgresUrlWithSsl(
        'postgresql://travel:travel@db.internal:5432/travel?sslmode=require',
        false,
      ),
    ).toBe(
      'postgresql://travel:travel@db.internal:5432/travel?sslmode=disable',
    );
  });
});

describe('parseDatabaseSslFlag', () => {
  it('parses optional true and false values', () => {
    expect(parseDatabaseSslFlag(undefined)).toBeUndefined();
    expect(parseDatabaseSslFlag('')).toBeUndefined();
    expect(parseDatabaseSslFlag('true')).toBe(true);
    expect(parseDatabaseSslFlag('false')).toBe(false);
  });
});
