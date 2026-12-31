import { Sprout } from "lucide-react";
// import { facilitiesData } from "../data/kindergartenData";

import { facilitiesData } from "../data/kindergartenDetails";
import KindergartenCard from "./KindergartenCard";



export default function KindergartenFacilities() {
  return (
    <section
      id="facilities"
      className="
        bg-gradient-to-b
        from-green-50 to-white
        py-20 px-5
      "
    >

      <div className="max-w-7xl mx-auto">

        <div className="text-center max-w-3xl mx-auto">

          <div
            className="
              inline-flex rounded-2xl
              bg-green-100 p-4
              text-green-700
            "
          >
            <Sprout size={34} />
          </div>

          <p
            className="
              mt-4 text-sm font-bold
              tracking-widest text-green-700
            "
          >
            OUR FACILITIES
          </p>

          <h2
            className="
              mt-3 text-3xl sm:text-4xl
              lg:text-5xl font-black
              text-[#B60F17]
            "
          >
            Spaces to Explore & Grow
          </h2>

          <div
            className="
              mx-auto mt-4 h-1.5 w-24
              rounded-full bg-yellow-400
            "
          />

          <p className="mt-5 leading-7 text-gray-600">
            Discover a welcoming outdoor environment
            designed to encourage learning, recreation
            and healthy development.
          </p>

        </div>

        <div
          className="
            mt-12 grid grid-cols-1
            sm:grid-cols-2 lg:grid-cols-3
            gap-7
          "
        >

          {facilitiesData.map((item) => (
            <KindergartenCard
              key={item.id}
              item={item}
              color="#278A4E"
            />
          ))}

        </div>

      </div>

    </section>
  );
}
