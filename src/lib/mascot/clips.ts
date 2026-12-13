/**
 * The mascot clips: which loop plays where, and which festival takes over
 * when. Static files only — public/mascot/ is built by
 * scripts/build-mascot-clips.mjs from manifest.json, and nothing here runs
 * on the server: MascotClip picks on the device after mount.
 *
 * Rules:
 * - Each spot has its own pool (manifest `spots`); a random one plays,
 *   never the same one twice in a row on this device (localStorage).
 * - While a festival's window is on (IST) and it has media, it takes over
 *   every spot. Window = 3 days before to 3 days after the date, except
 *   Christmas (16–26 Dec) and New Year (29 Dec – 2 Jan), set by hand below.
 * - Overlapping windows: a major festival beats a minor one, then the date
 *   closest to today wins.
 * - Major festivals get video clips; minor ones get still pictures
 *   (manifest kind "images", shown as a slow cross-fade). A festival with
 *   no entry in the manifest yet simply doesn't show — attach one by adding
 *   a manifest entry with `festival: "<key>"` and re-running the script.
 */
import manifest from "./manifest.json";

export type MascotSpot = "home" | "about" | "orders-empty" | "tracking" | "popups";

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

/** The festival on now (IST) that has media, if any — majors first, then the nearest date. */
export function activeFestival(now: Date): { festival: Festival; media: MascotMedia[] } | null {
  const today = todayIST(now);
  let best: { festival: Festival; media: MascotMedia[]; distance: number } | null = null;
  for (const festival of FESTIVALS) {
    const date = dayNumber(festival.date);
    const from = festival.from ? dayNumber(festival.from) : date - WINDOW_DAYS;
    const to = festival.to ? dayNumber(festival.to) : date + WINDOW_DAYS;
    if (today < from || today > to) continue;
    const media = MASCOT_MEDIA.filter((_, i) => ENTRIES[i].festival === festival.key);
    if (media.length === 0) continue;
    const distance = Math.abs(today - date);
    if (
      !best ||
      (festival.major && !best.festival.major) ||
      (festival.major === best.festival.major && distance < best.distance)
    ) {
      best = { festival, media, distance };
    }
  }
  return best && { festival: best.festival, media: best.media };
}

/** Everyday pool for a spot (festival media never sits in a pool). */
export function spotPool(spot: MascotSpot): MascotMedia[] {
  return MASCOT_MEDIA.filter((_, i) => ENTRIES[i].spots.includes(spot));
}

/**
 * What a spot shows now: the live festival's media if there is any, else a
 * random one from the spot's pool — never `lastKey` again when there's a
 * choice. Browser-only (random); call it after mount.
 */
export function pickMascot(spot: MascotSpot, now: Date, lastKey: string | null): MascotMedia | null {
  const festive = activeFestival(now);
  const pool = festive ? festive.media : spotPool(spot);
  if (pool.length === 0) return null;
  const choices = pool.length > 1 ? pool.filter((m) => m.key !== lastKey) : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}
