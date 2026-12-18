import { page_meta } from "@/lib/site";
import FeedbackView from "@/components/FeedbackView";

export const metadata = {
  ...page_meta({ path: "/feedback", page: "Feedback", description: "Rate your project with Arkeos and share a short review of working with the studio." }),
  robots: { index: false, follow: false },
};

export default function Page() {
  return <FeedbackView />;
}
