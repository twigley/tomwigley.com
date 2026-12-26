// Everything the site says. Edit this file to change the text.
export default {
  name: "Tom Wigley",
  url: "https://www.tomwigley.com",
  description: "Tom Wigley, platform and DevOps engineer: work, experience and open source projects",
  lead: "Platform and DevOps engineer building data and cloud platforms on GCP, AWS and physical hardware, with a focus on automation, security and reliability.",

  email: "tom@thewigleys.uk",
  github: "https://github.com/twigley",
  linkedin: "https://www.linkedin.com/in/twigley/",
  instagram: "https://www.instagram.com/tomandarnie/",

  work: {
    intro: "All from Sky Betting & Gaming, part of Flutter.",
    items: [
      {
        title: "Self-service cloud for data teams",
        text: "Led the technical side of a Terraform framework that lets data engineers deploy GCP resources with a few lines of YAML. New projects get running in minutes, with security guardrails built in."
      },
      {
        title: "Column-level data security",
        text: "GCP offers this as a product, but its default workflow didn't suit the business. Designed and built one that did, across a petabyte-scale data system, using Python cloud functions."
      },
      {
        title: "RHEL to Rocky Linux",
        text: "Led the engineers who moved a platform off an end-of-life operating system. It cut licensing costs with no impact on the platform."
      },
      {
        title: "Machine learning image builds",
        text: "Built a proof of concept that lets data scientists publish Docker images to AWS through GitHub Actions, without shared credentials."
      }
    ]
  },

  // In display order. Stars, language and last-updated come from GitHub when the site builds.
  projects: [
    {
      name: "Copperway",
      repo: "copperway",
      text: "Turns a KiCad schematic and your floorplan into a placed and routed circuit board.",
      image: "copperway.webp",
      alt: "Render of a green four-layer microcontroller board routed by Copperway"
    },
    {
      name: "Terrology",
      repo: "terrology",
      text: "Makes 3D-printable terrain maps from OpenStreetMap and elevation data.",
      image: "terrology.webp",
      alt: "3D-printed terrain map showing roads, buildings and water",
      demo: "https://huggingface.co/spaces/twigley/terrology"
    },
    {
      name: "PicoSignalGenerator",
      repo: "PicoSignalGenerator",
      text: "A hand-solderable audio test-signal generator built around a Raspberry Pi Pico 2. Board and firmware included.",
      image: "pico-signal-generator.webp",
      alt: "Render of the green signal generator circuit board"
    },
    {
      name: "AX84 P1 Mods",
      repo: "ax84-p1-plus",
      text: "A KiCad schematic for a modified valve guitar amp. Work in progress.",
      image: "ax84.webp",
      alt: "Part of the valve amp schematic",
      paper: true
    },
    {
      name: "octopus-influxdb",
      repo: "octopus-influxdb",
      text: "Pulls Octopus Energy usage and costs into InfluxDB on a schedule."
    }
  ],

  experience: [
    { dates: "Jan 2026 to now", role: "Data DevOps Engineer", employer: "Hard Rock Digital" },
    { dates: "Mar 2023 to Dec 2025", role: "Principal Platform Engineer", employer: "Sky Betting & Gaming (part of Flutter)" },
    { dates: "Oct 2020 to Mar 2023", role: "Senior Platform Engineer", employer: "Sky Betting & Gaming (part of Flutter)" },
    { dates: "Feb 2016 to Oct 2020", role: "DevOps Engineer", employer: "Sky" },
    { dates: "Sep 2012 to Feb 2016", role: "Hosting Technical Operations Engineer", employer: "Vodafone" },
    { dates: "Oct 2009 to Sep 2012", role: "Technical support, first to third line", employer: "Dixons Retail, then Reapit" }
  ],

  skills: [
    { group: "Cloud and platforms", items: "GCP, AWS, Kubernetes, Docker, Linux" },
    { group: "Automation", items: "Terraform, Terragrunt, Ansible, Chef, GitHub Actions, Jenkins" },
    { group: "Languages", items: "Python, Bash, Ruby, PowerShell" },
    { group: "Data", items: "Hadoop, Kafka, Airflow, PostgreSQL" },
    { group: "Monitoring and security", items: "Prometheus, Grafana, Elasticsearch, Vault, Snyk" }
  ]
};
