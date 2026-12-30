import type { Trip } from "./trips";
import Image from "next/image";
export const destinations = {
  Kasol: { image: "/trips/kasol.jpg", alt: "Kasol village in the Parvati Valley", caption: "Kasol, Himachal Pradesh", author: "rohhit verma", source: "https://commons.wikimedia.org/wiki/File:Kasol-parvati_valley,_himachal_pradesh.jpg" },
  Goa: { image: "/trips/goa.jpg", alt: "Palolem Beach in South Goa", caption: "Palolem, Goa", author: "Satyajit Nayak", source: "https://commons.wikimedia.org/wiki/File:Palolem_beach.jpg" },
  Pondicherry: { image: "/trips/pondicherry.jpg", alt: "The seaside promenade in Pondicherry", caption: "Pondicherry promenade", author: "Athulvis", source: "https://commons.wikimedia.org/wiki/File:Pondicherry_Beach_view.jpg" },
  Alibaug: { image: "/trips/alibaug.jpg", alt: "Sunset at Alibaug Beach", caption: "Alibaug Beach", author: "Rishi Darak", source: "https://commons.wikimedia.org/wiki/File:Alibaug_Beach.jpg" },
} as const;
export function DestinationPhoto({ trip, className = "" }: { trip: Trip; className?: string }) {
  const d = trip.scenario ? destinations[trip.name as keyof typeof destinations] : undefined;
  if (!d) return null;
  return <span className={"destination-photo " + className}>
    <Image src={d.image} alt={d.alt} width={960} height={720} unoptimized sizes="(max-width: 670px) 120px, 450px" />
  </span>;
}
export function PhotoCredits() {
  return <details className="photo-credits"><summary>Destination photo credits</summary>
    <ul>{Object.values(destinations).map(d => <li key={d.image}><a href={d.source} target="_blank" rel="noreferrer">{d.caption}</a> · {d.author} · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. Display cropped; source image resized for delivery.</li>)}</ul>
  </details>;
}
