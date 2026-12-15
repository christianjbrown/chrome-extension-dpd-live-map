// The time of day in the UK, which is where every DPD time is from.
export interface Clock {
  // The time now as 14:05, or that many minutes from now.
  timeIn(minutes: number): string;
}

const MS_PER_MINUTE = 60_000;

export class UkClock implements Clock {
  private readonly format: Intl.DateTimeFormat;

  constructor(
    private readonly now: () => number,
    locale: string,
    timeZone: string,
  ) {
    this.format = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    });
  }

  timeIn(minutes: number): string {
    return this.format.format(this.now() + minutes * MS_PER_MINUTE);
  }
}
