
import KindergartenHero from "./components/KindergartenHero";
import KindergartenAbout from "./components/KindergartenAbout";
import KindergartenLearning from "./components/KindergartenLearning";
import KindergartenSports from "./components/KindergartenSports";
import KindergartenFacilities from "./components/KindergartenFacilities";
import KindergartenActivities from "./components/KindergartenActivities";
import KindergartenGallery from "./components/KindergartenGallery";

export const metadata = {
  title: "Kindergarten | Smt. Champi Devi Inter College",
  description:
    "Explore our kindergarten and activity garden, outdoor learning, sports, creative activities and joyful experiences for students of all ages.",
};

export default function KindergartenPage() {
  return (
    <main className="overflow-hidden bg-white">

      {/* Hero Section */}

      <KindergartenHero />

      {/* About Section */}

      <KindergartenAbout />

      {/* Outdoor Learning */}

      <KindergartenLearning />

      {/* Sports & Fitness */}

      <KindergartenSports />

      {/* Garden Facilities */}

      <KindergartenFacilities />

      {/* Creative Activities */}

      <KindergartenActivities />

      {/* Photo Gallery */}

      <KindergartenGallery />

    </main>
  );
}
