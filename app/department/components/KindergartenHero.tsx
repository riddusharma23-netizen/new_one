
import {
  ArrowRight,
  BookOpen,
  Trophy,
  Sprout,
  Palette,
  Sparkles,
} from "lucide-react";

const features = [
  {
    title: "Outdoor Learning",
    icon: BookOpen,
    color: "text-red-700",
    bg: "bg-red-50",
  },
  {
    title: "Sports & Games",
    icon: Trophy,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    title: "Nature & Garden",
    icon: Sprout,
    color: "text-green-600",
    bg: "bg-green-50",
  },
  {
    title: "Creative Activities",
    icon: Palette,
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
];

export default function KindergartenHero() {
  return (
    <section className="relative bg-[#FFFCF3]">

      {/* Main Hero Section */}

      <div
        className="
          relative
          min-h-[550px]
          lg:min-h-[650px]
          flex
          items-center
          overflow-hidden
          bg-cover
          bg-center
        "
        style={{
          backgroundImage:
            "url('/images/kindergarten/hero.jpg')",
        }}
      >

        {/* Background Overlay */}

        <div
          className="
            absolute
            inset-0
            bg-gradient-to-r
            from-white/95
            via-white/70
            to-transparent
          "
        />

        {/* Hero Content */}

        <div
          className="
            relative
            z-10
            w-full
            max-w-7xl
            mx-auto
            px-6
            py-20
          "
        >

          <div className="max-w-2xl">

            {/* Top Badge */}

            <span
              className="
                inline-flex
                items-center
                gap-2
                rounded-full
                bg-[#B60F17]/10
                border
                border-[#B60F17]/20
                px-5
                py-2
                text-sm
                font-bold
                text-[#B60F17]
              "
            >
              <Sparkles size={17} />
              Smt. Champi Devi Inter College
            </span>

            {/* Main Heading */}

            <h1
              className="
                mt-6
                text-4xl
                sm:text-5xl
                lg:text-7xl
                font-black
                leading-tight
              "
            >
              <span className="block text-[#B60F17]">
                Welcome to Our
              </span>

              <span className="block mt-2">
                {"Kindergarten"
                  .split("")
                  .map((letter, index) => (
                    <span
                      key={index}
                      style={{
                        color: [
                          "#B60F17",
                          "#E9A216",
                          "#27934B",
                          "#2585CE",
                          "#E76F24",
                        ][index % 5],
                      }}
                    >
                      {letter}
                    </span>
                  ))}
              </span>
            </h1>

            {/* Tagline */}

            <div
              className="
                mt-6
                inline-block
                rounded-lg
                bg-yellow-300
                px-5
                py-3
                text-lg
                font-bold
                text-gray-900
              "
            >
              Learn, Play, Explore & Grow
            </div>

            {/* Description */}

            <p
              className="
                mt-6
                max-w-xl
                text-base
                sm:text-lg
                leading-8
                text-gray-700
              "
            >
              A vibrant and joyful space where students
              of all ages come together to learn, play,
              explore nature and develop their creativity
              through outdoor learning, sports and
              recreational activities.
            </p>

            {/* Explore Button */}

            <a
              href="#activities"
              className="
                mt-8
                inline-flex
                items-center
                gap-3
                rounded-full
                bg-[#B60F17]
                px-7
                py-4
                font-semibold
                text-white
                shadow-lg
                transition-all
                duration-300
                hover:bg-red-800
                hover:-translate-y-1
              "
            >
              Explore Our Garden

              <ArrowRight size={20} />
            </a>

          </div>

        </div>

      </div>

      {/* Feature Cards */}

      <div
        className="
          relative
          z-20
          max-w-7xl
          mx-auto
          px-5
          -mt-10
          pb-12
        "
      >

        <div
          className="
            grid
            grid-cols-2
            lg:grid-cols-4
            gap-4
            rounded-3xl
            border
            border-yellow-200
            bg-white
            p-5
            shadow-xl
          "
        >

          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className="
                  flex
                  flex-col
                  sm:flex-row
                  items-center
                  justify-center
                  gap-3
                  rounded-2xl
                  p-4
                  transition-all
                  duration-300
                  hover:bg-gray-50
                "
              >

                <div
                  className={`
                    ${feature.bg}
                    ${feature.color}
                    rounded-2xl
                    p-4
                  `}
                >
                  <Icon size={28} />
                </div>

                <h3
                  className="
                    text-center
                    sm:text-left
                    font-bold
                    text-gray-800
                  "
                >
                  {feature.title}
                </h3>

              </div>
            );
          })}

        </div>

      </div>

    </section>
  );
}
