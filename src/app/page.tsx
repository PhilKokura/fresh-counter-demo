"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Unit = "Stück" | "Gramm";
type Category = "Alles" | "Schwein" | "Rind" | "Geflügel" | "Grill & Spezialitäten";
type Product = {
  id: string;
  name: string;
  category: Exclude<Category, "Alles">;
  image: string;
  units: Unit[];
  defaultUnit: Unit;
  leadDays: number;
};
type CartItem = { productId: string; unit: Unit; quantity: number };

const PRODUCTS: Product[] = [
  {
    id: "schweinehaxe", name: "Schweinehaxe", category: "Schwein", units: ["Stück", "Gramm"], defaultUnit: "Stück", leadDays: 2,
    image: "/fresh-counter-product.svg",
  },
  {
    id: "rumpsteak", name: "Rumpsteak", category: "Rind", units: ["Stück", "Gramm"], defaultUnit: "Gramm", leadDays: 2,
    image: "/fresh-counter-product.svg",
  },
  {
    id: "haehnchenbrust", name: "Hähnchenbrust", category: "Geflügel", units: ["Stück", "Gramm"], defaultUnit: "Gramm", leadDays: 1,
    image: "/fresh-counter-product.svg",
  },
  {
    id: "schnitzel", name: "Schweineschnitzel", category: "Schwein", units: ["Stück", "Gramm"], defaultUnit: "Stück", leadDays: 1,
    image: "/fresh-counter-product.svg",
  },
  {
    id: "bratwurst", name: "Bratwurst", category: "Grill & Spezialitäten", units: ["Stück", "Gramm"], defaultUnit: "Stück", leadDays: 2,
    image: "/fresh-counter-product.svg",
  },
  {
    id: "grillspiesse", name: "Grillspieße", category: "Grill & Spezialitäten", units: ["Stück", "Gramm"], defaultUnit: "Stück", leadDays: 3,
    image: "/fresh-counter-product.svg",
  },
];

const CATEGORIES: Category[] = ["Alles", "Schwein", "Rind", "Geflügel", "Grill & Spezialitäten"];
const MARKETS = [
  { name: "Nord", address: "Beispielfiliale Nord" },
  { name: "Mitte", address: "Beispielfiliale Mitte" },
  { name: "Süd", address: "Beispielfiliale Süd" },
];
const TIMES = ["10:00 – 12:00 Uhr", "12:00 – 14:00 Uhr", "15:00 – 17:00 Uhr"];
const FALLBACK_IMAGE = "/fresh-counter-product.svg";

function Icon({ name, size = 20 }: { name: "pin" | "calendar" | "search" | "chevron" | "note" | "bag" | "check" | "arrow"; size?: number }) {
  const paths: Record<typeof name, React.ReactNode> = {
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.6" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    chevron: <path d="m6 9 6 6 6-6" />,
    note: <><path d="M5 3h14a2 2 0 0 1 2 2v10l-6 6H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M15 21v-6h6M7 8h10M7 12h7" /></>,
    bag: <><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <path d="m9 5 7 7-7 7" />,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function addOrderingDays(start: Date, count: number) {
  const date = new Date(start);
  date.setHours(12, 0, 0, 0);
  let added = 0;
  while (added < count) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) added++;
  }
  return date;
}

function formatDate(date: Date, long = false) {
  return new Intl.DateTimeFormat("de-DE", { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" }).format(date);
}

function displayQuantity(item: CartItem) {
  return item.quantity + (item.unit === "Gramm" ? " g" : " " + item.unit);
}

export default function Home() {
  const [market, setMarket] = useState(MARKETS[0].name);
  const [category, setCategory] = useState<Category>("Alles");
  const [query, setQuery] = useState("");
  const [units, setUnits] = useState<Record<string, Unit>>(
    Object.fromEntries(PRODUCTS.map((product) => [product.id, product.defaultUnit]))
  );
  // Example items make the prototype look like the reference mockup. No real order exists.
  const [cart, setCart] = useState<CartItem[]>([
    { productId: "schweinehaxe", unit: "Stück", quantity: 10 },
    { productId: "rumpsteak", unit: "Gramm", quantity: 500 },
  ]);
  const [pickupIndex, setPickupIndex] = useState(0);
  const [pickupTime, setPickupTime] = useState(TIMES[2]);
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [todayIso, setTodayIso] = useState("");

  useEffect(() => {
    setTodayIso(new Date().toISOString());
  }, []);

  const selectedMarket = MARKETS.find((item) => item.name === market) ?? MARKETS[0];

  const visibleProducts = PRODUCTS.filter((product) =>
    (category === "Alles" || product.category === category) &&
    product.name.toLocaleLowerCase("de-DE").includes(query.trim().toLocaleLowerCase("de-DE"))
  );

  const minLeadDays = cart.reduce((max, item) => Math.max(max, PRODUCTS.find((product) => product.id === item.productId)?.leadDays ?? 1), 1);
  const pickupDates = useMemo(() => {
    if (!todayIso) return [];
    const first = addOrderingDays(new Date(todayIso), minLeadDays);
    return [first, addOrderingDays(first, 1)];
  }, [minLeadDays, todayIso]);
  const chosenDate = pickupDates[pickupIndex];
  const earliestDate = pickupDates[0];

  function addToCart(product: Product) {
    const unit = units[product.id] ?? product.defaultUnit;
    setCart((previous) => {
      const existing = previous.find((item) => item.productId === product.id && item.unit === unit);
      if (!existing) return [...previous, { productId: product.id, unit, quantity: unit === "Gramm" ? 500 : 1 }];
      return previous.map((item) =>
        item === existing ? { ...item, quantity: item.quantity + (unit === "Gramm" ? 100 : 1) } : item
      );
    });
  }

  function changeQuantity(item: CartItem, direction: 1 | -1) {
    const delta = item.unit === "Gramm" ? 100 : 1;
    setCart((previous) =>
      previous
        .map((candidate) =>
          candidate.productId === item.productId && candidate.unit === item.unit
            ? { ...candidate, quantity: candidate.quantity + direction * delta }
            : candidate
        )
        .filter((candidate) => candidate.quantity > 0)
    );
  }

  function removeItem(item: CartItem) {
    setCart((previous) => previous.filter((candidate) => !(candidate.productId === item.productId && candidate.unit === item.unit)));
  }

  function submitDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="app">
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="Frischetheke Startseite">
            
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="brand-logo" src="/fresh-counter.svg" width="92" height="92" alt="Markt" />
            <span className="brand-text"><strong>FRISCHETHEKE</strong><small>regional & frisch</small></span>
          </a>
          <nav className="main-nav" aria-label="Hauptnavigation">
            <a href="#sortiment">Sortiment</a>
            <a href="#so-gehts">So funktioniert’s?</a>
          </nav>
          <label className="market-select-wrap">
            <Icon name="pin" size={23} />
            <span className="sr-only">Filiale auswählen</span>
            <select value={market} onChange={(event) => setMarket(event.target.value)} aria-label="Filiale auswählen">
              {MARKETS.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
            </select>
            <Icon name="chevron" size={17} />
          </label>
        </div>
      </header>
      <div className="region-strip"><span>FRISCH. NAH. REGIONAL.</span><span>NORD · MITTE · SÜD</span></div>

      <main id="top" className="content-shell">
        <section className="shopping-column">
          <div className="hero" id="so-gehts">
            <div className="hero-copy">
              <p className="eyebrow">EHRLICH. NATÜRLICH. EINFACH GUT.</p>
              <h1>HIER BESTELL ICH VOR.<br /><em>Frisch aus der Region.</em></h1>
              <p className="hero-subtitle">Fleisch &amp; Wurst in Ruhe auswählen. Im Markt abholen. Vor Ort bezahlen.</p>
              <div className="steps" aria-label="Ablauf der Vorbestellung">
                <span className="step current"><b>1</b>Auswählen</span>
                <i />
                <span className="step"><b>2</b>Abholtermin wählen</span>
                <i />
                <span className="step"><b>3</b>Bestätigung erhalten</span>
              </div>
            </div>
          </div>

          <section className="catalog" id="sortiment" aria-label="Produkte">
            <div className="catalog-heading">
              <div>
                <h2>WAS DARF’S SEIN?</h2>
                <p className="catalog-subheading">Deine Frischetheke in deiner Nähe. <span>Demo-Sortiment</span></p>
              </div>
              <label className="search-field">
                <Icon name="search" size={21} />
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Artikel suchen" aria-label="Artikel suchen" />
              </label>
            </div>
            <div className="categories" role="group" aria-label="Produktkategorien">
              {CATEGORIES.map((name) => (
                <button key={name} type="button" className={category === name ? "category active" : "category"} onClick={() => setCategory(name)} aria-pressed={category === name}>{name}</button>
              ))}
            </div>
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <article key={product.id} className="product-card">
                  <div className="product-image">
                    {/* Images are illustrative stock photography for this demo only. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={product.image} alt={product.name} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = FALLBACK_IMAGE; }} />
                  </div>
                  <div className="product-details">
                    <h3>{product.name}</h3>
                    <div className="product-controls">
                      <div className="unit-switch" role="group" aria-label={"Einheit für " + product.name}>
                        {product.units.map((unit) => (
                          <button key={unit} type="button" className={units[product.id] === unit ? "unit active" : "unit"} onClick={() => setUnits((previous) => ({ ...previous, [product.id]: unit }))} aria-pressed={units[product.id] === unit}>{unit}</button>
                        ))}
                      </div>
                      <button className="add-button" type="button" onClick={() => addToCart(product)} aria-label={product.name + " zum Warenkorb hinzufügen"}>+</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {visibleProducts.length === 0 && <div className="empty-search">Keine Artikel gefunden. Versuche einen anderen Suchbegriff.</div>}
          </section>
        </section>

        <aside className="order-panel" aria-label="Deine Vorbestellung">
          <div className="panel-top">
            <div className="panel-title-row"><h2>Deine Vorbestellung</h2><span className="demo-pill">DEMO</span></div>
            <p className="pickup-market"><Icon name="pin" size={21} /> Abholung im Markt {market}</p>
            <p className="market-address">{selectedMarket.address}</p>
            <div className="cart-list">
              {cart.map((item) => {
                const product = PRODUCTS.find((entry) => entry.id === item.productId);
                if (!product) return null;
                return (
                  <div className="cart-item" key={item.productId + item.unit}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={product.image} alt="" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = FALLBACK_IMAGE; }} />
                    <div className="cart-name"><strong>{product.name}</strong>{cart.filter((entry) => entry.productId === item.productId).length > 1 && <span>{item.unit}</span>}</div>
                    <div className="quantity-control">
                      <button type="button" onClick={() => changeQuantity(item, -1)} aria-label={product.name + " Menge reduzieren"}>−</button>
                      <span aria-live="polite">{displayQuantity(item)}</span>
                      <button type="button" onClick={() => changeQuantity(item, 1)} aria-label={product.name + " Menge erhöhen"}>+</button>
                    </div>
                    <button type="button" className="remove-button" onClick={() => removeItem(item)} aria-label={product.name + " entfernen"}>×</button>
                  </div>
                );
              })}
              {cart.length === 0 && (
                <div className="empty-cart"><Icon name="bag" size={30} /><p>Dein Warenkorb ist noch leer.</p><span>Wähle links deine Lieblingsprodukte aus.</span></div>
              )}
            </div>
          </div>

          <div className="pickup-section">
            <h3>Gemeinsamer Abholtermin</h3>
            <div className="earliest-date"><Icon name="calendar" size={26} /><div><strong>{earliestDate ? "Frühestens " + formatDate(earliestDate, true) : "Abholtermin wird berechnet …"}</strong><small>Voraussichtlich verfügbar. Dein Markt bestätigt den Termin.</small></div></div>
            <div className="date-options" role="group" aria-label="Abholdatum wählen">
              {pickupDates.map((date, index) => (
                <button type="button" key={date.toISOString()} onClick={() => setPickupIndex(index)} className={pickupIndex === index ? "date-option active" : "date-option"} aria-pressed={pickupIndex === index}><Icon name="calendar" size={19} />{formatDate(date)}</button>
              ))}
            </div>
            <label className="time-label" htmlFor="pickup-time">Abholzeit</label>
            <div className="time-select"><select id="pickup-time" value={pickupTime} onChange={(event) => setPickupTime(event.target.value)}>{TIMES.map((time) => <option key={time}>{time}</option>)}</select><Icon name="chevron" size={18} /></div>
            <button type="button" className="notes-trigger" onClick={() => setShowNotes((value) => !value)} aria-expanded={showNotes}><Icon name="note" size={20} />Besondere Wünsche {showNotes ? "ausblenden" : "hinzufügen"}</button>
            {showNotes && <label className="notes-field">Deine Wünsche<textarea rows={3} maxLength={500} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Zum Beispiel: Bitte in Scheiben schneiden" /></label>}
          </div>
          <div className="panel-footer">
            <button type="button" className="primary-button" disabled={cart.length === 0} onClick={() => { setSubmitted(false); setCheckoutOpen(true); }}>Weiter zur Anfrage <Icon name="arrow" size={21} /></button>
            <p>Bezahlung bei Abholung. Bestätigung durch deinen Markt.</p>
          </div>
        </aside>
      </main>

      <footer className="page-footer">
        <strong>FRESH COUNTER</strong> · Frischetheke-Konzept · Demo ohne echte Bestellungen oder Zahlung
      </footer>

      {checkoutOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}>
          <div className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
            <button type="button" className="modal-close" onClick={() => setCheckoutOpen(false)} aria-label="Fenster schließen">×</button>
            {submitted ? (
              <div className="demo-success">
                <span className="success-icon"><Icon name="check" size={32} /></span>
                <p className="eyebrow">DEMO ABSCHLUSS</p>
                <h2 id="checkout-title">So könnte deine Bestätigung aussehen.</h2>
                <p>Deine Beispielanfrage für Markt {market} am {chosenDate ? formatDate(chosenDate, true) : "noch offen"} zwischen {pickupTime} wurde in dieser Demo simuliert.</p>
                <div className="demo-notice">Es wurde keine Bestellung verschickt und nichts gespeichert.</div>
                <button type="button" className="primary-button" onClick={() => setCheckoutOpen(false)}>Zurück zum Sortiment</button>
              </div>
            ) : (
              <>
                <p className="eyebrow">SCHRITT 2 VON 3</p>
                <h2 id="checkout-title">Deine Anfrage prüfen</h2>
                <p className="modal-intro">Abholung in <strong>Markt {market}</strong> am <strong>{chosenDate ? formatDate(chosenDate, true) : "noch offen"}</strong>, {pickupTime}.</p>
                <div className="checkout-summary">{cart.map((item) => {
                  const product = PRODUCTS.find((entry) => entry.id === item.productId);
                  return <div key={item.productId + item.unit}><span>{product?.name}</span><strong>{displayQuantity(item)}</strong></div>;
                })}{notes && <p>Wunsch: {notes}</p>}</div>
                <form onSubmit={submitDemo} className="checkout-form">
                  <label>Name<input required type="text" minLength={2} placeholder="Max Mustermann" autoComplete="off" /></label>
                  <label>E-Mail-Adresse<input required type="email" placeholder="max@beispiel.de" autoComplete="off" /></label>
                  <label>Telefonnummer<input required type="tel" minLength={5} placeholder="0123 456789" autoComplete="off" /></label>
                  <p className="form-disclaimer">Demo-Modus: Verwende bitte nur Beispieldaten. Eingaben werden nicht versendet oder gespeichert.</p>
                  <button type="submit" className="primary-button">Demo-Anfrage abschließen <Icon name="arrow" size={20} /></button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
