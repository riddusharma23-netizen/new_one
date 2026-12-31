
import Image from "next/image";

import {
  Trophy,
  Activity,
  HeartPulse,
} from "lucide-react";

import { sportsData } from "@/app/department/data/kindergartenData";

const icons = [Trophy, Activity, HeartPulse];

export default function KindergartenSports() {
  return (
    <section
      id="sports"
      className="bg-white py-20 px-5"
    >

      <div
        className="
          max-w-7xl mx-auto
          grid grid-cols-1 lg:grid-cols-2
          items-center gap-12
        "
      >

        {/* Sports Image */}

        <div
          className="
            relative h-[400px] lg:h-[560px]
            rounded-[35px] overflow-hidden
            border-4 border-yellow-300
            shadow-xl
          "
        >

          <Image
            src="/images/kindergarten/sports1.jpg"
            alt="Students participating in outdoor sports"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />

          <div
            className="
              absolute inset-0
              bg-gradient-to-t
              from-black/70 to-transparent
            "
          />

          <div className="absolute bottom-8 left-7 right-7">

            <h3 className="text-3xl font-black text-white">
              Strong Body,
              <span className="block text-yellow-300">
                Strong Mind
              </span>
            </h3>

          </div>

        </div>

        {/* Sports Content */}

        <div>

          <span
            className="
              inline-block rounded-full
              bg-yellow-100 px-5 py-2
              text-sm font-bold text-amber-700
            "
          >
            SPORTS & FITNESS
          </span>

          <h2
            className="
              mt-5 text-3xl sm:text-4xl
              lg:text-5xl font-black
              text-[#B60F17]
            "
          >
            Play Today,

            <span className="block text-amber-500">
              Lead Tomorrow
            </span>
          </h2>

          <p className="mt-5 leading-8 text-gray-600">
            Sports and physical activities encourage
            students to stay active, build confidence
            and develop teamwork, discipline and
            leadership skills.
          </p>

          <div className="mt-8 space-y-4">

            {sportsData.map((item, index) => {
              const Icon = icons[index % icons.length];

              return (
                <div
                  key={item.id}
                  className="
                    flex items-center gap-4
                    rounded-2xl border border-yellow-200
                    bg-[#FFFCF2] p-5
                    transition-all duration-300
                    hover:shadow-md
                  "
                >

                  <div
                    className="
                      shrink-0 rounded-2xl
                      bg-yellow-200 p-4
                      text-[#B60F17]
                    "
                  >
                    <Icon size={28} />
                  </div>

                  <div>

                    <h3 className="text-lg font-bold text-[#B60F17]">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-gray-600">
                      {item.description}
                    </p>

                  </div>

                </div>
              );
            })}

          </div>

        </div>

      </div>

    </section>
  );
}
