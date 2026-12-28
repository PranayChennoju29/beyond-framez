export type Project = {
  title: string;
  category: string;
  image: string;
  featured?: boolean;
  overview?: {
    subtitle: string;
    description: string;
    website: string;
    imageAlt: string;
    caption: string;
    disclaimer: string;
    features: string[];
    stack: string[];
  };
};

const development = "Website & Application Development";

export const portfolio: Project[] = [
  {
    title: "Vishwakarma Parinayam",
    category: development,
    image: "/agency/projects/vishwakarma-parinayam.webp",
    overview: {
      subtitle: "Custom Full-Stack Matrimonial Platform",
      description: "A modern matrimonial platform featuring a responsive customer website, centralized admin dashboard, secure authentication, advanced matchmaking, membership-based profile access and enquiry management.",
      website: "https://vishwakarmaparinayam.com/",
      imageAlt: "Illustrative preview of the Vishwakarma Parinayam admin dashboard and member profiles on desktop and mobile",
      caption: "Illustrative platform preview",
      disclaimer: "Dashboard figures are sample data.",
      features: [
        "Visitors can browse two free showcase profiles on mobile or desktop.",
        "Members sign in securely and see profile details according to their membership plan.",
        "Members can find matches based on their preferences and view up to four photos per profile.",
        "Administrators manage profiles, memberships and member enquiries from one dashboard.",
      ],
      stack: ["Flutter Web", "Dart", "Riverpod", "Supabase", "PostgreSQL", "Vercel", "Resend"],
    },
  },
  { title: "Ethereal Echoes", category: "Video Production", image: "/sample.png", featured: false },
  { title: "Product Reel", category: "Video Production", image: "/Video_Production.jpg" },
  { title: "Creative Ad", category: "Paid Ads", image: "/creative_ads.png" },
  { title: "Brand Campaign", category: "Branding", image: "/Brand_Campaign.jpg" },
  { title: "Social Media Marketing", category: "Content", image: "/social_media.png" },
  { title: "Website Launch", category: "Web Design", image: "/website.png" },
  { title: "Motion Visual", category: "Motion Graphics", image: "/graphics.png" },
];

export const featuredWorks = portfolio.filter(project => project.featured !== false);
export const categories = ["All", "Video Production", "Motion Graphics", "VFX & Compositing", "Interactive Experiences", "Branding", "Digital Marketing"];

export function matchesCategory({ category }: Project, filter: string) {
  if (filter === "Interactive Experiences") return category === "Web Design" || category === development;
  if (filter === "Digital Marketing") return category === "Paid Ads" || category === "Content";
  return filter === "All" || category === filter;
}
