import Image from "next/image";
import { Camera } from "lucide-react";
import { galleryData } from "../data/kindergartenData";

export default function KindergartenGallery() {
  return (
    <section
      id="gallery"
      className="bg-white py-20 px-5"
    >

      <div className="max-w-7xl mx-auto">

        {/* Heading */}

        <div className="max-w-3xl mx-auto text-center">

          <div
            className="
              inline-flex rounded-2xl
              bg-red-100 p-4
              text-[#B60F17]
            "
          >
            <Camera size={34} />
          </div>

          <p
            className="
              mt-4 text-sm font-bold
              tracking-widest text-[#B60F17]
            "
          >
            OUR PHOTO GALLERY
          </p>

          <h2
            className="
              mt-3 text-3xl sm:text-4xl
              lg:text-5xl font-black
              text-[#B60F17]
            "
          >
            Life in Our Kindergarten
          </h2>

          <div
            className="
              mx-auto mt-4 h-1.5 w-24
              rounded-full bg-yellow-400
            "
          />

          <p className="mt-5 leading-7 text-gray-600">
            A glimpse of joyful learning, outdoor
            adventures, sports and beautiful moments
            shared by our students.
          </p>

        </div>

        {/* Gallery Grid */}

        <div
          className="
            mt-12 grid grid-cols-1
            sm:grid-cols-2 lg:grid-cols-3
            auto-rows-[240px] gap-5
          "
        >

          {galleryData.map((item, index) => (
            <div
              key={item.id}
              className={`
                group relative
                overflow-hidden rounded-3xl
                border-2 border-yellow-100
                shadow-md
                ${index === 0
                  ? "sm:col-span-2 lg:row-span-2"
                  : ""}
              `}
            >

              <Image
                src={item.image}
                alt={item.title}
                fill
                sizes={
                  index === 0
                    ? "(max-width: 640px) 100vw, 66vw"
                    : "(max-width: 640px) 100vw, 33vw"
                }
                className="
                  object-cover
                  transition-transform duration-700
                  group-hover:scale-110
                "
              />

              {/* Image Overlay */}

              <div
                className="
                  absolute inset-0
                  bg-gradient-to-t
                  from-black/70
                  via-transparent
                  to-transparent
                "
              />

              <div className="absolute bottom-5 left-5 right-5">

                <h3
                  className="
                    text-lg font-bold
                    text-white
                  "
                >
                  {item.title}
                </h3>

                <div
                  className="
                    mt-2 h-1 w-12
                    rounded-full bg-yellow-400
                  "
                />

              </div>

            </div>
          ))}

        </div>

      </div>

    </section>
  );
}
