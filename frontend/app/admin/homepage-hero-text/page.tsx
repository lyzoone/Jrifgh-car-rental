import HomepageHeroTextClient from "./HomepageHeroTextClient";

// This editor loads authenticated, uncached admin data in the browser.
// It is intentionally a blocking route rather than an instant-prerendered route.
export const instant = false;

export default function HomepageHeroTextPage() {
  return <HomepageHeroTextClient />;
}
