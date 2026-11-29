// The video tiles on the "All departments" page.
// To use your own videos: put the .mp4 (and a still .jpg for the poster) in
// public/videos/, then change the file names here. Keep videos short (5–15 s),
// silent, and under ~5 MB so they load fast on phones.
export type Story = { title: string; text: string; video: string; poster: string; href: string; cta: string };

export const stories: Story[] = [
  {
    title: "Chai time",
    text: "Ketepa, Kericho Gold and Kenyan coffee for the morning cup.",
    video: "/videos/tea.mp4",
    poster: "/videos/tea-poster.jpg",
    href: "/c/tea-and-coffee",
    cta: "Shop tea & coffee",
  },
  {
    title: "Made by hand in Kenya",
    text: "Kiondo baskets, kikoi, kanga and Maasai beadwork.",
    video: "/videos/crafts.mp4",
    poster: "/videos/crafts-poster.jpg",
    href: "/c/crafts",
    cta: "Shop crafts",
  },
  {
    title: "Cook it like home",
    text: "Pilau masala, Royco and unga for tonight's dinner.",
    video: "/videos/cooking.mp4",
    poster: "/videos/cooking-poster.jpg",
    href: "/c/spices",
    cta: "Shop spices & flour",
  },
];
