/**
 * The mascot clips: which loop plays where, and which festival takes over
 * when. Static files only — public/mascot/ is built by
 * scripts/build-mascot-clips.mjs from manifest.json, and nothing here runs
 * on the server: MascotClip picks on the device after mount.
 *
 * Rules:
 * - Each spot has its own pool (manifest `spots`). A tile plays a
 *   playlist, not one clip forever: each video loops 2–3 times, a picture
 *   set shows each picture once, then it cross-fades to the next item.
 *   Shuffled, never the same item twice in a row, and the first one is
 *   never the one this device saw last at that spot (localStorage).
 * - While a festival's window is on (IST) and it has media, every spot
 *   MIXES it in: all of the festival's entries (every manifest entry whose
 *   `festival` is its key — there can be several) alternate with the
 *   spot's everyday pool, festive first, so about every other item is
 *   festive. Window = 3 days before to 3 days after the date, except
 *   Christmas (16–26 Dec) and New Year (29 Dec – 2 Jan), set by hand below.
 * - Overlapping windows: every festival that's on joins the festive half,
 *   ranked major before minor, then the date closest to today; the top one
 *   leads (the playlist's first festive item is from it).
 * - Major festivals get video clips; minor ones get still pictures
 *   (manifest kind "images", shown as a slow cross-fade). A festival with
 *   no entry in the manifest yet simply doesn't show — attach one by adding
 *   a manifest entry with `festival: "<key>"` and re-running the script.
 */
import manifest from "./manifest.json";

export type MascotSpot = "home" | "about" | "orders-empty" | "tracking" | "popups" | MascotMoment;

/**
 * Pop-ups with a clip of their own: a milestone unlocked, an offer applied,
 * the WhatsApp card, the "Finish your profile" nudge. The clip says what
 * just happened, so festivals are never mixed in here.
 */
export type MascotMoment = "milestone" | "offer" | "whatsapp" | "profile";
const MOMENTS: ReadonlySet<MascotSpot> = new Set<MascotSpot>(["milestone", "offer", "whatsapp", "profile"]);

export type MascotMedia =
  | { key: string; kind: "video"; src: string; poster: string }
  | { key: string; kind: "images"; images: string[] };

type ManifestEntry = {
  key: string;
  kind: string;
  spots: string[];
  festival?: string;
  sources?: string[];
};

const BASE = "/mascot";

function toMedia(entry: ManifestEntry): MascotMedia {
  if (entry.kind === "images") {
    return {
      key: entry.key,
      kind: "images",
      images: (entry.sources ?? []).map((_, i) => `${BASE}/${entry.key}-${i + 1}.webp`),
    };
  }
  return { key: entry.key, kind: "video", src: `${BASE}/${entry.key}.mp4`, poster: `${BASE}/${entry.key}.webp` };
}

const ENTRIES = (manifest.clips as ManifestEntry[]).filter((e) => e.kind !== "images" || (e.sources?.length ?? 0) > 0);

export const MASCOT_MEDIA: MascotMedia[] = ENTRIES.map(toMedia);

/**
 * The festival calendar (Andhra Pradesh dates; `approx` ones follow the
 * moon and can move a day — check them nearer the time). Copied from the
 * dates research of 13 Dec 2026. Good Friday and Muharram (Ashura) are left
 * out on purpose — mourning days, never a festive clip. Major / minor is the
 * owner's list (13 Dec 2026); anything not marked major is a picture
 * slideshow.
 * `from` / `to` override the ±3-day window.
 */
export type Festival = {
  key: string;
  name: string;
  /** "YYYY-MM-DD", IST. */
  date: string;
  /** Major = gets a video clip; minor = still pictures. */
  major: boolean;
  approx?: boolean;
  from?: string;
  to?: string;
};

export const FESTIVALS: Festival[] = [
  { key: "mukkoti-ekadasi", name: "Mukkoti (Vaikuntha) Ekadasi", date: "2026-12-20", major: false },
  { key: "christmas", name: "Christmas", date: "2026-12-25", major: true, from: "2026-12-16", to: "2026-12-26" },
  { key: "new-year", name: "New Year", date: "2027-01-01", major: true, from: "2026-12-29", to: "2027-01-02" },
  { key: "epiphany", name: "Epiphany", date: "2027-01-06", major: false },
  { key: "bhogi", name: "Bhogi", date: "2027-01-14", major: true },
  { key: "lohri", name: "Lohri", date: "2027-01-14", major: false },
  { key: "makar-sankranti", name: "Makar Sankranti / Pongal", date: "2027-01-15", major: true },
  { key: "guru-gobind-singh-jayanti", name: "Guru Gobind Singh Jayanti", date: "2027-01-15", major: true },
  { key: "kanuma", name: "Kanuma", date: "2027-01-16", major: true },
  { key: "shab-e-barat", name: "Shab-e-Barat", date: "2027-01-24", major: false, approx: true },
  { key: "republic-day", name: "Republic Day", date: "2027-01-26", major: true },
  { key: "ramzan-start", name: "Ramzan begins", date: "2027-02-09", major: true, approx: true },
  { key: "valentines-day", name: "Valentine's Day", date: "2027-02-14", major: true },
  { key: "maha-shivaratri", name: "Maha Shivaratri", date: "2027-03-06", major: true },
  { key: "eid-ul-fitr", name: "Eid ul-Fitr (Ramzan)", date: "2027-03-10", major: true, approx: true },
  { key: "palm-sunday", name: "Palm Sunday", date: "2027-03-21", major: false },
  { key: "holi", name: "Holi", date: "2027-03-22", major: true },
  { key: "hola-mohalla", name: "Hola Mohalla", date: "2027-03-23", major: false },
  // Good Friday (26 Mar 2027) deliberately not listed.
  { key: "easter", name: "Easter", date: "2027-03-28", major: true },
  { key: "ugadi", name: "Ugadi", date: "2027-04-07", major: true },
  { key: "vaisakhi", name: "Vaisakhi", date: "2027-04-14", major: true },
  { key: "sri-rama-navami", name: "Sri Rama Navami", date: "2027-04-15", major: true },
  { key: "mahavir-jayanti", name: "Mahavir Jayanti", date: "2027-04-19", major: false },
  { key: "hanuman-jayanti", name: "Hanuman Jayanti (North India)", date: "2027-04-20", major: false },
  { key: "akshaya-tritiya", name: "Akshaya Tritiya", date: "2027-05-09", major: false },
  { key: "pentecost", name: "Pentecost", date: "2027-05-16", major: false },
  { key: "bakrid", name: "Bakrid (Eid al-Adha)", date: "2027-05-17", major: true, approx: true },
  { key: "hanuman-jayanti-telugu", name: "Hanuman Jayanti (Telugu)", date: "2027-05-31", major: true },
  { key: "islamic-new-year", name: "Islamic New Year", date: "2027-06-07", major: true, approx: true },
  // Muharram / Ashura (~16 Jun 2027) deliberately not listed.
  { key: "ratha-yatra", name: "Ratha Yatra", date: "2027-07-05", major: false },
  { key: "friendship-day", name: "Friendship Day", date: "2027-08-01", major: false },
  { key: "varalakshmi-vratham", name: "Varalakshmi Vratham", date: "2027-08-13", major: false },
  { key: "independence-day", name: "Independence Day", date: "2027-08-15", major: true },
  { key: "milad-un-nabi", name: "Milad-un-Nabi", date: "2027-08-15", major: true, approx: true },
  { key: "raksha-bandhan", name: "Raksha Bandhan", date: "2027-08-17", major: true },
  { key: "krishna-janmashtami", name: "Krishna Janmashtami", date: "2027-08-24", major: true },
  { key: "vinayaka-chavithi", name: "Vinayaka Chavithi", date: "2027-09-04", major: true },
  { key: "teachers-day", name: "Teachers' Day", date: "2027-09-05", major: false },
  { key: "onam", name: "Onam", date: "2027-09-12", major: true },
  { key: "bathukamma", name: "Bathukamma begins", date: "2027-09-29", major: false },
  { key: "navratri", name: "Navratri begins", date: "2027-09-30", major: false },
  { key: "gandhi-jayanti", name: "Gandhi Jayanti", date: "2027-10-02", major: false },
  { key: "dussehra", name: "Dussehra (Vijayadashami)", date: "2027-10-09", major: true },
  { key: "naraka-chaturdashi", name: "Naraka Chaturdashi", date: "2027-10-28", major: false },
  { key: "diwali", name: "Diwali", date: "2027-10-29", major: true },
  { key: "bhai-dooj", name: "Bhai Dooj", date: "2027-10-31", major: false },
  { key: "childrens-day", name: "Children's Day", date: "2027-11-14", major: false },
  { key: "karthika-pournami", name: "Karthika Pournami", date: "2027-11-14", major: false },
  { key: "guru-nanak-jayanti", name: "Guru Nanak Jayanti", date: "2027-11-14", major: true },
  { key: "advent-sunday", name: "First Sunday of Advent", date: "2027-11-28", major: false },
  { key: "christmas", name: "Christmas", date: "2027-12-25", major: true, from: "2027-12-16", to: "2027-12-26" },
  { key: "new-year", name: "New Year", date: "2028-01-01", major: true, from: "2027-12-29", to: "2028-01-02" },
  { key: "mukkoti-ekadasi", name: "Mukkoti (Vaikuntha) Ekadasi", date: "2028-01-08", major: false },
];

const DAY_MS = 86_400_000;
const WINDOW_DAYS = 3;

/** Whole days since 1970-01-01 for a "YYYY-MM-DD". */
function dayNumber(ymd: string): number {
  return Math.round(Date.parse(`${ymd}T00:00:00Z`) / DAY_MS);
}

/** Today's day number in IST, whatever the device's time zone. */
function todayIST(now: Date): number {
  return Math.floor((now.getTime() + 5.5 * 3_600_000) / DAY_MS);
}

export type LiveFestival = { festival: Festival; media: MascotMedia[] };

/** Every festival on now (IST) that has media — majors first, then the nearest date. */
export function festivalsOn(now: Date): LiveFestival[] {
  const today = todayIST(now);
  const on: (LiveFestival & { distance: number })[] = [];
  for (const festival of FESTIVALS) {
    const date = dayNumber(festival.date);
    const from = festival.from ? dayNumber(festival.from) : date - WINDOW_DAYS;
    const to = festival.to ? dayNumber(festival.to) : date + WINDOW_DAYS;
    if (today < from || today > to) continue;
    const media = MASCOT_MEDIA.filter((_, i) => ENTRIES[i].festival === festival.key);
    if (media.length === 0) continue;
    // The calendar lists a festival once per year; never count one twice.
    if (on.some((f) => f.festival.key === festival.key)) continue;
    on.push({ festival, media, distance: Math.abs(today - date) });
  }
  on.sort((a, b) => Number(b.festival.major) - Number(a.festival.major) || a.distance - b.distance);
  return on.map(({ festival, media }) => ({ festival, media }));
}

/** The leading festival on now (IST) that has media, if any. */
export function activeFestival(now: Date): LiveFestival | null {
  return festivalsOn(now)[0] ?? null;
}

/** Everyday pool for a spot (festival media never sits in a pool). */
export function spotPool(spot: MascotSpot): MascotMedia[] {
  return MASCOT_MEDIA.filter((_, i) => ENTRIES[i].spots.includes(spot) && !ENTRIES[i].festival);
}

type Random = () => number;

function shuffle<T>(items: T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A shuffled bag: every item once, then a fresh shuffle. `draw(avoid)`
 * skips the `avoid` key when anything else is left (no immediate repeats);
 * `prefer` picks from a subset first when it can.
 */
function bag(items: MascotMedia[], random: Random) {
  let queue: MascotMedia[] = [];
  return (avoid: string | null, prefer?: (m: MascotMedia) => boolean): MascotMedia => {
    if (queue.length === 0) queue = shuffle(items, random);
    const ok = (m: MascotMedia) => m.key !== avoid;
    let i = prefer ? queue.findIndex((m) => ok(m) && prefer(m)) : -1;
    if (i < 0) i = queue.findIndex(ok);
    if (i < 0 && items.length > 1) {
      // Only `avoid` is left: start the next round now.
      queue = [...queue, ...shuffle(items, random)];
      i = queue.findIndex(ok);
    }
    return queue.splice(Math.max(i, 0), 1)[0];
  };
}

export type MascotPlaylist = {
  /** How many different items it rotates through (1 = no rotation). */
  size: number;
  /** The festivals mixed in, leading one first. */
  festivals: Festival[];
  next(): MascotMedia;
};

/**
 * What a spot plays now: an endless shuffled playlist of the spot's
 * everyday pool, with the live festivals' media alternating in (festive,
 * everyday, festive, …). Never the same item twice in a row, and the first
 * is never `lastKey` when there's a choice. Browser-only (random); call it
 * after mount. `random` is for tests.
 */
export function mascotPlaylist(
  spot: MascotSpot,
  now: Date,
  lastKey: string | null,
  random: Random = Math.random,
): MascotPlaylist | null {
  const live = MOMENTS.has(spot) ? [] : festivalsOn(now);
  const festive = live.flatMap((f) => f.media).filter((m, i, all) => all.findIndex((o) => o.key === m.key) === i);
  const festiveKeys = new Set(festive.map((m) => m.key));
  const everyday = spotPool(spot).filter((m) => !festiveKeys.has(m.key));
  if (festive.length === 0 && everyday.length === 0) return null;

  const leading = new Set((live[0]?.media ?? []).map((m) => m.key));
  const drawFestive = bag(festive, random);
  const drawEveryday = bag(everyday, random);
  let prev = lastKey;
  let step = 0;
  let ledYet = false;
  // Festive first — unless the only festive item is the one just seen.
  if (festive.length === 1 && festive[0].key === lastKey && everyday.length > 0) step = 1;

  return {
    size: festive.length + everyday.length,
    festivals: live.map((f) => f.festival),
    next() {
      const wantFestive = festive.length > 0 && (everyday.length === 0 || step % 2 === 0);
      step++;
      let media: MascotMedia;
      if (wantFestive) {
        media = drawFestive(prev, ledYet ? undefined : (m) => leading.has(m.key));
        ledYet = true;
      } else {
        media = drawEveryday(prev);
      }
      prev = media.key;
      return media;
    },
  };
}

/**
 * The clock the festival logic uses. Dev-only override for checking a
 * festival week: `?mascotDate=2026-12-24` acts as if today were that date
 * (IST noon) — honoured outside production, or in production only with
 * `mascotDebug` in the URL too. Anything else = the real now.
 */
export function mascotNow(search: string, production: boolean): Date {
  const params = new URLSearchParams(search);
  const ymd = params.get("mascotDate");
  if (ymd && /^\d{4}-\d{2}-\d{2}$/.test(ymd) && (!production || params.has("mascotDebug"))) {
    const date = new Date(`${ymd}T12:00:00+05:30`);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return new Date();
}
