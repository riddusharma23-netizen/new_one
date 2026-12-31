import Image from "next/image";
// import type { KindergartenItem } from "../data/kindergartenData";
import type { KindergartenItem } from "../data/kindergartenDetails";
interface Props {
  item: KindergartenItem;
  color?: string;
}

export default function KindergartenCard({
  item,
  color = "#B60F17",
}: Props) {
  return (
    <article
      className="
        group relative
        overflow-hidden rounded-3xl
        border border-gray-200
        bg-white shadow-sm
        transition-all duration-500
        hover:-translate-y-2
        hover:shadow-xl
      "
    >

      {/* Card Image */}

      <div
        className="
          relative h-60
          overflow-hidden
        "
      >
        <Image
          src={item.image}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="
            object-cover
            transition-transform duration-700
            group-hover:scale-110
          "
        />
      </div>

      {/* Colour Line */}

      <div
        className="h-1.5"
        style={{ backgroundColor: color }}
      />

      {/* Card Content */}

      <div className="p-6">

        <h3
          className="text-xl font-bold"
          style={{ color: color }}
        >
          {item.title}
        </h3>

        <p
          className="
            mt-3 text-sm
            leading-7 text-gray-600
          "
        >
          {item.description}
        </p>

      </div>

    </article>
  );
}
