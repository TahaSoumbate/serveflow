import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowUp } from "lucide-react";
import type { Venue } from "@/lib/venue";
import { story } from "./story";
import { CityMap } from "./map";

type Props = { name: string; place: Venue };
function Photo({
  kind,
  src,
  alt,
  sizes,
}: {
  kind: string;
  src: string;
  alt: string;
  sizes: string;
}) {
  return (
    <figure className={"frame " + kind}>
      <div>
        <Image src={src} alt={alt} fill sizes={sizes} />
      </div>
    </figure>
  );
}
function Reserve() {
  return (
    <Link className="reserve-link" href="/#reservations">
      Reserve a Table <ArrowUpRight size={17} />
    </Link>
  );
}
function Branch() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="sprig"
      aria-hidden="true"
      fill="currentColor"
    >
      <path
        d="M20 86 Q47 50 77 21"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <path d="M65 34 Q64 13 89 8 Q86 27 65 34M53 46 Q34 27 51 10 Q60 28 53 46M42 59 Q57 43 88 50 Q69 67 42 59M32 71 Q11 56 21 35 Q37 49 32 71M28 77 Q45 65 66 77 Q47 88 28 77" />
      <ellipse cx="67" cy="42" rx="9" ry="5" transform="rotate(-18 67 42)" />
      <ellipse cx="39" cy="46" rx="5" ry="9" transform="rotate(-15 39 46)" />
    </svg>
  );
}
export function About({
  name,
  reservations,
}: {
  name: string;
  reservations: boolean;
}) {
  return (
    <section id="about" aria-labelledby="story-title" className="journal">
      <div className="opening">
        <div className="intro">
          <div className="kicker">About Us</div>
          <h2 id="story-title">
            <span>Good food.</span> <em>Open fire.</em>{" "}
            <span>A table worth gathering around.</span>
          </h2>
          <p className="prologue">{story.lead}</p>
        </div>
        <div className="portrait">
          <Photo
            kind="chef"
            src="/kitchen.jpg"
            alt="A chef finishing a plate under warm copper lamps"
            sizes="(max-width:700px) 85vw, 44vw"
          />
          <div className="seal">
            <Branch />
          </div>
        </div>
      </div>
      <div className="spread">
        <Photo
          kind="hands"
          src="/preparation.jpg"
          alt="Hands finely chopping fresh herbs beside sliced mushrooms"
          sizes="(max-width: 700px) 44vw, 30vw"
        />
        <Photo
          kind="slice"
          src="/pizza.jpg"
          alt="A golden pizza crust beside vine tomatoes and rosemary"
          sizes="(max-width: 700px) 40vw, 22vw"
        />
        <div className="philosophy">
          <div className="kicker">Our philosophy</div>
          <h3>
            Made for <em>sharing.</em>
          </h3>
          <p>{story.philosophy}</p>
          <p>{story.invitation}</p>
        </div>
      </div>
      <div className="invitation">
        <Photo
          kind="room"
          src="/dish0.jpg"
          alt="Pendant lights over long wooden tables in a dining room"
          sizes="100vw"
        />
        <div className="kicker">{name}</div>
        <h3>
          Come experience <em>{name}.</em>
        </h3>
        <div>
          <Link href="/menu" className="cta">
            Explore Our Menu <ArrowUpRight size={17} />
          </Link>
          {reservations && <Reserve />}
        </div>
      </div>
    </section>
  );
}
function Address({ place: v }: { place: Venue }) {
  return (
    <address className="not-italic">
      <a className="venue-link" href={v.href}>
        {v.street && (
          <>
            {v.street}
            <br />
          </>
        )}
        {v.city}
      </a>
      {!v.street && <span className="pending">Street address pending</span>}
    </address>
  );
}
function Directions({ place: v }: { place: Venue }) {
  return (
    <a className="reserve-link" href={v.href}>
      {v.directions ? "Get directions" : "View city map"}{" "}
      <ArrowUpRight size={16} />
    </a>
  );
}
function Contacts({ place: v }: { place: Venue }) {
  return (
    <div className="contacts">
      {v.contact.map(([label, url]) => (
        <a key={url} href={url}>
          {label}
        </a>
      ))}
      {!v.contact.length && <span>Phone and email pending verification.</span>}
    </div>
  );
}
export function Location({ name, place: v, open }: Props & { open: boolean }) {
  return (
    <section id="visit" aria-labelledby="visit-title" className="destination">
      <div className="visit-grid">
        <div>
          <div className="kicker">{name}</div>
          <h2 id="visit-title">
            Visit <em>Us</em>
          </h2>
          <Address place={v} />
          <p>
            {v.directions
              ? "Use the map to plan your route to the table."
              : "The map shows the city. Directions will follow once the street address is confirmed."}
          </p>
          <div className="hours-title">
            <strong>Opening hours</strong>
            <span>
              {v.hoursVerified
                ? open
                  ? "Open now"
                  : "Closed now"
                : "Sample hours"}
            </span>
          </div>
          <dl>
            {story.days.map((day) => (
              <div key={day}>
                <dt>{day}</dt>
                <dd>{v.hours}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="location-art">
          <CityMap query={v.query} precise={v.directions} />
          <div className="map-caption">
            <span>
              {v.point
                ? v.point
                : v.directions
                  ? v.address
                  : `City overview · ${v.city}`}
            </span>
            <Directions place={v} />
          </div>
        </div>
      </div>
      <div className="visit-base">
        <div>
          <h3>Get in touch</h3>
          <Contacts place={v} />
        </div>
        <div>
          <h3>Getting here</h3>
          {v.parking || v.access ? (
            <>
              {v.parking && <p>Parking · {v.parking}</p>}
              {v.access && <p>Access · {v.access}</p>}
            </>
          ) : (
            <p>Parking and accessibility details pending.</p>
          )}
        </div>
        {v.reservations && <Reserve />}
      </div>
    </section>
  );
}
export function Footer({ name, place: v }: Props) {
  return (
    <footer className="colophon">
      <div className="footer-heading">
        <span>{v.city}</span>
        <Branch />
        <a href="#top">
          Back to top <ArrowUp size={16} />
        </a>
      </div>
      <div className="columns">
        <div>
          <Link href="/" className="brand">
            {name}
          </Link>
          <p>{story.tagline}</p>
        </div>
        <div>
          <h2>Explore</h2>
          <Link href="/">Home</Link>
          <Link href="/menu">Menu</Link>
          {v.reservations && <Link href="/#reservations">Reservations</Link>}
          <Link href="/#about">About Us</Link>
        </div>
        <div>
          <h2>
            <Link href="/#visit">Visit Us</Link>
          </h2>
          <Address place={v} />
          <span>
            {v.hoursVerified ? "Daily" : "Sample hours"} · {v.hours}
          </span>
          <Directions place={v} />
        </div>
        <div>
          <h2>Contact</h2>
          <Contacts place={v} />
          {v.socials.map(([label, url]) => (
            <a key={url} href={url}>
              {label}
            </a>
          ))}
        </div>
      </div>
      <div className="legal">
        <span>
          © {new Date().getFullYear()} {name}
        </span>
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms and conditions</Link>
        <a href="/credits.txt">Photography credits</a>
      </div>
    </footer>
  );
}
