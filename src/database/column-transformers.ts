export const numericTransformer = {
  to: (value: number | null): number | null => value,
  from: (value: string | null): number | null =>
    value === null ? null : Number(value),
};

export const dateTransformer = {
  to: (value: string | null): string | null => value,
  from: (value: string | Date | null): string | null => {
    if (value === null) {
      return null;
    }
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    return value.slice(0, 10);
  },
};
