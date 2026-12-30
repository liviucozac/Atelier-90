export type Lang = "en" | "ro";
export type Say = Record<Lang, string>;

/** What a step can do on the page. Every selector means the first visible element that matches. */
export type Hands = {
  wait: (ms: number) => Promise<void>;
  /** waits for an element to appear */
  find: (sel: string, ms?: number) => Promise<HTMLElement | undefined>;
  press: (sel: string, ms?: number) => Promise<void>;
  type: (sel: string, text: string) => Promise<void>;
  /** moves a range input to a value */
  slide: (sel: string, to: number, ms?: number) => Promise<void>;
  /** 0 is night, 1 is day */
  light: (to: number, ms?: number) => Promise<void>;
  phone: () => boolean;
};

export type Step = {
  /** the page, without the language */
  at: string;
  /** how to get there: a link to press, or a few moves */
  via?: string | ((h: Hands) => Promise<void>);
  /** the lit parts. The page scrolls to the last one. If two overlap, the first one is on top. */
  show: string[];
  /** other parts on a phone */
  phone?: string[];
  /** on a phone: a bar or picture that stays at the top, so the lit part stops below it */
  under?: string;
  /** a corner for the text card on wide screens, when the best spot is not next to a lit part: top or bottom, left or right */
  corner?: "tl" | "tr" | "bl" | "br";
  /** on a phone the card is at the bottom; this moves it to the top */
  high?: boolean;
  title: Say;
  text: Say;
  /** also in the short version, on the portfolio */
  short?: boolean;
  /** before the text appears */
  setup?: (h: Hands) => Promise<void>;
  /** while the visitor reads */
  play?: (h: Hands) => Promise<void>;
};

export type Plan = {
  id: string;
  /** up to this width, in pixels, the site shows everything in one column */
  oneColumn: number;
  hello: { title: Say; text: Say }; bye: Say; contact: Say; steps: Step[] };
