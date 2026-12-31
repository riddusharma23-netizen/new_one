
import Image from "next/image";

import {
  BookOpen,
  Sprout,
  Heart,
  Users,
} from "lucide-react";

const benefits = [
  {
    title: "Learning Beyond Books",
    icon: BookOpen,
    color: "text-red-700",
    bg: "bg-red-100",
  },
  {
    title: "Connect with Nature",
    icon: Sprout,
    color: "text-green-700",
    bg: "bg-green-100",
  },
  {
    title: "Healthy Development",
    icon: Heart,
    color: "text-orange-600",
    bg: "bg-orange-100",
  },
  {
    title: "Learning Together",
    icon: Users,
    color: "text-purple-700",
    bg: "bg-purple-100",
  },
];

export default function KindergartenAbout() {
  return (
    <section className="relative bg-white py-20 px-5">

      <div
        className="
          max-w-7xl mx-auto
          grid grid-cols-1 lg:grid-cols-2
          items-center gap-14
        "
      >

        {/* Left Side Image */}

        <div className="relative pb-6 pr-4">

          <div
            className="
              absolute bottom-0 right-0
              w-[90%] h-[90%]
              rounded-[35px]
              bg-yellow-300
            "
          />

          <div
            className="
              relative h-[350px]
              lg:h-[480px]
              overflow-hidden
              rounded-[35px]
              border-4 border-white
              shadow-xl
            "
          >
            <Image
              src="/images/kindergarten/about.jpg"
              alt="Students learning in the school garden"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div
            className="
              absolute bottom-8 left-4 right-8
              rounded-2xl bg-[#B60F17]
              p-5 text-center text-white
              shadow-lg
            "
          >
            <h3 className="text-xl font-bold">
              Learning Beyond the Classroom
            </h3>
          </div>

        </div>

        {/* Right Side Content */}

        <div>

          <span
            className="
              inline-block rounded-full
              bg-red-50 px-5 py-2
              text-sm font-bold
              tracking-wider text-[#B60F17]
            "
          >
            ABOUT OUR KINDERGARTEN
          </span>

          <h2
            className="
              mt-5 text-3xl sm:text-4xl
              lg:text-5xl font-black
              leading-tight text-[#B60F17]
            "
          >
            A Place to Learn,

            <span className="block text-amber-500">
              Play & Grow
            </span>
          </h2>

          <div
            className="
              mt-5 h-1.5 w-24
              rounded-full bg-yellow-400
            "
          />

          <p className="mt-6 text-gray-600 leading-8">
            At Smt. Champi Devi Inter College, our
            kindergarten and activity garden provides
            a joyful environment where students of all
            ages can learn, play and explore together.
          </p>

          <p className="mt-4 text-gray-600 leading-8">
            From young children enjoying playful
            activities to senior students participating
            in outdoor learning, sports and creative
            experiences, our garden encourages physical,
            social and intellectual development.
          </p>

          {/* Benefits */}

          <div className="mt-8 grid sm:grid-cols-2 gap-4">

            {benefits.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="
                    flex items-center gap-3
                    rounded-xl border border-gray-100
                    bg-white p-3 shadow-sm
                    transition-all hover:shadow-md
                  "
                >
                  <div
                    className={`
                      ${item.bg}
                      ${item.color}
                      rounded-xl p-3
                    `}
                  >
                    <Icon size={24} />
                  </div>

                  <h3 className="font-semibold text-gray-800">
                    {item.title}
                  </h3>
                </div>
              );
            })}

          </div>

        </div>

      </div>

    </section>
  );
}
