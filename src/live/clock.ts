// The time of day in the UK, which is where every DPD time is from.
export interface Clock {
  // The time now as 14:05, or that many minutes from now.
  timeIn(minutes: number): string;
}

export interface TimeFormat {
  format(moment: number): string;
}

const MS_PER_MINUTE = 60_000;

export function clockFormat(locale: string, timeZone: string): TimeFormat {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

export class FormattedClock implements Clock {
  constructor(
    private readonly now: () => number,
    private readonly times: TimeFormat,
  ) {}

  timeIn(minutes: number): string {
    return this.times.format(this.now() + minutes * MS_PER_MINUTE);
  }
}
