
"use client";

import { useMemo, useState } from "react";

type Personality = {
  id: number;
  name: string;
  era: string;
  category: string;
  initials: string;
  color: string;
  description: string;
  about: string;
};

const personalities: Personality[] = [
  {
    id: 1,
    name: "Socrates",
    era: "Ancient Greece · 470–399 BCE",
    category: "Philosophy",
    initials: "S",
    color: "#536b60",
    description: "Question assumptions and examine the meaning of a good life.",
    about:
      "Explore the Socratic method through questions, dialogue and philosophical inquiry. This is an AI-generated historical interpretation, not the actual person.",
  },
  {
    id: 2,
    name: "Cleopatra",
    era: "Ancient Egypt · 69–30 BCE",
    category: "Leadership",
    initials: "C",
    color: "#a47750",
    description: "Explore leadership, diplomacy and political strategy.",
    about:
      "Consider questions of power, diplomacy, culture and leadership through a historically informed interpretation of Cleopatra VII.",
  },
  {
    id: 3,
    name: "Leonardo da Vinci",
    era: "Renaissance · 1452–1519",
    category: "Art & invention",
    initials: "LD",
    color: "#9b7658",
    description: "Explore creativity, observation, art and invention.",
    about:
      "Explore the connections between art, engineering, science and curiosity through a historical interpretation of Leonardo's work and ideas.",
  },
  {
    id: 4,
    name: "Marie Curie",
    era: "Modern science · 1867–1934",
    category: "Science",
    initials: "MC",
    color: "#657a91",
    description: "Discuss scientific discovery, research and perseverance.",
    about:
      "Explore scientific thinking, experimental research and the history of radioactivity through a historically informed interpretation of Marie Curie's work.",
  },
  {
    id: 5,
    name: "Marcus Aurelius",
    era: "Roman Empire · 121–180 CE",
    category: "Philosophy",
    initials: "MA",
    color: "#777365",
    description: "Explore Stoicism, responsibility and self-discipline.",
    about:
      "Discuss Stoic philosophy, personal responsibility and leadership using historical sources and interpretations of Marcus Aurelius's writings.",
  },
  {
    id: 6,
    name: "Ada Lovelace",
    era: "19th century · 1815–1852",
    category: "Science",
    initials: "AL",
    color: "#88728e",
    description: "Explore mathematics, imagination and early computing.",
    about:
      "Discover the history of early computing and mathematical ideas through a historical interpretation of Ada Lovelace's work.",
  },
];

const categories = [
  "All",
  "Philosophy",
  "Leadership",
  "Science",
  "Art & invention",
];

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedPersonality, setSelectedPersonality] =
    useState<Personality | null>(null);

  const filteredPersonalities = useMemo(() => {
    return personalities.filter((personality) => {
      const matchesCategory =
        activeCategory === "All" ||
        personality.category === activeCategory;

      const query = search.toLowerCase().trim();
      const matchesSearch =
        personality.name.toLowerCase().includes(query) ||
        personality.description.toLowerCase().includes(query) ||
        personality.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search]);

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#202923]">
      <header className="border-b border-[#e7e5de]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#263b30] text-sm font-bold text-white">
              P
            </div>
            <span className="text-sm font-semibold tracking-[0.16em]">
              PERSONALITY PLATFORM
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-[#667168] md:flex">
            <a href="#personalities" className="transition hover:text-[#202923]">
              Personalities
            </a>
            <a href="#how-it-works" className="transition hover:text-[#202923]">
              How it works
            </a>
          </nav>

          <a
            href="#personalities"
            className="rounded-full bg-[#263b30] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#385443]"
          >
            Explore
          </a>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d9e0d8] bg-[#edf1eb] px-4 py-2 text-xs font-medium tracking-wide text-[#526a57]">
            <span className="h-2 w-2 rounded-full bg-[#718e72]" />
            IDEAS ACROSS TIME
          </div>

          <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] md:text-7xl">
            Great minds.
            <br />
            <span className="font-serif italic font-normal text-[#71816f]">
              New conversations.
            </span>
          </h1>

          <p className="mt-7 max-w-lg text-lg leading-8 text-[#687168]">
            Explore different ways of thinking. Have thoughtful conversations
            with AI interpretations of remarkable historical personalities.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="#personalities"
              className="rounded-full bg-[#263b30] px-7 py-3.5 text-sm font-medium text-white transition hover:bg-[#385443]"
            >
              Discover personalities →
            </a>
            <a
              href="#how-it-works"
              className="rounded-full border border-[#d9dcd5] px-7 py-3.5 text-sm font-medium text-[#344137] transition hover:bg-white"
            >
              How it works
            </a>
          </div>

          <p className="mt-8 text-xs leading-6 text-[#92988e]">
            Historically informed AI simulations. Not actual conversations
            with historical people.
          </p>
        </div>

        <div className="relative">
          <div className="rounded-[2rem] bg-[#263b30] p-8 text-white shadow-xl md:p-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-[0.18em] text-[#bdcbbd]">
                A QUESTION WORTH EXPLORING
              </span>
              <span className="rounded-full border border-white/20 px-3 py-1 text-xs text-[#d5dfd4]">
                Philosophy
              </span>
            </div>

            <div className="my-12">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#a9b99e] font-serif text-2xl text-[#263b30]">
                S
              </div>
              <p className="text-sm text-[#bdcbbd]">A conversation inspired by Socratic inquiry</p>
              <h2 className="mt-4 max-w-md font-serif text-3xl leading-snug md:text-4xl">
                What makes a life worth examining?
              </h2>
            </div>

            <div className="border-t border-white/15 pt-5">
              <p className="text-sm leading-7 text-[#d2dbd1]">
                One question can open an entirely different way of looking
                at the world.
              </p>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-[#e6e5dc] bg-white px-5 py-3 shadow-lg sm:block">
            <span className="text-xs text-[#777f75]">Explore perspectives</span>
            <p className="mt-1 text-sm font-medium">Across centuries and cultures</p>
          </div>
        </div>
      </section>

      <section
        id="personalities"
        className="scroll-mt-8 border-t border-[#e8e6df] bg-white py-20"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-[#788873]">
                THE COLLECTION
              </p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.035em]">
                Explore personalities
              </h2>
              <p className="mt-3 text-[#788078]">
                Different minds. Different perspectives. One place to explore.
              </p>
            </div>

            <div className="w-full md:max-w-xs">
              <label htmlFor="personality-search" className="sr-only">
                Search personalities
              </label>
              <input
                id="personality-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search personalities..."
                className="w-full rounded-full border border-[#e3e4dd] bg-[#f9f9f6] px-5 py-3 text-sm outline-none transition placeholder:text-[#a1a69d] focus:border-[#758d78]"
              />
            </div>
          </div>

          <div className="mt-9 flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-5 py-2.5 text-sm transition ${
                  activeCategory === category
                    ? "bg-[#263b30] text-white"
                    : "border border-[#e4e5df] bg-white text-[#657067] hover:bg-[#f5f6f2]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPersonalities.map((personality) => (
              <article
                key={personality.id}
                className="group rounded-2xl border border-[#e9e9e3] bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-[#cfd8cc] hover:shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-2xl font-serif text-xl text-white"
                    style={{ backgroundColor: personality.color }}
                  >
                    {personality.initials}
                  </div>
                  <span className="rounded-full bg-[#f1f3ef] px-3 py-1.5 text-xs text-[#6c796d]">
                    {personality.category}
                  </span>
                </div>

                <p className="mt-6 text-xs text-[#92988f]">
                  {personality.era}
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight">
                  {personality.name}
                </h3>
                <p className="mt-3 min-h-[3rem] text-sm leading-6 text-[#778078]">
                  {personality.description}
                </p>

                <button
                  type="button"
                  onClick={() => setSelectedPersonality(personality)}
                  className="mt-6 text-sm font-semibold text-[#415b48] transition group-hover:text-[#243a2d]"
                >
                  View personality <span aria-hidden="true">→</span>
                </button>
              </article>
            ))}
          </div>

          {filteredPersonalities.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#dfe2da] py-16 text-center">
              <p className="font-medium">No personalities found</p>
              <p className="mt-2 text-sm text-[#858d84]">
                Try another name or category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All");
                }}
                className="mt-4 text-sm font-semibold text-[#415b48]"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </section>

      <section id="how-it-works" className="bg-[#f0f1eb] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <p className="text-xs font-semibold tracking-[0.18em] text-[#788873]">
            A DIFFERENT KIND OF EXPERIENCE
          </p>
          <h2 className="mt-3 max-w-xl text-4xl font-semibold tracking-[-0.035em]">
            Explore ideas through conversation.
          </h2>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Choose a mind",
                text: "Discover personalities from philosophy, science, leadership, art and more.",
              },
              {
                number: "02",
                title: "Start with a question",
                text: "Bring your own questions, challenges and ideas to the conversation.",
              },
              {
                number: "03",
                title: "Explore perspectives",
                text: "Compare viewpoints, challenge assumptions and discover new connections.",
              },
            ].map((step) => (
              <div key={step.number} className="border-t border-[#d8ddd3] pt-6">
                <span className="text-xs font-semibold tracking-widest text-[#83907e]">
                  {step.number}
                </span>
                <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
                <p className="mt-3 max-w-sm text-sm leading-7 text-[#778078]">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e6e5df] bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-6 text-xs text-[#899087] sm:flex-row">
          <span>PERSONALITY PLATFORM · Early development</span>
          <span>AI-generated historical interpretations, not real people.</span>
        </div>
      </footer>

      {selectedPersonality && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17221b]/60 p-5 backdrop-blur-sm"
          onClick={() => setSelectedPersonality(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="personality-title"
            className="w-full max-w-lg rounded-3xl bg-[#fbfaf7] p-8 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-2xl font-serif text-2xl text-white"
                style={{ backgroundColor: selectedPersonality.color }}
              >
                {selectedPersonality.initials}
              </div>
              <button
                type="button"
                onClick={() => setSelectedPersonality(null)}
                aria-label="Close personality preview"
                className="rounded-full px-3 py-2 text-xl text-[#768078] hover:bg-[#eeefe9]"
              >
                ×
              </button>
            </div>

            <p className="mt-7 text-xs text-[#899187]">
              {selectedPersonality.era}
            </p>
            <h2
              id="personality-title"
              className="mt-2 text-3xl font-semibold"
            >
              {selectedPersonality.name}
            </h2>
            <span className="mt-3 inline-block rounded-full bg-[#edf1eb] px-3 py-1.5 text-xs text-[#526a57]">
              {selectedPersonality.category}
            </span>
            <p className="mt-6 text-sm leading-7 text-[#667168]">
              {selectedPersonality.about}
            </p>
            <p className="mt-6 rounded-xl bg-[#f0f1eb] p-4 text-xs leading-6 text-[#788078]">
              Personality previews are based on historical information and
              interpretive AI generation. They do not reproduce a person's
              actual thoughts or private memories.
            </p>
          </section>
        </div>
      )}
    </main>
  );
}
