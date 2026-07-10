"use client";

import { useEffect, useRef, useState } from "react";

type DemoKind =
  | "trace"
  | "cylinder"
  | "disc"
  | "electric"
  | "tape"
  | "vinyl"
  | "cassette"
  | "digital"
  | "stream";

const chapters = [
  ["prologue", "1857"],
  ["capture", "1877"],
  ["copies", "1887"],
  ["electric", "1925"],
  ["tape", "1940s"],
  ["portable", "1963"],
  ["digital", "1982"],
  ["network", "1990s→"],
] as const;

const demoCopy: Record<DemoKind, { label: string; note: string }> = {
  trace: { label: "Hear the idea", note: "A clean tone becomes a visible trace." },
  cylinder: { label: "Hear the cylinder", note: "Narrow bandwidth, hiss and fragile presence." },
  disc: { label: "Hear the groove", note: "A brighter signal, softened by surface noise." },
  electric: { label: "Hear the microphone", note: "More range, more detail, more room." },
  tape: { label: "Hear the tape", note: "Soft saturation and a gently rounded top end." },
  vinyl: { label: "Hear the LP", note: "Wide, warm and punctuated by dust." },
  cassette: { label: "Hear the cassette", note: "Portable, compressed and softly hissing." },
  digital: { label: "Hear the digital shift", note: "A low noise floor and precise transients." },
  stream: { label: "Hear the stream", note: "Clean delivery shaped by data and loudness." },
};

function makeNoise(ctx: AudioContext, seconds: number, color = 1) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = color < 1 ? last * 0.97 + white * 0.03 : white;
    data[i] = last;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  return source;
}

function makeSaturation(ctx: AudioContext, amount = 2) {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i += 1) {
    const x = (i * 2) / (curve.length - 1) - 1;
    curve[i] = Math.tanh(x * amount);
  }
  shaper.curve = curve;
  shaper.oversample = "4x";
  return shaper;
}

export default function Home() {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState<DemoKind | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? window.scrollY / scrollable : 0);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-visible");
        });
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateProgress);
      if (timerRef.current) clearTimeout(timerRef.current);
      void audioRef.current?.close();
    };
  }, []);

  const playDemo = async (kind: DemoKind) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (audioRef.current) await audioRef.current.close();
    if (playing === kind) {
      audioRef.current = null;
      setPlaying(null);
      return;
    }

    const ctx = new AudioContext();
    audioRef.current = ctx;
    await ctx.resume();
    setPlaying(kind);

    const now = ctx.currentTime + 0.04;
    const duration = 4.2;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.22, now + 0.08);
    master.gain.setValueAtTime(0.22, now + duration - 0.3);
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    master.connect(ctx.destination);

    let destination: AudioNode = master;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 70;

    if (kind === "cylinder") {
      highpass.frequency.value = 330;
      lowpass.frequency.value = 2600;
      highpass.connect(lowpass).connect(master);
      destination = highpass;
    } else if (kind === "disc") {
      lowpass.frequency.value = 4800;
      lowpass.connect(master);
      destination = lowpass;
    } else if (kind === "electric") {
      lowpass.frequency.value = 10500;
      lowpass.connect(master);
      destination = lowpass;
    } else if (kind === "tape" || kind === "vinyl" || kind === "cassette") {
      lowpass.frequency.value = kind === "cassette" ? 7200 : 9500;
      const saturation = makeSaturation(ctx, kind === "tape" ? 2.6 : 1.65);
      saturation.connect(lowpass).connect(master);
      destination = saturation;
    } else if (kind === "stream") {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -24;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.18;
      compressor.connect(master);
      destination = compressor;
    }

    const notes = kind === "trace" ? [220, 220, 220, 220, 220, 220] : [220, 277.18, 329.63, 440, 329.63, 277.18];
    notes.forEach((frequency, index) => {
      const start = now + index * 0.62;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "digital" || kind === "stream" ? "sine" : kind === "cylinder" ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(frequency, start);
      if (kind === "tape" || kind === "cassette") {
        osc.detune.setValueAtTime(-4, start);
        osc.detune.linearRampToValueAtTime(5, start + 0.55);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.32, start + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.52);
      osc.connect(gain).connect(destination);
      osc.start(start);
      osc.stop(start + 0.56);
    });

    if (["cylinder", "disc", "tape", "vinyl", "cassette"].includes(kind)) {
      const noise = makeNoise(ctx, duration, kind === "tape" ? 0.4 : 1);
      const noiseFilter = ctx.createBiquadFilter();
      const noiseGain = ctx.createGain();
      noiseFilter.type = kind === "vinyl" || kind === "disc" ? "highpass" : "bandpass";
      noiseFilter.frequency.value = kind === "cassette" ? 5200 : 1900;
      noiseGain.gain.value = kind === "cylinder" ? 0.09 : 0.035;
      noise.connect(noiseFilter).connect(noiseGain).connect(master);
      noise.start(now);
      noise.stop(now + duration);
    }

    timerRef.current = setTimeout(() => {
      setPlaying(null);
      void ctx.close();
      if (audioRef.current === ctx) audioRef.current = null;
    }, duration * 1000 + 200);
  };

  const DemoButton = ({ kind }: { kind: DemoKind }) => (
    <div className="sound-demo">
      <button
        className={playing === kind ? "sound-button is-playing" : "sound-button"}
        onClick={() => void playDemo(kind)}
        type="button"
        aria-pressed={playing === kind}
      >
        <span className="play-dot" aria-hidden="true">{playing === kind ? "■" : "▶"}</span>
        {playing === kind ? "Stop demo" : demoCopy[kind].label}
      </button>
      <p>{demoCopy[kind].note}</p>
    </div>
  );

  return (
    <main>
      <div className="scroll-progress" aria-hidden="true" style={{ transform: `scaleX(${progress})` }} />

      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="The History of Recording, back to top">
          <span>H/R</span>
          The History of Recording
        </a>
        <nav aria-label="Story chapters">
          <a href="#capture">Origins</a>
          <a href="#tape">Tape</a>
          <a href="#digital">Digital</a>
          <a href="#credits">Sources</a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-noise" aria-hidden="true" />
        <div className="hero-copy reveal is-visible">
          <p className="eyebrow">An interactive listening history · 1857—now</p>
          <h1>
            The history<br />
            of <em>recording</em>
          </h1>
          <p className="dek">
            For most of human history, sound vanished the instant it was made. Then we learned to draw it,
            carve it, magnetize it, count it—and send it everywhere.
          </p>
          <a className="scroll-cue" href="#prologue">
            Begin the story <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-disc"><span /></div>
          <div className="wave-field">
            {Array.from({ length: 36 }, (_, index) => (
              <i key={index} style={{ height: `${18 + ((index * 29) % 76)}%`, animationDelay: `${index * -0.035}s` }} />
            ))}
          </div>
          <p>01:47</p>
        </div>
      </section>

      <aside className="chapter-rail" aria-label="Timeline">
        {chapters.map(([id, date]) => (
          <a href={`#${id}`} key={id}><span>{date}</span></a>
        ))}
      </aside>

      <section className="prologue section-dark" id="prologue">
        <div className="section-number reveal">00 / Before playback</div>
        <div className="prologue-grid">
          <div className="reveal">
            <p className="eyebrow acid">Paris, 1857</p>
            <h2>First, sound became a line.</h2>
          </div>
          <div className="reveal delay-1">
            <p className="lead">
              Édouard-Léon Scott de Martinville&apos;s <em>phonautograph</em> used a membrane and bristle to trace
              vibrations into soot. It could record, but not play back. The goal was to read sound the way we read words.
            </p>
            <p>
              In 2008, researchers used optical scanning to turn those old traces into sound. A mark made before the
              American Civil War became audible in the digital age: the beginning and the future, folded together.
            </p>
            <DemoButton kind="trace" />
          </div>
        </div>
        <div className="trace-graphic reveal" aria-hidden="true">
          <span>VIBRATION</span>
          <div className="trace-line" />
          <span>MEMORY</span>
        </div>
      </section>

      <section className="era era-light" id="capture">
        <div className="era-date reveal"><span>01</span>1877</div>
        <div className="era-copy reveal">
          <p className="eyebrow rust">The impossible machine</p>
          <h2>Sound comes back.</h2>
          <p className="lead">
            Thomas Edison&apos;s phonograph turned air pressure into a physical groove, then reversed the process.
            Speak into a diaphragm, and a stylus pressed the vibration into tinfoil wrapped around a cylinder.
          </p>
          <p>
            The sound was faint, distorted and short-lived—but it returned. A voice no longer belonged only to the
            moment or the room. Recording had become a form of time travel.
          </p>
          <div className="fact-row">
            <div><strong>~1 min</strong><span>Typical early capacity</span></div>
            <div><strong>Mechanical</strong><span>No electricity required</span></div>
          </div>
          <DemoButton kind="cylinder" />
        </div>
        <figure className="era-image portrait reveal delay-1">
          <img src="/media/edison.jpg" alt="Thomas Edison seated beside an early phonograph in 1878" />
          <figcaption>Thomas Edison and an early phonograph, c. 1878 · Library of Congress</figcaption>
        </figure>
      </section>

      <section className="pull-quote section-rust">
        <p className="reveal">“A machine could now hold the shape of a moment.”</p>
        <div className="grooves" aria-hidden="true" />
      </section>

      <section className="era era-cream" id="copies">
        <div className="era-date reveal"><span>02</span>1887—1924</div>
        <figure className="object-stage reveal">
          <img src="/media/berliner-disc.png" alt="An 1897 Berliner gramophone disc" />
          <div className="object-label"><span>Object 02</span>Berliner disc, 1897</div>
        </figure>
        <div className="era-copy reveal delay-1">
          <p className="eyebrow rust">The first format war</p>
          <h2>The record becomes a product.</h2>
          <p className="lead">
            Emile Berliner&apos;s gramophone moved sound from cylinders to flat lateral-cut discs. Discs were easier to
            stamp from a master, stack, ship and sell. The recorded-music business took shape around repeatable copies.
          </p>
          <p>
            Labels built catalogs, stars and genres. Enrico Caruso&apos;s records demonstrated that a performance could
            reach millions. At the same time, field recordists used portable cylinder machines to preserve voices and
            traditions—often through the unequal power structures of collecting and commerce.
          </p>
          <DemoButton kind="disc" />
        </div>
      </section>

      <section className="era era-dark split" id="electric">
        <div className="era-date reveal"><span>03</span>1925</div>
        <div className="era-copy reveal">
          <p className="eyebrow acid">The microphone era</p>
          <h2>Electricity enters the room.</h2>
          <p className="lead">
            Before electrical recording, performers crowded around a horn and balanced themselves by distance.
            Microphones, vacuum-tube amplifiers and electromagnetic cutters widened the frequency range and changed performance itself.
          </p>
          <p>
            Crooners could sing intimately. Bass and room tone could register. Radio created a mass audience, while the
            78 rpm shellac disc became the dominant home format. Recording was no longer only capture; it was a crafted point of view.
          </p>
          <DemoButton kind="electric" />
        </div>
        <div className="frequency-card reveal delay-1">
          <div className="frequency-top"><span>ACOUSTIC</span><b>→</b><span>ELECTRIC</span></div>
          <div className="frequency-wave" aria-hidden="true">
            {Array.from({ length: 48 }, (_, index) => <i key={index} style={{ height: `${12 + ((index * 17) % 82)}%` }} />)}
          </div>
          <div className="frequency-scale"><span>100 Hz</span><span>10 kHz</span></div>
          <p>More of the spectrum. More of the room. More ways to perform.</p>
        </div>
      </section>

      <section className="tape-chapter" id="tape">
        <div className="tape-hero">
          <img src="/media/tape.jpg" alt="A portable reel-to-reel tape recorder from around 1960" />
          <div className="tape-overlay reveal">
            <p className="eyebrow acid">04 / 1940s—1960s</p>
            <h2>Sound becomes editable.</h2>
          </div>
          <div className="tape-loop" aria-hidden="true"><span /><span /></div>
        </div>
        <div className="tape-body section-dark">
          <div className="tape-intro reveal">
            <p className="lead">
              Magnetic tape separated performance from the final record. Engineers could cut, splice, copy, overdub,
              echo and assemble. The studio became an instrument.
            </p>
            <DemoButton kind="tape" />
          </div>
          <div className="innovation-grid">
            <article className="reveal"><span>1947</span><h3>Tape reaches American studios</h3><p>Postwar demonstrations of German Magnetophon technology accelerated U.S. development. Bing Crosby backed Ampex recorders to time-shift radio.</p></article>
            <article className="reveal delay-1"><span>1950s</span><h3>One performance becomes many</h3><p>Les Paul built layered arrangements with overdubbing and multitrack techniques, turning composition into construction.</p></article>
            <article className="reveal delay-2"><span>1960s</span><h3>The studio disappears its walls</h3><p>Four-, eight- and sixteen-track machines made edits inaudible and imagined spaces possible—from close whispers to impossible orchestras.</p></article>
          </div>
        </div>
      </section>

      <section className="format-triptych era-light" id="vinyl">
        <div className="section-heading reveal">
          <p className="eyebrow rust">The long play</p>
          <h2>Music gets a larger canvas.</h2>
          <p>Columbia&apos;s 33⅓ rpm LP arrived in 1948; RCA Victor answered with the 45 in 1949. Vinyl&apos;s quieter, finer grooves made longer albums and durable singles possible.</p>
        </div>
        <div className="record-diagram reveal" aria-label="Comparison of the LP, single and album side">
          <div className="record record-large"><span>LP<br /><b>22 min</b></span></div>
          <div className="record record-small"><span>45<br /><b>4 min</b></span></div>
          <div className="record-copy"><strong>Two speeds.<br />Two cultures.</strong><p>The LP encouraged the album as a sustained statement. The 45 fed jukeboxes, radio and the hit single.</p></div>
        </div>
        <DemoButton kind="vinyl" />
      </section>

      <section className="era era-acid" id="portable">
        <div className="era-date reveal"><span>05</span>1963—1981</div>
        <div className="portable-gallery reveal">
          <figure><img src="/media/cassette.jpg" alt="A compact cassette with visible tape reels" /><figcaption>Compact cassette · CC0</figcaption></figure>
          <figure><img src="/media/walkman.jpg" alt="A Sony Walkman WM-2 portable cassette player" /><figcaption>Walkman WM-2 · Esa Sorjonen</figcaption></figure>
        </div>
        <div className="era-copy reveal delay-1">
          <p className="eyebrow ink">Pocket music</p>
          <h2>Recording becomes personal.</h2>
          <p className="lead">
            Philips introduced the compact cassette in 1963. It made recording cheap, rewritable and domestic: mixtapes,
            field notes, bootlegs, answering machines and demos all used the same palm-sized object.
          </p>
          <p>
            Sony&apos;s 1979 Walkman detached listening from the living room. Headphones created a private soundtrack for
            public space—an idea that every portable player and phone still carries.
          </p>
          <DemoButton kind="cassette" />
        </div>
      </section>

      <section className="digital-chapter section-dark" id="digital">
        <div className="era-date reveal"><span>06</span>1982</div>
        <div className="digital-grid">
          <div className="digital-copy reveal">
            <p className="eyebrow acid">Numbers replace grooves</p>
            <h2>The compact disc redraws silence.</h2>
            <p className="lead">
              On a CD, sound is sampled 44,100 times each second and stored as 16-bit values. Playback reads pits with a
              laser—no stylus dragging through a surface, no hiss accumulating with every copy.
            </p>
            <p>
              Digital audio promised consistency and convenience. It also changed the unit of music: once sound became
              data, it could be copied perfectly, edited on a screen and separated from any physical carrier.
            </p>
            <DemoButton kind="digital" />
          </div>
          <figure className="cd-stage reveal delay-1">
            <img src="/media/cd.jpg" alt="Close-up of the iridescent data surface of a compact disc" />
            <div className="bit-labels" aria-hidden="true"><span>44.1 kHz</span><span>16 bit</span><span>2 channels</span></div>
          </figure>
        </div>
        <div className="bits reveal" aria-hidden="true">01001100 01001001 01010011 01010100 01000101 01001110</div>
      </section>

      <section className="network-chapter" id="network">
        <div className="network-sticky">
          <p className="eyebrow rust">07 / 1990s—now</p>
          <h2>From object<br />to access.</h2>
          <p>The carrier disappears. The catalog becomes the interface.</p>
          <DemoButton kind="stream" />
        </div>
        <div className="network-timeline">
          <article className="reveal"><span>1993</span><h3>MP3</h3><p>Perceptual coding removes audio information that psychoacoustic models predict listeners are least likely to notice. A song becomes small enough to travel through the early internet.</p></article>
          <article className="reveal"><span>1999</span><h3>Peer to peer</h3><p>Napster makes the social reality of perfect digital copying impossible to ignore. The industry&apos;s control over distribution fractures.</p></article>
          <article className="reveal"><span>2001</span><h3>A thousand songs</h3><p>The iPod and digital storefronts turn libraries into files, playlists and metadata. The sequence of an album is no longer the default path.</p></article>
          <article className="reveal"><span>2008→</span><h3>The stream</h3><p>Subscription services shift value from ownership to access. Recommendation systems, skip rates and playlist placement begin shaping what gets heard—and what gets made.</p></article>
          <article className="reveal"><span>Now</span><h3>Everywhere is a studio</h3><p>A phone contains microphones, multitrack software, global distribution and an audience. Lossless, spatial and immersive formats expand fidelity while generative tools challenge ideas of authorship.</p></article>
        </div>
      </section>

      <section className="listening-lab era-cream">
        <div className="section-heading reveal">
          <p className="eyebrow rust">Listening lab</p>
          <h2>Every medium has a fingerprint.</h2>
          <p>The demos use the same six-note phrase, reshaped in your browser—no sampled music, just the sonic traits each technology introduced or fought against.</p>
        </div>
        <div className="lab-grid reveal">
          {(["cylinder", "disc", "electric", "tape", "cassette", "digital", "stream"] as DemoKind[]).map((kind, index) => (
            <button key={kind} onClick={() => void playDemo(kind)} className={playing === kind ? "lab-track active" : "lab-track"} type="button">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{demoCopy[kind].label.replace("Hear the ", "")}</strong>
              <i aria-hidden="true">{playing === kind ? "■" : "▶"}</i>
            </button>
          ))}
        </div>
      </section>

      <section className="coda section-rust">
        <div className="reveal">
          <p className="eyebrow">The constant</p>
          <h2>We record because a moment is not enough.</h2>
          <p>
            Every format promised to conquer disappearance. None is permanent: foil tears, wax breaks, tape sheds,
            discs scratch, files corrupt and services close. The real history of recording is the work of making memory
            portable—and choosing which memories survive.
          </p>
        </div>
        <div className="coda-wave" aria-hidden="true">SOUND · OBJECT · SIGNAL · DATA · MEMORY</div>
      </section>

      <footer id="credits">
        <div className="footer-title"><span>H/R</span><h2>Keep listening.</h2></div>
        <div className="footer-grid">
          <div><h3>Research</h3><a href="https://www.loc.gov/programs/national-recording-preservation-plan/tools-and-resources/historical-background/timeline/" target="_blank" rel="noreferrer">Library of Congress timeline ↗</a><a href="https://americanhistory.si.edu/explore/exhibitions/hear-my-voice/online" target="_blank" rel="noreferrer">Smithsonian: Hear My Voice ↗</a><a href="https://www.loc.gov/collections/edison-company-motion-pictures-and-sound-recordings/" target="_blank" rel="noreferrer">Edison collections ↗</a></div>
          <div><h3>Image credits</h3><a href="https://commons.wikimedia.org/wiki/File:Edison_and_phonograph_edit1.jpg" target="_blank" rel="noreferrer">Edison / Library of Congress · PD</a><a href="https://commons.wikimedia.org/wiki/File:EBerlinerGramophoneDisc.png" target="_blank" rel="noreferrer">Berliner disc · GFDL</a><a href="https://commons.wikimedia.org/wiki/File:Tape_recorder,_c._1960_-_Wisconsin_Historical_Museum_-_DSC03247.JPG" target="_blank" rel="noreferrer">Tape recorder / Daderot · PD</a></div>
          <div><h3>More image credits</h3><a href="https://commons.wikimedia.org/wiki/File:Compact_Cassette_02.jpg" target="_blank" rel="noreferrer">Cassette / Shams948 · CC0</a><a href="https://commons.wikimedia.org/wiki/File:Sony_Walkman_WM-2.jpg" target="_blank" rel="noreferrer">Walkman / Esa Sorjonen · Attribution</a><a href="https://commons.wikimedia.org/wiki/File:Compactdisc.jpg" target="_blank" rel="noreferrer">Compact disc / Sarahginny · PD</a></div>
        </div>
        <div className="footer-bottom"><p>Designed as an educational, non-commercial history of recorded sound.</p><a href="#top">Back to top ↑</a></div>
      </footer>
    </main>
  );
}
