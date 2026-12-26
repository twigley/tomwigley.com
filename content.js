// Everything the site says, except the skills, which are in src/skills.js. Edit this file to change the text.
export default {
  name: "Tom Wigley",
  title: "Tom Wigley, platform and DevOps engineer",
  url: "https://www.tomwigley.com",
  description: "Platform and DevOps engineer working on GCP, AWS and physical hardware. Selected work, open source projects and experience.",
  lead: "Platform and DevOps engineer building data and cloud platforms on GCP, AWS and physical hardware. Automation first, with security and reliability built in.",

  email: "tom@thewigleys.uk",
  github: "https://github.com/twigley",
  linkedin: "https://www.linkedin.com/in/twigley/",
  instagram: "https://www.instagram.com/tomandarnie/",

  // Laid out as a datasheet. The lead item gets the block diagram, which is drawn in src/page.js.
  // Each spec is a row in the item's table, so leave out any that don't apply.
  work: {
    intro: "The first is from Hard Rock Digital. The rest are from Sky Betting & Gaming, part of Flutter.",
    items: [
      {
        title: "Shared AI memory",
        text: "RAG system that gives AI tools a long-term memory.",
        features: [
          "Remembers decisions, incidents and past work",
          "Works across users",
          "Indexes code in chunks",
          "Vectors of incidents and of completed and ongoing work give agents documentation and context"
        ],
        specs: { "Role": "Designed and built", "Built with": "PostgreSQL, pgvector, in-memory graph" }
      },
      {
        title: "Self-service cloud for data teams",
        text: "Terraform framework that turns a few lines of YAML into GCP resources.",
        features: ["Data engineers can start a project in minutes", "Security guardrails already in place"],
        specs: { "Role": "Technical lead", "Built with": "Terraform, YAML, GCP" }
      },
      {
        title: "Column-level data security",
        text: "Controls access to individual columns across a petabyte-scale data system.",
        features: ["Custom workflow, as GCP's default didn't suit the business"],
        specs: { "Built with": "Python cloud functions, GCP" }
      },
      {
        title: "RHEL to Rocky Linux",
        text: "Moved a platform from an end-of-life RHEL release to Rocky Linux.",
        features: ["Cut licensing costs", "No impact on the platform"],
        specs: { "Role": "Led the engineers", "Built with": "Rocky Linux" }
      },
      {
        title: "Machine learning image builds",
        text: "Lets data scientists publish Docker images to AWS through GitHub Actions.",
        features: ["Removes the need for shared credentials"],
        specs: { "Status": "Proof of concept", "Built with": "Docker, GitHub Actions, AWS" }
      },
      {
        title: "Postgres to a managed service",
        text: "Moved a self-managed Postgres cluster to a managed service.",
        features: ["Ended on-call support for an ageing system"],
        specs: { "Role": "Planned and carried out", "Built with": "PostgreSQL" }
      },
      {
        title: "Backups for big data",
        text: "Automated backups for large cloud datasets.",
        features: ["Switched on by a single tag on each dataset", "Copies data automatically to a separate account"],
        specs: { "Role": "Designed", "Built with": "Dataset tags, cloud function" }
      }
    ]
  },

  // In display order. Stars, language and last-updated come from GitHub when the site builds.
  projects: [
    {
      name: "Copperway",
      repo: "copperway",
      text: "Turns a KiCad schematic and a floorplan into a placed and routed circuit board, using its own GPU router. Best on small and mid-size microcontroller boards.",
      image: "copperway.webp",
      alt: "Render of a green four-layer microcontroller board routed by Copperway"
    },
    {
      name: "Terrology",
      repo: "terrology",
      text: "Turns a place name, map area or GPX route into a 3D-printable terrain map, using OpenStreetMap and elevation data.",
      image: "terrology.webp",
      alt: "3D-printed terrain map showing roads, buildings and water",
      demo: "https://huggingface.co/spaces/twigley/terrology"
    },
    {
      name: "PicoSignalGenerator",
      repo: "PicoSignalGenerator",
      text: "An audio test-signal generator built around a Raspberry Pi Pico 2. Plays tones and sweeps up to 40 kHz, and noise, at a sample rate of 192 kHz. The board is designed to be soldered by hand.",
      image: "pico-signal-generator.webp",
      alt: "Render of the green signal generator circuit board"
    },
    {
      name: "AX84 P1 Mods",
      repo: "ax84-p1-plus",
      text: "A KiCad schematic for a modified AX84 P1 valve guitar amp, with a master volume and tone bypass. Work in progress.",
      image: "ax84.webp",
      alt: "Part of the valve amp schematic"
    },
    {
      name: "octopus-influxdb",
      repo: "octopus-influxdb",
      text: "Pulls electricity and gas usage from Octopus Energy into InfluxDB on a schedule, and works out the cost."
    }
  ],

  // Newest first. The timeline is drawn from the dates, so keep them as "Mon YYYY to Mon YYYY".
  experience: [
    { dates: "Jan 2026 to now", role: "Data DevOps Engineer", employer: "Hard Rock Digital" },
    { dates: "Mar 2023 to Dec 2025", role: "Principal Platform Engineer", employer: "Sky Betting & Gaming (part of Flutter)" },
    { dates: "Oct 2020 to Mar 2023", role: "Senior Platform Engineer", employer: "Sky Betting & Gaming (part of Flutter)" },
    { dates: "Feb 2016 to Oct 2020", role: "DevOps Engineer", employer: "Sky" },
    { dates: "Sep 2012 to Feb 2016", role: "Hosting Technical Operations Engineer", employer: "Vodafone" },
    { dates: "Oct 2009 to Sep 2012", role: "Technical support, first to third line", employer: "Dixons Retail, then Reapit" }
  ]
};
