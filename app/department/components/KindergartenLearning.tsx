
import { BookOpen } from "lucide-react";
import { learningData } from "@/app/department/data/kindergartenData";
import KindergartenCard from "./KindergartenCard";

export default function KindergartenLearning() {
  return (
    <section
      id="learning"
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
              bg-red-100 p-4 text-[#B60F17]
            "
          >
            <BookOpen size={32} />
          </div>

          <p
            className="
              mt-4 text-sm font-bold
              tracking-widest text-[#B60F17]
            "
          >
            LEARNING BEYOND BOOKS
          </p>

          <h2
            className="
              mt-3 text-3xl sm:text-4xl
              lg:text-5xl font-black
              text-[#B60F17]
            "
          >
            Explore, Discover & Learn
          </h2>

          <div
            className="
              mx-auto mt-4 h-1.5 w-24
              rounded-full bg-yellow-400
            "
          />

          <p className="mt-5 text-gray-600 leading-7">
            Inspiring curiosity and creativity through
            meaningful outdoor learning experiences
            for students of all age groups.
          </p>

        </div>

        {/* Learning Cards */}

        <div
          className="
            mt-12 grid grid-cols-1
            sm:grid-cols-2 lg:grid-cols-3
            gap-7
          "
        >
          {learningData.map((item) => (
            <KindergartenCard
              key={item.id}
              item={item}
              color="#B60F17"
            />
          ))}
        </div>

      </div>

    </section>
  );
}
