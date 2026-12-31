
import { Palette } from "lucide-react";
// import { activitiesData } from "../data/kindergartenData";
import { activitiesData } from "../data/kindergartenDetails";
import KindergartenCard from "./KindergartenCard";


const colors = [
  "#B60F17",
  "#278A4E",
  "#D68B16",
];

export default function KindergartenActivities() {
  return (
    <section
      id="activities"
      className="
        bg-gradient-to-b
        from-[#FFF9E8] to-white
        py-20 px-5
      "
    >
      <div className="max-w-7xl mx-auto">

        {/* Section Heading */}

        <div className="max-w-3xl mx-auto text-center">

          <div
            className="
              inline-flex rounded-2xl
              bg-red-100 p-4
              text-[#B60F17]
            "
          >
            <Palette size={34} />
          </div>

          <p
            className="
              mt-4 text-sm font-bold
              tracking-widest text-[#B60F17]
            "
          >
            FUN & CREATIVE ACTIVITIES
          </p>

          <h2
            className="
              mt-3 text-3xl sm:text-4xl
              lg:text-5xl font-black
              text-[#B60F17]
            "
          >
            Imagine, Create & Explore
          </h2>

          <div
            className="
              mx-auto mt-4 h-1.5 w-24
              rounded-full bg-yellow-400
            "
          />

          <p className="mt-5 leading-7 text-gray-600">
            Encouraging creativity, imagination and
            joyful learning through exciting activities
            and meaningful experiences.
          </p>

        </div>

        {/* Activity Cards */}

        <div
          className="
            mt-12 grid grid-cols-1
            sm:grid-cols-2 lg:grid-cols-3
            gap-7
          "
        >
          {activitiesData.map((item, index) => (
            <KindergartenCard
              key={item.id}
              item={item}
              color={colors[index % colors.length]}
            />
          ))}
        </div>

      </div>
    </section>
  );
}
