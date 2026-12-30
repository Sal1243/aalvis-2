/**
 * Company page copy — supplied by AALVIS, reproduced verbatim.
 * Do not rewrite, shorten or paraphrase: tests/company.mjs asserts every string
 * below appears on the page exactly as written.
 */

export const navItems = [
  {label: 'Services', href: '#services'},
  {label: 'What We Do', href: '#what-we-do'},
  {label: 'About Us', href: '#about-us'},
  {label: 'Contact Us', href: '#contact'}
] as const;

export const hero = {
  tagline: 'Luxury Jewellery. Crafted for Your Business.',
  /** The tagline split for the hero's two display lines; together they read as `tagline`. */
  lead: 'Luxury Jewellery.',
  rest: 'Crafted for Your Business.',
  button: 'Get in Touch',
  content:
    'Your partner in luxury gold, diamond and colour stone jewellery. Aalvis connects jewellery businesses across the US with the manufacturing expertise of Aakash Jewels, bringing together exceptional craftsmanship, custom design and dedicated business support.'
};

export const whoWeAre = {
  heading: 'Who We Are',
  paragraphs: [
    'Aalvis serves as the exclusive US sales, consultation, and account management office for Aakash Jewels. We bridge the gap between American jewellery businesses and our global manufacturing headquarters—giving you direct factory access with local, US-based support.',
    'Our focus is simple: to make the journey of creating and sourcing fine jewellery seamless, dependable and rewarding for every business we work with.'
  ]
};

export const whatWeDo = {
  heading: 'What We Do',
  intro:
    'From gold and silver diamond jewellery to colour stone creations and specialised finishes, we support a wide range of luxury jewellery requirements.',
  options: [
    {title: 'Explore Existing Designs'},
    {
      title: 'Develop Your Own Collection',
      description: 'Bring a completely new concept to life with our custom design and manufacturing capabilities.'
    }
  ],
  conjunction: 'OR'
};

export const partnership = {
  heading: 'A Partnership Built Around Your Business',
  /** The heading split across the display line; together they read as `heading`. */
  headingLead: 'A Partnership Built',
  headingRest: 'Around Your Business',
  pillars: [
    {
      title: '20 Years of Expertise',
      copy: 'Local communication, order coordination, and dedicated relationship management through Aalvis, backed directly by Aakash Jewels’ 2 decades of Manufacturing Heritage.'
    },
    {
      title: 'Design to Manufacturing',
      copy: 'In-house drawings, Corel designs, CAD development, renderings and manufacturing.'
    },
    {
      title: 'A Dedicated US Partner',
      copy: 'Direct communication, order negotiation and ongoing client relationships through Aalvis.'
    }
  ]
};

export const howWeWork = {
  heading: 'How We Work',
  steps: [
    {
      number: '01',
      title: 'Understanding Your Requirements',
      copy: 'We begin by understanding your business, design preferences, target market and specific requirements to help identify the right jewellery solutions for you.'
    },
    {
      number: '02',
      title: 'Bringing Your Ideas to Life',
      copy: 'Whether you are selecting from existing designs or developing your own collection, we work closely with you through design development, drawings, CADs and renderings.'
    },
    {
      number: '03',
      title: 'Reviewing and Refining',
      copy: 'We help you review designs and samples, gather feedback and make the necessary refinements before moving forward with production.'
    },
    {
      number: '04',
      title: 'Managing Your Order',
      copy: 'From order discussions and production coordination to quality checks and shipping, we stay connected with you throughout the process, keeping your requirements and expectations at the center of every step.'
    }
  ]
};

export const finalCta = {
  heading: "Let's Create Something Exceptional",
  copy: "Whether you're sourcing jewellery for your business or developing your own collection, Aalvis is ready to help bring your vision to life.",
  button: 'Get in Touch'
};
