import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export const metadata: Metadata = { title: "Terms of Service · MuteBites" };

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-12">
      <Link href="/" className="inline-flex items-center gap-2.5">
        <BrandLogo className="size-10 rounded-xl" />
        <span className="font-heading text-lg font-bold">MuteBites</span>
      </Link>

      <h1 className="mt-8 font-heading text-headline font-bold">Terms of Service</h1>

      <div className="mt-6 flex flex-col gap-4 leading-relaxed text-muted-foreground">
        <p>
          MuteBites is a food ordering platform for VIT-AP University students, connecting
          students with local partner restaurants.
        </p>
        <p>Payment is cash on delivery only. Orders are handed over at VIT-AP Main Gate.</p>
        <p>
          By using this service you agree to provide accurate contact information and be present
          for pickup at the agreed time.
        </p>
        <p>MuteBites reserves the right to restrict access for repeated no-shows or misuse.</p>
      </div>

      {/* Where a restaurant sent no photos, some covers and a few dishes
          (most of Waffle Pops') are free stock. Neither licence asks for
          credit; this is a courtesy. The photographers weren't recorded when
          the photos were added — a photo under a licence that does need
          credit (CC BY and the like) must be named here. */}
      <h2 className="mt-10 font-heading text-title font-bold">Photo credits</h2>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        Where a partner restaurant had no photos of its own, a few cover and dish photos are free
        stock photos from{" "}
        <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/80">
          Unsplash
        </a>{" "}
        and{" "}
        <a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/80">
          Pexels
        </a>
        , used under their free licences.
      </p>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        Al Madhina Fast Food&apos;s starter photos are from Wikimedia Commons, resized, under the
        Creative Commons licences named:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            Chicken 65: <a href="https://commons.wikimedia.org/wiki/File:Chicken_65_%28Dish%29.jpg" target="_blank" rel="noopener noreferrer" className="underline">Amiyashrivastava</a>, CC BY-SA 3.0
          </li>
          <li>
            Chicken wings (dry): <a href="https://commons.wikimedia.org/wiki/File:Bankrueed_fried_chicken_wings.jpg" target="_blank" rel="noopener noreferrer" className="underline">Vee Satayamas</a>, CC BY 4.0
          </li>
          <li>
            Chicken wings (fry): <a href="https://commons.wikimedia.org/wiki/File:Fried_Chicken_Wings_%2854282490120%29.jpg" target="_blank" rel="noopener noreferrer" className="underline">Choo Yut Shing</a>, CC BY 2.0
          </li>
          <li>
            Chicken wings (liteweight): <a href="https://commons.wikimedia.org/wiki/File:Thai_caramel_wings_with_garlic.jpg" target="_blank" rel="noopener noreferrer" className="underline">T.Tseng</a>, CC BY 2.0
          </li>
          <li>
            Lollipop (fry): <a href="https://commons.wikimedia.org/wiki/File:Chicken_lollipop_in_Goa.jpg" target="_blank" rel="noopener noreferrer" className="underline">Peiling Tan</a>, CC BY 2.0
          </li>
          <li>
            Lollipop (liteweight): <a href="https://commons.wikimedia.org/wiki/File:Chicken_Lollipop_Gulshan.jpg" target="_blank" rel="noopener noreferrer" className="underline">Sablepaw</a>, CC BY-SA 4.0
          </li>
          <li>
            Lollipop (dry): <a href="https://commons.wikimedia.org/wiki/File:Chicken_Lollipop.jpg" target="_blank" rel="noopener noreferrer" className="underline">Ramesh NG</a>, CC BY-SA 2.0
          </li>
          <li>
            Joint (fry): <a href="https://commons.wikimedia.org/wiki/File:Fried_Chicken_Leg_Piece.jpg" target="_blank" rel="noopener noreferrer" className="underline">Dreamsinfotech</a>, CC BY-SA 4.0
          </li>
          <li>
            Joint (dry): <a href="https://commons.wikimedia.org/wiki/File:Chicken_drumsticks_fry.jpg" target="_blank" rel="noopener noreferrer" className="underline">Radhika41</a>, CC BY-SA 4.0
          </li>
          <li>
            Joint (liteweight): <a href="https://commons.wikimedia.org/wiki/File:Coriander_Chicken_Curry_%2815914737625%29.jpg" target="_blank" rel="noopener noreferrer" className="underline">Yummy O Yummy</a>, CC BY 2.0
          </li>
          <li>
            Al-Madhina Special Chicken: <a href="https://commons.wikimedia.org/wiki/File:Chicken_65%2C_Kerala.jpg" target="_blank" rel="noopener noreferrer" className="underline">Vis M</a>, CC BY-SA 4.0
          </li>
          <li>
            Kottimera Chicken: <a href="https://commons.wikimedia.org/wiki/File:Coriander_Fried_Chicken.jpg" target="_blank" rel="noopener noreferrer" className="underline">Saakshi Salgaonker</a>, CC BY-SA 4.0
          </li>
          <li>
            Chicken Roast Fry: <a href="https://commons.wikimedia.org/wiki/File:Crispy_Curry_Leaf_and_Roasted_Garlic_Fried_Chicken_Dish.jpg" target="_blank" rel="noopener noreferrer" className="underline">Compassfoodie</a>, CC BY-SA 4.0
          </li>
      </ul>

      <Link
        href="/"
        className="mt-10 inline-block font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/80"
      >
        ← Back to MuteBites
      </Link>
    </main>
  );
}
