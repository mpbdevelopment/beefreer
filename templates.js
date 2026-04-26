/* Pre-built starter templates */
window.BF_TEMPLATES = [
  {
    id: "blank",
    name: "Blank",
    description: "Start from scratch.",
    doc: {
      name: "Untitled email",
      settings: defaultSettings(),
      rows: []
    }
  },

  {
    id: "newsletter",
    name: "Tennis Newsletter",
    description: "Branded header, hero image, articles, CTA.",
    doc: {
      name: "First Serve Tennis — Weekly Newsletter",
      settings: { ...defaultSettings(), backgroundColor: "#f4ede0", contentBackgroundColor: "#ffffff", linkColor: "#2f6f3e" },
      rows: [
        row({ contentBg: "#1f3a2b" }, [ col(12, [
          block("title", { text: "FIRST SERVE TENNIS", level: "h3", align: "center", color: "#ffd54a", fontSize: 16, fontWeight: 700, letterSpacing: 4, padding: pad(20,20,20,20) })
        ])]),
        row({ contentBg: "#ffffff" }, [ col(12, [
          block("image", { src: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=1200&q=70", alt: "Tennis", width: 600, padding: pad(0,0,0,0) })
        ])]),
        row({ contentBg: "#ffffff" }, [ col(12, [
          block("title", { text: "Volley of the Week", level: "h2", align: "center", color: "#1f3a2b", fontSize: 32, fontWeight: 700, padding: pad(28,24,8,24) }),
          block("paragraph", { html: "Welcome to your weekly digest. Inside: drills to sharpen your second serve, member spotlights, and upcoming clinic schedules.", align: "center", color: "#4b5563", fontSize: 15, padding: pad(0,32,18,32), lineHeight: 1.7 }),
          block("button", { text: "Read this week's issue", link: "https://example.com", align: "center", backgroundColor: "#2f6f3e", color: "#ffffff", paddingX: 28, paddingY: 14, borderRadius: 6, fontSize: 15, fontWeight: 700, padding: pad(0,24,28,24) })
        ])]),
        row({ contentBg: "#ffffff" }, [
          col(6, [
            block("image", { src: "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=600&q=70", alt: "Coaching", width: 280, padding: pad(0,12,12,24) }),
            block("title", { text: "Coach's Corner", level: "h3", align: "left", color: "#1f3a2b", fontSize: 18, fontWeight: 700, padding: pad(4,12,4,24) }),
            block("paragraph", { html: "Three drills to add 10mph to your serve before next month's tournament.", align: "left", color: "#4b5563", fontSize: 14, padding: pad(0,12,18,24), lineHeight: 1.6 })
          ]),
          col(6, [
            block("image", { src: "https://images.unsplash.com/photo-1599586120429-48281b6f0ece?w=600&q=70", alt: "Member spotlight", width: 280, padding: pad(0,24,12,12) }),
            block("title", { text: "Member Spotlight", level: "h3", align: "left", color: "#1f3a2b", fontSize: 18, fontWeight: 700, padding: pad(4,24,4,12) }),
            block("paragraph", { html: "Janet H. just hit her first 4.0 NTRP rating. Read about her journey.", align: "left", color: "#4b5563", fontSize: 14, padding: pad(0,24,18,12), lineHeight: 1.6 })
          ])
        ]),
        row({ contentBg: "#f9f5ec" }, [ col(12, [
          block("divider", { color: "#e5d9bf", height: 1, width: 80, padding: pad(20,24,8,24) }),
          block("title", { text: "Upcoming clinics", level: "h3", align: "center", color: "#1f3a2b", fontSize: 20, fontWeight: 700, padding: pad(0,24,4,24) }),
          block("paragraph", { html: "Sat 10/12 — Kids drill camp · Sun 10/13 — Adult doubles strategy · Tue 10/15 — Beginner 101", align: "center", color: "#4b5563", fontSize: 14, padding: pad(0,24,24,24), lineHeight: 1.7 })
        ])]),
        footerRow()
      ]
    }
  },

  {
    id: "promo",
    name: "Promotion",
    description: "Hero, headline, CTA — for sales and offers.",
    doc: {
      name: "Promotional Email",
      settings: { ...defaultSettings(), backgroundColor: "#fdf6e3", contentBackgroundColor: "#ffffff", linkColor: "#c2410c" },
      rows: [
        row({ contentBg: "#0f172a" }, [ col(12, [
          block("title", { text: "FIRST SERVE TENNIS", level: "h3", align: "center", color: "#ffd54a", fontSize: 14, fontWeight: 700, letterSpacing: 4, padding: pad(18,20,18,20) })
        ])]),
        row({ contentBg: "#ffd54a" }, [ col(12, [
          block("title", { text: "FALL SALE", level: "h1", align: "center", color: "#0f172a", fontSize: 56, fontWeight: 800, letterSpacing: 2, padding: pad(36,20,4,20) }),
          block("title", { text: "30% off all racquets and stringing", level: "h3", align: "center", color: "#0f172a", fontSize: 18, fontWeight: 600, padding: pad(0,20,28,20) }),
          block("button", { text: "Shop the sale", link: "https://example.com/sale", align: "center", backgroundColor: "#0f172a", color: "#ffd54a", paddingX: 32, paddingY: 16, borderRadius: 999, fontSize: 16, fontWeight: 700, padding: pad(0,20,40,20) })
        ])]),
        row({ contentBg: "#ffffff" }, [ col(12, [
          block("paragraph", { html: "Use code <b>ACE30</b> at checkout. Sale ends Sunday at midnight.", align: "center", color: "#374151", fontSize: 15, padding: pad(28,24,28,24), lineHeight: 1.7 })
        ])]),
        footerRow()
      ]
    }
  },

  {
    id: "event",
    name: "Event Invite",
    description: "Date hero, details, RSVP button.",
    doc: {
      name: "You're invited",
      settings: { ...defaultSettings(), backgroundColor: "#eef2ff", contentBackgroundColor: "#ffffff", linkColor: "#4338ca" },
      rows: [
        row({ contentBg: "#1e1b4b" }, [ col(12, [
          block("title", { text: "FIRST SERVE TENNIS", level: "h3", align: "center", color: "#c7d2fe", fontSize: 13, fontWeight: 700, letterSpacing: 4, padding: pad(18,20,18,20) })
        ])]),
        row({ contentBg: "#ffffff" }, [ col(12, [
          block("title", { text: "You're invited", level: "h2", align: "center", color: "#1e1b4b", fontSize: 32, fontWeight: 700, padding: pad(36,24,4,24) }),
          block("title", { text: "Saturday · Oct 26 · 6 PM", level: "h3", align: "center", color: "#4338ca", fontSize: 18, fontWeight: 600, padding: pad(0,24,12,24) }),
          block("paragraph", { html: "Join us courtside for our annual member mixer. Hors d'oeuvres, doubles round-robin, and prizes.", align: "center", color: "#374151", fontSize: 15, padding: pad(0,32,20,32), lineHeight: 1.7 }),
          block("button", { text: "RSVP", link: "https://example.com/rsvp", align: "center", backgroundColor: "#4338ca", color: "#ffffff", paddingX: 36, paddingY: 14, borderRadius: 6, fontSize: 16, fontWeight: 700, padding: pad(0,24,36,24) })
        ])]),
        footerRow()
      ]
    }
  },

  {
    id: "welcome",
    name: "Welcome",
    description: "Onboarding email for new members.",
    doc: {
      name: "Welcome to First Serve",
      settings: { ...defaultSettings(), backgroundColor: "#ecfdf5", contentBackgroundColor: "#ffffff", linkColor: "#047857" },
      rows: [
        row({ contentBg: "#064e3b" }, [ col(12, [
          block("title", { text: "FIRST SERVE TENNIS", level: "h3", align: "center", color: "#a7f3d0", fontSize: 13, fontWeight: 700, letterSpacing: 4, padding: pad(18,20,18,20) })
        ])]),
        row({ contentBg: "#ffffff" }, [ col(12, [
          block("title", { text: "Welcome to the club", level: "h1", align: "center", color: "#064e3b", fontSize: 36, fontWeight: 700, padding: pad(36,24,4,24) }),
          block("paragraph", { html: "We're thrilled to have you. Here's what to do next:", align: "center", color: "#374151", fontSize: 15, padding: pad(0,32,16,32), lineHeight: 1.7 })
        ])]),
        row({ contentBg: "#ffffff" }, [
          col(4, [
            block("title", { text: "1. Book a court", level: "h3", align: "center", color: "#064e3b", fontSize: 16, fontWeight: 700, padding: pad(8,12,4,12) }),
            block("paragraph", { html: "Reserve up to 14 days in advance.", align: "center", color: "#4b5563", fontSize: 13, padding: pad(0,12,16,12), lineHeight: 1.6 })
          ]),
          col(4, [
            block("title", { text: "2. Meet a pro", level: "h3", align: "center", color: "#064e3b", fontSize: 16, fontWeight: 700, padding: pad(8,12,4,12) }),
            block("paragraph", { html: "First lesson is on us.", align: "center", color: "#4b5563", fontSize: 13, padding: pad(0,12,16,12), lineHeight: 1.6 })
          ]),
          col(4, [
            block("title", { text: "3. Join an event", level: "h3", align: "center", color: "#064e3b", fontSize: 16, fontWeight: 700, padding: pad(8,12,4,12) }),
            block("paragraph", { html: "Mixers every Saturday night.", align: "center", color: "#4b5563", fontSize: 13, padding: pad(0,12,16,12), lineHeight: 1.6 })
          ])
        ]),
        row({ contentBg: "#ffffff" }, [ col(12, [
          block("button", { text: "Open your member dashboard", link: "https://example.com/dashboard", align: "center", backgroundColor: "#047857", color: "#ffffff", paddingX: 28, paddingY: 14, borderRadius: 6, fontSize: 15, fontWeight: 700, padding: pad(8,24,36,24) })
        ])]),
        footerRow()
      ]
    }
  }
];

function defaultSettings() {
  return {
    width: 600,
    backgroundColor: "#f3f4f6",
    contentBackgroundColor: "#ffffff",
    fontFamily: "Arial, Helvetica, sans-serif",
    linkColor: "#1a82e2",
    preheader: ""
  };
}

function pad(t, r, b, l) { return { top: t, right: r, bottom: b, left: l }; }

function row(opts, columns) {
  return {
    id: "row_" + Math.random().toString(36).slice(2, 9),
    backgroundColor: opts.bg || "transparent",
    contentBackgroundColor: opts.contentBg || "transparent",
    padding: opts.padding || pad(0,0,0,0),
    columns
  };
}

function col(weight, blocks) {
  return {
    weight,
    backgroundColor: "transparent",
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    verticalAlign: "top",
    blocks: blocks || []
  };
}

function block(type, content) {
  return { id: "blk_" + Math.random().toString(36).slice(2, 9), type, content };
}

function footerRow() {
  return row({ contentBg: "transparent" }, [ col(12, [
    block("divider", { color: "#e5e7eb", height: 1, width: 100, padding: pad(20,24,8,24) }),
    block("paragraph", { html: 'You are receiving this email because you are a member of First Serve Tennis. <a href="#">Unsubscribe</a> · <a href="#">Update preferences</a>', align: "center", color: "#6b7280", fontSize: 12, padding: pad(0,24,12,24), lineHeight: 1.6 }),
    block("paragraph", { html: "First Serve Tennis · 1234 Baseline Ave · Anywhere, USA", align: "center", color: "#9ca3af", fontSize: 11, padding: pad(0,24,28,24), lineHeight: 1.6 })
  ])]);
}
