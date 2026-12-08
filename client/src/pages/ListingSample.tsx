import { Link, useRoute } from "wouter";
import SiteFrame from "@/components/snapshot/SiteFrame";

export default function ListingSample() {
  const [tour] = useRoute("/listing-media/sample-tour");
  const title = tour ? "What the first cut shows" : "How the photos read";
  return (
    <SiteFrame title={title}>
      <header style={{ background: "#0A1F2D", color: "#fff", padding: "96px 0 28px" }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <Link href="/" style={{ fontFamily: "Anton, Impact, sans-serif", letterSpacing: ".04em", color: "#fff" }}>SALTY TRADES MEDIA</Link>
          <button type="button" className="btn-gold" data-ai-visibility-open>Free listing media check</button>
        </div>
        <div className="container" style={{ paddingTop: 28 }}>
          <p className="eyebrow" style={{ color: "#F2C230" }}>{tour ? "Tour sample" : "Photo sample"} · Sample</p>
          <h1 style={{ fontSize: "clamp(40px,6vw,64px)" }}>Sample listing</h1>
          <p>Address [CONFIRM]. This is not a client property.</p>
        </div>
      </header>
      <section className="band band-cream band-pad">
        <div className="container">
          <p style={{ borderTop: "4px solid #F2C230", borderBottom: "4px solid #0A1F2D", padding: "12px 16px", background: "#fff" }}>
            <strong>Sample.</strong> This page is an illustration of the layout. It is not a live look at a listing, and it does not promise more showings.
          </p>
          <p className="eyebrow">Checklist</p>
          <p className="score" style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 72, background: "#F2C230", color: "#0A1F2D", display: "inline-block", padding: "4px 12px" }}>[CONFIRM]</p>
          <h2>{tour ? "What a sample tour caption would cover" : "What a sample photo pass would cover"}</h2>
          <div className="include-grid" style={{ marginTop: 16 }}>
            <article className="step"><h3>Photos</h3><p>Whether interior, exterior, and twilight frames exist. Count is [CONFIRM].</p></article>
            <article className="step"><h3>Video</h3><p>Whether a property video or reel is linked. Length is [CONFIRM].</p></article>
            <article className="step"><h3>Tour</h3><p>Whether a virtual tour is linked. Zillow 360 is [CONFIRM].</p></article>
          </div>
          <p style={{ marginTop: 22 }}><Link href={tour ? "/listing-media/sample" : "/listing-media/sample-tour"}>{tour ? "Photo sample" : "Tour sample"}</Link></p>
        </div>
      </section>
    </SiteFrame>
  );
}
